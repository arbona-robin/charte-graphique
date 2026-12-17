/**
 * The source image in use and what is known of it: its pixels, whether it is the example image,
 * the model's reading of it and the consent that reading waits for, and its intent, read by the
 * model, read in advance or set by hand in development. It touches no element of the page: what
 * the status line should say, and the image once in use, are told through callbacks.
 */
import type { Intent, SourcePixels } from '../core/brand-guide.ts';
import { readIntent } from '../core/reading.ts';
import { CALIBRATION } from '../model/calibration.ts';
import type { ModelErrorKind, ModelEvent } from '../model/model-events.ts';
import type { Status } from './page-language.ts';
import type { Given } from './step-flow.ts';

/** What the status line says of each kind of failure of the model. */
const FAILURES: Record<ModelErrorKind, Status> = {
  unsupported: 'unsupported',
  download: 'downloadFailed',
  reading: 'readingFailed',
};

interface ImageInUseNeeds {
  /** Decodes an image file into the pixels the brand guide is made from; rejects a file that is no image. */
  decode(file: Blob): Promise<SourcePixels>;
  /** The model, asked to read an image under the number of its selection. */
  model: { read(reading: number, image: Blob): void };
  /** Has the status line say something, or nothing. */
  say(status: Status | undefined): void;
  /** Shows the intent read in the image in use to the development controls, if they are mounted. */
  showIntent(intent: Intent): void;
  /** Shows the page for a new source image, once it is in use and its intent sought. */
  placed(file: Blob): void;
}

export function createImageInUse({ decode, model, say, showIntent, placed }: ImageInUseNeeds) {
  /** What the brand guide is made from. Nothing is shown past the image before a source image is chosen. */
  let pixels: SourcePixels | undefined;
  /** Whether the source image in use is the example image, as the column of steps says. */
  let exampleInUse = false;
  /** Whether the intent of the source image in use was read in advance by the same model, as the example image's was: it is never presented as read on the visitor's device. */
  let intentWasReadInAdvance = false;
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
  /** Counts selections, so that a slow decode cannot overwrite a newer image, nor bring back a removed one. */
  let latestSelection = 0;
  /** Whether the latest image chosen is still being decoded: it is chosen, though not in use yet. */
  let decoding = false;

  /** The intent in use: one set by hand in development, or the one the model read. */
  const intentInUse = (): Intent | undefined => handSetIntent ?? readIntentOfImage;

  /** Asks the model to read the source image in use. Its reading carries the number of the selection, so that only the latest is shown. */
  function read(): void {
    if (!sourceImage) return;
    readingUnderWay = true;
    readingFailed = false;
    say('reading');
    model.read(awaitedReading, sourceImage);
  }

  /** Has the model read the source image in use, if the visitor agreed and nothing gives its intent yet. */
  function readIfAgreed(): void {
    if (sourceImage && !intentInUse() && !readingUnderWay && !askBeforeReading) read();
  }

  return {
    /**
     * Makes an image the source image, whatever way it came. When it cannot be decoded, the failure
     * is said and the image in use, if any, stays in place, with its reading under way. Once in use,
     * the status is cleared and its intent sought: the one read in advance, or the model's reading
     * if the visitor agreed to it; the page is then shown for it.
     */
    async use(
      image: Blob | Promise<Blob>,
      {
        failure = 'unreadable',
        example = false,
        readInAdvance,
      }: { failure?: Status; example?: boolean; readInAdvance?: Intent } = {},
    ): Promise<void> {
      const selection = ++latestSelection;
      decoding = true;

      let blob, analysed;
      try {
        blob = await image;
        analysed = await decode(blob);
      } catch {
        // The image in use, and its reading under way, stay.
        if (selection === latestSelection) {
          decoding = false;
          say(failure);
        }
        return;
      }
      if (selection !== latestSelection) return;
      decoding = false;

      pixels = analysed;
      sourceImage = blob;
      exampleInUse = example;
      awaitedReading = selection;
      readingUnderWay = false;
      readingFailed = false;
      imageVector = undefined;
      readIntentOfImage = readInAdvance;
      intentWasReadInAdvance = readInAdvance !== undefined;
      say(undefined);
      if (readInAdvance) showIntent(readInAdvance);
      else readIfAgreed();
      placed(blob);
    },

    /** Removes the source image: a decode or a reading still under way is never shown. */
    remove(): void {
      latestSelection++;
      decoding = false;
      awaitedReading = 0;
      readingUnderWay = false;
      readingFailed = false;
      imageVector = undefined;
      pixels = undefined;
      sourceImage = undefined;
      readIntentOfImage = undefined;
      exampleInUse = false;
      intentWasReadInAdvance = false;
    },

    /** The visitor's consent: the model downloads, then reads the image, and every later image in this visit. */
    consent(): void {
      askBeforeReading = false;
      read();
    },

    /**
     * Hears whether the browser keeps the model already: a returning visitor agreed to the download
     * once, so they are not asked again, and an image waiting for its reading is read at once.
     */
    heardKeptModel(kept: boolean): void {
      keptModelChecked = true;
      if (kept && askBeforeReading) {
        askBeforeReading = false;
        readIfAgreed();
      }
    },

    /**
     * Hears what the model worker says: only the reading of the image in use changes anything.
     * Returns whether it did, so that the page is drawn again.
     */
    hear(event: ModelEvent): boolean {
      if (event.type === 'done' && event.reading === awaitedReading) {
        imageVector = event.vector;
        readIntentOfImage = readIntent(event.vector, CALIBRATION);
        readingUnderWay = false;
        if (!handSetIntent) showIntent(readIntentOfImage);
        say(undefined);
        return true;
      }
      if (event.type === 'error' && 'reading' in event && event.reading === awaitedReading) {
        readingUnderWay = false;
        say(FAILURES[event.kind]);
        // A download that failed is asked for again; a reading that failed may be tried again on the same image.
        // A device that cannot run the model has no use for the link.
        if (event.kind === 'download') askBeforeReading = true;
        readingFailed = event.kind === 'reading';
        return true;
      }
      return false;
    },

    /**
     * Sets the intent by hand, in development; with none, goes back to the intent read in the image,
     * or has the model read it.
     */
    setIntentByHand(intent: Intent | undefined): void {
      handSetIntent = intent;
      if (intent) return;
      if (readIntentOfImage) showIntent(readIntentOfImage);
      else readIfAgreed();
    },

    pixels: (): SourcePixels | undefined => pixels,
    /** Whether the visitor has chosen a source image: one in use, or one still being decoded. */
    chosen: (): boolean => pixels !== undefined || decoding,
    /** The vector the model gave for the source image in use, if it read it here. */
    vector: (): Float32Array | undefined => imageVector,
    /** The number of the selection of the source image in use, 0 for none. */
    reading: (): number => awaitedReading,
    isExample: (): boolean => exampleInUse,
    intent: intentInUse,
    /** Whether the intent in use is the one read in advance: an intent set by hand in development is not. */
    intentReadInAdvance: (): boolean => intentWasReadInAdvance && !handSetIntent,
    /** What the visitor has given, on which the steps after the image depend. */
    given: (): Given => ({
      image: pixels !== undefined,
      intent: pixels !== undefined && intentInUse() !== undefined,
    }),
    /** Whether the reading step asks for the visitor's consent: before a first reading, after a failed download, or to try a failed reading again. */
    askingConsent: (): boolean =>
      pixels !== undefined &&
      intentInUse() === undefined &&
      !readingUnderWay &&
      keptModelChecked &&
      (askBeforeReading || readingFailed),
  };
}
