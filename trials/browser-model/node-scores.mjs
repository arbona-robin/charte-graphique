// Throwaway trial, ticket #27. Node side: for each candidate model, the vectors of the
// phrasings (text encoder at full precision, as the tool will compute them offline) and
// each reference image's score on each axis, with the image encoder at full precision
// and at each shippable precision. Also writes the preprocessed pixels of each image, so
// that the browser can be fed exactly what Node was fed and the engine's own gap measured.
//
// Run: npm run node-scores   (the models are read from, or downloaded into, the axis
// trial's cache, which git ignores)

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import { AutoProcessor, AutoTokenizer, CLIPModel, RawImage, SiglipTextModel, SiglipVisionModel, env } from '@huggingface/transformers';
import { AXES } from './phrasings.mjs';
import { MODELS, REFERENCE_DTYPE } from './candidates.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const referenceSet = path.resolve(here, '../../reference-set');
const data = path.join(here, 'public', 'data');
env.cacheDir = path.resolve(here, '../axis-trial/.cache');

const manifest = JSON.parse(await readFile(path.join(referenceSet, 'manifest.json'), 'utf8'));
const files = manifest.images.map((image) => image.file);

/** Decodes an image to RGB, transparent areas flattened onto white, as the earlier trials did. */
async function readImage(file) {
  const { data: pixels, info } = await sharp(path.join(referenceSet, file))
    .flatten({ background: '#ffffff' })
    .toColourspace('srgb')
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return new RawImage(new Uint8ClampedArray(pixels), info.width, info.height, 3);
}

/** The rows of a [n, d] tensor, each scaled to length 1. */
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

/** An image's score on each axis: the mean, over its pairs, of the similarity to the second pole minus the first. */
const scoresOf = (image, vectorOf) =>
  Object.fromEntries(
    AXES.map(({ key, pairs }) => [
      key,
      pairs.reduce((sum, [from, to]) => sum + dot(image, vectorOf[to]) - dot(image, vectorOf[from]), 0) / pairs.length,
    ]),
  );

await mkdir(data, { recursive: true });
const result = { files, axes: AXES, models: {} };

for (const model of MODELS.filter((m) => !m.sameAs)) {
  console.log(`${model.id}`);
  const tokenizer = await AutoTokenizer.from_pretrained(model.id, { revision: model.revision });
  const processor = await AutoProcessor.from_pretrained(model.id, { revision: model.revision });

  const phrases = AXES.flatMap(({ pairs }) => pairs.flat());
  // The fixed text a combined model is fed when only its image vector is wanted.
  const dummyText = model.combined ? tokenizer(['a'], { padding: true }) : undefined;
  let textVectors;
  if (model.combined) {
    const clip = await CLIPModel.from_pretrained(model.id, { revision: model.revision, dtype: REFERENCE_DTYPE });
    const anyImage = (await processor(await readImage(files[0]))).pixel_values;
    textVectors = unitRows((await clip({ ...tokenizer(phrases, { padding: true, truncation: true }), pixel_values: anyImage })).text_embeds);
    await clip.dispose();
  } else {
    const textModel = await SiglipTextModel.from_pretrained(model.id, { revision: model.revision, dtype: REFERENCE_DTYPE });
    // Both SigLIP models were trained on texts padded to 64 tokens; SigLIP 2's tokenizer does not say so itself.
    const textInputs = tokenizer(phrases, { padding: 'max_length', truncation: true, max_length: 64 });
    textVectors = unitRows((await textModel(textInputs)).pooler_output);
    await textModel.dispose();
  }
  const vectorOf = Object.fromEntries(phrases.map((phrase, i) => [phrase, textVectors[i]]));

  // The pixels as the processor prepares them, once per image: the same for every precision.
  const pixelValues = [];
  for (const file of files) pixelValues.push((await processor(await readImage(file))).pixel_values);
  const [, channels, height, width] = pixelValues[0].dims;
  const packed = new Float32Array(files.length * channels * height * width);
  pixelValues.forEach((tensor, i) => packed.set(tensor.data, i * tensor.data.length));
  await writeFile(path.join(data, `pixels-${model.key}.bin`), Buffer.from(packed.buffer));

  const dtypes = {};
  for (const dtype of [REFERENCE_DTYPE, ...model.dtypes]) {
    const visionModel = model.combined
      ? await CLIPModel.from_pretrained(model.id, { revision: model.revision, dtype })
      : await SiglipVisionModel.from_pretrained(model.id, { revision: model.revision, dtype });
    const imageVector = async (pixel_values) =>
      model.combined
        ? unitRows((await visionModel({ ...dummyText, pixel_values })).image_embeds)[0]
        : unitRows((await visionModel({ pixel_values })).pooler_output)[0];
    // One reading before timing, so that the first image does not carry the session's warm-up.
    await imageVector(pixelValues[0]);
    const started = performance.now();
    const images = [];
    for (const pixel_values of pixelValues) images.push(await imageVector(pixel_values));
    const msPerImage = (performance.now() - started) / files.length;
    dtypes[dtype] = { msPerImage, scores: images.map((image) => scoresOf(image, vectorOf)) };
    console.log(`  ${dtype}: ${msPerImage.toFixed(0)} ms an image (inference only)`);
    await visionModel.dispose();
  }

  result.models[model.key] = {
    id: model.id,
    revision: model.revision,
    pixelShape: [channels, height, width],
    combined: Boolean(model.combined),
    dummyText: dummyText && { input_ids: Array.from(dummyText.input_ids.data, Number), attention_mask: Array.from(dummyText.attention_mask.data, Number) },
    textVectors: vectorOf,
    node: dtypes,
  };
}

await writeFile(path.join(data, 'node-scores.json'), JSON.stringify(result));
console.log('Wrote public/data/node-scores.json and the pixel files.');
