import { between, type Intent } from './intent.ts';
import type { Palette, Role } from './palette.ts';
import { DRAWN_AS, GRID, NO_CHARACTER, SKELETONS, type Point, type Stroke } from './skeletons.ts';

/** How many copies of its character a mark holds: one is a monogram; three or four, turned around a centre, a shape with no letter. */
export type Repetition = 1 | 3 | 4;

export interface Mark {
  /** The mark as a standalone SVG document, square, with no background of its own. */
  svg: string;
  /** The character of the brand name the mark draws, or null when the name holds none it can draw. */
  character: string | null;
  repetition: Repetition;
}

export interface Logo {
  /** The brand name, to be set in the typeface of the headings. */
  brandName: string;
  mark: Mark;
}

/** The name that stands in when no brand name is given. */
export const EXAMPLE_BRAND_NAME = 'Atelier Brume';

/** The side of the square a mark is drawn in. */
const SIDE = 100;
/** The margin kept above and below the character, wide enough for the heaviest stroke and the furthest drift. */
const MARGIN = 16;
/** The box of the character, centred in the square: as high as the margins allow, and a little wider than the grid of the skeletons. */
const BOX_HEIGHT = SIDE - 2 * MARGIN;
const BOX_WIDTH = BOX_HEIGHT * 0.72;
const BOX = { x: (SIDE - BOX_WIDTH) / 2, y: MARGIN, width: BOX_WIDTH, height: BOX_HEIGHT };
/** How far a sharp corner may reach past its strokes, as a share of their width: beyond it the corner is cut, so that none leaves the square. */
const MITER_LIMIT = 2;

/** Stroke width, from a calm intent to an energetic one. Working values. */
const CALM_WIDTH = 3.5;
const ENERGETIC_WIDTH = 13;

/** How far a loose intent makes a stroke lean, in degrees, and drift, in units of the square. Working values. */
const LEAN = 9;
const DRIFT = 5;
/** What each stroke takes of that lean and drift, by its rank in the skeleton, so that no two neighbours move alike. */
const SHARES: readonly (readonly [lean: number, driftX: number, driftY: number])[] = [
  [1, -0.4, 0.6],
  [-0.7, 0.9, -0.5],
  [0.5, -0.8, -0.9],
  [-1, 0.5, 0.7],
];

/** From where on classic–modern a mark holds three copies of its character, then four. Working values. */
const THREE_COPIES_FROM = 0.5;
const FOUR_COPIES_FROM = 0.75;

/** The roles a mark may take its colour from, in order of preference; text is legible on every background. */
const MARK_ROLES: readonly Role[] = ['primary', 'secondary', 'accent'];
/** The contrast a graphic needs against its background to be told from it, as WCAG 2 defines it. */
const GRAPHIC_CONTRAST = 3;

/**
 * Derivation rule of the logo. The mark is a character of the brand name, drawn stroke by
 * stroke from its skeleton: organic–geometric rounds the corners and the ends of the strokes,
 * structured–loose makes each stroke lean and drift, calm–energetic sets their width, and
 * classic–modern sets the repetition, from a monogram to four copies turned around a centre.
 */
export function deriveLogo(givenName: string | undefined, intent: Intent, palette: Palette): Logo {
  const brandName = givenName?.trim() || EXAMPLE_BRAND_NAME;
  const character = drawnCharacter(brandName);
  const repetition: Repetition = intent.classicModern < THREE_COPIES_FROM ? 1 : intent.classicModern < FOUR_COPIES_FROM ? 3 : 4;

  const role = MARK_ROLES.find((candidate) => palette[candidate].pairedWith === 'background' && palette[candidate].contrast >= GRAPHIC_CONTRAST) ?? 'text';
  const strokes = drawStrokes(character ? SKELETONS[character]! : NO_CHARACTER, intent, palette[role].colour);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIDE} ${SIDE}">${repeated(strokes, repetition)}</svg>`;
  return { brandName, mark: { svg, character, repetition } };
}

/** The first character of the name that can be drawn, as the capital or digit it is drawn as: a letter loses its accent, a digit its width or style. Null when there is none. */
function drawnCharacter(brandName: string): string | null {
  for (const written of brandName.normalize('NFKD').toUpperCase()) {
    const character = DRAWN_AS[written] ?? written;
    if (Object.hasOwn(SKELETONS, character)) return character;
  }
  return null;
}

