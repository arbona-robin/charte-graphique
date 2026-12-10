/**
 * Throwaway trial: for each reference image, the brand guide of the intent the model read,
 * converted by rank and by bounds. Nothing here is part of the tool.
 */
import { AXES, POLES, generateBrandGuide, type Intent } from '../../src/core/brand-guide.ts';
import { readSourceImage } from '../../src/page/read-source-image.ts';
import { renderSheet } from '../../src/sheet/render-sheet.ts';
import intents from './intents.json';

type Conversion = 'rank' | 'bounds';
const NAMES: Record<Conversion, string> = { rank: 'par rang', bounds: 'par bornes' };

document.querySelector('#about')!.textContent =
  `${intents.model}, révision ${intents.revision.slice(0, 7)}, ${intents.dtype}, ${intents.msPerImage} ms par image dans Node. ` +
  'Par rang : la place de l’image parmi les 26, de 0 à 1. Par bornes : son score entre le plus bas et le plus haut des 26. ' +
  'Chaque colonne montre la palette, la typographie et le spécimen de la charte obtenue.';

const container = document.querySelector('#images')!;

for (const entry of intents.images) {
  const row = document.createElement('section');
  row.className = 'image';

  const source = document.createElement('div');
  const address = `/reference-set/${entry.file}`;
  source.innerHTML = `<img class="source" src="${address}" alt=""><p><code>${entry.file}</code></p>`;
  row.append(source);
  container.append(row);

  const pixels = await readSourceImage(await fetch(address).then((response) => response.blob()));
  for (const conversion of ['rank', 'bounds'] as const) {
    const intent = entry[conversion] as Intent;
    const column = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = NAMES[conversion];
    column.append(title, intentBars(intent));

    const sheet = document.createElement('div');
    sheet.className = 'sheet';
    column.append(sheet);
    row.append(column);
    renderSheet(sheet, generateBrandGuide({ pixels, intent }), 'fr', address);
  }
}

/** The four positions of an intent, each on its axis between its two poles. */
function intentBars(intent: Intent): HTMLElement {
  const bars = document.createElement('div');
  bars.className = 'intent';
  for (const axis of AXES) {
    const [from, to] = POLES[axis];
    const label = document.createElement('span');
    label.textContent = `${from} – ${to}`;
    const bar = document.createElement('div');
    bar.className = 'bar';
    const mark = document.createElement('span');
    mark.style.left = `calc(${intent[axis] * 100}% - 1px)`;
    bar.append(mark);
    const value = document.createElement('span');
    value.textContent = intent[axis].toFixed(2);
    bars.append(label, bar, value);
  }
  return bars;
}
