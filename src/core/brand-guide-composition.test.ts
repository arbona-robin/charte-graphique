/** The brand guide: its composition principle, and the specimen's blocks, sizes and figure. */
import { describe, expect, it } from 'vitest';
import { generateBrandGuide, TYPEFACE_SELECTION } from './brand-guide.ts';
import { ANY_IMAGE, DIFFICULT_IMAGES, EXTREME_INTENTS, ROLES, colourfulness, contrastBetween, pixelsOf, rgbOf, stack, times, type Rgb } from './brand-guide.test-helpers.ts';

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
});
