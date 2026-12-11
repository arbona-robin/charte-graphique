// Throwaway trial, ticket #27. Agreement with SigLIP says nothing of which model is right.
// The structured–loose retrial left fifteen images whose arrangement was marked in advance
// (../axis-trial/extra-images). For each model at full precision, in Node, this counts
// the pairings of one structured with one loose image that the mean of the six phrasings
// puts in the expected order. Chance is half of them.
// Run: node labelled-structured-loose.mjs > labelled-structured-loose.txt

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import { AutoProcessor, AutoTokenizer, CLIPModel, RawImage, SiglipTextModel, SiglipVisionModel, env } from '@huggingface/transformers';
import { AXES } from './phrasings.mjs';
import { MODELS } from './candidates.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const folder = path.resolve(here, '../axis-trial/extra-images');
env.cacheDir = path.resolve(here, '../axis-trial/.cache');

const { images } = JSON.parse(await readFile(path.join(folder, 'manifest.json'), 'utf8'));
const { pairs } = AXES.find((axis) => axis.key === 'structuredLoose');
const phrases = pairs.flat();

async function readImage(file) {
  const { data, info } = await sharp(path.join(folder, file)).flatten({ background: '#ffffff' }).toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return new RawImage(new Uint8ClampedArray(data), info.width, info.height, 3);
}
const unit = (row) => { const n = Math.hypot(...row); return row.map((v) => v / n); };
const rowsOf = (t) => Array.from({ length: t.dims[0] }, (_, i) => unit(Array.from(t.data.subarray(i * t.dims[1], (i + 1) * t.dims[1]))));
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);

// SigLIP and TinyCLIP at full precision; the cut encoder reads as TinyCLIP (verify-vision.mjs).
for (const model of MODELS.filter((m) => m.key === 'siglip' || m.key === 'tinyclip')) {
  const options = { revision: model.revision, dtype: 'fp32' };
  const tokenizer = await AutoTokenizer.from_pretrained(model.id, { revision: model.revision });
  const processor = await AutoProcessor.from_pretrained(model.id, { revision: model.revision });
  const pixels = [];
  for (const { file } of images) pixels.push((await processor(await readImage(file))).pixel_values);

  let text, vectors;
  if (model.combined) {
    const clip = await CLIPModel.from_pretrained(model.id, options);
    text = rowsOf((await clip({ ...tokenizer(phrases, { padding: true, truncation: true }), pixel_values: pixels[0] })).text_embeds);
    const dummy = tokenizer(['a'], { padding: true });
    vectors = [];
    for (const pixel_values of pixels) vectors.push(rowsOf((await clip({ ...dummy, pixel_values })).image_embeds)[0]);
  } else {
    const textModel = await SiglipTextModel.from_pretrained(model.id, options);
    text = rowsOf((await textModel(tokenizer(phrases, { padding: 'max_length', truncation: true, max_length: 64 }))).pooler_output);
    const vision = await SiglipVisionModel.from_pretrained(model.id, options);
    vectors = [];
    for (const pixel_values of pixels) vectors.push(rowsOf((await vision({ pixel_values })).pooler_output)[0]);
  }
  const vectorOf = Object.fromEntries(phrases.map((p, i) => [p, text[i]]));
  const score = (v, chosen) => chosen.reduce((s, [from, to]) => s + dot(v, vectorOf[to]) - dot(v, vectorOf[from]), 0) / chosen.length;

  const count = (chosen) => {
    let right = 0, total = 0;
    images.forEach((a, i) => images.forEach((b, j) => {
      if (a.expected === 'structured' && b.expected === 'loose') { total++; if (score(vectors[i], chosen) < score(vectors[j], chosen)) right++; }
    }));
    return `${right} of ${total}`;
  };
  console.log(`${model.key}: mean of the six phrasings ${count(pairs)}`);
  for (const pair of pairs) console.log(`  "${pair[0]}" / "${pair[1]}": ${count([pair])}`);
}
