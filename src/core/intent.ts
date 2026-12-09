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

/** The character of the brand: one position on each axis, from 0 to 1. */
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
