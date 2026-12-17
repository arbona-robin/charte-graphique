import './brand/tokens.css';
import './brand/base.css';
import './page/page.css';

import {
  EXAMPLE_BRAND_NAME,
  generateBrandGuide,
  ROLES,
  type BrandGuide,
  type Intent,
  type MarkIdentity,
  type PaletteKind,
  type SourcePixels,
} from './core/brand-guide.ts';
import { readIntent } from './core/reading.ts';
import type { ArbonaDashboard } from './dashboard/arbona-dashboard.ts';
import './dashboard/arbona-dashboard.ts';
import { exportTokens } from './export/token-export.ts';
import { CATALOGUE, chooseLanguage, LANGUAGES, type Language, type PageMessages } from './messages/catalogue.ts';
import { formatsFor } from './messages/formats.ts';
import { CALIBRATION } from './model/calibration.ts';
import { modelIsKept } from './model/kept-model.ts';
import type { ModelErrorKind, ModelEvent } from './model/model-events.ts';
import { createModelReader } from './model/model-reader.ts';
import { EXAMPLE_IMAGE } from './page/example-image.ts';
import { fontFilesOf } from './page/font-files.ts';
import { renderProposalChoices } from './page/proposal-choices.ts';
import { markDrawing, paletteBand, typeSample } from './page/proposal-views.ts';
import { readSourceImage } from './page/read-source-image.ts';
import { readingFigure, strongestTrait } from './page/reading-figure.ts';
import { marksForModel } from './page/marks-for-model.ts';
import {
  canReach,
  goTo,
  startFlow,
  STEPS,
  stepState,
  withoutImage,
  type Flow,
  type Given,
  type Step,
} from './page/step-flow.ts';
import { renderSheet } from './sheet/render-sheet.ts';

const element = <Element extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<Element>(selector)!;

const stepList = element('#step-list');
const input = element<HTMLInputElement>('#source-image');
const preview = element<HTMLImageElement>('#source-preview');
const chooseImage = element('#choose-image');
const useExample = element<HTMLAnchorElement>('#use-example');
const removeImageLink = element<HTMLAnchorElement>('#remove-image');
const validateImage = element<HTMLAnchorElement>('#validate-image');
const brandNameField = element<HTMLInputElement>('#brand-name');
const readingExplained = element('#reading-explained');
const readingPreview = element<HTMLImageElement>('#reading-preview');
const readingFigureHolder = element('#reading-figure');
/** The intent and language the reading figure was last drawn for. */
let readingFigureDrawn = '';
const readingTitle = element('#reading-title');
const marksWaiting = element('#marks-waiting');
const markExplained = element('#mark-explained');
const readImageLink = element<HTMLAnchorElement>('#read-image');
const continueReading = element<HTMLAnchorElement>('#continue-reading');
const status = element('#status');

const paletteProposals = element('#palette-proposals');
const typographyProposals = element('#typography-proposals');
const markProposals = element('#mark-proposals');
const sheet = element('#sheet');
const exportLinks = element('#export-links');
const tokenExport = element<HTMLAnchorElement>('#token-export');
const printLink = element<HTMLAnchorElement>('#print-sheet');
const logoExport = element<HTMLAnchorElement>('#logo-export');
const languageSwitch = element<HTMLAnchorElement>('#language-switch');
const dashboard = element<ArbonaDashboard>('arbona-dashboard');

/** The language of the page and of the brand guide: the browser's preference until the visitor switches. Nothing is stored. */
let language: Language = chooseLanguage(navigator.languages);
/** The text of the page, in its language. */
const messages = (): PageMessages => CATALOGUE[language].page;

/** What the status line can say, by its entry in the catalogue. */
type Status = keyof PageMessages['status'];
/** What the status line says, if anything: kept by its entry, so that it is said again in another language. */
let shownStatus: Status | undefined;

/** Where the visitor is among the steps. */
let flow: Flow = startFlow();

