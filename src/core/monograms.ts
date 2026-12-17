/**
 * The monogram families (#37): two initials of the brand name drawn together from their
 * skeletons, as the author kept them in the prototype of #34 (branch `prototype/mark-families`).
 * - Initials interlaced: at each crossing one letter passes over the other, in turn, the one
 *   under it broken by a little of the background around the crossing alone. Left out when the
 *   second initial is a narrow upright (I, 1, 7).
 * - Initials joined: side by side, overlapping by one stroke; two bars at about the same height
 *   become one shared bar, and no bar is ever added where a letter has none.
 * - Initial in the hollow: one colour; the second initial, as large as it can be, where it fits
 *   beside or inside the first without touching it. Two initials with no such place leave the
 *   family out.
 * Reworked after the author's review of 2026-12-12: no letter cut along a line, no invented bar,
 * no letter cut by another.
 *
 * Calm–energetic sets the weight and organic–geometric the rounding; classic–modern changes
 * nothing. The monograms stay still at any position on structured–loose: their strokes have to
 * meet, or keep clear of each other, exactly where they are drawn.
 */
import { between, type Intent } from './intent.ts';
import {
  CHARACTER_WIDTH,
  characterBox,
  distance,
  distanceToSegment,
  drawStrokes,
  fingerprint,
  round,
  strokeWeight,
  type Box,
  type MarkColours,
} from './mark-strokes.ts';
import { drawableCharacters, GRID, SKELETONS, type Point, type Stroke } from './skeletons.ts';

export const MONOGRAM_FAMILIES = ['interlaced-initials', 'joined-initials', 'initial-in-hollow'] as const;

export type MonogramFamily = (typeof MONOGRAM_FAMILIES)[number];

/** The colours a monogram is drawn in: the one it is read by, and the background it sits on. */
type MonogramColours = Pick<MarkColours, 'main' | 'background'>;

/** Interlaced: the height of each initial, where each is centred, and the line of background around the one over the other. Working values. */
const INTERLACED_HEIGHT = 62;
const INTERLACED_CENTRES = [39, 61] as const;
const INTERLACED_MIN_WEIGHT = 2.5;
/** Interlaced: the line of the background on each side of a stroke that passes over another, as a share of its weight and at least, and the circle around a crossing it is drawn in, as a share of the whole line. */
const INTERLACED_HALO = { share: 0.45, least: 2 };
const CROSSING_RADIUS = 1.2;
/**
 * Interlaced: the second initials that are a narrow upright, which leave little to interlace and
 * read as two letters knocking together: the author marked every such monogram "no" on 2026-12-12.
 */
const NOT_INTERLACED = new Set(['I', '1', '7']);
/** Joined: the height of the initials, and the heaviest stroke, beyond which the shared bar thickens into a block. Working values. */
const JOINED_HEIGHT = 58;
const JOINED_MAX_WEIGHT = 7.5;
/** Joined: how far apart, in units of the grid, two bars may be and still become one. */
const JOINED_BAR_TOLERANCE = 1.5;
/** In the hollow: the height of the first initial, the bounds of the second's, how much heavier it is drawn, and the least space between the two. Working values. */
const HOLLOW_HEIGHT = 76;
const HOLLOW_SMALL_HEIGHT = { min: 24, max: 42, step: 3 };
const HOLLOW_SMALL_WEIGHT = 1.2;
const HOLLOW_GAP = 4;
/** In the hollow: the margin the second initial keeps from the edge of the square, and how finely its places are tried. */
const HOLLOW_EDGE = 4;
const HOLLOW_STEP = 2;
/** How many points along each piece the clearance between two letters is measured at. */
const CLEARANCE_SAMPLES = 8;

/**
 * The two initials a monogram draws: the first drawable character of each of the first two words,
 * or the first two of a name of one word. None when the name holds fewer than two.
 */
