/**
 * Checks that the image encoder cut out by cut-image-encoder.py reads every reference image
 * exactly as the published combined file does: the same image vector, to the bit.
 *
 * Run, after the cut: node scripts/model/verify-image-encoder.mjs
 */
import path from 'node:path';
import { AutoTokenizer, env } from '@huggingface/transformers';
import {
  CACHE,
  COMBINED_FILE,
  CUT_FILE,
  MODEL,
  REFERENCE_SET,
  modelInputOf,
  ort,
  referenceFiles,
  sessionOf,
} from './model.mjs';

env.cacheDir = CACHE;
const tokenizer = await AutoTokenizer.from_pretrained(MODEL.id, { revision: MODEL.revision });
// The combined file reads an image only beside a text: any fixed one will do, the image vector does not depend on it.
const text = tokenizer(['a'], { padding: true });
const int64 = (tensor) => new ort.Tensor('int64', BigInt64Array.from(tensor.data, BigInt), tensor.dims);

const combined = await sessionOf(COMBINED_FILE);
const cut = await sessionOf(CUT_FILE);
let largest = 0;
const files = await referenceFiles();
for (const file of files) {
  const pixel_values = await modelInputOf(path.join(REFERENCE_SET, file));
  const whole = (
    await combined.run({ input_ids: int64(text.input_ids), attention_mask: int64(text.attention_mask), pixel_values })
  ).image_embeds.data;
  const alone = (await cut.run({ pixel_values })).image_embeds.data;
  for (let at = 0; at < whole.length; at++) largest = Math.max(largest, Math.abs(whole[at] - alone[at]));
}
console.log(`${files.length} reference images: the largest difference between the two image vectors is ${largest}`);
if (largest !== 0) process.exit(1);
