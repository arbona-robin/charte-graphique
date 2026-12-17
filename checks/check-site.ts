/**
 * `npm run check:site -- [address]` (#71): checks a site from outside against the local build,
 * dist/, with the checks of site.ts. It prints one line per check, each fault in plain words under
 * it, and the addresses a check could not look at, and exits with 1 on any fault.
 *
 * Given an address, such as https://arbona.app, it checks the site there. Given none, it serves
 * dist/ as Cloudflare will, with `wrangler dev` on a free local port (the headers and redirects of
 * hosting/ included), checks it, and stops the server it started, whether the checks pass, fail or
 * are interrupted. The GitHub workflow runs it so before each publication.
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { checkSite, FRENCH, type BuiltSite, type CheckResult } from './site.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SITE_FOLDER = `${ROOT}dist`;
/** What Cloudflare reads from the folder and never serves. */
const NOT_SERVED = new Set(['/_headers', '/_redirects']);
/** How long `wrangler dev` may take to answer, the first time included. */
const START_TIMEOUT_MS = 60_000;
/** How long the server may take to stop before it is killed. */
const STOP_TIMEOUT_MS = 5_000;
/** How long one try to reach the starting server may take, and the pause before the next. */
const TRY_TIMEOUT_MS = 1_000;
const TRY_PAUSE_MS = 250;

/** Every file of the built folder, by the address it is served at. */
function readBuiltSite(): BuiltSite {
  const files = new Map<string, Uint8Array>();
  for (const entry of readdirSync(SITE_FOLDER, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = `${entry.parentPath}/${entry.name}`;
    const address = path.slice(SITE_FOLDER.length);
    if (!NOT_SERVED.has(address)) files.set(address, readFileSync(path));
  }
  return files;
}

/** A local port no program listens on now. */
function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(port));
    });
  });
}

/** The local server: its process, its address, its end, and what it printed so far. */
interface LocalServer {
  wrangler: ChildProcess;
  address: URL;
  exited: Promise<void>;
  output: () => string;
}

/**
 * `wrangler dev` serving dist/ by wrangler.jsonc, in a process group of its own so that stopping it
 * stops the workerd processes it starts too. Its output is kept, and shown only if it fails to start.
 */
async function startLocalServer(): Promise<LocalServer> {
  const [port, inspectorPort] = [await freePort(), await freePort()];
  const wrangler = spawn(
    `${ROOT}node_modules/.bin/wrangler`,
    [
      'dev',
      '--local',
      '--ip=127.0.0.1',
      `--port=${port}`,
      `--inspector-port=${inspectorPort}`,
      '--show-interactive-dev-session=false',
      '--log-level=warn',
    ],
    { cwd: ROOT, detached: true, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  let output = '';
  wrangler.stdout.on('data', (chunk) => (output += chunk));
  wrangler.stderr.on('data', (chunk) => (output += chunk));
  const address = new URL(`http://127.0.0.1:${port}`);
  const exited = new Promise<void>((resolve) => wrangler.once('exit', () => resolve()));
  return { wrangler, address, exited, output: () => output };
}

/** Waits until the local server answers, or fails in plain words if it exits or takes too long. */
async function untilReady({ wrangler, address, output }: LocalServer) {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (wrangler.exitCode !== null) throw new Error(`wrangler dev stopped before serving the site:\n${output()}`);
    try {
      await fetch(new URL(FRENCH, address), { signal: AbortSignal.timeout(TRY_TIMEOUT_MS) });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, TRY_PAUSE_MS));
    }
  }
  throw new Error(`wrangler dev did not answer within ${START_TIMEOUT_MS / 1000} s:\n${output()}`);
}

/** Stops the server's whole process group, killing it if it has not stopped in time. */
async function stop({ wrangler, exited }: LocalServer) {
  if (wrangler.exitCode !== null || wrangler.signalCode !== null || wrangler.pid === undefined) return;
  const group = -wrangler.pid;
  const signal = (name: NodeJS.Signals) => {
    try {
      process.kill(group, name);
    } catch {
      // The group is already gone.
    }
  };
  signal('SIGTERM');
  const timer = setTimeout(() => signal('SIGKILL'), STOP_TIMEOUT_MS);
  await exited;
  clearTimeout(timer);
}

/** Prints each check, its faults under it, and says whether any fault was found. */
function report(results: CheckResult[], address: URL): boolean {
  console.log(`The site at ${address.origin}, against dist/:`);
  for (const { check, faults, unchecked } of results) {
    console.log(`${faults.length ? 'FAULT' : unchecked.length ? 'part ' : 'ok   '} ${check}`);
    for (const fault of faults) console.log(`        ${fault}`);
    if (unchecked.length) console.log(`        not checked, since they did not answer: ${unchecked.join(', ')}`);
  }
  const count = results.reduce((total, { faults }) => total + faults.length, 0);
  console.log(count ? `${count} fault${count > 1 ? 's' : ''} found.` : 'No fault found.');
  return count === 0;
}

async function main(): Promise<number> {
  if (!existsSync(SITE_FOLDER)) {
    console.error('There is no dist/ to check the site against: run `npm run build` first.');
    return 1;
  }
  const built = readBuiltSite();
  const given = process.argv[2];
  if (given) {
    let address: URL;
    try {
      address = new URL(given);
    } catch {
      console.error(`'${given}' is not an address: give one such as https://arbona.app`);
      return 1;
    }
    return report(await checkSite(address, built, fetch), address) ? 0 : 1;
  }

  const server = await startLocalServer();
  const interrupted = (signal: NodeJS.Signals) => {
    void stop(server).then(() => process.exit(signal === 'SIGINT' ? 130 : 143));
  };
  process.once('SIGINT', interrupted);
  process.once('SIGTERM', interrupted);
  try {
    await untilReady(server);
    return report(await checkSite(server.address, built, fetch), server.address) ? 0 : 1;
  } catch (error) {
    console.error((error as Error).message);
    return 1;
  } finally {
    await stop(server);
  }
}

process.exitCode = await main();
