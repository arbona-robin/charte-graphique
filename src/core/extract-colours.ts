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
      next.length === centres.length && next.every((cluster, c) => distanceSquared(mean(cluster), centres[c]!) < 1e-10);
    clusters = next;
    if (settled) break;
  }

  // The share is the true part of the image, whatever the colours weighed in the clustering.
  const pixelCount = (cluster: WeightedColour[]) => cluster.reduce((sum, { count }) => sum + count, 0);
  const total = pixelCount(colours);
  return (
    clusters
      .map((cluster) => ({ lab: mean(cluster), share: pixelCount(cluster) / total }))
      // The largest group always stays, however the image is made.
      .filter(({ share }, _, all) => share >= MIN_SHARE || share === Math.max(...all.map((other) => other.share)))
      .sort((p, q) => q.share - p.share || (hexFromLab(p.lab) < hexFromLab(q.lab) ? -1 : 1))
  );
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

/**
 * Chroma from which a pixel counts as colourful enough to stand out (#52). A working value, set on
 * the author's photograph of Casa Luis Barragán and the reference set.
 */
const DISTINCT_CHROMA = 0.06;

/**
 * Distance, in the a–b plane of OKLab, from every kept colour beyond which a colourful pixel is
 * left out by the extraction. A working value, set as above.
 */
const DISTINCT_FROM_KEPT = 0.05;

/**
 * Share of the image that the colourful pixels left out must cover, together, for their colour to
 * count: below, they are a detail. A working value, judged by the author on the colours it finds in
 * the reference set and in their photograph of Casa Luis Barragán, read at the page's size.
 */
const DISTINCT_SHARE = 0.01;

/**
 * Least difference of hue, in degrees, from every colourful kept colour, unless the pixel is far more
 * colourful than it: a darker or duller version of a kept hue (a red wall in shadow beside the red
 * kept) is no colour left out, a vivid one beside a dull kept one (a red umbrella beside a brown) is.
 * A working value:
 * the pink of Casa Luis Barragán stands 25° from the nearest brown kept, a dark red of Casa Gilardi
 * 5° from the red Chrome keeps (Node and Chrome on the author's Mac, one run each).
 */
const DISTINCT_HUE_ANGLE = 15;

/** Chroma from which a kept colour has a hue of its own, to be told apart by. A working value. */
const KEPT_HUE_FROM = 0.04;

/** Sectors of hue in which the colourful pixels left out are counted; a colour is a sector and its two neighbours. */
const HUE_SECTORS = 24;

/**
 * A colour of the image that the extraction left out, for a palette proposal of its own (#52):
 * among the pixels colourful enough, far from every kept colour and of another hue than each
 * colourful one, the hue that the most
 * of them share, as the mean of its pixels, when they cover enough of the image together. The
 * extraction groups pixels by the area they cover, so a small but vivid colour, a red wall at the
 * end of a corridor, can be averaged into a larger one and lost.
 */
export function findDistinctColour({ data }: SourcePixels, kept: Lab[]): ExtractedColour | undefined {
  const hueOf = (lab: Lab) => (Math.atan2(lab[2], lab[1]) * 180) / Math.PI;
  const chromaOf = (lab: Lab) => Math.hypot(lab[1], lab[2]);
  const keptHues = kept
    .filter((colour) => chromaOf(colour) >= KEPT_HUE_FROM)
    .map((colour) => ({ hue: hueOf(colour), chroma: chromaOf(colour) }));
  const hueApart = (hue: number, other: number) => {
    const difference = Math.abs(hue - other) % 360;
    return Math.min(difference, 360 - difference) >= DISTINCT_HUE_ANGLE;
  };
  const sectors = Array.from({ length: HUE_SECTORS }, () => ({ count: 0, sum: [0, 0, 0] as [number, number, number] }));
  let opaque = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! < MIN_ALPHA) continue;
    opaque++;
    const lab = labFromRgb(data[i]!, data[i + 1]!, data[i + 2]!);
    if (Math.hypot(lab[1], lab[2]) < DISTINCT_CHROMA) continue;
    if (kept.some((colour) => Math.hypot(lab[1] - colour[1], lab[2] - colour[2]) < DISTINCT_FROM_KEPT)) continue;
    const hue = hueOf(lab);
    // A kept hue holds back the pixels of its hue that are no more vivid than it, by the distance that tells two colours apart.
    if (keptHues.some((other) => !hueApart(hue, other.hue) && chromaOf(lab) < other.chroma + DISTINCT_FROM_KEPT))
      continue;
    const turn = (Math.atan2(lab[2], lab[1]) + Math.PI) / (2 * Math.PI);
    const sector = sectors[Math.floor(turn * HUE_SECTORS) % HUE_SECTORS]!;
    sector.count++;
    for (let k = 0; k < 3; k++) sector.sum[k]! += lab[k]!;
  }
  if (opaque === 0) return undefined;

  // A hue is a sector with its two neighbours, so that a colour across the edge of a sector is not cut in two.
  const around = (at: number) => [-1, 0, 1].map((step) => sectors[(at + step + HUE_SECTORS) % HUE_SECTORS]!);
  let best: ReturnType<typeof around> | undefined;
  let bestCount = 0;
  sectors.forEach((_, at) => {
    const count = around(at).reduce((total, { count }) => total + count, 0);
    if (count > bestCount) {
      best = around(at);
      bestCount = count;
    }
  });
  if (!best || bestCount / opaque < DISTINCT_SHARE) return undefined;
  const lab = [0, 1, 2].map((k) => best!.reduce((total, { sum }) => total + sum[k]!, 0) / bestCount) as unknown as Lab;
  return { lab, share: bestCount / opaque };
}