/** What the brand guide is made from. Nothing is shown past the image before a source image is chosen. */
let pixels: SourcePixels | undefined;
/** Whether the source image in use is the example image, as the column of steps says. */
let exampleInUse = false;
/** Whether the intent of the source image in use was read in advance by the same model, as the example image's was: it is never presented as read on the visitor's device. */
let intentWasReadInAdvance = false;
/** The kept palette proposal, by its kind: its rank may change when the intent does. None before a choice. */
let keptPalette: PaletteKind | undefined;
/** The kept typography proposal, by the family of its headings, which no two proposals share: its rank may change when the intent does. None before a choice. */
let keptTypography: string | undefined;
/** The kept mark proposal, by its family and variant, which the order of the marks keeps among the proposals whatever palette is kept. None before a choice. */
let keptMark: MarkIdentity | undefined;
/** The source image file in use, which the model reads. */
let sourceImage: Blob | undefined;
/** The intent the model read in the source image in use. None before its reading: no brand guide exists until then (ADR 0007). */
let readIntentOfImage: Intent | undefined;
/** An intent set by hand with the development controls, which overrides the read one until they are reset. Never in production. */
let handSetIntent: Intent | undefined;
/**
 * Whether the next image waits for a click on the consent link: until the visitor's first click,
 * unless the browser keeps the model already, and again after a download that failed.
 */
let askBeforeReading = true;
/** Whether the model failed to read the source image in use, which the consent link may then try again: the model is loaded, and no consent is asked again for the next image. */
let readingFailed = false;
/** Whether the page has looked for the model in the browser's cache: the consent link waits for the answer. */
let keptModelChecked = false;
/** Whether the model is reading the source image in use. */
let readingUnderWay = false;
/** The number of the reading the page waits for: that of the source image in use. A reading of any other image is never shown. */
let awaitedReading = 0;
/** The vector the model gave for the source image in use, which the marks are ranked by closeness to. None for an image no model read here. */
let imageVector: Float32Array | undefined;
/**
 * The order of the marks the model gave (#42), for what it ranked: the source image, the brand
 * name and the intent the marks were drawn for, by a key. None, or another key, until it is given.
 */
let markOrder: { key: string; order: MarkIdentity[] | undefined } | undefined;
/** The ranking asked of the model and not yet answered: its number, its key, and the candidates its images show, in the order sent. */
let rankingUnderWay: { ranking: number; key: string; candidates: MarkIdentity[] } | undefined;
/** Counts the rankings asked, so that only the answer to the latest is kept. */
let latestRanking = 0;

/** The development controls, once mounted: they show the intent in use. Never in production. */
let intentControls: { show(intent: Intent): void } | undefined;

// Offline after a reload (#47): the service worker keeps the site's own files as the page loads them.
// In a production build only: in development the files change at every save.
// The page tells it the files it loaded before it was ready, so that a first visit is kept too.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((error: unknown) => console.error(error));
  void navigator.serviceWorker.ready.then(({ active }) => {
    const loaded = [location.href, ...performance.getEntriesByType('resource').map(({ name }) => name)].filter(
      (address) => address.startsWith(location.origin),
    );
    active?.postMessage({ loaded });
  });
}

/** The model, in its worker: started only by the first reading, after the visitor's consent. */
const model = createModelReader();
model.listen(onModelEvent);
// The dashboard hears every event of the model, and nothing else of the tool.
model.listen((event) => dashboard.hear(event));

/** Counts selections, so that a slow decode cannot overwrite a newer image, nor bring back a removed one. */
let latestSelection = 0;

/** The intent in use: one set by hand in development, or the one the model read. */
const intentInUse = (): Intent | undefined => handSetIntent ?? readIntentOfImage;

/** Whether the intent in use is the one read in advance: an intent set by hand in development is not. */
const intentInUseReadInAdvance = (): boolean => intentWasReadInAdvance && !handSetIntent;

/** What the visitor has given, on which the steps after the image depend. */
const given = (): Given => ({
  image: pixels !== undefined,
  intent: pixels !== undefined && intentInUse() !== undefined,
});

applyLanguage();
useExample.href = EXAMPLE_IMAGE.address;

// A returning visitor agreed to the download once: with the model kept, they are not asked again,
// and an image waiting for its reading is read at once.
void modelIsKept()
  .catch(() => false)
  .then((kept) => {
    keptModelChecked = true;
    if (kept && askBeforeReading) {
      askBeforeReading = false;
      if (sourceImage && !intentInUse() && !readingUnderWay) readSourceImageWithModel();
    }
    render();
  });

// The one link that validates each step leads to the next; greyed, it leads nowhere yet.
const onFollow = (link: HTMLAnchorElement, action: () => void) =>
  link.addEventListener('click', (event) => {
    event.preventDefault();
    if (link.getAttribute('aria-disabled') === 'true') return;
    action();
  });
