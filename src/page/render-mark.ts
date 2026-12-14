/**
 * A mark as the model reads it when it ranks the marks (#42): its SVG drawn on the background of
 * the palette it is drawn for, 224 × 224 pixels, on a canvas of the page. No source says a worker
 * can decode an SVG, and Chrome 158, Firefox 162 and Safari 27.2 all refuse to (measured on
 * 2026-12-14, trials/ranking-time/REPORT.md), so the page draws it. The SVG is read from a local
 * address: nothing is sent.
 */
import { MODEL_INPUT_SIDE } from '../core/model-input.ts';
import type { Pixels } from '../model/model-events.ts';

export async function renderForModel(svg: string, background: string): Promise<Pixels> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = MODEL_INPUT_SIDE;
  const context = canvas.getContext('2d')!;
  context.fillStyle = background;
  context.fillRect(0, 0, MODEL_INPUT_SIDE, MODEL_INPUT_SIDE);
  const image = new Image();
  image.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    await image.decode();
    context.drawImage(image, 0, 0, MODEL_INPUT_SIDE, MODEL_INPUT_SIDE);
  } finally {
    URL.revokeObjectURL(image.src);
  }
  const { data } = context.getImageData(0, 0, MODEL_INPUT_SIDE, MODEL_INPUT_SIDE);
  return { width: MODEL_INPUT_SIDE, height: MODEL_INPUT_SIDE, data };
}
