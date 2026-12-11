// Puts in `public/` what the trial page serves from its own origin, never from a CDN:
// the inference runtime's files, the model files (links into the axis trial's cache)
// and the reference set (a link). Run once after `npm install` and `npm run node-scores`.

import { copyFile, mkdir, rm, symlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { MODELS } from './candidates.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(here, 'public');

// Three builds of the runtime: asyncify, the one Transformers.js loads by default; jspi;
// and the plain one, WASM only, whose files carry no suffix.
const ort = path.join(here, 'node_modules', 'onnxruntime-web', 'dist');
await mkdir(path.join(pub, 'ort'), { recursive: true });
for (const suffix of ['.asyncify', '.jspi', ''])
  for (const extension of ['mjs', 'wasm'])
    await copyFile(path.join(ort, `ort-wasm-simd-threaded${suffix}.${extension}`), path.join(pub, 'ort', `ort-wasm-simd-threaded${suffix}.${extension}`));

for (const model of MODELS.filter((m) => !m.sameAs)) {
  const link = path.join(pub, 'models', model.id);
  await mkdir(path.dirname(link), { recursive: true });
  await rm(link, { force: true });
  await symlink(path.resolve(here, '../axis-trial/.cache', model.id, model.revision), link);
}

// TinyCLIP's image encoder cut out by extract-vision.py.
const cut = path.join(pub, 'models', 'local', 'tinyclip-vision');
await mkdir(path.dirname(cut), { recursive: true });
await rm(cut, { force: true });
await symlink(path.join(here, 'derived', 'tinyclip-vision'), cut);

const references = path.join(pub, 'reference-set');
await rm(references, { force: true });
await symlink(path.resolve(here, '../../reference-set'), references);
console.log('public/ is ready.');