onFollow(element('#validate-name'), () => showStep('image'));
// The reading step follows the image whatever its reading: it asks for consent, says the model is reading, or says the image is read.
onFollow(validateImage, () => showStep('reading'));
onFollow(continueReading, () => showStep('palette'));
onFollow(element('#validate-palette'), () => showStep('typography'));
onFollow(element('#validate-typography'), () => showStep('mark'));
onFollow(element('#validate-mark'), () => showStep('export'));

// In the one field of its step, the Enter key validates the name, as the form of a single field would.
brandNameField.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  showStep('image');
});
brandNameField.addEventListener('input', () => renderColumn());

input.addEventListener('change', () => {
  const file = input.files?.[0];
  // The control is emptied, so that choosing the same file again later is a change too.
  input.value = '';
  if (file) void useSourceImage(file);
});

// The example image is fetched from the tool's own origin and decoded like a file of the visitor's; its intent was read in advance, so the model is neither downloaded nor asked.
onFollow(
  useExample,
  () =>
    void useSourceImage(
      fetch(EXAMPLE_IMAGE.address).then((response) => {
        if (!response.ok) throw new Error(`The example image answered ${response.status}`);
        return response.blob();
      }),
      { failure: 'exampleUnavailable', example: true, readInAdvance: EXAMPLE_IMAGE.intent },
    ),
);

onFollow(removeImageLink, removeSourceImage);

// An image may be dropped anywhere on the page, at any step. A drop that holds no file is left to the browser.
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
onFollow(printLink, () => {
  // At once when it can be: a browser may refuse a print dialog that does not open in the click itself.
  // A typeface still on its way would be printed as its stand-in: only then does the dialog wait for it.
  if (document.fonts.status === 'loaded') window.print();
  else void document.fonts.ready.then(() => window.print());
});

/** The brand guide on display in the sheet, which the logo export is made from. */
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

// The other language replaces this one in place: the source image, the step, the kept proposals and the keyboard focus stay.
onFollow(languageSwitch, () => {
  language = otherLanguage();
  applyLanguage();
});

/**
 * Each step the visitor moves to is an entry of the browser's history (#63), so that its Back and
 * Forward buttons go from step to step, and Back from the first step leaves the tool. An entry holds
 * the step alone, under this load of the page: the address does not change, and nothing is stored,
 * so that a reload starts again.
 */
interface StepEntry {
  /** The load of the page that made the entry: one left by an earlier load, before a reload, is not this visit's. */
  visit: string;
  step: Step;
  /** Its place among this visit's entries, from 0 for the one the page opened on: it tells Back from Forward. */
  index: number;
  /**
   * The source image in use when the entry was made, by the number of its selection, 0 for none.
   * A step past the image belongs to that image: its entry is passed over once another is in use.
   */
  image: number;
}

const VISIT = crypto.randomUUID();
/** The place of the entry shown among this visit's entries. */
let entryIndex = 0;
/** The entry of a step at the entry shown, for the source image in use, whose number is that of the reading awaited. */
const entryFor = (step: Step): StepEntry => ({ visit: VISIT, step, index: entryIndex, image: awaitedReading });
history.replaceState(entryFor(flow.current), '');

const isStepEntry = (state: unknown): state is StepEntry => (state as StepEntry | null)?.visit === VISIT;

/** Whether an entry's step can be shown now: the name and the image for any image; a later step only for the image it was reached with, and once in reach. */
const entryHolds = (entry: StepEntry): boolean =>
  STEPS.indexOf(entry.step) <= STEPS.indexOf('image') ||
  (entry.image === awaitedReading && canReach(entry.step, given()));

/*
 * Back and Forward show the step of the entry, with the inputs and choices as they are now, and push
 * no entry. An entry that no longer holds (a step past the image, reached with an image since removed
 * or replaced, or out of reach until the image in use is read), or whose step is the one shown, is
 * passed over in the same direction. A press past the last entry that holds, going forward, still
 * does nothing: the browser has no later entry to go on to. This visit's first entry is the name,
 * which always holds. The entries of an earlier load, before a reload, are passed over backwards: a
 * reload starts again, so Back from the name leaves the tool, and Forward into what was left of an
 * earlier load comes back to this visit's first entry.
 */
window.addEventListener('popstate', ({ state }) => {
  if (!isStepEntry(state)) {
    history.go(-1);
    return;
  }
  const direction = Math.sign(state.index - entryIndex);
  entryIndex = state.index;
  if (direction !== 0 && (state.step === flow.current || !entryHolds(state))) {
    history.go(direction);
    return;
  }
  flow = goTo(flow, state.step, given());
  render();
  focusStepTitle();
});

