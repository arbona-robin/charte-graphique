/**
 * Computes the calibration the tool reads the intent with (ADR 0005, ADR 0010), and writes it
 * to src/model/calibration.json:
 * - the vector of every pole phrasing of the core, by TinyCLIP's text encoder at full precision;
 * - every reference image's score on each axis, by the image encoder the visitor's browser
 *   runs (the cut q8 file, on the browser's WASM engine), from pixels prepared by the core.
 * The two are always computed together, so that they never drift apart.
 *
 * Run, after the cut: node scripts/model/calibrate.mjs
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AutoProcessor, AutoTokenizer, CLIPModel, RawImage, env } from '@huggingface/transformers';
import { AXES, PHRASINGS } from '../../src/core/intent.ts';
import { axisScore } from '../../src/core/reading.ts';
import { CACHE, CUT_FILE, MODEL, REFERENCE_SET, ROOT, modelInputOf, referenceFiles, sessionOf } from './model.mjs';

/** Significant digits kept for each number of a phrasing vector: well past what the scores need, and half the file. */
const DIGITS = 8;

env.cacheDir = CACHE;
const phrases = [...new Set(AXES.flatMap((axis) => PHRASINGS[axis].flat()))];
const tokenizer = await AutoTokenizer.from_pretrained(MODEL.id, { revision: MODEL.revision });
const processor = await AutoProcessor.from_pretrained(MODEL.id, { revision: MODEL.revision });
const textModel = await CLIPModel.from_pretrained(MODEL.id, { revision: MODEL.revision, dtype: MODEL.precision.text });
// The combined file reads a text only beside an image: any one will do, the text vectors do not depend on it.
const { pixel_values } = await processor(new RawImage(new Uint8ClampedArray(224 * 224 * 3), 224, 224, 3));
const { text_embeds } = await textModel({ ...tokenizer(phrases, { padding: true, truncation: true }), pixel_values });
const [, dimension] = text_embeds.dims;
const vectors = Object.fromEntries(
  phrases.map((phrase, rank) => [
    phrase,
    Array.from(text_embeds.data.subarray(rank * dimension, (rank + 1) * dimension), (value) =>
      Number(value.toPrecision(DIGITS)),
    ),
  ]),
);
await textModel.dispose();

const calibration = { model: MODEL, phrasings: PHRASINGS, vectors, references: {} };
const encoder = await sessionOf(CUT_FILE);
for (const file of await referenceFiles()) {
  const { image_embeds } = await encoder.run({ pixel_values: await modelInputOf(path.join(REFERENCE_SET, file)) });
  // Scored with the vectors as written, so that the tool, reading the same file, finds the same scores.
  calibration.references[file] = Object.fromEntries(
    AXES.map((axis) => [axis, axisScore(image_embeds.data, axis, calibration)]),
  );
}

const target = path.join(ROOT, 'src/model/calibration.json');
await writeFile(target, `${JSON.stringify(calibration, null, 1)}\n`);
console.log(
  `${phrases.length} phrasings and ${Object.keys(calibration.references).length} reference images written to ${path.relative(ROOT, target)}`,
);
