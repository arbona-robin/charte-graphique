/**
 * PROTOTYPE, throwaway (ticket #34). Free of the DOM, so that Node can draw them too. Families of marks drawn by code, as SVG, to choose from by eye
 * before any derivation rule is written. Nothing here is part of the tool, and nothing is to be
 * reused as it is: the derivation rules follow in a spec of their own.
 */
import type { Intent, Mark, Palette, SourcePixels } from '../../src/core/brand-guide.ts';
import { labFromRgb, type Lab } from '../../src/core/oklab.ts';
import { DRAWN_AS, GRID, NO_CHARACTER, SKELETONS, type Point, type Stroke } from '../../src/core/skeletons.ts';

// ───────────────────────────── samples ─────────────────────────────

export const IMAGES = [
  { file: 'medici-ewer.jpg', name: 'Atelier Brume' },
  { file: 'dove-sun.jpg', name: 'Maison Ocre' },
  { file: 'kathmandu-street.jpg', name: 'Kiosque Sud' },
];

/** Four contrasting intents: the two opposite corners, and two mixed ones. */
export const INTENTS: { label: string; intent: Intent }[] = [
  { label: 'calme · classique · structuré · organique', intent: { calmEnergetic: 0.1, classicModern: 0.1, structuredLoose: 0.1, organicGeometric: 0.1 } },
  { label: 'énergique · moderne · libre · géométrique', intent: { calmEnergetic: 0.9, classicModern: 0.9, structuredLoose: 0.9, organicGeometric: 0.9 } },
  { label: 'calme · moderne · structuré · géométrique', intent: { calmEnergetic: 0.15, classicModern: 0.85, structuredLoose: 0.15, organicGeometric: 0.85 } },
  { label: 'énergique · classique · libre · organique', intent: { calmEnergetic: 0.85, classicModern: 0.15, structuredLoose: 0.85, organicGeometric: 0.15 } },
];

export interface Context {
  name: string;
  intent: Intent;
  palette: Palette;
  pixels: SourcePixels;
  main: string;
  detail: string;
  background: string;
  today: Mark[];
}

// ───────────────────────────── drawing helpers ─────────────────────────────

const SIDE = 100;
const between = (from: number, to: number, at: number) => from + (to - from) * at;
const round = (n: number) => Math.round(n * 100) / 100;
let uidCounter = 0;
const uid = (prefix: string) => `${prefix}-${++uidCounter}`;

function hash(text: string): number {
  let sum = 5381;
  for (let at = 0; at < text.length; at++) sum = (sum * 33 + text.charCodeAt(at)) >>> 0;
  return sum;
}

function drawable(written: string): string | null {
  const character = DRAWN_AS[written] ?? written;
  return Object.hasOwn(SKELETONS, character) ? character : null;
}
function charactersOf(text: string): string[] {
  return [...text.normalize('NFKD').toUpperCase()].map(drawable).filter((c): c is string => c !== null);
}
function wordsOf(name: string): string[][] {
  return name.split(/\s+/).map(charactersOf).filter((word) => word.length > 0);
}
/** Two initials: the first drawable character of the first two words, or the first two of a single word. */
function initials(name: string): [string | null, string | null] {
  const words = wordsOf(name);
  if (words.length >= 2) return [words[0]![0]!, words[1]![0]!];
  const only = words[0] ?? [];
  return [only[0] ?? null, only[1] ?? null];
}
const skeletonOf = (character: string | null): readonly Stroke[] => (character ? SKELETONS[character]! : NO_CHARACTER);

interface Box { x: number; y: number; w: number; h: number }
/** The box of a character of a given height, centred on a point; the skeletons' grid is 4 wide and 6 high, drawn a little wider. */
const letterBox = (cx: number, cy: number, h: number): Box => ({ x: cx - h * 0.36, y: cy - h / 2, w: h * 0.72, h });
/** The stroke width of today's plain strokes, scaled to the height of a character. */
const weight = (intent: Intent, h: number) => (between(3.5, 13, intent.calmEnergetic) * h) / 68;

const SHARES: readonly (readonly [number, number, number])[] = [
  [1, -0.4, 0.6],
  [-0.7, 0.9, -0.5],
  [0.5, -0.8, -0.9],
  [-1, 0.5, 0.7],
];

/** Today's stroke drawing of a skeleton, in any box: organic rounds, loose leans and drifts. */
function strokes(skeleton: readonly Stroke[], box: Box, intent: Intent, colour: string, width: number, drift = true): string {
  const roundness = 1 - intent.organicGeometric;
  const ends = roundness > 0.5 ? 'stroke-linecap="round" stroke-linejoin="round"' : 'stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="2"';
  const loose = drift ? intent.structuredLoose : 0;
  const scale = box.h / 68;
  return skeleton
    .map((stroke, rank) => {
      const points = stroke.map(([x, y]): Point => [box.x + (x / GRID.width) * box.w, box.y + (y / GRID.height) * box.h]);
      const [lean, dx, dy] = SHARES[rank % SHARES.length]!;
      const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
      const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
      const moved = loose > 0 ? ` transform="translate(${round(loose * 5 * scale * dx)} ${round(loose * 5 * scale * dy)}) rotate(${round(loose * 9 * lean)} ${round(cx)} ${round(cy)})"` : '';
      return `<path d="${pathThrough(points, roundness)}" fill="none" stroke="${colour}" stroke-width="${round(width)}" ${ends}${moved}/>`;
    })
    .join('');
}

function pathThrough(points: readonly Point[], roundness: number): string {
  const at = ([x, y]: Point) => `${round(x)} ${round(y)}`;
  const distance = (p: Point, q: Point) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const towards = (from: Point, to: Point, length: number): Point => {
    const share = length / distance(from, to);
    return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
  };
  const closed = points.length > 2 && distance(points[0]!, points.at(-1)!) === 0;
  const corners = closed ? points.slice(0, -1) : points;
  const neighbour = (rank: number) => corners[(rank + corners.length) % corners.length]!;
  const turn = (rank: number): { from: Point; path: string } => {
    const [before, corner, after] = [neighbour(rank - 1), neighbour(rank), neighbour(rank + 1)];
    const radius = (roundness * Math.min(distance(corner, before), distance(corner, after))) / 2;
    if (radius < 0.01) return { from: corner, path: `L${at(corner)}` };
    const from = towards(corner, before, radius);
    return { from, path: `L${at(from)}Q${at(corner)} ${at(towards(corner, after, radius))}` };
  };
  if (closed) {
    const turns = corners.map((_, rank) => turn(rank));
    return `M${at(turns[0]!.from)}${turns.map(({ path }) => path).join('').replace(/^L[^LQ]*/, '')}Z`;
  }
  const inner = corners.slice(1, -1).map((_, rank) => turn(rank + 1).path);
  return `M${at(corners[0]!)}${inner.join('')}L${at(corners.at(-1)!)}`;
}

