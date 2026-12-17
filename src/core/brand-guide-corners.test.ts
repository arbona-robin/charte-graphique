/** The brand guide: the radius of the corners of its surfaces (#49). */
import { describe, expect, it } from 'vitest';
import { generateBrandGuide } from './brand-guide.ts';
import { ANY_IMAGE } from './brand-guide.test-helpers.ts';

describe('the corner radius of a brand guide', () => {
  const radiusAt = (organicGeometric: number) =>
    generateBrandGuide({ pixels: ANY_IMAGE(), intent: { organicGeometric } }).cornerRadius;

  it('rounds the corners by 24 pixels for the most organic intent', () => {
    expect(radiusAt(0)).toBe(24);
  });

  it('leaves the corners square from two thirds of the way towards geometric', () => {
    expect([2 / 3, 0.8, 1].map(radiusAt)).toEqual([0, 0, 0]);
  });

  it('rounds the corners less and less from organic to geometric, in whole pixels', () => {
    const radii = [0, 0.25, 0.5, 0.6].map(radiusAt);

    expect(radii).toEqual([...radii].sort((one, other) => other - one));
    expect(new Set(radii).size).toBe(radii.length);
    for (const radius of radii) expect(Number.isInteger(radius)).toBe(true);
  });
});
