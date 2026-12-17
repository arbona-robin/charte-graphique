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
import { CHARACTER_WIDTH, CIRCLE_FRAME, characterBox, distance, distanceToSkeleton, drawStrokes, fingerprint, heldInSquare, inkOfStrokes, round, SHARES, squareFrame, strokeWeight, type Box, type MarkColours } from './mark-strokes.ts';
import { GRID, SKELETONS, type Point, type Stroke } from './skeletons.ts';

export const GESTURE_FAMILIES = ['mirror', 'tiling', 'rotation', 'counter-form', 'cropping', 'hatching'] as const;

export type GestureFamily = (typeof GESTURE_FAMILIES)[number];

type GestureColours = MarkColours;

const CIRCLE = CIRCLE_FRAME;
const square = squareFrame;
const weightAt = strokeWeight;

/** How far a loose intent makes a pixel or a dot drift, as a share of its size, and turn, in degrees. */
const CELL_DRIFT = 0.3;
const CELL_TURN = 20;
/** The line around a frame, where a gesture draws one. */
const FRAME_LINE = 1.2;
/** Mirror: the height of the initial. */
const MIRROR_HEIGHT = 60;
/** Tiling: the tiles on a side when calm and when energetic, the width they take together and its margin, and the share of a tile the initial fills. */
const TILES = { calm: 2, energetic: 3, width: 88, margin: 6, filled: 0.9 };
/** Rotation: the copies from a calm intent to an energetic one, the height of each, and the space between its foot and the centre. */
const ROTATION = { calm: 3, energetic: 8, height: 42, gap: 5 };
/** Counter-form: the width the field takes, the share of its place a cell fills from calm to energetic, and how much of a loose intent's drift the field takes. */
const FIELD = { width: 84, calm: 0.55, energetic: 0.9, drift: 0.3 };
/** Cropping: the height the initial is drawn at, the square around each point it measures ink in, the step of that measure and the nearness that counts as ink, and how much lighter its strokes are. */
const CROP = { height: 160, reach: 1.6, step: 0.2, ink: 0.25, weight: 0.8 };
/** Hatching: the space between hatches from calm to energetic, their width as a share of it, their slant when loose, and the initial's height, extra weight and line of background. */
const HATCHING = { calmGap: 5, energeticGap: 3, width: 0.35, looseAngle: -45, height: 56, extraWeight: 2, halo: 7 };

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

/** Mirror: the initial left of the axis, and its reflection right of it, reduced when a wide or loose initial would leave the square. */
function mirror(skeleton: readonly Stroke[], intent: Intent, { main }: GestureColours): string {
  const height = MIRROR_HEIGHT;
  const width = height * CHARACTER_WIDTH;
  const weight = weightAt(intent, height);
  const box = { x: 50 - width + weight / 2, y: 50 - height / 2, width, height };
  const half = drawStrokes(skeleton, box, intent, main, weight);
  const reach = Math.max(...inkOfStrokes(skeleton, box, intent, weight).map(({ at: [x, y], around }) => Math.max(Math.abs(x - 50), Math.abs(y - 50)) + around));
  return heldInSquare(half + `<g transform="translate(100 0) scale(-1 1)">${half}</g>`, reach);
}

/** Tiling: the initial in pixels in each tile, each turned a quarter on, the tiles in turn the main colour and the detail. */
function tiling(skeleton: readonly Stroke[], intent: Intent, { main, detail }: GestureColours): string {
  const count = intent.calmEnergetic < 0.5 ? TILES.calm : TILES.energetic;
  const side = TILES.width / count;
  let drawn = '';
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      const [x, y] = [TILES.margin + side * (column + 0.5), TILES.margin + side * (row + 0.5)];
      const colour = (row + column) % 2 ? detail : main;
      drawn += `<g transform="rotate(${90 * ((row * count + column) % 4)} ${round(x)} ${round(y)})">${pixelLetter(skeleton, characterBox(x, y, side * TILES.filled), intent, colour)}</g>`;
    }
  }
  return drawn;
}

