import type { Intent } from './intent.ts';

/** The corner radius of the most organic intent, in CSS pixels, and from where on organic–geometric the corners are square. Working values. */
const ROUNDEST_CORNER = 24;
const SQUARE_FROM = 2 / 3;

/**
 * Derivation rule of the corner radius: how round the corners of a surface are, in whole CSS
 * pixels. Organic–geometric sets it, from the roundest corners for the most organic intent to
 * square ones from two thirds of the way towards geometric.
 */
export function deriveCornerRadius(intent: Intent): number {
  const roundness = Math.max(0, 1 - intent.organicGeometric / SQUARE_FROM);
  return Math.round(ROUNDEST_CORNER * roundness);
}
