/**
 * The gestures on the letter (#37), as the author kept them in the prototype of #34: the
 * brand name's first drawable character, as one gesture or another.
 * - Mirror: the initial and its reflection, touching on the axis.
 * - Tiling: the initial in pixels, two by two (calm) or three by three (energetic), each tile a
 *   quarter turn on from the one before.
 * - Rotation: the initial turned around the centre, its foot towards it, from three to eight times.
 * - Counter-form: a field of dots (organic) or squares (geometric), the initial read in its gaps.
 * - Cropping: the initial much enlarged, cut by a circle or a square, centred where it has most ink.
 * - Hatching: a container filled with hatches, level when structured and oblique when loose,
 *   closer as the intent is energetic, the initial whole over them.
 * A name with no drawable character has none of them.
 *
 * Calm–energetic sets the weight and the number of elements (tiles, copies, hatches);
 * organic–geometric the rounding, dots against squares, circle against square; structured–loose
 * the drift and the hatches' slant; classic–modern changes nothing.
 */
import { between, type Intent } from './intent.ts';
import { characterBox, distance, drawStrokes, fingerprint, round, SHARES, type Box } from './mark-strokes.ts';
import { GRID, SKELETONS, type Point, type Stroke } from './skeletons.ts';

export const GESTURE_FAMILIES = ['mirror', 'tiling', 'rotation', 'counter-form', 'cropping', 'hatching'] as const;

export type GestureFamily = (typeof GESTURE_FAMILIES)[number];

/** The colours a gesture is drawn in: the one it is read by, a detail, and the background. */
export interface GestureColours {
  main: string;
  detail: string;
  background: string;
}

/** The weight of a character's strokes, from a calm intent to an energetic one, for a character 68 units high. */
const CALM_WEIGHT = 3.5;
const ENERGETIC_WEIGHT = 13;
/** Frames, in the square: a circle, and a square whose corners round off as the intent turns organic. */
const CIRCLE = '<circle cx="50" cy="50" r="42"';
const square = (intent: Intent) => `<rect x="8" y="8" width="84" height="84" rx="${round((1 - intent.organicGeometric) * 20)}"`;
/** How far a loose intent makes a pixel or a dot drift, as a share of its size, and turn, in degrees. */
const CELL_DRIFT = 0.3;
const CELL_TURN = 20;

const weightAt = (intent: Intent, height: number) => (between(CALM_WEIGHT, ENERGETIC_WEIGHT, intent.calmEnergetic) * height) / 68;

/** The six gestures of an initial, each the inside of a square SVG 100 units wide. */
export function drawGestures(initial: string, intent: Intent, colours: GestureColours): Record<GestureFamily, string> {
  const skeleton = SKELETONS[initial]!;
  return {
    mirror: mirror(skeleton, intent, colours),
    tiling: tiling(skeleton, intent, colours),
    rotation: rotation(skeleton, intent, colours),
    'counter-form': counterForm(skeleton, intent, colours),
    cropping: cropping(skeleton, intent, colours),
    hatching: hatching(skeleton, intent, colours),
  };
}

/** Mirror: the initial left of the axis, and its reflection right of it. */
function mirror(skeleton: readonly Stroke[], intent: Intent, { main }: GestureColours): string {
  const height = 60;
  const width = height * 0.72;
  const weight = weightAt(intent, height);
  const half = drawStrokes(skeleton, { x: 50 - width + weight / 2, y: 50 - height / 2, width, height }, intent, main, weight);
  return half + `<g transform="translate(100 0) scale(-1 1)">${half}</g>`;
}