/** The distance from a point to the nearest stroke of a skeleton, in units of its grid. */
function distanceToSkeleton(skeleton: readonly Stroke[], [px, py]: Point): number {
  let best = Infinity;
  for (const stroke of skeleton) {
    for (let rank = 1; rank < stroke.length; rank++) {
      const [ax, ay] = stroke[rank - 1]!;
      const [bx, by] = stroke[rank]!;
      const length = (bx - ax) ** 2 + (by - ay) ** 2;
      const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / length));
      best = Math.min(best, Math.hypot(px - (ax + t * (bx - ax)), py - (ay + t * (by - ay))));
    }
  }
  return best;
}

/** The cells of a grid, in units of the skeleton's grid with a given step, that the skeleton passes near. */
function litCells(skeleton: readonly Stroke[], step: number, tolerance: number, from: Point, to: Point): { columns: number; rows: number; lit: boolean[][] } {
  const columns = Math.round((to[0] - from[0]) / step) + 1;
  const rows = Math.round((to[1] - from[1]) / step) + 1;
  const lit = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) => distanceToSkeleton(skeleton, [from[0] + column * step, from[1] + row * step]) <= tolerance),
  );
  return { columns, rows, lit };
}

/** One cell drawn as a square that rounds off as the intent turns organic, turns and drifts as it turns loose. */
function cell(cx: number, cy: number, size: number, intent: Intent, colour: string, rank: number): string {
  const [turn, dx, dy] = SHARES[rank % SHARES.length]!;
  const loose = intent.structuredLoose;
  const x = cx + loose * size * 0.3 * dx;
  const y = cy + loose * size * 0.3 * dy;
  const radius = round(((1 - intent.organicGeometric) * size) / 2);
  const turned = loose > 0.05 ? ` transform="rotate(${round(loose * 20 * turn)} ${round(x)} ${round(y)})"` : '';
  return `<rect x="${round(x - size / 2)}" y="${round(y - size / 2)}" width="${round(size)}" height="${round(size)}" rx="${radius}" fill="${colour}"${turned}/>`;
}

/** Today's pixel letter, in any box: the cells of a 5 × 7 grid that the skeleton passes through. */
function pixelLetter(character: string | null, box: Box, intent: Intent, colour: string): string {
  const { lit } = litCells(skeletonOf(character), 1, 0.5, [0, 0], [4, 6]);
  const size = box.h / 7;
  const left = box.x + box.w / 2 - size * 2.5;
  const share = between(0.62, 1, intent.calmEnergetic);
  let drawn = '';
  lit.forEach((row, r) =>
    row.forEach((on, c) => {
      if (on) drawn += cell(left + size * (c + 0.5), box.y + size * (r + 0.5), size * share + (share > 0.99 ? 0.3 : 0), intent, colour, c + 2 * r);
    }),
  );
  return drawn;
}

export const svg = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIDE} ${SIDE}">${inner}</svg>`;
const clipped = (shape: string, inner: string) => {
  const id = uid('clip');
  return `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${inner}</g>`;
};

// Containers, in the 100 square.
const CIRCLE = '<circle cx="50" cy="50" r="42"/>';
const SQUARE = (intent: Intent) => `<rect x="8" y="8" width="84" height="84" rx="${round((1 - intent.organicGeometric) * 20)}"/>`;
const ARCH = '<path d="M18 92 L18 42 A32 32 0 0 1 82 42 L82 92 Z"/>';
const SHIELD = '<path d="M14 8 L86 8 L86 48 Q86 80 50 95 Q14 80 14 48 Z"/>';
const fill = (shape: string, colour: string) => shape.replace('/>', ` fill="${colour}"/>`);
const outline = (shape: string, colour: string, width: number, scale = 1) =>
  `<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${shape.replace('/>', ` fill="none" stroke="${colour}" stroke-width="${width / scale}"/>`)}</g>`;

// ───────────────────────────── image masses ─────────────────────────────

/** The source image, square cropped and averaged into a grid of cells, sorted into three colour clusters; the one that holds the border is the ground. */
function masses(pixels: SourcePixels, size: number): { cluster: number[][]; ground: number; order: number[] } {
  const side = Math.min(pixels.width, pixels.height);
  const left = Math.floor((pixels.width - side) / 2);
  const top = Math.floor((pixels.height - side) / 2);
  const labs: Lab[] = [];
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      let [r, g, b, n] = [0, 0, 0, 0];
      const x0 = left + Math.floor((column * side) / size);
      const x1 = left + Math.floor(((column + 1) * side) / size);
      const y0 = top + Math.floor((row * side) / size);
      const y1 = top + Math.floor(((row + 1) * side) / size);
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const at = (y * pixels.width + x) * 4;
          r += pixels.data[at]!;
          g += pixels.data[at + 1]!;
          b += pixels.data[at + 2]!;
          n++;
        }
      }
      labs.push(labFromRgb(r / n, g / n, b / n));
    }
  }
  // k-means, k = 3, started from the quantiles of lightness so that it is free of chance.
  const sorted = [...labs].sort((p, q) => p[0] - q[0]);
  let centres: Lab[] = [1 / 6, 1 / 2, 5 / 6].map((q) => sorted[Math.floor(q * (sorted.length - 1))]!);
  let assigned = labs.map(() => 0);
  const d2 = (p: Lab, q: Lab) => (0.7 * (p[0] - q[0])) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  for (let iteration = 0; iteration < 12; iteration++) {
    assigned = labs.map((lab) => centres.reduce((best, centre, k) => (d2(lab, centre) < d2(lab, centres[best]!) ? k : best), 0));
    centres = centres.map((centre, k) => {
      const members = labs.filter((_, i) => assigned[i] === k);
      if (members.length === 0) return centre;
      return [0, 1, 2].map((axis) => members.reduce((s, m) => s + m[axis]!, 0) / members.length) as unknown as Lab;
    });
  }
  const cluster = Array.from({ length: size }, (_, row) => assigned.slice(row * size, (row + 1) * size));
  const onBorder = [0, 0, 0];
  cluster.forEach((row, r) => row.forEach((k, c) => (r === 0 || c === 0 || r === size - 1 || c === size - 1) && onBorder[k]!++));
  const ground = onBorder.indexOf(Math.max(...onBorder));
  const counts = [0, 1, 2].map((k) => assigned.filter((a) => a === k).length);
  const order = [0, 1, 2].filter((k) => k !== ground).sort((p, q) => counts[q]! - counts[p]!);
  return { cluster, ground, order };
}

