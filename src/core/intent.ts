/** The four axes of the intent, each named by its two poles: 0 is the first pole, 1 the second. */
export const AXES = ['calmEnergetic', 'classicModern', 'structuredLoose', 'organicGeometric'] as const;

export type Axis = (typeof AXES)[number];

/** The two poles of each axis: the first sits at 0, the second at 1. */
export const POLES: Record<Axis, readonly [atZero: string, atOne: string]> = {
  calmEnergetic: ['calm', 'energetic'],
  classicModern: ['classic', 'modern'],
  structuredLoose: ['structured', 'loose'],
  organicGeometric: ['organic', 'geometric'],
};

/** On each axis, pairs of phrasings, the first pole's first. */
export type PolePhrasings = Record<Axis, readonly (readonly [atZero: string, atOne: string])[]>;

/** An image's raw score on each axis, as the model gives it, before it is placed among the reference set. */
export type AxisScores = Record<Axis, number>;

/**
 * The phrasings the model compares an image with, in pairs, the first pole's first. Fixed
 * before the reference scores were looked at. Calm–energetic, classic–modern and
 * organic–geometric keep the three pairs of the end-to-end trial. Structured–loose keeps the
 * pairs of the retrial that order the fifteen labelled images well with TinyCLIP, 45 pairs of
 * 56 or more: "evenly spaced repeated elements" (29) and "a symmetrical, centred composition"
 * (42) were dropped (#28). Changing one means computing the calibration again.
 */
export const PHRASINGS: PolePhrasings = {
  calmEnergetic: [
    ['a calm, quiet image', 'an energetic, intense image'],
    ['a serene and restrained picture', 'a vivid and dynamic picture'],
    ['soft muted colours and stillness', 'bold saturated colours and movement'],
  ],
  classicModern: [
    ['a classic, traditional image', 'a modern, contemporary image'],
    ['an old-fashioned, historical picture', 'a present-day, up-to-date picture'],
    ['classical art from a past century', 'modern design from this century'],
  ],
  structuredLoose: [
    ['a neat grid of rows and columns', 'things scattered at random'],
    ['a tidy, aligned layout', 'a messy, scattered layout'],
    ['a rigid, orderly design', 'a spontaneous, free-flowing design'],
    ['straight rows in perfect order', 'a jumble in disorder'],
  ],
  organicGeometric: [
    ['organic, curved, irregular shapes', 'geometric, angular, constructed shapes'],
    ['soft natural flowing forms', 'straight lines and sharp angles'],
    ['hand-drawn rounded shapes', 'precise shapes drawn with ruler and compass'],
  ],
};

/** What the model reads in the source image: one position on each axis, from 0 to 1. */
export type Intent = Record<Axis, number>;

/** Where an axis sits when nothing places it: halfway between its poles. */
const MIDDLE = 0.5;

/**
 * A complete intent from whatever was given: a missing or unreadable position sits
 * in the middle of its axis, and one beyond a pole is brought back to that pole.
 */
export function completeIntent(given: Partial<Record<Axis, unknown>> = {}): Intent {
  const position = (axis: Axis) => {
    const value = given[axis];
    return typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : MIDDLE;
  };
  return {
    calmEnergetic: position('calmEnergetic'),
    classicModern: position('classicModern'),
    structuredLoose: position('structuredLoose'),
    organicGeometric: position('organicGeometric'),
  };
}

/** The value that lies at `position`, from 0 to 1, on the way from one value to another. */
export function between(from: number, to: number, position: number): number {
  return from + (to - from) * position;
}
