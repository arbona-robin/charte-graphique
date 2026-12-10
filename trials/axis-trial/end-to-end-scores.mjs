// Throwaway end-to-end trial: the model of the axis trial reads each reference image
// on the four axes, and its scores are turned into an intent in two ways, for the
// author to compare the brand guides they give (trials/end-to-end/index.html).
//
// Conversions, per axis, over the reference set:
// - rank: the image's rank among the reference images, from 0 (first pole) to 1;
// - bounds: its score between the lowest and the highest score of the set, from 0 to 1.
//
// Run: node end-to-end-scores.mjs   (from this folder; the model is read from .cache)

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import { AutoProcessor, AutoTokenizer, RawImage, SiglipTextModel, SiglipVisionModel, env } from '@huggingface/transformers';

const here = path.dirname(fileURLToPath(import.meta.url));
const referenceSet = path.resolve(here, '../../reference-set');
const output = path.resolve(here, '../end-to-end/intents.json');

const MODEL = 'Xenova/siglip-base-patch16-224';
const REVISION = '4649052661e53c7000355844105f8a1792088239';
// The 8-bit model: the one small enough to ship to a browser.
const DTYPE = 'q8';

// The model is read from the cache of the axis trial, where its files already are.
env.cacheDir = path.join(here, '.cache');

// The intent's keys, with the phrasings of the axis trial; structured–loose takes the
// concrete phrasings of its second trial, the ones the model could read.
const AXES = [
  {
    key: 'calmEnergetic',
    pairs: [
      ['a calm, quiet image', 'an energetic, intense image'],
      ['a serene and restrained picture', 'a vivid and dynamic picture'],
      ['soft muted colours and stillness', 'bold saturated colours and movement'],
    ],
  },
  {
    key: 'classicModern',
    pairs: [
      ['a classic, traditional image', 'a modern, contemporary image'],
      ['an old-fashioned, historical picture', 'a present-day, up-to-date picture'],
      ['classical art from a past century', 'modern design from this century'],
    ],
  },
  {
    key: 'structuredLoose',
    pairs: [
      ['a neat grid of rows and columns', 'things scattered at random'],
      ['a tidy, aligned layout', 'a messy, scattered layout'],
      ['a symmetrical, centred composition', 'an off-centre, asymmetrical composition'],
      ['evenly spaced repeated elements', 'unevenly spaced elements of different sizes'],
      ['a rigid, orderly design', 'a spontaneous, free-flowing design'],
      ['straight rows in perfect order', 'a jumble in disorder'],
    ],
  },
  {
    key: 'organicGeometric',
    pairs: [
      ['organic, curved, irregular shapes', 'geometric, angular, constructed shapes'],
      ['soft natural flowing forms', 'straight lines and sharp angles'],
      ['hand-drawn rounded shapes', 'precise shapes drawn with ruler and compass'],
    ],
  },
];

const manifest = JSON.parse(await readFile(path.join(referenceSet, 'manifest.json'), 'utf8'));
const files = manifest.images.map((image) => image.file);

/** Decodes an image to RGB, transparent areas flattened onto white, as the axis trial did. */
async function readImage(file) {
  const { data, info } = await sharp(path.join(referenceSet, file))
    .flatten({ background: '#ffffff' })
    .toColourspace('srgb')
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return new RawImage(new Uint8ClampedArray(data), info.width, info.height, 3);
}

function unitRows(tensor) {
  const [n, d] = tensor.dims;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const row = Array.from(tensor.data.subarray(i * d, (i + 1) * d));
    const norm = Math.hypot(...row);
    rows.push(row.map((value) => value / norm));
  }
  return rows;
}

const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const hundredth = (value) => Math.round(value * 100) / 100;

const options = { revision: REVISION, dtype: DTYPE };
const tokenizer = await AutoTokenizer.from_pretrained(MODEL, { revision: REVISION });
const processor = await AutoProcessor.from_pretrained(MODEL, { revision: REVISION });
const textModel = await SiglipTextModel.from_pretrained(MODEL, options);
const visionModel = await SiglipVisionModel.from_pretrained(MODEL, options);

const phrases = AXES.flatMap(({ pairs }) => pairs.flat());
const textInputs = tokenizer(phrases, { padding: 'max_length', truncation: true });
const textVectors = unitRows((await textModel(textInputs)).pooler_output);
const vectorOf = new Map(phrases.map((phrase, i) => [phrase, textVectors[i]]));

console.log(`Reading ${files.length} images with ${MODEL} (${DTYPE})…`);
const started = performance.now();
const imageVectors = [];
for (const file of files) imageVectors.push(unitRows((await visionModel(await processor(await readImage(file)))).pooler_output)[0]);
const msPerImage = (performance.now() - started) / files.length;

/** Each image's score on each axis: its similarity to the second pole minus the first, over the phrasings. */
const scores = AXES.map(({ pairs }) =>
  imageVectors.map((image) => pairs.reduce((sum, [from, to]) => sum + dot(image, vectorOf.get(to)) - dot(image, vectorOf.get(from)), 0) / pairs.length),
);

const byRank = scores.map((axis) => {
  const order = axis.map((score, i) => [score, i]).sort((a, b) => a[0] - b[0]);
  const result = new Array(axis.length);
  order.forEach(([, i], rank) => (result[i] = hundredth(rank / (axis.length - 1))));
  return result;
});
const bounds = scores.map((axis) => ({ lowest: Math.min(...axis), highest: Math.max(...axis) }));
const byBounds = scores.map((axis, a) => axis.map((score) => hundredth((score - bounds[a].lowest) / (bounds[a].highest - bounds[a].lowest))));

const intentOf = (values, i) => Object.fromEntries(AXES.map(({ key }, a) => [key, values[a][i]]));
await writeFile(
  output,
  JSON.stringify(
    {
      model: MODEL,
      revision: REVISION,
      dtype: DTYPE,
      msPerImage: Math.round(msPerImage),
      bounds: Object.fromEntries(AXES.map(({ key }, a) => [key, bounds[a]])),
      images: files.map((file, i) => ({
        file,
        scores: Object.fromEntries(AXES.map(({ key }, a) => [key, scores[a][i]])),
        rank: intentOf(byRank, i),
        bounds: intentOf(byBounds, i),
      })),
    },
    null,
    1,
  ),
);
console.log(`Wrote ${path.relative(process.cwd(), output)} (${Math.round(msPerImage)} ms an image).`);
