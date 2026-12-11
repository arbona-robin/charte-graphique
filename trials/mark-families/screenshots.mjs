// PROTOTYPE, throwaway (ticket #34): saves one PNG per view of the page, waiting until it has drawn.
// Usage: node trials/mark-families/screenshots.mjs <output folder> [base address]
// Needs the dev server running (npm run dev) and Google Chrome installed.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const out = process.argv[2] ?? 'screenshots';
const base = process.argv[3] ?? 'http://localhost:5173/trials/mark-families/';
const views = process.argv.slice(4);
mkdirSync(out, { recursive: true });

const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=9333',
  `--user-data-dir=${join(tmpdir(), 'mark-families-chrome')}`, 'about:blank',
], { stdio: 'ignore' });

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let target;
for (let attempt = 0; attempt < 50 && !target; attempt++) {
  await wait(200);
  target = await fetch('http://127.0.0.1:9333/json').then((r) => r.json()).then((list) => list.find((t) => t.type === 'page')).catch(() => undefined);
}
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener('open', resolve));
let id = 0;
const pending = new Map();
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) pending.get(message.id)(message);
});
const send = (method, params = {}) => new Promise((resolve) => { pending.set(++id, resolve); socket.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;

const list = views.length ? views : await (async () => {
  await send('Page.navigate', { url: base });
  for (let i = 0; i < 100 && !(await evaluate('document.body?.dataset.ready')); i++) await wait(200);
  return evaluate('VIEWS_FOR_SCREENSHOTS');
})();

for (const view of list) {
  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: view === 'all' ? base : `${base}?family=${view}` });
  await wait(300);
  for (let i = 0; i < 150 && !(await evaluate('document.body?.dataset.ready')); i++) await wait(200);
  const height = await evaluate('document.documentElement.scrollHeight');
  const width = view === 'all' ? 1500 : await evaluate('Math.ceil(document.querySelector("main").scrollWidth + 48)');
  await send('Emulation.setDeviceMetricsOverride', { width: Math.max(width, 700), height, deviceScaleFactor: view === 'all' ? 1 : 2, mobile: false });
  await evaluate('document.querySelector("#switch").style.display = "none"');
  await wait(300);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(out, `${view}.png`), Buffer.from(shot.result.data, 'base64'));
  console.log('saved', view);
}
socket.close();
chrome.kill();
