import { between, type Intent } from './intent.ts';
import type { Palette, Role } from './palette.ts';
import { DRAWN_AS, GRID, NO_CHARACTER, SKELETONS, type Point, type Stroke } from './skeletons.ts';

/** How many copies of its character a mark holds: one is a monogram; three or four, turned around a centre, a shape with no letter. */
export type Repetition = 1 | 3 | 4;

/** The ways the drawn character of a mark is rendered, in the order they are proposed. */
export const TREATMENTS = ['strokes', 'inline', 'cut-out', 'pixels'] as const;

/**
 * How the drawn character of a mark is rendered: as plain strokes; as strokes with a line
 * inside them; cut out of a filled container; or as the cells of a grid it passes through.
 */
export type Treatment = (typeof TREATMENTS)[number];

export interface Mark {
  treatment: Treatment;
  /**
   * The mark as a standalone SVG document, square. It is drawn to sit on the background of the
   * palette: nothing is painted behind it, but the inline and cut-out treatments paint lines of
   * that background colour inside their shapes.
   */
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

/** Stroke width of plain strokes, from a calm intent to an energetic one. Working values. */
const CALM_WIDTH = 3.5;
const ENERGETIC_WIDTH = 13;

/** Inline: the width of the outer line, then what the line of background inside it and the line inside that one take of it. Working values. */
const CALM_INLINE_WIDTH = 10;
// No wider: the margin around the character has to hold half of it, and the drift of a loose stroke.
const ENERGETIC_INLINE_WIDTH = 15;
const INLINE_GAP = 0.6;
const INLINE_CORE = 0.22;

/** Cut-out: the margin around the container, and the width of the strokes that cut it. Working values. */
const CONTAINER_MARGIN = 6;
const CALM_CUT_WIDTH = 4;
const ENERGETIC_CUT_WIDTH = 12;
/**
 * Cut-out: a single character is drawn larger than the container and off its centre, so that it cuts
 * it into pieces while it can still be read; a repeated one is drawn smaller, to stay whole inside it.
 */
const CUT_MONOGRAM = { scale: 1.4, shiftX: -8, shiftY: 8 };
const CUT_REPEATED_SCALE = 0.8;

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

/** How far a loose intent makes a stroke lean, in degrees, and drift, in units of the square. Working values. */
const LEAN = 9;
const DRIFT = 5;
/** What each stroke, or each pixel, takes of that lean and drift, by its rank, so that no two neighbours move alike. */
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

/** The brand name as given, or the example name when it is missing or blank. */
export function nameOrExample(givenName: string | undefined): string {
  return givenName?.trim() || EXAMPLE_BRAND_NAME;
}

/**
 * Derivation rule of the mark: the proposals for a brand name, an intent and a palette, one
 * for each treatment. All draw the same character of the brand name from its skeleton, the
 * same number of times: classic–modern sets the repetition, from a monogram to four copies
 * turned around a centre. In every treatment organic–geometric rounds the shapes,
 * structured–loose moves them out of place, and calm–energetic makes them heavier.
 */
export function proposeMarks(brandName: string, intent: Intent, palette: Palette): Mark[] {
  const character = drawnCharacter(brandName);
  const skeleton = character ? SKELETONS[character]! : NO_CHARACTER;
  const repetition: Repetition = intent.classicModern < THREE_COPIES_FROM ? 1 : intent.classicModern < FOUR_COPIES_FROM ? 3 : 4;

  const role = markRole(palette);
  const colours: MarkColours = {
    main: palette[role].colour,
    background: palette.background.colour,
    // The colour of a detail inside the main one: the accent, or the secondary when the accent is the main colour.
    detail: palette[role === 'accent' ? 'secondary' : 'accent'].colour,
  };

  const drawn: Record<Treatment, string> = {
    strokes: repeated(drawStrokes(skeleton, intent, colours.main, between(CALM_WIDTH, ENERGETIC_WIDTH, intent.calmEnergetic)), repetition),
    inline: repeated(drawInline(skeleton, intent, colours), repetition),
    'cut-out': drawCutOut(skeleton, intent, colours, repetition),
    pixels: repeated(drawPixels(skeleton, intent, colours.main), repetition),
  };
  return TREATMENTS.map((treatment) => ({
    treatment,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIDE} ${SIDE}">${drawn[treatment]}</svg>`,
    character,
    repetition,
  }));
}

/** The role a mark takes the colour it is read by from: the first that can be told from the background, the text colour when none can. */
export function markRole(palette: Palette): Role {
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
  for (const written of brandName.normalize('NFKD').toUpperCase()) {
    const character = DRAWN_AS[written] ?? written;
    if (Object.hasOwn(SKELETONS, character)) return character;
  }
  return null;
}

/** Inline: the strokes drawn three times, one line inside the other: the main colour, the background, then the detail. */
function drawInline(skeleton: readonly Stroke[], intent: Intent, colours: MarkColours): string {
  const width = between(CALM_INLINE_WIDTH, ENERGETIC_INLINE_WIDTH, intent.calmEnergetic);
  return (
    drawStrokes(skeleton, intent, colours.main, width) +
    drawStrokes(skeleton, intent, colours.background, width * INLINE_GAP) +
    drawStrokes(skeleton, intent, colours.detail, width * INLINE_CORE)
  );
}

/**
 * Cut-out: a filled container, a square whose corners round off as the intent turns organic,
 * and the character cut out of it in the colour of the background. What reaches past the
 * container is clipped; the clip is named after what the mark holds, so that two marks on one
 * page never take each other's.
 */
function drawCutOut(skeleton: readonly Stroke[], intent: Intent, colours: MarkColours, repetition: Repetition): string {
  const size = SIDE - 2 * CONTAINER_MARGIN;
  const radius = cornerRadius(intent, size);
  const container = `<rect x="${CONTAINER_MARGIN}" y="${CONTAINER_MARGIN}" width="${size}" height="${size}" rx="${radius}"`;

  const strokes = drawStrokes(skeleton, intent, colours.background, between(CALM_CUT_WIDTH, ENERGETIC_CUT_WIDTH, intent.calmEnergetic));
  const centre = SIDE / 2;
  const { scale, shiftX, shiftY } = repetition === 1 ? CUT_MONOGRAM : { scale: CUT_REPEATED_SCALE, shiftX: 0, shiftY: 0 };
  const cut = `<g transform="translate(${centre + shiftX} ${centre + shiftY}) scale(${scale}) translate(${-centre} ${-centre})">${repeated(strokes, repetition)}</g>`;

  const id = `cut-${fingerprint(container + cut)}`;
  return `<clipPath id="${id}">${container}/></clipPath>${container} fill="${colours.main}"/><g clip-path="url(#${id})">${cut}</g>`;
}

/** A short name for a piece of drawing, the same for the same drawing and, in practice, for no other. */
function fingerprint(drawing: string): string {
  let sum = 5381;
  for (let at = 0; at < drawing.length; at++) sum = (sum * 33 + drawing.charCodeAt(at)) >>> 0;
  return sum.toString(36);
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

/** The strokes of a skeleton as SVG paths of a given width, in the box of the character. */
function drawStrokes(skeleton: readonly Stroke[], intent: Intent, colour: string, strokeWidth: number): string {
  const roundness = 1 - intent.organicGeometric;
  const ends = roundness > 0.5 ? 'stroke-linecap="round" stroke-linejoin="round"' : `stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="${MITER_LIMIT}"`;
  const width = round(strokeWidth);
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
