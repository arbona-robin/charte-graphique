/**
 * The page of the brand guide generator: wires the modules of src/page together, draws the page
 * for where the visitor is, and moves from step to step.
 */
import './brand/tokens.css';
import './brand/base.css';
import './page/page.css';

import { nameOrExample, type Intent } from './core/brand-guide.ts';
import type { ArbonaDashboard } from './dashboard/arbona-dashboard.ts';
import './dashboard/arbona-dashboard.ts';
import { modelIsKept } from './model/kept-model.ts';
import { createModelReader } from './model/model-reader.ts';
import { keepOffline } from './offline/register.ts';
import { listenForDrops } from './page/drop-image.ts';
import { element, onFollow, setShown } from './page/elements.ts';
import { EXAMPLE_IMAGE } from './page/example-image.ts';
import { createExportLinks } from './page/export-links.ts';
import { createImageInUse } from './page/image-in-use.ts';
import { createKeptProposals } from './page/kept-proposals.ts';
import { createMarkRanking } from './page/mark-ranking.ts';
import { createPageLanguage } from './page/page-language.ts';
import { readSourceImage } from './page/read-source-image.ts';
import { createStepColumn } from './page/step-column.ts';
import { canReach, goTo, startFlow, withoutImage, type Flow, type Step } from './page/step-flow.ts';
import { createStepHistory } from './page/step-history.ts';
import { createStepViews } from './page/step-views.ts';

const input = element<HTMLInputElement>('#source-image');
const useExample = element<HTMLAnchorElement>('#use-example');
const validateImage = element<HTMLAnchorElement>('#validate-image');
const brandNameField = element<HTMLInputElement>('#brand-name');
const status = element('#status');
const dashboard = element<ArbonaDashboard>('arbona-dashboard');
const explainer = element('#explainer');
const explainerLink = element<HTMLAnchorElement>('#explainer-link');

const pageLanguage = createPageLanguage();
const showStatus = pageLanguage.say;

/** Where the visitor is among the steps. */
let flow: Flow = startFlow();

/** The development controls, once mounted: they show the intent in use. Never in production. */
let intentControls: { show(intent: Intent): void } | undefined;

keepOffline(pageLanguage.address());

/** The model, in its worker: started only by the first reading, after the visitor's consent. */
const model = createModelReader();
/** The source image in use, its reading and its intent. */
const sourceImage = createImageInUse({
  decode: readSourceImage,
  model,
  say: showStatus,
  showIntent: (intent) => intentControls?.show(intent),
  placed: showNewImage,
});
/** The order of the marks asked of the model for the present inputs. */
const markRanking = createMarkRanking(model, () => ({
  pixels: sourceImage.pixels(),
  brandName: nameOrExample(brandNameField.value),
  intent: sourceImage.intent(),
  reading: sourceImage.reading(),
  vector: sourceImage.vector(),
  exampleReadInAdvance: sourceImage.isExample() && sourceImage.intentReadInAdvance(),
}));
/** The proposals kept, and the brand guide of the present inputs with them. */
const keptProposals = createKeptProposals(() => ({
  pixels: sourceImage.pixels(),
  brandName: nameOrExample(brandNameField.value),
  intent: sourceImage.intent(),
  ...markRanking.orders(),
}));
const exportFiles = createExportLinks(pageLanguage.language, () => nameOrExample(brandNameField.value), pageLanguage);
const stepColumn = createStepColumn(
  () => ({
    language: pageLanguage.language(),
    flow,
    given: sourceImage.given(),
    brandName: nameOrExample(brandNameField.value),
    exampleInUse: sourceImage.isExample(),
    intent: sourceImage.intent(),
    intentReadInAdvance: sourceImage.intentReadInAdvance(),
    marksAwaited: markRanking.awaited(),
  }),
  showStep,
);
const stepViews = createStepViews(
  () => ({
    language: pageLanguage.language(),
    hasImage: sourceImage.pixels() !== undefined,
    exampleInUse: sourceImage.isExample(),
    intent: sourceImage.intent(),
    intentReadInAdvance: sourceImage.intentReadInAdvance(),
    askingConsent: sourceImage.askingConsent(),
    marksAwaited: markRanking.awaited(),
    marksByFamily: markRanking.byFamily(),
  }),
  (guide, proposal, rank) => {
    keptProposals.keep(guide, proposal, rank);
    // The choices stay as they are, so that the keyboard focus is not lost: the column alone is written again, with what is kept.
    renderColumn();
  },
  (guide) => exportFiles.offer(guide),
);
// What the model worker says. Only the reading of the image in use, and the ranking of its marks,
// change the page; once read, the reading step shows what the model read, and its link leads on.
model.listen((event) => {
  if (sourceImage.hear(event)) {
    render();
    return;
  }
  const ranked = markRanking.hear(event);
  if (ranked === 'ranked' && pageLanguage.said() === 'rankingFailed') showStatus(undefined);
  if (ranked === 'failed') showStatus('rankingFailed');
  if (ranked) render();
});
// The dashboard hears every event of the model, and nothing else of the tool.
model.listen((event) => dashboard.hear(event));