/** The strokes of a skeleton as SVG paths, in the box of the character. */
function drawStrokes(skeleton: readonly Stroke[], intent: Intent, colour: string): string {
  const roundness = 1 - intent.organicGeometric;
  const ends = roundness > 0.5 ? 'stroke-linecap="round" stroke-linejoin="round"' : `stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="${MITER_LIMIT}"`;
  const width = round(between(CALM_WIDTH, ENERGETIC_WIDTH, intent.calmEnergetic));
  const loose = intent.structuredLoose;

  return skeleton
    .map((stroke, rank) => {
      const points = stroke.map(([x, y]): Point => [BOX.x + (x / GRID.width) * BOX.width, BOX.y + (y / GRID.height) * BOX.height]);
      const [lean, driftX, driftY] = SHARES[rank % SHARES.length]!;
      const centre = [0, 1].map((axis) => round(points.reduce((sum, point) => sum + point[axis]!, 0) / points.length));
      const moved =
        loose > 0
          ? ` transform="translate(${round(loose * DRIFT * driftX)} ${round(loose * DRIFT * driftY)}) rotate(${round(loose * LEAN * lean)} ${centre[0]} ${centre[1]})"`
          : '';
      return `<path d="${pathThrough(points, roundness)}" fill="none" stroke="${colour}" stroke-width="${width}" ${ends}${moved}/>`;
    })
    .join('');
}

/**
 * A path through points, each corner cut round by `roundness`: 0 keeps it sharp, 1 rounds it as
 * far as its sides allow. A path that ends where it starts is closed, and that corner is one like the others.
 */
function pathThrough(points: readonly Point[], roundness: number): string {
  const at = ([x, y]: Point) => `${round(x)} ${round(y)}`;
  const closed = points.length > 2 && distance(points[0]!, points.at(-1)!) === 0;
  const corners = closed ? points.slice(0, -1) : points;
  const neighbour = (rank: number) => corners[(rank + corners.length) % corners.length]!;

  /** The way round one corner: a line to where the curve starts, then the curve; a line to the corner itself when it stays sharp. */
  const turn = (rank: number): { from: Point; path: string } => {
    const [before, corner, after] = [neighbour(rank - 1), neighbour(rank), neighbour(rank + 1)];
    const radius = (roundness * Math.min(distance(corner, before), distance(corner, after))) / 2;
    if (radius < 0.01) return { from: corner, path: `L${at(corner)}` };
    const from = towards(corner, before, radius);
    return { from, path: `L${at(from)}Q${at(corner)} ${at(towards(corner, after, radius))}` };
  };

  if (closed) {
    const turns = corners.map((_, rank) => turn(rank));
    return `M${at(turns[0]!.from)}${turns.map(({ path }) => path).join('').replace(/^L[^LQ]*/, '')}Z`;
  }
  const inner = corners.slice(1, -1).map((_, rank) => turn(rank + 1).path);
  return `M${at(corners[0]!)}${inner.join('')}L${at(corners.at(-1)!)}`;
}

const distance = (p: Point, q: Point) => Math.hypot(q[0] - p[0], q[1] - p[1]);

/** The point at `length` from one point on the way to another. */
function towards(from: Point, to: Point, length: number): Point {
  const share = length / distance(from, to);
  return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
}

/** The share of its size each copy of a repeated character is drawn at, and how far its head stays from the edge of the square. */
const COPY_SCALE = 0.5;
const COPY_MARGIN = 2;

/** The drawing of a character once, or several copies of it, smaller, turned around the centre of the square with their feet towards it. */
function repeated(drawing: string, repetition: Repetition): string {
  if (repetition === 1) return drawing;
  const placed = `translate(${round((SIDE * (1 - COPY_SCALE)) / 2)} ${COPY_MARGIN}) scale(${COPY_SCALE})`;
  return Array.from(
    { length: repetition },
    (_, copy) => `<g transform="rotate(${round((360 / repetition) * copy)} ${SIDE / 2} ${SIDE / 2}) ${placed}">${drawing}</g>`,
  ).join('');
}

/** A length to the hundredth of a unit, which is finer than a mark is ever drawn. */
const round = (length: number) => Math.round(length * 100) / 100;