/** Shows a step, if it can be reached, and gives the keyboard focus to its title so that the visitor goes on from there. A step moved to is an entry of the browser's history. */
function showStep(step: Step): void {
  const before = flow.current;
  flow = goTo(flow, step, given());
  render();
  if (flow.current !== before) {
    entryIndex++;
    history.pushState(entryFor(flow.current), '');
  }
  focusStepTitle();
}

/** Gives the keyboard focus to the title of the step shown, so that the visitor goes on from there. */
function focusStepTitle(): void {
  element(`#step-${flow.current} .step-title`).focus();
}

/**
 * Makes an image the source image, whatever way it came. When it cannot be read, a message
 * says so and the image in use, if any, stays in place. A new image brings a visitor past it
 * back to the image step: the steps after it wait for its reading.
 */
async function useSourceImage(
  image: Blob | Promise<Blob>,
  {
    failure = 'unreadable',
    example = false,
    readInAdvance,
  }: { failure?: Status; example?: boolean; readInAdvance?: Intent } = {},
): Promise<void> {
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

  // Where the keyboard focus was on a way to choose an image, it goes on to the validation, since those ways are hidden now.
  const focusWasOnChoice = document.activeElement === input || document.activeElement === useExample;
  const stepBefore = flow.current;
  showStatus(undefined);
  showSourceImage(blob);
  pixels = analysed;
  sourceImage = blob;
  exampleInUse = example;
  awaitedReading = selection;
  readingUnderWay = false;
  readingFailed = false;
  imageVector = undefined;
  rankingUnderWay = undefined;
  flow = withoutImage(flow);
  rewriteEntry();
  // The kept proposals stay, where the next brand guide still offers them.
  readIntentOfImage = readInAdvance;
  intentWasReadInAdvance = readInAdvance !== undefined;
  if (readInAdvance) intentControls?.show(readInAdvance);
  else if (!handSetIntent && !askBeforeReading) readSourceImageWithModel();
  render();
  if (flow.current !== stepBefore) focusStepTitle();
  else if (focusWasOnChoice) validateImage.focus();
}

/** Removes the source image: the ways to choose one come back, and the steps after the image are out of reach again. */
function removeSourceImage(): void {
  // A decode or a reading still under way is never shown.
  latestSelection++;
  awaitedReading = 0;
  readingUnderWay = false;
  readingFailed = false;
  imageVector = undefined;
  rankingUnderWay = undefined;
  pixels = undefined;
  sourceImage = undefined;
  readIntentOfImage = undefined;
  exampleInUse = false;
  intentWasReadInAdvance = false;
  if (preview.src) URL.revokeObjectURL(preview.src);
  preview.removeAttribute('src');
  flow = withoutImage(flow);
  rewriteEntry();
  showStatus(undefined);
  render();
  focusStepTitle();
}

/**
 * Rewrites the entry shown once an image is given or removed: to the step the visitor is brought
 * back to, and for the image now in use, so that Back from there does not lead to the step the
 * entry held for the image before.
 */
function rewriteEntry(): void {
  history.replaceState(entryFor(flow.current), '');
}

// The click is the consent: the model downloads, then reads the image, and every later image in this visit.
onFollow(readImageLink, () => {
  askBeforeReading = false;
  readSourceImageWithModel();
  render();
  // The link is hidden while the model reads: the focus goes to the step's title, beside the status that says so.
  focusStepTitle();
});

/** Asks the model to read the source image in use. Its reading carries the number of the selection, so that only the latest is shown. */
function readSourceImageWithModel(): void {
  if (!sourceImage) return;
  readingUnderWay = true;
  readingFailed = false;
  showStatus('reading');
  model.read(awaitedReading, sourceImage);
}

/** What the status line says of each kind of failure of the model. */
const FAILURES: Record<ModelErrorKind, Status> = {
  unsupported: 'unsupported',
  download: 'downloadFailed',
  reading: 'readingFailed',
};

