import './brand/tokens.css';
import './brand/base.css';
import './page/page.css';

import { generateBrandGuide, ROLES, type PaletteKind, type SourcePixels } from './core/brand-guide.ts';
import { renderProposalChoices } from './page/proposal-choices.ts';
import { readSourceImage } from './page/read-source-image.ts';
import { renderSheet } from './sheet/render-sheet.ts';

const input = document.querySelector<HTMLInputElement>('#source-image')!;
const preview = document.querySelector<HTMLImageElement>('#source-preview')!;
const status = document.querySelector<HTMLElement>('#status')!;
const paletteProposals = document.querySelector<HTMLElement>('#palette-proposals')!;
const sheet = document.querySelector<HTMLElement>('#sheet')!;

/** What each kind of palette proposal is called in the page. To move into the message catalogue. */
const PALETTE_KIND_NAMES: Record<PaletteKind, string> = {
  light: 'claire',
  dark: 'sombre',
  dominant: 'dominante',
  vivid: 'vive',
  other: 'autre',
  soft: 'douce',
};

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
  showSourceImage(file);
  showBrandGuide(pixels);
});

/** Shows the source image in use. It is read from the device through a local address: nothing is sent. */
function showSourceImage(file: Blob): void {
  if (preview.src) URL.revokeObjectURL(preview.src);
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
}

/** Shows the brand guide of a new source image, with its first proposals kept. */
function showBrandGuide(pixels: SourcePixels): void {
  const guide = generateBrandGuide({ pixels });
  renderSheet(sheet, guide);

  renderProposalChoices(paletteProposals, {
    name: 'palette-proposal',
    legend: 'palette',
    proposals: guide.paletteProposals.map(({ kind, palette }) => ({
      label: PALETTE_KIND_NAMES[kind],
      colours: ROLES.map((role) => palette[role].colour),
    })),
    kept: 0,
    // The choices stay as they are, so that the keyboard focus is not lost: only the sheet is redrawn.
    onKeep: (palette) => renderSheet(sheet, generateBrandGuide({ pixels, keptProposals: { palette } })),
  });
}
