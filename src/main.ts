import './brand/tokens.css';
import './brand/base.css';
import './page/page.css';

import { EXAMPLE_BRAND_NAME, generateBrandGuide, ROLES, type BrandGuide, type Intent, type MarkIdentity, type PaletteKind, type SourcePixels } from './core/brand-guide.ts';
import { readIntent } from './core/reading.ts';
import { exportTokens } from './export/token-export.ts';
import { CATALOGUE, chooseLanguage, LANGUAGES, type Language, type PageMessages } from './messages/catalogue.ts';
import { formatsFor } from './messages/formats.ts';
import { CALIBRATION } from './model/calibration.ts';
import type { ModelEvent } from './model/model-events.ts';
import { createModelReader } from './model/model-reader.ts';
import { EXAMPLE_IMAGE } from './page/example-image.ts';
import { fontFilesOf } from './page/font-files.ts';
import { renderProposalChoices } from './page/proposal-choices.ts';
import { readSourceImage } from './page/read-source-image.ts';
import { renderSheet } from './sheet/render-sheet.ts';

const input = document.querySelector<HTMLInputElement>('#source-image')!;
const preview = document.querySelector<HTMLImageElement>('#source-preview')!;
const status = document.querySelector<HTMLElement>('#status')!;
const useExample = document.querySelector<HTMLAnchorElement>('#use-example')!;
const brandNameField = document.querySelector<HTMLInputElement>('#brand-name')!;

const paletteProposals = document.querySelector<HTMLElement>('#palette-proposals')!;
const typographyProposals = document.querySelector<HTMLElement>('#typography-proposals')!;
const markProposals = document.querySelector<HTMLElement>('#mark-proposals')!;
const sheet = document.querySelector<HTMLElement>('#sheet')!;
const exportLinks = document.querySelector<HTMLElement>('#export-links')!;
const tokenExport = document.querySelector<HTMLAnchorElement>('#token-export')!;
const printLink = document.querySelector<HTMLAnchorElement>('#print-sheet')!;
const logoExport = document.querySelector<HTMLAnchorElement>('#logo-export')!;
const languageSwitch = document.querySelector<HTMLAnchorElement>('#language-switch')!;
const readImageLink = document.querySelector<HTMLAnchorElement>('#read-image')!;

/** The language of the page and of the brand guide: the browser's preference until the visitor switches. Nothing is stored. */
let language: Language = chooseLanguage(navigator.languages);
/** The text of the page, in its language. */
const messages = (): PageMessages => CATALOGUE[language].page;

/** The entries of the page's text that are a text, as an element of the document names them. */
type TextEntry = { [Entry in keyof PageMessages]: PageMessages[Entry] extends string ? Entry : never }[keyof PageMessages];

/** What the status line can say, by its entry in the catalogue. */
type Status = keyof PageMessages['status'];
/** What the status line says, if anything: kept by its entry, so that it is said again in another language. */
let shownStatus: Status | undefined;

/** What the brand guide on display is made from. Nothing is shown before a source image is chosen. */
let pixels: SourcePixels | undefined;
/** The kept palette proposal, by its kind: its rank may change when the intent does. None before a choice. */
let keptPalette: PaletteKind | undefined;
/** The kept typography proposal, by the family of its headings, which no two proposals share: its rank may change when the intent does. None before a choice. */
let keptTypography: string | undefined;
/** The kept mark proposal, by its family and variant, which the order of the marks keeps among the proposals whatever palette is kept. None before a choice. */
let keptMark: MarkIdentity | undefined;
/** The source image file in use, which the model reads. */
let sourceImage: Blob | undefined;
/** The intent the model read in the source image in use. None before its reading: no brand guide shows until then (ADR 0007). */
let readIntentOfImage: Intent | undefined;
/** An intent set by hand with the development controls, which overrides the read one until they are reset. Never in production. */
let handSetIntent: Intent | undefined;
/** Whether the next image waits for a click on the consent link: until the visitor's first click in this visit, and again after a download that failed. */
let askBeforeReading = true;
/** The number of the reading the page waits for: that of the source image in use. A reading of any other image is never shown. */
let awaitedReading = 0;
/** The development controls, once mounted: they show the intent in use. Never in production. */
let intentControls: { show(intent: Intent): void } | undefined;

