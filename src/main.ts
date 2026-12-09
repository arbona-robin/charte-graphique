import './brand/tokens.css';
import './brand/base.css';
import './page/page.css';

import { generateBrandGuide } from './core/brand-guide.ts';
import { readSourceImage } from './page/read-source-image.ts';
import { renderSheet } from './sheet/render-sheet.ts';

const input = document.querySelector<HTMLInputElement>('#source-image')!;
const status = document.querySelector<HTMLElement>('#status')!;
const sheet = document.querySelector<HTMLElement>('#sheet')!;

/** Counts selections, so that a slow decode cannot overwrite a newer brand guide. */
let latestSelection = 0;

input.addEventListener('change', async () => {
  const file = input.files?.[0];
  if (!file) return;
  const selection = ++latestSelection;

  let pixels;
  try {
    pixels = await readSourceImage(file);
  } catch {
    // The previous brand guide, if any, stays in place.
    if (selection === latestSelection) status.textContent = 'ce fichier n’est pas une image lisible';
    return;
  }
  if (selection !== latestSelection) return;

  renderSheet(sheet, generateBrandGuide({ pixels }));
  status.textContent = '';
});
