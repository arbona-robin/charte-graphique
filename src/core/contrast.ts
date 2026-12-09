import type { Rgb } from './oklab.ts';

/** Relative luminance of an sRGB colour, as defined by WCAG 2. */
function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((byte) => {
    const c = byte / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast ratio between two sRGB colours, from 1 (identical) to 21 (black on white), as defined by WCAG 2. */
export function contrastRatio(p: Rgb, q: Rgb): number {
  const lighter = Math.max(luminance(p), luminance(q));
  const darker = Math.min(luminance(p), luminance(q));
  return (lighter + 0.05) / (darker + 0.05);
}