/** What the model worker says. Only the reading of the image in use changes the page; once read, the reading step shows what the model read, and its link leads on. */
function onModelEvent(event: ModelEvent): void {
  if (event.type === 'done' && event.reading === awaitedReading) {
    imageVector = event.vector;
    readIntentOfImage = readIntent(event.vector, CALIBRATION);
    readingUnderWay = false;
    if (!handSetIntent) intentControls?.show(readIntentOfImage);
    showStatus(undefined);
    render();
  } else if (event.type === 'ranked' && event.ranking === rankingUnderWay?.ranking) {
    const { key, candidates } = rankingUnderWay;
    markOrder = { key, order: event.order.map((rank) => candidates[rank]!) };
    rankingUnderWay = undefined;
    if (shownStatus === 'rankingFailed') showStatus(undefined);
    render();
  } else if (event.type === 'error' && 'ranking' in event) {
    if (event.ranking !== rankingUnderWay?.ranking) return;
    // Without the model's order every candidate is offered: an order it did not give is never shown.
    markOrder = { key: rankingUnderWay.key, order: undefined };
    rankingUnderWay = undefined;
    showStatus('rankingFailed');
    render();
  } else if (event.type === 'error' && 'reading' in event && event.reading === awaitedReading) {
    readingUnderWay = false;
    showStatus(FAILURES[event.kind]);
    // A download that failed is asked for again; a reading that failed may be tried again on the same image.
    // A device that cannot run the model has no use for the link.
    if (event.kind === 'download') askBeforeReading = true;
    readingFailed = event.kind === 'reading';
    render();
  }
}

// The controls that set the intent by hand are a development instrument: the condition
// is settled at build time, so a production build leaves the whole module out.
if (import.meta.env.DEV) {
  void import('./dev/intent-controls.ts').then(({ mountIntentControls }) => {
    intentControls = mountIntentControls(
      (chosen) => {
        handSetIntent = chosen;
        render();
      },
      // A reference image shows at once, at the intent the model read in it in advance, from its palette.
      (image, read) => void useSourceImage(image, { readInAdvance: read }).then(() => showStep('palette')),
      () => {
        handSetIntent = undefined;
        if (readIntentOfImage) intentControls?.show(readIntentOfImage);
        else if (sourceImage && !askBeforeReading && !readingUnderWay) readSourceImageWithModel();
        render();
      },
    );
  });
}

/** Shows the source image in use. It is read from the device through a local address: nothing is sent. */
function showSourceImage(file: Blob): void {
  if (preview.src) URL.revokeObjectURL(preview.src);
  preview.src = URL.createObjectURL(file);
}

/** The brand guide of the current inputs, with the kept proposals. None before the model has read the image: there is no intent yet. */
function currentGuide(): BrandGuide | undefined {
  const intent = intentInUse();
  if (!pixels || !intent) return undefined;
  // A first pass lists the proposals of this intent, to find where the kept palette and typography now rank.
  // When the intent no longer offers a kept proposal, the first one is kept.
  const brandName = brandNameOrExample();
  const offered = generateBrandGuide({ pixels, brandName, intent });
  const palette = offered.paletteProposals.findIndex(({ kind }) => kind === keptPalette);
  const typography = offered.typographyProposals.findIndex(
    ({ settings }) => settings.headings.family === keptTypography,
  );
  // The mark is kept by its family and variant, which the core finds among its proposals itself.
  // The model's order for these marks: ranked here, or, for the example image, read in advance under its own name.
  // Under another name, the example image's order ranks the marks of that name by family alone (#66).
  const ranked = markOrder?.key === rankingKey() ? markOrder.order : undefined;
  const advance = exampleOrder();
  const underExampleName = brandName === EXAMPLE_BRAND_NAME;
  return generateBrandGuide({
    pixels,
    brandName,
    intent,
    markOrder: ranked ?? (underExampleName ? advance : undefined),
    familyOrder: underExampleName ? undefined : advance,
    keptProposals: { palette, typography, mark: keptMark },
  });
}

/** The order of the example image's marks read in advance under the example name, while its intent read in advance is in use. */
function exampleOrder(): MarkIdentity[] | undefined {
  return exampleInUse && intentInUseReadInAdvance() ? EXAMPLE_IMAGE.markOrderFor(EXAMPLE_BRAND_NAME) : undefined;
}

/** Whether the marks are those of the families the model preferred for the example image, drawn from another name than the example's (#66). */
function marksByFamily(): boolean {
  return exampleOrder() !== undefined && brandNameOrExample() !== EXAMPLE_BRAND_NAME;
}

/** What an order of the marks is for: the image the model read, the brand name and the intent the marks are drawn for. */
function rankingKey(): string {
  return `${awaitedReading}|${brandNameOrExample()}|${JSON.stringify(intentInUse())}`;
}

