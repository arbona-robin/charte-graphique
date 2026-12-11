/**
 * The model worker: the visitor's source image is read here, never on the page's thread.
 * TinyCLIP's image encoder (ADR 0008) runs with the pinned Transformers.js on the plain WASM
 * build of the runtime, on one thread, as the calibration was computed (ADR 0010). The model
 * and the runtime come from the site's own origin, never from another host; the library keeps
 * them in the browser's cache. It talks to the page only through the events of model-events.ts.
 */
/// <reference lib="webworker" />
import { CLIPVisionModelWithProjection, env, Tensor } from '@huggingface/transformers';
import runtimeModule from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import runtimeBinary from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { MODEL_INPUT_SIDE, prepareModelInput } from '../core/model-input.ts';
import { STEPS, type ModelEvent, type ModelRequest } from './model-events.ts';

declare const self: DedicatedWorkerGlobalScope;

/** The folder of the image encoder in public/models/, as Transformers.js names a model. */
const MODEL = 'tinyclip-vision';

// Only the site's own files: the model from public/models/, the runtime from the tool's assets.
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = new URL(`${import.meta.env.BASE_URL}models/`, self.location.origin).href;
const wasm = env.backends.onnx.wasm!;
wasm.wasmPaths = { mjs: new URL(runtimeModule, self.location.href).href, wasm: new URL(runtimeBinary, self.location.href).href };
// One thread: the same sums in the same order as the calibration, and no cross-origin isolation needed.
wasm.numThreads = 1;
wasm.proxy = false;

const send = (event: ModelEvent, transfer: Transferable[] = []) => self.postMessage(event, transfer);

/** How long a step takes, sent as a `step` event. */
async function timed<Result>(name: string, step: () => Promise<Result>): Promise<Result> {
  const started = performance.now();
  const result = await step();
  send({ type: 'step', name, durationMs: performance.now() - started });
  return result;
}

/** The model, loaded once, at the first reading. */
let model: Promise<CLIPVisionModelWithProjection> | undefined;

/** The addresses the library keeps in the browser's cache: a file found there is not downloaded. */
async function keptAddresses(): Promise<Set<string>> {
  if (typeof caches === 'undefined') return new Set();
  const kept = await caches.open(env.cacheKey);
  return new Set((await kept.keys()).map(({ url }) => url));
}

function loadModel(): Promise<CLIPVisionModelWithProjection> {
  return (model ??= timed(STEPS.loading, async () => {
    const kept = await keptAddresses();
    return CLIPVisionModelWithProjection.from_pretrained(MODEL, {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: (progress) => {
        if (progress.status !== 'progress') return;
        const origin = kept.has(new URL(`${MODEL}/${progress.file}`, env.localModelPath).href) ? 'cache' : 'network';
        send({ type: 'download-progress', file: progress.file, received: progress.loaded, total: progress.total, origin });
      },
    });
  }).then((loaded) => {
    send({ type: 'ready' });
    return loaded;
  }));
}

/** The image as the browser decodes it, at full size and upright: the pixels the core prepares (ADR 0010). */
async function decode(image: Blob) {
  const bitmap = await createImageBitmap(image);
  try {
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    return { width: bitmap.width, height: bitmap.height, data: context.getImageData(0, 0, bitmap.width, bitmap.height).data };
  } finally {
    bitmap.close();
  }
}

/** The readings, one after the other: the runtime runs one at a time on a model. */
let queue: Promise<void> = Promise.resolve();

self.addEventListener('message', ({ data: request }: MessageEvent<ModelRequest>) => {
  // A failure is answered as an `error` event; the queue itself never stops.
  queue = queue.then(() => answer(request)).catch(() => undefined);
});

/** Loads the model if need be, then reads the image of a request and answers it. */
async function answer({ reading, image }: ModelRequest): Promise<void> {
  let loaded;
  try {
    loaded = await loadModel();
  } catch (error) {
    model = undefined;
    const unsupported = typeof WebAssembly === 'undefined';
    send({ type: 'error', reading, kind: unsupported ? 'unsupported' : 'download', detail: String(error) });
    return;
  }
  try {
    const started = performance.now();
    const pixels = await timed(STEPS.decoding, () => decode(image));
    const output = await timed(STEPS.reading, async () => {
      const input = new Tensor('float32', prepareModelInput(pixels), [1, 3, MODEL_INPUT_SIDE, MODEL_INPUT_SIDE]);
      return loaded({ pixel_values: input });
    });
    const vector = new Float32Array(output.image_embeds.data as Float32Array);
    send({ type: 'done', reading, vector, durationMs: performance.now() - started }, [vector.buffer]);
  } catch (error) {
    send({ type: 'error', reading, kind: 'reading', detail: String(error) });
  }
}
