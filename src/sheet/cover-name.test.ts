import { describe, expect, it } from 'vitest';
import { coverNameSetting, sizesUpTheScale } from './cover-name.ts';

describe('the sizes up the type scale, for the brand name on the cover', () => {
  it('goes on from the largest size by the ratio of the scale, in whole pixels, up to a bound', () => {
    expect(sizesUpTheScale(40, 1.25, 100)).toEqual([40, 50, 63, 78, 98]);
  });

  it('holds the largest size alone when the next is past the bound', () => {
    expect(sizesUpTheScale(40, 1.5, 50)).toEqual([40]);
  });
});

describe('the setting of the brand name on the cover', () => {
  const sizes = [40, 50, 63, 78, 98];
  /** A name that holds on one line up to `one` pixels and on two up to `two`, as the browser would measure it. */
  const measured = (one: number, two: number) => (size: number, lines: 1 | 2) => size <= (lines === 1 ? one : two);

  it('is the largest size up the scale at which the name holds on one line', () => {
    expect(coverNameSetting(sizes, measured(78, 98))).toEqual({ size: 78, lines: 'one' });
  });

  it('goes on two lines where that sets the name clearly larger, as a long name', () => {
    expect(coverNameSetting(sizes, measured(50, 78))).toEqual({ size: 78, lines: 'two' });
  });

  it('goes on two lines at the largest size that holds them when no size holds one line', () => {
    expect(coverNameSetting(sizes, measured(0, 63))).toEqual({ size: 63, lines: 'two' });
  });

  it('wraps where it must, never cut, at the largest size of the scale itself when no size holds two lines', () => {
    expect(coverNameSetting(sizes, () => false)).toEqual({ size: 40, lines: 'as many as needed' });
  });
});
