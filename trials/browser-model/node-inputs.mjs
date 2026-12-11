// Ticket #28: the values the tool's core prepares from Node's decoding of the reference set,
// for calibration-check.html to compare with the browser's. Run from the repository:
// node trials/browser-model/node-inputs.mjs
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { decodeImage, REFERENCE_SET, referenceFiles } from '../../scripts/model/model.mjs';
import { prepareModelInput } from '../../src/core/model-input.ts';
const files = await referenceFiles();
const size = 3 * 224 * 224;
const packed = new Float32Array(files.length * size);
for (const [i, file] of files.entries()) { const px = await decodeImage(path.join(REFERENCE_SET, file)); packed.set(prepareModelInput(px), i * size); }
await writeFile(new URL('public/data/node-inputs-28.bin', import.meta.url), Buffer.from(packed.buffer));
console.log('wrote', files.length);
