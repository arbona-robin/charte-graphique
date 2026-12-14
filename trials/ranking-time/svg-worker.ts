/// <reference lib="webworker" />
// Whether this browser's worker decodes an SVG blob: createImageBitmap, then a 224 × 224 canvas.
declare const self: DedicatedWorkerGlobalScope;
self.addEventListener('message', async ({ data: svg }: MessageEvent<string>) => {
  try {
    const started = performance.now();
    const bitmap = await createImageBitmap(new Blob([svg], { type: 'image/svg+xml' }));
    const canvas = new OffscreenCanvas(224, 224);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, 224, 224);
    self.postMessage({ ok: true, ms: performance.now() - started });
  } catch (error) {
    self.postMessage({ ok: false, error: String(error) });
  }
});
