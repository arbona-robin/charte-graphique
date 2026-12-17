/**
 * What the model scripts share: the pinned model, the reference images decoded as a visitor's
 * image is, and the image encoder run by the browser's own WASM engine (ADR 0010).
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ort from 'onnxruntime-web';
import sharp from 'sharp';
import { prepareModelInput, MODEL_INPUT_SIDE } from '../../src/core/model-input.ts';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** The model whose image encoder ships, at the revision the cut was made from (cut-image-encoder.py). */
export const MODEL = {
  id: 'onnx-community/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX',
  revision: '9463a9c508a344c837ffefe9d724f3827bf2dc79',
  // The image encoder ships in 8 bits; the phrasings are read offline at full precision.
  precision: { image: 'q8', text: 'fp32' },
};
export const CACHE = path.join(ROOT, '.cache', 'models');
export const CUT_FILE = path.join(ROOT, 'public/models/tinyclip-vision/onnx/vision_model_quantized.onnx');
export const COMBINED_FILE = path.join(CACHE, MODEL.id, MODEL.revision, 'onnx/model_quantized.onnx');

export const REFERENCE_SET = path.join(ROOT, 'reference-set');
export const referenceFiles = async () =>
  JSON.parse(await readFile(path.join(REFERENCE_SET, 'manifest.json'), 'utf8')).images.map(({ file }) => file);

/**
 * An image file's pixels at full size, upright, as RGBA bytes: what a browser hands the page
 * once it has decoded a file. Decoding is the one step still done differently in Node.
 */
export async function decodeImage(file) {
  const { data, info } = await sharp(file)
    .autoOrient()
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    width: info.width,
    height: info.height,
    data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length),
  };
}

/** The values the model reads for an image file, prepared by the core as the tool prepares them. */
export const modelInputOf = async (file) =>
  new ort.Tensor('float32', prepareModelInput(await decodeImage(file)), [1, 3, MODEL_INPUT_SIDE, MODEL_INPUT_SIDE]);

/** An ONNX session on the WASM engine of the browser's plain build, single-threaded so that every run sums in the same order. */
export async function sessionOf(file) {
  ort.env.wasm.numThreads = 1;
  return ort.InferenceSession.create(await readFile(file), { executionProviders: ['wasm'] });
}

export { ort };