/** Rotation: the initial above the centre, its foot towards it, turned around it from three to eight times; reduced when a copy, wherever it is turned, could leave the square. */
function rotation(skeleton: readonly Stroke[], intent: Intent, { main }: GestureColours): string {
  const copies = Math.round(between(ROTATION.calm, ROTATION.energetic, intent.calmEnergetic));
  const height = ROTATION.height;
  const box = characterBox(50, 50 - ROTATION.gap - height / 2, height);
  const weight = weightAt(intent, height);
  const arm = drawStrokes(skeleton, box, intent, main, weight);
  const turned = Array.from({ length: copies }, (_, copy) => `<g transform="rotate(${round((360 / copies) * copy)} 50 50)">${arm}</g>`).join('');
  const reach = Math.max(...inkOfStrokes(skeleton, box, intent, weight).map(({ at, around }) => distance(at, [50, 50]) + around));
  return heldInSquare(turned, reach);
}

/** Counter-form: a field of cells around the initial, left empty where the initial passes. */
function counterForm(skeleton: readonly Stroke[], intent: Intent, { main }: GestureColours): string {
  const { columns, rows, lit } = litCells(skeleton, 0.5, 0.5, [-2, -1], [GRID.width + 2, GRID.height + 1]);
  const step = FIELD.width / Math.max(columns, rows);
  const size = step * between(FIELD.calm, FIELD.energetic, intent.calmEnergetic);
  // The field drifts less than a letter would: it has to keep the initial readable in its gaps.
  const settled = { ...intent, structuredLoose: intent.structuredLoose * FIELD.drift };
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
      for (let y = -CROP.reach; y <= CROP.reach; y += CROP.step) {
        for (let x = -CROP.reach; x <= CROP.reach; x += CROP.step) if (distanceToSkeleton(skeleton, [point[0] + x, point[1] + y]) < CROP.ink) ink++;
      }
      if (ink > best.ink) best = { at: point, ink };
    }
  }
  const height = CROP.height;
  const box: Box = { x: 50 - (best.at[0] / GRID.width) * height * CHARACTER_WIDTH, y: 50 - (best.at[1] / GRID.height) * height, width: height * CHARACTER_WIDTH, height };
  const frame = intent.organicGeometric < 0.5 ? CIRCLE : square(intent);
  const letter = drawStrokes(skeleton, box, intent, main, weightAt(intent, height) * CROP.weight);
  return clipped(frame, letter, 'cropping') + `${frame} fill="none" stroke="${main}" stroke-width="${FRAME_LINE}"/>`;
}

/** Hatching: the frame filled with hatches and outlined, the initial whole over them on a line of the background. */
function hatching(skeleton: readonly Stroke[], intent: Intent, { main, background }: GestureColours): string {
  const frame = intent.organicGeometric < 0.5 ? CIRCLE : square(intent);
  const gap = between(HATCHING.calmGap, HATCHING.energeticGap, intent.calmEnergetic);
  const angle = intent.structuredLoose < 0.5 ? 0 : HATCHING.looseAngle;
  let lines = '';
  for (let y = -50; y <= 150; y += gap) lines += `<line x1="-50" y1="${round(y)}" x2="150" y2="${round(y)}" stroke="${main}" stroke-width="${round(gap * HATCHING.width)}"/>`;
  const height = HATCHING.height;
  const weight = weightAt(intent, height) + HATCHING.extraWeight;
  const box = characterBox(50, 50, height);
  const still = { ...intent, structuredLoose: 0 };
  return (
    clipped(frame, `<g transform="rotate(${angle} 50 50)">${lines}</g>`, 'hatching') +
    `${frame} fill="none" stroke="${main}" stroke-width="${FRAME_LINE}"/>` +
    drawStrokes(skeleton, box, still, background, weight + HATCHING.halo) +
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
