// Copies the Arbona brand files from the portfolio into this repository and
// records the portfolio commit they came from. The portfolio is only read.
//
// Usage: npm run sync-brand            (portfolio at ~/dev/arbona)
//        ARBONA_PORTFOLIO=/path npm run sync-brand

import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const BRAND_PATH = 'public/brand';
const FILES = ['tokens.css', 'base.css', 'sand'];

const portfolio = resolve(process.env.ARBONA_PORTFOLIO ?? join(homedir(), 'dev/arbona'));
const destination = join(dirname(fileURLToPath(import.meta.url)), '../src/brand');

const git = (...args) => execFileSync('git', ['-C', portfolio, ...args], { encoding: 'utf8' }).trim();

// Uncommitted changes would make the recorded commit a lie.
const uncommitted = git('status', '--porcelain', '--', BRAND_PATH);
if (uncommitted) {
  console.error(`The brand files have uncommitted changes in ${portfolio}:\n${uncommitted}`);
  process.exit(1);
}

rmSync(destination, { recursive: true, force: true });
mkdirSync(destination, { recursive: true });
for (const file of FILES) {
  cpSync(join(portfolio, BRAND_PATH, file), join(destination, file), { recursive: true });
}

const source = {
  repository: 'arbona-robin/arbona',
  path: BRAND_PATH,
  commit: git('rev-parse', 'HEAD'),
  committedAt: git('log', '-1', '--format=%cI'),
  files: FILES,
};
writeFileSync(join(destination, 'SOURCE.json'), JSON.stringify(source, null, 2) + '\n');

console.log(`Copied ${FILES.join(', ')} from ${portfolio} at ${source.commit.slice(0, 7)}`);
