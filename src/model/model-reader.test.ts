// @vitest-environment happy-dom
/**
 * The page's side of the model worker: what the page hears when the worker itself cannot start,
 * as when the network is off before the first reading and the worker's code cannot be fetched.
 */
import { afterEach, expect, it, vi } from 'vitest';
import type { ModelEvent } from './model-events.ts';
import { createModelReader } from './model-reader.ts';

/** A worker that fails to start, as one whose code cannot be fetched. */
class WorkerThatCannotStart extends EventTarget {
  constructor() {
    super();
    setTimeout(() => this.dispatchEvent(Object.assign(new Event('error'), { message: 'failed to fetch' })));
  }
  postMessage() {}
  terminate() {}
}

afterEach(() => vi.unstubAllGlobals());

/** The events the page hears after asking for one reading. */
async function eventsOfAReading(): Promise<ModelEvent[]> {
  vi.stubGlobal('Worker', WorkerThatCannotStart);
  const reader = createModelReader();
  const heard: ModelEvent[] = [];
  reader.listen((event) => heard.push(event));
  reader.read(7, new Blob());
  await vi.waitFor(() => expect(heard).not.toEqual([]));
  return heard;
}

it('hears a worker that cannot start as a download that broke off, which may be tried again', async () => {
  const [event] = await eventsOfAReading();

  expect(event).toMatchObject({ type: 'error', reading: 7, kind: 'download' });
});

it('hears it as a device that cannot run the model when the browser has no WebAssembly', async () => {
  vi.stubGlobal('WebAssembly', undefined);

  const [event] = await eventsOfAReading();

  expect(event).toMatchObject({ type: 'error', reading: 7, kind: 'unsupported' });
});
