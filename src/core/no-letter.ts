/**
 * The families that need no letter (#37), as the author kept them in the prototype of #34:
 * - Concentric arcs: quarter discs nested in a corner (organic) or squares (geometric), more of
 *   them as the intent is energetic, a second set in the opposite corner when it is loose.
 * - Blocks of primitives: always 2 × 2 large shapes, one block left empty when calm; the shapes
 *   are chosen from the brand name, without chance: the same name always gives the same blocks.
 * - Containers: the initial cut out of a shield, an arch or a circle, each a variant and a
 *   candidate of its own; a name with no drawable character has one empty container instead.
 * They are what a brand name with no drawable character keeps.
 *
 * Calm–energetic sets the number of elements and the weight, organic–geometric the shapes and
 * the rounding, structured–loose the arcs' arrangement; classic–modern changes nothing (spec #35:
 * the prototype's choice of container by classic–modern became one variant for each container).
 */
import { between, type Intent } from './intent.ts';
import {
  CIRCLE_FRAME,
  characterBox,
  drawStrokes,
  numberFrom,
  round,
  strokeWeight,
  type MarkColours,
} from './mark-strokes.ts';
import { SKELETONS } from './skeletons.ts';

type NoLetterColours = MarkColours;

/** One candidate of these families: its family, its variant, and its drawing. */
export interface NoLetterMark {
  family: 'concentric-arcs' | 'blocks-of-primitives' | 'containers';
  variant: string | null;
  drawing: string;
}

/** Arcs: from a calm intent to an energetic one, how many are nested. */
const CALM_ARCS = 3;
const ENERGETIC_ARCS = 6;
/** Arcs: their corner and size, and when loose, the smaller set's and the second set's in the opposite corner. */
const ARCS = { corner: [8, 92], size: 84, looseSize: 60, opposite: [92, 8], oppositeSize: 50 } as const;
/** Blocks: the side of a block, in a grid of two by two from the margin. */
const BLOCK = 42;
const MARGIN = 8;
/** Containers: their shapes in the square, and the height of the initial cut out of them, centred where the shape is widest. */
const CONTAINERS = {
  shield: { shape: '<path d="M14 8 L86 8 L86 48 Q86 80 50 95 Q14 80 14 48 Z"', centreY: 47 },
  arch: { shape: '<path d="M18 92 L18 42 A32 32 0 0 1 82 42 L82 92 Z"', centreY: 60 },
  circle: { shape: CIRCLE_FRAME, centreY: 50 },
} as const;
const CONTAINER_INITIAL_HEIGHT = 46;
/** Blocks: how many there are, and the bits of a block's number that turn it, a quarter at a time. */
const BLOCKS = 4;
const TURN_BITS = 4;

/** The marks of these families for a brand name, given its initial when it has a drawable one. */
export function drawNoLetter(
  brandName: string,
  initial: string | null,
  intent: Intent,
  colours: NoLetterColours,
): NoLetterMark[] {
  return [
    { family: 'concentric-arcs', variant: null, drawing: arcs(intent, colours) },
    { family: 'blocks-of-primitives', variant: null, drawing: blocks(brandName, intent, colours) },
    ...(initial
      ? (Object.keys(CONTAINERS) as (keyof typeof CONTAINERS)[]).map((shape) => ({
          family: 'containers' as const,
          variant: shape,
          drawing: container(shape, initial, intent, colours),
        }))
      : [
          {
            family: 'containers' as const,
            variant: 'empty',
            drawing: `${CONTAINERS.circle.shape} fill="${colours.main}"/>`,
          },
        ]),
  ];
}

