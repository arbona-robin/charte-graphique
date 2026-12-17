/**
 * The strokes of a skeleton drawn as SVG paths in any box of the square a mark is drawn in: the
 * drawing every family of marks that traces a character shares. Organic–geometric rounds the
 * corners and the ends; structured–loose leans and drifts each stroke, by an amount that grows
 * with the size of the box. Also the square cells the families that draw in cells share.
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
/** From the centre of the square a mark is drawn in to its sides. */
const HALF_SIDE = 50;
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

/** Pixels: the share of its place a pixel fills, from a calm intent to an energetic one. Working values. */
const CALM_PIXEL = 0.62;
const ENERGETIC_PIXEL = 1;
/** Pixels that fill their place overlap by this much, so that no seam shows between two of them. */
const PIXEL_OVERLAP = 0.3;
/** How far a loose intent makes a cell drift, as a share of its size or its place, and turn, in degrees. Working values. */
export const CELL_DRIFT = 0.3;
const CELL_TURN = 20;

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

/**
 * The frames some families draw in or around, in the square: a circle, and a square whose corners round off as the
 * intent turns organic. Each lacks its closing, so that a fill or a stroke can be added.
 */
export const CIRCLE_FRAME = '<circle cx="50" cy="50" r="42"';
export const squareFrame = (intent: Intent) =>
  `<rect x="8" y="8" width="84" height="84" rx="${round((1 - intent.organicGeometric) * 20)}"`;

/** The side of a pixel in a place of a given side: more of the place as the intent turns energetic, a little over it once full. */
export function pixelSide(place: number, intent: Intent): number {
  const share = between(CALM_PIXEL, ENERGETIC_PIXEL, intent.calmEnergetic);
  return place * share + (share > 0.99 ? PIXEL_OVERLAP : 0);
}

/**
 * A square cell of a given side centred on a point: its corners round off as the intent turns organic, up to a circle,
 * and, once structured–loose passes `turnsAbove`, it turns by its share of the turn.
 */
export function squareCell(
  [x, y]: Point,
  size: number,
  intent: Intent,
  colour: string,
  turn: number,
  turnsAbove: number,
): string {
  const loose = intent.structuredLoose;
  const radius = round(((1 - intent.organicGeometric) * size) / 2);
  const turned =
    loose > turnsAbove ? ` transform="rotate(${round(loose * CELL_TURN * turn)} ${round(x)} ${round(y)})"` : '';
  return `<rect x="${round(x - size / 2)}" y="${round(y - size / 2)}" width="${round(size)}" height="${round(size)}" rx="${radius}" fill="${colour}"${turned}/>`;
}

/** The box of a character of a given height, centred on a point. */
export function characterBox(centreX: number, centreY: number, height: number): Box {
  const width = height * CHARACTER_WIDTH;
  return { x: centreX - width / 2, y: centreY - height / 2, width, height };
}

/** The strokes of a skeleton as SVG paths of a given width, in a box. */
export function drawStrokes(
  skeleton: readonly Stroke[],
  box: Box,
  intent: Intent,
  colour: string,
  strokeWidth: number,
): string {
  const roundness = 1 - intent.organicGeometric;
  const ends =
    roundness > 0.5
      ? 'stroke-linecap="round" stroke-linejoin="round"'
      : `stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="${MITER_LIMIT}"`;
  const width = round(strokeWidth);
  const loose = intent.structuredLoose;
  const scale = box.height / REFERENCE_HEIGHT;

  return skeleton
    .map((stroke, rank) => {
      const points = pointsIn(box, stroke);
      const { x, y, lean, centre } = looseMove(points, rank, loose * scale, loose);
      const moved = loose > 0 ? ` transform="translate(${x} ${y}) rotate(${lean} ${centre[0]} ${centre[1]})"` : '';
      return `<path d="${pathThrough(points, roundness)}" fill="none" stroke="${colour}" stroke-width="${width}" ${ends}${moved}/>`;
    })
    .join('');
}

/**
 * The intent at the structured pole of structured–loose: what the families whose strokes must meet exactly, or stay
 * in place, draw with.
 */
export const stillIntent = (intent: Intent): Intent => ({ ...intent, structuredLoose: 0 });

/** The points of a stroke of a skeleton, in a box. */
const pointsIn = (box: Box, stroke: Stroke) =>
  stroke.map(([x, y]): Point => [box.x + (x / GRID.width) * box.width, box.y + (y / GRID.height) * box.height]);

