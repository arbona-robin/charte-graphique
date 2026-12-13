/**
 * The shrinking scales (#37), as the author kept them in the prototype of #34: the initial
 * repeated, each copy smaller than the one before, four copies when calm and three when
 * energetic, every other one in the detail colour, a line of the background between two.
 * Four arrangements, each a variant and a candidate of its own:
 * - corner: each copy nested in the lower-left corner of the one before (the prototype's A);
 * - clearest: each copy where it runs least into the one before, such as the gap between the
 *   branches of a K (B);
 * - centred: each copy nested in the middle of the one before, on its foot line (D);
 * - row: the copies side by side, shrinking, on one foot line (the loose arrangement).
 * Arrangement C, one colour with no line between copies, stays dropped.
 *
 * Calm–energetic sets the number of copies and the weight, organic–geometric the rounding;
 * the copies stay still; classic–modern changes nothing.
 */
import { between, type Intent } from './intent.ts';
import { distance, drawStrokes, type Box } from './mark-strokes.ts';
import { GRID, SKELETONS, type Point, type Stroke } from './skeletons.ts';

export const SHRINKING_VARIANTS = ['corner', 'clearest', 'centred', 'row'] as const;

export type ShrinkingVariant = (typeof SHRINKING_VARIANTS)[number];

/** The colours the scales are drawn in: the one they are read by, a detail, and the background. */
export interface ShrinkingColours {
  main: string;
  detail: string;
  background: string;
}

/** How much smaller each copy is than the one before. */
const SCALE = 0.62;
/** The weight of a character's strokes, from a calm intent to an energetic one, for a character 68 units high, and the least it may be. */
const CALM_WEIGHT = 3.5;
const ENERGETIC_WEIGHT = 13;
const LEAST_WEIGHT = 1.4;
/** The line of the background between two nested copies, beyond their weight. */
const HALO = 4;
/** The first copy of a nested arrangement, in the square. */
const FIRST: Box = { x: 50 - 80 * 0.36, y: 10, width: 80 * 0.72, height: 80 };
/** Row: the space between two copies, as a share of the second one's width. */
const ROW_GAP = 0.18;

const weightAt = (intent: Intent, height: number) => Math.max(LEAST_WEIGHT, (between(CALM_WEIGHT, ENERGETIC_WEIGHT, intent.calmEnergetic) * height) / 68);

/** The four arrangements of an initial, each the inside of a square SVG 100 units wide. */
export function drawShrinkingScales(initial: string, intent: Intent, colours: ShrinkingColours): Record<ShrinkingVariant, string> {
  const skeleton = SKELETONS[initial]!;
  const still = { ...intent, structuredLoose: 0 };
  const copies = intent.calmEnergetic < 0.5 ? 4 : 3;
  // Where the next copy sits in the one before, as offsets in units of its grid.
  const spots: Point[] = [
    [0, GRID.height * (1 - SCALE)],
    [GRID.width * (1 - SCALE), GRID.height * (1 - SCALE)],
    [0, 0],
    [GRID.width * (1 - SCALE), 0],
    [(GRID.width / 2) * (1 - SCALE), GRID.height * (1 - SCALE)],
    [GRID.width * (1 - SCALE), (GRID.height / 2) * (1 - SCALE)],
    [0, (GRID.height / 2) * (1 - SCALE)],
  ];
  const clearest = spots.reduce((best, spot) => (clearance(skeleton, spot) > clearance(skeleton, best) + 1e-6 ? spot : best), spots[0]!);
  return {
    corner: nested(skeleton, spots[0]!, copies, still, colours),
    clearest: nested(skeleton, clearest, copies, still, colours),
    centred: nested(skeleton, spots[4]!, copies, still, colours),
    row: row(skeleton, copies, still, colours),
  };
}

/** Copies nested one in the other, each at the same place in the one before, a line of the background around every one but the first. */
function nested(skeleton: readonly Stroke[], spot: Point, copies: number, intent: Intent, { main, detail, background }: ShrinkingColours): string {
  let box = FIRST;
  let drawn = '';
  for (let copy = 0; copy < copies; copy++) {
    const weight = weightAt(intent, box.height);
    if (copy > 0) drawn += drawStrokes(skeleton, box, intent, background, weight + HALO);
    drawn += drawStrokes(skeleton, box, intent, copy % 2 ? detail : main, weight);
    box = { x: box.x + (spot[0] / GRID.width) * box.width, y: box.y + (spot[1] / GRID.height) * box.height, width: box.width * SCALE, height: box.height * SCALE };
  }
  return drawn;
}

/** Copies side by side on one foot line, shrinking, centred in the square. */
function row(skeleton: readonly Stroke[], copies: number, intent: Intent, { main, detail }: ShrinkingColours): string {
  const shares = Array.from({ length: copies }, (_, copy) => SCALE ** copy);
  const gap = ROW_GAP * 0.72 * SCALE;
  const total = shares.reduce((sum, share) => sum + share * 0.72, 0) + gap * (copies - 1);
  const unit = Math.min(84 / total, 70);
  const foot = 50 + (unit * SCALE) / 2 + unit * 0.19;
  let x = 50 - (total * unit) / 2;
  let drawn = '';
  shares.forEach((share, copy) => {
    const height = share * unit;
    drawn += drawStrokes(skeleton, { x, y: foot - height, width: height * 0.72, height }, intent, copy % 2 ? detail : main, weightAt(intent, height));
    x += height * 0.72 + gap * unit;
  });
  return drawn;
}

/** How clear of a skeleton a smaller copy of it would be at a spot: the mean distance of its points to the skeleton, each capped at one unit. */
function clearance(skeleton: readonly Stroke[], [x, y]: Point): number {
  let sum = 0;
  let count = 0;
  for (const stroke of skeleton) {
    for (let rank = 1; rank < stroke.length; rank++) {
      const [[ax, ay], [bx, by]] = [stroke[rank - 1]!, stroke[rank]!];
      for (let step = 0; step <= 8; step++) {
        sum += Math.min(1, distanceToSkeleton(skeleton, [x + SCALE * (ax + ((bx - ax) * step) / 8), y + SCALE * (ay + ((by - ay) * step) / 8)]));
        count++;
      }
    }
  }
  return sum / count;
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
