/**
 * The families that set the whole brand name (#37), as the author kept them in the prototype of
 * #34: a mark that holds the name, and so is the logo on its own.
 * - Name stacked: one word a line, each line drawn to the same width, so a short word is taller;
 *   a line of one character no taller than a line of two (the author's review of 2026-12-13).
 * - Name in a band: a filled disc (organic) or square (geometric), crossed by a band of the
 *   background that carries the name.
 *
 * Neither ever cuts or abbreviates a name: beyond its length limit, or for a name holding a
 * character the skeletons cannot draw, a family is left out. Working
 * limits, to be judged on the contact sheet: three words stacked, whatever their length (the
 * author's choice of 2026-12-13); twelve drawn characters in a band.
 *
 * Calm–energetic sets the weight and organic–geometric the rounding, and the band's container;
 * classic–modern changes nothing; the letters stay still, as in the prototype.
 */
import type { Intent } from './intent.ts';
import {
  CHARACTER_WIDTH,
  CIRCLE_FRAME,
  drawStrokes,
  squareFrame,
  stillIntent,
  strokeWeight,
  type Box,
  type MarkColours,
} from './mark-strokes.ts';
import { drawableCharacters, SKELETONS } from './skeletons.ts';

export const WHOLE_NAME_FAMILIES = ['name-stacked', 'name-in-band'] as const;

export type WholeNameFamily = (typeof WHOLE_NAME_FAMILIES)[number];

/** The colours a whole name is drawn in: the one it is read by, and the background. */
type WholeNameColours = Pick<MarkColours, 'main' | 'background'>;

/** The most words a stacked name holds, and the most drawn characters a band holds. Working values. */
const STACKED_MOST_WORDS = 3;
const BAND_MOST_CHARACTERS = 12;
/** The space between two letters, as a share of their width. */
const LETTER_GAP = 0.18;
/** Stacked: the width every line is drawn to, the most height the lines take together, and the space between two lines. */
const STACKED_WIDTH = 84;
const STACKED_HEIGHT = 84;
const STACKED_LINE_GAP = 5;
/** In a band: the height of the band, the most height of a letter, the width the name may take, and the space between letters. */
const BAND_HEIGHT = 24;
const BAND_LETTER_HEIGHT = 16;
const BAND_NAME_WIDTH = 90;
const BAND_LETTER_GAP = 0.25;
/** The weight of the letters, lighter than a character's alone would be, and the least it may be. */
const LETTER_WEIGHT = 0.8;
const LEAST_WEIGHT = { stacked: 1.2, band: 1 };

/** Whether the skeletons draw every character of a name: spaces part its words, and an accent is drawn as its plain letter. */
function drawsWhole(brandName: string): boolean {
  const written = [...brandName.normalize('NFKD').replace(/\p{M}|\s/gu, '')];
  return drawableCharacters(brandName).length === written.length;
}

/** The words of a name as the skeletons draw them; a word with no drawable character is no word. */
function wordsOf(brandName: string): string[][] {
  return brandName
    .split(/\s+/)
    .map(drawableCharacters)
    .filter((word) => word.length > 0);
}

/** The whole-name marks of a brand name, each the inside of a square SVG 100 units wide; one the name is too long for, or has no character for, is left out. */
export function drawWholeName(
  brandName: string,
  intent: Intent,
  colours: WholeNameColours,
): Partial<Record<WholeNameFamily, string>> {
  const words = wordsOf(brandName);
  // The mark is the logo on its own: a name it would draw without one of its characters would be cut.
  if (words.length === 0 || !drawsWhole(brandName)) return {};
  const still = stillIntent(intent);
  const characters = words.flat().length;
  return {
    ...(words.length <= STACKED_MOST_WORDS && { 'name-stacked': stacked(words, still, colours) }),
    ...(characters <= BAND_MOST_CHARACTERS && { 'name-in-band': inBand(words, still, colours) }),
  };
}

/** The weight of the strokes of letters of a given height. */
const weightAt = (intent: Intent, height: number, least: number) =>
  Math.max(least, strokeWeight(intent, height) * LETTER_WEIGHT);

/** A word drawn letter by letter from a point, in letters of a height, the space between them a share of their width. */
function drawWord(
  word: readonly string[],
  x: number,
  y: number,
  height: number,
  gap: number,
  intent: Intent,
  colour: string,
  least: number,
): string {
  const width = height * CHARACTER_WIDTH;
  return word
    .map((character, rank) => {
      const box: Box = { x: x + rank * width * (1 + gap), y, width, height };
      return drawStrokes(SKELETONS[character]!, box, intent, colour, weightAt(intent, height, least));
    })
    .join('');
}

/** The width of a word in letters of a height. */
const wordWidth = (length: number, height: number, gap: number) =>
  height * CHARACTER_WIDTH * (length + (length - 1) * gap);

/** Name stacked: a word a line, each line as wide as the others; lines too tall together are all made smaller alike. */
function stacked(words: string[][], intent: Intent, { main }: WholeNameColours): string {
  // A line of one character is drawn as tall as a line of two, no taller: drawn to the full width it would dwarf the other words.
  const heights = words.map((word) => STACKED_WIDTH / wordWidth(Math.max(word.length, 2), 1, LETTER_GAP));
  const total = heights.reduce((sum, height) => sum + height, 0) + STACKED_LINE_GAP * (words.length - 1);
  const scale = Math.min(1, STACKED_HEIGHT / total);
  let y = 50 - (total * scale) / 2;
  return words
    .map((word, line) => {
      const height = heights[line]! * scale;
      const x = 50 - wordWidth(word.length, height, LETTER_GAP) / 2;
      const drawn = drawWord(word, x, y, height, LETTER_GAP, intent, main, LEAST_WEIGHT.stacked);
      y += height + STACKED_LINE_GAP * scale;
      return drawn;
    })
    .join('');
}

/** Name in a band: the container filled, a band of the background across its middle, the name on one line in it, a space between its words. */
function inBand(words: string[][], intent: Intent, { main, background }: WholeNameColours): string {
  const organic = intent.organicGeometric < 0.5;
  const container = organic ? `${CIRCLE_FRAME} fill="${main}"/>` : `${squareFrame(intent)} fill="${main}"/>`;
  // A space between two words is one letter wide, as in the prototype.
  const slots = words.flat().length + words.length - 1;
  const height = Math.min(BAND_LETTER_HEIGHT, BAND_NAME_WIDTH / (slots * CHARACTER_WIDTH * (1 + BAND_LETTER_GAP)));
  const advance = height * CHARACTER_WIDTH * (1 + BAND_LETTER_GAP);
  let x = 50 - wordWidth(slots, height, BAND_LETTER_GAP) / 2;
  let letters = '';
  for (const word of words) {
    letters += drawWord(word, x, 50 - height / 2, height, BAND_LETTER_GAP, intent, main, LEAST_WEIGHT.band);
    x += advance * (word.length + 1);
  }
  return `${container}<rect x="0" y="${50 - BAND_HEIGHT / 2}" width="100" height="${BAND_HEIGHT}" fill="${background}"/>${letters}`;
}
