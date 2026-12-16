/**
 * The size of the brand name on the cover (#57, #64): as large as the cover lets it be, and still a size of the
 * type scale, which the cover goes on up by the scale's own ratio. On one line, or on two where that sets it
 * clearly larger; never cut. The cover so keeps to the scale the brand guide sets out, the brand name the
 * largest text of all.
 */

/** How much larger two lines must set the name than one for the name to go on two: working value, the prototype's the author chose (#64). */
const TWO_LINES_GAIN = 1.3;

/** The sizes up the type scale: its largest size, then each times the ratio, in whole pixels, up to a bound. */
export function sizesUpTheScale(largest: number, ratio: number, bound: number): number[] {
  const sizes = [largest];
  for (let size = largest * ratio; Math.round(size) <= bound; size *= ratio) sizes.push(Math.round(size));
  return sizes;
}

/** On how many lines the brand name is set: wrapping only between words on two, anywhere on as many as needed. */
export type CoverNameLines = 'one' | 'two' | 'as many as needed';

/**
 * The size and the lines of the brand name, among these sizes, smallest first, from whether it holds at a size on
 * one line or on two, as laid out: the largest size on one line, unless two lines hold it at a size clearly
 * larger; when neither holds at any size, the smallest, on as many lines as it needs.
 */
export function coverNameSetting(sizes: number[], holds: (size: number, lines: 1 | 2) => boolean): { size: number; lines: CoverNameLines } {
  const largestHolding = (lines: 1 | 2) => sizes.filter((size) => holds(size, lines)).at(-1);
  const one = largestHolding(1);
  const two = largestHolding(2);
  if (one !== undefined && (two === undefined || two < one * TWO_LINES_GAIN)) return { size: one, lines: 'one' };
  if (two !== undefined) return { size: two, lines: 'two' };
  return { size: sizes[0]!, lines: 'as many as needed' };
}