/** How a loose intent moves a stroke, by its rank: how far it drifts, by `drift`, and leans around its middle, in degrees, by `loose`. */
function looseMove(
  points: readonly Point[],
  rank: number,
  drift: number,
  loose: number,
): { x: number; y: number; lean: number; centre: Point } {
  const [lean, driftX, driftY] = SHARES[rank % SHARES.length]!;
  const middle = (axis: 0 | 1) => round(points.reduce((sum, point) => sum + point[axis], 0) / points.length);
  return {
    x: round(drift * DRIFT * driftX),
    y: round(drift * DRIFT * driftY),
    lean: round(loose * LEAN * lean),
    centre: [middle(0), middle(1)],
  };
}

/**
 * The ink of the strokes drawStrokes draws, once leaned and drifted: each point they go through, with half the
 * width of the stroke around it, and the tip of each sharp corner, with nothing around it. What a family measures
 * a drawing by, to keep it in the square.
 */
export function inkOfStrokes(
  skeleton: readonly Stroke[],
  box: Box,
  intent: Intent,
  strokeWidth: number,
): { at: Point; around: number }[] {
  const loose = intent.structuredLoose;
  return skeleton.flatMap((stroke, rank) => {
    const points = pointsIn(box, stroke);
    const { x, y, lean, centre } = looseMove(points, rank, (loose * box.height) / REFERENCE_HEIGHT, loose);
    const [cos, sin] = [Math.cos((lean * Math.PI) / 180), Math.sin((lean * Math.PI) / 180)];
    const moved = ([px, py]: Point): Point => {
      const [dx, dy] = [px - centre[0], py - centre[1]];
      return [centre[0] + dx * cos - dy * sin + x, centre[1] + dx * sin + dy * cos + y];
    };
    const tips = intent.organicGeometric < 0.5 ? [] : sharpTips(points, strokeWidth);
    return [
      ...points.map((point) => ({ at: moved(point), around: strokeWidth / 2 })),
      ...tips.map((tip) => ({ at: moved(tip), around: 0 })),
    ];
  });
}

/** The tips of the sharp corners of a path, past its points, where two sides of its stroke meet; none where the corner is so sharp that it is cut. */
function sharpTips(points: readonly Point[], strokeWidth: number): Point[] {
  const closed = points.length > 2 && distance(points[0]!, points.at(-1)!) === 0;
  return points.flatMap((corner, place): Point[] => {
    const before = points[place - 1] ?? (closed ? points.at(-2) : undefined);
    const after = points[place + 1];
    if (!before || !after) return [];
    const [a, b] = [towards(corner, before, 1), towards(corner, after, 1)];
    // Half of what the two sides leave between them: its sine says how far the tip goes, as SVG's miter does.
    const sine = distance(a, b) / 2;
    const inwards: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const depth = distance(corner, inwards);
    // A straight passage has no tip.
    if (depth < 0.001 || 1 / sine > MITER_LIMIT) return [];
    return [towards(corner, inwards, -strokeWidth / 2 / sine)];
  });
}

/** A drawing that reaches this far from the centre of the square, reduced about it as much as it takes to hold in; untouched when it holds. */
export function heldInSquare(drawing: string, reach: number): string {
  if (reach <= HALF_SIDE) return drawing;
  // Rounded down, for the reduced drawing not to stand a hair out.
  return `<g transform="translate(50 50) scale(${Math.floor((HALF_SIDE / reach) * 1000) / 1000}) translate(-50 -50)">${drawing}</g>`;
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
    return `M${at(turns[0]!.from)}${turns
      .map(({ path }) => path)
      .join('')
      .replace(/^L[^LQ]*/, '')}Z`;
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
    for (let rank = 1; rank < stroke.length; rank++)
      nearest = Math.min(nearest, distanceToSegment(point, stroke[rank - 1]!, stroke[rank]!));
  }
  return nearest;
}

/** The distance from a point to a straight piece. */
export function distanceToSegment(point: Point, from: Point, to: Point): number {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const along = Math.max(
    0,
    Math.min(1, ((point[0] - from[0]) * dx + (point[1] - from[1]) * dy) / (dx * dx + dy * dy || 1)),
  );
  return distance(point, [from[0] + along * dx, from[1] + along * dy]);
}
