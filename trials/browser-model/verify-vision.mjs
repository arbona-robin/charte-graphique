// Throwaway trial, ticket #27. Checks that TinyCLIP's image encoder cut out of the combined
// file reads the 26 reference images exactly as the combined file does, in q8 and fp32.
// Run: node verify-vision.mjs   (after extract-vision.py and node-scores.mjs)

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { AutoTokenizer, CLIPModel, CLIPVisionModelWithProjection, Tensor, env } from '@huggingface/transformers';
import { MODELS } from './candidates.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
env.cacheDir = path.resolve(here, '../axis-trial/.cache');
env.localModelPath = path.join(here, 'derived') + path.sep;

const tiny = MODELS.find((m) => m.key === 'tinyclip');
const node = JSON.parse(await readFile(path.join(here, 'public/data/node-scores.json'), 'utf8'));
const [c, h, w] = node.models.tinyclip.pixelShape;
const packed = new Float32Array((await readFile(path.join(here, 'public/data/pixels-tinyclip.bin'))).buffer.slice(0));
const size = c * h * w;
const pixels = node.files.map((_, i) => new Tensor('float32', packed.slice(i * size, (i + 1) * size), [1, c, h, w]));
const unit = (t) => { const r = Array.from(t.data); const n = Math.hypot(...r); return r.map((v) => v / n); };

const tokenizer = await AutoTokenizer.from_pretrained(tiny.id, { revision: tiny.revision });
const dummy = tokenizer(['a'], { padding: true });

for (const dtype of ['q8', 'fp32']) {
  const combined = await CLIPModel.from_pretrained(tiny.id, { revision: tiny.revision, dtype });
  env.allowRemoteModels = false;
  const vision = await CLIPVisionModelWithProjection.from_pretrained('tinyclip-vision', { dtype, local_files_only: true });
  env.allowRemoteModels = true;
  let largest = 0;
  for (const pixel_values of pixels) {
    const a = unit((await combined({ ...dummy, pixel_values })).image_embeds);
    const b = unit((await vision({ pixel_values })).image_embeds);
    largest = Math.max(largest, ...a.map((v, i) => Math.abs(v - b[i])));
  }
  console.log(`${dtype}: largest difference between the two image vectors, over 26 images and 512 numbers: ${largest}`);
}