/** The model, in its worker: started only by the first reading, after the visitor's consent. */
const model = createModelReader();
model.listen(onModelEvent);

/** Counts selections, so that a slow decode cannot overwrite a newer brand guide. */
let latestSelection = 0;

applyLanguage();
useExample.href = EXAMPLE_IMAGE.address;
brandNameField.placeholder = EXAMPLE_BRAND_NAME;

input.addEventListener('change', () => {
  const file = input.files?.[0];
  // The control is emptied, so that choosing the same file again later is a change too.
  input.value = '';
  if (file) void useSourceImage(file);
});

// The example image is fetched from the tool's own origin, then read like a file of the visitor's.
useExample.addEventListener('click', (event) => {
  event.preventDefault();
  void useSourceImage(
    fetch(EXAMPLE_IMAGE.address).then((response) => {
      if (!response.ok) throw new Error(`The example image answered ${response.status}`);
      return response.blob();
    }),
    'exampleUnavailable',
  );
});

// An image may be dropped anywhere on the page. A drop that holds no file is left to the browser.
const holdsFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;
// The elements of the page the dragged file is over, one inside the other: it has left the page when none is left.
let draggedOver = 0;
/** What the status said before the file came over the page: it says so again if the file leaves without being dropped. */
let statusBeforeDrag: Status | undefined;
document.addEventListener('dragenter', (event) => {
  if (!holdsFiles(event)) return;
  if (draggedOver++ > 0) return;
  statusBeforeDrag = shownStatus;
  showStatus('dropHere');
});
document.addEventListener('dragleave', (event) => {
  if (!holdsFiles(event)) return;
  draggedOver = Math.max(0, draggedOver - 1);
  if (draggedOver === 0 && shownStatus === 'dropHere') showStatus(statusBeforeDrag);
});
// Without this the browser refuses the drop.
document.addEventListener('dragover', (event) => {
  if (holdsFiles(event)) event.preventDefault();
});
document.addEventListener('drop', (event) => {
  if (!holdsFiles(event)) return;
  event.preventDefault();
  draggedOver = 0;
  showStatus(undefined);
  const file = event.dataTransfer?.files[0];
  if (file) void useSourceImage(file);
});

// The PDF is made by the browser: its print dialog saves the sheet, with the typefaces in it. Nothing is sent, and no library is needed.
printLink.addEventListener('click', (event) => {
  event.preventDefault();
  // At once when it can be: a browser may refuse a print dialog that does not open in the click itself.
  // A typeface still on its way would be printed as its stand-in: only then does the dialog wait for it.
  if (document.fonts.status === 'loaded') window.print();
  else void document.fonts.ready.then(() => window.print());
});

/** The brand guide on display, which the logo export is made from. */
let displayedGuide: BrandGuide | undefined;
/** The brand guide the logo export link holds the file of, if it holds one. */
let logoMadeFor: BrandGuide | undefined;

// The logo export is made at the first click, since it reads the font files of the brand guide and
// loads the code that draws their letters; that click then follows the link again, to the file.
logoExport.addEventListener('click', (event) => {
  if (logoMadeFor === displayedGuide) return;
  event.preventDefault();
  const guide = displayedGuide!;
  Promise.all([import('./export/logo-export.ts'), fontFilesOf(guide.typography.settings.headings.family)])
    .then(([{ exportLogo }, fontFiles]) => {
      // A brand guide replaced in the meantime is not the one asked for.
      if (guide !== displayedGuide) return;
      setExportAddress(logoExport, new Blob([exportLogo(guide, fontFiles, language)], { type: 'image/svg+xml' }));
      logoMadeFor = guide;
      logoExport.click();
    })
    .catch((error: unknown) => {
      showStatus('logoUnavailable');
      console.error(error);
    });
});

