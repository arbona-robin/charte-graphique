import { between, type Intent } from './intent.ts';
import { MARK_FAMILIES, type Mark, type MarkFamily } from './marks.ts';
import type { Palette, Role } from './palette.ts';
import { round, SHARES } from './mark-strokes.ts';
import { drawMonograms, monogramInitials } from './monograms.ts';
import { drawGestures } from './gestures.ts';
import { drawNoLetter } from './no-letter.ts';
import { drawShrinkingScales } from './shrinking-scales.ts';
import { drawWholeName } from './whole-name.ts';
import { drawableCharacters, GRID, SKELETONS, type Stroke } from './skeletons.ts';

export interface Logo {
  /** The brand name, to be set in the typeface of the headings. */
  brandName: string;
  mark: Mark;
}

/** The name that stands in when no brand name is given. */
export const EXAMPLE_BRAND_NAME = 'Atelier Brume';

/** The side of the square a mark is drawn in. */
const SIDE = 100;
/** Pixels: the margin kept above and below the character, wide enough for the furthest drift, and the height left to it. */
const MARGIN = 16;
const BOX_HEIGHT = SIDE - 2 * MARGIN;

/** Pixels: the grid the character lights, one cell for each point of the skeletons' grid. */
const PIXEL_COLUMNS = GRID.width + 1;
const PIXEL_ROWS = GRID.height + 1;
/** Pixels: the share of its cell a pixel fills, from a calm intent to an energetic one, and how far a loose intent turns it. Working values. */
const CALM_PIXEL = 0.62;
const ENERGETIC_PIXEL = 1;
const PIXEL_TURN = 20;
/** Pixels: how far a loose intent makes a pixel drift, as a share of its cell. A working value. */
const PIXEL_DRIFT = 0.3;
/** Pixels: how many points of each segment of a skeleton are looked at to find the cells it passes through. */
const PIXEL_SAMPLES = 4 * Math.max(GRID.width, GRID.height);
/** Pixels that fill their cells overlap by this much, so that no seam shows between two of them. */
const PIXEL_OVERLAP = 0.3;

/** The roles a mark may take its colour from, in order of preference; text is legible on every background. */
const MARK_ROLES: readonly Role[] = ['primary', 'secondary', 'accent'];
/** The contrast a graphic needs against its background to be told from it, as WCAG 2 defines it. */
export const GRAPHIC_CONTRAST = 3;

/** The brand name as given, or the example name when it is missing or blank. */
export function nameOrExample(givenName: string | undefined): string {
  return givenName?.trim() || EXAMPLE_BRAND_NAME;
}

/**
 * Derivation rule of the mark: every candidate the families of marks draw for a brand name, an
 * intent and a palette, in the order the families are declared (ADR 0009). A family that cannot
 * draw the name is left out. Calm–energetic makes the marks heavier and gives them more elements,
 * organic–geometric rounds them, structured–loose moves or arranges them; classic–modern changes
 * nothing in a mark, and governs the typography alone.
 */
export function drawMarkCandidates(brandName: string, intent: Intent, palette: Palette): Mark[] {
  const character = drawnCharacter(brandName);

  const role = markRole(palette);
  const colours: MarkColours = {
    main: palette[role].colour,
    background: palette.background.colour,
    // The colour of a detail inside the main one: the accent, or the secondary when the accent is the main colour.
    detail: palette[role === 'accent' ? 'secondary' : 'accent'].colour,
  };

  // A family that cannot draw the brand name is left out of the candidates.
  type Drawn = { family: MarkFamily; variant: string | null; drawing: string; character: string | null; holdsName: boolean };
  const drawn: Drawn[] = [];
  const initials = monogramInitials(brandName);
  if (initials) {
    for (const [family, drawing] of Object.entries(drawMonograms(initials, intent, colours))) {
      drawn.push({ family: family as MarkFamily, variant: null, drawing, character: initials[0], holdsName: false });
    }
  }
  for (const [family, drawing] of Object.entries(drawWholeName(brandName, intent, colours))) {
    drawn.push({ family: family as MarkFamily, variant: null, drawing, character, holdsName: true });
  }
  for (const { family, variant, drawing } of drawNoLetter(brandName, character, intent, colours)) {
    drawn.push({ family, variant, drawing, character: variant === null || variant === 'empty' ? null : character, holdsName: false });
  }
  // The gestures, the shrinking scales and the pixels draw a character: a name with none keeps only the families that need no letter.
  if (character) {
    for (const [family, drawing] of Object.entries(drawGestures(character, intent, colours))) {
      drawn.push({ family: family as MarkFamily, variant: null, drawing, character, holdsName: false });
    }
    for (const [variant, drawing] of Object.entries(drawShrinkingScales(character, intent, colours))) {
      drawn.push({ family: 'shrinking-scales', variant, drawing, character, holdsName: false });
    }
    drawn.push({ family: 'initial-in-pixels', variant: null, drawing: drawPixels(SKELETONS[character]!, intent, colours.main), character, holdsName: false });
  }

  // In declaration order of the families, each family's variants in the order it draws them.
  return MARK_FAMILIES.flatMap((family) =>
    drawn
      .filter((mark) => mark.family === family)
      .map((mark) => ({
        family,
        variant: mark.variant,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIDE} ${SIDE}">${mark.drawing}</svg>`,
        mainColour: colours.main,
        character: mark.character,
        holdsName: mark.holdsName,
      })),
  );
}

