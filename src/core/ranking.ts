/**
 * The ranking of the marks (#42, ADR 0009): the candidates by closeness to the source image, as
 * TinyCLIP's image encoder sees both. Closeness is the cosine between the image's vector and a
 * candidate's. The cosines lie close together, a few thousandths apart, so the tie rule matters:
 * two candidates equally close keep the order they are given in, their declaration order.
 */

/** A vector as the model gives it, as the calibration holds it, or as a test writes it. */
export type Vector = ArrayLike<number>;

/** The indices of the candidates, nearest to the image first; every candidate once. */
export function rankByCloseness(image: Vector, candidates: readonly Vector[]): number[] {
  const closeness = candidates.map((candidate) => cosine(image, candidate));
  return candidates.map((_, rank) => rank).sort((one, other) => closeness[other]! - closeness[one]! || one - other);
}

/** The cosine of the angle between two vectors of the same length: 1 when they point the same way. */
export function cosine(one: Vector, other: Vector): number {
  let product = 0;
  let oneLength = 0;
  let otherLength = 0;
  for (let at = 0; at < one.length; at++) {
    product += one[at]! * other[at]!;
    oneLength += one[at]! * one[at]!;
    otherLength += other[at]! * other[at]!;
  }
  return product / Math.sqrt(oneLength * otherLength);
}
