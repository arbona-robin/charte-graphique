import type { SourcePixels } from './brand-guide.ts';
import { hexFromLab, labFromRgb, type Lab } from './oklab.ts';

/** A dominant colour of the source image, and the share of its pixels that it stands for. */
export interface ExtractedColour {
  lab: Lab;
  share: number;
}

/** The most colours drawn from a source image: one per role of the palette. */
const MAX_COLOURS = 5;

/** Pixels more transparent than this carry no colour of their own. */
const MIN_ALPHA = 128;

/**
 * OKLab distance under which two colours count as one. A working value, close to the
 * smallest difference usually quoted as noticeable in OKLab; it has not been measured here.
 */
const INDISTINGUISHABLE = 0.02;

/**
 * Share of the image under which a group of pixels is not a colour of the image but an
 * accident, such as the pixels blended where two flat shapes meet. A working value, not
 * a measured one: the smallest meaningful colour seen so far covered about one hundredth.
 */
const MIN_SHARE = 0.005;

const MAX_ITERATIONS = 30;

/**
 * Side, in OKLab, of the cells in which pixels of similar colour are counted together
 * to tell large plain areas from small varied ones. A working value, not a measured one.
 */
const AREA_CELL = 0.05;

/**
 * How much a difference in lightness counts against a difference in hue or colourfulness
 * when colours are grouped. A working value, not a measured one.
 */
const LIGHTNESS_WEIGHT = 0.5;

/**
 * Squared difference between two colours for the purpose of grouping them. Lightness
 * counts for less than hue: the palette corrects lightness anyway, so two shades of one
 * hue are closer kin than two hues of one shade.
 */
function distanceSquared(p: Lab, q: Lab): number {
  return (LIGHTNESS_WEIGHT * (p[0] - q[0])) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
}

/** A colour of the source image. */
interface WeightedColour {
  lab: Lab;
  /** How many pixels have exactly this colour. */
  count: number;
  /**
   * How much this colour pulls on the clustering. It grows more slowly than the area
   * the colour covers: see `countColours`.
   */
  weight: number;
}

/**
 * Draws the dominant colours of the source image, most present first.
 * K-means clustering in OKLab, with nothing left to chance: the same pixels always
 * give the same colours. An image with few distinct colours gives fewer colours.
 */
export function extractColours(pixels: SourcePixels): ExtractedColour[] {
  const colours = countColours(pixels);

  // Every starting centre is one of the colours, so no cluster starts empty.
  let clusters = assign(colours, initialCentres(colours));
  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const centres = clusters.map(mean);
    const next = assign(colours, centres).filter((cluster) => cluster.length > 0);
    const settled =
      next.length === centres.length &&
      next.every((cluster, c) => distanceSquared(mean(cluster), centres[c]!) < 1e-10);
    clusters = next;
    if (settled) break;
  }

  // The share is the true part of the image, whatever the colours weighed in the clustering.
  const pixelCount = (cluster: WeightedColour[]) => cluster.reduce((sum, { count }) => sum + count, 0);
  const total = pixelCount(colours);
  return clusters
    .map((cluster) => ({ lab: mean(cluster), share: pixelCount(cluster) / total }))
    // The largest group always stays, however the image is made.
    .filter(({ share }, _, all) => share >= MIN_SHARE || share === Math.max(...all.map((other) => other.share)))
    .sort((p, q) => q.share - p.share || (hexFromLab(p.lab) < hexFromLab(q.lab) ? -1 : 1));
}

/**
 * Counts the opaque pixels of each exact colour, and decides how much each colour weighs.
 *
 * Weighing every pixel the same lets a large background take every cluster: a small
 * subject on a shaded backdrop would give five shades of backdrop. So an area of similar
 * colours weighs as the square root of its pixels, shared among its colours: a region a
 * hundred times larger pulls ten times harder, not a hundred.
 */
function countColours({ data }: SourcePixels): WeightedColour[] {
  const counts = new Map<number, number>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! < MIN_ALPHA) continue;
    const rgb = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!;
    counts.set(rgb, (counts.get(rgb) ?? 0) + 1);
  }

  // Sorted by colour, so that the order of the pixels cannot change the result.
  const colours = [...counts.entries()]
    .sort(([p], [q]) => p - q)
    .map(([rgb, count]) => ({ lab: labFromRgb(rgb >> 16, (rgb >> 8) & 0xff, rgb & 0xff), count }));

  const cellOf = (lab: Lab) => lab.map((value) => Math.round(value / AREA_CELL)).join();
  const pixelsInCell = new Map<string, number>();
  for (const { lab, count } of colours) pixelsInCell.set(cellOf(lab), (pixelsInCell.get(cellOf(lab)) ?? 0) + count);

  return colours.map(({ lab, count }) => ({ lab, count, weight: count / Math.sqrt(pixelsInCell.get(cellOf(lab))!) }));
}

/**
 * Chooses the starting centres without chance: the most present colour first, then,
 * each time, the colour that is both well represented and far from the centres so far.
 * Stops early when every remaining colour is indistinguishable from a centre.
 */
function initialCentres(colours: WeightedColour[]): Lab[] {
  const centres: Lab[] = [];
  const distances = colours.map(() => Infinity);

  while (centres.length < MAX_COLOURS) {
    let best = -1;
    let bestScore = 0;
    colours.forEach((candidate, s) => {
      if (centres.length > 0 && distances[s]! < INDISTINGUISHABLE ** 2) return;
      const score = centres.length === 0 ? candidate.weight : candidate.weight * distances[s]!;
      if (score > bestScore) {
        best = s;
        bestScore = score;
      }
    });
    if (best < 0) break;

    const centre = colours[best]!.lab;
    centres.push(centre);
    colours.forEach((candidate, s) => {
      distances[s] = Math.min(distances[s]!, distanceSquared(candidate.lab, centre));
    });
  }
  return centres;
}

/** Hands each colour to its nearest centre. */
function assign(colours: WeightedColour[], centres: Lab[]): WeightedColour[][] {
  const clusters: WeightedColour[][] = centres.map(() => []);
  for (const candidate of colours) {
    let nearest = 0;
    let nearestDistance = Infinity;
    centres.forEach((centre, c) => {
      const distance = distanceSquared(candidate.lab, centre);
      if (distance < nearestDistance) {
        nearest = c;
        nearestDistance = distance;
      }
    });
    clusters[nearest]!.push(candidate);
  }
  return clusters;
}

function totalWeight(cluster: WeightedColour[]): number {
  return cluster.reduce((total, { weight }) => total + weight, 0);
}

function mean(cluster: WeightedColour[]): Lab {
  const weight = totalWeight(cluster);
  const sum = [0, 0, 0];
  for (const { lab, weight: w } of cluster) {
    sum[0]! += lab[0] * w;
    sum[1]! += lab[1] * w;
    sum[2]! += lab[2] * w;
  }
  return [sum[0]! / weight, sum[1]! / weight, sum[2]! / weight];
}
