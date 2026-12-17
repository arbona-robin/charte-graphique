/**
 * The content of the step shown: its place among the steps, the image and its ways to be chosen,
 * the reading and its consent, the proposals to keep, and the sheet with its exports.
 */
import { keptPaletteRank, ROLES, type BrandGuide, type Intent } from '../core/brand-guide.ts';
import { CATALOGUE, type Language } from '../messages/catalogue.ts';
import { formatsFor } from '../messages/formats.ts';
import { renderSheet } from '../sheet/render-sheet.ts';
import { element, setEnabled, setShown } from './elements.ts';
import type { KeptProposal } from './kept-proposals.ts';
import { renderProposalChoices } from './proposal-choices.ts';
import { familiesOf, markDrawing, paletteBand, typeSample } from './proposal-views.ts';
import { readingFigure } from './reading-figure.ts';
import { STEPS, type Step } from './step-flow.ts';

/** What the step shown depends on, besides the brand guide. */
interface StepViewInputs {
  language: Language;
  hasImage: boolean;
  /** Whether the source image in use is the example image, credited beside it. */
  exampleInUse: boolean;
  intent: Intent | undefined;
  intentReadInAdvance: boolean;
  askingConsent: boolean;
  /** Whether the marks wait for the model's order. */
  marksAwaited: boolean;
  /** Whether the marks are those of the families the model preferred for the example image. */
  marksByFamily: boolean;
}

/**
 * Returns how to fill the step shown and how to show the source image. A proposal kept is handed to
 * `keep`, and the brand guide shown in the sheet to `offerExports`.
 */
