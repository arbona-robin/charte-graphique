/**
 * Where the article's plot puts each reference image (#75): at its rank among them on two axes, from
 * the scores of the calibration, as the tool places a visitor's image by its rank (ADR 0005).
 */

/** The two axes of the plot. */
interface Scores {
  calmEnergetic: number;
  classicModern: number;
}

/** A reference image on the plot, from 0 to 1 on each axis: calm to energetic, classic to modern. */
export interface Place {
  file: string;
  energetic: number;
  modern: number;
}

/** The place of each image, in the order given, from its scores: 0 for the lowest on an axis, 1 for the highest, the others evenly between. */
export function placeByRank(references: Record<string, Scores>): Place[] {
  const all = Object.entries(references);
  const rankOn = (axis: keyof Scores, score: number) =>
    all.filter(([, scores]) => scores[axis] < score).length / (all.length - 1);
  return all.map(([file, scores]) => ({
    file,
    energetic: rankOn('calmEnergetic', scores.calmEnergetic),
    modern: rankOn('classicModern', scores.classicModern),
  }));
}
