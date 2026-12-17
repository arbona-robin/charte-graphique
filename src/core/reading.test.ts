import { describe, expect, it } from 'vitest';
import { AXES, type Axis } from './intent.ts';
import { intentOfScores, readIntent, type Calibration } from './reading.ts';

/**
 * A hand-made calibration in two dimensions: on every axis, the first pole points along x
 * and the second along y, so that an image's similarity to each is read off its coordinates.
 */
function calibrationWith(
  pairs: (readonly [string, string])[],
  vectors: Record<string, number[]>,
  references: number[],
): Calibration {
  const everyAxis = <Value>(value: Value) =>
    Object.fromEntries(AXES.map((axis) => [axis, value])) as Record<Axis, Value>;
  return {
    model: { id: 'hand-made', revision: '0', precision: { image: 'none', text: 'none' } },
    phrasings: everyAxis(pairs),
    vectors,
    references: Object.fromEntries(references.map((score, rank) => [`image-${rank}.png`, everyAxis(score)])),
  };
}

/** One pair: "first" along x, "second" along y. */
const onePair = (references: number[]) =>
  calibrationWith([['first', 'second']], { first: [1, 0], second: [0, 1] }, references);

/** An image vector at an angle from x towards y, in degrees. */
const towards = (degrees: number) => [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];

describe('reading the intent from an image vector', () => {
  // Five reference images whose scores are spread evenly: −0.8, −0.4, 0, 0.4, 0.8.
  const references = [-0.8, -0.4, 0, 0.4, 0.8];

  it('places an image nearer the second pole towards 1, and one nearer the first towards 0', () => {
    const calibration = onePair(references);

    expect(readIntent(towards(80), calibration).calmEnergetic).toBeGreaterThan(0.5);
    expect(readIntent(towards(10), calibration).calmEnergetic).toBeLessThan(0.5);
  });

  it('places a score equal to a reference score at that reference’s rank', () => {
    // At 45 degrees the image is as near one pole as the other: its score is 0, the third of five.
    expect(readIntent(towards(45), onePair(references)).classicModern).toBeCloseTo(0.5, 10);
    // Along y: similarity 1 to the second pole, 0 to the first; a score of 1 is the highest reference.
    expect(readIntent([0, 1], onePair([-1, 0, 1])).classicModern).toBe(1);
  });

  it('interpolates a score that falls between two reference scores', () => {
    // A score of 0.2 lies halfway between the third (0) and the fourth (0.4) of five: rank 2.5 of 4.
    const image = [0.4, 0.6];
    const length = Math.hypot(...image);

    // Cosine similarities: 0.6 / length to the second pole, 0.4 / length to the first.
    const calibration = onePair(references.map((score) => score / length));

    expect(readIntent(image, calibration).structuredLoose).toBeCloseTo(2.5 / 4, 10);
  });

  it('places scores beyond the lowest and the highest reference at 0 and 1', () => {
    const calibration = onePair([-0.5, 0, 0.5]);

    expect(readIntent(towards(0), calibration).organicGeometric).toBe(0);
    expect(readIntent(towards(90), calibration).organicGeometric).toBe(1);
  });

  it('scores an axis as the mean over its pairs', () => {
    // Two pairs: the first reads x against y, the second x against x and always scores 0.
    // For an image scoring 0.2 / length on the first, the mean is 0.1 / length: halfway between
    // the second and third of three references, rank 1.5 of 2. A sum would reach the top.
    const image = [0.4, 0.6];
    const length = Math.hypot(...image);
    const calibration = calibrationWith(
      [
        ['first', 'second'],
        ['first', 'again'],
      ],
      { first: [1, 0], second: [0, 1], again: [1, 0] },
      [-0.2 / length, 0, 0.2 / length],
    );

    expect(readIntent(image, calibration).calmEnergetic).toBeCloseTo(0.75, 10);
  });

  it('reads the similarity whatever the length of the image vector', () => {
    const short = readIntent([0.1, 0.4], onePair(references));
    const long = readIntent([1, 4], onePair(references));

    for (const axis of AXES) expect(short[axis]).toBeCloseTo(long[axis], 10);
  });

  it('gives the same intent for the same inputs, every axis inside 0 and 1', () => {
    const calibration = onePair(references);
    const intent = readIntent(towards(33), calibration);

    expect(readIntent(towards(33), calibration)).toEqual(intent);
    for (const axis of AXES) {
      expect(intent[axis]).toBeGreaterThanOrEqual(0);
      expect(intent[axis]).toBeLessThanOrEqual(1);
    }
  });

  it('places an image of the reference set at its own rank, from the scores the calibration holds for it', () => {
    const calibration = onePair(references);

    expect(intentOfScores(calibration.references['image-3.png']!, calibration)).toEqual({
      calmEnergetic: 0.75,
      classicModern: 0.75,
      structuredLoose: 0.75,
      organicGeometric: 0.75,
    });
  });
});
