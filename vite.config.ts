import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin, type Rolldown } from 'vite';
import { licencesFile, shippedPackages, type ShippedPackage } from './src/build/licences.ts';
import { CATALOGUE, languageAt, LANGUAGES } from './src/messages/catalogue.ts';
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
 * The service worker (#47) is built at the tool's root as sw.js, one file, which pages() copies to
 * the English page's address (#70). Its cache is named after the version of the tool: a fingerprint
 * of the names of every file the build made, which change with their content. A new build of the
 * tool so gets a new cache, shared by the workers of both pages, and the old one goes once neither
 * page needs it (ADR 0012).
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

/**
 * licences.txt, at the tool's root (#65): the licence notices of what the site serves, written from
 * the packages the bundles hold (src/build/licences.ts). The model's worker is bundled apart, before
 * the page's chunks are written: one plugin gathers the modules and files of both bundles, the
 * other writes the file once the page's are known. A package with no licence text stops the build.
 * Nothing links to the file, and the service worker keeps it only if it is asked for, as any page.
 */
function licences(): { gather: () => Plugin; write: Plugin } {
  const ids = new Set<string>();
  const collect = (bundle: Rolldown.OutputBundle) => {
    for (const output of Object.values(bundle))
      for (const id of output.type === 'chunk' ? Object.keys(output.modules) : output.originalFileNames) ids.add(id);
  };
  let root = '';
  const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
  return {
    gather: () => ({ name: 'licences-gather', apply: 'build', generateBundle: (_options, bundle) => collect(bundle) }),
    write: {
      name: 'licences',
      apply: 'build',
      enforce: 'post',
      configResolved: (config) => {
        root = config.root;
      },
      generateBundle(_options, bundle) {
        collect(bundle);
        let packages: ShippedPackage[] = [];
        try {
          packages = shippedPackages(ids, root);
        } catch (error) {
          this.error((error as Error).message);
        }
        const model = {
          about:
            'The model, TinyCLIP ViT-8M/16 (its image encoder), downloaded on request from models/tinyclip-vision/, ' +
            'whose ATTRIBUTION.md says where it comes from',
          text: read('./public/models/tinyclip-vision/LICENSE'),
        };
        const source = licencesFile(read('./LICENSE'), model, packages);
        this.emitFile({ type: 'asset', fileName: 'licences.txt', source });
      },
    },
  };
}

/** Where the build puts the site: a mirror of its public addresses, which `vite preview` serves as they are. */
const SITE_FOLDER = 'dist';

/** What Cloudflare reads at the root of the folder it publishes: the response headers and the redirects. */
const HOSTING_FILES = ['_headers', '_redirects'];

/**
 * The two pages of the tool, one per language at its own address (ADR 0019), made from the one
 * document, index.html, each with its text and head written in its language for readers that run no
 * script (prefill-html.ts). The build puts the tool, its scripts, typefaces, model, runtime and
 * licences.txt under the French address, served from there to both pages; the English page and its own
 * copy of the service worker go under the English address. The hosting's headers and redirects
 * (hosting/) go at the root of the site folder, where Cloudflare reads them (ADR 0020): Vite's public/
 * lands under the French address. The whole site folder is emptied first, so that nothing of an older
 * layout remains. In development, tests and `vite preview`, the base stays
 * '/': the development server answers both addresses with the page of their language, and '/' leads to
 * the French one.
 */
function pages(): Plugin {
  const tool = CATALOGUE.fr.address;
  let root = '';
  /** Whether this is a build: the development server and the tests leave the site folder alone. */
  let building = false;
  return {
    name: 'pages',
    config: (_config, { command }) =>
      command === 'build' ? { base: tool, build: { outDir: `${SITE_FOLDER}${tool}` } } : undefined,
    configResolved: (config) => {
      root = config.root;
      building = config.command === 'build';
    },
    buildStart() {
      if (building) rmSync(`${root}/${SITE_FOLDER}`, { recursive: true, force: true });
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (new URL(request.url ?? '/', 'http://localhost').pathname !== '/') return next();
        response.statusCode = 302;
        response.setHeader('Location', tool);
        response.end();
      });
    },
    // The development server's page, in the language of the address it was asked at; the build writes its own below.
    transformIndexHtml: {
      order: 'pre',
      handler: (html, { path, originalUrl, server }) =>
        server && path === '/index.html'
          ? prefillHtml(html, languageAt(new URL(originalUrl ?? path, 'http://localhost').pathname))
          : html,
    },
    writeBundle({ dir }, bundle) {
      const page = bundle['index.html'];
      if (!dir || page?.type !== 'asset') return this.error('The page was not built as index.html');
      const html = String(page.source);
      writeFileSync(`${dir}/index.html`, prefillHtml(html, 'fr'));
      const english = `${root}/${SITE_FOLDER}${CATALOGUE.en.address}`;
      mkdirSync(english, { recursive: true });
      writeFileSync(`${english}index.html`, prefillHtml(html, 'en'));
      copyFileSync(`${dir}/sw.js`, `${english}sw.js`);
      for (const file of HOSTING_FILES) copyFileSync(`${root}/hosting/${file}`, `${root}/${SITE_FOLDER}/${file}`);
    },
  };
}

const shippedLicences = licences();

export default defineConfig({
  define: {
    __MODEL_DOWNLOAD_BYTES__: JSON.stringify({
      model: bytesOf(MODEL_DOWNLOAD_BYTES.model),
      engine: bytesOf(MODEL_DOWNLOAD_BYTES.engine),
    }),
    __SITE_VERSION__: JSON.stringify(SITE_VERSION),
    // The service worker and its policy import nothing the page's bundle shares, or the worker would be split into chunks.
    __PAGE_ADDRESSES__: JSON.stringify(LANGUAGES.map((language) => CATALOGUE[language].address)),
  },
  plugins: [pages(), serviceWorker(), shippedLicences.write],
  resolve: {
    // Transformers.js imports the runtime build that carries WebGPU; the tool runs on WASM only,
    // with the plain build, half its weight (ADR 0008).
    alias: { 'onnxruntime-web/webgpu': 'onnxruntime-web/wasm' },
  },
  // The library is left as it is published, so that the runtime finds its files where they are served.
  optimizeDeps: { exclude: ['@huggingface/transformers', 'onnxruntime-web'] },
  worker: { format: 'es', plugins: () => [shippedLicences.gather()] },
});
