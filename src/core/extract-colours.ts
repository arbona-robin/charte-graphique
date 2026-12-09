import type { SourcePixels } from './brand-guide.ts';
import { distanceSquared, hexFromLab, labFromRgb, type Lab } from './oklab.ts';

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

const MAX_ITERATIONS = 30;

/** A colour of the source image, and how many pixels have it. */
interface WeightedColour {
  lab: Lab;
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

  const total = totalWeight(colours);
  return clusters
    .map((cluster) => ({ lab: mean(cluster), share: totalWeight(cluster) / total }))
    .sort((p, q) => q.share - p.share || (hexFromLab(p.lab) < hexFromLab(q.lab) ? -1 : 1));
}

/**
 * Counts the opaque pixels of each exact colour. Identical pixels are clustered once,
 * with their count as weight; no two different colours are ever merged here.
 */
function countColours({ data }: SourcePixels): WeightedColour[] {
  const counts = new Map<number, number>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! < MIN_ALPHA) continue;
    const rgb = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!;
    counts.set(rgb, (counts.get(rgb) ?? 0) + 1);
  }

  // Sorted by colour, so that the order of the pixels cannot change the result.
  return [...counts.entries()]
    .sort(([p], [q]) => p - q)
    .map(([rgb, weight]) => ({ lab: labFromRgb(rgb >> 16, (rgb >> 8) & 0xff, rgb & 0xff), weight }));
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
