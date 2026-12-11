// Ticket #28: how far the browser's reading of the reference set lies from the calibration
// computed in Node, now that the core prepares the pixels. Only decoding (and, for more than
// one thread, the order of the engine's sums) still differs.
import * as ort from 'onnxruntime-web/wasm';
import { prepareModelInput } from '../../src/core/model-input.ts';
import { AXES } from '../../src/core/intent.ts';
import { axisScore } from '../../src/core/reading.ts';
import calibration from '../../src/model/calibration.json';

const out = document.querySelector('#out');
ort.env.wasm.wasmPaths = { mjs: new URL('/ort/ort-wasm-simd-threaded.mjs', location.href).href, wasm: new URL('/ort/ort-wasm-simd-threaded.wasm', location.href).href };
const files = Object.keys(calibration.references);

/** A file decoded as the tool's worker will: the browser decodes it at full size, upright, and hands over its RGBA bytes. */
async function decode(address) {
  const bitmap = await createImageBitmap(await (await fetch(address)).blob());
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext('2d');
  context.drawImage(bitmap, 0, 0);
  return { width: bitmap.width, height: bitmap.height, data: context.getImageData(0, 0, bitmap.width, bitmap.height).data };
}

/** Each image's rank among the 26 on one axis. */
const ranks = (scores) => {
  const order = [...scores.keys()].sort((a, b) => scores[a] - scores[b]);
  return scores.map((_, image) => order.indexOf(image));
};

const pixels = [];
for (const file of files) pixels.push(prepareModelInput(await decode(`/reference-set/${file}`)));

// The values Node prepared from its own decoding, if node-inputs.mjs wrote them: fed to the
// same engine, they isolate the engine; compared with the browser's, they isolate decoding.
const nodeFile = await fetch('/data/node-inputs-28.bin');
const nodePacked = nodeFile.ok ? new Float32Array(await nodeFile.arrayBuffer()) : undefined;
const nodePixels = nodePacked && files.map((_, image) => nodePacked.subarray(image * 3 * 224 * 224, (image + 1) * 3 * 224 * 224));
const decodingGapByFile = nodePixels && Object.fromEntries(files.map((file, image) => {
  let gap = 0;
  pixels[image].forEach((value, at) => (gap = Math.max(gap, Math.abs(value - nodePixels[image][at]))));
  return [file, gap];
}));

const results = { browser: navigator.userAgent, decodingGapByFile, runs: [] };
const runs = [['browser decoding', pixels, 1], ['browser decoding', pixels, 4], ...(nodePixels ? [['Node decoding', nodePixels, 1]] : [])];
for (const [source, inputs, numThreads] of runs) {
  ort.env.wasm.numThreads = numThreads;
  const session = await ort.InferenceSession.create('/models/local/tinyclip-vision/onnx/vision_model_quantized.onnx', { executionProviders: ['wasm'] });
  const browserScores = [];
  const started = performance.now();
  for (const values of inputs) {
    const { image_embeds } = await session.run({ pixel_values: new ort.Tensor('float32', values, [1, 3, 224, 224]) });
    browserScores.push(Object.fromEntries(AXES.map((axis) => [axis, axisScore(image_embeds.data, axis, calibration)])));
  }
  const msPerImage = (performance.now() - started) / files.length;
  const byAxis = Object.fromEntries(
    AXES.map((axis) => {
      const node = files.map((file) => calibration.references[file][axis]);
      const browser = browserScores.map((scores) => scores[axis]);
      const [nodeRanks, browserRanks] = [ranks(node), ranks(browser)];
      return [axis, {
        largestGap: Math.max(...node.map((score, image) => Math.abs(score - browser[image]))),
        imagesMoved: nodeRanks.filter((rank, image) => rank !== browserRanks[image]).length,
        largestMove: Math.max(...nodeRanks.map((rank, image) => Math.abs(rank - browserRanks[image]))),
      }];
    }),
  );
  results.runs.push({ source, numThreads, msPerImage, byAxis });
  await session.release();
}
out.textContent = JSON.stringify(results, null, 2);
await fetch('/save?models=calibration-check', { method: 'POST', body: JSON.stringify(results, null, 2) });
