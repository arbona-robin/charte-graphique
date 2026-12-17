import { createHash } from 'node:crypto';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { prefillHtml } from './src/page/prefill-html.ts';

const size = (path: string) => statSync(fileURLToPath(new URL(path, import.meta.url))).size;

/**
 * What a visitor's click on the consent link downloads, in bytes, from the sizes of the files, in
 * its two parts, which the reading step names (#63). The model: the image encoder and its
 * configuration, the files the library reports as it loads them, so that the dashboard counts the
 * same. The engine that executes it: the runtime's WASM build and its loader, exactly, and the
 * library's code by the size of its published minified file, which stands in for the worker's chunk
 * built from it (measured at 502 kB against 456 kB on 2026-12-11; the total, to the tenth of a
 * megabyte, is the same). The processor's configuration is never fetched: the core prepares the
 * image (ADR 0010). Sizes are those of the files, before any compression in transit.
 */
const MODEL_DOWNLOAD_BYTES = {
  model: [
    './public/models/tinyclip-vision/onnx/vision_model_quantized.onnx',
    './public/models/tinyclip-vision/config.json',
  ],
  engine: [
    './node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm',
    './node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs',
    './node_modules/@huggingface/transformers/dist/transformers.web.min.js',
  ],
};
const bytesOf = (paths: string[]) => paths.reduce((total, path) => total + size(path), 0);

/** Where the service worker's placeholder for the site's version stands, until the build replaces it. */
const SITE_VERSION = '__SITE_VERSION_PLACEHOLDER__';

/**
 * The service worker (#47) is built at the tool's root as sw.js, one file. Its cache is named
 * after the version of the tool: a fingerprint of the names of every file the build made, which
 * change with their content. A new build of the tool so gets a new cache, and the old one goes.
 */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    config: () => ({
      build: {
        rollupOptions: {
          input: {
            index: fileURLToPath(new URL('./index.html', import.meta.url)),
            sw: fileURLToPath(new URL('./src/offline/service-worker.ts', import.meta.url)),
          },
          output: {
            entryFileNames: (chunk: { name: string }) => (chunk.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js'),
          },
        },
      },
    }),
    generateBundle(_options, bundle) {
      const names = Object.keys(bundle)
        .filter((name) => name !== 'sw.js')
        .sort();
      const version = createHash('sha256').update(names.join('\n')).digest('hex').slice(0, 12);
      const worker = bundle['sw.js'];
      if (worker?.type !== 'chunk') this.error('The service worker was not built as sw.js');
      worker.code = worker.code.replaceAll(SITE_VERSION, version);
    },
  };
}

/** The page leaves the site with its French text and its head written in, for readers that run no script. */
function prefilledPage(): Plugin {
  return { name: 'prefilled-page', transformIndexHtml: { order: 'pre', handler: (html) => prefillHtml(html) } };
}

export default defineConfig({
  define: {
    __MODEL_DOWNLOAD_BYTES__: JSON.stringify({
      model: bytesOf(MODEL_DOWNLOAD_BYTES.model),
      engine: bytesOf(MODEL_DOWNLOAD_BYTES.engine),
    }),
    __SITE_VERSION__: JSON.stringify(SITE_VERSION),
  },
  plugins: [prefilledPage(), serviceWorker()],
  resolve: {
    // Transformers.js imports the runtime build that carries WebGPU; the tool runs on WASM only,
    // with the plain build, half its weight (ADR 0008).
    alias: { 'onnxruntime-web/webgpu': 'onnxruntime-web/wasm' },
  },
  // The library is left as it is published, so that the runtime finds its files where they are served.
  optimizeDeps: { exclude: ['@huggingface/transformers', 'onnxruntime-web'] },
  worker: { format: 'es' },
});
