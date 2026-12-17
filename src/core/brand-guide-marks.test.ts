/** The brand guide: its logo, and its marks, family by family. */
import { describe, expect, it } from 'vitest';
import { generateBrandGuide, TYPEFACE_SELECTION } from './brand-guide.ts';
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

describe('the logo of a brand guide', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  // The logo with the initial in pixels kept, the family these tests describe: the other families have tests of their own.
  const logoOf = (brandName?: string, intent?: Parameters<typeof generateBrandGuide>[0]['intent']) =>
    generateBrandGuide({
      pixels,
      brandName,
      intent,
      keptProposals: { mark: { family: 'initial-in-pixels', variant: null } },
    }).logo;
  /** The width of each pixel of a mark, as its SVG gives them. */
  const pixelWidths = (svg: string) =>
    [...svg.matchAll(/<rect [^>]*width="([\d.]+)"/g)].map(([, width]) => Number(width));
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
    it.each([0, 0.5, 1])(
      'uses only colours of the palette, legible on its background, in every palette proposal, with calm–energetic at %s',
      (calmEnergetic) => {
        const intent = { calmEnergetic };
        const { paletteProposals } = generateBrandGuide({ pixels: pixelsOf(colours), intent });

        paletteProposals.forEach((_proposal, rank) => {
          const { palette, logo } = generateBrandGuide({
            pixels: pixelsOf(colours),
            intent,
            keptProposals: { palette: rank, mark: { family: 'initial-in-pixels', variant: null } },
          });
          const used = new Set(logo.mark.svg.match(/#[0-9a-f]{6}/g));

          expect(used.size).toBeGreaterThan(0);
          for (const colour of used) {
            expect(ROLES.map((role) => palette[role].colour)).toContain(colour);
            // What a graphic needs to be told from its background, as WCAG 2 defines it.
            expect(contrastBetween(colour, palette.background.colour)).toBeGreaterThanOrEqual(3);
          }
        });
      },
    );
  });

  it('rounds the pixels for an organic intent, and keeps them square for a geometric one', () => {
    expect(logoOf('Maison', { organicGeometric: 0 }).mark.svg).toMatch(/rx="[1-9]/);
    expect(logoOf('Maison', { organicGeometric: 1 }).mark.svg).not.toMatch(/rx="[1-9]/);
  });

  it('fills more of each cell for an energetic intent than for a calm one', () => {
    const calm = pixelWidths(logoOf('Maison', { calmEnergetic: 0 }).mark.svg);
    const energetic = pixelWidths(logoOf('Maison', { calmEnergetic: 1 }).mark.svg);

    expect(Math.min(...energetic)).toBeGreaterThan(Math.max(...calm));
  });

  it('keeps every pixel in its place for a structured intent, and turns them for a loose one', () => {
    expect(logoOf('Maison', { structuredLoose: 0 }).mark.svg).not.toMatch(/transform=/);
    expect(logoOf('Maison', { structuredLoose: 1 }).mark.svg).toMatch(/rotate\(/);
  });

  it('changes nothing in the mark with classic–modern, which governs the typography alone', () => {
    expect(logoOf('Maison', { classicModern: 0 }).mark).toEqual(logoOf('Maison', { classicModern: 1 }).mark);
  });

  it('draws the same mark from the same inputs', () => {
    const intent = { calmEnergetic: 0.3, classicModern: 0.7, structuredLoose: 0.9, organicGeometric: 0.4 };

    expect(logoOf('Rivage', intent)).toEqual(logoOf('Rivage', intent));
  });
});

describe('the mark proposals of a brand guide', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  type GivenIntent = Parameters<typeof generateBrandGuide>[0]['intent'];
  const proposalsOf = (brandName: string, intent?: GivenIntent) =>
    generateBrandGuide({ pixels, brandName, intent }).markProposals;
  const MONOGRAMS = ['interlaced-initials', 'joined-initials', 'initial-in-hollow'];
  const WHOLE_NAME = ['name-stacked', 'name-in-band'];
  const NO_LETTER = ['concentric-arcs', 'blocks-of-primitives', 'containers', 'containers', 'containers'];
  const GESTURES = ['mirror', 'tiling', 'rotation', 'counter-form', 'out-of-frame', 'hatching'];
  const SCALES = ['shrinking-scales', 'shrinking-scales', 'shrinking-scales', 'shrinking-scales'];
  const FAMILIES = [...MONOGRAMS, ...WHOLE_NAME, ...NO_LETTER, ...GESTURES, ...SCALES, 'initial-in-pixels'];
  const VARIANTS: (string | null)[] = [
    ...[...MONOGRAMS, ...WHOLE_NAME].map(() => null),
    ...[null, null, 'shield', 'arch', 'circle'],
    ...GESTURES.map(() => null),
    ...['corner', 'clearest', 'centred', 'row'],
    null,
  ];
  const identities = (marks: { family: string; variant: string | null }[]) =>
    marks.map(({ family, variant }) => ({ family, variant }));

  it('holds every candidate, each named by its family and variant, in declaration order when no order is given', () => {
    const guide = generateBrandGuide({ pixels, brandName: 'Rivage Sud' });

    expect(identities(guide.markCandidates)).toEqual(
      FAMILIES.map((family, rank) => ({ family, variant: VARIANTS[rank] })),
    );
  });

  it('proposes every candidate while the model has given no order: until it ranks the marks, the visitor sees every family', () => {
    const guide = generateBrandGuide({ pixels, brandName: 'Rivage Sud' });

    expect(guide.markProposals).toEqual(guide.markCandidates);
  });

  it('proposes, once the model has given an order, its first four candidates from four families', () => {
    const order = ['initial-in-pixels', 'mirror', 'name-stacked', 'concentric-arcs', ...MONOGRAMS].map((family) => ({
      family,
      variant: null,
    })) as never[];

    const guide = generateBrandGuide({ pixels, brandName: 'Rivage Sud', markOrder: order });

    expect(guide.markProposals.map(({ family }) => family)).toEqual([
      'initial-in-pixels',
      'mirror',
      'name-stacked',
      'concentric-arcs',
    ]);
  });

  it('draws a different mark for every candidate', () => {
    for (const brandName of ['Rivage Sud', 'Oslo', '1924', '東京']) {
      const { markCandidates } = generateBrandGuide({ pixels, brandName });
      expect(new Set(markCandidates.map(({ svg }) => svg)).size, brandName).toBe(markCandidates.length);
    }
  });

  it('keeps the first proposal when none is chosen', () => {
    const guide = generateBrandGuide({ pixels });

    expect(guide.logo.mark).toEqual(guide.markProposals[0]);
  });

  it('keeps the proposal named by its family and variant, and offers the same proposals', () => {
    const byDefault = generateBrandGuide({ pixels });

    const guide = generateBrandGuide({
      pixels,
      keptProposals: { mark: { family: 'initial-in-pixels', variant: null } },
    });

    expect(guide.logo.mark).toEqual(byDefault.markProposals.find(({ family }) => family === 'initial-in-pixels'));
    expect(guide.logo.mark.family).toBe('initial-in-pixels');
    expect(guide.markProposals).toEqual(byDefault.markProposals);
  });

  it.each([
    ['a variant the family does not draw', { family: 'mirror', variant: 'shield' }],
    ['a family that does not exist', { family: 'sunburst', variant: null }],
  ] as const)('keeps the first proposal when asked for %s', (_, chosen) => {
    // A family that does not exist can only reach the core from outside the type checker.
    const guide = generateBrandGuide({ pixels, keptProposals: { mark: chosen as never } });

    expect(guide.logo.mark).toEqual(guide.markProposals[0]);
  });

  it('follows the order of the marks it is given, and proposes its first four', () => {
    const order = [
      { family: 'initial-in-pixels', variant: null },
      { family: 'containers', variant: 'arch' },
      { family: 'mirror', variant: null },
      { family: 'tiling', variant: null },
    ] as const;

    const guide = generateBrandGuide({ pixels, brandName: 'Rivage', markOrder: order });

    expect(identities(guide.markCandidates).slice(0, 4)).toEqual(order);
    expect(identities(guide.markProposals)).toEqual(order);
    expect(guide.logo.mark.family).toBe('initial-in-pixels');
  });

  it('sets the candidates an order leaves out after those it names, in declaration order, and passes over what no candidate is', () => {
    const order = [
      { family: 'mirror', variant: null },
      { family: 'mirror', variant: 'shield' },
      { family: 'mirror', variant: null },
    ] as const;

    const guide = generateBrandGuide({ pixels, brandName: 'Rivage Sud', markOrder: order });

    expect(guide.markCandidates.map(({ family }) => family)).toEqual([
      'mirror',
      ...FAMILIES.filter((family) => family !== 'mirror'),
    ]);
  });

  it('keeps the kept mark, and the order, when another palette is kept: it only recolours the marks', () => {
    const order = [
      { family: 'tiling', variant: null },
      { family: 'initial-in-pixels', variant: null },
      { family: 'mirror', variant: null },
      { family: 'concentric-arcs', variant: null },
    ] as const;
    const mark = { family: 'mirror', variant: null } as const;
    const first = generateBrandGuide({
      pixels,
      brandName: 'Rivage',
      markOrder: order,
      keptProposals: { palette: 0, mark },
    });

    const other = generateBrandGuide({
      pixels,
      brandName: 'Rivage',
      markOrder: order,
      keptProposals: { palette: 1, mark },
    });

    expect(identities(other.markCandidates)).toEqual(identities(first.markCandidates));
    expect(identities(other.markProposals)).toEqual(identities(first.markProposals));
    expect(other.logo.mark.family).toBe('mirror');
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
        const { palette, markCandidates } = generateBrandGuide({
          pixels: pixelsOf(colours),
          keptProposals: { palette: rank },
        });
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
    // The hatching cuts its hatches by its frame, a circle when organic and a square when geometric.
    const cutOut = (organicGeometric: number) =>
      proposalsOf('Rivage', { organicGeometric }).find(({ family }) => family === 'hatching')!.svg;
    const one = ids(cutOut(0));
    const other = ids(cutOut(1));

    expect(one.length).toBeGreaterThan(0);
    for (const id of one) expect(other).not.toContain(id);
    expect(ids(cutOut(0))).toEqual(one);
  });

  it('lights symmetric pixels for a symmetric character', () => {
    const pixelsOfMark = (brandName: string) => {
      const { svg } = proposalsOf(brandName, { classicModern: 0, structuredLoose: 0 }).find(
        ({ family }) => family === 'initial-in-pixels',
      )!;
      return [...svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/g)].map(
        ([, x, y, width]) => [Number(x), Number(y), Number(width)] as const,
      );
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
    Object.fromEntries(
      generateBrandGuide({ pixels, brandName, intent })
        .markCandidates.filter(({ family }) => (MONOGRAMS as readonly string[]).includes(family))
        .map(({ family, svg }) => [family, svg]),
    );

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

  it.each(['X', '7 !', '東京 X', '東京'])(
    'are left out for a name with fewer than two drawable characters: %s',
    (brandName) => {
      expect(monogramsOf(brandName)).toEqual({});
    },
  );

  it('change nothing with classic–modern', () => {
    expect(monogramsOf('Rivage Sud', { classicModern: 0 })).toEqual(monogramsOf('Rivage Sud', { classicModern: 1 }));
  });

  it.each(['calmEnergetic', 'organicGeometric'] as const)('follow %s', (axis) => {
    const atStart = monogramsOf('Rivage Sud', { [axis]: 0 });
    const atEnd = monogramsOf('Rivage Sud', { [axis]: 1 });

    for (const family of MONOGRAMS) expect(atEnd[family]).not.toBe(atStart[family]);
  });

  it('stay still at a loose intent, so that their strokes meet where they are drawn to', () => {
    expect(monogramsOf('Rivage Sud', { structuredLoose: 1 })).toEqual(
      monogramsOf('Rivage Sud', { structuredLoose: 0 }),
    );
  });

  /** The paths of a mark drawn in a colour, as its SVG gives them. */
  const pathsIn = (svg: string, colour: string) =>
    [...svg.matchAll(/<path [^>]*stroke="(#[0-9a-f]{6})"/g)].filter(([, used]) => used === colour).length;
  const mainOf = (brandName: string) => generateBrandGuide({ pixels, brandName }).markCandidates[0]!.mainColour;

  it.each(['Victoire', 'Club 7', 'Mariner 10', 'Minuit'])(
    'leave the interlaced initials out when the second is a narrow upright, I, 1 or 7, with little to interlace: %s',
    (brandName) => {
      expect(Object.keys(monogramsOf(brandName))).toEqual(['joined-initials', 'initial-in-hollow']);
    },
  );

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
    for (const brandName of [
      'Atelier Brume',
      'Tour Nord',
      'Disque Vif',
      'Œuvre',
      'Grand Pavois',
      'Lande Douce',
      'Blanc',
      'Duo 2',
    ]) {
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
    Object.fromEntries(
      generateBrandGuide({ pixels, brandName, intent })
        .markCandidates.filter(({ family }) => (WHOLE_NAME as readonly string[]).includes(family))
        .map((mark) => [mark.family, mark]),
    );
  const mainOf = (brandName: string) => generateBrandGuide({ pixels, brandName }).markCandidates[0]!.mainColour;
  /** The strokes of the letters a mark draws: the paths in its main colour. */
  const strokesIn = (svg: string, colour: string) =>
    [...svg.matchAll(/<path [^>]*stroke="(#[0-9a-f]{6})"/g)].filter(([, used]) => used === colour).length;

  it('are both candidates for a short name of a few words', () => {
    expect(Object.keys(marksOf('Tour Nord'))).toEqual([...WHOLE_NAME]);
  });

  it('draw every drawable character of the name, none cut or left out', () => {
    // T 2 strokes, O 1, U 1, R 2; N 1, O 1, R 2, D 1.
    for (const family of WHOLE_NAME)
      expect(strokesIn(marksOf('Tour Nord')[family]!.svg, mainOf('Tour Nord')), family).toBe(11);
  });

  it.each([
    ['Atelier Brume', ['name-stacked', 'name-in-band']],
    ['Imprimerie 1924', ['name-stacked']],
    ['Bar de la Mer', ['name-in-band']],
    ['Les Amis du Parc Jefferson', []],
  ])(
    'keep to their length limits: three words at most stacked, twelve characters at most in a band: %s',
    (brandName, families) => {
      expect(Object.keys(marksOf(brandName))).toEqual(families);
    },
  );

  it('are left out for a name with no drawable character', () => {
    expect(marksOf('東京')).toEqual({});
  });

  it.each(['東京 Bar', 'Zoë & Co', 'Bar ★'])(
    'are left out when a character of the name cannot be drawn, since the mark would be the logo with part of the name missing: %s',
    (brandName) => {
      expect(marksOf(brandName)).toEqual({});
    },
  );

  it('draw a name whose accents and ligatures the skeletons draw as plain capitals', () => {
    expect(Object.keys(marksOf('Café Œuvre'))).toEqual([...WHOLE_NAME]);
  });

  it('draw a line of one character stacked no taller than a line of two, so that it does not dwarf the other words', () => {
    // The first line, CLUB in five strokes, is drawn alike when the last is one character or two: both take the height of two.
    const firstLine = (brandName: string) =>
      marksOf(brandName)['name-stacked']!.svg.split('<path').slice(0, 6).join('<path');

    expect(firstLine('Club 7')).toBe(firstLine('Club 77'));
  });

  it('change nothing with classic–modern', () => {
    expect(marksOf('Tour Nord', { classicModern: 0 })).toEqual(marksOf('Tour Nord', { classicModern: 1 }));
  });

  it.each(['calmEnergetic', 'organicGeometric'] as const)('follow %s', (axis) => {
    for (const family of WHOLE_NAME)
      expect(marksOf('Tour Nord', { [axis]: 1 })[family]!.svg).not.toBe(
        marksOf('Tour Nord', { [axis]: 0 })[family]!.svg,
      );
  });

  it('hold the brand name, and are the logo on their own: no other family does', () => {
    const { markCandidates } = generateBrandGuide({ pixels, brandName: 'Tour Nord' });

    for (const mark of markCandidates)
      expect(mark.holdsName, mark.family).toBe((WHOLE_NAME as readonly string[]).includes(mark.family));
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
    expect(Object.keys(marksOf('Tour Nord'))).toEqual([
      'concentric-arcs',
      'blocks-of-primitives',
      'containers (shield)',
      'containers (arch)',
      'containers (circle)',
    ]);
  });

  it('are all a name with no drawable character keeps, with an empty container in place of those holding an initial', () => {
    const { markCandidates } = generateBrandGuide({ pixels, brandName: '東京' });

    expect(markCandidates.map(({ family, variant }) => (variant ? `${family} (${variant})` : family))).toEqual([
      'concentric-arcs',
      'blocks-of-primitives',
      'containers (empty)',
    ]);
  });

  it('offer fewer than four proposals when fewer families can draw the name, once the model has ranked them', () => {
    const order = [
      { family: 'containers', variant: 'empty' },
      { family: 'concentric-arcs', variant: null },
    ] as const;

    const { markProposals } = generateBrandGuide({ pixels, brandName: '東京', markOrder: order });

    expect(markProposals.map(({ family }) => family)).toEqual([
      'containers',
      'concentric-arcs',
      'blocks-of-primitives',
    ]);
  });

  it('are proposed by the families of an order read for another name, a family the name cannot draw passed over, the kept one kept in another palette (#66)', () => {
    // The order of another name's marks: a tiling and a container (arch) this name cannot draw, then the arcs.
    const order = [
      { family: 'tiling', variant: null },
      { family: 'containers', variant: 'arch' },
      { family: 'concentric-arcs', variant: null },
    ] as const;

    const { markProposals } = generateBrandGuide({ pixels, brandName: '東京', familyOrder: order });
    const kept = generateBrandGuide({
      pixels,
      brandName: '東京',
      familyOrder: order,
      keptProposals: { palette: 1, mark: { family: 'concentric-arcs', variant: null } },
    });

    expect(markProposals.map(({ family, variant }) => (variant ? `${family} (${variant})` : family))).toEqual([
      'containers (empty)',
      'concentric-arcs',
      'blocks-of-primitives',
    ]);
    expect(kept.logo.mark.family).toBe('concentric-arcs');
  });

  it('draw the same blocks for the same name, and may draw others for another letter', () => {
    const blocks = marksOf('Tour Nord')['blocks-of-primitives'];
    expect(blocks).toMatch(/^<svg /);
    expect(marksOf('Tour Nord')['blocks-of-primitives']).toBe(blocks);
    const others = ['Tour Nore', 'Tour Norf', 'Tour Norg', 'Tour Norh'].map(
      (name) => marksOf(name)['blocks-of-primitives'],
    );
    for (const other of others) expect(other).toMatch(/^<svg /);
    expect(others.some((other) => other !== blocks)).toBe(true);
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
    expect(marksOf('Tour Nord', { structuredLoose: 1 })['concentric-arcs']).not.toBe(
      marksOf('Tour Nord', { structuredLoose: 0 })['concentric-arcs'],
    );
  });
});

describe('the gestures on the letter', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  type GivenIntent = Parameters<typeof generateBrandGuide>[0]['intent'];
  const GESTURES = ['mirror', 'tiling', 'rotation', 'counter-form', 'out-of-frame', 'hatching'];
  /** The gesture candidates for a brand name, by family. */
  const marksOf = (brandName: string, intent?: GivenIntent) =>
    Object.fromEntries(
      generateBrandGuide({ pixels, brandName, intent })
        .markCandidates.filter(({ family }) => GESTURES.includes(family))
        .map(({ family, svg }) => [family, svg]),
    );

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
    const copies = (calmEnergetic: number) =>
      marksOf('Tour Nord', { calmEnergetic }).rotation!.match(/<g transform="rotate\(/g)!.length;

    expect(copies(0)).toBe(3);
    expect(copies(1)).toBe(8);
  });

  it('draw the initial whole, standing out of a smaller square frame, from (30, 30) and 56 wide, its corners rounded as the intent is organic', () => {
    const geometric = marksOf('Tour Nord', { organicGeometric: 1 })['out-of-frame']!;
    const between = marksOf('Tour Nord', { organicGeometric: 0.5 })['out-of-frame']!;

    expect(geometric).toMatch(
      /^<svg[^>]*><rect x="30" y="30" width="56" height="56" rx="0" fill="none" stroke="#[0-9a-f]{6}" stroke-width="1.6"\/>/,
    );
    // (1 − 0.5) × 14.
    expect(between).toContain('<rect x="30" y="30" width="56" height="56" rx="7" fill="none"');
    expect(geometric).not.toContain('clip-path');
  });

  it('draw the frame as a circle of radius 28 centred on (58, 58) below the middle of organic–geometric', () => {
    expect(marksOf('Tour Nord', { organicGeometric: 0.2 })['out-of-frame']).toMatch(
      /^<svg[^>]*><circle cx="58" cy="58" r="28" fill="none" stroke="#[0-9a-f]{6}" stroke-width="1.6"\/>/,
    );
  });

  it('draw the initial out of its frame with no drift, whatever structured–loose', () => {
    expect(marksOf('Tour Nord', { structuredLoose: 0 })['out-of-frame']).toBe(
      marksOf('Tour Nord', { structuredLoose: 1 })['out-of-frame'],
    );
  });

  /** How much a gesture is reduced about the centre of its square; 1 when it is drawn at its full size. */
  const reductionOf = (svg: string) =>
    Number(svg.match(/<g transform="translate\(50 50\) scale\(([\d.]+)\) translate\(-50 -50\)">/)?.[1] ?? 1);

  it('reduce the turned initial that would leave the square: the bar of a loose, round T was cut at the edge', () => {
    // Seen by the author on 2026-12-17 under the name "Turfu". Rasterised, its bar stood up to 5 units out of the square.
    const { rotation } = marksOf('Turfu', { calmEnergetic: 0.4, structuredLoose: 1, organicGeometric: 0 });

    expect(reductionOf(rotation!)).toBeLessThan(0.97);
    expect(reductionOf(rotation!)).toBeGreaterThan(0.85);
  });

  it('reduce the mirrored initial that would leave the square, as a heavy, loose D', () => {
    // Rasterised, it stood 1 unit out of the square on each side.
    const { mirror } = marksOf('Durfu', { calmEnergetic: 1, structuredLoose: 1, organicGeometric: 1 });

    expect(reductionOf(mirror!)).toBeLessThan(0.99);
    expect(reductionOf(mirror!)).toBeGreaterThan(0.9);
  });

  it('keep their full size where they hold in the square', () => {
    const { mirror, rotation } = marksOf('Iris', { calmEnergetic: 0, structuredLoose: 0 });

    expect([reductionOf(mirror!), reductionOf(rotation!)]).toEqual([1, 1]);
  });
});

describe('the shrinking scales', () => {
  const pixels = pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);
  type GivenIntent = Parameters<typeof generateBrandGuide>[0]['intent'];
  const VARIANTS = ['corner', 'clearest', 'centred', 'row'];
  /** The shrinking scales for a brand name, by variant. */
  const scalesOf = (brandName: string, intent?: GivenIntent) =>
    Object.fromEntries(
      generateBrandGuide({ pixels, brandName, intent })
        .markCandidates.filter(({ family }) => family === 'shrinking-scales')
        .map(({ variant, svg }) => [variant, svg]),
    );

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

    expect(markProposals.filter(({ family }) => family === 'shrinking-scales').map(({ variant }) => variant)).toEqual([
      'corner',
    ]);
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
