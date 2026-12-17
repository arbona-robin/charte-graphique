/**
 * The files a reading needs, as the model worker loads them and the library keeps them in the
 * browser's cache: the image encoder and its configuration, from public/models/, and the
 * runtime's WASM build, from the tool's assets. Shared by the worker, which loads them, and by
 * the page, which looks for them before asking for consent (#31). Importing this module
 * fetches nothing: the runtime's files are known by their addresses only.
 */
import runtimeModule from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import runtimeBinary from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';

/** The folder of the image encoder in public/models/, as Transformers.js names a model. */
export const MODEL = 'tinyclip-vision';

/** The files of the image encoder the worker loads, in its folder. The processor's configuration is never fetched (ADR 0010). */
const MODEL_FILES = ['config.json', 'onnx/vision_model_quantized.onnx'];

/** The cache of the browser where the library keeps the model and the runtime: the worker sets the library to it. */
export const MODEL_CACHE = 'transformers-cache';

/** Where the models are served, from an address of the site. */
export const modelsFolder = (base: string) => new URL(`${import.meta.env.BASE_URL}models/`, base).href;

/** The runtime's two files, as the library is told to fetch them, from an address of the site. */
export const runtimeFiles = (base: string) => ({
  mjs: new URL(runtimeModule, base).href,
  wasm: new URL(runtimeBinary, base).href,
});

/** The address of every file a reading needs, from an address of the site: the ones the library keeps in its cache. */
export function keptFiles(base: string): string[] {
  const { mjs, wasm } = runtimeFiles(base);
  return [...MODEL_FILES.map((file) => new URL(`${MODEL}/${file}`, modelsFolder(base)).href), mjs, wasm];
}