/** The connected pieces of one cluster, largest first, each as a list of cells. */
function pieces(cluster: number[][], k: number): [number, number][][] {
  const size = cluster.length;
  const seen = cluster.map((row) => row.map(() => false));
  const found: [number, number][][] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (seen[r]![c] || cluster[r]![c] !== k) continue;
      const piece: [number, number][] = [];
      const stack: [number, number][] = [[r, c]];
      seen[r]![c] = true;
      while (stack.length) {
        const [y, x] = stack.pop()!;
        piece.push([y, x]);
        for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]] as [number, number][]) {
          if (ny >= 0 && nx >= 0 && ny < size && nx < size && !seen[ny]![nx] && cluster[ny]![nx] === k) {
            seen[ny]![nx] = true;
            stack.push([ny, nx]);
          }
        }
      }
      found.push(piece);
    }
  }
  return found.sort((p, q) => q.length - p.length);
}

// ───────────────────────────── the families ─────────────────────────────

export type Group = 'Monogramme' | 'Le nom entier' | 'Formes de l’image' | 'Primitives' | 'Gestes sur la lettre';

export interface Family {
  id: string;
  group: Group;
  label: string;
  note: string;
  /** Where the family sits on the four axes, for the draft rule: calm–energetic, classic–modern, structured–loose, organic–geometric. */
  at: [number, number, number, number];
  draw: (context: Context) => string;
  /** A variant shown only in its own view, never among the candidates. */
  variant?: boolean;
}

