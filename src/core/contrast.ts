import type { Rgb } from './oklab.ts';

/**
 * Each byte of an sRGB channel as linear light, as WCAG 2 defines it: worked out once for the 256
 * bytes, since the palette compares thousands of colours to choose a few.
 */
const LINEAR = Array.from({ length: 256 }, (_, byte) => {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

/** Relative luminance of an sRGB colour, as defined by WCAG 2. */
function luminance([r, g, b]: Rgb): number {
  return 0.2126 * LINEAR[r]! + 0.7152 * LINEAR[g]! + 0.0722 * LINEAR[b]!;
}

/** Contrast ratio between two sRGB colours, from 1 (identical) to 21 (black on white), as defined by WCAG 2. */
export function contrastRatio(p: Rgb, q: Rgb): number {
  const [one, other] = [luminance(p), luminance(q)];
  return (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05);
}
