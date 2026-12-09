import type { SourcePixels } from '../core/brand-guide.ts';

/** Longest side, in pixels, of the copy handed to the core. Colour analysis needs no more. */
const MAX_SIDE = 200;

/** The size of the copy handed to the core, for an image of the given size: never enlarged, proportions kept. */
export function analysedSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/**
 * Decodes an image file and returns a downscaled copy of its pixels.
 * Everything happens on the device: the file is never sent anywhere.
 * Rejects when the file is not an image the browser can read.
 */
export async function readSourceImage(file: Blob): Promise<SourcePixels> {
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = analysedSize(bitmap.width, bitmap.height);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('2D canvas is not available');

    context.drawImage(bitmap, 0, 0, width, height);
    return { width, height, data: context.getImageData(0, 0, width, height).data };
  } finally {
    bitmap.close();
  }
}