export const FAMILIES: Family[] = [
  {
    id: 'monogram-interlaced',
    group: 'Monogramme',
    label: 'Initiales entrelacées',
    note: 'Les deux initiales l’une sur l’autre : la seconde passe dessus en bas, dessous en haut.',
    at: [0.5, 0.15, 0.4, 0.4],
    draw: ({ name, intent, main, background }) => {
      const [a, b] = initials(name);
      const h = 62;
      const [boxA, boxB] = [letterBox(39, 50, h), letterBox(61, 50, h)];
      const w = Math.max(2.5, weight(intent, h));
      const halo = w + 2 * Math.max(2, w * 0.45);
      const drawA = (colour: string, width: number) => strokes(skeletonOf(a), boxA, intent, colour, width);
      const drawB = (colour: string, width: number) => strokes(skeletonOf(b), boxB, intent, colour, width);
      return drawA(main, w) + drawB(background, halo) + drawB(main, w) + clipped('<rect x="0" y="0" width="100" height="50"/>', drawA(background, halo) + drawA(main, w));
    },
  },
  {
    id: 'monogram-joined',
    group: 'Monogramme',
    label: 'Initiales liées',
    note: 'Les deux initiales côte à côte, qui partagent leur bord commun.',
    at: [0.4, 0.3, 0.1, 0.75],
    draw: ({ name, intent, main }) => {
      const [a, b] = initials(name);
      const h = 58;
      const w = h * 0.72;
      return (
        strokes(skeletonOf(a), { x: 50 - w, y: 50 - h / 2, w, h }, intent, main, weight(intent, h)) +
        strokes(skeletonOf(b), { x: 50, y: 50 - h / 2, w, h }, intent, main, weight(intent, h))
      );
    },
  },
  {
    id: 'monogram-nested',
    group: 'Monogramme',
    label: 'Initiale dans le creux',
    note: 'La seconde initiale, petite, dans le plus grand creux de la première ; à défaut, en bas à droite, détourée.',
    at: [0.3, 0.2, 0.3, 0.3],
    draw: ({ name, intent, main, detail, background }) => {
      const [a, b] = initials(name);
      const h = 74;
      const box = letterBox(50, 50, h);
      const w = weight(intent, h);
      const unit = h / 6;
      // The point inside the grid furthest from every stroke.
      let best: { p: Point; d: number } = { p: [2, 3], d: 0 };
      for (let y = 0.5; y <= 5.5; y += 0.125) {
        for (let x = 0.5; x <= 3.5; x += 0.125) {
          const d = distanceToSkeleton(skeletonOf(a), [x, y]);
          if (d > best.d + 1e-6) best = { p: [x, y], d };
        }
      }
      const room = best.d * unit - w / 2 - 2;
      const h2 = room / 0.62;
      const first = strokes(skeletonOf(a), box, intent, main, w);
      if (h2 >= 13) {
        const cx = box.x + (best.p[0] / 4) * box.w;
        const cy = box.y + (best.p[1] / 6) * box.h;
        return first + strokes(skeletonOf(b), letterBox(cx, cy, h2), intent, detail, Math.max(1.5, weight(intent, h2)), false);
      }
      const small = letterBox(74, 72, 34);
      return first + strokes(skeletonOf(b), small, intent, background, weight(intent, 34) + 6, false) + strokes(skeletonOf(b), small, intent, detail, weight(intent, 34), false);
    },
  },
  {
    id: 'name-stacked',
    group: 'Le nom entier',
    label: 'Nom empilé',
    note: 'Un mot par ligne, chaque ligne justifiée à la même largeur : le mot court est plus haut.',
    at: [0.3, 0.55, 0.0, 0.8],
    draw: ({ name, intent, main }) => {
      const words = wordsOf(name);
      const width = 84;
      const gap = 0.18;
      let lines = words.map((word) => ({ word, h: width / (word.length * 0.72 + (word.length - 1) * gap * 0.72) }));
      const lineGap = 5;
      const total = lines.reduce((s, l) => s + l.h, 0) + lineGap * (lines.length - 1);
      const scale = Math.min(1, 84 / total);
      lines = lines.map((l) => ({ ...l, h: l.h * scale }));
      let y = 50 - (lines.reduce((s, l) => s + l.h, 0) + lineGap * scale * (lines.length - 1)) / 2;
      let drawn = '';
      for (const { word, h } of lines) {
        const w = h * 0.72;
        const advance = w * (1 + gap);
        let x = 50 - (word.length * advance - w * gap) / 2;
        for (const character of word) {
          drawn += strokes(skeletonOf(character), { x, y, w, h }, intent, main, Math.max(1.2, weight(intent, h) * 0.8));
          x += advance;
        }
        y += h + lineGap * scale;
      }
      return drawn;
    },
  },
  {
    id: 'name-banded',
    group: 'Le nom entier',
    label: 'Nom en bandeau',
    note: 'Un disque plein (organique) ou un carré (géométrique), traversé d’une bande qui porte le nom.',
    at: [0.25, 0.2, 0.2, 0.4],
    draw: ({ name, intent, main, background }) => {
      const characters = wordsOf(name).flatMap((word, rank) => (rank ? [' ', ...word] : word));
      const container = intent.organicGeometric < 0.5 ? CIRCLE : SQUARE(intent);
      const band = 24;
      const h = Math.min(16, 90 / (characters.length * 0.72 * 1.25));
      const w = h * 0.72;
      const advance = w * 1.25;
      let x = 50 - (characters.length * advance - w * 0.25) / 2;
      let letters = '';
      for (const character of characters) {
        if (character !== ' ') letters += strokes(skeletonOf(character), { x, y: 50 - h / 2, w, h }, intent, main, Math.max(1, weight(intent, h) * 0.8), false);
        x += advance;
      }
      return fill(container, main) + `<rect x="0" y="${50 - band / 2}" width="100" height="${band}" fill="${background}"/>` + letters;
    },
  },
  {
    id: 'name-cropped',
    group: 'Le nom entier',
    label: 'Nom coupé par le cadre',
    note: 'Les mots sur deux lignes, plus grands que le cadre : il n’en reste que le début.',
    at: [0.8, 0.85, 0.6, 0.7],
    draw: ({ name, intent, main }) => {
      let words = wordsOf(name);
      if (words.length === 1) words = [words[0]!.slice(0, Math.ceil(words[0]!.length / 2)), words[0]!.slice(Math.ceil(words[0]!.length / 2))];
      words = words.slice(0, 2);
      const h = 40;
      const w = h * 0.72;
      let drawn = '';
      words.forEach((word, line) => {
        let x = 12 - (line === 1 ? w * 0.5 : 0);
        for (const character of word) {
          drawn += strokes(skeletonOf(character), { x, y: 8 + line * (h + 8) + 2, w, h }, intent, main, weight(intent, h) * 1.3);
          x += w * 1.3;
        }
      });
      return clipped('<rect x="8" y="8" width="84" height="84"/>', drawn) + outline('<rect x="8" y="8" width="84" height="84"/>', main, 1);
    },
  },
  {
    id: 'image-grid',
    group: 'Formes de l’image',
    label: 'Masses de l’image en grille',
    note: 'L’image recadrée au carré, en grille de 5 à 9 cases selon l’énergie, chaque case dans sa masse de couleur ; le fond de l’image n’est pas dessiné.',
    at: [0.6, 0.85, 0.2, 0.95],
    draw: ({ pixels, intent, main, detail }) => {
      const size = Math.round(between(5, 9, intent.calmEnergetic));
      const { cluster, order } = masses(pixels, size);
      const step = 84 / size;
      let drawn = '';
      cluster.forEach((row, r) =>
        row.forEach((k, c) => {
          const colour = k === order[0] ? main : k === order[1] ? detail : null;
          if (colour) drawn += cell(8 + step * (c + 0.5), 8 + step * (r + 0.5), step * 0.92 + 0.3, intent, colour, c + 2 * r);
        }),
      );
      return drawn;
    },
  },
  {
    id: 'image-shapes',
    group: 'Formes de l’image',
    label: 'Masses de l’image simplifiées',
    note: 'Les deux ou trois plus grandes taches de couleur de l’image, chacune réduite à une ellipse (organique) ou un rectangle (géométrique) de même centre et même orientation.',
    at: [0.5, 0.8, 0.9, 0.1],
    draw: ({ pixels, intent, main, detail }) => {
      const size = 24;
      const { cluster, order } = masses(pixels, size);
      const shapes = order
        .flatMap((k, rank) => pieces(cluster, k).slice(0, 2).map((cells) => ({ cells, colour: rank === 0 ? main : detail })))
        .filter(({ cells }) => cells.length >= 6)
        .sort((p, q) => q.cells.length - p.cells.length)
        .slice(0, 3);
      const unit = 84 / size;
      return shapes
        .map(({ cells, colour }) => {
          const n = cells.length;
          const mx = cells.reduce((s, [, x]) => s + x, 0) / n;
          const my = cells.reduce((s, [y]) => s + y, 0) / n;
          const sxx = cells.reduce((s, [, x]) => s + (x - mx) ** 2, 0) / n + 1 / 12;
          const syy = cells.reduce((s, [y]) => s + (y - my) ** 2, 0) / n + 1 / 12;
          const sxy = cells.reduce((s, [y, x]) => s + (x - mx) * (y - my), 0) / n;
          const trace = sxx + syy;
          const root = Math.sqrt(((sxx - syy) / 2) ** 2 + sxy ** 2);
          const [l1, l2] = [trace / 2 + root, Math.max(0.05, trace / 2 - root)];
          const angle = (Math.atan2(2 * sxy, sxx - syy) / 2) * (180 / Math.PI);
          const cx = 8 + (mx + 0.5) * unit;
          const cy = 8 + (my + 0.5) * unit;
          const turn = `transform="rotate(${round(angle)} ${round(cx)} ${round(cy)})"`;
          if (intent.organicGeometric < 0.5) {
            return `<ellipse cx="${round(cx)}" cy="${round(cy)}" rx="${round(2 * Math.sqrt(l1) * unit)}" ry="${round(2 * Math.sqrt(l2) * unit)}" fill="${colour}" ${turn}/>`;
          }
          const [a, b] = [Math.sqrt(3 * l1) * unit, Math.sqrt(3 * l2) * unit];
          return `<rect x="${round(cx - a)}" y="${round(cy - b)}" width="${round(2 * a)}" height="${round(2 * b)}" fill="${colour}" ${turn}/>`;
        })
        .join('');
    },
  },
  {
    id: 'primitive-blocks',
    group: 'Primitives',
    label: 'Blocs de primitives',
    note: 'Une grille de 2 × 2 (calme) ou 3 × 3 (énergique) blocs : quarts de disque, demi-disques, disques, carrés, triangles, bandes, choisis par le nom ; plus de courbes en organique.',
    at: [0.7, 0.9, 0.3, 0.65],
    draw: ({ name, intent, main, detail }) => {
      const n = intent.calmEnergetic < 0.5 ? 2 : 3;
      const s = 84 / n;
      const kinds = intent.organicGeometric < 0.5 ? ['quarter', 'half', 'circle', 'quarter', 'ring', 'half'] : ['square', 'triangle', 'band', 'quarter', 'triangle', 'half'];
      const seed = hash(name);
      let drawn = '';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const i = r * n + c;
          const pick = hash(`${seed}:${i}`);
          const kind = kinds[pick % kinds.length]!;
          const angle = 90 * ((pick >>> 4) % 4);
          const colour = (r + c) % 2 === 0 ? main : detail;
          const [dx, dy] = [SHARES[i % 4]![1] * intent.structuredLoose * 3, SHARES[i % 4]![2] * intent.structuredLoose * 3];
          const x = 8 + c * s + dx;
          const y = 8 + r * s + dy;
          let shape = '';
          if (kind === 'quarter') shape = `<path d="M${x} ${y} L${x + s} ${y} A${s} ${s} 0 0 1 ${x} ${y + s} Z"/>`;
          if (kind === 'half') shape = `<path d="M${x} ${y + s} A${s / 2} ${s / 2} 0 0 1 ${x + s} ${y + s} Z"/>`;
          if (kind === 'circle') shape = `<circle cx="${x + s / 2}" cy="${y + s / 2}" r="${s / 2}"/>`;
          if (kind === 'ring') shape = `<circle cx="${x + s / 2}" cy="${y + s / 2}" r="${s * 0.34}" fill="none" stroke="${colour}" stroke-width="${s * 0.2}"/>`;
          if (kind === 'square') shape = `<rect x="${x}" y="${y}" width="${s}" height="${s}"/>`;
          if (kind === 'triangle') shape = `<path d="M${x} ${y} L${x + s} ${y} L${x} ${y + s} Z"/>`;
          if (kind === 'band') shape = [0.1, 0.4, 0.7].map((t) => `<rect x="${x}" y="${y + t * s}" width="${s}" height="${s * 0.2}"/>`).join('');
          drawn += `<g fill="${colour}" transform="rotate(${angle} ${x + s / 2} ${y + s / 2})">${shape}</g>`;
        }
      }
      return drawn;
    },
  },
  {
    id: 'primitive-arcs',
    group: 'Primitives',
    label: 'Arcs concentriques',
    note: 'Des quarts de disque emboîtés (organique) ou des carrés emboîtés (géométrique), de 3 à 6 selon l’énergie ; un second jeu dans le coin opposé quand l’intention est libre.',
    at: [0.3, 0.8, 0.5, 0.05],
    draw: ({ intent, main, detail, background }) => {
      const n = Math.round(between(3, 6, intent.calmEnergetic));
      const colours = [main, background, detail, background];
      const set = (ox: number, oy: number, size: number, flip: boolean) => {
        let drawn = '';
        for (let k = 0; k < n; k++) {
          const r = size * (1 - k / n);
          const colour = colours[k % colours.length]!;
          const sx = flip ? -1 : 1;
          if (intent.organicGeometric < 0.5) drawn += `<path d="M${ox} ${oy} L${ox} ${oy - r * sx} A${r} ${r} 0 0 ${flip ? 0 : 1} ${ox + r * sx} ${oy} Z" fill="${colour}"/>`;
          else drawn += `<rect x="${flip ? ox - r : ox}" y="${flip ? oy : oy - r}" width="${r}" height="${r}" fill="${colour}"/>`;
        }
        return drawn;
      };
      return intent.structuredLoose < 0.5 ? set(8, 92, 84, false) : set(8, 92, 60, false) + set(92, 8, 50, true);
    },
  },
  {
    id: 'gesture-mirror',
    group: 'Gestes sur la lettre',
    label: 'Miroir',
    note: 'L’initiale et son reflet, qui se touchent sur l’axe : une figure symétrique.',
    at: [0.3, 0.4, 0.0, 0.5],
    draw: ({ name, intent, main }) => {
      const [a] = initials(name);
      const h = 60;
      const w = h * 0.72;
      const half = strokes(skeletonOf(a), { x: 50 - w + weight(intent, h) / 2, y: 50 - h / 2, w, h }, intent, main, weight(intent, h));
      return half + `<g transform="translate(100 0) scale(-1 1)">${half}</g>`;
    },
  },
  {
    id: 'gesture-tiling',
    group: 'Gestes sur la lettre',
    label: 'Pavage',
    note: 'L’initiale en pixels, en 2 × 2 (calme) ou 3 × 3 (énergique), chaque tuile tournée d’un quart de tour de plus.',
    at: [0.6, 0.7, 0.0, 0.9],
    draw: ({ name, intent, main, detail }) => {
      const [a] = initials(name);
      const n = intent.calmEnergetic < 0.5 ? 2 : 3;
      const s = 88 / n;
      let drawn = '';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cx = 6 + s * (c + 0.5);
          const cy = 6 + s * (r + 0.5);
          drawn += `<g transform="rotate(${90 * ((r * n + c) % 4)} ${cx} ${cy})">${pixelLetter(a, letterBox(cx, cy, s * 0.9), intent, (r + c) % 2 ? detail : main)}</g>`;
        }
      }
      return drawn;
    },
  },
  {
    id: 'gesture-arms',
    group: 'Gestes sur la lettre',
    label: 'Rotation à n bras',
    note: 'L’initiale, pieds vers le centre, répétée de 3 (calme) à 8 fois (énergique).',
    at: [0.9, 0.7, 0.4, 0.5],
    draw: ({ name, intent, main }) => {
      const [a] = initials(name);
      const n = Math.round(between(3, 8, intent.calmEnergetic));
      const h = 42;
      const arm = strokes(skeletonOf(a), letterBox(50, 50 - 5 - h / 2, h), intent, main, weight(intent, h));
      return Array.from({ length: n }, (_, k) => `<g transform="rotate(${round((360 / n) * k)} 50 50)">${arm}</g>`).join('');
    },
  },
  {
    id: 'gesture-shrinking',
    group: 'Gestes sur la lettre',
    label: 'Échelles décroissantes',
    note: 'L’initiale répétée quatre fois, chaque copie aux deux tiers de la précédente, dans le même coin (structuré) ou en spirale (libre).',
    at: [0.6, 0.6, 0.8, 0.5],
    draw: ({ name, intent, main, detail, background }) => {
      const [a] = initials(name);
      let drawn = '';
      let box: Box = { x: 22, y: 10, w: 80 * 0.72, h: 80 };
      for (let k = 0; k < 4; k++) {
        const w = Math.max(1.4, weight(intent, box.h));
        if (k > 0) drawn += strokes(skeletonOf(a), box, intent, background, w + 5, false);
        drawn += strokes(skeletonOf(a), box, intent, k % 2 ? detail : main, w, false);
        const next = { w: box.w * 0.62, h: box.h * 0.62 };
        const corner = intent.structuredLoose < 0.5 ? 0 : k % 4;
        const positions = [
          { x: box.x, y: box.y + box.h - next.h },
          { x: box.x + box.w - next.w, y: box.y + box.h - next.h },
          { x: box.x + box.w - next.w, y: box.y },
          { x: box.x, y: box.y },
        ];
        box = { ...positions[corner]!, ...next };
      }
      return drawn;
    },
  },
  {
    id: 'gesture-counter',
    group: 'Gestes sur la lettre',
    label: 'Contreforme',
    note: 'Un champ de points (organique) ou de carrés (géométrique) ; l’initiale se lit dans les vides.',
    at: [0.4, 0.9, 0.2, 0.85],
    draw: ({ name, intent, main }) => {
      const [a] = initials(name);
      const { columns, rows, lit } = litCells(skeletonOf(a), 0.5, 0.5, [-2, -1], [6, 7]);
      const step = 84 / Math.max(columns, rows);
      const size = step * between(0.55, 0.9, intent.calmEnergetic);
      let drawn = '';
      lit.forEach((row, r) =>
        row.forEach((on, c) => {
          if (!on) drawn += cell(50 + step * (c - (columns - 1) / 2), 50 + step * (r - (rows - 1) / 2), size, { ...intent, structuredLoose: intent.structuredLoose * 0.3 }, main, c + 2 * r);
        }),
      );
      return drawn;
    },
  },
  {
    id: 'gesture-crop',
    group: 'Gestes sur la lettre',
    label: 'Recadrage',
    note: 'L’initiale très agrandie, coupée par un cercle ou un carré, centrée sur l’endroit où elle a le plus d’encre.',
    at: [0.8, 0.9, 0.9, 0.5],
    draw: ({ name, intent, main }) => {
      const [a] = initials(name);
      const skeleton = skeletonOf(a);
      // The vertex of the skeleton with the most ink around it.
      let best: { p: Point; ink: number } = { p: [2, 3], ink: -1 };
      for (const stroke of skeleton) {
        for (const p of stroke) {
          let ink = 0;
          for (let y = -1.6; y <= 1.6; y += 0.2) for (let x = -1.6; x <= 1.6; x += 0.2) if (distanceToSkeleton(skeleton, [p[0] + x, p[1] + y]) < 0.25) ink++;
          if (ink > best.ink) best = { p, ink };
        }
      }
      const h = 160;
      const box = { x: 50 - (best.p[0] / 4) * h * 0.72, y: 50 - (best.p[1] / 6) * h, w: h * 0.72, h };
      const frame = intent.organicGeometric < 0.5 ? CIRCLE : SQUARE(intent);
      return clipped(frame, strokes(skeleton, box, intent, main, weight(intent, h) * 0.8)) + outline(frame, main, 1.2);
    },
  },
  {
    id: 'gesture-container',
    group: 'Gestes sur la lettre',
    label: 'Contenants',
    note: 'L’initiale découpée dans un contenant : écu (classique et géométrique), arche (classique et organique), cercle (moderne) ; un filet intérieur quand l’intention est classique.',
    at: [0.15, 0.0, 0.2, 0.4],
    draw: ({ name, intent, main, background }) => {
      const [a] = initials(name);
      const shape = intent.classicModern >= 0.5 ? CIRCLE : intent.organicGeometric < 0.5 ? ARCH : SHIELD;
      const cy = shape === ARCH ? 60 : shape === SHIELD ? 47 : 50;
      const h = 46;
      const inner = intent.classicModern < 0.5 ? outline(shape, background, 1.2, 0.86) : '';
      return fill(shape, main) + inner + strokes(skeletonOf(a), letterBox(50, cy, h), intent, background, weight(intent, h));
    },
  },
  {
    id: 'gesture-hatched',
    group: 'Gestes sur la lettre',
    label: 'Hachures',
    note: 'Un contenant rempli de hachures (horizontales si structuré, obliques si libre, plus serrées si énergique), l’initiale pleine par-dessus, détourée.',
    at: [0.5, 0.25, 0.6, 0.6],
    draw: ({ name, intent, main, background }) => {
      const [a] = initials(name);
      const frame = intent.organicGeometric < 0.5 ? CIRCLE : SQUARE(intent);
      const gap = between(5, 3, intent.calmEnergetic);
      const angle = intent.structuredLoose < 0.5 ? 0 : -45;
      let lines = '';
      for (let y = -50; y <= 150; y += gap) lines += `<line x1="-50" y1="${round(y)}" x2="150" y2="${round(y)}" stroke="${main}" stroke-width="${round(gap * 0.35)}"/>`;
      const h = 56;
      const w = weight(intent, h) + 2;
      const box = letterBox(50, 50, h);
      return (
        clipped(frame, `<g transform="rotate(${angle} 50 50)">${lines}</g>`) +
        outline(frame, main, 1.2) +
        strokes(skeletonOf(a), box, intent, background, w + 7) +
        strokes(skeletonOf(a), box, intent, main, w)
      );
    },
  },
];