export function monogramInitials(brandName: string): [string, string] | null {
  const words = brandName
    .split(/\s+/)
    .map(drawableCharacters)
    .filter((word) => word.length > 0);
  const [first, second] = words.length >= 2 ? [words[0]![0], words[1]![0]] : [words[0]?.[0], words[0]?.[1]];
  return first && second ? [first, second] : null;
}

/** The monograms of two initials, each the inside of a square SVG 100 units wide; one the initials cannot give is left out. */
export function drawMonograms(
  [first, second]: [string, string],
  intent: Intent,
  colours: MonogramColours,
): Partial<Record<MonogramFamily, string>> {
  const [a, b] = [SKELETONS[first]!, SKELETONS[second]!];
  // Still: no drift on structured–loose.
  const still = { ...intent, structuredLoose: 0 };
  const hollow = inHollow(a, b, still, colours);
  return {
    ...(!NOT_INTERLACED.has(second) && { 'interlaced-initials': interlaced(a, b, still, colours) }),
    'joined-initials': joined(a, b, still, colours),
    ...(hollow && { 'initial-in-hollow': hollow }),
  };
}

/** The weight of a character's strokes at a given height. */
const weightAt = strokeWeight;

/**
 * Initials interlaced: both letters whole, then, at each crossing of their strokes, one passes over
 * the other in turn: the one over is drawn again within a small circle around the crossing, on a
 * line of the background that breaks the one under. Outside those circles nothing is cut.
 */
function interlaced(
  a: readonly Stroke[],
  b: readonly Stroke[],
  intent: Intent,
  { main, background }: MonogramColours,
): string {
  const [boxA, boxB] = INTERLACED_CENTRES.map((x) => characterBox(x, 50, INTERLACED_HEIGHT)) as [Box, Box];
  const weight = Math.max(INTERLACED_MIN_WEIGHT, weightAt(intent, INTERLACED_HEIGHT));
  // The line of background around a stroke that passes over another, so that the crossing reads.
  const halo = weight + 2 * Math.max(INTERLACED_HALO.least, weight * INTERLACED_HALO.share);
  const crossingsOf = crossingPoints(segmentsIn(a, boxA), segmentsIn(b, boxB));
  // In turn, from the top: the second letter over the first, then the first over the second.
  const overA = crossingsOf.filter((_, rank) => rank % 2 === 1);
  const overB = crossingsOf.filter((_, rank) => rank % 2 === 0);

  const over = (skeleton: readonly Stroke[], box: Box, at: Point[], name: string) => {
    if (at.length === 0) return '';
    const drawing =
      drawStrokes(skeleton, box, intent, background, halo) + drawStrokes(skeleton, box, intent, main, weight);
    const circles = at
      .map(([x, y]) => `<circle cx="${round(x)}" cy="${round(y)}" r="${round(halo * CROSSING_RADIUS)}"/>`)
      .join('');
    const id = `${name}-${fingerprint(circles + drawing)}`;
    return `<clipPath id="${id}">${circles}</clipPath><g clip-path="url(#${id})">${drawing}</g>`;
  };
  return (
    drawStrokes(a, boxA, intent, main, weight) +
    drawStrokes(b, boxB, intent, main, weight) +
    over(b, boxB, overB, 'interlaced-b') +
    over(a, boxA, overA, 'interlaced-a')
  );
}

/** The straight pieces of a skeleton drawn in a box, in the units of the square. */
function segmentsIn(skeleton: readonly Stroke[], box: Box): [Point, Point][] {
  const place = ([x, y]: Point): Point => [
    box.x + (x / GRID.width) * box.width,
    box.y + (y / GRID.height) * box.height,
  ];
  return skeleton.flatMap((stroke) =>
    stroke.slice(1).map((point, rank): [Point, Point] => [place(stroke[rank]!), place(point)]),
  );
}