/** Concentric arcs: nested quarter discs or squares in the lower-left corner, in turn the main colour, the background, the detail. */
function arcs(intent: Intent, { main, detail, background }: NoLetterColours): string {
  const count = Math.round(between(CALM_ARCS, ENERGETIC_ARCS, intent.calmEnergetic));
  const colours = [main, background, detail, background];
  const organic = intent.organicGeometric < 0.5;
  const set = (x: number, y: number, size: number, flipped: boolean) => {
    let drawn = '';
    for (let rank = 0; rank < count; rank++) {
      const radius = round(size * (1 - rank / count));
      const colour = colours[rank % colours.length]!;
      const towards = flipped ? -1 : 1;
      drawn += organic
        ? `<path d="M${x} ${y} L${x} ${round(y - radius * towards)} A${radius} ${radius} 0 0 ${flipped ? 0 : 1} ${round(x + radius * towards)} ${y} Z" fill="${colour}"/>`
        : `<rect x="${flipped ? round(x - radius) : x}" y="${flipped ? y : round(y - radius)}" width="${radius}" height="${radius}" fill="${colour}"/>`;
    }
    return drawn;
  };
  const [x, y] = ARCS.corner;
  const [oppositeX, oppositeY] = ARCS.opposite;
  return intent.structuredLoose < 0.5
    ? set(x, y, ARCS.size, false)
    : set(x, y, ARCS.looseSize, false) + set(oppositeX, oppositeY, ARCS.oppositeSize, true);
}

/** Blocks of primitives: four large shapes in a square of two by two, chosen and turned from the brand name; when calm, one block left empty. */
function blocks(brandName: string, intent: Intent, { main, detail }: NoLetterColours): string {
  const kinds =
    intent.organicGeometric < 0.5
      ? (['quarter', 'half', 'circle', 'quarter'] as const)
      : (['square', 'triangle', 'quarter', 'triangle'] as const);
  const seed = numberFrom(brandName);
  const empty = intent.calmEnergetic < 0.5 ? seed % BLOCKS : -1;
  let drawn = '';
  for (let block = 0; block < BLOCKS; block++) {
    if (block === empty) continue;
    const [row, column] = [Math.floor(block / 2), block % 2];
    const pick = numberFrom(`${seed}:${block}`);
    const kind = kinds[pick % kinds.length]!;
    const angle = 90 * ((pick >>> TURN_BITS) % 4);
    const colour = (row + column) % 2 === 0 ? main : detail;
    const [x, y] = [MARGIN + column * BLOCK, MARGIN + row * BLOCK];
    const shape = {
      quarter: `<path d="M${x} ${y} L${x + BLOCK} ${y} A${BLOCK} ${BLOCK} 0 0 1 ${x} ${y + BLOCK} Z"/>`,
      half: `<path d="M${x} ${y + BLOCK} A${BLOCK / 2} ${BLOCK / 2} 0 0 1 ${x + BLOCK} ${y + BLOCK} Z"/>`,
      circle: `<circle cx="${x + BLOCK / 2}" cy="${y + BLOCK / 2}" r="${BLOCK / 2}"/>`,
      square: `<rect x="${x}" y="${y}" width="${BLOCK}" height="${BLOCK}"/>`,
      triangle: `<path d="M${x} ${y} L${x + BLOCK} ${y} L${x} ${y + BLOCK} Z"/>`,
    }[kind];
    drawn += `<g fill="${colour}" transform="rotate(${angle} ${x + BLOCK / 2} ${y + BLOCK / 2})">${shape}</g>`;
  }
  return drawn;
}

/** A container filled in the main colour, the initial cut out of it in the background colour. */
function container(
  shape: keyof typeof CONTAINERS,
  initial: string,
  intent: Intent,
  { main, background }: NoLetterColours,
): string {
  const { shape: drawn, centreY } = CONTAINERS[shape];
  const weight = strokeWeight(intent, CONTAINER_INITIAL_HEIGHT);
  const still = { ...intent, structuredLoose: 0 };
  return (
    `${drawn} fill="${main}"/>` +
    drawStrokes(SKELETONS[initial]!, characterBox(50, centreY, CONTAINER_INITIAL_HEIGHT), still, background, weight)
  );
}
