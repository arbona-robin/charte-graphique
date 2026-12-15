import { describe, expect, it } from 'vitest';
import { fittingSizeUpTheScale, sizesUpTheScale } from './cover-title.ts';

describe('the sizes up the type scale, for the title of the cover', () => {
  it('goes on from the largest size by the ratio of the scale, in whole pixels, up to a bound', () => {
    expect(sizesUpTheScale(40, 1.25, 100)).toEqual([40, 50, 63, 78, 98]);
  });

  it('holds the largest size alone when the next is past the bound', () => {
    expect(sizesUpTheScale(40, 1.5, 50)).toEqual([40]);
  });
});

describe('the size of the title of the cover', () => {
  it('is the largest size up the scale at which the title fits its line', () => {
    expect(fittingSizeUpTheScale([40, 50, 63, 78, 98], (size) => size * 12 <= 1011)).toBe(78);
  });

  it('is the largest size of the scale itself when no larger one fits', () => {
    expect(fittingSizeUpTheScale([40, 50, 63], () => false)).toBe(40);
  });
});
