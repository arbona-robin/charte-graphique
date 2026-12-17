import { linearFromByte, type Rgb } from './oklab.ts';

/**
 * Each byte of an sRGB channel as linear light, as WCAG 2 defines it: worked out once for the 256
 * bytes, since the palette compares thousands of colours to choose a few.
 */
const LINEAR = Array.from({ length: 256 }, (_, byte) => linearFromByte(byte));

/** The contrast a graphic needs against what it stands on to be told from it, as WCAG 2 defines non-text contrast. */
export const GRAPHIC_CONTRAST = 3;

/** Relative luminance of an sRGB colour, as defined by WCAG 2. */
function luminance([r, g, b]: Rgb): number {
  return 0.2126 * LINEAR[r]! + 0.7152 * LINEAR[g]! + 0.0722 * LINEAR[b]!;
}

/** Contrast ratio between two sRGB colours, from 1 (identical) to 21 (black on white), as defined by WCAG 2. */
export function contrastRatio(p: Rgb, q: Rgb): number {
  const [one, other] = [luminance(p), luminance(q)];
  return (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05);
}