/** Where the pieces of one letter cross those of the other, from the top of the square down, then from the left. */
function crossingPoints(one: [Point, Point][], other: [Point, Point][]): Point[] {
  const found: Point[] = [];
  for (const [p, q] of one) {
    for (const [r, t] of other) {
      const denominator = (q[0] - p[0]) * (t[1] - r[1]) - (q[1] - p[1]) * (t[0] - r[0]);
      if (Math.abs(denominator) < 1e-9) continue;
      const along = ((r[0] - p[0]) * (t[1] - r[1]) - (r[1] - p[1]) * (t[0] - r[0])) / denominator;
      const across = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / denominator;
      if (along < 0 || along > 1 || across < 0 || across > 1) continue;
      const point: Point = [p[0] + along * (q[0] - p[0]), p[1] + along * (q[1] - p[1])];
      // Two pieces of one stroke meet at a corner: one crossing, not two.
      if (!found.some((seen) => distance(seen, point) < 0.5)) found.push(point);
    }
  }
  return found.sort(([ax, ay], [bx, by]) => ay - by || ax - bx);
}

/**
 * Initials joined: side by side, overlapping by one stroke. When both have a bar at about the
 * same height, their bars become one, shared, at the height of the second's; otherwise each keeps
 * its own, and no bar is added where a letter has none.
 */
function joined(a: readonly Stroke[], b: readonly Stroke[], intent: Intent, { main }: MonogramColours): string {
  const height = JOINED_HEIGHT;
  const width = height * CHARACTER_WIDTH;
  const weight = Math.min(weightAt(intent, height), JOINED_MAX_WEIGHT);
  const boxA: Box = { x: 50 - width + weight / 2, y: 50 - height / 2, width, height };
  const boxB: Box = { x: 50 - weight / 2, y: 50 - height / 2, width, height };

  const [barA, barB] = [barHeight(a), barHeight(b)];
  if (barA === undefined || barB === undefined || Math.abs(barA - barB) > JOINED_BAR_TOLERANCE) {
    return drawStrokes(a, boxA, intent, main, weight) + drawStrokes(b, boxB, intent, main, weight);
  }
  const withoutBar = (skeleton: readonly Stroke[], at: number) =>
    skeleton.filter((stroke) => !(isLevel(stroke) && stroke[0]![1] === at));
  // The shared bar runs from the first initial's leftmost stroke at its height to the second's rightmost.
  const from = boxA.x + (Math.min(...crossings(a, barB), GRID.width) / GRID.width) * width;
  const to = boxB.x + (Math.max(...crossings(b, barB), 0) / GRID.width) * width;
  const y = boxA.y + (barB / GRID.height) * height;
  const ends = intent.organicGeometric < 0.5 ? 'round' : 'square';
  return (
    drawStrokes(withoutBar(a, barA), boxA, intent, main, weight) +
    drawStrokes(withoutBar(b, barB), boxB, intent, main, weight) +
    `<path d="M${round(from)} ${round(y)} L${round(to)} ${round(y)}" stroke="${main}" stroke-width="${round(weight)}" stroke-linecap="${ends}"/>`
  );
}

/**
 * Initial in the hollow: the second initial at the largest height, from the most to the least,
 * at which some place lets it keep clear of the first by a gap, within the square; of those
 * places, the one furthest from the first. None when no place lets even the smallest fit.
 */
