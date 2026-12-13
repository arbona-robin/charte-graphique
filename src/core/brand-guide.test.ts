import { describe, expect, it } from 'vitest';
import { generateBrandGuide, TYPEFACE_SELECTION } from './brand-guide.ts';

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

/** An image with colours to spare, for tests that are not about the palette. */
const ANY_IMAGE = () => pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);

describe('the type scale of a brand guide', () => {
  const scaleAt = (intent: { calmEnergetic?: number; classicModern?: number }) =>
    generateBrandGuide({ pixels: ANY_IMAGE(), intent }).typeScale;
  const RUNNING_TEXT = ['caption', 'body'];
  const SCALE_INTENTS = [0, 0.5, 1].flatMap((calmEnergetic) => [0, 0.5, 1].map((classicModern) => ({ calmEnergetic, classicModern })));

  it('gives each size its leading: running text between 1.4 and 1.65, headings between 1 and 1.3, in hundredths', () => {
    for (const intent of SCALE_INTENTS) {
      for (const { name, leading } of scaleAt(intent).sizes) {
        const [least, most] = RUNNING_TEXT.includes(name) ? [1.4, 1.65] : [1, 1.3];

        expect(leading).toBeGreaterThanOrEqual(least);
        expect(leading).toBeLessThanOrEqual(most);
        expect(Math.round(leading * 100) / 100).toBe(leading);
      }
    }
  });

  it('tightens the lines of headings as their size grows, and sets running text on more open lines than any heading', () => {
    for (const intent of SCALE_INTENTS) {
      const { sizes } = scaleAt(intent);
      const headings = sizes.filter(({ name }) => !RUNNING_TEXT.includes(name));
      const body = sizes.find(({ name }) => name === 'body')!;

      for (const [rank, heading] of headings.slice(1).entries()) expect(heading.leading).toBeLessThanOrEqual(headings[rank]!.leading);
      for (const heading of headings) expect(body.leading).toBeGreaterThan(heading.leading);
    }
    // Six sizes far apart: the smallest heading is set on clearly more open lines than the largest.
    const wide = scaleAt({ calmEnergetic: 1, classicModern: 0 }).sizes;
    expect(wide.find(({ name }) => name === 'subheading')!.leading - wide.find(({ name }) => name === 'display')!.leading).toBeGreaterThanOrEqual(0.1);
  });

  it('sets running text and the title on more open lines for a calm intent', () => {
    const leadingOf = (calmEnergetic: number, name: string) => scaleAt({ calmEnergetic, classicModern: 0 }).sizes.find((size) => size.name === name)!.leading;

    for (const name of ['body', 'title']) expect(leadingOf(0, name)).toBeGreaterThan(leadingOf(1, name));
  });

  it('has six sizes for a classic intent and two for a modern one', () => {
    expect(scaleAt({ classicModern: 0 }).sizes).toHaveLength(6);
    expect(scaleAt({ classicModern: 1 }).sizes).toHaveLength(2);
  });

  it('has five or six sizes towards classic and two or three towards modern', () => {
    for (const classic of [0, 0.1, 0.2, 0.3]) expect([5, 6]).toContain(scaleAt({ classicModern: classic }).sizes.length);
    for (const modern of [0.7, 0.8, 0.9, 1]) expect([2, 3]).toContain(scaleAt({ classicModern: modern }).sizes.length);
  });

  it('never gains a size as the intent moves towards modern', () => {
    const counts = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((at) => scaleAt({ classicModern: at }).sizes.length);

    expect(counts).toEqual([...counts].sort((p, q) => q - p));
  });

  it('names every size once, running text and the title always among them', () => {
    for (const classicModern of [0, 0.25, 0.5, 0.75, 1]) {
      const names = scaleAt({ classicModern }).sizes.map(({ name }) => name);

      expect(new Set(names).size).toBe(names.length);
      expect(names).toContain('body');
      expect(names).toContain('title');
    }
  });

  it('names the six sizes of the longest scale by their use, smallest first', () => {
    expect(scaleAt({ classicModern: 0 }).sizes.map(({ name }) => name)).toEqual([
      'caption', 'body', 'subheading', 'heading', 'title', 'display',
    ]);
  });

  it('orders sizes from the smallest to the largest, in whole pixels, none alike', () => {
    for (const calmEnergetic of [0, 0.5, 1]) {
      for (const classicModern of [0, 0.5, 1]) {
        const sizes = scaleAt({ calmEnergetic, classicModern }).sizes.map(({ size }) => size);

        expect(sizes.every(Number.isInteger)).toBe(true);
        for (const [i, size] of sizes.slice(1).entries()) expect(size).toBeGreaterThan(sizes[i]!);
      }
    }
  });

  it('sets running text at 16 pixels whatever the intent', () => {
    for (const calmEnergetic of [0, 1]) {
      for (const classicModern of [0, 1]) {
        const body = scaleAt({ calmEnergetic, classicModern }).sizes.find(({ name }) => name === 'body')!;

        expect(body.size).toBe(16);
      }
    }
  });

  it('sets consecutive sizes further apart as the intent moves towards energetic', () => {
    const ratios = [0, 0.25, 0.5, 0.75, 1].map((calmEnergetic) => scaleAt({ calmEnergetic }).ratio);
    const titles = [0, 0.25, 0.5, 0.75, 1].map(
      (calmEnergetic) => scaleAt({ calmEnergetic }).sizes.find(({ name }) => name === 'title')!.size,
    );

    for (const [i, ratio] of ratios.slice(1).entries()) expect(ratio).toBeGreaterThan(ratios[i]!);
    for (const [i, title] of titles.slice(1).entries()) expect(title).toBeGreaterThan(titles[i]!);
  });

  it('separates the sizes of the longest scale by the ratio it states', () => {
    const { ratio, sizes } = scaleAt({ calmEnergetic: 1, classicModern: 0 });

    expect(ratio).toBe(1.5);
    expect(sizes.map(({ size }) => size)).toEqual([12, 16, 24, 36, 54, 81]);
  });

  it('keeps for each size the value it has in the longest scale, so that a shorter scale holds sizes further apart', () => {
    for (const calmEnergetic of [0, 0.5, 1]) {
      const longest = scaleAt({ calmEnergetic, classicModern: 0 }).sizes;

      for (const classicModern of [0.25, 0.5, 0.75, 1]) {
        for (const size of scaleAt({ calmEnergetic, classicModern }).sizes) expect(longest).toContainEqual(size);
      }
    }
    expect(scaleAt({ calmEnergetic: 1, classicModern: 1 }).sizes).toEqual([{ name: 'body', size: 16, leading: 1.4 }, { name: 'title', size: 54, leading: 1.05 }]);
  });

  it('never sets text under 12 pixels', () => {
    for (const calmEnergetic of [0, 0.5, 1]) {
      expect(scaleAt({ calmEnergetic, classicModern: 0 }).sizes[0]!.size).toBeGreaterThanOrEqual(12);
    }
  });
});

describe('the spacing scale of a brand guide', () => {
  const spacingAt = (calmEnergetic: number) => generateBrandGuide({ pixels: ANY_IMAGE(), intent: { calmEnergetic } }).spacingScale;

  it('has five named steps, smallest first', () => {
    expect(spacingAt(0.5).map(({ name }) => name)).toEqual(['xs', 's', 'm', 'l', 'xl']);
  });

  it('gives each step twice the space of the one before, on a base of 8 pixels in the middle of the axis', () => {
    expect(spacingAt(0.5).map(({ size }) => size)).toEqual([4, 8, 16, 32, 64]);
  });

  it('never loosens a step as the intent moves towards energetic, and tightens the larger ones', () => {
    const scales = [0, 0.25, 0.5, 0.75, 1].map((at) => spacingAt(at).map(({ size }) => size));

    for (const [i, scale] of scales.slice(1).entries()) {
      for (const [step, size] of scale.entries()) expect(size).toBeLessThanOrEqual(scales[i]![step]!);
    }
    for (const step of [2, 3, 4]) expect(scales[4]![step]).toBeLessThan(scales[0]![step]!);
  });

  it('sets every step on a grid of 4 pixels, and the smallest on a grid of 2', () => {
    for (const at of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
      const [smallest, ...others] = spacingAt(at).map(({ size }) => size);

      expect(smallest! % 2).toBe(0);
      for (const size of others) expect(size % 4).toBe(0);
    }
  });

  it('orders steps from the smallest to the largest, in whole pixels, none alike', () => {
    for (const at of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
      const sizes = spacingAt(at).map(({ size }) => size);

      expect(sizes.every(Number.isInteger)).toBe(true);
      for (const [i, size] of sizes.slice(1).entries()) expect(size).toBeGreaterThan(sizes[i]!);
    }
  });
});

/** The sixteen intents that sit at a pole of every axis. */
const EXTREME_INTENTS = [0, 1].flatMap((calmEnergetic) =>
  [0, 1].flatMap((classicModern) =>
    [0, 1].flatMap((structuredLoose) =>
      [0, 1].map((organicGeometric) => ({ calmEnergetic, classicModern, structuredLoose, organicGeometric })),
    ),
  ),
);

/** How colourful a "#rrggbb" colour is: the gap between its strongest and its weakest channel. */
const colourfulness = (hex: string) => Math.max(...rgbOf(hex)) - Math.min(...rgbOf(hex));

