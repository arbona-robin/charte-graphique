import type { SourcePixels } from './brand-guide.ts';
import { distanceSquared, labFromRgb, type Lab } from './oklab.ts';

/**
 * The part of the source image worth showing, as shares of its width and height from its top left
 * corner. The whole image when it has no plain ground; its subject when it stands on one, so that a
 * figure cropped to it shows the subject and not the empty ground around it.
 */
export interface Focus {
  x: number;
  y: number;
  width: number;
  height: number;
}

const WHOLE: Focus = { x: 0, y: 0, width: 1, height: 1 };

/** The edges of an image are a plain ground when this share of their pixels is this close to their average colour, in OKLab. Working values. */
const GROUND_SHARE = 0.8;
const GROUND_DISTANCE = 0.03;
/** A pixel belongs to the subject when it is this far from the ground, in OKLab. A working value. */
const SUBJECT_DISTANCE = 0.05;
/** A row or a column holds the subject when this share of its pixels do: fewer are noise. A working value. */
const SUBJECT_LINE_SHARE = 0.01;
/** The ground kept around the subject, as a share of the subject on each side. A working value. */
const MARGIN = 0.08;
/** Pixels this transparent are ground, whatever their colour: what shows through them is not the image. */
const OPAQUE_FROM = 128;

/** Finds the part of the source image worth showing. Measured, not guessed: a source image with no plain ground is shown whole. */
export function findFocus({ width, height, data }: SourcePixels): Focus {
  const labAt = (x: number, y: number): Lab | undefined => {
    const at = (y * width + x) * 4;
    return data[at + 3]! < OPAQUE_FROM ? undefined : labFromRgb(data[at]!, data[at + 1]!, data[at + 2]!);
  };

  // The pixels of the edges, a transparent one as undefined: a transparent pixel is ground whatever its colour.
  const edges: (Lab | undefined)[] = [];
  for (let x = 0; x < width; x++) for (const y of new Set([0, height - 1])) edges.push(labAt(x, y));
  for (let y = 1; y < height - 1; y++) for (const x of new Set([0, width - 1])) edges.push(labAt(x, y));
  const opaque = edges.filter((lab): lab is Lab => lab !== undefined);
  // The colour of the ground: the average of its opaque edges; none when every edge is transparent.
  const ground: Lab | undefined =
    opaque.length === 0 ? undefined : [averageOf(opaque, 0), averageOf(opaque, 1), averageOf(opaque, 2)];
  const onGround = edges.filter((lab) => lab === undefined || (ground && distanceSquared(lab, ground) <= GROUND_DISTANCE ** 2)).length;
  if (onGround < GROUND_SHARE * edges.length) return WHOLE;

  const inRows = new Array<number>(height).fill(0);
  const inColumns = new Array<number>(width).fill(0);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const lab = labAt(x, y);
      if (lab && (!ground || distanceSquared(lab, ground) > SUBJECT_DISTANCE ** 2)) {
        inRows[y]!++;
        inColumns[x]!++;
      }
    }
  }
  const span = (counts: number[], length: number) => {
    const least = Math.max(1, SUBJECT_LINE_SHARE * length);
    const first = counts.findIndex((count) => count >= least);
    if (first < 0) return undefined;
    let last = counts.length - 1;
    while (counts[last]! < least) last--;
    return { first, last };
  };
  const rows = span(inRows, width);
  const columns = span(inColumns, height);
  if (!rows || !columns) return WHOLE;

  /** The subject on one axis, with its margin, within the image, as shares of it. */
  const around = ({ first, last }: { first: number; last: number }, length: number) => {
    const margin = Math.max(1, MARGIN * (last - first + 1));
    const from = Math.max(0, first - margin);
    const to = Math.min(length, last + 1 + margin);
    return { from: toThousandth(from / length), size: toThousandth((to - from) / length) };
  };
  const across = around(columns, width);
  const down = around(rows, height);
  return { x: across.from, y: down.from, width: across.size, height: down.size };
}

function averageOf(labs: Lab[], axis: 0 | 1 | 2): number {
  return labs.reduce((sum, lab) => sum + lab[axis], 0) / labs.length;
}

function toThousandth(value: number): number {
  return Math.round(value * 1000) / 1000;
}