/** Whether the marks wait for the model's order: an image it read here, whose order for these marks has not come. */
function marksAwaitOrder(): boolean {
  return imageVector !== undefined && intentInUse() !== undefined && markOrder?.key !== rankingKey();
}

/**
 * Asks the model to rank the marks by closeness to the source image (#42), once for an image, a
 * brand name and an intent: every candidate drawn in the first palette, as the model reads it.
 * A ranking already asked or given for them is not asked again; one for other inputs is let go.
 */
async function rankMarks(): Promise<void> {
  const intent = intentInUse();
  const key = rankingKey();
  // Not from the name step: a name still being typed is not ranked.
  if (
    flow.current === 'name' ||
    !pixels ||
    !intent ||
    !imageVector ||
    !marksAwaitOrder() ||
    rankingUnderWay?.key === key
  )
    return;
  const ranking = ++latestRanking;
  const { candidates, images: draw } = marksForModel(pixels, brandNameOrExample(), intent);
  rankingUnderWay = { ranking, key, candidates };
  const images = await draw();
  // Inputs changed while the marks were drawn: their ranking is no longer the one awaited.
  if (rankingUnderWay?.ranking !== ranking || !imageVector) return;
  model.rank(ranking, imageVector, images);
}

/** The brand name, or the example name that stands in for a name that is missing or blank. */
function brandNameOrExample(): string {
  return brandNameField.value.trim() || EXAMPLE_BRAND_NAME;
}

/** Draws the page for where the visitor is: the column of steps, and the current step alone. */
function render(): void {
  // A step that can no longer be reached (its intent set by hand, then reset in development) gives way to the image.
  if (!canReach(flow.current, given())) flow = withoutImage(flow);
  const guide = currentGuide();
  renderColumn(guide);
  for (const section of document.querySelectorAll<HTMLElement>('.step'))
    section.hidden = section.dataset.step !== flow.current;
  // An intent read in advance was read by no model in this browser: the dashboard shows no reading for it.
  dashboard.readingShown = !intentInUseReadInAdvance();
  renderStep(flow.current, guide);
  // The status line is said in the step shown, above the link that validates it.
  const section = element(`#step-${flow.current}`);
  const validation = section.querySelector('.step-validate');
  if (validation) validation.before(status);
  else section.append(status);
  // Inputs the marks have no order for yet are ranked: once the image is read, and after a new brand name or intent.
  void rankMarks();
}

/** Writes the column of steps: a step done is a link back to it with what was chosen, the current one plain, those ahead greyed. */
function renderColumn(guide = currentGuide()): void {
  const now = given();
  stepList.replaceChildren(
    ...STEPS.map((step, rank) => {
      const state = stepState(flow, step, now);
      const name = `${rank + 1} ${messages().steps[step].label}`;
      const line = document.createElement('li');
      if (state === 'done') {
        const link = Object.assign(document.createElement('a'), {
          className: 'detail link',
          href: '#',
          textContent: name,
        });
        onFollow(link, () => showStep(step));
        line.append(link);
        const chosen = chosenAt(step, guide);
        if (chosen)
          line.append(
            Object.assign(document.createElement('span'), {
              className: 'detail step-chosen',
              textContent: ` — ${chosen}`,
            }),
          );
      } else {
        const plain = Object.assign(document.createElement('span'), {
          className: `detail step-${state}`,
          textContent: name,
        });
        if (state === 'current') plain.setAttribute('aria-current', 'step');
        line.append(plain);
      }
      return line;
    }),
  );
  // A line cut short at the column's edge (page.css) says itself whole under the pointer.
  for (const line of stepList.children) {
    if (line.scrollWidth > line.clientWidth) (line as HTMLElement).title = line.textContent!;
  }
}

/** What was chosen at a step, in words, for the column. */
function chosenAt(step: Step, guide: BrandGuide | undefined): string | undefined {
  const text = messages();
  switch (step) {
    case 'name':
      return brandNameOrExample();
    case 'image':
      return pixels ? (exampleInUse ? text.chosen.exampleImage : text.chosen.ownImage) : undefined;
    case 'reading':
      if (!intentInUse()) return undefined;
      // The intent of the example image was read in advance, and is said to be; the visitor's own reading by its strongest trait.
      return intentInUseReadInAdvance()
        ? text.chosen.readInAdvance
        : (strongestTrait(intentInUse()!, text.readingFigure) ?? text.chosen.read);
    case 'palette':
      return guide && text.paletteKinds[guide.paletteProposals.find(({ palette }) => palette === guide.palette)!.kind];
    case 'typography':
      return guide && familiesOf(guide.typography);
    case 'mark':
      // No mark is named before the model has given the order it is chosen from.
      return guide && !marksAwaitOrder() ? text.markFamilies[guide.logo.mark.family] : undefined;
    case 'export':
      return undefined;
  }
}