/** Tiling: the initial in pixels in each tile, each turned a quarter on, the tiles in turn the main colour and the detail. */
function tiling(skeleton: readonly Stroke[], intent: Intent, { main, detail }: GestureColours): string {
  const count = intent.calmEnergetic < 0.5 ? 2 : 3;
  const side = 88 / count;
  let drawn = '';
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      const [x, y] = [6 + side * (column + 0.5), 6 + side * (row + 0.5)];
      const colour = (row + column) % 2 ? detail : main;
      drawn += `<g transform="rotate(${90 * ((row * count + column) % 4)} ${round(x)} ${round(y)})">${pixelLetter(skeleton, characterBox(x, y, side * 0.9), intent, colour)}</g>`;
    }
  }
  return drawn;
}

/** Rotation: the initial above the centre, its foot towards it, turned around it from three to eight times. */
function rotation(skeleton: readonly Stroke[], intent: Intent, { main }: GestureColours): string {
  const copies = Math.round(between(3, 8, intent.calmEnergetic));
  const height = 42;
  const arm = drawStrokes(skeleton, characterBox(50, 50 - 5 - height / 2, height), intent, main, weightAt(intent, height));
  return Array.from({ length: copies }, (_, copy) => `<g transform="rotate(${round((360 / copies) * copy)} 50 50)">${arm}</g>`).join('');
}

/** Counter-form: a field of cells around the initial, left empty where the initial passes. */
function counterForm(skeleton: readonly Stroke[], intent: Intent, { main }: GestureColours): string {
  const { columns, rows, lit } = litCells(skeleton, 0.5, 0.5, [-2, -1], [GRID.width + 2, GRID.height + 1]);
  const step = 84 / Math.max(columns, rows);
  const size = step * between(0.55, 0.9, intent.calmEnergetic);
  // The field drifts less than a letter would: it has to keep the initial readable in its gaps.
  const settled = { ...intent, structuredLoose: intent.structuredLoose * 0.3 };
  let drawn = '';
  lit.forEach((row, r) =>
    row.forEach((on, c) => {
      if (!on) drawn += cell(50 + step * (c - (columns - 1) / 2), 50 + step * (r - (rows - 1) / 2), size, settled, main, c + 2 * r);
    }),
  );
  return drawn;
}

/** Cropping: the initial at a large size, centred on its point with most ink around it, cut by its frame, with the frame's outline. */
function cropping(skeleton: readonly Stroke[], intent: Intent, { main }: GestureColours): string {
  let best = { at: [GRID.width / 2, GRID.height / 2] as Point, ink: -1 };
  for (const stroke of skeleton) {
    for (const point of stroke) {
      let ink = 0;
      for (let y = -1.6; y <= 1.6; y += 0.2) for (let x = -1.6; x <= 1.6; x += 0.2) if (distanceToSkeleton(skeleton, [point[0] + x, point[1] + y]) < 0.25) ink++;
      if (ink > best.ink) best = { at: point, ink };
    }
  }
  const height = 160;
  const box: Box = { x: 50 - (best.at[0] / GRID.width) * height * 0.72, y: 50 - (best.at[1] / GRID.height) * height, width: height * 0.72, height };
  const frame = intent.organicGeometric < 0.5 ? CIRCLE : square(intent);
  const letter = drawStrokes(skeleton, box, intent, main, weightAt(intent, height) * 0.8);
  return clipped(frame, letter, 'cropping') + `${frame} fill="none" stroke="${main}" stroke-width="1.2"/>`;
}

/** Hatching: the frame filled with hatches and outlined, the initial whole over them on a line of the background. */
function hatching(skeleton: readonly Stroke[], intent: Intent, { main, background }: GestureColours): string {
  const frame = intent.organicGeometric < 0.5 ? CIRCLE : square(intent);
  const gap = between(5, 3, intent.calmEnergetic);
  const angle = intent.structuredLoose < 0.5 ? 0 : -45;
  let lines = '';
  for (let y = -50; y <= 150; y += gap) lines += `<line x1="-50" y1="${round(y)}" x2="150" y2="${round(y)}" stroke="${main}" stroke-width="${round(gap * 0.35)}"/>`;
  const height = 56;
  const weight = weightAt(intent, height) + 2;
  const box = characterBox(50, 50, height);
  const still = { ...intent, structuredLoose: 0 };
  return (
    clipped(frame, `<g transform="rotate(${angle} 50 50)">${lines}</g>`, 'hatching') +
    `${frame} fill="none" stroke="${main}" stroke-width="1.2"/>` +
    drawStrokes(skeleton, box, still, background, weight + 7) +
    drawStrokes(skeleton, box, still, main, weight)
  );
}

