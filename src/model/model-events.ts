/**
 * The normalized events of the model worker: all the page and the dashboard ever learn of it.
 * They name nothing of this tool, so that the dashboard can move into the shared core of the
 * arbona.app tools unchanged (spec #26).
 *
 * The page sends a `ModelRequest`, a reading or a ranking; the worker answers with `ModelEvent`s.
 * The library reports no download progress for the runtime's own files, the model's alone.
 */

/**
 * Decoded pixels: RGBA bytes, row by row. The shape of the core's `SourcePixels`, written again
 * here so that the events depend on nothing of this tool.
 */
export interface Pixels {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/**
 * What the page asks of the worker, each with a number to know its answer by: a reading of the
 * source image file as the visitor gave it; or a ranking of images, already decoded, by closeness
 * to a vector the model gave (the source image's).
 */
export type ModelRequest =
  | { type: 'read'; reading: number; image: Blob }
  | { type: 'rank'; ranking: number; vector: Float32Array; images: Pixels[] };

/** The kinds of failure the page words: a device that cannot run the model, a download that failed, a reading that failed. */
export type ModelErrorKind = 'unsupported' | 'download' | 'reading';

/**
 * What the worker tells: a file's bytes received and where from, the model ready, a step started, its items done or
 * finished with its duration; then a request's answer, `done` with the image vector or `ranked` with the images'
 * indices nearest first, each with the request's duration, or an `error` of a kind the page words.
 */
export type ModelEvent =
  | { type: 'download-progress'; file: string; received: number; total: number; origin: 'network' | 'cache' }
  | { type: 'ready' }
  | { type: 'started'; name: string }
  | { type: 'progress'; name: string; done: number; total: number }
  | { type: 'step'; name: string; durationMs: number }
  | { type: 'done'; reading: number; vector: Float32Array; durationMs: number }
  | { type: 'ranked'; ranking: number; order: number[]; durationMs: number }
  | { type: 'error'; reading: number; kind: ModelErrorKind; detail: string }
  | { type: 'error'; ranking: number; kind: ModelErrorKind; detail: string };

/** The names of the steps the worker measures. */
export const STEPS = {
  loading: 'loading the model',
  decoding: 'decoding the image',
  reading: 'reading the image',
  ranking: 'ranking the images',
} as const;
