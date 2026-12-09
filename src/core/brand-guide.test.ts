import { describe, expect, it } from 'vitest';
import { generateBrandGuide } from './brand-guide.ts';

/** Builds source pixels, one row, from a list of opaque [r, g, b] colours. */
function pixelsOf(...colours: [number, number, number][]) {
  const data = new Uint8ClampedArray(colours.flatMap(([r, g, b]) => [r, g, b, 255]));
  return { width: colours.length, height: 1, data };
}

describe('generateBrandGuide', () => {
  it('gives the average colour of the source image', () => {
    const guide = generateBrandGuide({ pixels: pixelsOf([255, 0, 0], [0, 0, 255]) });

    expect(guide.averageColour).toBe('#800080');
  });

  it('gives the same brand guide for the same inputs', () => {
    const colours: [number, number, number][] = [[12, 200, 90], [240, 30, 30], [5, 5, 80]];

    const first = generateBrandGuide({ pixels: pixelsOf(...colours) });
    const second = generateBrandGuide({ pixels: pixelsOf(...colours) });

    expect(second).toEqual(first);
  });

  it('leaves the source pixels untouched', () => {
    const pixels = pixelsOf([12, 200, 90], [240, 30, 30]);

    generateBrandGuide({ pixels });

    expect(pixels).toEqual(pixelsOf([12, 200, 90], [240, 30, 30]));
  });

  it('gives a brand guide that survives serialisation', () => {
    const guide = generateBrandGuide({ pixels: pixelsOf([12, 200, 90]) });

    expect(JSON.parse(JSON.stringify(guide))).toEqual(guide);
  });
});