/** A drawing clipped to a frame, the clip named after what it holds, so that two marks on one page never take each other's. */
function clipped(frame: string, drawing: string, name: string): string {
  const id = `${name}-${fingerprint(frame + drawing)}`;
  return `<clipPath id="${id}">${frame}/></clipPath><g clip-path="url(#${id})">${drawing}</g>`;
}

/** The cells of a grid over a skeleton, at a given step in units of its grid, that the skeleton passes near. */
function litCells(skeleton: readonly Stroke[], step: number, tolerance: number, from: Point, to: Point): { columns: number; rows: number; lit: boolean[][] } {
  const columns = Math.round((to[0] - from[0]) / step) + 1;
  const rows = Math.round((to[1] - from[1]) / step) + 1;
  const lit = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) => distanceToSkeleton(skeleton, [from[0] + column * step, from[1] + row * step]) <= tolerance),
  );
  return { columns, rows, lit };
}

/** One cell: a square that rounds off as the intent turns organic, and turns and drifts as it turns loose. */
function cell(x: number, y: number, size: number, intent: Intent, colour: string, rank: number): string {
  const [turn, driftX, driftY] = SHARES[rank % SHARES.length]!;
  const loose = intent.structuredLoose;
  const [cx, cy] = [x + loose * size * CELL_DRIFT * driftX, y + loose * size * CELL_DRIFT * driftY];
  const radius = round(((1 - intent.organicGeometric) * size) / 2);
  const turned = loose > 0.05 ? ` transform="rotate(${round(loose * CELL_TURN * turn)} ${round(cx)} ${round(cy)})"` : '';
  return `<rect x="${round(cx - size / 2)}" y="${round(cy - size / 2)}" width="${round(size)}" height="${round(size)}" rx="${radius}" fill="${colour}"${turned}/>`;
}

/** The initial in pixels in a box: the cells of a grid five by seven that the skeleton passes through. */
function pixelLetter(skeleton: readonly Stroke[], box: Box, intent: Intent, colour: string): string {
  const { lit } = litCells(skeleton, 1, 0.5, [0, 0], [GRID.width, GRID.height]);
  const size = box.height / (GRID.height + 1);
  const left = box.x + box.width / 2 - size * ((GRID.width + 1) / 2);
  const share = between(0.62, 1, intent.calmEnergetic);
  let drawn = '';
  lit.forEach((row, r) =>
    row.forEach((on, c) => {
      // Cells that fill their place overlap a little, so that no seam shows between two of them.
      if (on) drawn += cell(left + size * (c + 0.5), box.y + size * (r + 0.5), size * share + (share > 0.99 ? 0.3 : 0), intent, colour, c + 2 * r);
    }),
  );
  return drawn;
}

/** The distance from a point to the nearest stroke of a skeleton, in units of its grid. */
function distanceToSkeleton(skeleton: readonly Stroke[], point: Point): number {
  let nearest = Infinity;
  for (const stroke of skeleton) {
    for (let rank = 1; rank < stroke.length; rank++) {
      const [from, to] = [stroke[rank - 1]!, stroke[rank]!];
      const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
      const along = Math.max(0, Math.min(1, ((point[0] - from[0]) * dx + (point[1] - from[1]) * dy) / (dx * dx + dy * dy || 1)));
      nearest = Math.min(nearest, distance(point, [from[0] + along * dx, from[1] + along * dy]));
    }
  }
  return nearest;
}