export function createStepViews(
  present: () => StepViewInputs,
  keep: (guide: BrandGuide, proposal: KeptProposal, rank: number) => void,
  offerExports: (guide: BrandGuide) => void,
) {
  const input = element<HTMLInputElement>('#source-image');
  const preview = element<HTMLImageElement>('#source-preview');
  const exampleCredit = element('#example-credit');
  const chooseImage = element('#choose-image');
  const useExample = element<HTMLAnchorElement>('#use-example');
  const removeImageLink = element<HTMLAnchorElement>('#remove-image');
  const validateImage = element<HTMLAnchorElement>('#validate-image');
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
  const paletteProposals = element('#palette-proposals');
  const typographyProposals = element('#typography-proposals');
  const markProposals = element('#mark-proposals');
  const sheet = element('#sheet');
  const exportLinks = element('#export-links');

  /** Fills the current step: its place among the steps, and what it shows of the inputs and the brand guide. */
  function draw(step: Step, guide: BrandGuide | undefined): void {
    const {
      language,
      hasImage,
      exampleInUse,
      intent,
      intentReadInAdvance,
      askingConsent,
      marksAwaited: waiting,
      marksByFamily,
    } = present();
    const messages = CATALOGUE[language].page;
    element(`#step-${step} .step-count`).textContent = messages.stepCount(STEPS.indexOf(step) + 1, STEPS.length);
    const read = intent !== undefined;

    setShown(preview, hasImage);
    setShown(exampleCredit, hasImage && exampleInUse);
    setShown(removeImageLink, hasImage);
    setEnabled(validateImage, hasImage);
    // Once an image is in place, the ways to choose one are hidden: its removal brings them back.
    setShown(input, !hasImage);
    setShown(chooseImage, !hasImage);
    setShown(useExample, !hasImage);

    setShown(readImageLink, askingConsent);
    // An intent read in advance is never presented as read on the visitor's device (ADR 0007): the step says so in its own words.
    const reading = messages.steps.reading;
    const megabytes = (bytes: number) => formatsFor(language).tenths(bytes / 1e6);
    readingTitle.textContent = intentReadInAdvance
      ? reading.titleReadInAdvance
      : read
        ? reading.titleRead
        : reading.title;
    readingExplained.textContent = intentReadInAdvance
      ? reading.explainedReadInAdvance
      : read
        ? reading.explainedRead
        : reading.explained(megabytes(__MODEL_DOWNLOAD_BYTES__.model), megabytes(__MODEL_DOWNLOAD_BYTES__.engine));
    // Once read, the step shows the image and what the model read in it, from the intent in use (#48).
    setShown(readingPreview, read);
    setShown(readingFigureHolder, read);
    if (step === 'reading' && intent) {
      readingPreview.src = preview.src;
      // Drawn again only when what it says changes: drawn anew, its strokes would come in a second time.
      const drawn = `${JSON.stringify(intent)}|${language}`;
      if (drawn !== readingFigureDrawn) {
        readingFigureHolder.replaceChildren(readingFigure(intent, messages.readingFigure));
        readingFigureDrawn = drawn;
      }
    }
    // The link onwards stands where the consent does not, greyed until the image is read.
    setShown(continueReading, !askingConsent);
    setEnabled(continueReading, read);

    if (guide && step === 'palette') showPaletteProposals(guide, language);
    if (guide && step === 'typography') showTypographyProposals(guide, language);
    // The marks wait for the model's order, saying so; the order once given, they are proposed in it.
    // The step's sentence never says the model ranked drawings it did not rank (ADR 0007).
    markExplained.textContent = marksByFamily ? messages.steps.mark.explainedByFamily : messages.steps.mark.explained;
    setShown(marksWaiting, waiting);
    setEnabled(element<HTMLAnchorElement>('#validate-mark'), !waiting);
    markProposals.hidden = waiting;
    if (guide && step === 'mark' && !waiting) showMarkProposals(guide, language);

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

  function showPaletteProposals(guide: BrandGuide, language: Language): void {
    const messages = CATALOGUE[language].page;
    renderProposalChoices(paletteProposals, {
      name: 'palette-proposal',
      legend: messages.legends.palette,
      arrangement: 'stacked',
      proposals: guide.paletteProposals.map(({ kind, palette }) => ({
        label: messages.paletteKinds[kind],
        view: paletteBand(ROLES.map((role) => palette[role].colour)),
      })),
      kept: keptPaletteRank(guide),
      // The choices stay as they are, so that the keyboard focus is not lost: the column alone is written again, with what is kept.
      chosenWord: messages.chosenProposal,
      onKeep: (rank) => keep(guide, 'palette', rank),
    });
  }

  function showTypographyProposals(guide: BrandGuide, language: Language): void {
    const messages = CATALOGUE[language].page;
    renderProposalChoices(typographyProposals, {
      name: 'typography-proposal',
      legend: messages.legends.typography,
      arrangement: 'stacked',
      proposals: guide.typographyProposals.map((typography) => ({
        label: familiesOf(typography),
        view: typeSample(
          typography.settings.headings,
          typography.settings.body,
          guide.logo.brandName,
          messages.typographySample,
        ),
      })),
      kept: guide.typographyProposals.indexOf(guide.typography),
      chosenWord: messages.chosenProposal,
      onKeep: (rank) => keep(guide, 'typography', rank),
    });
  }

  /** The marks, drawn large on the background of the kept palette: they are what is chosen, as a palette's colours are, so drawing them is no icon. */
  function showMarkProposals(guide: BrandGuide, language: Language): void {
    const messages = CATALOGUE[language].page;
    renderProposalChoices(markProposals, {
      name: 'mark-proposal',
      legend: messages.legends.mark,
      arrangement: 'side-by-side',
      proposals: guide.markProposals.map((mark) => ({
        label: messages.markFamilies[mark.family],
        view: markDrawing(mark, guide.palette.background.colour),
      })),
      kept: guide.markProposals.indexOf(guide.logo.mark),
      chosenWord: messages.chosenProposal,
      onKeep: (rank) => keep(guide, 'mark', rank),
    });
  }

  return {
    draw,
    /**
     * Shows the source image in use, or none. It is read from the device through a local address:
     * nothing is sent. The address of the image before is freed.
     */
    showSourceImage(file: Blob | undefined): void {
      if (preview.src) URL.revokeObjectURL(preview.src);
      if (file) preview.src = URL.createObjectURL(file);
      else preview.removeAttribute('src');
    },
  };
}