export const GROUPS: Group[] = ['Monogramme', 'Le nom entier', 'Formes de l’image', 'Primitives', 'Gestes sur la lettre'];

/** Draft rule: the four families nearest to the intent, at most one per group. */
export function chosenFamilies(intent: Intent): Family[] {
  const position = [intent.calmEnergetic, intent.classicModern, intent.structuredLoose, intent.organicGeometric];
  const ranked = [...FAMILIES].sort((p, q) => dist(p.at) - dist(q.at));
  function dist(at: number[]) {
    return at.reduce((s, v, i) => s + (v - position[i]!) ** 2, 0);
  }
  const chosen: Family[] = [];
  for (const family of ranked) {
    if (chosen.length === 4) break;
    if (!chosen.some((c) => c.group === family.group)) chosen.push(family);
  }
  return chosen;
}


// ───────────────────────────── second versions, after the verdict of 2026-12-11 ─────────────────────────────

/** Where a horizontal line at height y crosses a skeleton, in grid units. */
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
/** The height of a skeleton's own horizontal bar, a stroke of two points at the same height away from its top and foot. */
const barHeight = (skeleton: readonly Stroke[]) => skeleton.find((st) => st.length === 2 && st[0]![1] === st[1]![1] && st[0]![1] > 0 && st[0]![1] < 6)?.[0]![1];

