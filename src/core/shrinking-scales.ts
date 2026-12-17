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
import type { Intent } from './intent.ts';
import {
  CHARACTER_WIDTH,
  distanceToSkeleton,
  drawStrokes,
  strokeWeight,
  type Box,
  type MarkColours,
} from './mark-strokes.ts';
import { GRID, SKELETONS, type Point, type Stroke } from './skeletons.ts';

export const SHRINKING_VARIANTS = ['corner', 'clearest', 'centred', 'row'] as const;

export type ShrinkingVariant = (typeof SHRINKING_VARIANTS)[number];

type ShrinkingColours = MarkColours;

/** How much smaller each copy is than the one before. */
const SCALE = 0.62;
/** How many copies when calm, and when energetic. */
const CALM_COPIES = 4;
const ENERGETIC_COPIES = 3;
/** The least weight of a copy's strokes, however small. */
const LEAST_WEIGHT = 1.4;
/** The line of the background between two nested copies, beyond their weight. */
const HALO = 4;
/** The first copy of a nested arrangement, in the square: its height and its top. */
const FIRST_HEIGHT = 80;
const FIRST: Box = {
  x: 50 - (FIRST_HEIGHT * CHARACTER_WIDTH) / 2,
  y: 10,
  width: FIRST_HEIGHT * CHARACTER_WIDTH,
  height: FIRST_HEIGHT,
};
/** Row: the space between two copies, as a share of the second one's width; the width the row takes and the most height of its first copy; how far its foot line sits below the middle, as a share of that height. */
const ROW_GAP = 0.18;
const ROW_WIDTH = 84;
const ROW_MOST_HEIGHT = 70;
const ROW_FOOT = 0.19;
/** How many points along each piece the clearance of a copy is measured at. */
const CLEARANCE_SAMPLES = 8;

const weightAt = (intent: Intent, height: number) => Math.max(LEAST_WEIGHT, strokeWeight(intent, height));

/** The four arrangements of an initial, each the inside of a square SVG 100 units wide. */
export function drawShrinkingScales(
  initial: string,
  intent: Intent,
  colours: ShrinkingColours,
): Record<ShrinkingVariant, string> {
  const skeleton = SKELETONS[initial]!;
  const still = { ...intent, structuredLoose: 0 };
  const copies = intent.calmEnergetic < 0.5 ? CALM_COPIES : ENERGETIC_COPIES;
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
  const clearest = spots.reduce(
    (best, spot) => (clearance(skeleton, spot) > clearance(skeleton, best) + 1e-6 ? spot : best),
    spots[0]!,
  );
  return {
    corner: nested(skeleton, spots[0]!, copies, still, colours),
    clearest: nested(skeleton, clearest, copies, still, colours),
    centred: nested(skeleton, spots[4]!, copies, still, colours),
    row: row(skeleton, copies, still, colours),
  };
}

/** Copies nested one in the other, each at the same place in the one before, a line of the background around every one but the first. */
function nested(
  skeleton: readonly Stroke[],
  spot: Point,
  copies: number,
  intent: Intent,
  { main, detail, background }: ShrinkingColours,
): string {
  let box = FIRST;
  let drawn = '';
  for (let copy = 0; copy < copies; copy++) {
    const weight = weightAt(intent, box.height);
    if (copy > 0) drawn += drawStrokes(skeleton, box, intent, background, weight + HALO);
    drawn += drawStrokes(skeleton, box, intent, copy % 2 ? detail : main, weight);
    box = {
      x: box.x + (spot[0] / GRID.width) * box.width,
      y: box.y + (spot[1] / GRID.height) * box.height,
      width: box.width * SCALE,
      height: box.height * SCALE,
    };
  }
  return drawn;
}

/** Copies side by side on one foot line, shrinking, centred in the square. */
function row(skeleton: readonly Stroke[], copies: number, intent: Intent, { main, detail }: ShrinkingColours): string {
  const shares = Array.from({ length: copies }, (_, copy) => SCALE ** copy);
  const gap = ROW_GAP * CHARACTER_WIDTH * SCALE;
  const total = shares.reduce((sum, share) => sum + share * CHARACTER_WIDTH, 0) + gap * (copies - 1);
  const unit = Math.min(ROW_WIDTH / total, ROW_MOST_HEIGHT);
  const foot = 50 + (unit * SCALE) / 2 + unit * ROW_FOOT;
  let x = 50 - (total * unit) / 2;
  let drawn = '';
  shares.forEach((share, copy) => {
    const height = share * unit;
    drawn += drawStrokes(
      skeleton,
      { x, y: foot - height, width: height * CHARACTER_WIDTH, height },
      intent,
      copy % 2 ? detail : main,
      weightAt(intent, height),
    );
    x += height * CHARACTER_WIDTH + gap * unit;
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
      for (let step = 0; step <= CLEARANCE_SAMPLES; step++) {
        sum += Math.min(
          1,
          distanceToSkeleton(skeleton, [
            x + SCALE * (ax + ((bx - ax) * step) / CLEARANCE_SAMPLES),
            y + SCALE * (ay + ((by - ay) * step) / CLEARANCE_SAMPLES),
          ]),
        );
        count++;
      }
    }
  }
  return sum / count;
}
