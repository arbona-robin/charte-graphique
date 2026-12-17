/**
 * The orders of the marks read in advance (#42): for each reference image, the order the model
 * gives its mark candidates, computed by the visitor's path. The browser decodes the image for the
 * palette, as the page does; the tool's worker reads it for its vector; the marks are drawn for
 * the image's brand name at the intent read in advance (the calibration's) by the page's own
 * marksForModel, on the first palette; the worker ranks them. Nothing is sent anywhere: the JSON is shown,
 * to be saved by hand.
 */
import manifest from '../../../reference-set/manifest.json';
import { MARK_PROPOSAL_COUNT, type MarkIdentity } from '../../../src/core/brand-guide.ts';
import { intentOfScores } from '../../../src/core/reading.ts';
import { CALIBRATION } from '../../../src/model/calibration.ts';
import calibration from '../../../src/model/calibration.json';
import type { ModelEvent } from '../../../src/model/model-events.ts';
import { createModelReader } from '../../../src/model/model-reader.ts';
import { readSourceImage } from '../../../src/page/read-source-image.ts';
import { marksForModel } from '../../../src/page/marks-for-model.ts';

const out = document.querySelector('#out')!;
const state = document.querySelector('#state')!;

const model = createModelReader();
const waiting = new Map<number, (event: ModelEvent) => void>();
model.listen((event) => {
  const number = 'reading' in event ? event.reading : 'ranking' in event ? event.ranking : undefined;
  if (number !== undefined && (event.type === 'done' || event.type === 'ranked' || event.type === 'error'))
    waiting.get(number)?.(event);
});
let requests = 0;
const answered = (number: number) => new Promise<ModelEvent>((resolve) => waiting.set(number, resolve));

async function compute(): Promise<void> {
  const orders: Record<string, { brandName: string; order: MarkIdentity[] }> = {};
  for (const { file, brandName } of manifest.images) {
    state.textContent = `${file}…`;
    const blob = await (await fetch(`/reference-set/${file}`)).blob();
    const pixels = await readSourceImage(blob);

    const reading = ++requests;
    const read = answered(reading);
    model.read(reading, blob);
    const done = await read;
    if (done.type !== 'done') throw new Error(`${file}: the model could not read it`);

    const intent = intentOfScores(CALIBRATION.references[file]!, CALIBRATION);
    const { candidates, images: draw } = marksForModel(pixels, brandName, intent);
    const images = await draw();

    const ranking = ++requests;
    const ranked = answered(ranking);
    model.rank(ranking, done.vector, images);
    const answer = await ranked;
    if (answer.type !== 'ranked') throw new Error(`${file}: the model could not rank its marks`);
    orders[file] = { brandName, order: answer.order.map((rank) => candidates[rank]!) };
  }
  const result = {
    about:
      'The order of the mark candidates of every reference image, as the model ranks them by closeness to the image, computed by the visitor’s path in a browser (scripts/model/mark-orders/). Computed again whenever a family of marks, the calibration, the model or a reference image or its brand name changes; never edited by hand (#42).',
    model: calibration.model,
    computedIn: navigator.userAgent,
    computedOn: new Date().toISOString().slice(0, 10),
    orders,
  };
  out.textContent = JSON.stringify(result, null, 2);
  proposals.textContent = [
    `${browserName()}, ${result.computedOn}`,
    ...Object.entries(orders).map(([file, { order }]) => `${file}: ${proposalsOf(order).join(', ')}`),
  ].join('\n');
  copy.disabled = false;
  state.textContent = 'done';
}

const proposals = document.querySelector('#proposals')!;
const copy = document.querySelector<HTMLButtonElement>('#copy')!;
copy.addEventListener(
  'click',
  () => void navigator.clipboard.writeText(proposals.textContent ?? '').then(() => (copy.textContent = 'copied')),
);

/** The proposals an order gives: its first candidates from different families, as many as the tool proposes. */
function proposalsOf(order: MarkIdentity[]): string[] {
  const families: string[] = [];
  for (const { family } of order)
    if (families.length < MARK_PROPOSAL_COUNT && !families.includes(family)) families.push(family);
  return families;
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

document
  .querySelector('#compute')!
  .addEventListener('click', () => void compute().catch((error) => (state.textContent = String(error))));