// The other language replaces this one in place: the source image, the kept proposals and the keyboard focus stay.
languageSwitch.addEventListener('click', (event) => {
  event.preventDefault();
  language = otherLanguage();
  applyLanguage();
});

brandNameField.addEventListener('input', () => {
  if (pixels) showSheet(pixels);
});

/**
 * Makes an image the source image, whatever way it came. When it cannot be read, a message
 * says so and the previous brand guide, if any, stays in place.
 */
async function useSourceImage(image: Blob | Promise<Blob>, failure: Status = 'unreadable', readInAdvance?: Intent): Promise<void> {
  const selection = ++latestSelection;

  let blob, analysed;
  try {
    blob = await image;
    analysed = await readSourceImage(blob);
  } catch {
    // The image in use, and its reading under way, stay.
    if (selection === latestSelection) showStatus(failure);
    return;
  }
  if (selection !== latestSelection) return;

  showStatus(undefined);
  showSourceImage(blob);
  pixels = analysed;
  sourceImage = blob;
  awaitedReading = selection;
  // The kept proposals stay, where the next brand guide still offers them.
  readIntentOfImage = readInAdvance;
  if (readInAdvance) {
    intentControls?.show(readInAdvance);
    showBrandGuide();
  } else waitForReading();
}

/** Hides the brand guide until the model has read the image in use: at once once the visitor has agreed, after their click otherwise. */
function waitForReading(): void {
  hideBrandGuide();
  if (handSetIntent) showBrandGuide();
  else if (askBeforeReading) offerReading();
  else readSourceImageWithModel();
}

/** Shows the consent link, with the size of what a click downloads. */
function offerReading(): void {
  readImageLink.hidden = false;
}

// The click is the consent: the model downloads, then reads the image, and every later image in this visit.
readImageLink.addEventListener('click', (event) => {
  event.preventDefault();
  askBeforeReading = false;
  readSourceImageWithModel();
});

/** Asks the model to read the source image in use. Its reading carries the number of the selection, so that only the latest is shown. */
function readSourceImageWithModel(): void {
  if (!sourceImage) return;
  readImageLink.hidden = true;
  showStatus('reading');
  model.read(awaitedReading, sourceImage);
}

/** What the model worker says. Only the reading of the image in use changes the page. */
function onModelEvent(event: ModelEvent): void {
  if (event.type === 'done' && event.reading === awaitedReading) {
    readIntentOfImage = readIntent(event.vector, CALIBRATION);
    if (!handSetIntent) intentControls?.show(readIntentOfImage);
    showStatus(undefined);
    showBrandGuide();
  } else if (event.type === 'error' && event.reading === awaitedReading) {
    showStatus('readingFailed');
    // A download that failed may be tried again: the link comes back.
    if (event.kind === 'download') {
      askBeforeReading = true;
      offerReading();
    }
  }
}

/** Hides the brand guide and its proposals: shown only for an intent the model read, or one set by hand in development. */
function hideBrandGuide(): void {
  sheet.hidden = true;
  exportLinks.hidden = true;
  for (const group of [paletteProposals, typographyProposals, markProposals]) group.hidden = true;
}

