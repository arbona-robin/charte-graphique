/**
 * Makes the pictures of the explainer (#72) into src/explainer/pictures/, from src/explainer/examples.ts:
 * for each example, its source image reduced, and the six sheet pages of its brand guide in
 * each language; and the link preview of each language, made of the example image's real pages.
 *
 * The brand guides are made and drawn in a browser by the visitor's path (render.ts), served by
 * Vite's development server, in the installed Google Chrome, headless, driven through its DevTools
 * protocol; sharp compresses. Run it with `node scripts/explainer-pictures/make.ts` again whenever a
 * rule, the renderer, the catalogue's sheet texts or an example changes. Its output is stable to the
 * eye, not byte for byte: the cover's date is fixed (render.ts), but a second run in Chrome 159 moved
 * a few pixels of some pages by up to 40 levels in 255. A run that only adds pictures keeps the others
 * as they were (git checkout of those it rewrote).
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createServer } from 'vite';
import {
  EXAMPLES,
  PAGE_PICTURE,
  pagePicture,
  PREVIEW_PICTURE,
  previewPicture,
  SHOWN_PAGES,
  sourcePicture,
} from '../../src/explainer/examples.ts';
import { LANGUAGES } from '../../src/messages/catalogue.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/** Pages are taken at twice their size, then reduced: small text stays sharp on a double-density screen. */
const TAKEN_AT = 2;
/** WebP quality of the pictures of the page, and JPEG quality of the previews: working values, judged by eye against weight. */
const WEBP_QUALITY = 78;
/** WebP quality of the reduced source images, whose fine grain costs much at the quality of the pages: working value. */
const SOURCE_QUALITY = 70;
const JPEG_QUALITY = 86;

