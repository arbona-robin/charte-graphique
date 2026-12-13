/**
 * The strokes of a skeleton drawn as SVG paths in any box of the square a mark is drawn in: the
 * drawing every family of marks that traces a character shares. Organic–geometric rounds the
 * corners and the ends; structured–loose leans and drifts each stroke, by an amount that grows
 * with the size of the box.
 */
import { between, type Intent } from './intent.ts';
import { GRID, type Point, type Stroke } from './skeletons.ts';

/** Where a character is drawn in the square of a mark, in its units. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The height of character the weights, the lean and the drift below are set for: 68 units, as high as a square with margins of 16 allows. */
const REFERENCE_HEIGHT = 68;
/** The weight of a character's strokes at that height, from a calm intent to an energetic one. Working values. */
const CALM_WEIGHT = 3.5;
const ENERGETIC_WEIGHT = 13;
/** The width of a character, as a share of its height: a little wider than the grid of the skeletons, 4 by 6. */
export const CHARACTER_WIDTH = 0.72;
/** How far a sharp corner may reach past its strokes, as a share of their width: beyond it the corner is cut, so that none leaves the square. */
const MITER_LIMIT = 2;
/** How far a loose intent makes a stroke lean, in degrees, and drift, in units of the square. Working values. */
const LEAN = 9;
const DRIFT = 5;
/** What each stroke takes of that lean and drift, by its rank, so that no two neighbours move alike. */
export const SHARES: readonly (readonly [lean: number, driftX: number, driftY: number])[] = [
  [1, -0.4, 0.6],
  [-0.7, 0.9, -0.5],
  [0.5, -0.8, -0.9],
  [-1, 0.5, 0.7],
];

/** The colours a mark is drawn in: the one it is read by, legible on the background; a detail, ornament only; and the background. */
export interface MarkColours {
  main: string;
  detail: string;
  background: string;
}

/** The weight of the strokes of a character of a given height: heavier as the intent is energetic, in proportion to the height. */
export function strokeWeight(intent: Intent, height: number): number {
  return (between(CALM_WEIGHT, ENERGETIC_WEIGHT, intent.calmEnergetic) * height) / REFERENCE_HEIGHT;
}

/** The frames some families draw in or around, in the square: a circle, and a square whose corners round off as the intent turns organic. Each lacks its closing, so that a fill or a stroke can be added. */
export const CIRCLE_FRAME = '<circle cx="50" cy="50" r="42"';
export const squareFrame = (intent: Intent) => `<rect x="8" y="8" width="84" height="84" rx="${round((1 - intent.organicGeometric) * 20)}"`;

/** The box of a character of a given height, centred on a point. */
export function characterBox(centreX: number, centreY: number, height: number): Box {
  const width = height * CHARACTER_WIDTH;
  return { x: centreX - width / 2, y: centreY - height / 2, width, height };
}

/**
 * The strokes of a skeleton as SVG paths of a given width, in a box. A still drawing ignores
 * structured–loose: the families whose strokes must meet exactly stay in place.
 */
export function drawStrokes(skeleton: readonly Stroke[], box: Box, intent: Intent, colour: string, strokeWidth: number, still = false): string {
  const roundness = 1 - intent.organicGeometric;
  const ends = roundness > 0.5 ? 'stroke-linecap="round" stroke-linejoin="round"' : `stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="${MITER_LIMIT}"`;
  const width = round(strokeWidth);
  const loose = still ? 0 : intent.structuredLoose;
  const scale = box.height / REFERENCE_HEIGHT;

  return skeleton
    .map((stroke, rank) => {
      const points = stroke.map(([x, y]): Point => [box.x + (x / GRID.width) * box.width, box.y + (y / GRID.height) * box.height]);
      const [lean, driftX, driftY] = SHARES[rank % SHARES.length]!;
      const centre = [0, 1].map((axis) => round(points.reduce((sum, point) => sum + point[axis]!, 0) / points.length));
      const moved =
        loose > 0
          ? ` transform="translate(${round(loose * DRIFT * scale * driftX)} ${round(loose * DRIFT * scale * driftY)}) rotate(${round(loose * LEAN * lean)} ${centre[0]} ${centre[1]})"`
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

export const distance = (p: Point, q: Point) => Math.hypot(q[0] - p[0], q[1] - p[1]);

/** The point at `length` from one point on the way to another. */
function towards(from: Point, to: Point, length: number): Point {
  const share = length / distance(from, to);
  return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
}

/** A length to the hundredth of a unit, which is finer than a mark is ever drawn. */
export const round = (length: number) => Math.round(length * 100) / 100;

/** A whole number from a text, the same for the same text and, in practice, for no other: what a family chooses by, without chance. */
export function numberFrom(text: string): number {
  let sum = 5381;
  for (let at = 0; at < text.length; at++) sum = (sum * 33 + text.charCodeAt(at)) >>> 0;
  return sum;
}

/** A short name for a piece of drawing: what a mark names what it refers to inside itself by. */
export function fingerprint(drawing: string): string {
  return numberFrom(drawing).toString(36);
}

/** The distance from a point to the nearest stroke of a skeleton, in units of its grid. */
export function distanceToSkeleton(skeleton: readonly Stroke[], point: Point): number {
  let nearest = Infinity;
  for (const stroke of skeleton) {
    for (let rank = 1; rank < stroke.length; rank++) nearest = Math.min(nearest, distanceToSegment(point, stroke[rank - 1]!, stroke[rank]!));
  }
  return nearest;
}

/** The distance from a point to a straight piece. */
export function distanceToSegment(point: Point, from: Point, to: Point): number {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const along = Math.max(0, Math.min(1, ((point[0] - from[0]) * dx + (point[1] - from[1]) * dy) / (dx * dx + dy * dy || 1)));
  return distance(point, [from[0] + along * dx, from[1] + along * dy]);
}
