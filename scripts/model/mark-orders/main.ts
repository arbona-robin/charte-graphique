/**
 * The orders of the marks read in advance (#42): for each reference image, the order the model
 * gives its mark candidates, computed by the visitor's path. The browser decodes the image for the
 * palette, as the page does; the tool's worker reads it for its vector; the marks are drawn for
 * the image's brand name at the intent read in advance (the calibration's), on the first palette,
 * by the page's own drawing; the worker ranks them. Nothing is sent anywhere: the JSON is shown,
 * to be saved by hand.
 */
import manifest from '../../../reference-set/manifest.json';
import { generateBrandGuide, type MarkIdentity } from '../../../src/core/brand-guide.ts';
import { intentOfScores } from '../../../src/core/reading.ts';
import { CALIBRATION } from '../../../src/model/calibration.ts';
import calibration from '../../../src/model/calibration.json';
import type { ModelEvent, Pixels } from '../../../src/model/model-events.ts';
import { createModelReader } from '../../../src/model/model-reader.ts';
import { readSourceImage } from '../../../src/page/read-source-image.ts';
import { renderForModel } from '../../../src/page/render-mark.ts';

const out = document.querySelector('#out')!;
const state = document.querySelector('#state')!;

const model = createModelReader();
const waiting = new Map<number, (event: ModelEvent) => void>();
model.listen((event) => {
  const number = 'reading' in event ? event.reading : 'ranking' in event ? event.ranking : undefined;
  if (number !== undefined && (event.type === 'done' || event.type === 'ranked' || event.type === 'error')) waiting.get(number)?.(event);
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
    const { markCandidates, paletteProposals } = generateBrandGuide({ pixels, brandName, intent });
    const background = paletteProposals[0]!.palette.background.colour;
    const images: Pixels[] = [];
    for (const { svg } of markCandidates) images.push(await renderForModel(svg, background));

    const ranking = ++requests;
    const ranked = answered(ranking);
    model.rank(ranking, done.vector, images);
    const answer = await ranked;
    if (answer.type !== 'ranked') throw new Error(`${file}: the model could not rank its marks`);
    orders[file] = { brandName, order: answer.order.map((rank) => ({ family: markCandidates[rank]!.family, variant: markCandidates[rank]!.variant })) };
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
  state.textContent = 'done';
}

document.querySelector('#compute')!.addEventListener('click', () => void compute().catch((error) => (state.textContent = String(error))));
