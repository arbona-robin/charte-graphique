/**
 * The page's side of the model worker: asks it to read an image and passes its events on.
 * The worker, and so the library and the runtime, start only at the first reading, after the
 * visitor's consent: nothing of the model is fetched before.
 */
import type { ModelEvent, ModelRequest } from './model-events.ts';

export interface ModelReader {
  /** Asks for a reading of the source image; its answer is a `done` or `error` event carrying the same number. */
  read(reading: number, image: Blob): void;
  /** Hears every event of the worker. */
  listen(listener: (event: ModelEvent) => void): void;
}

export function createModelReader(): ModelReader {
  let worker: Worker | undefined;
  /** The number of the last reading asked: a worker that fails answers for it. */
  let lastReading = 0;
  const listeners: ((event: ModelEvent) => void)[] = [];
  const tell = (event: ModelEvent) => listeners.forEach((listener) => listener(event));
  return {
    read(reading, image) {
      lastReading = reading;
      if (!worker) {
        const started = new Worker(new URL('./model-worker.ts', import.meta.url), { type: 'module' });
        started.addEventListener('message', ({ data }: MessageEvent<ModelEvent>) => tell(data));
        // A worker that cannot even start most often could not fetch its code, as when the network is
        // off before the first reading: a download that broke off, which may be tried again. Only a
        // browser without WebAssembly is a device that cannot run the model. The worker is let go,
        // so that the next reading starts a new one.
        started.addEventListener('error', (error) => {
          started.terminate();
          if (worker === started) worker = undefined;
          const kind = typeof WebAssembly === 'undefined' ? 'unsupported' : 'download';
          tell({ type: 'error', reading: lastReading, kind, detail: error.message });
        });
        worker = started;
      }
      worker.postMessage({ type: 'read', reading, image } satisfies ModelRequest);
    },
    listen(listener) {
      listeners.push(listener);
    },
  };
}