/** The role a mark takes the colour it is read by from: the first that can be told from the background, the text colour when none can. */
function markRole(palette: Palette): Role {
  return MARK_ROLES.find((candidate) => palette[candidate].pairedWith === 'background' && palette[candidate].contrast >= GRAPHIC_CONTRAST) ?? 'text';
}

/** The colours a mark is drawn in: the one it is read by, legible on the background; the background; and one for a detail. */
interface MarkColours {
  main: string;
  background: string;
  detail: string;
}

/** The first character of the name that can be drawn, as the capital or digit it is drawn as: a letter loses its accent, a digit its width or style. Null when there is none. */
function drawnCharacter(brandName: string): string | null {
  return drawableCharacters(brandName)[0] ?? null;
}

/**
 * Pixels: the cells of a grid that the skeleton passes through, each a square that fills more
 * of its cell as the intent turns energetic, rounds off as it turns organic, and turns and
 * drifts as it turns loose.
 */
function drawPixels(skeleton: readonly Stroke[], intent: Intent, colour: string): string {
  const lit = new Set<string>();
  for (const stroke of skeleton) {
    for (let rank = 1; rank < stroke.length; rank++) {
      const [from, to] = [stroke[rank - 1]!, stroke[rank]!];
      for (let sample = 0; sample <= PIXEL_SAMPLES; sample++) {
        const column = nearestCell(between(from[0], to[0], sample / PIXEL_SAMPLES), GRID.width / 2);
        const row = nearestCell(between(from[1], to[1], sample / PIXEL_SAMPLES), GRID.height / 2);
        lit.add(`${column},${row}`);
      }
    }
  }

  const cell = BOX_HEIGHT / PIXEL_ROWS;
  const left = (SIDE - cell * PIXEL_COLUMNS) / 2;
  const share = between(CALM_PIXEL, ENERGETIC_PIXEL, intent.calmEnergetic);
  const size = cell * share + (share > 0.99 ? PIXEL_OVERLAP : 0);
  const radius = cornerRadius(intent, size);
  const loose = intent.structuredLoose;

  let pixels = '';
  for (let row = 0; row < PIXEL_ROWS; row++) {
    for (let column = 0; column < PIXEL_COLUMNS; column++) {
      if (!lit.has(`${column},${row}`)) continue;
      const [turn, driftX, driftY] = SHARES[(column + 2 * row) % SHARES.length]!;
      const x = left + cell * (column + 0.5) + loose * cell * PIXEL_DRIFT * driftX;
      const y = MARGIN + cell * (row + 0.5) + loose * cell * PIXEL_DRIFT * driftY;
      const turned = loose > 0 ? ` transform="rotate(${round(loose * PIXEL_TURN * turn)} ${round(x)} ${round(y)})"` : '';
      pixels += `<rect x="${round(x - size / 2)}" y="${round(y - size / 2)}" width="${round(size)}" height="${round(size)}" rx="${radius}" fill="${colour}"${turned}/>`;
    }
  }
  return pixels;
}

/** The cell a point of a skeleton falls in. A point halfway between two cells goes to the one nearer the middle of the grid, so that a symmetric character lights symmetric cells. */
function nearestCell(position: number, middle: number): number {
  const below = Math.floor(position);
  if (Math.abs(position - below - 0.5) > 1e-6) return Math.round(position);
  return below + 0.5 < middle ? below + 1 : below;
}

/** The radius of the corners of a square of a given size: none for a geometric intent, up to a circle for an organic one. */
function cornerRadius(intent: Intent, size: number): number {
  return round(((1 - intent.organicGeometric) * size) / 2);
}
