// Throwaway trial, ticket #27. One worker per run: it loads one image encoder at one
// precision on one engine, reads the 26 reference images, and posts back their unit
// vectors with what it measured. Everything is served from the page's own origin.

import { AutoProcessor, CLIPModel, CLIPVisionModelWithProjection, RawImage, SiglipVisionModel, Tensor, env } from '@huggingface/transformers';

env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = '/models/';
// The plain build's files carry no suffix.
const suffix = __RUNTIME__ === 'wasm' ? '' : `.${__RUNTIME__}`;
env.backends.onnx.wasm.wasmPaths = {
  mjs: `/ort/ort-wasm-simd-threaded${suffix}.mjs`,
  wasm: `/ort/ort-wasm-simd-threaded${suffix}.wasm`,
};

/** A [1, d] tensor's row, scaled to length 1. */
function unitRow(tensor) {
  const row = Array.from(tensor.data);
  const norm = Math.hypot(...row);
  return row.map((value) => value / norm);
}

/** Decodes an image file the way a browser can, transparent areas flattened onto white, as Node did. */
async function readImage(address) {
  const bitmap = await createImageBitmap(await (await fetch(address)).blob());
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, bitmap.width, bitmap.height);
  context.drawImage(bitmap, 0, 0);
  const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
  return new RawImage(data, bitmap.width, bitmap.height, 4).rgb();
}

/** Bytes received for the model's files, as the browser counted them. */
const modelBytes = () =>
  performance
    .getEntriesByType('resource')
    .filter((entry) => entry.name.includes('/models/'))
    .reduce((sum, entry) => sum + entry.encodedBodySize, 0);

self.onmessage = async ({ data: { useBrowserCache, modelId, visionOnly, combined, dummyText, dtype, device, files, pixelsAddress, pixelShape } }) => {
  // Without the browser cache every run downloads its file, so that its size is measured.
  env.useBrowserCache = useBrowserCache;
  try {
    const loadStarted = performance.now();
    const stage = (text) => self.postMessage({ stage: text });
    stage('loading the model');
    const model = await (visionOnly ? CLIPVisionModelWithProjection : combined ? CLIPModel : SiglipVisionModel).from_pretrained(modelId, {
      dtype,
      device,
      progress_callback: (p) => p.status === 'done' && stage(`received ${p.file}`),
    });
    stage('model ready');
    // A combined model also wants a text: the same fixed one-word text for every image.
    const text = combined && {
      input_ids: new Tensor('int64', BigInt64Array.from(dummyText.input_ids, BigInt), [1, dummyText.input_ids.length]),
      attention_mask: new Tensor('int64', BigInt64Array.from(dummyText.attention_mask, BigInt), [1, dummyText.attention_mask.length]),
    };
    const read = async (pixel_values) =>
      visionOnly
        ? unitRow((await model({ pixel_values })).image_embeds)
        : combined
          ? unitRow((await model({ ...text, pixel_values })).image_embeds)
          : unitRow((await model({ pixel_values })).pooler_output);
    const processor = await AutoProcessor.from_pretrained(modelId);
    const loadMs = performance.now() - loadStarted;
    const bytes = modelBytes();

    // Path 1: the pixels Node prepared, so that only the engine differs from Node.
    const packed = new Float32Array(await (await fetch(pixelsAddress)).arrayBuffer());
    const size = pixelShape.reduce((a, b) => a * b, 1);
    const pixelsOf = (i) => new Tensor('float32', packed.slice(i * size, (i + 1) * size), [1, ...pixelShape]);
    await read(pixelsOf(0)); // warm-up, not timed
    let started = performance.now();
    const fromNodePixels = [];
    stage('reading the pixels prepared by Node');
    for (let i = 0; i < files.length; i++) fromNodePixels.push(await read(pixelsOf(i)));
    const inferenceMs = (performance.now() - started) / files.length;

    // Path 2: the browser decodes and prepares each image itself, as the tool will.
    stage('reading the images decoded here');
    started = performance.now();
    const fromImages = [];
    for (const file of files) {
      const { pixel_values } = await processor(await readImage(`/reference-set/${file}`));
      fromImages.push(await read(pixel_values));
    }
    const fullMs = (performance.now() - started) / files.length;

    await model.dispose();
    const resources = performance
      .getEntriesByType('resource')
      .filter((entry) => /\/(models|ort)\//.test(entry.name))
      .map((entry) => `${entry.name.replace(location.origin, '')} ${entry.encodedBodySize}`);
    const threads = env.backends.onnx.wasm.numThreads;
    self.postMessage({ ok: true, resources, threads, loadMs, bytes, inferenceMs, fullMs, fromNodePixels, fromImages });
  } catch (error) {
    self.postMessage({ ok: false, error: String(error?.stack ?? error) });
  }
};
