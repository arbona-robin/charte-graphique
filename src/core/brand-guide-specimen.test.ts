/** The brand guide: the specimen's image, rows and decoration. */
import { describe, expect, it } from 'vitest';
import { generateBrandGuide, TYPEFACE_SELECTION } from './brand-guide.ts';
import { ANY_IMAGE, DIFFICULT_IMAGES, EXTREME_INTENTS, ROLES, colourfulness, contrastBetween, pixelsOf, rgbOf, stack, times, type Rgb } from './brand-guide.test-helpers.ts';

describe('the specimen of a brand guide', () => {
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
