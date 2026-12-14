/**
 * Trial for #42, throwaway: the time ranking the mark candidates would take in the browser, with
 * the tool's own worker: every candidate rendered on the first palette's background, 224 × 224 on a
 * canvas on the main thread, then read one after the other by the image encoder. Also whether a
 * worker can decode an SVG itself.
 */
import { generateBrandGuide } from '../../src/core/brand-guide.ts';
import type { ModelEvent } from '../../src/model/model-events.ts';

const out = document.querySelector('#out')!;
const state = document.querySelector('#state')!;
const log = (line: string) => (out.textContent += `${line}\n`);

/** A source image: a few colour stripes, as decoded pixels. */
function pixels() {
  const colours = [[120, 140, 90], [150, 110, 100], [100, 130, 160], [140, 140, 140], [160, 120, 60]];
  return { width: colours.length, height: 1, data: new Uint8ClampedArray(colours.flatMap((c) => [...c, 255])) };
}

/** A mark as the model would read it: its SVG on the palette's background, 224 × 224, as a PNG. */
async function render(svg: string, background: string): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 224;
  const context = canvas.getContext('2d')!;
  context.fillStyle = background;
  context.fillRect(0, 0, 224, 224);
  const image = new Image();
  image.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  await image.decode();
  context.drawImage(image, 0, 0, 224, 224);
  URL.revokeObjectURL(image.src);
  return new Promise((done) => canvas.toBlob((blob) => done(blob!), 'image/png'));
}

async function run(): Promise<void> {
  out.textContent = '';
  for (const brandName of ['Kiosque Sud', 'Atelier Brume']) {
    const guide = generateBrandGuide({ pixels: pixels(), brandName, intent: { calmEnergetic: 0.5, classicModern: 0.5, structuredLoose: 0.5, organicGeometric: 0.5 } });
    const background = guide.paletteProposals[0]!.palette.background.colour;
    state.textContent = `rendering ${brandName}…`;
    let started = performance.now();
    const images: Blob[] = [];
    for (const mark of guide.markCandidates) images.push(await render(mark.svg, background));
    const renderMs = performance.now() - started;

    state.textContent = `reading ${brandName}…`;
    const worker = new Worker(new URL('../../src/model/model-worker.ts', import.meta.url), { type: 'module' });
    const durations: number[] = [];
    const finished = new Promise<void>((done) => {
      worker.addEventListener('message', ({ data }: MessageEvent<ModelEvent>) => {
        if (data.type === 'done') {
          durations.push(data.durationMs);
          if (durations.length === images.length + 1) done();
        }
        if (data.type === 'error') log(`error: ${data.kind} ${data.detail}`);
      });
    });
    // A first reading loads the model, as the visitor's own image would have; the marks follow.
    worker.postMessage({ type: 'read', reading: 0, image: images[0] });
    started = performance.now();
    images.forEach((image, rank) => worker.postMessage({ type: 'read', reading: rank + 1, image }));
    await finished;
    const totalMs = performance.now() - started;
    worker.terminate();
    const marks = durations.slice(1);
    const mean = marks.reduce((sum, ms) => sum + ms, 0) / marks.length;
    log(`${brandName}: ${guide.markCandidates.length} candidates`);
    log(`  render on the main thread: ${renderMs.toFixed(0)} ms in all, ${(renderMs / images.length).toFixed(1)} ms a mark`);
    log(`  read by the worker, after the model is loaded: ${(totalMs - durations[0]!).toFixed(0)} ms in all; per mark ${Math.min(...marks).toFixed(0)} to ${Math.max(...marks).toFixed(0)} ms, mean ${mean.toFixed(0)}`);
  }

  state.textContent = 'svg in a worker…';
  const svgWorker = new Worker(new URL('./svg-worker.ts', import.meta.url), { type: 'module' });
  const svg = generateBrandGuide({ pixels: pixels(), brandName: 'Kiosque Sud' }).markCandidates[0]!.svg;
  const answer = await new Promise<{ ok: boolean; ms?: number; error?: string }>((done) => {
    svgWorker.addEventListener('message', ({ data }) => done(data));
    svgWorker.postMessage(svg);
  });
  log(`SVG decoded in a worker (${browserName()}): ${answer.ok ? `yes, ${answer.ms!.toFixed(1)} ms` : `no, ${answer.error}`}`);
  state.textContent = 'done';
}

/** The browser and its version, as its user agent says: Chrome's and Edge's also name Safari, so the most specific is looked for first. */
function browserName(): string {
  const agent = navigator.userAgent;
  const edge = /Edg\/([\d.]+)/.exec(agent);
  const firefox = /Firefox\/([\d.]+)/.exec(agent);
  const chrome = /Chrome\/([\d.]+)/.exec(agent);
  const safari = /Version\/([\d.]+).*Safari/.exec(agent);
  if (edge) return `Edge ${edge[1]}`;
  if (firefox) return `Firefox ${firefox[1]}`;
  if (chrome) return `Chrome ${chrome[1]}`;
  return safari ? `Safari ${safari[1]}` : agent;
}

document.querySelector('#run')!.addEventListener('click', () => void run());
