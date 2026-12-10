import { between, type Intent } from './intent.ts';

/** The steps of the spacing scale, smallest first. */
export const STEP_NAMES = ['xs', 's', 'm', 'l', 'xl'] as const;

/** What a step of the spacing scale is called. */
export type StepName = (typeof STEP_NAMES)[number];

export interface SpacingStep {
  name: StepName;
  /** In CSS pixels, a whole number. */
  size: number;
}

/** The named steps of space between elements, smallest first. */
export type SpacingScale = SpacingStep[];

/** The space of step "s", from a calm intent (airy) to an energetic one (dense). Working values. */
const CALM_BASE = 10;
const ENERGETIC_BASE = 6;

/** Each step holds twice the space of the one before; the first holds half the base. */
const FIRST_STEP = 0.5;
const STEP_RATIO = 2;

/**
 * Each step is set on a grid of 4 pixels, as design systems set their spacing; the smallest, too
 * small for it, on a grid of 2.
 */
const GRID = 4;
const SMALLEST_GRID = 2;

/**
 * Derivation rule of the spacing scale. Calm–energetic sets its density: the more
 * energetic the intent, the less space every step holds.
 */
export function deriveSpacingScale(intent: Intent): SpacingScale {
  const base = between(CALM_BASE, ENERGETIC_BASE, intent.calmEnergetic);
  return STEP_NAMES.map((name, rank) => {
    const grid = rank === 0 ? SMALLEST_GRID : GRID;
    return { name, size: Math.max(grid, Math.round((base * FIRST_STEP * STEP_RATIO ** rank) / grid) * grid) };
  });
}
