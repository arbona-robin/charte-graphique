// @vitest-environment happy-dom
/**
 * Whether the browser already keeps the model (#31), read from a fake of the Cache API where
 * the library keeps the model and the runtime: the page asks before it shows the consent link.
 */
import { afterEach, expect, it, vi } from 'vitest';
import { modelIsKept } from './kept-model.ts';
import { keptFiles, MODEL_CACHE } from './model-files.ts';

/** A browser's Cache API holding these caches, each with the addresses it keeps; it records every cache opened. */
function fakeCaches(held: Record<string, string[]>) {
  const opened: string[] = [];
  const caches = {
    has: async (name: string) => name in held,
    open: async (name: string) => {
      opened.push(name);
      const addresses = held[name] ?? [];
      return { match: async (address: string) => (addresses.includes(address) ? new Response('') : undefined) };
    },
  };
  vi.stubGlobal('caches', caches);
  return opened;
}

afterEach(() => vi.unstubAllGlobals());

it('names the files a reading needs: the model, its configuration, and the runtime', () => {
  const files = keptFiles(location.href);

  expect(files.some((file) => file.endsWith('/models/tinyclip-vision/onnx/vision_model_quantized.onnx'))).toBe(true);
  expect(files.some((file) => file.endsWith('/models/tinyclip-vision/config.json'))).toBe(true);
  expect(files.some((file) => /ort-wasm-simd-threaded[^/]*\.wasm$/.test(file))).toBe(true);
  expect(files.some((file) => /ort-wasm-simd-threaded[^/]*\.mjs$/.test(file))).toBe(true);
});

it('says the model is kept when the library’s cache holds every file a reading needs', async () => {
  fakeCaches({ [MODEL_CACHE]: keptFiles(location.href) });

  expect(await modelIsKept()).toBe(true);
});

it('says the model is not kept when one file is missing, as after a download that broke off', async () => {
  fakeCaches({ [MODEL_CACHE]: keptFiles(location.href).slice(1) });

  expect(await modelIsKept()).toBe(false);
});

it('creates no cache on a device that has none, so that the page stores nothing', async () => {
  const opened = fakeCaches({});

  expect(await modelIsKept()).toBe(false);
  expect(opened).toEqual([]);
});

it('says the model is not kept in a browser without the Cache API', async () => {
  vi.stubGlobal('caches', undefined);

  expect(await modelIsKept()).toBe(false);
});
