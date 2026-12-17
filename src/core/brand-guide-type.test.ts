/** The brand guide: its scales, its intent and its typography. */
import { describe, expect, it } from 'vitest';
import { completeIntent, generateBrandGuide, TYPEFACE_SELECTION } from './brand-guide.ts';
import { proposeTypographies } from './typography.ts';
import {
  ANY_IMAGE,
  DIFFICULT_IMAGES,
  EXTREME_INTENTS,
  ROLES,
  colourfulness,
  contrastBetween,
  pixelsOf,
  stack,
  times,
  type Rgb,
} from './brand-guide.test-helpers.ts';
import { rgbFromHex } from './oklab.ts';

describe('the type scale of a brand guide', () => {
  const scaleAt = (intent: { calmEnergetic?: number; classicModern?: number }) =>
    generateBrandGuide({ pixels: ANY_IMAGE(), intent }).typeScale;
  const RUNNING_TEXT = ['caption', 'body'];
  const SCALE_INTENTS = [0, 0.5, 1].flatMap((calmEnergetic) =>
    [0, 0.5, 1].map((classicModern) => ({ calmEnergetic, classicModern })),
  );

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

      for (const [rank, heading] of headings.slice(1).entries())
        expect(heading.leading).toBeLessThanOrEqual(headings[rank]!.leading);
      for (const heading of headings) expect(body.leading).toBeGreaterThan(heading.leading);
    }
    // Six sizes far apart: the smallest heading is set on clearly more open lines than the largest.
    const wide = scaleAt({ calmEnergetic: 1, classicModern: 0 }).sizes;
    expect(
      wide.find(({ name }) => name === 'subheading')!.leading - wide.find(({ name }) => name === 'display')!.leading,
    ).toBeGreaterThanOrEqual(0.1);
  });

  it('sets running text and the title on more open lines for a calm intent', () => {
    const leadingOf = (calmEnergetic: number, name: string) =>
      scaleAt({ calmEnergetic, classicModern: 0 }).sizes.find((size) => size.name === name)!.leading;

    for (const name of ['body', 'title']) expect(leadingOf(0, name)).toBeGreaterThan(leadingOf(1, name));
  });

  it('has six sizes for a classic intent and two for a modern one', () => {
    expect(scaleAt({ classicModern: 0 }).sizes).toHaveLength(6);
    expect(scaleAt({ classicModern: 1 }).sizes).toHaveLength(2);
  });

  it('has five or six sizes towards classic and two or three towards modern', () => {
    for (const classic of [0, 0.1, 0.2, 0.3])
      expect([5, 6]).toContain(scaleAt({ classicModern: classic }).sizes.length);
    for (const modern of [0.7, 0.8, 0.9, 1]) expect([2, 3]).toContain(scaleAt({ classicModern: modern }).sizes.length);
  });

  it('never gains a size as the intent moves towards modern', () => {
    const counts = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map(
      (at) => scaleAt({ classicModern: at }).sizes.length,
    );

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
      'caption',
      'body',
      'subheading',
      'heading',
      'title',
      'display',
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
    expect(scaleAt({ calmEnergetic: 1, classicModern: 1 }).sizes).toEqual([
      { name: 'body', size: 16, leading: 1.4 },
      { name: 'title', size: 54, leading: 1.05 },
    ]);
  });

  it('never sets text under 12 pixels', () => {
    for (const calmEnergetic of [0, 0.5, 1]) {
      expect(scaleAt({ calmEnergetic, classicModern: 0 }).sizes[0]!.size).toBeGreaterThanOrEqual(12);
    }
  });
});

