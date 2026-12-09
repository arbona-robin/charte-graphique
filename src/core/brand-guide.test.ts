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

const ROLES = ['background', 'text', 'primary', 'secondary', 'accent'] as const;

/** The [r, g, b] bytes of a "#rrggbb" colour. */
const rgbOf = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as Rgb;

/** Contrast ratio between two "#rrggbb" colours, as defined by WCAG 2. */
function contrastBetween(p: string, q: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = rgbOf(hex).map((byte) => {
      const c = byte / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as Rgb;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [lighter, darker] = [luminance(p), luminance(q)].sort((x, y) => y - x) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

/** Source images that are hard to turn into a legible palette. */
const DIFFICULT_IMAGES: Record<string, Rgb[]> = {
  'a single mid grey': times(4, [128, 128, 128]),
  'a single saturated red': times(4, [230, 20, 20]),
  'five mid-tones': [[120, 140, 90], [150, 110, 100], [100, 130, 160], [140, 140, 140], [160, 120, 60]],
  'close oranges': [[220, 105, 20], [225, 110, 25], [230, 120, 30], [235, 130, 40], [240, 140, 50], [245, 150, 60]],
  'black and white': [...times(3, [255, 255, 255]), [0, 0, 0]],
  'a very dark image': [...times(3, [8, 8, 12]), [20, 16, 30], [12, 24, 18]],
  'pale pastels': [...times(2, [250, 240, 230]), [230, 245, 250], [240, 250, 235], [250, 235, 245]],
  'vivid primaries': [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0], [255, 0, 255]],
};

describe('the palette of a brand guide', () => {
  it('keeps black text on a white background as they are', () => {
    const { palette } = generateBrandGuide({ pixels: pixelsOf(DIFFICULT_IMAGES['black and white']!) });

    expect(palette.background.colour).toBe('#ffffff');
    expect(palette.text.colour).toBe('#000000');
    expect(palette.text.contrast).toBe(21);
  });

  describe.each(Object.entries(DIFFICULT_IMAGES))('from %s', (_, colours) => {
    const proposals = () => generateBrandGuide({ pixels: pixelsOf(colours) }).paletteProposals.map(({ palette }) => palette);

    it('offers three or four palette proposals, all different', () => {
      const offered = proposals();

      expect(offered.length).toBeGreaterThanOrEqual(3);
      expect(offered.length).toBeLessThanOrEqual(4);
      expect(new Set(offered.map((palette) => JSON.stringify(palette))).size).toBe(offered.length);
    });

    it('names each proposal by its kind, among them a light one and a dark one', () => {
      const kinds = generateBrandGuide({ pixels: pixelsOf(colours) }).paletteProposals.map(({ kind }) => kind);

      expect(kinds).toContain('light');
      expect(kinds).toContain('dark');
      expect(new Set(kinds).size).toBe(kinds.length);
    });

    it('offers a light background under the name light, and a dark one under the name dark', () => {
      const offered = generateBrandGuide({ pixels: pixelsOf(colours) }).paletteProposals;
      const backgroundOf = (wanted: string) => offered.find(({ kind }) => kind === wanted)!.palette.background.colour;

      expect(contrastBetween(backgroundOf('light'), '#000000')).toBeGreaterThanOrEqual(14);
      expect(contrastBetween(backgroundOf('dark'), '#ffffff')).toBeGreaterThanOrEqual(14);
    });

    it('offers backgrounds that can be told from one another', () => {
      const backgrounds = proposals().map((palette) => palette.background.colour);

      for (const [i, background] of backgrounds.entries()) {
        for (const other of backgrounds.slice(i + 1)) {
          const sameLightness = contrastBetween(background, other) < 1.2;
          const sameHue = rgbOf(background).every((byte, channel) => Math.abs(byte - rgbOf(other)[channel]!) < 8);
          expect(sameLightness && sameHue).toBe(false);
        }
      }
    });

    it('offers at least one light background and one dark background', () => {
      const backgrounds = proposals().map((palette) => palette.background.colour);

      expect(backgrounds.some((colour) => contrastBetween(colour, '#000000') >= 14)).toBe(true);
      expect(backgrounds.some((colour) => contrastBetween(colour, '#ffffff') >= 14)).toBe(true);
    });

    it('fills the five roles of every proposal', () => {
      for (const palette of proposals()) {
        for (const role of ROLES) expect(palette[role].colour).toMatch(/^#[0-9a-f]{6}$/);
      }
    });

    it('makes body text legible on the background in every proposal', () => {
      for (const palette of proposals()) {
        expect(contrastBetween(palette.text.colour, palette.background.colour)).toBeGreaterThanOrEqual(7);
      }
    });

    it('makes every other colour legible against the role it is paired with, in every proposal', () => {
      for (const palette of proposals()) {
        for (const role of ['primary', 'secondary', 'accent'] as const) {
          const { colour, pairedWith } = palette[role];

          expect(['background', 'text']).toContain(pairedWith);
          expect(contrastBetween(colour, palette[pairedWith].colour)).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    it('states the contrast reached, never more, in every proposal', () => {
      for (const palette of proposals()) {
        for (const role of ROLES) {
          const { colour, pairedWith, contrast } = palette[role];
          const measured = contrastBetween(colour, palette[pairedWith].colour);

          expect(contrast).toBeLessThanOrEqual(measured);
          expect(contrast).toBeGreaterThan(measured - 0.01);
        }
      }
    });

    it('gives the five roles five different colours in every proposal', () => {
      for (const palette of proposals()) {
        expect(new Set(ROLES.map((role) => palette[role].colour)).size).toBe(5);
      }
    });
  });

  it('keeps the first proposal when none is chosen', () => {
    const guide = generateBrandGuide({ pixels: pixelsOf(DIFFICULT_IMAGES['five mid-tones']!) });

    expect(guide.palette).toEqual(guide.paletteProposals[0]!.palette);
  });

  it('keeps the proposal that was chosen, and offers the same proposals', () => {
    const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
    const byDefault = generateBrandGuide({ pixels });

    const guide = generateBrandGuide({ pixels, keptProposals: { palette: 2 } });

    expect(guide.palette).toEqual(byDefault.paletteProposals[2]!.palette);
    expect(guide.palette).not.toEqual(byDefault.palette);
    expect(guide.paletteProposals).toEqual(byDefault.paletteProposals);
  });

  it.each([-1, 7, 1.5, Number.NaN])('keeps the first proposal when asked for proposal %s, which does not exist', (chosen) => {
    const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);

    const guide = generateBrandGuide({ pixels, keptProposals: { palette: chosen } });

    expect(guide.palette).toEqual(guide.paletteProposals[0]!.palette);
  });

  it('puts a dark background first for a dark image', () => {
    const { palette, paletteProposals } = generateBrandGuide({ pixels: pixelsOf(DIFFICULT_IMAGES['a very dark image']!) });

    expect(paletteProposals[0]!.kind).toBe('dark');
    expect(contrastBetween(palette.background.colour, '#ffffff')).toBeGreaterThanOrEqual(14);
  });

  it('puts a light background first for a light image', () => {
    const { palette, paletteProposals } = generateBrandGuide({ pixels: pixelsOf(DIFFICULT_IMAGES['pale pastels']!) });

    expect(paletteProposals[0]!.kind).toBe('light');
    expect(contrastBetween(palette.background.colour, '#000000')).toBeGreaterThanOrEqual(14);
  });

  it('fills the five roles from a fully transparent image', () => {
    const { palette } = generateBrandGuide({ pixels: pixelsOf(times(4, [10, 20, 30]), 0) });

    for (const role of ROLES) expect(palette[role].colour).toMatch(/^#[0-9a-f]{6}$/);
    expect(contrastBetween(palette.text.colour, palette.background.colour)).toBeGreaterThanOrEqual(7);
  });

  it('stays grey when the source image has no colour', () => {
    const greys = [16, 40, 90, 140, 200, 250].map((v): Rgb => [v, v, v]);

    const { palette } = generateBrandGuide({ pixels: pixelsOf(greys) });

    for (const role of ROLES) expect(palette[role].colour).toMatch(/^#(..)\1\1$/);
  });

  it.each([
    ['a single mid grey', times(4, [128, 128, 128] as Rgb)],
    ['a black image', times(4, [0, 0, 0] as Rgb)],
    ['a white image', times(4, [255, 255, 255] as Rgb)],
  ])('spreads the greys drawn from %s far enough apart to be told from one another', (_, colours) => {
    const { palette } = generateBrandGuide({ pixels: pixelsOf(colours) });

    const greys = ROLES.map((role) => palette[role].colour);
    for (const [i, grey] of greys.entries()) {
      for (const other of greys.slice(i + 1)) expect(contrastBetween(grey, other)).toBeGreaterThanOrEqual(1.2);
    }
  });

  it('gives the accent to the one vivid colour of a mostly black and white image', () => {
    const pixels = pixelsOf([...times(6, [255, 255, 255]), ...times(3, [0, 0, 0]), [220, 30, 40]]);

    expect(generateBrandGuide({ pixels }).palette.accent.colour).toBe('#dc1e28');
  });

  it('stays orange when the source image is all close oranges', () => {
    const { palette } = generateBrandGuide({ pixels: pixelsOf(DIFFICULT_IMAGES['close oranges']!) });

    for (const role of ROLES) {
      const [r, g, b] = rgbOf(palette[role].colour);
      expect(r).toBeGreaterThanOrEqual(g);
      expect(g).toBeGreaterThanOrEqual(b);
      expect(r).toBeGreaterThan(b);
    }
  });

  it('keeps the hue of a colour whose lightness it corrects', () => {
    // A mid blue background cannot carry legible text: it has to move, and stay blue.
    const { palette } = generateBrandGuide({ pixels: pixelsOf([...times(3, [70, 110, 190]), [90, 130, 200]]) });

    const [r, g, b] = rgbOf(palette.background.colour);
    expect(palette.background.colour).not.toBe('#466ebe');
    expect(b).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(r);
  });
});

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

  it('finds the colour of a small subject on a large shaded background', () => {
    // A studio photograph: a grey backdrop shading from dark to light, and a small blue object.
    const backdrop = Array.from({ length: 30000 }, (_, i): Rgb => {
      const grey = 40 + Math.floor(i / 167);
      return [grey + (i % 3), grey + ((i * 7) % 4), grey + ((i * 5) % 6)];
    });
    // The object is small and far from plain: a blue pattern on white glaze, in every shade between,
    // each shade lit differently from one pixel to the next.
    const subject = Array.from({ length: 1500 }, (_, i): Rgb => {
      const glaze = (((i * 37) % 100) / 99) ** 2;
      const light = 0.75 + ((i * 13) % 50) / 100;
      return [
        Math.min(255, Math.round((34 + 190 * glaze) * light)),
        Math.min(255, Math.round((68 + 160 * glaze) * light)),
        Math.min(255, Math.round((122 + 110 * glaze) * light)),
      ];
    });

    const { extractedColours } = generateBrandGuide({ pixels: pixelsOf([...backdrop, ...subject]) });

    const blues = extractedColours.filter((colour) => {
      const [r, , b] = rgbOf(colour);
      return b - r >= 50;
    });
    expect(blues.length).toBeGreaterThanOrEqual(1);
    expect(blues.length).toBeLessThan(extractedColours.length);
  });

  it('leaves out the few blended pixels at the edges of flat shapes', () => {
    // A flat mark in three colours, reduced in size: where two shapes meet, a handful of pixels mix them.
    const flat: Rgb[] = [...times(1500, [228, 87, 46]), ...times(300, [23, 190, 187]), ...times(150, [45, 48, 71])];
    const blended: Rgb[] = [[110, 148, 130], [181, 111, 79], [125, 138, 116]];

    const { extractedColours } = generateBrandGuide({ pixels: pixelsOf([...flat, ...blended]) });

    expect(extractedColours).toEqual(['#e4572e', '#17bebb', '#2d3047']);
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
