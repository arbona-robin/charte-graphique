import './brand/tokens.css';
import './brand/base.css';
import './page/page.css';

import { generateBrandGuide, ROLES, type SourcePixels } from './core/brand-guide.ts';
import { renderProposalChoices } from './page/proposal-choices.ts';
import { readSourceImage } from './page/read-source-image.ts';
import { renderSheet } from './sheet/render-sheet.ts';

const input = document.querySelector<HTMLInputElement>('#source-image')!;
const status = document.querySelector<HTMLElement>('#status')!;
const paletteProposals = document.querySelector<HTMLElement>('#palette-proposals')!;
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

  status.textContent = '';
  showBrandGuide(pixels);
});

/** Shows the brand guide of a new source image, with its first proposals kept. */
function showBrandGuide(pixels: SourcePixels): void {
  const guide = generateBrandGuide({ pixels });
  renderSheet(sheet, guide);

  renderProposalChoices(paletteProposals, {
    name: 'palette-proposal',
    legend: 'palette',
    proposals: guide.paletteProposals.map((palette) => ROLES.map((role) => palette[role].colour)),
    kept: 0,
    // The choices stay as they are, so that the keyboard focus is not lost: only the sheet is redrawn.
    onKeep: (palette) => renderSheet(sheet, generateBrandGuide({ pixels, keptProposals: { palette } })),
  });
}
