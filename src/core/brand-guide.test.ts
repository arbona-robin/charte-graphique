import { describe, expect, it } from 'vitest';
import { generateBrandGuide } from './brand-guide.ts';

type Rgb = [r: number, g: number, b: number];

/** Builds source pixels, one row, from a list of [r, g, b] colours, opaque unless `alpha` says otherwise. */
function pixelsOf(colours: Rgb[], alpha = 255) {
  const data = new Uint8ClampedArray(colours.flatMap(([r, g, b]) => [r, g, b, alpha]));
  return { width: colours.length, height: 1, data };
}

/** Joins rows of pixels into one image, one row above the other. */
function stack(...rows: ReturnType<typeof pixelsOf>[]) {
  const data = new Uint8ClampedArray(rows.flatMap((row) => [...row.data]));
  return { width: rows[0]!.width, height: rows.length, data };
}

/** `count` pixels of the same colour. */
const times = (count: number, colour: Rgb): Rgb[] => Array.from({ length: count }, () => colour);

describe('generateBrandGuide', () => {
  it('extracts the single colour of a plain image', () => {
    const guide = generateBrandGuide({ pixels: pixelsOf(times(3, [51, 102, 204])) });

    expect(guide.extractedColours).toEqual(['#3366cc']);
  });

  it('extracts the colours of a two-colour image, the most present first', () => {
    const pixels = pixelsOf([[51, 102, 204], ...times(3, [204, 51, 51])]);

    expect(generateBrandGuide({ pixels }).extractedColours).toEqual(['#cc3333', '#3366cc']);
  });

  it('extracts at most five colours', () => {
    const pixels = pixelsOf([
      [255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0],
      [0, 255, 255], [255, 0, 255], [0, 0, 0], [255, 255, 255],
    ]);

    expect(generateBrandGuide({ pixels }).extractedColours).toHaveLength(5);
  });

  it('extracts only greys from a greyscale image', () => {
    const greys = [16, 40, 90, 91, 140, 200, 201, 250].map((v): Rgb => [v, v, v]);

    const { extractedColours } = generateBrandGuide({ pixels: pixelsOf(greys) });

    expect(extractedColours.length).toBeGreaterThan(1);
    for (const colour of extractedColours) expect(colour).toMatch(/^#(..)\1\1$/);
  });

  it('counts colours the eye cannot tell apart as one', () => {
    const pixels = pixelsOf([[200, 100, 47], [200, 100, 48]]);

    expect(generateBrandGuide({ pixels }).extractedColours).toHaveLength(1);
  });

  it('draws several colours, all of them orange, from an image of close oranges', () => {
    const oranges: Rgb[] = [
      [220, 105, 20], [225, 110, 25], [230, 120, 30], [235, 130, 40], [240, 140, 50], [245, 150, 60],
    ];

    const { extractedColours } = generateBrandGuide({ pixels: pixelsOf(oranges) });

    expect(extractedColours.length).toBeGreaterThan(1);
    for (const colour of extractedColours) {
      const [r, g, b] = [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) as Rgb;
      expect(r).toBeGreaterThan(g);
      expect(g).toBeGreaterThan(b);
    }
  });

  it('keeps the dark colours of a very dark image distinct', () => {
    const pixels = pixelsOf([...times(2, [0, 0, 0]), [15, 15, 15]]);

    expect(generateBrandGuide({ pixels }).extractedColours).toEqual(['#000000', '#0f0f0f']);
  });

  it('keeps fully saturated colours as they are', () => {
    const pixels = pixelsOf([...times(3, [255, 0, 0]), ...times(2, [0, 255, 0]), [0, 0, 255]]);

    expect(generateBrandGuide({ pixels }).extractedColours).toEqual(['#ff0000', '#00ff00', '#0000ff']);
  });

  it('ignores transparent pixels', () => {
    const pixels = stack(pixelsOf(times(3, [0, 0, 0]), 0), pixelsOf(times(3, [51, 102, 204])));

    expect(generateBrandGuide({ pixels }).extractedColours).toEqual(['#3366cc']);
  });

  it('extracts no colour from a fully transparent image', () => {
    const pixels = pixelsOf(times(4, [10, 20, 30]), 0);

    expect(generateBrandGuide({ pixels }).extractedColours).toEqual([]);
  });

  it('gives the same brand guide whatever the order of the pixels', () => {
    const colours: Rgb[] = [
      [12, 200, 90], [240, 30, 30], [5, 5, 80], [240, 32, 30], [130, 130, 10],
      [250, 250, 240], [12, 198, 95], [90, 20, 140], [5, 9, 84], [240, 30, 30],
    ];
    const reversed = [...colours].reverse();
    const interleaved = [...colours.filter((_, i) => i % 2 === 1), ...colours.filter((_, i) => i % 2 === 0)];

    const guide = generateBrandGuide({ pixels: pixelsOf(colours) });

    expect(generateBrandGuide({ pixels: pixelsOf(colours) })).toEqual(guide);
    expect(generateBrandGuide({ pixels: pixelsOf(reversed) })).toEqual(guide);
    expect(generateBrandGuide({ pixels: pixelsOf(interleaved) })).toEqual(guide);
  });

  it('leaves the source pixels untouched', () => {
    const pixels = pixelsOf([[12, 200, 90], [240, 30, 30]]);

    generateBrandGuide({ pixels });

    expect(pixels).toEqual(pixelsOf([[12, 200, 90], [240, 30, 30]]));
  });

  it('gives a brand guide that survives serialisation', () => {
    const guide = generateBrandGuide({ pixels: pixelsOf([[12, 200, 90]]) });

    expect(JSON.parse(JSON.stringify(guide))).toEqual(guide);
  });
});