const REWORKED: Record<string, { note: string; draw: Family['draw'] }> = {
  'monogram-joined': {
    note: 'v2 · Les deux initiales se chevauchent d’un trait et partagent une seule barre, à la hauteur de la barre de la seconde (ou de la première) ; trait plafonné pour les intentions énergiques.',
    draw: ({ name, intent, main }) => {
      const [a, b] = initials(name);
      const [sa, sb] = [skeletonOf(a), skeletonOf(b)];
      const y = barHeight(sb) ?? barHeight(sa) ?? 3;
      const withoutBar = (sk: readonly Stroke[]) => sk.filter((st) => !(st.length === 2 && st[0]![1] === st[1]![1] && Math.abs(st[0]![1] - y) <= 1.5));
      const h = 58;
      const w = h * 0.72;
      const width = Math.min(weight(intent, h), 7.5);
      const boxA = { x: 50 - w + width / 2, y: 50 - h / 2, w, h };
      const boxB = { x: 50 - width / 2, y: 50 - h / 2, w, h };
      const from = boxA.x + (Math.min(...crossings(sa, y), 4) / 4) * w;
      const to = boxB.x + (Math.max(...crossings(sb, y), 0) / 4) * w;
      const barY = boxA.y + (y / 6) * h;
      const still = { ...intent, structuredLoose: 0 };
      return (
        strokes(withoutBar(sa), boxA, still, main, width) +
        strokes(withoutBar(sb), boxB, still, main, width) +
        `<path d="M${round(from)} ${round(barY)} L${round(to)} ${round(barY)}" stroke="${main}" stroke-width="${round(width)}" stroke-linecap="${intent.organicGeometric < 0.5 ? 'round' : 'square'}"/>`
      );
    },
  },
  'monogram-nested': {
    note: 'v2 · Une seule couleur. La seconde initiale, d’au moins un tiers de la hauteur, posée dans le plus grand creux de la première et détourée du fond où elle la touche.',
    draw: ({ name, intent, main, background }) => {
      const [a, b] = initials(name);
      const h = 76;
      const box = letterBox(50, 50, h);
      const w = weight(intent, h);
      let best: { p: Point; d: number } = { p: [2, 3], d: 0 };
      for (let y = 0.5; y <= 5.5; y += 0.125) {
        for (let x = 0.5; x <= 3.5; x += 0.125) {
          const d = distanceToSkeleton(skeletonOf(a), [x, y]);
          if (d > best.d + 1e-6) best = { p: [x, y], d };
        }
      }
      const h2 = Math.max(28, Math.min(42, (best.d * (h / 6) - w / 2) / 0.5));
      const small = letterBox(box.x + (best.p[0] / 4) * box.w, box.y + (best.p[1] / 6) * box.h, h2);
      const w2 = weight(intent, h2) * 1.2;
      const still = { ...intent, structuredLoose: 0 };
      return strokes(skeletonOf(a), box, still, main, w) + strokes(skeletonOf(b), small, still, background, w2 + 5) + strokes(skeletonOf(b), small, still, main, w2);
    },
  },
  'image-grid': {
    note: 'v2 · Comme la première colonne qui marchait : grille de 5 (calme) ou 6 (énergique) cases, aucun décalage ; des disques en organique, des carrés en géométrique.',
    draw: ({ pixels, intent, main, detail }) => {
      const size = intent.calmEnergetic < 0.5 ? 5 : 6;
      const { cluster, order } = masses(pixels, size);
      const step = 84 / size;
      const still = { ...intent, structuredLoose: 0, organicGeometric: intent.organicGeometric < 0.5 ? 0 : 1 };
      const share = between(0.78, 0.94, intent.calmEnergetic);
      let drawn = '';
      cluster.forEach((row, r) =>
        row.forEach((k, c) => {
          const colour = k === order[0] ? main : k === order[1] ? detail : null;
          if (colour) drawn += cell(8 + step * (c + 0.5), 8 + step * (r + 0.5), step * share, still, colour, 0);
        }),
      );
      return drawn;
    },
  },
  'image-shapes': {
    note: 'v2 · Plus d’ellipses : la silhouette du sujet de l’image (tout ce qui n’est pas son fond, d’un seul tenant), en pastilles fondues (organique) ou en pixels (géométrique), sa seconde couleur dedans.',
    draw: ({ pixels, intent, main, detail }) => {
      const size = 18;
      const { cluster, ground, order } = masses(pixels, size);
      const figure = cluster.map((row) => row.map((k) => (k === ground ? 0 : 1)));
      const [piece] = pieces(figure, 1);
      if (!piece) return '';
      const unit = 84 / size;
      const organic = intent.organicGeometric < 0.5;
      const dot = (r: number, c: number, colour: string, scale: number) =>
        organic
          ? `<circle cx="${round(8 + unit * (c + 0.5))}" cy="${round(8 + unit * (r + 0.5))}" r="${round(unit * 0.72 * scale)}" fill="${colour}"/>`
          : `<rect x="${round(8 + unit * c - 0.15)}" y="${round(8 + unit * r - 0.15)}" width="${round(unit + 0.3)}" height="${round(unit + 0.3)}" fill="${colour}"/>`;
      const inner = piece.filter(([r, c]) => cluster[r]![c] === order[1]);
      return piece.map(([r, c]) => dot(r, c, main, 1)).join('') + inner.map(([r, c]) => dot(r, c, detail, organic ? 0.75 : 1)).join('');
    },
  },
  'primitive-blocks': {
    note: 'v2 · Toujours 2 × 2 blocs, de grandes formes seulement ; calme : un bloc laissé vide, trois formes ; énergique : quatre.',
    draw: ({ name, intent, main, detail }) => {
      const s = 42;
      const kinds = intent.organicGeometric < 0.5 ? ['quarter', 'half', 'circle', 'quarter'] : ['square', 'triangle', 'quarter', 'triangle'];
      const seed = hash(name);
      const empty = intent.calmEnergetic < 0.5 ? seed % 4 : -1;
      let drawn = '';
      for (let i = 0; i < 4; i++) {
        if (i === empty) continue;
        const [r, c] = [Math.floor(i / 2), i % 2];
        const pick = hash(`${seed}:${i}`);
        const kind = kinds[pick % kinds.length]!;
        const angle = 90 * ((pick >>> 4) % 4);
        const colour = (r + c) % 2 === 0 ? main : detail;
        const [x, y] = [8 + c * s, 8 + r * s];
        let shape = '';
        if (kind === 'quarter') shape = `<path d="M${x} ${y} L${x + s} ${y} A${s} ${s} 0 0 1 ${x} ${y + s} Z"/>`;
        if (kind === 'half') shape = `<path d="M${x} ${y + s} A${s / 2} ${s / 2} 0 0 1 ${x + s} ${y + s} Z"/>`;
        if (kind === 'circle') shape = `<circle cx="${x + s / 2}" cy="${y + s / 2}" r="${s / 2}"/>`;
        if (kind === 'square') shape = `<rect x="${x}" y="${y}" width="${s}" height="${s}"/>`;
        if (kind === 'triangle') shape = `<path d="M${x} ${y} L${x + s} ${y} L${x} ${y + s} Z"/>`;
        drawn += `<g fill="${colour}" transform="rotate(${angle} ${x + s / 2} ${y + s / 2})">${shape}</g>`;
      }
      return drawn;
    },
  },
  'gesture-shrinking': {
    note: 'v2 · Quatre copies (calme) ou trois (énergique), sans décalage : emboîtées dans un coin si structuré, en file décroissante sur une même ligne de pied si libre.',
    draw: ({ name, intent, main, detail, background }) => {
      const [a] = initials(name);
      const copies = intent.calmEnergetic < 0.5 ? 4 : 3;
      const still = { ...intent, structuredLoose: 0 };
      let drawn = '';
      if (intent.structuredLoose < 0.5) {
        let box: Box = { x: 22, y: 10, w: 80 * 0.72, h: 80 };
        for (let k = 0; k < copies; k++) {
          const w = Math.max(1.4, weight(intent, box.h));
          if (k > 0) drawn += strokes(skeletonOf(a), box, still, background, w + 4);
          drawn += strokes(skeletonOf(a), box, still, k % 2 ? detail : main, w);
          box = { x: box.x, y: box.y + box.h * 0.38, w: box.w * 0.62, h: box.h * 0.62 };
        }
        return drawn;
      }
      const heights = Array.from({ length: copies }, (_, k) => 0.62 ** k);
      const gap = 0.18;
      const total = heights.reduce((sum, h) => sum + h * 0.72, 0) + gap * (copies - 1) * 0.72 * heights[1]!;
      const unit = Math.min(84 / total, 70);
      let x = 50 - (total * unit) / 2;
      const foot = 50 + (unit * 0.62) / 2 + unit * 0.19;
      heights.forEach((share, k) => {
        const h = share * unit;
        drawn += strokes(skeletonOf(a), { x, y: foot - h, w: h * 0.72, h }, still, k % 2 ? detail : main, Math.max(1.4, weight(intent, h)));
        x += h * 0.72 + gap * 0.72 * heights[1]! * unit;
      });
      return drawn;
    },
  },
};
for (const family of FAMILIES) {
  const second = REWORKED[family.id];
  if (second) Object.assign(family, second);
}
export const REWORKED_IDS = Object.keys(REWORKED);

