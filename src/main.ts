import './brand/tokens.css';
import './brand/base.css';
import './page/page.css';

import { completeIntent, generateBrandGuide, ROLES, type BrandGuide, type Intent, type PaletteKind, type SourcePixels, type Treatment } from './core/brand-guide.ts';
import { renderProposalChoices } from './page/proposal-choices.ts';
import { readSourceImage } from './page/read-source-image.ts';
import { renderSheet } from './sheet/render-sheet.ts';

const input = document.querySelector<HTMLInputElement>('#source-image')!;
const preview = document.querySelector<HTMLImageElement>('#source-preview')!;
const status = document.querySelector<HTMLElement>('#status')!;
const paletteProposals = document.querySelector<HTMLElement>('#palette-proposals')!;
const typographyProposals = document.querySelector<HTMLElement>('#typography-proposals')!;
const markProposals = document.querySelector<HTMLElement>('#mark-proposals')!;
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

/** What each treatment of the mark is called in the page. To move into the message catalogue. */
const TREATMENT_NAMES: Record<Treatment, string> = {
  strokes: 'au trait',
  inline: 'filetée',
  'cut-out': 'en creux',
  pixels: 'en pixels',
};

/** What the brand guide on display is made from. Nothing is shown before a source image is chosen. */
let pixels: SourcePixels | undefined;
/** The kept palette proposal, by its kind: its rank may change when the intent does. None before a choice. */
let keptPalette: PaletteKind | undefined;
/** The kept typography proposal, by the family of its headings, which no two proposals share: its rank may change when the intent does. None before a choice. */
let keptTypography: string | undefined;
/** The kept mark proposal, by its treatment. None before a choice. */
let keptMark: Treatment | undefined;
/** Set by a model reading the source image, later; by the development controls until then. */
let intent: Intent = completeIntent();

/** Counts selections, so that a slow decode cannot overwrite a newer brand guide. */
let latestSelection = 0;

input.addEventListener('change', async () => {
  const file = input.files?.[0];
  if (!file) return;
  const selection = ++latestSelection;

  let read;
  try {
    read = await readSourceImage(file);
  } catch {
    // The previous brand guide, if any, stays in place.
    if (selection === latestSelection) status.textContent = 'ce fichier n’est pas une image lisible';
    return;
  }
  if (selection !== latestSelection) return;

  status.textContent = '';
  showSourceImage(file);
  pixels = read;
  keptPalette = undefined;
  keptTypography = undefined;
  keptMark = undefined;
  showBrandGuide();
});

// The controls that set the intent by hand are a development instrument: the condition
// is settled at build time, so a production build leaves the whole module out.
if (import.meta.env.DEV) {
  void import('./dev/intent-controls.ts').then(({ mountIntentControls }) =>
    mountIntentControls(intent, (chosen) => {
      intent = chosen;
      showBrandGuide();
    }),
  );
}

/** Shows the source image in use. It is read from the device through a local address: nothing is sent. */
function showSourceImage(file: Blob): void {
  if (preview.src) URL.revokeObjectURL(preview.src);
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
}

/** Shows the brand guide of the current inputs in the sheet, and its proposals beside it. */
function showBrandGuide(): void {
  if (!pixels) return;
  const source = pixels;
  const guide = showSheet(source);

  renderProposalChoices(paletteProposals, {
    name: 'palette-proposal',
    legend: 'palette',
    proposals: guide.paletteProposals.map(({ kind, palette }) => ({
      label: PALETTE_KIND_NAMES[kind],
      colours: ROLES.map((role) => palette[role].colour),
    })),
    kept: guide.paletteProposals.findIndex(({ palette }) => palette === guide.palette),
    // The choices stay as they are, so that the keyboard focus is not lost: only the sheet is redrawn.
    onKeep: (rank) => {
      keptPalette = guide.paletteProposals[rank]!.kind;
      showSheet(source);
    },
  });

  renderProposalChoices(typographyProposals, {
    name: 'typography-proposal',
    // To move into the message catalogue, with the legend of the palette.
    legend: 'typographie',
    proposals: guide.typographyProposals.map((typography) => ({
      label: typography.families.map(({ name }) => name).join(' + '),
      // The name of a proposal is set in the family of its headings alone: a family of
      // running text is fetched only once its proposal is kept and the sheet shows it.
      typeface: typography.settings.headings.family,
    })),
    kept: guide.typographyProposals.indexOf(guide.typography),
    onKeep: (rank) => {
      keptTypography = guide.typographyProposals[rank]!.settings.headings.family;
      showSheet(source);
    },
  });

  // A mark proposal goes by its name alone: a small drawing beside it would be an icon, which the Arbona brand forbids.
  renderProposalChoices(markProposals, {
    name: 'mark-proposal',
    // To move into the message catalogue, with the other legends.
    legend: 'marque',
    proposals: guide.markProposals.map(({ treatment }) => ({ label: TREATMENT_NAMES[treatment] })),
    kept: guide.markProposals.indexOf(guide.logo.mark),
    onKeep: (rank) => {
      keptMark = guide.markProposals[rank]!.treatment;
      showSheet(source);
    },
  });
}

/** Redraws the sheet alone, from the current inputs. */
function showSheet(pixels: SourcePixels): BrandGuide {
  // A first pass lists the proposals of this intent, to find where the kept ones now rank.
  // When the intent no longer offers a kept proposal, the first one is kept.
  const offered = generateBrandGuide({ pixels, intent });
  const palette = offered.paletteProposals.findIndex(({ kind }) => kind === keptPalette);
  const typography = offered.typographyProposals.findIndex(({ settings }) => settings.headings.family === keptTypography);
  const mark = offered.markProposals.findIndex(({ treatment }) => treatment === keptMark);
  const guide = generateBrandGuide({ pixels, intent, keptProposals: { palette, typography, mark } });
  renderSheet(sheet, guide);
  return guide;
}
