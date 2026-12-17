/**
 * The page's side of the model worker: asks it to read an image, or to rank images by closeness
 * to a vector, and passes its events on. The worker, and so the library and the runtime, start
 * only at the first request, after the visitor's consent: a ranking needs the vector of a reading,
 * so nothing of the model is fetched before.
 */
import type { ModelEvent, ModelRequest, Pixels } from './model-events.ts';

export interface ModelReader {
  /** Asks for a reading of the source image; its answer is a `done` or `error` event carrying the same number. */
  read(reading: number, image: Blob): void;
  /** Asks for a ranking of decoded images by closeness to a vector; its answer is a `ranked` or `error` event carrying the same number. */
  rank(ranking: number, vector: Float32Array, images: Pixels[]): void;
  /** Hears every event of the worker. */
  listen(listener: (event: ModelEvent) => void): void;
}

export function createModelReader(): ModelReader {
  let worker: Worker | undefined;
  /** The number of the last reading asked: a worker that fails answers for it. */
  let lastReading = 0;
  const listeners: ((event: ModelEvent) => void)[] = [];
  const tell = (event: ModelEvent) => listeners.forEach((listener) => listener(event));
  /** The worker, started at the first request: a worker that cannot even start is let go, so that the next request starts a new one. */
  function started(): Worker {
    if (worker) return worker;
    const starting = new Worker(new URL('./model-worker.ts', import.meta.url), { type: 'module' });
    starting.addEventListener('message', ({ data }: MessageEvent<ModelEvent>) => tell(data));
    // A worker that cannot even start most often could not fetch its code, as when the network is
    // off before the first reading: a download that broke off, which may be tried again. Only a
    // browser without WebAssembly is a device that cannot run the model.
    starting.addEventListener('error', (error) => {
      starting.terminate();
      if (worker === starting) worker = undefined;
      const kind = typeof WebAssembly === 'undefined' ? 'unsupported' : 'download';
      tell({ type: 'error', reading: lastReading, kind, detail: error.message });
    });
    worker = starting;
    return starting;
  }
  return {
    read(reading, image) {
      lastReading = reading;
      started().postMessage({ type: 'read', reading, image } satisfies ModelRequest);
    },
    rank(ranking, vector, images) {
      // The pixels are handed over, not copied: the page has no further use for them.
      started().postMessage(
        { type: 'rank', ranking, vector, images } satisfies ModelRequest,
        images.map(({ data }) => data.buffer as ArrayBuffer),
      );
    },
    listen(listener) {
      listeners.push(listener);
    },
  };
}