// ───────────────────────────── shrinking scales, structured: variants to choose from ─────────────────────────────

/** How much a copy at a given place, in the parent's grid units, runs into the parent's strokes: the mean clearance of its points, capped at one unit. */
function clearance(skeleton: readonly Stroke[], ox: number, oy: number, scale: number): number {
  let sum = 0;
  let n = 0;
  for (const stroke of skeleton) {
    for (let rank = 1; rank < stroke.length; rank++) {
      const [[ax, ay], [bx, by]] = [stroke[rank - 1]!, stroke[rank]!];
      for (let k = 0; k <= 8; k++) {
        sum += Math.min(1, distanceToSkeleton(skeleton, [ox + scale * (ax + ((bx - ax) * k) / 8), oy + scale * (ay + ((by - ay) * k) / 8)]));
        n++;
      }
    }
  }
  return sum / n;
}

function nested(context: Context, place: 'corner' | 'clearest' | 'centred', halo: boolean): string {
  const { name, intent, main, detail, background } = context;
  const [a] = initials(name);
  const skeleton = skeletonOf(a);
  const copies = intent.calmEnergetic < 0.5 ? 4 : 3;
  const still = { ...intent, structuredLoose: 0 };
  const scale = 0.62;
  // Where the next copy sits in its parent, as offsets in grid units of the parent.
  const spots: [number, number][] = [
    [0, 6 * (1 - scale)],
    [4 * (1 - scale), 6 * (1 - scale)],
    [0, 0],
    [4 * (1 - scale), 0],
    [2 * (1 - scale), 6 * (1 - scale)],
    [4 * (1 - scale), 3 * (1 - scale)],
    [0, 3 * (1 - scale)],
  ];
  const spot =
    place === 'corner' ? spots[0]! : place === 'centred' ? spots[4]! : spots.reduce((best, s) => (clearance(skeleton, ...s, scale) > clearance(skeleton, ...best, scale) + 1e-6 ? s : best), spots[0]!);
  let box: Box = { x: 50 - 80 * 0.36, y: 10, w: 80 * 0.72, h: 80 };
  let drawn = '';
  for (let k = 0; k < copies; k++) {
    const w = Math.max(1.4, weight(intent, box.h));
    if (k > 0 && halo) drawn += strokes(skeleton, box, still, background, w + 4);
    drawn += strokes(skeleton, box, still, halo && k % 2 ? detail : main, w);
    box = { x: box.x + (spot[0] / 4) * box.w, y: box.y + (spot[1] / 6) * box.h, w: box.w * scale, h: box.h * scale };
  }
  return drawn;
}

