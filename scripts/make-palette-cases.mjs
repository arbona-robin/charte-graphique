// Draws the synthetic images of the palette cases (checks/palette-cases, #52): images that show a
// weakness of the palette, built here from plain shapes, gradients and noise so that their origin
// and licence raise no question. Nothing is left to chance: running this again gives the same
// files, byte for byte.
//
// Usage: node scripts/make-palette-cases.mjs

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writePngTo } from './write-png.mjs';

const destination = join(dirname(fileURLToPath(import.meta.url)), '../checks/palette-cases');

const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
/** The colour a share `t` of the way from one hex colour to another. */
const between = (from, to, t) => rgb(from).map((channel, i) => channel + (rgb(to)[i] - channel) * t);

/** A value between -0.5 and 0.5 for each place, from a hash of it: grain, the same on every run. */
function grain(x, y) {
  let hash = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177) >>> 0;
  return ((hash ^ (hash >>> 16)) & 0xffff) / 0xffff - 0.5;
}

// A yellow corridor seen down its length, with a small vivid red panel on the dark red wall at its
// end: an invented composition of flat planes. Its floor is brown, a blue window opens in its left
// wall and a grey door in its right one. The extraction merges the red into the brown of the floor,
// at full size and at the size the page reads; only the singular proposal brings it back
// (checks/palette-cases.check.ts).
// The plan is laid out on 1200 × 800 units and drawn at half that, 600 × 400 pixels, which keeps
// the file small and the case as it is.
const WIDTH = 1200;
const HEIGHT = 800;
/** Pixels per unit of the plan. */
const SCALE = 0.5;
/** Where the corridor's lines meet. */
const CENTRE = { x: WIDTH / 2, y: HEIGHT * 0.45 };
/** The wall at the end of the corridor, and the red panel in its middle. */
const END_WALL = { width: 300, height: 340 };
const RED_PANEL = { width: 100, height: 150 };
/**
 * How far, in levels of each channel, the grain moves a pixel. Without it, the planes are so plain
 * that the extraction gives the red a colour of its own even at full size.
 */
const GRAIN = 6;

writePngTo(join(destination, 'synthetic-yellow-corridor-red-end.png'), WIDTH * SCALE, HEIGHT * SCALE, (column, row) => {
  const [x, y] = [column / SCALE, row / SCALE];
  // Across each half of the image, from 0 at the centre to 1 at its edge.
  const across = (x - CENTRE.x) / (WIDTH / 2);
  const down = (y - CENTRE.y) / (HEIGHT / 2);
  // The floor and the ceiling are the parts above and below the diagonals through the end wall's corners.
  const pastDiagonal = Math.abs(down) * (WIDTH / 2) * (END_WALL.width / END_WALL.height) > Math.abs(x - CENTRE.x);
  let colour;
  if (Math.abs(x - CENTRE.x) < END_WALL.width / 2 && Math.abs(y - CENTRE.y) < END_WALL.height / 2) {
    const inPanel = Math.abs(x - CENTRE.x) < RED_PANEL.width / 2 && Math.abs(y - CENTRE.y) < RED_PANEL.height / 2;
    colour = inPanel
      ? between('#d02010', '#b81c0e', (y - CENTRE.y + END_WALL.height / 2) / END_WALL.height)
      : between('#7a2414', '#62200f', (x - CENTRE.x + END_WALL.width / 2) / END_WALL.width);
  } else if (pastDiagonal && down > 0) {
    colour = between('#6a3a14', '#7c4a1c', down);
  } else if (pastDiagonal) {
    colour = between('#c8bc2c', '#d8cc38', -down);
  } else if (across < 0) {
    const window = -across > 0.4 && -across < 0.7 && y > CENTRE.y - 20 + 260 * across && y < CENTRE.y - 100 * across;
    colour = window ? between('#5aa8d0', '#4a90b8', -across) : between('#8a7a10', '#9a8818', -across);
  } else {
    const door = across > 0.45 && across < 0.65 && y > CENTRE.y - 40 - 200 * across && y < CENTRE.y + 60 + 260 * across;
    colour = door ? between('#5c6c76', '#56646e', across) : between('#d0c430', '#dcd040', across);
  }
  const shift = grain(column, row) * GRAIN;
  return [...colour.map((channel) => Math.max(0, Math.min(255, Math.round(channel + shift)))), 255];
});