// The controls that set the intent by hand are a development instrument: the condition
// is settled at build time, so a production build leaves the whole module out.
if (import.meta.env.DEV) {
  void import('./dev/intent-controls.ts').then(({ mountIntentControls }) => {
    intentControls = mountIntentControls(
      (chosen) => {
        handSetIntent = chosen;
        readImageLink.hidden = true;
        showBrandGuide();
      },
      // A reference image shows at once, at the intent the model read in it in advance.
      (image, read) => void useSourceImage(image, 'unreadable', read),
      () => {
        handSetIntent = undefined;
        if (readIntentOfImage) {
          intentControls?.show(readIntentOfImage);
          showBrandGuide();
        } else if (pixels) waitForReading();
      },
    );
  });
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
  if (!guide) return;

  renderProposalChoices(paletteProposals, {
    name: 'palette-proposal',
    legend: messages().legends.palette,
    proposals: guide.paletteProposals.map(({ kind, palette }) => ({
      label: messages().paletteKinds[kind],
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
    legend: messages().legends.typography,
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
    legend: messages().legends.mark,
    proposals: guide.markProposals.map(({ family }) => ({ label: messages().markFamilies[family] })),
    kept: guide.markProposals.indexOf(guide.logo.mark),
    onKeep: (rank) => {
      const { family, variant } = guide.markProposals[rank]!;
      keptMark = { family, variant };
      showSheet(source);
    },
  });
}

/** Redraws the sheet alone, from the current inputs. Nothing, before the model has read the image: there is no intent yet. */
function showSheet(pixels: SourcePixels): BrandGuide | undefined {
  const intent = handSetIntent ?? readIntentOfImage;
  if (!intent) return undefined;
  // A first pass lists the proposals of this intent, to find where the kept palette and typography now rank.
  // When the intent no longer offers a kept proposal, the first one is kept.
  // An example name stands in for a brand name that is missing or blank.
  const brandName = brandNameField.value.trim() || EXAMPLE_BRAND_NAME;
  const offered = generateBrandGuide({ pixels, brandName, intent });
  const palette = offered.paletteProposals.findIndex(({ kind }) => kind === keptPalette);
  const typography = offered.typographyProposals.findIndex(({ settings }) => settings.headings.family === keptTypography);
  // The mark is kept by its family and variant, which the core finds among its proposals itself.
  const guide = generateBrandGuide({ pixels, brandName, intent, keptProposals: { palette, typography, mark: keptMark } });
  // The source image is shown once more in the specimen, from the same local address as the preview.
  renderSheet(sheet, guide, language, preview.src);
  offerExports(guide);
  return guide;
}

/**
 * Points the download links at the exports of the brand guide on display. A file is made in
 * the page and kept at a local address: following the link saves it, and sends nothing. The
 * logo export is made only when it is asked for: until then its link points at the sheet.
 */
function offerExports(guide: BrandGuide): void {
  displayedGuide = guide;
  setExportAddress(tokenExport, new Blob([exportTokens(guide, language)], { type: 'text/css' }));
  setExportAddress(logoExport, undefined);
  logoMadeFor = undefined;
  exportLinks.hidden = false;
}

/** Gives a download link the local address of a file, freeing the one it held; with no file, the address of the sheet. */
function setExportAddress(link: HTMLAnchorElement, file: Blob | undefined): void {
  if (link.href.startsWith('blob:')) URL.revokeObjectURL(link.href);
  link.href = file ? URL.createObjectURL(file) : '#sheet';
}

/** The language the switch leads to. */
function otherLanguage(): Language {
  return LANGUAGES.find((candidate) => candidate !== language)!;
}

/** Writes the page in its language, and the brand guide on display with it. */
function applyLanguage(): void {
  const text = messages();
  document.documentElement.lang = language;
  document.title = text.title;
  sheet.setAttribute('aria-label', text.sheetLabel);
  // Each element of the document names the entry it shows (index.html).
  for (const element of document.querySelectorAll<HTMLElement>('[data-message]')) element.textContent = text[element.dataset.message as TextEntry];
  for (const image of document.querySelectorAll<HTMLImageElement>('[data-message-alt]')) image.alt = text[image.dataset.messageAlt as TextEntry];
  const files = CATALOGUE[language].exports;
  readImageLink.textContent = text.readImage(formatsFor(language).tenths(__MODEL_DOWNLOAD_BYTES__ / 1e6));
  tokenExport.download = files.tokensFile;
  logoExport.download = files.logoFile;

  // The switch is written in the language it leads to, and says so.
  const other = otherLanguage();
  languageSwitch.textContent = CATALOGUE[other].languageName;
  languageSwitch.lang = other;
  languageSwitch.hreflang = other;

  showStatus(shownStatus);
  showBrandGuide();
  document.querySelector<HTMLElement>('.inputs')!.hidden = false;
}

/** Has the status line say something, or nothing. */
function showStatus(said: Status | undefined): void {
  shownStatus = said;
  status.textContent = said ? messages().status[said] : '';
}
