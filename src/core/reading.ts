/**
 * Reading the intent from the model's vector of an image (ADR 0005). The vectors of the pole
 * phrasings and the scores of the reference set are computed offline and ship with the tool
 * as its calibration: the visitor's browser only runs the image encoder.
 */
import { AXES, type Axis, type AxisScores, type Intent, type PolePhrasings } from './intent.ts';

/** What the reading needs from the model, computed once offline for one model, revision and precision. */
export interface Calibration {
  /** The model the vectors and scores were computed with, and the precision of each of its encoders. */
  model: { id: string; revision: string; precision: { image: string; text: string } };
  /** On each axis, the pairs of phrasings it was computed from. */
  phrasings: PolePhrasings;
  /** The model's vector of each phrasing. */
  vectors: Record<string, readonly number[]>;
  /** The score of each image of the reference set on each axis, by its file name. */
  references: Record<string, AxisScores>;
}

/** An image vector, from the model or the calibration. */
type Vector = ArrayLike<number>;

function cosine(one: Vector, other: Vector): number {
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

/** An image's score on an axis: the mean, over its pairs, of its similarity to the second pole minus its similarity to the first. */
export function axisScore(image: Vector, axis: Axis, { phrasings, vectors }: Calibration): number {
  const pairs = phrasings[axis];
  let sum = 0;
  for (const [atZero, atOne] of pairs) sum += cosine(image, vectors[atOne]!) - cosine(image, vectors[atZero]!);
  return sum / pairs.length;
}

/**
 * A score's position among the reference scores, from 0 for the lowest to 1 for the highest:
 * its rank, interpolated between the two scores it falls between, and the middle rank of
 * the scores it equals. A score beyond both ends sits at the end.
 */
function positionAmong(score: number, references: readonly number[]): number {
  const sorted = [...references].sort((one, other) => one - other);
  const last = sorted.length - 1;
  if (last < 1) return 0.5;
  const below = sorted.filter((reference) => reference < score).length;
  const equal = sorted.filter((reference) => reference === score).length;
  if (equal > 0) return (below + (equal - 1) / 2) / last;
  if (below === 0) return 0;
  if (below > last) return 1;
  const [lower, upper] = [sorted[below - 1]!, sorted[below]!];
  return (below - 1 + (score - lower) / (upper - lower)) / last;
}

/**
 * The intent of an image's scores: on each axis, the score placed among those of the reference
 * set. An image of the reference set so reads from the scores the calibration holds for it.
 */
export function intentOfScores(scores: AxisScores, calibration: Calibration): Intent {
  const references = Object.values(calibration.references);
  const position = (axis: Axis) =>
    positionAmong(
      scores[axis],
      references.map((reference) => reference[axis]),
    );
  return Object.fromEntries(AXES.map((axis) => [axis, position(axis)])) as Intent;
}

/** The intent the model reads in an image vector. */
export function readIntent(image: Vector, calibration: Calibration): Intent {
  const scores = Object.fromEntries(AXES.map((axis) => [axis, axisScore(image, axis, calibration)])) as AxisScores;
  return intentOfScores(scores, calibration);
}
