/// <reference types="node" />
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * What a visitor's click on the consent link downloads, in its two parts, from the files, which the
 * reading step names (#63) and the explainer states (#72). The model: the image encoder and its
 * configuration, the files the library reports as it loads them, so that the dashboard counts the
 * same. The engine that executes it: the runtime's WASM build and its loader, exactly, and the
 * library's code by the size of its published minified file, which stands in for the worker's chunk
 * built from it (measured at 502 kB against 456 kB on 2026-12-11; the total, to the tenth of a
 * megabyte, is the same). The processor's configuration is never fetched: the core prepares the
 * image (ADR 0010). Paths from the root of the repository.
 */
export const MODEL_DOWNLOAD_FILES = {
  model: [
    'public/models/tinyclip-vision/onnx/vision_model_quantized.onnx',
    'public/models/tinyclip-vision/config.json',
  ],
  engine: [
    'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm',
    'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs',
    'node_modules/@huggingface/transformers/dist/transformers.web.min.js',
  ],
};

const root = new URL('../../', import.meta.url);
const bytesOf = (paths: string[]) =>
  paths.reduce((total, path) => total + statSync(fileURLToPath(new URL(path, root))).size, 0);

/** The bytes of each part of the download, the sizes of the files, before any compression in transit. */
export const downloadBytes = () => ({
  model: bytesOf(MODEL_DOWNLOAD_FILES.model),
  engine: bytesOf(MODEL_DOWNLOAD_FILES.engine),
});
