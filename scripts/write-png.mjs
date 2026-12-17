// Writes a PNG file from a function of each pixel's place, with nothing left to chance: the same
// function always gives the same file, byte for byte. Used by the scripts that draw synthetic images.

import { writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';

/** Writes an RGBA image as a PNG file at `path`. `colourAt(x, y)` returns [r, g, b, a]. */
export function writePngTo(path, width, height, colourAt) {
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
    path,
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(rows, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
  console.log(`${basename(path)}  ${width}x${height}`);
}
