/**
 * The order of the marks asked of the model (#42): the ranking under way and the order given, for
 * the source image, the brand name and the intent they were drawn for; and, for the example image,
 * the order read in advance. It touches no element of the page; the marks are drawn for the model
 * on a canvas of their own (marks-for-model.ts).
 */
import { EXAMPLE_BRAND_NAME, type Intent, type MarkIdentity, type SourcePixels } from '../core/brand-guide.ts';
import type { ModelEvent, Pixels } from '../model/model-events.ts';
import { EXAMPLE_IMAGE } from './example-image.ts';
import { marksForModel } from './marks-for-model.ts';

/** What the marks are drawn and ranked for. */
export interface MarkInputs {
  pixels: SourcePixels | undefined;
  brandName: string;
  intent: Intent | undefined;
  /** The number of the selection of the source image in use. */
  reading: number;
  /** The vector the model gave for the source image in use, if it read it here. */
  vector: Float32Array | undefined;
  /** Whether the example image is in use with its intent read in advance, as the order of its marks was. */
  exampleReadInAdvance: boolean;
}

/** The orders the brand guide's marks are proposed in, as the core takes them. */
export interface MarkOrders {
  markOrder: MarkIdentity[] | undefined;
  familyOrder: MarkIdentity[] | undefined;
}

export function createMarkRanking(
  model: { rank(ranking: number, vector: Float32Array, images: Pixels[]): void },
  present: () => MarkInputs,
) {
  /**
   * The order of the marks the model gave (#42), for what it ranked: the source image, the brand
   * name and the intent the marks were drawn for, by a key. None, or another key, until it is given.
   */
  let markOrder: { key: string; order: MarkIdentity[] | undefined } | undefined;
  /** The ranking asked of the model and not yet answered: its number, its key, and the candidates its images show, in the order sent. */
  let rankingUnderWay: { ranking: number; key: string; candidates: MarkIdentity[] } | undefined;
  /** Counts the rankings asked, so that only the answer to the latest is kept. */
  let latestRanking = 0;

  /** What an order of the marks is for: the image the model read, the brand name and the intent the marks are drawn for. */
  const keyOf = ({ reading, brandName, intent }: MarkInputs): string =>
    `${reading}|${brandName}|${JSON.stringify(intent)}`;

  /** The order of the example image's marks read in advance under the example name, while its intent read in advance is in use. */
  const exampleOrder = ({ exampleReadInAdvance }: MarkInputs): MarkIdentity[] | undefined =>
    exampleReadInAdvance ? EXAMPLE_IMAGE.markOrderFor(EXAMPLE_BRAND_NAME) : undefined;

  /** Whether the marks wait for the model's order: an image it read here, whose order for these marks has not come. */
  const awaitedFor = (inputs: MarkInputs): boolean =>
    inputs.vector !== undefined && inputs.intent !== undefined && markOrder?.key !== keyOf(inputs);

  return {
    /**
     * The model's order for the present marks: ranked here, or, for the example image, read in
     * advance under its own name. Under another name, the example image's order ranks the marks of
     * that name by family alone (#66).
     */
    orders(): MarkOrders {
      const inputs = present();
      const ranked = markOrder?.key === keyOf(inputs) ? markOrder.order : undefined;
      const advance = exampleOrder(inputs);
      const underExampleName = inputs.brandName === EXAMPLE_BRAND_NAME;
      return {
        markOrder: ranked ?? (underExampleName ? advance : undefined),
        familyOrder: underExampleName ? undefined : advance,
      };
    },

    /** Whether the marks are those of the families the model preferred for the example image, drawn from another name than the example's (#66). */
    byFamily(): boolean {
      const inputs = present();
      return exampleOrder(inputs) !== undefined && inputs.brandName !== EXAMPLE_BRAND_NAME;
    },

    awaited: (): boolean => awaitedFor(present()),

    /**
     * Asks the model to rank the marks by closeness to the source image (#42), once for an image, a
     * brand name and an intent: every candidate drawn in the first palette, as the model reads it.
     * A ranking already asked or given for them is not asked again; one for other inputs is let go.
     */
    async ask(): Promise<void> {
      const inputs = present();
      const { pixels, brandName, intent, vector } = inputs;
      const key = keyOf(inputs);
      if (!pixels || !intent || !vector || !awaitedFor(inputs) || rankingUnderWay?.key === key) return;
      const ranking = ++latestRanking;
      const { candidates, images: draw } = marksForModel(pixels, brandName, intent);
      rankingUnderWay = { ranking, key, candidates };
      const images = await draw();
      // Inputs changed while the marks were drawn: their ranking is no longer the one awaited.
      const vectorNow = present().vector;
      if (rankingUnderWay?.ranking !== ranking || !vectorNow) return;
      model.rank(ranking, vectorNow, images);
    },

    /** Lets the ranking under way go, for a source image no longer in use: its answer is never kept. */
    letGo(): void {
      rankingUnderWay = undefined;
    },

    /** Hears what the model worker says of the ranking under way: whether it ranked the marks, or failed to. */
    hear(event: ModelEvent): 'ranked' | 'failed' | undefined {
      if (event.type === 'ranked' && event.ranking === rankingUnderWay?.ranking) {
        const { key, candidates } = rankingUnderWay;
        markOrder = { key, order: event.order.map((rank) => candidates[rank]!) };
        rankingUnderWay = undefined;
        return 'ranked';
      }
      if (event.type === 'error' && 'ranking' in event && event.ranking === rankingUnderWay?.ranking) {
        // Without the model's order every candidate is offered: an order it did not give is never shown.
        markOrder = { key: rankingUnderWay.key, order: undefined };
        rankingUnderWay = undefined;
        return 'failed';
      }
      return undefined;
    },
  };
}