pageLanguage.write();
render();
useExample.href = EXAMPLE_IMAGE.address;

// A returning visitor agreed to the download once: with the model kept, they are not asked again,
// and an image waiting for its reading is read at once.
void modelIsKept()
  .catch(() => false)
  .then((kept) => {
    sourceImage.heardKeptModel(kept);
    render();
  });

// The one link that validates each step leads to the next; greyed, it leads nowhere yet.
onFollow(element('#validate-name'), () => showStep('image'));
// The reading step follows the image whatever its reading: it asks for consent, says the model is reading, or says the image is read.
onFollow(validateImage, () => showStep('reading'));
onFollow(element('#continue-reading'), () => showStep('palette'));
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
  if (file) void sourceImage.use(file);
});

// The example image is fetched from the tool's own origin and decoded like a file of the visitor's; its intent was read in advance, so the model is neither downloaded nor asked.
onFollow(
  useExample,
  () =>
    void sourceImage.use(
      fetch(EXAMPLE_IMAGE.address).then((response) => {
        if (!response.ok) throw new Error(`The example image answered ${response.status}`);
        return response.blob();
      }),
      { failure: 'exampleUnavailable', example: true, readInAdvance: EXAMPLE_IMAGE.intent },
    ),
);

onFollow(element('#remove-image'), removeSourceImage);

// The link of the first screen is a real link to the explainer. A fragment navigation would add an entry of the
// history with no step, which the step history passes over by going back: with the script, the page goes to the
// explainer in place. It scrolls there smoothly, so that the visitor sees they are still on the same page, and at
// once for a visitor who asks for less motion. The keyboard focus goes to the explainer's first heading without
// scrolling, so that the visitor reads on from there and the smooth scroll is not cut short.
onFollow(explainerLink, () => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  explainer.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
  explainer.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
});

listenForDrops(pageLanguage, (file) => void sourceImage.use(file));

/**
 * Whether the visitor has work in progress, which loading the other page would lose: nothing is
 * stored. A brand name typed, a source image chosen, or a proposal kept, which outlives a removed image.
 */
const workInProgress = (): boolean =>
  brandNameField.value.trim() !== '' || sourceImage.chosen() || keptProposals.anyKept();

// The link to the other language is a real link: the browser opens the other page. With work in progress, a plain
// click switches the language in place instead (ADR 0019): the source image, the step, the kept proposals and the
// keyboard focus stay, and the address becomes the other page's. A click for a new tab or a window is the browser's.
element<HTMLAnchorElement>('#language-switch').addEventListener('click', (event) => {
  const plain = event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  if (!plain || !workInProgress()) return;
  event.preventDefault();
  pageLanguage.switchLanguage();
  render();
  // The page of this language is kept offline too, from the files already loaded and its own document.
  keepOffline(pageLanguage.address(), { update: true });
});

const stepHistory = createStepHistory(
  () => ({
    step: flow.current,
    image: sourceImage.reading(),
    given: sourceImage.given(),
    address: pageLanguage.address(),
  }),
  (step) => {
    flow = goTo(flow, step, sourceImage.given());
    render();
    focusStepTitle();
  },
);