/** The name of a typography: its families. */
const familiesOf = (typography: BrandGuide['typography']) => typography.families.map(({ name }) => name).join(' + ');

/** Fills the current step: its place among the steps, and what it shows of the inputs and the brand guide. */
function renderStep(step: Step, guide: BrandGuide | undefined): void {
  element(`#step-${step} .step-count`).textContent = messages().stepCount(STEPS.indexOf(step) + 1, STEPS.length);
  const hasImage = pixels !== undefined;
  const read = intentInUse() !== undefined;

  setShown(preview, hasImage);
  setShown(removeImageLink, hasImage);
  setEnabled(validateImage, hasImage);
  // Once an image is in place, the ways to choose one are hidden: its removal brings them back.
  setShown(input, !hasImage);
  setShown(chooseImage, !hasImage);
  setShown(useExample, !hasImage);

  const askingConsent =
    hasImage && !read && !readingUnderWay && keptModelChecked && (askBeforeReading || readingFailed);
  setShown(readImageLink, askingConsent);
  // An intent read in advance is never presented as read on the visitor's device (ADR 0007): the step says so in its own words.
  const reading = messages().steps.reading;
  const megabytes = (bytes: number) => formatsFor(language).tenths(bytes / 1e6);
  const inAdvance = intentInUseReadInAdvance();
  readingTitle.textContent = inAdvance ? reading.titleReadInAdvance : read ? reading.titleRead : reading.title;
  readingExplained.textContent = inAdvance
    ? reading.explainedReadInAdvance
    : read
      ? reading.explainedRead
      : reading.explained(megabytes(__MODEL_DOWNLOAD_BYTES__.model), megabytes(__MODEL_DOWNLOAD_BYTES__.engine));
  // Once read, the step shows the image and what the model read in it, from the intent in use (#48).
  setShown(readingPreview, read);
  setShown(readingFigureHolder, read);
  const intent = intentInUse();
  if (step === 'reading' && intent) {
    readingPreview.src = preview.src;
    // Drawn again only when what it says changes: drawn anew, its strokes would come in a second time.
    const drawn = `${JSON.stringify(intent)}|${language}`;
    if (drawn !== readingFigureDrawn) {
      readingFigureHolder.replaceChildren(readingFigure(intent, messages().readingFigure));
      readingFigureDrawn = drawn;
    }
  }
  // The link onwards stands where the consent does not, greyed until the image is read.
  setShown(continueReading, !askingConsent);
  setEnabled(continueReading, read);

  if (guide && step === 'palette') showPaletteProposals(guide);
  if (guide && step === 'typography') showTypographyProposals(guide);
  // The marks wait for the model's order, saying so; the order once given, they are proposed in it.
  const waiting = marksAwaitOrder();
  // The step's sentence never says the model ranked drawings it did not rank (ADR 0007).
  markExplained.textContent = marksByFamily()
    ? messages().steps.mark.explainedByFamily
    : messages().steps.mark.explained;
  setShown(marksWaiting, waiting);
  setEnabled(element<HTMLAnchorElement>('#validate-mark'), !waiting);
  markProposals.hidden = waiting;
  if (guide && step === 'mark' && !waiting) showMarkProposals(guide);

  // The sheet shows at the export step only, with the exports.
  // The sheet waits for the model's order too: its logo is a mark the order chooses.
  setShown(element('#export-waiting'), step === 'export' && waiting);
  const exporting = guide !== undefined && step === 'export' && !waiting;
  sheet.hidden = !exporting;
  exportLinks.hidden = !exporting;
  if (exporting) {
    renderSheet(sheet, guide, language);
    offerExports(guide);
  }
}

/**
 * Offers a validation in use, or greyed and out of use: shown either way, so that the visitor sees
 * where the step leads, but out of the keyboard's way and followed nowhere until it can be.
 */
function setEnabled(link: HTMLAnchorElement, enabled: boolean): void {
  if (enabled) {
    link.removeAttribute('aria-disabled');
    link.removeAttribute('tabindex');
  } else {
    link.setAttribute('aria-disabled', 'true');
    link.tabIndex = -1;
  }
}