/** Variants of the structured arrangement, shown side by side in the view ?family=shrinking-variants. */
export const SHRINKING_VARIANTS: Family[] = [
  { id: 'shrinking-a', note: 'A · actuelle : emboîtées dans le coin en bas à gauche, détourées, deux couleurs.', draw: (c) => nested(c, 'corner', true) },
  { id: 'shrinking-b', note: 'B · chaque copie là où elle touche le moins la précédente (le creux entre les branches pour un K), détourées, deux couleurs.', draw: (c) => nested(c, 'clearest', true) },
  { id: 'shrinking-c', note: 'C · comme B, mais une seule couleur et sans détourage : les copies se superposent.', draw: (c) => nested(c, 'clearest', false) },
  { id: 'shrinking-d', note: 'D · emboîtées au centre, sur la ligne de pied, détourées, deux couleurs.', draw: (c) => nested(c, 'centred', true) },
].map((v) => ({ ...v, group: 'Gestes sur la lettre' as Group, label: `Échelles décroissantes, structuré, variante ${v.id.at(-1)!.toUpperCase()}`, at: [0, 0, 0, 0] as [number, number, number, number], variant: true }));

/** The families the author kept on 2026-12-11 (REPORT.md). */
export const KEPT = [
  'monogram-interlaced',
  'name-stacked',
  'name-banded',
  'primitive-arcs',
  'gesture-mirror',
  'gesture-tiling',
  'gesture-arms',
  'gesture-counter',
  'gesture-crop',
  'gesture-container',
  'gesture-hatched',
];

/**
 * Draft rule "one role per axis", among the kept families. Classic–modern chooses what is drawn:
 * a legible letter or name (0) or a form in which the letter is no longer read (1). Structured–loose
 * chooses the composition: symmetric and regular (0) or off-centre (1). Organic–geometric and
 * calm–energetic only tune the family chosen. The four families nearest on these two axes are kept.
 */
export const AXIS_RULE: Record<string, [drawn: number, composition: number]> = {
  'monogram-interlaced': [0, 0.8],
  'gesture-container': [0, 0],
  'name-banded': [0.2, 0],
  'name-stacked': [0.3, 0],
  'gesture-hatched': [0.2, 0.5],
  'gesture-mirror': [0.4, 0],
  'gesture-counter': [0.8, 0.2],
  'gesture-tiling': [0.9, 0.1],
  'gesture-arms': [0.8, 0.3],
  'gesture-crop': [1, 1],
  'primitive-arcs': [1, 0.7],
  // Second versions, still waiting for the author's verdict.
  'monogram-joined': [0.1, 0.1],
  'monogram-nested': [0.1, 0.3],
  'image-grid': [0.9, 0.1],
  'image-shapes': [1, 0.9],
  'primitive-blocks': [1, 0.4],
  'gesture-shrinking': [0.5, 0.6],
};

/** What is compared: the families kept at the first verdict and the second versions kept at the second (image-grid and image-shapes dropped). */
export const CANDIDATES = [...KEPT, 'monogram-joined', 'monogram-nested', 'primitive-blocks', 'gesture-shrinking'];

export function axisRule(intent: Intent): string[] {
  const distance = (id: string) => {
    const [drawn, composition] = AXIS_RULE[id]!;
    return Math.abs(drawn - intent.classicModern) + Math.abs(composition - intent.structuredLoose);
  };
  return [...CANDIDATES].sort((p, q) => distance(p) - distance(q)).slice(0, 4);
}

/** The colours a mark is drawn in, as the page and the ranking script both take them from a palette. */
export function markColours(palette: Palette): Pick<Context, 'main' | 'detail' | 'background'> {
  const role = (['primary', 'secondary', 'accent'] as const).find((r) => palette[r].pairedWith === 'background' && palette[r].contrast >= 3) ?? 'text';
  return { main: palette[role].colour, detail: palette[role === 'accent' ? 'secondary' : 'accent'].colour, background: palette.background.colour };
}
