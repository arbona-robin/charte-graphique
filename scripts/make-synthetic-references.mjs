// Draws the synthetic images of the reference set: cases that are hard to find as
// free images, built here so that their origin and licence raise no question.
// Nothing is left to chance: running this again gives the same files, byte for byte.
//
// Usage: node scripts/make-synthetic-references.mjs

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const destination = join(dirname(fileURLToPath(import.meta.url)), '../reference-set');

/** Writes an RGBA image as a PNG file. `colourAt(x, y)` returns [r, g, b, a]. */
function writePng(name, width, height, colourAt) {
  const rows = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1);
    rows[row] = 0; // no filter
    for (let x = 0; x < width; x++) rows.set(colourAt(x, y), row + 1 + x * 4);
  }

  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const checksum = Buffer.alloc(4);
    checksum.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, checksum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8); // 8 bits per channel, RGBA

  writeFileSync(
    join(destination, name),
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(rows, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
  console.log(`${name}  ${width}x${height}`);
}

const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const opaque = (hex) => [...rgb(hex), 255];
const CLEAR = [0, 0, 0, 0];

// A flat mark on a transparent ground: a disc, a bar and a square in three plain colours.
writePng('synthetic-flat-mark-transparent.png', 600, 600, (x, y) => {
  if (Math.hypot(x - 230, y - 250) < 150) return opaque('#e4572e');
  if (x >= 300 && x < 520 && y >= 330 && y < 400) return opaque('#17bebb');
  if (x >= 400 && x < 480 && y >= 150 && y < 230) return opaque('#2d3047');
  return CLEAR;
});

// A nearly white page: off-white paper, a pale block and faint rules. Almost no contrast to draw from.
writePng('synthetic-nearly-white.png', 800, 600, (x, y) => {
  if (x >= 80 && x < 360 && y >= 90 && y < 300) return opaque('#f6f1e7');
  if (x >= 80 && x < 720 && y >= 360 && y % 40 < 2) return opaque('#efece5');
  return opaque('#fdfcfa');
});

// Plain bands of fully saturated colours, of unequal widths.
writePng('synthetic-vivid-bands.png', 800, 600, (x) => {
  if (x < 300) return opaque('#ff0033');
  if (x < 480) return opaque('#ffd400');
  if (x < 640) return opaque('#0057ff');
  if (x < 740) return opaque('#00c853');
  return opaque('#ff00aa');
});

// A smooth diagonal gradient between two hues: thousands of colours and no natural group.
writePng('synthetic-smooth-gradient.png', 800, 600, (x, y) => {
  const t = (x / 799 + y / 599) / 2;
  const [from, to] = [rgb('#ff7e5f'), rgb('#2a4d9b')];
  return [...from.map((channel, i) => Math.round(channel + (to[i] - channel) * t)), 255];
});

// Two plain colours of nearly the same lightness, in equal parts: hue alone tells them apart.
writePng('synthetic-two-hues-one-lightness.png', 800, 600, (x, y) =>
  opaque((Math.floor(x / 100) + Math.floor(y / 100)) % 2 === 0 ? '#c2577a' : '#4f8f6b'),
);
