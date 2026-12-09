// Throwaway: draws six synthetic images whose arrangement is unambiguous,
// three structured and three loose, in the same colours, for the second
// trial of the structured–loose axis.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'extra-images');
const SIZE = 480;
const COLOURS = ['#c0392b', '#2c5f8a', '#e0a526', '#2f2f2f'];

// Deterministic pseudo-random numbers (mulberry32).
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><rect width="100%" height="100%" fill="#f4f1ea"/>${body}</svg>`;

function shape(kind, x, y, size, colour, angle) {
  const transform = `transform="rotate(${angle} ${x} ${y})"`;
  if (kind === 0) return `<rect x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" fill="${colour}" ${transform}/>`;
  if (kind === 1) return `<circle cx="${x}" cy="${y}" r="${size / 2}" fill="${colour}"/>`;
  return `<rect x="${x - size}" y="${y - size / 6}" width="${size * 2}" height="${size / 3}" fill="${colour}" ${transform}/>`;
}

const images = {
  // Structured.
  'synthetic-grid-of-squares': () => {
    let body = '';
    for (let row = 0; row < 5; row++)
      for (let col = 0; col < 5; col++)
        body += shape(0, 80 + col * 80, 80 + row * 80, 48, COLOURS[(row + col) % 4], 0);
    return body;
  },
  'synthetic-aligned-bars': () => {
    // Rows of bars on a shared left margin, like a set page.
    let body = shape(0, 84, 84, 72, COLOURS[0], 0);
    [300, 360, 330, 360, 250, 360, 340, 180].forEach((width, i) => {
      body += `<rect x="48" y="${160 + i * 36}" width="${width}" height="14" fill="${COLOURS[i === 0 ? 1 : 3]}"/>`;
    });
    return body;
  },
  'synthetic-symmetric-rows': () => {
    let body = '';
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 6; col++)
        body += shape(1, 65 + col * 70, 90 + row * 100, 44, COLOURS[row], 0);
    return body;
  },
  // Loose.
  'synthetic-scattered-shapes': () => {
    const next = random(1);
    let body = '';
    for (let i = 0; i < 25; i++)
      body += shape(Math.floor(next() * 3), 40 + next() * 400, 40 + next() * 400, 18 + next() * 70, COLOURS[i % 4], next() * 360);
    return body;
  },
  'synthetic-tumbled-squares': () => {
    const next = random(2);
    let body = '';
    for (let i = 0; i < 25; i++)
      body += shape(0, 40 + next() * 400, 40 + next() * 400, 48, COLOURS[i % 4], next() * 90);
    return body;
  },
  'synthetic-off-centre-cluster': () => {
    const next = random(3);
    let body = '';
    for (let i = 0; i < 24; i++)
      body += shape(1, 300 + (next() - 0.5) * 260 * next(), 330 + (next() - 0.5) * 260 * next(), 12 + next() * 60, COLOURS[i % 4], 0);
    return body;
  },
};

for (const [name, draw] of Object.entries(images)) {
  await sharp(Buffer.from(svg(draw()))).png().toFile(path.join(out, `${name}.png`));
}
console.log(`Wrote ${Object.keys(images).length} synthetic images`);
