/**
 * The normalized events of the model worker: all the page, and later the dashboard, ever
 * learn of it. They name nothing of this tool, so that the dashboard can move into the shared
 * core of the arbona.app tools unchanged (spec #26).
 *
 * The page asks for a reading, or for a ranking of images by closeness to a vector, with a
 * `ModelRequest`; the worker answers with `ModelEvent`s:
 * - `download-progress`: bytes received of a file of the model, out of its total, and whether
 *   they came from the network or from the browser's cache (the library reports no progress for
 *   the runtime's own files);
 * - `ready`: the model is loaded and can read;
 * - `started`: a step began, by its name;
 * - `progress`: how many of the items of a step are done, out of how many;
 * - `step`: a step finished, with its name and its measured duration;
 * - `done`: the reading of a request is over: the image vector and the reading's duration;
 * - `ranked`: the ranking of a request is over: the images' indices, nearest first, and its duration;
 * - `error`: a reading or a ranking could not be made, of a kind the page can word.
 */

/** Decoded pixels: RGBA bytes, row by row. */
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