function inHollow(
  a: readonly Stroke[],
  b: readonly Stroke[],
  intent: Intent,
  { main }: MonogramColours,
): string | null {
  const box = characterBox(50, 50, HOLLOW_HEIGHT);
  const weight = weightAt(intent, HOLLOW_HEIGHT);
  const big = segmentsIn(a, box);

  for (let height = HOLLOW_SMALL_HEIGHT.max; height >= HOLLOW_SMALL_HEIGHT.min; height -= HOLLOW_SMALL_HEIGHT.step) {
    const smallWeight = weightAt(intent, height) * HOLLOW_SMALL_WEIGHT;
    const needed = weight / 2 + smallWeight / 2 + HOLLOW_GAP;
    let best: { box: Box; clearance: number } | undefined;
    for (let y = box.y; y <= box.y + box.height; y += HOLLOW_STEP) {
      for (let x = box.x; x <= box.x + box.width; x += HOLLOW_STEP) {
        const small = characterBox(x, y, height);
        if (
          small.x < HOLLOW_EDGE ||
          small.y < HOLLOW_EDGE ||
          small.x + small.width > 100 - HOLLOW_EDGE ||
          small.y + small.height > 100 - HOLLOW_EDGE
        )
          continue;
        // A place must keep the gap, and beat the best found so far: one that cannot is given up as soon as that shows.
        const clearance = clearanceBetween(b, small, big, needed, best ? best.clearance + 1e-6 : -Infinity);
        if (clearance !== undefined) best = { box: small, clearance };
      }
    }
    if (best) return drawStrokes(a, box, intent, main, weight) + drawStrokes(b, best.box, intent, main, smallWeight);
  }
  return null;
}

/**
 * The least distance between a skeleton drawn in a box and a set of straight pieces, from points
 * along the skeleton's pieces: close enough for strokes a few units wide. None as soon as it falls
 * under what is needed, or to what is to be beaten, so that a place that cannot do is given up at once. It runs for every place
 * tried, so it works point by point, making no list: the same arithmetic as segmentsIn and
 * distanceToSegment, in the same order, so the same places are found.
 */
function clearanceBetween(
  skeleton: readonly Stroke[],
  box: Box,
  other: [Point, Point][],
  needed: number,
  toBeat: number,
): number | undefined {
  let nearest = Infinity;
  for (const stroke of skeleton) {
    for (let rank = 1; rank < stroke.length; rank++) {
      const [from, to] = [stroke[rank - 1]!, stroke[rank]!];
      const px = box.x + (from[0] / GRID.width) * box.width;
      const py = box.y + (from[1] / GRID.height) * box.height;
      const qx = box.x + (to[0] / GRID.width) * box.width;
      const qy = box.y + (to[1] / GRID.height) * box.height;
      for (let step = 0; step <= CLEARANCE_SAMPLES; step++) {
        const x = between(px, qx, step / CLEARANCE_SAMPLES);
        const y = between(py, qy, step / CLEARANCE_SAMPLES);
        for (const [r, t] of other) {
          const [dx, dy] = [t[0] - r[0], t[1] - r[1]];
          const along = Math.max(0, Math.min(1, ((x - r[0]) * dx + (y - r[1]) * dy) / (dx * dx + dy * dy || 1)));
          nearest = Math.min(nearest, Math.hypot(r[0] + along * dx - x, r[1] + along * dy - y));
          if (nearest < needed || nearest <= toBeat) return undefined;
        }
      }
    }
  }
  return nearest;
}

/** Whether a stroke is a level line of two points. */
const isLevel = (stroke: Stroke) => stroke.length === 2 && stroke[0]![1] === stroke[1]![1];

/** The height of a skeleton's own bar: a level stroke away from its top and its foot. */
function barHeight(skeleton: readonly Stroke[]): number | undefined {
  return skeleton.find((stroke) => isLevel(stroke) && stroke[0]![1] > 0 && stroke[0]![1] < GRID.height)?.[0]![1];
}

/** Where a level line at a height crosses a skeleton, in units of its grid. */
function crossings(skeleton: readonly Stroke[], y: number): number[] {
  const found: number[] = [];
  for (const stroke of skeleton) {
    for (let rank = 1; rank < stroke.length; rank++) {
      const [[ax, ay], [bx, by]] = [stroke[rank - 1]!, stroke[rank]!];
      if (ay === by) {
        if (ay === y) found.push(ax, bx);
      } else if ((y - ay) * (y - by) <= 0) found.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
  }
  return found;
}