describe('the intent of a brand guide', () => {
  const paletteAt = (colours: Rgb[], calmEnergetic: number) =>
    generateBrandGuide({ pixels: pixelsOf(colours), intent: { calmEnergetic } }).palette;
  const colourfulnessAt = (colours: Rgb[], calmEnergetic: number) =>
    ROLES.reduce((sum, role) => sum + colourfulness(paletteAt(colours, calmEnergetic)[role].colour), 0);

  it('makes the palette more colourful as it moves towards energetic', () => {
    const image = DIFFICULT_IMAGES['five mid-tones']!;

    expect(colourfulnessAt(image, 0)).toBeLessThan(colourfulnessAt(image, 0.5));
    expect(colourfulnessAt(image, 0.5)).toBeLessThan(colourfulnessAt(image, 1));
  });

  it('leaves the palette as the image gives it in the middle of the axis', () => {
    const pixels = pixelsOf([...times(6, [255, 255, 255]), ...times(3, [0, 0, 0]), [220, 30, 40]]);

    expect(generateBrandGuide({ pixels, intent: { calmEnergetic: 0.5 } }).palette.accent.colour).toBe('#dc1e28');
  });

  it('invents no colour for a grey image, however energetic', () => {
    const greys = [16, 40, 90, 140, 200, 250].map((v): Rgb => [v, v, v]);

    for (const role of ROLES) expect(paletteAt(greys, 1)[role].colour).toMatch(/^#(..)\1\1$/);
  });

  it('keeps the hues of the image at both poles', () => {
    for (const calmEnergetic of [0, 1]) {
      const palette = paletteAt(DIFFICULT_IMAGES['close oranges']!, calmEnergetic);

      for (const role of ROLES) {
        const [r, g, b] = rgbOf(palette[role].colour);
        expect(r).toBeGreaterThanOrEqual(g);
        expect(g).toBeGreaterThanOrEqual(b);
        expect(r).toBeGreaterThan(b);
      }
    }
  });

  it('leaves the extracted colours as the image gives them', () => {
    const pixels = () => pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
    const extractedAt = (calmEnergetic: number) => generateBrandGuide({ pixels: pixels(), intent: { calmEnergetic } }).extractedColours;

    expect(extractedAt(0)).toEqual(extractedAt(1));
  });

  it('gives the accent colour a larger share as it moves towards energetic', () => {
    const shares = [0, 0.25, 0.5, 0.75, 1].map(
      (calmEnergetic) => generateBrandGuide({ pixels: ANY_IMAGE(), intent: { calmEnergetic } }).accentShare,
    );

    expect(shares[0]).toBe(0.05);
    expect(shares[4]).toBe(0.2);
    for (const [i, share] of shares.slice(1).entries()) expect(share).toBeGreaterThan(shares[i]!);
  });

  describe.each(Object.entries(DIFFICULT_IMAGES))('at every extreme, from %s', (_, colours) => {
    const guides = () => EXTREME_INTENTS.map((intent) => generateBrandGuide({ pixels: pixelsOf(colours), intent }));

    it('still offers three or four palette proposals, a light one and a dark one among them', () => {
      for (const { paletteProposals } of guides()) {
        const kinds = paletteProposals.map(({ kind }) => kind);

        expect([3, 4]).toContain(kinds.length);
        expect(kinds).toContain('light');
        expect(kinds).toContain('dark');
      }
    });

    it('keeps body text legible on the background in every proposal', () => {
      for (const { paletteProposals } of guides()) {
        for (const { palette } of paletteProposals) {
          expect(contrastBetween(palette.text.colour, palette.background.colour)).toBeGreaterThanOrEqual(7);
        }
      }
    });

    it('keeps every other colour legible against the role it is paired with, in every proposal', () => {
      for (const { paletteProposals } of guides()) {
        for (const { palette } of paletteProposals) {
          for (const role of ['primary', 'secondary', 'accent'] as const) {
            const { colour, pairedWith, contrast } = palette[role];
            const measured = contrastBetween(colour, palette[pairedWith].colour);

            expect(measured).toBeGreaterThanOrEqual(4.5);
            expect(contrast).toBeLessThanOrEqual(measured);
          }
        }
      }
    });

    it('still gives the five roles five different colours in every proposal', () => {
      for (const { paletteProposals } of guides()) {
        for (const { palette } of paletteProposals) expect(new Set(ROLES.map((role) => palette[role].colour)).size).toBe(5);
      }
    });
  });

  it('sits in the middle of every axis when no intent is given', () => {
    const middle = { calmEnergetic: 0.5, classicModern: 0.5, structuredLoose: 0.5, organicGeometric: 0.5 };

    expect(generateBrandGuide({ pixels: ANY_IMAGE() })).toEqual(generateBrandGuide({ pixels: ANY_IMAGE(), intent: middle }));
  });

  it('brings a position beyond a pole back to that pole', () => {
    const at = (calmEnergetic: number, classicModern: number) =>
      generateBrandGuide({ pixels: ANY_IMAGE(), intent: { calmEnergetic, classicModern } });

    expect(at(7, -3)).toEqual(at(1, 0));
    expect(at(NaN, Infinity)).toEqual(at(0.5, 0.5));
  });

  it('gives the same brand guide for the same intent', () => {
    const intent = { calmEnergetic: 0.83, classicModern: 0.21, structuredLoose: 0.4, organicGeometric: 0.9 };

    expect(generateBrandGuide({ pixels: ANY_IMAGE(), intent })).toEqual(generateBrandGuide({ pixels: ANY_IMAGE(), intent }));
  });
});

describe('the typography of a brand guide', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  const typographyAt = (intent: Parameters<typeof generateBrandGuide>[0]['intent']) => generateBrandGuide({ pixels, intent }).typography;

  /** Every intent of a grid of three positions on each axis: both poles and the middle. */
  const INTENTS = [0, 0.5, 1].flatMap((calmEnergetic) =>
    [0, 0.5, 1].flatMap((classicModern) =>
      [0, 0.5, 1].flatMap((structuredLoose) =>
        [0, 0.5, 1].map((organicGeometric) => ({ calmEnergetic, classicModern, structuredLoose, organicGeometric })),
      ),
    ),
  );

  const inSelection = (name: string) => TYPEFACE_SELECTION.find((family) => family.name === name)!;

  it('pairs a heading family with a different body family for a classic intent', () => {
    const { families, settings } = typographyAt({ classicModern: 0 });

    expect(families.map(({ uses }) => uses)).toEqual([['headings'], ['body']]);
    expect(families[0]!.name).not.toBe(families[1]!.name);
    expect(settings.headings.family).toBe(families[0]!.name);
    expect(settings.body.family).toBe(families[1]!.name);
  });

  it('sets headings and running text in the one family of a modern intent', () => {
    const { families, settings } = typographyAt({ classicModern: 1 });

    expect(families).toHaveLength(1);
    expect(families[0]!.uses).toEqual(['headings', 'body']);
    expect(settings.headings.family).toBe(families[0]!.name);
    expect(settings.body.family).toBe(families[0]!.name);
  });

  it('carries the hierarchy of a classic intent by weight, and never by case', () => {
    const { hierarchy, settings } = typographyAt({ classicModern: 0 });

    expect(hierarchy).toBe('size-and-weight');
    expect(settings.headings.weight).toBeGreaterThan(settings.body.weight);
    expect(settings.headings.uppercase).toBe(false);
    expect(settings.headings.tracking).toBeLessThanOrEqual(0);
  });

  it('carries the hierarchy of a modern intent by tracked capitals of the weight of the text', () => {
    const { hierarchy, settings } = typographyAt({ classicModern: 1 });

    expect(hierarchy).toBe('case-and-tracking');
    expect(settings.headings.uppercase).toBe(true);
    expect(settings.headings.tracking).toBeGreaterThan(0);
    expect(settings.headings.weight).toBe(settings.body.weight);
  });

  it('sets running text in lower case with no tracking, and captions as running text, whatever the intent', () => {
    for (const intent of INTENTS) {
      const { settings, sizes } = typographyAt(intent);

      expect(settings.body).toMatchObject({ uppercase: false, tracking: 0 });
      expect(sizes).toEqual({ caption: 'body', body: 'body', subheading: 'headings', heading: 'headings', title: 'headings', display: 'headings' });
    }
  });

  it('tightens the letters of lower-case headings for an energetic intent, and leaves them as they are for a calm one', () => {
    expect(typographyAt({ classicModern: 0, calmEnergetic: 0 }).settings.headings.tracking).toBe(0);
    expect(typographyAt({ classicModern: 0, calmEnergetic: 1 }).settings.headings.tracking).toBeLessThan(0);
  });

  it('spaces the capitals of headings wider for a calm intent than for an energetic one', () => {
    const calm = typographyAt({ classicModern: 1, calmEnergetic: 0 }).settings.headings.tracking;
    const energetic = typographyAt({ classicModern: 1, calmEnergetic: 1 }).settings.headings.tracking;

    expect(calm).toBeGreaterThan(energetic);
    // Capitals always get at least the 5 % of space typographic guidance asks for.
    expect(energetic).toBeGreaterThanOrEqual(0.05);
  });

  it.each([0, 1])('chooses another family for a geometric intent than for an organic one, with classic–modern at %s', (classicModern) => {
    const organic = typographyAt({ classicModern, organicGeometric: 0 }).families.map(({ name }) => name);
    const geometric = typographyAt({ classicModern, organicGeometric: 1 }).families.map(({ name }) => name);

    for (const name of organic) expect(geometric).not.toContain(name);
  });

  it('chooses another family for a modern intent than for a classic one', () => {
    const classic = typographyAt({ classicModern: 0 }).families.map(({ name }) => name);

    expect(classic).not.toContain(typographyAt({ classicModern: 1 }).families[0]!.name);
  });

  it('sets a heavier weight for an energetic intent than for a calm one', () => {
    for (const classicModern of [0, 1]) {
      const calm = typographyAt({ classicModern, calmEnergetic: 0 }).settings;
      const energetic = typographyAt({ classicModern, calmEnergetic: 1 }).settings;

      expect(energetic.body.weight).toBeGreaterThan(calm.body.weight);
      expect(energetic.headings.weight).toBeGreaterThan(calm.headings.weight);
    }
  });

  it('only uses families of the selection, for what they suit, at a whole weight they hold', () => {
    for (const intent of INTENTS) {
      const { families, settings } = typographyAt(intent);

      for (const { name, uses, licence, source } of families) {
        const family = inSelection(name);
        expect(family).toMatchObject({ licence, source });
        for (const use of uses) expect(family.suits).toContain(use);
      }
      for (const { family, weight } of Object.values(settings)) {
        const [lightest, heaviest] = inSelection(family).weights;
        expect(Number.isInteger(weight)).toBe(true);
        expect(weight).toBeGreaterThanOrEqual(lightest);
        expect(weight).toBeLessThanOrEqual(heaviest);
      }
    }
  });

  it('brings a weight no family holds back to the nearest one it does', () => {
    // The lightest running text asked for is under what the body family of this intent starts at.
    const { families, settings } = typographyAt({ classicModern: 0, organicGeometric: 0, calmEnergetic: 0 });

    expect(inSelection(families[1]!.name).weights[0]).toBe(400);
    expect(settings.body.weight).toBe(400);
  });

  it('gives the same typography for the same intent', () => {
    const intent = { calmEnergetic: 0.3, classicModern: 0.2, structuredLoose: 0.9, organicGeometric: 0.6 };

    expect(typographyAt(intent)).toEqual(typographyAt(intent));
  });
});

describe('the typography proposals of a brand guide', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  const classic = { classicModern: 0 };
  const modern = { classicModern: 1 };

  it('offers three proposals, each a single family for a modern intent and a pair for a classic one', () => {
    const single = generateBrandGuide({ pixels, intent: modern }).typographyProposals;
    const pairs = generateBrandGuide({ pixels, intent: classic }).typographyProposals;

    expect(single.map(({ families }) => families.length)).toEqual([1, 1, 1]);
    expect(pairs.map(({ families }) => families.length)).toEqual([2, 2, 2]);
  });

  it.each([
    ['classic', classic],
    ['modern', modern],
    ['middle', {}],
  ])('sets the headings of each proposal in another family, for a %s intent', (_, intent) => {
    const { typographyProposals } = generateBrandGuide({ pixels, intent });

    expect(new Set(typographyProposals.map(({ settings }) => settings.headings.family)).size).toBe(3);
  });

  it('never pairs a family with itself', () => {
    for (const { families } of generateBrandGuide({ pixels, intent: classic }).typographyProposals) {
      expect(families[0]!.name).not.toBe(families[1]!.name);
    }
  });

  it('ranks first the family placed nearest to the intent', () => {
    // The corner where classic–modern and organic–geometric both sit at 1 is where Space Grotesk is placed.
    const { typographyProposals } = generateBrandGuide({ pixels, intent: { classicModern: 1, organicGeometric: 1 } });

    expect(typographyProposals.map(({ families }) => families[0]!.name)).toEqual(['Space Grotesk', 'Inter', 'Atkinson Hyperlegible Next']);
  });

  it('keeps the first proposal when none is chosen', () => {
    const guide = generateBrandGuide({ pixels, intent: classic });

    expect(guide.typography).toEqual(guide.typographyProposals[0]);
  });

  it('keeps the proposal that was chosen, and offers the same proposals', () => {
    const byDefault = generateBrandGuide({ pixels, intent: classic });

    const guide = generateBrandGuide({ pixels, intent: classic, keptProposals: { typography: 2 } });

    expect(guide.typography).toEqual(byDefault.typographyProposals[2]);
    expect(guide.typography).not.toEqual(byDefault.typography);
    expect(guide.typographyProposals).toEqual(byDefault.typographyProposals);
  });

  it.each([-1, 3, 1.5, Number.NaN])('keeps the first proposal when asked for proposal %s, which does not exist', (chosen) => {
    const guide = generateBrandGuide({ pixels, keptProposals: { typography: chosen } });

    expect(guide.typography).toEqual(guide.typographyProposals[0]);
  });

  it('keeps a typography proposal and a palette proposal independently', () => {
    const byDefault = generateBrandGuide({ pixels });

    const guide = generateBrandGuide({ pixels, keptProposals: { palette: 1, typography: 1 } });

    expect(guide.palette).toEqual(byDefault.paletteProposals[1]!.palette);
    expect(guide.typography).toEqual(byDefault.typographyProposals[1]);
  });
});