/** A tab of Chrome driven through its DevTools protocol, over the WebSocket Node has built in. */
async function openChrome() {
  const profile = mkdtempSync(join(tmpdir(), 'explainer-pictures-'));
  const chrome = spawn(CHROME, [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--hide-scrollbars',
    'about:blank',
  ]);
  const port = await new Promise<string>((found, failed) => {
    let said = '';
    chrome.stderr.on('data', (chunk: Buffer) => {
      said += chunk;
      const match = /DevTools listening on ws:\/\/[^:]+:(\d+)\//.exec(said);
      if (match) found(match[1]!);
    });
    chrome.on('exit', () => failed(new Error(`Chrome stopped: ${said}`)));
  });
  const targets = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as {
    type: string;
    webSocketDebuggerUrl: string;
  }[];
  const socket = new WebSocket(targets.find((target) => target.type === 'page')!.webSocketDebuggerUrl);
  await new Promise((open) => socket.addEventListener('open', open, { once: true }));
  let next = 0;
  const waiting = new Map<number, (message: { result?: unknown; error?: { message: string } }) => void>();
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(String(data));
    waiting.get(message.id)?.(message);
  });
  const send = <Result>(method: string, params: object = {}) =>
    new Promise<Result>((done, failed) => {
      const id = ++next;
      waiting.set(id, (message) =>
        message.error ? failed(new Error(`${method}: ${message.error.message}`)) : done(message.result as Result),
      );
      socket.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async <Value>(expression: string) =>
    (
      await send<{ result: { value: Value } }>('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
      })
    ).result.value;
  return {
    send,
    evaluate,
    async close() {
      socket.close();
      const stopped = new Promise((done) => chrome.once('exit', done));
      chrome.kill();
      await stopped;
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

/** The sheet pages of a brand guide as drawn, each as a PNG at twice its size, by its kind. */
async function drawnPages(
  chrome: Awaited<ReturnType<typeof openChrome>>,
  origin: string,
  file: string,
  brandName: string,
  language: string,
): Promise<Map<string, Buffer>> {
  const address = `${origin}/scripts/explainer-pictures/?${new URLSearchParams({ file, name: brandName, language })}`;
  await chrome.send('Page.navigate', { url: address });
  for (let tries = 0; !(await chrome.evaluate<boolean>('document.body?.dataset.ready === "1"')); tries++) {
    if (tries > 600) throw new Error(`${address} was not drawn within a minute`);
    await new Promise((wait) => setTimeout(wait, 100));
  }
  const boxes = await chrome.evaluate<{ kind: string; x: number; y: number; width: number; height: number }[]>(
    `[...document.querySelectorAll('.sheet-page')].map((page) => {
      const box = page.getBoundingClientRect();
      const kind = [...page.classList].find((name) => name.startsWith('sheet-page--')).slice('sheet-page--'.length);
      return { kind, x: box.x + scrollX, y: box.y + scrollY, width: box.width, height: box.height };
    })`,
  );
  const pages = new Map<string, Buffer>();
  for (const { kind, ...clip } of boxes) {
    const { data } = await chrome.send<{ data: string }>('Page.captureScreenshot', {
      format: 'png',
      clip: { ...clip, scale: 1 },
      captureBeyondViewport: true,
    });
    pages.set(kind, Buffer.from(data, 'base64'));
  }
  return pages;
}

/**
 * The link preview: the cover on the left at the full height; beside it the logo and the palette
 * pages whole, one above the other, on the colour of the logo page's own background, sampled from
 * its corner, so that nothing is cut and no colour is added.
 */
async function preview(pages: Map<string, Buffer>): Promise<Buffer> {
  const { width, height } = PREVIEW_PICTURE;
  const coverWidth = Math.round((height * PAGE_PICTURE.width) / PAGE_PICTURE.height);
  const side = width - coverWidth;
  const sideHeight = Math.round((side * PAGE_PICTURE.height) / PAGE_PICTURE.width);
  /** The space above the logo page and below the palette page, the rest going between them. */
  const edge = Math.round((height - 2 * sideHeight) / 4);
  const small = (kind: string) => sharp(pages.get(kind)!).resize(side, sideHeight, { fit: 'fill' }).toBuffer();
  const { data: corner } = await sharp(pages.get('logo')!)
    .extract({ left: 2, top: 2, width: 1, height: 1 })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const cover = await sharp(pages.get('cover')!).resize(coverWidth, height, { fit: 'fill' }).toBuffer();
  return sharp({
    create: { width, height, channels: 3, background: { r: corner[0]!, g: corner[1]!, b: corner[2]! } },
  })
    .composite([
      { input: cover, left: 0, top: 0 },
      { input: await small('logo'), left: coverWidth, top: edge },
      { input: await small('palette'), left: coverWidth, top: height - edge - sideHeight },
    ])
    .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
    .toBuffer();
}

const written: string[] = [];
const write = (file: string, bytes: Buffer) => {
  writeFileSync(join(root, file), bytes);
  written.push(`${file}: ${(bytes.length / 1000).toFixed(1)} kB`);
};

const server = await createServer({ root, logLevel: 'warn', server: { port: 0 } });
await server.listen();
const origin = server.resolvedUrls!.local[0]!.replace(/\/$/, '');
const chrome = await openChrome();
try {
  await chrome.send('Emulation.setDeviceMetricsOverride', {
    width: 1200,
    height: 900,
    deviceScaleFactor: TAKEN_AT,
    mobile: false,
  });
  await chrome.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  for (const { key, file, brandName, source } of EXAMPLES) {
    const reduced = await sharp(readFileSync(join(root, 'reference-set', file)))
      .autoOrient()
      .resize({ width: source.width })
      .webp({ quality: SOURCE_QUALITY })
      .toBuffer({ resolveWithObject: true });
    if (reduced.info.width !== source.width || reduced.info.height !== source.height)
      throw new Error(
        `${file} reduced is ${reduced.info.width} by ${reduced.info.height}: examples.ts says ${source.width} by ${source.height}`,
      );
    write(sourcePicture(key), reduced.data);
    for (const language of LANGUAGES) {
      const pages = await drawnPages(chrome, origin, file, brandName, language);
      for (const page of SHOWN_PAGES)
        write(
          pagePicture(key, page, language),
          await sharp(pages.get(page)!)
            .resize(PAGE_PICTURE.width, PAGE_PICTURE.height, { fit: 'fill' })
            .webp({ quality: WEBP_QUALITY })
            .toBuffer(),
        );
      // The example image's brand guide, which a visitor can make at once, is the one the link previews show.
      if (key === EXAMPLES[0].key) write(previewPicture(language), await preview(pages));
    }
  }
} finally {
  await chrome.close();
  await server.close();
}
console.log(written.join('\n'));