/** Shows or hides an element, and the paragraph that holds it alone, so that no empty line is left. */
function setShown(shown: HTMLElement, visible: boolean): void {
  shown.hidden = !visible;
  const holder = shown.parentElement!;
  if (holder.tagName === 'P' && holder.childElementCount === 1) holder.hidden = !visible;
}

function showPaletteProposals(guide: BrandGuide): void {
  renderProposalChoices(paletteProposals, {
    name: 'palette-proposal',
    legend: messages().legends.palette,
    arrangement: 'stacked',
    proposals: guide.paletteProposals.map(({ kind, palette }) => ({
      label: messages().paletteKinds[kind],
      view: paletteBand(ROLES.map((role) => palette[role].colour)),
    })),
    kept: guide.paletteProposals.findIndex(({ palette }) => palette === guide.palette),
    // The choices stay as they are, so that the keyboard focus is not lost: the column alone is written again, with what is kept.
    chosenWord: messages().chosenProposal,
    onKeep: (rank) => {
      keptPalette = guide.paletteProposals[rank]!.kind;
      renderColumn();
    },
  });
}

function showTypographyProposals(guide: BrandGuide): void {
  renderProposalChoices(typographyProposals, {
    name: 'typography-proposal',
    legend: messages().legends.typography,
    arrangement: 'stacked',
    proposals: guide.typographyProposals.map((typography) => ({
      label: familiesOf(typography),
      view: typeSample(
        typography.settings.headings,
        typography.settings.body,
        guide.logo.brandName,
        messages().typographySample,
      ),
    })),
    kept: guide.typographyProposals.indexOf(guide.typography),
    chosenWord: messages().chosenProposal,
    onKeep: (rank) => {
      keptTypography = guide.typographyProposals[rank]!.settings.headings.family;
      renderColumn();
    },
  });
}

/** The marks, drawn large on the background of the kept palette: they are what is chosen, as a palette's colours are, so drawing them is no icon. */
function showMarkProposals(guide: BrandGuide): void {
  renderProposalChoices(markProposals, {
    name: 'mark-proposal',
    legend: messages().legends.mark,
    arrangement: 'side-by-side',
    proposals: guide.markProposals.map((mark) => ({
      label: messages().markFamilies[mark.family],
      view: markDrawing(mark, guide.palette.background.colour),
    })),
    kept: guide.markProposals.indexOf(guide.logo.mark),
    chosenWord: messages().chosenProposal,
    onKeep: (rank) => {
      const { family, variant } = guide.markProposals[rank]!;
      keptMark = { family, variant };
      renderColumn();
    },
  });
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

/** The text of an entry of the page, by its path ("steps.name.title"), as an element of the document names it. */
function entryText(path: string): string {
  return path
    .split('.')
    .reduce<unknown>((entries, key) => (entries as Record<string, unknown>)[key], messages()) as string;
}

/** Writes the page in its language, and the step on display with it. */
function applyLanguage(): void {
  const text = messages();
  document.documentElement.lang = language;
  document.title = text.title;
  document.querySelector('meta[name="description"]')?.setAttribute('content', text.description);
  sheet.setAttribute('aria-label', text.sheetLabel);
  stepList.parentElement!.setAttribute('aria-label', text.stepsLabel);
  // Each element of the document names the entry it shows (index.html).
  for (const shown of document.querySelectorAll<HTMLElement>('[data-message]'))
    shown.textContent = entryText(shown.dataset.message!);
  for (const image of document.querySelectorAll<HTMLImageElement>('[data-message-alt]'))
    image.alt = entryText(image.dataset.messageAlt!);
  brandNameField.placeholder = text.brandNameExample(EXAMPLE_BRAND_NAME);
  const files = CATALOGUE[language].exports;
  dashboard.speak(CATALOGUE[language].dashboard, formatsFor(language).tenths);
  tokenExport.download = files.tokensFile;
  logoExport.download = files.logoFile;

  // The switch is written in the language it leads to, and says so.
  const other = otherLanguage();
  languageSwitch.textContent = CATALOGUE[other].languageName;
  languageSwitch.lang = other;
  languageSwitch.hreflang = other;

  showStatus(shownStatus);
  render();
}

/** Has the status line say something, or nothing. */
function showStatus(said: Status | undefined): void {
  shownStatus = said;
  status.textContent = said ? messages().status[said] : '';
}
