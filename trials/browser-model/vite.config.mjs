import { writeFile } from 'node:fs/promises';
import { defineConfig } from 'vite';

// RUNTIME=jspi or RUNTIME=wasm swaps the runtime build Transformers.js imports (asyncify
// by default) for a smaller one; wasm has no WebGPU at all. Nothing else changes.
const runtime = ['jspi', 'wasm'].includes(process.env.RUNTIME) ? process.env.RUNTIME : 'asyncify';
const PORTS = { asyncify: 5180, jspi: 5181, wasm: 5182 };

export default defineConfig({
  define: { __RUNTIME__: JSON.stringify(runtime) },
  resolve: runtime === 'asyncify' ? {} : { alias: { 'onnxruntime-web/webgpu': `onnxruntime-web/${runtime}` } },
  optimizeDeps: { exclude: ['@huggingface/transformers'] },
  server: {
    port: PORTS[runtime],
    strictPort: true,
    // calibration-check.html reads the tool's own core and calibration (#28).
    fs: { allow: ['../..'] },
    // Cross-origin isolation, as the tool will need it for WASM threads.
    headers: { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' },
  },
  worker: { format: 'es' },
  plugins: [
    {
      // The page posts its measurements here, so that they land in the trial's folder.
      name: 'save-results',
      configureServer(server) {
        server.middlewares.use('/save', (request, response) => {
          let body = '';
          request.on('data', (chunk) => (body += chunk));
          request.on('end', async () => {
            const models = new URL(request.url, 'http://x').searchParams.get('models');
            await writeFile(`results-${runtime}${models ? `-${models.replaceAll(',', '-')}` : ''}.json`, body);
            response.end('saved');
          });
        });
      },
    },
  ],
});