/** Shows a step, if it can be reached, and gives the keyboard focus to its title so that the visitor goes on from there. A step moved to is an entry of the browser's history. */
function showStep(step: Step): void {
  const before = flow.current;
  flow = goTo(flow, step, sourceImage.given());
  render();
  if (flow.current !== before) stepHistory.add();
  focusStepTitle();
}

/** Gives the keyboard focus to the title of the step shown, so that the visitor goes on from there. */
function focusStepTitle(): void {
  element(`#step-${flow.current} .step-title`).focus();
}

/**
 * Shows the page for a new source image, once it is in use. A new image brings a visitor past it
 * back to the image step: the steps after it wait for its reading.
 */
function showNewImage(file: Blob): void {
  // Where the keyboard focus was on a way to choose an image, it goes on to the validation, since those ways are hidden now.
  const focusWasOnChoice = document.activeElement === input || document.activeElement === useExample;
  const stepBefore = flow.current;
  stepViews.showSourceImage(file);
  markRanking.letGo();
  flow = withoutImage(flow);
  stepHistory.rewrite();
  // The kept proposals stay, where the next brand guide still offers them.
  render();
  if (flow.current !== stepBefore) focusStepTitle();
  else if (focusWasOnChoice) validateImage.focus();
}

/** Removes the source image: the ways to choose one come back, and the steps after the image are out of reach again. */
function removeSourceImage(): void {
  sourceImage.remove();
  markRanking.letGo();
  stepViews.showSourceImage(undefined);
  flow = withoutImage(flow);
  stepHistory.rewrite();
  showStatus(undefined);
  render();
  focusStepTitle();
}

// The click is the consent: the model downloads, then reads the image, and every later image in this visit.
onFollow(element('#read-image'), () => {
  sourceImage.consent();
  render();
  // The link is hidden while the model reads: the focus goes to the step's title, beside the status that says so.
  focusStepTitle();
});

// The controls that set the intent by hand are a development instrument: the condition
// is settled at build time, so a production build leaves the whole module out.
if (import.meta.env.DEV) {
  void import('./dev/intent-controls.ts').then(({ mountIntentControls }) => {
    intentControls = mountIntentControls(
      (chosen) => {
        sourceImage.setIntentByHand(chosen);
        render();
      },
      // A reference image shows at once, at the intent the model read in it in advance, from its palette.
      (reference, read) => void sourceImage.use(reference, { readInAdvance: read }).then(() => showStep('palette')),
      () => {
        sourceImage.setIntentByHand(undefined);
        render();
      },
    );
  });
}

/** Draws the page for where the visitor is: the column of steps, and the current step alone. */
function render(): void {
  // A step that can no longer be reached (its intent set by hand, then reset in development) gives way to the image.
  if (!canReach(flow.current, sourceImage.given())) flow = withoutImage(flow);
  const guide = keptProposals.guide();
  renderColumn(guide);
  for (const section of document.querySelectorAll<HTMLElement>('.step'))
    section.hidden = section.dataset.step !== flow.current;
  // The explainer and the link that announces it stand at the name step alone, where the visitor has not started (ADR 0021).
  explainer.hidden = flow.current !== 'name';
  setShown(explainerLink, flow.current === 'name');
  // An intent read in advance was read by no model in this browser: the dashboard shows no reading for it.
  dashboard.readingShown = !sourceImage.intentReadInAdvance();
  stepViews.draw(flow.current, guide);
  // The status line is said in the step shown, above the link that validates it.
  const section = element(`#step-${flow.current}`);
  const validation = section.querySelector('.step-validate');
  if (validation) validation.before(status);
  else section.append(status);
  // Inputs the marks have no order for yet are ranked: once the image is read, and after a new brand name or intent.
  // Not from the name step: a name still being typed is not ranked.
  if (flow.current !== 'name') void markRanking.ask();
}

/** Writes the column of steps, for the brand guide of the present inputs unless it is given. */
function renderColumn(guide = keptProposals.guide()): void {
  stepColumn.draw(guide);
}
