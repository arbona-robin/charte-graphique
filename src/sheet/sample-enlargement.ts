/**
 * How much the text of the type and spacing page is enlarged (#67): the text and its spaces are drawn larger by one
 * common factor, as large as the page lets them be, while their notes keep the true values. The rule chooses from
 * how the drawing is laid out at a factor; render-sheet.ts measures it in the browser.
 */

/** The largest factor the drawing may be enlarged by: working value, the prototype's the author chose (#67). */
const LARGEST_FACTOR = 12;
/** The factors are tried by this step, down to the true sizes: working value, the prototype's (#67). */
const FACTOR_STEP = 0.5;

/** On how many lines each kind of text of the drawing may go: working values, the prototype's (#67). */
const MOST_LINES = {
  /** The brand name, at the largest size of the scale, may take two lines. */
  'brand name': 2,
  /** The paragraph, in running text, three. */
  paragraph: 3,
  /** Every other text, one. */
  line: 1,
} as const;

/** The kinds of text of the drawing, by how many lines each may take. */
export type SampleTextKind = keyof typeof MOST_LINES;

/** The drawing as laid out at a factor: whether it overflows the page, and on how many lines each text goes and whether it is cut. */
export interface SampleLaidOut {
  overflows: boolean;
  texts: { kind: SampleTextKind; lines: number; cut: boolean }[];
}

/**
 * The factor the drawing is enlarged by: the largest of those tried, down to one, at which it does not
 * overflow and every text holds uncut on the lines its kind may take. When none holds, one, the true sizes, and
 * `fits` false: the texts must then wrap anywhere rather than be cut.
 */
export function sampleEnlargement(laidOutAt: (factor: number) => SampleLaidOut): { factor: number; fits: boolean } {
  const holds = (factor: number) => {
    const { overflows, texts } = laidOutAt(factor);
    return !overflows && texts.every(({ kind, lines, cut }) => !cut && lines <= MOST_LINES[kind]);
  };
  for (let factor = LARGEST_FACTOR; factor >= 1; factor -= FACTOR_STEP)
    if (holds(factor)) return { factor, fits: true };
  return { factor: 1, fits: false };
}
