/**
 * The size of the title of the cover (#57): as large as its line lets it be, and still a size of
 * the type scale, which the cover goes on up by the scale's own ratio. The cover so keeps to the
 * scale the brand guide sets out, its title the largest text of all.
 */

/** The sizes up the type scale: its largest size, then each times the ratio, in whole pixels, up to a bound. */
export function sizesUpTheScale(largest: number, ratio: number, bound: number): number[] {
  const sizes = [largest];
  for (let size = largest * ratio; Math.round(size) <= bound; size *= ratio) sizes.push(Math.round(size));
  return sizes;
}

/** The largest of these sizes, smallest first, at which the title fits; the first when none larger does. */
export function fittingSizeUpTheScale(sizes: number[], fits: (size: number) => boolean): number {
  let fitting = sizes[0]!;
  for (const size of sizes) if (fits(size)) fitting = size;
  return fitting;
}