describe('the spacing scale of a brand guide', () => {
  const spacingAt = (calmEnergetic: number) =>
    generateBrandGuide({ pixels: ANY_IMAGE(), intent: { calmEnergetic } }).spacingScale;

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
        const [r, g, b] = rgbFromHex(palette[role].colour);
        expect(r).toBeGreaterThanOrEqual(g);
        expect(g).toBeGreaterThanOrEqual(b);
        expect(r).toBeGreaterThan(b);
      }
    }
  });

  it('leaves the extracted colours as the image gives them', () => {
    const pixels = () => pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
    const extractedAt = (calmEnergetic: number) =>
      generateBrandGuide({ pixels: pixels(), intent: { calmEnergetic } }).extractedColours;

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

    it('still offers three or four palette proposals when no colour is left out, a light one and a dark one among them', () => {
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

    it('keeps every other colour legible against the role it is paired with, the accent as a graphic, in every proposal', () => {
      for (const { paletteProposals } of guides()) {
        for (const { palette } of paletteProposals) {
          for (const role of ['primary', 'secondary', 'accent'] as const) {
            const { colour, pairedWith, contrast } = palette[role];
            const measured = contrastBetween(colour, palette[pairedWith].colour);

            // The accent is drawn, never set as text: it needs the contrast of a graphic (#54).
            expect(measured).toBeGreaterThanOrEqual(role === 'accent' ? 3 : 4.5);
            expect(contrast).toBeLessThanOrEqual(measured);
          }
        }
      }
    });

    it('still gives the five roles five different colours in every proposal', () => {
      for (const { paletteProposals } of guides()) {
        for (const { palette } of paletteProposals)
          expect(new Set(ROLES.map((role) => palette[role].colour)).size).toBe(5);
      }
    });
  });

  it('sits in the middle of every axis when no intent is given', () => {
    const middle = { calmEnergetic: 0.5, classicModern: 0.5, structuredLoose: 0.5, organicGeometric: 0.5 };

    expect(generateBrandGuide({ pixels: ANY_IMAGE() })).toEqual(
      generateBrandGuide({ pixels: ANY_IMAGE(), intent: middle }),
    );
  });

  it('brings a position beyond a pole back to that pole', () => {
    const at = (calmEnergetic: number, classicModern: number) =>
      generateBrandGuide({ pixels: ANY_IMAGE(), intent: { calmEnergetic, classicModern } });

    expect(at(7, -3)).toEqual(at(1, 0));
    expect(at(NaN, Infinity)).toEqual(at(0.5, 0.5));
  });

  it('gives the same brand guide for the same intent', () => {
    const intent = { calmEnergetic: 0.83, classicModern: 0.21, structuredLoose: 0.4, organicGeometric: 0.9 };

    expect(generateBrandGuide({ pixels: ANY_IMAGE(), intent })).toEqual(
      generateBrandGuide({ pixels: ANY_IMAGE(), intent }),
    );
  });
});

describe('the typography of a brand guide', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  const typographyAt = (intent: Parameters<typeof generateBrandGuide>[0]['intent']) =>
    generateBrandGuide({ pixels, intent }).typography;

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

  it('never gives the headings a tracking of negative zero, which the sheet would write "-0 em"', () => {
    // The example image's sheet showed "interlettrage -0 em": every position of the two axes that set the tracking, a hundredth apart.
    const positions = Array.from({ length: 101 }, (_, step) => step / 100);
    for (const classicModern of positions)
      for (const calmEnergetic of positions) {
        // The rule alone, the whole brand guide being too slow to make ten thousand times.
        const { tracking } = proposeTypographies(completeIntent({ classicModern, calmEnergetic }))[0]!.settings
          .headings;
        expect(Object.is(tracking, -0), `classic–modern ${classicModern}, calm–energetic ${calmEnergetic}`).toBe(false);
      }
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
      expect(sizes).toEqual({
        caption: 'body',
        body: 'body',
        subheading: 'headings',
        heading: 'headings',
        title: 'headings',
        display: 'headings',
      });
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

  it.each([0, 1])(
    'chooses another family for a geometric intent than for an organic one, with classic–modern at %s',
    (classicModern) => {
      const organic = typographyAt({ classicModern, organicGeometric: 0 }).families.map(({ name }) => name);
      const geometric = typographyAt({ classicModern, organicGeometric: 1 }).families.map(({ name }) => name);

      for (const name of organic) expect(geometric).not.toContain(name);
    },
  );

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

    expect(typographyProposals.map(({ families }) => families[0]!.name)).toEqual([
      'Space Grotesk',
      'Inter',
      'Atkinson Hyperlegible Next',
    ]);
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

  it.each([-1, 3, 1.5, Number.NaN])(
    'keeps the first proposal when asked for proposal %s, which does not exist',
    (chosen) => {
      const guide = generateBrandGuide({ pixels, keptProposals: { typography: chosen } });

      expect(guide.typography).toEqual(guide.typographyProposals[0]);
    },
  );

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
