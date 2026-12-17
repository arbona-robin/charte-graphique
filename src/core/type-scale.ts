import { between, type Intent } from './intent.ts';

/**
 * The sizes a type scale may hold, smallest first. A scale with fewer sizes keeps
 * those that carry the most: running text and the title first, the display size last.
 */
export const SIZE_NAMES = ['caption', 'body', 'subheading', 'heading', 'title', 'display'] as const;

/** What a size of the type scale is called, which says what it is used for. */
export type SizeName = (typeof SIZE_NAMES)[number];

export interface TypeSize {
  name: SizeName;
  /** In CSS pixels, a whole number. */
  size: number;
  /** The height of a line at this size, as a multiple of the size, in hundredths. */
  leading: number;
}

/** The sizes set as running text; every size above them is set as a heading. */
export const RUNNING_TEXT_SIZES: readonly SizeName[] = ['caption', 'body'];

export interface TypeScale {
  /**
   * The ratio between two consecutive sizes of the longest scale, before they are rounded to
   * whole pixels. A shorter scale keeps some of those sizes, each at its value: its sizes are
   * further apart. The smallest size may sit closer to the next: text is never set under 12 pixels.
   */
  ratio: number;
  /** The sizes, smallest first. */
  sizes: TypeSize[];
}

/** The order in which sizes join the scale as it grows from two sizes to six. */
const KEPT_FIRST: SizeName[] = ['body', 'title', 'heading', 'caption', 'subheading', 'display'];

/** Running text is the fixed point of the scale: every other size is counted from it. */
const BODY_SIZE = 16;

/** Under this size text is too small to read at length, whatever the ratio. */
const SMALLEST_SIZE = 12;

/** Ratio between consecutive sizes, from a calm intent to an energetic one. Working values. */
const CALM_RATIO = 1.125;
const ENERGETIC_RATIO = 1.5;

/**
 * Leading, from a calm intent (open) to an energetic one (tight): that of running text, and that of
 * the title. Other headings take the leading of the title, opened as they get smaller and tightened
 * as they get larger, by the size of the title over theirs to this power, within the bounds headings
 * keep. Working values, in the ranges typographic guidance gives: about 1.4 to 1.65 for running text,
 * 1 to 1.3 for headings.
 */
const CALM_BODY_LEADING = 1.65;
const ENERGETIC_BODY_LEADING = 1.4;
const CALM_TITLE_LEADING = 1.25;
const ENERGETIC_TITLE_LEADING = 1.05;
const LEADING_BY_SIZE = 0.15;
const TIGHTEST_HEADING = 1;
const OPENEST_HEADING = 1.3;

const MOST_SIZES = 6;
const FEWEST_SIZES = 2;

/**
 * Derivation rule of the type scale. Calm–energetic sets how far apart consecutive sizes
 * of the longest scale are, and how open the lines are; classic–modern sets how many of them
 * are kept, from six (classic) to two (modern). A size keeps its value and its leading whatever
 * the others: with few sizes, the title stands far above the running text.
 */
export function deriveTypeScale(intent: Intent): TypeScale {
  const ratio = Math.round(between(CALM_RATIO, ENERGETIC_RATIO, intent.calmEnergetic) * 1000) / 1000;
  const count = Math.round(between(MOST_SIZES, FEWEST_SIZES, intent.classicModern));

  const body = SIZE_NAMES.indexOf('body');
  const sizeOf = (rank: number) => Math.max(SMALLEST_SIZE, Math.round(BODY_SIZE * ratio ** (rank - body)));
  const titleSize = sizeOf(SIZE_NAMES.indexOf('title'));
  const hundredth = (value: number) => Math.round(value * 100) / 100;
  const bodyLeading = between(CALM_BODY_LEADING, ENERGETIC_BODY_LEADING, intent.calmEnergetic);
  const titleLeading = between(CALM_TITLE_LEADING, ENERGETIC_TITLE_LEADING, intent.calmEnergetic);
  const leadingOf = (name: SizeName, size: number) =>
    RUNNING_TEXT_SIZES.includes(name)
      ? hundredth(bodyLeading)
      : hundredth(
          Math.min(OPENEST_HEADING, Math.max(TIGHTEST_HEADING, titleLeading * (titleSize / size) ** LEADING_BY_SIZE)),
        );

  const sizes = SIZE_NAMES.map((name, rank) => {
    const size = sizeOf(rank);
    return { name, size, leading: leadingOf(name, size) };
  }).filter(({ name }) => KEPT_FIRST.indexOf(name) < count);
  return { ratio, sizes };
}