describe('the typeface selection', () => {
  it('holds ten families, each with what the derivation rules and the sheet need', () => {
    expect(new Set(TYPEFACE_SELECTION.map(({ name }) => name)).size).toBe(10);

    for (const family of TYPEFACE_SELECTION) {
      for (const placement of [family.classicModern, family.organicGeometric]) {
        expect(placement).toBeGreaterThanOrEqual(0);
        expect(placement).toBeLessThanOrEqual(1);
      }
      expect(family.weights[0]).toBeLessThanOrEqual(400);
      expect(family.weights[1]).toBeGreaterThan(family.weights[0]);
      expect(family.suits.length).toBeGreaterThan(0);
      expect(family.source).toMatch(/^https:\/\//);
    }
  });

  it('holds the weight ranges the font files have', () => {
    const range = (name: string) => TYPEFACE_SELECTION.find((family) => family.name === name)!.weights;

    expect(range('EB Garamond')).toEqual([400, 800]);
    expect(range('Space Grotesk')).toEqual([300, 700]);
  });
});

describe('the logo of a brand guide', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  // The logo with the plain strokes kept, the family these tests describe: the other families have tests of their own.
  const logoOf = (brandName?: string, intent?: Parameters<typeof generateBrandGuide>[0]['intent']) =>
    generateBrandGuide({ pixels, brandName, intent, keptProposals: { mark: { family: 'strokes', variant: null } } }).logo;
  /** The widths of the strokes of a mark, as its SVG gives them. */
  const strokeWidths = (svg: string) => [...svg.matchAll(/stroke-width="([\d.]+)"/g)].map(([, width]) => Number(width));

  it('carries the brand name it was given', () => {
    expect(logoOf('Rivage').brandName).toBe('Rivage');
  });

  it.each([undefined, '', '   '])('lets an example name stand in for the missing brand name %j', (missing) => {
    const { brandName, mark } = logoOf(missing);

    expect(brandName.trim().length).toBeGreaterThan(0);
    expect(mark.character).toBe(brandName[0]!.toUpperCase());
  });

  it.each([
    ['Rivage', 'R'],
    ['maison', 'M'],
    ['Élan', 'E'],
    ['Ÿvonne', 'Y'],
    ['1924', '1'],
    ['3 Frères', '3'],
    ['７ lieues', '7'],
    ['« Quartz »', 'Q'],
    ['Œuvre', 'O'],
    ['Ærø', 'A'],
  ])('draws the first character of %s that it has a skeleton for: %s', (brandName, character) => {
    expect(logoOf(brandName).mark.character).toBe(character);
  });

  it('draws a mark that claims no letter when the brand name holds none it can draw', () => {
    const { mark } = logoOf('東京');

    expect(mark.character).toBeNull();
    expect(mark.svg).toMatch(/^<svg /);
    expect(mark.svg).not.toBe(logoOf('Oslo').mark.svg);
  });

  it('draws every capital and every digit differently', () => {
    const characters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'];

    const marks = characters.map((character) => logoOf(character).mark);

    expect(marks.map((mark) => mark.character)).toEqual(characters);
    expect(new Set(marks.map((mark) => mark.svg)).size).toBe(characters.length);
  });

  it('draws the mark as a standalone square SVG', () => {
    const { svg } = logoOf('Rivage').mark;

    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 100 100">.*<\/svg>$/s);
    expect(svg).not.toMatch(/<text|font|href|url\(/);
  });

  describe.each(Object.entries(DIFFICULT_IMAGES))('from %s', (_, colours) => {
    it.each([0, 0.5, 1])('uses only colours of the palette, legible on its background, in every palette proposal, with calm–energetic at %s', (calmEnergetic) => {
      const intent = { calmEnergetic };
      const { paletteProposals } = generateBrandGuide({ pixels: pixelsOf(colours), intent });

      paletteProposals.forEach((_proposal, rank) => {
        const { palette, logo } = generateBrandGuide({ pixels: pixelsOf(colours), intent, keptProposals: { palette: rank, mark: { family: 'strokes', variant: null } } });
        const used = new Set(logo.mark.svg.match(/#[0-9a-f]{6}/g));

        expect(used.size).toBeGreaterThan(0);
        for (const colour of used) {
          expect(ROLES.map((role) => palette[role].colour)).toContain(colour);
          // What a graphic needs to be told from its background, as WCAG 2 defines it.
          expect(contrastBetween(colour, palette.background.colour)).toBeGreaterThanOrEqual(3);
        }
      });
    });
  });

  it('rounds the corners and the ends of the strokes for an organic intent, and keeps them sharp for a geometric one', () => {
    const organic = logoOf('Maison', { organicGeometric: 0 }).mark.svg;
    const geometric = logoOf('Maison', { organicGeometric: 1 }).mark.svg;

    expect(organic).toMatch(/stroke-linecap="round"/);
    expect(organic).toMatch(/Q/);
    expect(geometric).toMatch(/stroke-linecap="butt"/);
    expect(geometric).not.toMatch(/Q/);
  });

  it('draws heavier strokes for an energetic intent than for a calm one', () => {
    const calm = strokeWidths(logoOf('Maison', { calmEnergetic: 0 }).mark.svg);
    const energetic = strokeWidths(logoOf('Maison', { calmEnergetic: 1 }).mark.svg);

    expect(Math.min(...energetic)).toBeGreaterThan(Math.max(...calm));
  });

  it('keeps every stroke in its place for a structured intent, and moves them for a loose one', () => {
    const structured = logoOf('Maison', { structuredLoose: 0, classicModern: 0 }).mark.svg;
    const loose = logoOf('Maison', { structuredLoose: 1, classicModern: 0 }).mark.svg;

    expect(structured).not.toMatch(/transform=/);
    expect(loose).toMatch(/rotate\(/);
  });

  it('holds one copy of the character for a classic intent and four for a modern one, never two', () => {
    expect(logoOf('Maison', { classicModern: 0 }).mark.repetition).toBe(1);
    expect(logoOf('Maison', { classicModern: 1 }).mark.repetition).toBe(4);

    const along = Array.from({ length: 21 }, (_, step) => logoOf('Maison', { classicModern: step / 20 }).mark.repetition);
    expect(new Set(along)).toEqual(new Set([1, 3, 4]));
    expect(along).toEqual([...along].sort());
  });

  it('draws as many copies of the character as its repetition says', () => {
    const strokes = (classicModern: number) => strokeWidths(logoOf('Maison', { classicModern, structuredLoose: 0 }).mark.svg).length;

    expect(strokes(0.6)).toBe(3 * strokes(0));
    expect(strokes(1)).toBe(4 * strokes(0));
  });

  it('closes the outline of a round letter, and rounds every one of its corners alike', () => {
    const organic = logoOf('Oslo', { organicGeometric: 0, classicModern: 0, structuredLoose: 0 }).mark.svg;
    const geometric = logoOf('Oslo', { organicGeometric: 1, classicModern: 0, structuredLoose: 0 }).mark.svg;

    expect(geometric).toMatch(/Z"/);
    // The ring of the O has eight corners.
    expect(organic.match(/Q/g)).toHaveLength(8);
  });

  it('cuts the sharpest corners short, so that none leaves the square', () => {
    expect(logoOf('Atelier', { organicGeometric: 1, calmEnergetic: 1 }).mark.svg).toMatch(/stroke-miterlimit="2"/);
  });

  it('draws the same mark from the same inputs', () => {
    const intent = { calmEnergetic: 0.3, classicModern: 0.7, structuredLoose: 0.9, organicGeometric: 0.4 };

    expect(logoOf('Rivage', intent)).toEqual(logoOf('Rivage', intent));
  });
});

describe('the mark proposals of a brand guide', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  type GivenIntent = Parameters<typeof generateBrandGuide>[0]['intent'];
  const proposalsOf = (brandName: string, intent?: GivenIntent) => generateBrandGuide({ pixels, brandName, intent }).markProposals;
  const MONOGRAMS = ['interlaced-initials', 'joined-initials', 'initial-in-hollow'];
  const WHOLE_NAME = ['name-stacked', 'name-in-band'];
  const NO_LETTER = ['concentric-arcs', 'blocks-of-primitives', 'containers', 'containers', 'containers'];
  const GESTURES = ['mirror', 'tiling', 'rotation', 'counter-form', 'cropping', 'hatching'];
  const SCALES = ['shrinking-scales', 'shrinking-scales', 'shrinking-scales', 'shrinking-scales'];
  const PROVISIONAL = ['strokes', 'inline', 'cut-out', 'initial-in-pixels'];
  const FAMILIES = [...MONOGRAMS, ...WHOLE_NAME, ...NO_LETTER, ...GESTURES, ...SCALES, ...PROVISIONAL];
  const VARIANTS: (string | null)[] = [
    ...[...MONOGRAMS, ...WHOLE_NAME].map(() => null),
    ...[null, null, 'shield', 'arch', 'circle'],
    ...GESTURES.map(() => null),
    ...['corner', 'clearest', 'centred', 'row'],
    ...PROVISIONAL.map(() => null),
  ];
  const identities = (marks: { family: string; variant: string | null }[]) => marks.map(({ family, variant }) => ({ family, variant }));
  /** The proposals of the provisional families alone, in declaration order. */
  const provisionalOf = (brandName: string, intent?: GivenIntent) => proposalsOf(brandName, intent).filter(({ family }) => PROVISIONAL.includes(family));

  it('holds every candidate, each named by its family and variant, in declaration order when no order is given', () => {
    const guide = generateBrandGuide({ pixels, brandName: 'Rivage Sud' });

    expect(identities(guide.markCandidates)).toEqual(FAMILIES.map((family, rank) => ({ family, variant: VARIANTS[rank] })));
  });

  it('proposes every candidate while the model has given no order: until it ranks the marks, the visitor sees every family', () => {
    const guide = generateBrandGuide({ pixels, brandName: 'Rivage Sud' });

    expect(guide.markProposals).toEqual(guide.markCandidates);
  });

  it('proposes, once the model has given an order, its first four candidates from four families', () => {
    const order = [...PROVISIONAL, ...MONOGRAMS, ...WHOLE_NAME, 'concentric-arcs'].map((family) => ({ family, variant: null })) as never[];

    const guide = generateBrandGuide({ pixels, brandName: 'Rivage Sud', markOrder: order });

    expect(guide.markProposals.map(({ family }) => family)).toEqual(PROVISIONAL);
  });

  it.each([
    ['a monogram', { classicModern: 0 }],
    ['three copies', { classicModern: 0.6 }],
    ['four copies', { classicModern: 1 }],
  ])('draws different marks for %s', (_, intent) => {
    for (const brandName of ['Rivage', 'Oslo', '1924', '東京']) {
      const proposals = proposalsOf(brandName, intent);
      expect(new Set(proposals.map(({ svg }) => svg)).size).toBe(proposals.length);
    }
  });

  it('draws the same character, the same number of times, in every provisional proposal', () => {
    for (const classicModern of [0, 0.6, 1]) {
      const proposals = provisionalOf('Rivage', { classicModern });

      expect(new Set(proposals.map(({ character }) => character))).toEqual(new Set(['R']));
      expect(new Set(proposals.map(({ repetition }) => repetition)).size).toBe(1);
    }
  });

  it('draws every provisional family differently for each repetition', () => {
    for (const rank of [0, 1, 2, 3]) {
      const marks = [0, 0.6, 1].map((classicModern) => provisionalOf('Rivage', { classicModern })[rank]!.svg);

      expect(new Set(marks).size).toBe(3);
    }
  });

  it.each(['organicGeometric', 'structuredLoose', 'calmEnergetic'] as const)('follows %s in every provisional family', (axis) => {
    const atStart = provisionalOf('Rivage', { [axis]: 0 });
    const atEnd = provisionalOf('Rivage', { [axis]: 1 });

    for (const rank of [0, 1, 2, 3]) expect(atEnd[rank]!.svg).not.toBe(atStart[rank]!.svg);
  });

  it('keeps the first proposal when none is chosen', () => {
    const guide = generateBrandGuide({ pixels });

    expect(guide.logo.mark).toEqual(guide.markProposals[0]);
  });

  it('keeps the proposal named by its family and variant, and offers the same proposals', () => {
    const byDefault = generateBrandGuide({ pixels });

    const guide = generateBrandGuide({ pixels, keptProposals: { mark: { family: 'initial-in-pixels', variant: null } } });

    expect(guide.logo.mark).toEqual(byDefault.markProposals.find(({ family }) => family === 'initial-in-pixels'));
    expect(guide.logo.mark.family).toBe('initial-in-pixels');
    expect(guide.markProposals).toEqual(byDefault.markProposals);
  });

  it.each([
    ['a variant the family does not draw', { family: 'strokes', variant: 'shield' }],
    ['a family that does not exist', { family: 'sunburst', variant: null }],
  ] as const)('keeps the first proposal when asked for %s', (_, chosen) => {
    // A family that does not exist can only reach the core from outside the type checker.
    const guide = generateBrandGuide({ pixels, keptProposals: { mark: chosen as never } });

    expect(guide.logo.mark).toEqual(guide.markProposals[0]);
  });

  it('follows the order of the marks it is given, and proposes its first four', () => {
    const order = [
      { family: 'initial-in-pixels', variant: null },
      { family: 'cut-out', variant: null },
      { family: 'strokes', variant: null },
      { family: 'inline', variant: null },
    ] as const;

    const guide = generateBrandGuide({ pixels, brandName: 'Rivage', markOrder: order });

    expect(identities(guide.markCandidates).slice(0, 4)).toEqual(order);
    expect(identities(guide.markProposals)).toEqual(order);
    expect(guide.logo.mark.family).toBe('initial-in-pixels');
  });

  it('sets the candidates an order leaves out after those it names, in declaration order, and passes over what no candidate is', () => {
    const order = [
      { family: 'cut-out', variant: null },
      { family: 'cut-out', variant: 'shield' },
      { family: 'cut-out', variant: null },
    ] as const;

    const guide = generateBrandGuide({ pixels, brandName: 'Rivage Sud', markOrder: order });

    expect(guide.markCandidates.map(({ family }) => family)).toEqual(['cut-out', ...MONOGRAMS, ...WHOLE_NAME, ...NO_LETTER, ...GESTURES, ...SCALES, 'strokes', 'inline', 'initial-in-pixels']);
  });

  it('keeps the kept mark, and the order, when another palette is kept: it only recolours the marks', () => {
    const order = [
      { family: 'inline', variant: null },
      { family: 'initial-in-pixels', variant: null },
      { family: 'strokes', variant: null },
      { family: 'cut-out', variant: null },
    ] as const;
    const mark = { family: 'strokes', variant: null } as const;
    const first = generateBrandGuide({ pixels, brandName: 'Rivage', markOrder: order, keptProposals: { palette: 0, mark } });

    const other = generateBrandGuide({ pixels, brandName: 'Rivage', markOrder: order, keptProposals: { palette: 1, mark } });

    expect(identities(other.markCandidates)).toEqual(identities(first.markCandidates));
    expect(identities(other.markProposals)).toEqual(identities(first.markProposals));
    expect(other.logo.mark.family).toBe('strokes');
    // Recoloured: every candidate drawn anew, in colours of the palette kept now.
    const colours = ROLES.map((role) => other.palette[role].colour);
    other.markCandidates.forEach(({ svg }, rank) => {
      expect(svg).not.toBe(first.markCandidates[rank]!.svg);
      for (const colour of svg.match(/#[0-9a-f]{6}/g)!) expect(colours).toContain(colour);
    });
  });

  it('draws the proposals in the colours of the kept palette', () => {
    const light = generateBrandGuide({ pixels, keptProposals: { palette: 0 } });
    const other = generateBrandGuide({ pixels, keptProposals: { palette: 1 } });

    expect(other.palette).not.toEqual(light.palette);
    light.markProposals.forEach(({ svg }, rank) => expect(other.markProposals[rank]!.svg).not.toBe(svg));
  });

  describe.each(Object.entries(DIFFICULT_IMAGES))('from %s', (_, colours) => {
    it('draws every candidate in colours of the palette, its main colour legible on the background, in every palette proposal', () => {
      const { paletteProposals } = generateBrandGuide({ pixels: pixelsOf(colours) });

      paletteProposals.forEach((_proposal, rank) => {
        const { palette, markCandidates } = generateBrandGuide({ pixels: pixelsOf(colours), keptProposals: { palette: rank } });
        for (const { svg, mainColour } of markCandidates) {
          const used = [...new Set(svg.match(/#[0-9a-f]{6}/g))];

          for (const colour of used) expect(ROLES.map((role) => palette[role].colour)).toContain(colour);
          expect(used).toContain(mainColour);
          // What a graphic needs to be told from its background, as WCAG 2 defines it; the other colours are ornament.
          expect(contrastBetween(mainColour, palette.background.colour)).toBeGreaterThanOrEqual(3);
        }
      });
    });
  });

  it('draws every candidate as a standalone SVG: no text, no font, and no reference outside itself', () => {
    for (const intent of [{ classicModern: 0 }, { classicModern: 1 }]) {
      for (const { svg } of generateBrandGuide({ pixels, brandName: 'Rivage', intent }).markCandidates) {
        expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 100 100">.*<\/svg>$/s);
        expect(svg).not.toMatch(/<text|font|href|url\((?!#)/);
        for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) expect(svg).toContain(`id="${id}"`);
      }
    }
  });

  it('names what a mark refers to inside itself after what it holds, so that two marks on one page never take each other’s', () => {
    const ids = (svg: string) => [...svg.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
    const cutOut = (brandName: string) => proposalsOf(brandName).find(({ family }) => family === 'cut-out')!.svg;
    const one = ids(cutOut('Rivage'));
    const other = ids(cutOut('Oslo'));

    expect(one.length).toBeGreaterThan(0);
    for (const id of one) expect(other).not.toContain(id);
    expect(ids(cutOut('Rivage'))).toEqual(one);
  });

  it('lights symmetric pixels for a symmetric character', () => {
    const pixelsOfMark = (brandName: string) => {
      const { svg } = proposalsOf(brandName, { classicModern: 0, structuredLoose: 0 }).find(({ family }) => family === 'initial-in-pixels')!;
      return [...svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/g)].map(([, x, y, width]) => [Number(x), Number(y), Number(width)] as const);
    };

    for (const brandName of ['Oslo', 'Atelier', 'Vague', 'Xénon']) {
      const lit = pixelsOfMark(brandName);
      // To the tenth of a unit: positions are written to the hundredth, and a mirror may fall on either side of one.
      const place = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;
      const places = new Set(lit.map(([x, y]) => place(x, y)));

      // The mirror of every pixel across the vertical axis of the square is a pixel too.
      for (const [x, y, width] of lit) expect(places).toContain(place(100 - x - width, y));
    }
  });

  it('offers the same proposals for the same inputs', () => {
    const intent = { calmEnergetic: 0.3, classicModern: 0.7, structuredLoose: 0.9, organicGeometric: 0.4 };

    expect(proposalsOf('Rivage', intent)).toEqual(proposalsOf('Rivage', intent));
  });
});

describe('the monogram families', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  type GivenIntent = Parameters<typeof generateBrandGuide>[0]['intent'];
  const MONOGRAMS = ['interlaced-initials', 'joined-initials', 'initial-in-hollow'] as const;
  /** The monogram candidates for a brand name, by family. */
  const monogramsOf = (brandName: string, intent?: GivenIntent) =>
    Object.fromEntries(generateBrandGuide({ pixels, brandName, intent }).markCandidates.filter(({ family }) => (MONOGRAMS as readonly string[]).includes(family)).map(({ family, svg }) => [family, svg]));

  it('are three candidates, drawn from the initials of the first two words', () => {
    const marks = monogramsOf('Rivage Sud');

    expect(Object.keys(marks)).toEqual([...MONOGRAMS]);
    // The same initials draw the same monograms; other initials, others.
    expect(monogramsOf('Rêve Soleil')).toEqual(marks);
    for (const family of MONOGRAMS) expect(monogramsOf('Rivage Nord')[family]).not.toBe(marks[family]);
  });

  it('take the first two drawable characters of a name of one word', () => {
    expect(monogramsOf('Victoire')).toEqual(monogramsOf('Victor Ivo'));
    expect(monogramsOf('1924')).toEqual(monogramsOf('1 9'));
  });

  it.each(['X', '7 !', '東京 X', '東京'])('are left out for a name with fewer than two drawable characters: %s', (brandName) => {
    expect(monogramsOf(brandName)).toEqual({});
  });

  it('change nothing with classic–modern', () => {
    expect(monogramsOf('Rivage Sud', { classicModern: 0 })).toEqual(monogramsOf('Rivage Sud', { classicModern: 1 }));
  });

  it.each(['calmEnergetic', 'organicGeometric'] as const)('follow %s', (axis) => {
    const atStart = monogramsOf('Rivage Sud', { [axis]: 0 });
    const atEnd = monogramsOf('Rivage Sud', { [axis]: 1 });

    for (const family of MONOGRAMS) expect(atEnd[family]).not.toBe(atStart[family]);
  });

  it('stay still at a loose intent, so that their strokes meet where they are drawn to', () => {
    expect(monogramsOf('Rivage Sud', { structuredLoose: 1 })).toEqual(monogramsOf('Rivage Sud', { structuredLoose: 0 }));
  });

  /** The paths of a mark drawn in a colour, as its SVG gives them. */
  const pathsIn = (svg: string, colour: string) => [...svg.matchAll(/<path [^>]*stroke="(#[0-9a-f]{6})"/g)].filter(([, used]) => used === colour).length;
  const mainOf = (brandName: string) => generateBrandGuide({ pixels, brandName }).markCandidates[0]!.mainColour;

  it.each(['Victoire', 'Club 7', 'Mariner 10', 'Minuit'])('leave the interlaced initials out when the second is a narrow upright, I, 1 or 7, with little to interlace: %s', (brandName) => {
    expect(Object.keys(monogramsOf(brandName))).toEqual(['joined-initials', 'initial-in-hollow']);
  });

  it('interlace the initials crossing by crossing, never cutting a letter along a line', () => {
    const svg = monogramsOf('Atelier Brume')['interlaced-initials']!;

    // Where one letter passes over the other, a small round area around the crossing, never half the square.
    expect(svg).toMatch(/<clipPath id="[^"]+"><circle /);
    expect(svg).not.toMatch(/<clipPath id="[^"]+"><rect /);
  });

  it.each([
    ['Kiosque Sud', 3],
    ['Café Dune', 2],
    ['Orage Uni', 2],
  ])('join %s with no bar that neither letter has', (brandName, strokes) => {
    // K has two strokes and S one; C, D, O and U one each: every path is a stroke of a letter, none is added.
    expect(pathsIn(monogramsOf(brandName)['joined-initials']!, mainOf(brandName))).toBe(strokes);
  });

  it('merge into one shared bar the bars of two letters that both have one, at about the same height', () => {
    // A and E each lose their bar for one they share: A keeps one stroke, E one, plus the bar.
    expect(pathsIn(monogramsOf('Atelier Est')['joined-initials']!, mainOf('Atelier Est'))).toBe(3);
  });

  it('set the second initial in the hollow without touching the first: no line of the background cuts it', () => {
    for (const brandName of ['Atelier Brume', 'Tour Nord', 'Disque Vif', 'Œuvre', 'Grand Pavois', 'Lande Douce', 'Blanc', 'Duo 2']) {
      const svg = monogramsOf(brandName)['initial-in-hollow'];
      if (svg === undefined) continue;
      const colours = new Set([...svg.matchAll(/stroke="(#[0-9a-f]{6})"/g)].map(([, colour]) => colour));

      expect(colours, brandName).toEqual(new Set([mainOf(brandName)]));
    }
  });
});

describe('the families that set the whole name', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  type GivenIntent = Parameters<typeof generateBrandGuide>[0]['intent'];
  const WHOLE_NAME = ['name-stacked', 'name-in-band'] as const;
  /** The whole-name candidates for a brand name, by family. */
  const marksOf = (brandName: string, intent?: GivenIntent) =>
    Object.fromEntries(generateBrandGuide({ pixels, brandName, intent }).markCandidates.filter(({ family }) => (WHOLE_NAME as readonly string[]).includes(family)).map((mark) => [mark.family, mark]));
  const mainOf = (brandName: string) => generateBrandGuide({ pixels, brandName }).markCandidates[0]!.mainColour;
  /** The strokes of the letters a mark draws: the paths in its main colour. */
  const strokesIn = (svg: string, colour: string) => [...svg.matchAll(/<path [^>]*stroke="(#[0-9a-f]{6})"/g)].filter(([, used]) => used === colour).length;

  it('are both candidates for a short name of a few words', () => {
    expect(Object.keys(marksOf('Tour Nord'))).toEqual([...WHOLE_NAME]);
  });

  it('draw every drawable character of the name, none cut or left out', () => {
    // T 2 strokes, O 1, U 1, R 2; N 1, O 1, R 2, D 1.
    for (const family of WHOLE_NAME) expect(strokesIn(marksOf('Tour Nord')[family]!.svg, mainOf('Tour Nord')), family).toBe(11);
  });

  it.each([
    ['Atelier Brume', ['name-stacked', 'name-in-band']],
    ['Imprimerie 1924', ['name-stacked']],
    ['Bar de la Mer', ['name-in-band']],
    ['Les Amis du Parc Jefferson', []],
  ])('keep to their length limits: three words at most stacked, twelve characters at most in a band: %s', (brandName, families) => {
    expect(Object.keys(marksOf(brandName))).toEqual(families);
  });

  it('are left out for a name with no drawable character', () => {
    expect(marksOf('東京')).toEqual({});
  });

  it('draw a line of one character stacked no taller than a line of two, so that it does not dwarf the other words', () => {
    // The first line, CLUB in five strokes, is drawn alike when the last is one character or two: both take the height of two.
    const firstLine = (brandName: string) => marksOf(brandName)['name-stacked']!.svg.split('<path').slice(0, 6).join('<path');

    expect(firstLine('Club 7')).toBe(firstLine('Club 77'));
  });

  it('change nothing with classic–modern', () => {
    expect(marksOf('Tour Nord', { classicModern: 0 })).toEqual(marksOf('Tour Nord', { classicModern: 1 }));
  });

  it.each(['calmEnergetic', 'organicGeometric'] as const)('follow %s', (axis) => {
    for (const family of WHOLE_NAME) expect(marksOf('Tour Nord', { [axis]: 1 })[family]!.svg).not.toBe(marksOf('Tour Nord', { [axis]: 0 })[family]!.svg);
  });

  it('hold the brand name, and are the logo on their own: no other family does', () => {
    const { markCandidates } = generateBrandGuide({ pixels, brandName: 'Tour Nord' });

    for (const mark of markCandidates) expect(mark.holdsName, mark.family).toBe((WHOLE_NAME as readonly string[]).includes(mark.family));
  });
});

describe('the families that need no letter', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  type GivenIntent = Parameters<typeof generateBrandGuide>[0]['intent'];
  const NO_LETTER = ['concentric-arcs', 'blocks-of-primitives', 'containers'];
  /** The candidates of these families for a brand name, by family and variant. */
  const marksOf = (brandName: string, intent?: GivenIntent) =>
    Object.fromEntries(
      generateBrandGuide({ pixels, brandName, intent })
        .markCandidates.filter(({ family }) => NO_LETTER.includes(family))
        .map(({ family, variant, svg }) => [variant ? `${family} (${variant})` : family, svg]),
    );

  it('are candidates for any name, the containers once for each shape, with the initial inside', () => {
    expect(Object.keys(marksOf('Tour Nord'))).toEqual(['concentric-arcs', 'blocks-of-primitives', 'containers (shield)', 'containers (arch)', 'containers (circle)']);
  });

  it('are all a name with no drawable character keeps, with an empty container in place of those holding an initial', () => {
    const { markCandidates } = generateBrandGuide({ pixels, brandName: '東京' });

    expect(markCandidates.map(({ family, variant }) => (variant ? `${family} (${variant})` : family))).toEqual(['concentric-arcs', 'blocks-of-primitives', 'containers (empty)']);
  });

  it('offer fewer than four proposals when fewer families can draw the name, once the model has ranked them', () => {
    const order = [{ family: 'containers', variant: 'empty' }, { family: 'concentric-arcs', variant: null }] as const;

    const { markProposals } = generateBrandGuide({ pixels, brandName: '東京', markOrder: order });

    expect(markProposals.map(({ family }) => family)).toEqual(['containers', 'concentric-arcs', 'blocks-of-primitives']);
  });

  it('draw the same blocks for the same name, and may draw others for another letter', () => {
    expect(marksOf('Tour Nord')['blocks-of-primitives']).toBe(marksOf('Tour Nord')['blocks-of-primitives']);
    const others = ['Tour Nore', 'Tour Norf', 'Tour Norg', 'Tour Norh'].map((name) => marksOf(name)['blocks-of-primitives']);
    expect(others.some((blocks) => blocks !== marksOf('Tour Nord')['blocks-of-primitives'])).toBe(true);
  });

  it('change nothing with classic–modern', () => {
    expect(marksOf('Tour Nord', { classicModern: 0 })).toEqual(marksOf('Tour Nord', { classicModern: 1 }));
  });

  it.each(['calmEnergetic', 'organicGeometric'] as const)('follow %s', (axis) => {
    const atStart = marksOf('Tour Nord', { [axis]: 0 });
    const atEnd = marksOf('Tour Nord', { [axis]: 1 });

    for (const name of Object.keys(atStart)) expect(atEnd[name], name).not.toBe(atStart[name]);
  });

  it('add a second set of arcs in the opposite corner when loose', () => {
    expect(marksOf('Tour Nord', { structuredLoose: 1 })['concentric-arcs']).not.toBe(marksOf('Tour Nord', { structuredLoose: 0 })['concentric-arcs']);
  });
});

describe('the gestures on the letter', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  type GivenIntent = Parameters<typeof generateBrandGuide>[0]['intent'];
  const GESTURES = ['mirror', 'tiling', 'rotation', 'counter-form', 'cropping', 'hatching'];
  /** The gesture candidates for a brand name, by family. */
  const marksOf = (brandName: string, intent?: GivenIntent) =>
    Object.fromEntries(generateBrandGuide({ pixels, brandName, intent }).markCandidates.filter(({ family }) => GESTURES.includes(family)).map(({ family, svg }) => [family, svg]));

  it('are six candidates for a name with a drawable character', () => {
    expect(Object.keys(marksOf('Tour Nord'))).toEqual(GESTURES);
  });

  it('are left out for a name with no drawable character', () => {
    expect(marksOf('東京')).toEqual({});
  });

  it('draw the initial: another initial, another mark', () => {
    const tour = marksOf('Tour Nord');
    const kiosque = marksOf('Kiosque Sud');

    for (const family of GESTURES) expect(kiosque[family], family).not.toBe(tour[family]);
  });

  it('change nothing with classic–modern', () => {
    expect(marksOf('Tour Nord', { classicModern: 0 })).toEqual(marksOf('Tour Nord', { classicModern: 1 }));
  });

  it.each(['calmEnergetic', 'organicGeometric'] as const)('follow %s', (axis) => {
    const atStart = marksOf('Tour Nord', { [axis]: 0 });
    const atEnd = marksOf('Tour Nord', { [axis]: 1 });

    for (const family of GESTURES) expect(atEnd[family], family).not.toBe(atStart[family]);
  });

  it('turn the hatching from level to oblique as the intent turns loose', () => {
    expect(marksOf('Tour Nord', { structuredLoose: 0 }).hatching).toMatch(/rotate\(0 50 50\)/);
    expect(marksOf('Tour Nord', { structuredLoose: 1 }).hatching).toMatch(/rotate\(-45 50 50\)/);
  });

  it('turn as many copies of the initial around the centre as the intent is energetic, from three to eight', () => {
    const copies = (calmEnergetic: number) => marksOf('Tour Nord', { calmEnergetic }).rotation!.match(/<g transform="rotate\(/g)!.length;

    expect(copies(0)).toBe(3);
    expect(copies(1)).toBe(8);
  });
});

describe('the shrinking scales', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  type GivenIntent = Parameters<typeof generateBrandGuide>[0]['intent'];
  const VARIANTS = ['corner', 'clearest', 'centred', 'row'];
  /** The shrinking scales for a brand name, by variant. */
  const scalesOf = (brandName: string, intent?: GivenIntent) =>
    Object.fromEntries(generateBrandGuide({ pixels, brandName, intent }).markCandidates.filter(({ family }) => family === 'shrinking-scales').map(({ variant, svg }) => [variant, svg]));

  it('are four candidates, one for each arrangement', () => {
    expect(Object.keys(scalesOf('Kiosque Sud'))).toEqual(VARIANTS);
    expect(new Set(Object.values(scalesOf('Kiosque Sud'))).size).toBe(4);
  });

  it('are left out for a name with no drawable character', () => {
    expect(scalesOf('東京')).toEqual({});
  });

  it('give one proposal at most once the model has ranked the marks, the proposals coming from different families', () => {
    const order = VARIANTS.map((variant) => ({ family: 'shrinking-scales', variant })) as never[];

    const { markProposals } = generateBrandGuide({ pixels, brandName: 'Kiosque Sud', markOrder: order });

    expect(markProposals.filter(({ family }) => family === 'shrinking-scales').map(({ variant }) => variant)).toEqual(['corner']);
  });

  it('change nothing with classic–modern', () => {
    expect(scalesOf('Kiosque Sud', { classicModern: 0 })).toEqual(scalesOf('Kiosque Sud', { classicModern: 1 }));
  });

  it.each(['calmEnergetic', 'organicGeometric'] as const)('follow %s', (axis) => {
    const atStart = scalesOf('Kiosque Sud', { [axis]: 0 });
    const atEnd = scalesOf('Kiosque Sud', { [axis]: 1 });

    for (const variant of VARIANTS) expect(atEnd[variant], variant).not.toBe(atStart[variant]);
  });
});

describe('the composition principle and the specimen of a brand guide', () => {
  /** The five mid-tones, as an image of the given proportions: each row repeats them, as many times as the width asks. */
  const shaped = (across: number, down: number) => {
    const row = pixelsOf(Array.from({ length: across }, (_, rank) => DIFFICULT_IMAGES['five mid-tones']![rank % 5]!));
    return stack(...Array.from({ length: down }, () => row));
  };
  const pixels = shaped(10, 10);
  type GivenIntent = Parameters<typeof generateBrandGuide>[0]['intent'];
  const guideAt = (intent?: GivenIntent, source = pixels) => generateBrandGuide({ pixels: source, intent });
  const POSITIONS = [0, 0.25, 0.5, 0.75, 1];
  const INTENTS = POSITIONS.flatMap((structuredLoose) =>
    // Classic–modern at its poles and where the image is the backdrop of the page.
    POSITIONS.flatMap((organicGeometric) => [0, 1].flatMap((calmEnergetic) => [0, 0.6, 1].map((classicModern) => ({ structuredLoose, organicGeometric, calmEnergetic, classicModern })))),
  );
  const CONTENTS = ['logo', 'figure', 'title', 'body', 'action', 'caption'];

  it('centres the elements on an axis, in a regular rhythm, for a structured intent', () => {
    const { composition } = guideAt({ structuredLoose: 0 });

    expect(composition).toMatchObject({ arrangement: 'axis', rhythm: 'regular' });
  });

  it('places the elements freely, in a varied rhythm, for a loose intent', () => {
    const { composition } = guideAt({ structuredLoose: 1 });

    expect(composition).toMatchObject({ arrangement: 'free', rhythm: 'varied' });
  });

  it('aligns the elements on one edge between the two', () => {
    expect(guideAt({ structuredLoose: 0.5 }).composition.arrangement).toBe('edge');
  });

  it('curves the forms and rounds the corners for an organic intent, and keeps them angular and sharp for a geometric one', () => {
    const organic = guideAt({ organicGeometric: 0 }).composition;
    const geometric = guideAt({ organicGeometric: 1 }).composition;

    expect(organic.form).toBe('curved');
    expect(organic.cornerRadius).toBeGreaterThan(0);
    expect(geometric).toMatchObject({ form: 'angular', cornerRadius: 0 });
  });

  it('calls angular every form whose corners round to nothing, and no other', () => {
    for (let step = 0; step <= 100; step++) {
      const { form, cornerRadius } = guideAt({ organicGeometric: step / 100 }).composition;

      expect(form === 'angular').toBe(cornerRadius === 0);
    }
  });

  it('rounds the corners less and less from organic to geometric, in whole pixels', () => {
    const radii = POSITIONS.map((organicGeometric) => guideAt({ organicGeometric }).composition.cornerRadius);

    expect(radii).toEqual([...radii].sort((one, other) => other - one));
    for (const radius of radii) expect(Number.isInteger(radius)).toBe(true);
  });

  it('shows each kind of content once in its one specimen, whatever the intent', () => {
    for (const intent of INTENTS) {
      expect(guideAt(intent).specimen.blocks.map(({ content }) => content).sort()).toEqual([...CONTENTS].sort());
    }
  });

  it('places every block inside the grid of the composition', () => {
    for (const intent of INTENTS) {
      const { composition, specimen } = guideAt(intent);

      for (const { column, span } of specimen.blocks) {
        expect(Number.isInteger(column) && Number.isInteger(span)).toBe(true);
        expect(column).toBeGreaterThanOrEqual(1);
        expect(span).toBeGreaterThanOrEqual(1);
        expect(column + span - 1).toBeLessThanOrEqual(composition.columns);
      }
    }
  });

  it('only uses sizes of the type scale and steps of the spacing scale', () => {
    for (const intent of INTENTS) {
      const { specimen, typeScale, spacingScale } = guideAt(intent);
      const sizes = typeScale.sizes.map(({ name }) => name);
      const steps = spacingScale.map(({ name }) => name);

      expect(steps).toContain(specimen.padding);
      expect(steps).toContain(specimen.gap);
      for (const block of specimen.blocks) {
        if (block.size) expect(sizes).toContain(block.size);
        if (block.spaceBefore) expect(steps).toContain(block.spaceBefore);
      }
    }
  });

  it('sets the title in the title size of the type scale, and the running text in the size of running text', () => {
    for (const intent of INTENTS) {
      const { specimen } = guideAt(intent);
      const block = (content: string) => specimen.blocks.find((one) => one.content === content)!;

      expect(block('title').size).toBe('title');
      expect(block('body').size).toBe('body');
    }
  });

  it('centres every block of a structured specimen on the axis, in its place and upright, with the same space between them', () => {
    const { specimen, composition } = guideAt({ structuredLoose: 0 });

    for (const { column, span, align, shift, turn } of specimen.blocks) {
      expect(align).toBe('center');
      // As many columns to the left of the block as to its right.
      expect(column - 1).toBe(composition.columns - (column + span - 1));
      expect(shift).toEqual({ x: 0, y: 0 });
      expect(turn).toBe(0);
    }
    expect(new Set(specimen.blocks.flatMap(({ spaceBefore }) => spaceBefore ?? [])).size).toBe(1);
  });

  it('starts the blocks of a loose specimen in different columns, moved and turned, with different spaces between them', () => {
    const { specimen } = guideAt({ structuredLoose: 1 });

    expect(new Set(specimen.blocks.map(({ column }) => column)).size).toBeGreaterThan(2);
    expect(specimen.blocks.some(({ shift }) => shift.x !== 0 || shift.y !== 0)).toBe(true);
    expect(specimen.blocks.some(({ turn }) => turn !== 0)).toBe(true);
    expect(new Set(specimen.blocks.flatMap(({ spaceBefore }) => spaceBefore ?? [])).size).toBeGreaterThan(1);
  });

  it('rounds a square figure fully for an organic intent, and leaves the corners of every figure square for a geometric one', () => {
    // Centred on an axis: a contained figure keeps its own height, so a square one stays square.
    expect(guideAt({ classicModern: 0, organicGeometric: 0, structuredLoose: 0 }).specimen.figure).toMatchObject({ aspect: 1, cornerShare: 0.5 });
    for (const classicModern of [0, 0.6, 1]) expect(guideAt({ classicModern, organicGeometric: 1 }).specimen.figure).toMatchObject({ cornerRadius: 0, cornerShare: 0 });
  });

  it('never rounds a figure that is not square into a pill: it takes the radius of the other surfaces', () => {
    const notSquare = [guideAt({ classicModern: 0, organicGeometric: 0 }, shaped(30, 10)), guideAt({ classicModern: 0, organicGeometric: 0 }, shaped(10, 30))];
    // An image that fills its place is as high as the rows it spans: it is never known to be square.
    for (const structuredLoose of [0, 0.5, 1]) notSquare.push(guideAt({ classicModern: 1, organicGeometric: 0, structuredLoose }));

    for (const { specimen, composition } of notSquare) {
      expect(specimen.figure.aspect === 1 && !specimen.figure.fills).toBe(false);
      expect(specimen.figure.cornerShare).toBe(0);
      expect(specimen.figure.cornerRadius).toBe(composition.cornerRadius);
      expect(specimen.figure.cornerRadius).toBeLessThanOrEqual(24);
    }
  });

  it('rounds the figure less and less towards geometric, and never less than the other surfaces', () => {
    const along = POSITIONS.map((organicGeometric) => guideAt({ classicModern: 0, organicGeometric, structuredLoose: 0 }));
    const shares = along.map(({ specimen }) => specimen.figure.cornerShare);

    expect(shares).toEqual([...shares].sort((one, other) => other - one));
    for (const { specimen, composition } of along) {
      // The least radius, in whole pixels: that of the other surfaces.
      expect(specimen.figure.cornerRadius).toBe(composition.cornerRadius);
      expect(specimen.figure.cornerShare === 0).toBe(composition.cornerRadius === 0);
    }
  });

  /** An image `across` by `down` of one plain colour, holding a block of another colour. */
  const onPlainGround = (across: number, down: number, block: { x: number; y: number; width: number; height: number }) => {
    const ground: Rgb = [242, 242, 242];
    const rows = Array.from({ length: down }, (_, y) =>
      pixelsOf(Array.from({ length: across }, (_, x): Rgb => (x >= block.x && x < block.x + block.width && y >= block.y && y < block.y + block.height ? [40, 90, 200] : ground))),
    );
    return stack(...rows);
  };

  it('frames the subject of an image on a plain ground: the figure shows the part of the image that differs from its edges', () => {
    const { focus } = guideAt({}, onPlainGround(40, 20, { x: 16, y: 7, width: 8, height: 6 })).specimen.figure;

    // The block, and a little of the ground around it.
    expect(focus.x).toBeLessThanOrEqual(16 / 40);
    expect(focus.x).toBeGreaterThan(0.3);
    expect(focus.y).toBeLessThanOrEqual(7 / 20);
    expect(focus.x + focus.width).toBeGreaterThanOrEqual(24 / 40);
    expect(focus.x + focus.width).toBeLessThan(0.7);
    expect(focus.y + focus.height).toBeGreaterThanOrEqual(13 / 20);
  });

  it('frames a white subject on a transparent ground, as on any plain ground', () => {
    const across = 40;
    const down = 20;
    const data = new Uint8ClampedArray(across * down * 4);
    for (let y = 0; y < down; y++) {
      for (let x = 0; x < across; x++) {
        const at = (y * across + x) * 4;
        const inSubject = x >= 16 && x < 24 && y >= 7 && y < 13;
        data.set(inSubject ? [255, 255, 255, 255] : [0, 0, 0, 0], at);
      }
    }
    const { focus } = guideAt({}, { width: across, height: down, data }).specimen.figure;

    expect(focus.x).toBeGreaterThan(0.3);
    expect(focus.x + focus.width).toBeLessThan(0.7);
  });

  it('shows the whole of an image that has no plain ground, and never a part beyond its edges', () => {
    // The five mid-tones repeated: no colour dominates the edges.
    expect(guideAt({}, shaped(30, 20)).specimen.figure.focus).toEqual({ x: 0, y: 0, width: 1, height: 1 });
    for (const block of [{ x: 0, y: 0, width: 5, height: 5 }, { x: 35, y: 15, width: 5, height: 5 }]) {
      const { x, y, width, height } = guideAt({}, onPlainGround(40, 20, block)).specimen.figure.focus;

      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(1 + 1e-9);
      expect(y + height).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  it('gives a contained image the proportions of the source image, within bounds, and never a larger place than a square', () => {
    const aspectOf = (source: ReturnType<typeof shaped>) => guideAt({ classicModern: 0 }, source).specimen.figure;

    expect(aspectOf(shaped(10, 10)).aspect).toBe(1);
    expect(aspectOf(shaped(12, 10)).aspect).toBe(1.2);
    expect(aspectOf(shaped(10, 12)).aspect).toBeCloseTo(0.83, 2);
    // A panorama or a tall strip is cropped to the bounds.
    expect(aspectOf(shaped(40, 10)).aspect).toBe(1.6);
    expect(aspectOf(shaped(10, 40)).aspect).toBe(0.75);
    for (const source of [shaped(40, 10), shaped(10, 10), shaped(10, 40)]) {
      const { side, aspect } = aspectOf(source);
      // Neither wider nor higher than the square of 0.8 of its columns it used to be.
      expect(side).toBeLessThanOrEqual(0.8);
      expect(side / aspect).toBeLessThanOrEqual(0.8 + 1e-9);
    }
  });

  it('gives the accent colour to the action, and to nothing else', () => {
    const { specimen, palette } = guideAt();

    expect(specimen.blocks.filter(({ surface, colour }) => surface === 'accent' || colour === 'accent').map(({ content }) => content)).toEqual(['action']);
    expect(specimen.blocks.find(({ content }) => content === 'action')).toMatchObject({ surface: 'accent', colour: palette.accent.pairedWith });
  });

  it('keeps a place for the source image, which the brand guide itself does not hold', () => {
    for (const intent of INTENTS) {
      const guide = guideAt(intent);

      expect(guide.specimen.figure.side).toBeGreaterThan(0);
      expect(guide.specimen.figure.side).toBeLessThanOrEqual(1);
      expect(guide.specimen.figure.aspect).toBeGreaterThan(0);
      expect(JSON.stringify(guide)).not.toMatch(/blob:|data:image/);
    }
  });

  it('gives every block cells of its own: no two blocks share a cell of the grid', () => {
    for (const intent of INTENTS) {
      const taken = new Set<string>();
      const { composition, specimen } = guideAt(intent);
      // An image that is the backdrop of the page lies under every other block.
      const apart = specimen.blocks.filter(({ content }) => !(content === 'figure' && composition.image === 'backdrop'));
      for (const { column, span, row, rows } of apart) {
        expect(row).toBeGreaterThanOrEqual(1);
        expect(rows).toBeGreaterThanOrEqual(1);
        for (let across = column; across < column + span; across++) {
          for (let down = row; down < row + rows; down++) {
            expect(taken).not.toContain(`${across},${down}`);
            taken.add(`${across},${down}`);
          }
        }
      }
    }
  });

  it('holds the image within the margins, beside the text and never above it, for a classic intent', () => {
    for (const structuredLoose of [0, 0.5, 1]) {
      const { composition, specimen } = guideAt({ classicModern: 0, structuredLoose });
      const figure = specimen.blocks.find(({ content }) => content === 'figure')!;
      const texts = specimen.blocks.filter(({ content }) => content !== 'figure');

      expect(composition.image).toBe('contained');
      expect(specimen.figure.fills).toBe(false);
      for (const block of specimen.blocks) expect(block.bleed ?? []).toEqual([]);
      // Beside: the image shares its first row with text, in other columns, and never stands above the text.
      expect(figure.row).toBe(Math.min(...texts.map(({ row }) => row)));
      expect(texts.some(({ row, column, span }) => row === figure.row && (column + span <= figure.column || column >= figure.column + figure.span))).toBe(true);
      // Held in the middle of the columns it takes, except where the elements are placed freely.
      if (structuredLoose < 1) expect(figure.align).toBe('center');
    }
  });

  it('gives the image a whole side of the page for a modern intent: the whole width, or the whole height beside the text', () => {
    for (const structuredLoose of [0, 0.5, 1]) {
      const { composition, specimen } = guideAt({ classicModern: 1, structuredLoose });
      const figure = specimen.blocks.find(({ content }) => content === 'figure')!;

      expect(composition.image).toBe('expansive');
      expect(specimen.figure.side).toBe(1);
      expect(figure.span === composition.columns || figure.rows > 1).toBe(true);
    }
  });

  it('makes the image the backdrop of the whole page between the middle and modern, under a veil of the background colour', () => {
    for (const structuredLoose of [0, 0.5, 1]) {
      for (const organicGeometric of [0, 1]) {
        const { composition, specimen } = guideAt({ classicModern: 0.6, structuredLoose, organicGeometric });
        const figure = specimen.blocks.find(({ content }) => content === 'figure')!;
        const lastRow = Math.max(...specimen.blocks.map(({ row, rows }) => row + rows - 1));

        expect(composition.image).toBe('backdrop');
        expect(figure).toMatchObject({ column: 1, span: composition.columns, row: 1, rows: lastRow, bleed: ['top', 'right', 'bottom', 'left'] });
        expect(specimen.figure).toMatchObject({ side: 1, cornerRadius: 0 });
        expect(specimen.figure.veil).toMatchObject({ role: 'background' });
        // Running text, the caption and the logo stand on the veiled image itself, with no surface of their own.
        for (const content of ['logo', 'body', 'caption']) expect(specimen.blocks.find((block) => block.content === content)!.surface).toBeUndefined();
      }
    }
  });

  it('lets the veil fade away beside the text when the text is aligned on one edge, and only then', () => {
    const veilAt = (structuredLoose: number) => {
      const { specimen, composition } = guideAt({ classicModern: 0.6, structuredLoose });
      const texts = specimen.blocks.filter(({ content }) => content !== 'figure');
      return { veil: specimen.figure.veil!, textColumns: Math.max(...texts.map(({ column, span }) => column + span - 1)) / composition.columns };
    };

    const edge = veilAt(0.5);
    // The veil is whole under every column that holds text, and gone at the far edge of the page.
    expect(edge.veil.fadeFrom).toBe(Math.round(edge.textColumns * 100) / 100);
    expect(edge.veil.fadeFrom).toBeLessThan(0.8);
    expect(veilAt(0).veil.fadeFrom).toBeUndefined();
    expect(veilAt(1).veil.fadeFrom).toBeUndefined();
  });

  it('veils no image that is not the backdrop', () => {
    for (const classicModern of [0, 1]) expect(guideAt({ classicModern }).specimen.figure.veil).toBeUndefined();
  });

  it('lays a light veil over a backdrop and blurs it a little, more for a calm intent than for an energetic one', () => {
    const veilAt = (calmEnergetic: number) => guideAt({ classicModern: 0.6, calmEnergetic }).specimen.figure.veil!;
    const calm = veilAt(0);
    const energetic = veilAt(1);

    for (const { opacity, blur } of [calm, energetic]) {
      // Light: the image is still what the eye sees first.
      expect(opacity).toBeGreaterThan(0.2);
      expect(opacity).toBeLessThan(0.6);
      expect(Number.isInteger(blur) && blur > 0).toBe(true);
    }
    expect(calm.opacity).toBeGreaterThan(energetic.opacity);
    expect(calm.blur).toBeGreaterThan(energetic.blur);
  });

  it('runs an angular image to the edges of the page it touches, and never a rounded one, when it is not the backdrop', () => {
    const angular = guideAt({ classicModern: 1, organicGeometric: 1, structuredLoose: 0.5 });
    const rounded = guideAt({ classicModern: 1, organicGeometric: 0, structuredLoose: 0.5 });
    const bleedOf = ({ specimen }: typeof angular) => specimen.blocks.find(({ content }) => content === 'figure')!.bleed ?? [];

    expect(bleedOf(angular)).toEqual(['top', 'right', 'bottom']);
    expect(bleedOf(rounded)).toEqual([]);
  });

  it('only runs to an edge of the page a block that touches that edge', () => {
    for (const intent of INTENTS) {
      const { composition, specimen } = guideAt(intent);
      const lastRow = Math.max(...specimen.blocks.map(({ row, rows }) => row + rows - 1));

      for (const { column, span, row, rows, bleed = [] } of specimen.blocks) {
        if (bleed.includes('left')) expect(column).toBe(1);
        if (bleed.includes('right')) expect(column + span - 1).toBe(composition.columns);
        if (bleed.includes('top')) expect(row).toBe(1);
        if (bleed.includes('bottom')) expect(row + rows - 1).toBe(lastRow);
      }
    }
  });

  /** The rows that hold text: every row but one that holds nothing but an image filling its place. */
  const textRows = ({ specimen }: ReturnType<typeof guideAt>) => {
    const rows = specimen.blocks.filter(({ content }) => content !== 'figure' || !specimen.figure.fills).flatMap(({ row, rows }) => Array.from({ length: rows }, (_, down) => row + down));
    return { first: Math.min(...rows), last: Math.max(...rows) };
  };
  const rowOf = ({ specimen }: ReturnType<typeof guideAt>, content: string) => specimen.blocks.find((block) => block.content === content)!.row;

  /** Where the share of a gap and of a row stand among the shares of the free height: the gap above row `n` is at `2n - 2`, row `n` at `2n - 1`. */
  const gapAbove = (row: number) => 2 * row - 2;
  const rowAt = (row: number) => 2 * row - 1;

  it('shares out the height the blocks leave among the gaps and the rows, top to bottom, in shares that add up to one', () => {
    for (const intent of INTENTS) {
      const { specimen } = guideAt(intent);
      const lastRow = Math.max(...specimen.blocks.map(({ row, rows }) => row + rows - 1));

      expect(specimen.freeHeight).toHaveLength(2 * lastRow + 1);
      for (const share of specimen.freeHeight) expect(share).toBeGreaterThanOrEqual(0);
      expect(specimen.freeHeight.reduce((sum, share) => sum + share, 0)).toBeCloseTo(1, 10);
      expect(specimen.figure.fills).toBe(specimen.figure.side === 1);
    }
  });

  it('gives all the free height to a row that holds nothing but an image filling its place, so that the image is never squeezed thin', () => {
    // A band above the text: the image alone in the first row.
    const guide = guideAt({ structuredLoose: 0, classicModern: 1 });
    const expected = guide.specimen.freeHeight.map(() => 0);
    expected[rowAt(rowOf(guide, 'figure'))] = 1;

    expect(textRows(guide).first).toBeGreaterThan(rowOf(guide, 'figure'));
    expect(guide.specimen.freeHeight).toEqual(expected);
  });

  it('centres the text in the height of the page when the elements are centred on an axis', () => {
    for (const classicModern of [0, 0.6]) {
      const guide = guideAt({ structuredLoose: 0, classicModern });
      const { first, last } = textRows(guide);
      const expected = guide.specimen.freeHeight.map(() => 0);
      expected[gapAbove(first)] = 0.5;
      expected[gapAbove(last + 1)] = 0.5;

      expect(guide.specimen.freeHeight).toEqual(expected);
    }
  });

  it('on an edge, sets a contained image beside the logo, as high as the height left, and the text under both across the page', () => {
    const guide = guideAt({ structuredLoose: 0.5, classicModern: 0 });
    const { specimen, composition } = guide;
    const block = (content: string) => specimen.blocks.find((one) => one.content === content)!;
    const expected = specimen.freeHeight.map(() => 0);
    expected[rowAt(rowOf(guide, 'figure'))] = 1;

    expect(block('figure')).toMatchObject({ row: block('logo').row, rows: 1, align: 'center' });
    expect(specimen.figure.fitsRow).toBe(true);
    expect(specimen.freeHeight).toEqual(expected);
    // The title across the page; running text narrower, for lines that stay readable.
    expect(block('title').span).toBe(composition.columns);
    expect(block('body').span).toBe(4);
    for (const content of ['title', 'body', 'action', 'caption']) expect(block(content).row).toBeGreaterThan(block('figure').row);
  });

  it('gives a figure the height of its row only where it stands beside the logo on an edge', () => {
    for (const intent of INTENTS) {
      const { specimen, composition } = guideAt(intent);

      expect(specimen.figure.fitsRow).toBe(composition.image === 'contained' && composition.arrangement === 'edge');
    }
  });

  it('keeps the logo at the top and sets the rest at the bottom when the elements are aligned on one edge', () => {
    for (const classicModern of [0.6, 1]) {
      const guide = guideAt({ structuredLoose: 0.5, classicModern });
      const expected = guide.specimen.freeHeight.map(() => 0);
      expected[gapAbove(rowOf(guide, 'logo') + 1)] = 1;

      expect(textRows(guide).first).toBe(rowOf(guide, 'logo'));
      expect(guide.specimen.freeHeight).toEqual(expected);
    }
  });

  it('spreads the rows of text over the whole height when the elements are placed freely', () => {
    for (const classicModern of [0, 0.6, 1]) {
      const guide = guideAt({ structuredLoose: 1, classicModern });
      const { first, last } = textRows(guide);
      const expected = guide.specimen.freeHeight.map(() => 0);
      for (let row = first + 1; row <= last; row++) expected[gapAbove(row)] = 1 / (last - first);

      guide.specimen.freeHeight.forEach((share, at) => expect(share).toBeCloseTo(expected[at]!, 10));
    }
  });

  it('sets the text under a band of image one step tighter, so that the band keeps its height on a full page', () => {
    const steps = ['xs', 's', 'm', 'l', 'xl'];
    // A band: the image alone in the first row, above text centred on an axis.
    for (const structuredLoose of [0, 0.2]) {
      const under = guideAt({ structuredLoose, classicModern: 1 }).specimen;
      const beside = guideAt({ structuredLoose, classicModern: 0.6 }).specimen;
      const spaceOf = (specimen: typeof under, content: string) => steps.indexOf(specimen.blocks.find((block) => block.content === content)!.spaceBefore!);

      for (const content of ['title', 'body', 'action', 'caption']) expect(spaceOf(under, content)).toBe(spaceOf(beside, content) - 1);
    }
  });

  it('never moves or turns an image that fills its place', () => {
    for (const intent of INTENTS) {
      const { specimen } = guideAt(intent);
      const figure = specimen.blocks.find(({ content }) => content === 'figure')!;

      if (specimen.figure.side === 1) expect(figure).toMatchObject({ shift: { x: 0, y: 0 }, turn: 0 });
    }
  });

  describe('the decoration', () => {
    const decorationAt = (intent: GivenIntent) => guideAt(intent).composition.decoration;

    it('frames surfaces with a rule for a classic intent, and gives them no shadow', () => {
      const { frame, shadow } = decorationAt({ classicModern: 0 });

      expect(frame).toBeGreaterThan(0);
      expect(shadow.offset).toBe(0);
    });

    it('gives surfaces a shadow and no frame for a modern intent that is not calm', () => {
      const { frame, shadow } = decorationAt({ classicModern: 1, calmEnergetic: 1 });

      expect(frame).toBe(0);
      expect(shadow.offset).toBeGreaterThan(0);
    });

    it('casts a sharp shadow only where the form is angular', () => {
      for (let step = 0; step <= 20; step++) {
        const { decoration, form } = guideAt({ classicModern: 1, calmEnergetic: 1, organicGeometric: step / 20 }).composition;

        expect(decoration.shadow.blur === 0).toBe(form === 'angular');
        expect(decoration.shadow.strength === 1).toBe(form === 'angular');
      }
    });

    it('casts a sharp shadow for a geometric intent and a soft, lighter one for an organic intent', () => {
      const geometric = decorationAt({ classicModern: 1, calmEnergetic: 1, organicGeometric: 1 }).shadow;
      const organic = decorationAt({ classicModern: 1, calmEnergetic: 1, organicGeometric: 0 }).shadow;

      expect(geometric).toMatchObject({ blur: 0, strength: 1, layers: 1 });
      expect(organic.blur).toBeGreaterThan(0);
      expect(organic.strength).toBeLessThan(1);
    });

    it('draws a soft shadow in two light layers, spreading twice as far as it falls', () => {
      for (const organicGeometric of [0, 0.25, 0.5]) {
        const { shadow } = decorationAt({ classicModern: 1, calmEnergetic: 1, organicGeometric });

        expect(shadow.layers).toBe(2);
        expect(shadow.blur).toBe(2 * shadow.offset);
        expect(shadow.strength).toBeGreaterThan(0);
        expect(shadow.strength).toBeLessThanOrEqual(0.15);
      }
    });

    it('leaves a calm modern intent bare: no frame and no shadow', () => {
      expect(decorationAt({ classicModern: 1, calmEnergetic: 0 })).toMatchObject({ frame: 0, shadow: { offset: 0 } });
    });

    it('underlines the title in every brand guide, more heavily for an energetic intent', () => {
      for (const classicModern of [0, 1]) {
        const calm = decorationAt({ classicModern, calmEnergetic: 0 }).underline;
        const energetic = decorationAt({ classicModern, calmEnergetic: 1 }).underline;

        expect(calm).toBeGreaterThanOrEqual(1);
        expect(energetic).toBeGreaterThanOrEqual(calm);
      }
      expect(decorationAt({ classicModern: 1, calmEnergetic: 1 }).underline).toBeGreaterThan(decorationAt({ classicModern: 1, calmEnergetic: 0 }).underline);
    });

    it('underlines the title for a structured intent and highlights it for a loose one', () => {
      expect(decorationAt({ structuredLoose: 0 }).titleEmphasis).toBe('underline');
      expect(decorationAt({ structuredLoose: 1 }).titleEmphasis).toBe('highlight');
    });

    it('sets a highlighted title on the primary colour, in the role legible against it, and an underlined one on the background', () => {
      const titleOf = (structuredLoose: number) => {
        const guide = guideAt({ classicModern: 0, structuredLoose });
        return { title: guide.specimen.blocks.find(({ content }) => content === 'title')!, palette: guide.palette };
      };
      const highlighted = titleOf(1);
      const underlined = titleOf(0);

      expect(highlighted.title).toMatchObject({ surface: 'primary', colour: highlighted.palette.primary.pairedWith });
      expect(underlined.title.surface).toBeUndefined();
      expect(underlined.title.colour).toBe('text');
    });

    it('gives every measure in whole pixels', () => {
      for (const intent of INTENTS) {
        const { frame, shadow, underline } = decorationAt(intent);

        for (const measure of [frame, shadow.offset, shadow.blur, underline]) expect(Number.isInteger(measure) && measure >= 0).toBe(true);
      }
    });
  });

  describe.each(Object.entries(DIFFICULT_IMAGES))('the decoration from %s', (_, colours) => {
    it('draws its rules in roles that can be told from the background, in every palette proposal, where the image is not the backdrop', () => {
      const { paletteProposals } = generateBrandGuide({ pixels: pixelsOf(colours) });

      paletteProposals.forEach((_proposal, rank) => {
        const { palette, specimen } = generateBrandGuide({ pixels: pixelsOf(colours), intent: { classicModern: 0 }, keptProposals: { palette: rank } });

        for (const role of [specimen.underline, specimen.outline]) {
          expect(contrastBetween(palette[role].colour, palette.background.colour)).toBeGreaterThanOrEqual(3);
        }
      });
    });
  });

  describe.each(Object.entries(DIFFICULT_IMAGES))('from %s', (_, colours) => {
    // Where the image is not the backdrop of the page: over a backdrop, nothing is guaranteed.
    it.each([
      [0, 0],
      [0.5, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ])('sets every text of the specimen in a role that is legible on the surface it stands on, in every palette proposal, with calm–energetic at %s and classic–modern at %s', (calmEnergetic, classicModern) => {
      const intent = { calmEnergetic, classicModern };
      const { paletteProposals } = generateBrandGuide({ pixels: pixelsOf(colours), intent });

      paletteProposals.forEach((_proposal, rank) => {
        const { palette, specimen } = generateBrandGuide({ pixels: pixelsOf(colours), intent, keptProposals: { palette: rank } });
        for (const { colour, surface } of specimen.blocks) {
          if (!colour) continue;
          expect(contrastBetween(palette[colour].colour, palette[surface ?? 'background'].colour)).toBeGreaterThanOrEqual(4.5);
        }
      });
    });
  });

  it('moves or turns some block of every free specimen, however little past the edge of free it is', () => {
    const { composition, specimen } = guideAt({ structuredLoose: 0.67 });

    expect(composition.arrangement).toBe('free');
    expect(specimen.blocks.some(({ shift, turn }) => shift.x !== 0 || shift.y !== 0 || turn !== 0)).toBe(true);
  });

  it('differs between the poles of structured–loose and between those of organic–geometric', () => {
    for (const classicModern of [0, 0.6, 1]) {
      const at = (intent: GivenIntent) => {
        const { composition, specimen } = guideAt({ classicModern, ...intent });
        return { composition, specimen };
      };

      expect(at({ structuredLoose: 0 })).not.toEqual(at({ structuredLoose: 1 }));
      expect(at({ organicGeometric: 0 })).not.toEqual(at({ organicGeometric: 1 }));
    }
  });

  it('gives the same composition and the same specimen for the same inputs', () => {
    const intent = { calmEnergetic: 0.3, classicModern: 0.7, structuredLoose: 0.9, organicGeometric: 0.4 };

    expect(guideAt(intent).composition).toEqual(guideAt(intent).composition);
    expect(guideAt(intent).specimen).toEqual(guideAt(intent).specimen);
  });
});
