/**
 * What the tests of the brand guide share: small source images, the difficult ones among them,
 * and the measures they check the brand guide with. For tests only.
 */
import { rgbFromHex } from './oklab.ts';

export type Rgb = [r: number, g: number, b: number];

/** Builds source pixels, one row, from a list of [r, g, b] colours, opaque unless `alpha` says otherwise. */
export function pixelsOf(colours: Rgb[], alpha = 255) {
  const data = new Uint8ClampedArray(colours.flatMap(([r, g, b]) => [r, g, b, alpha]));
  return { width: colours.length, height: 1, data };
}

/** Joins rows of pixels into one image, one row above the other. */
export function stack(...rows: ReturnType<typeof pixelsOf>[]) {
  const data = new Uint8ClampedArray(rows.flatMap((row) => [...row.data]));
  return { width: rows[0]!.width, height: rows.length, data };
}

/** `count` pixels of the same colour. */
export const times = (count: number, colour: Rgb): Rgb[] => Array.from({ length: count }, () => colour);

export const ROLES = ['background', 'text', 'primary', 'secondary', 'accent'] as const;

/** Contrast ratio between two "#rrggbb" colours, as defined by WCAG 2. */
export function contrastBetween(p: string, q: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = rgbFromHex(hex).map((byte) => {
      const c = byte / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as Rgb;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [lighter, darker] = [luminance(p), luminance(q)].sort((x, y) => y - x) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

/** Source images that are hard to turn into a legible palette. */
export const DIFFICULT_IMAGES: Record<string, Rgb[]> = {
  'a single mid grey': times(4, [128, 128, 128]),
  'a single saturated red': times(4, [230, 20, 20]),
  'five mid-tones': [
    [120, 140, 90],
    [150, 110, 100],
    [100, 130, 160],
    [140, 140, 140],
    [160, 120, 60],
  ],
  'close oranges': [
    [220, 105, 20],
    [225, 110, 25],
    [230, 120, 30],
    [235, 130, 40],
    [240, 140, 50],
    [245, 150, 60],
  ],
  'black and white': [...times(3, [255, 255, 255]), [0, 0, 0]],
  'a very dark image': [...times(3, [8, 8, 12]), [20, 16, 30], [12, 24, 18]],
  'pale pastels': [...times(2, [250, 240, 230]), [230, 245, 250], [240, 250, 235], [250, 235, 245]],
  'vivid primaries': [
    [255, 0, 0],
    [0, 255, 0],
    [0, 0, 255],
    [255, 255, 0],
    [255, 0, 255],
  ],
};

export const ANY_IMAGE = () => pixelsOf(DIFFICULT_IMAGES['five mid-tones']!);

/** The sixteen intents that sit at a pole of every axis. */
export const EXTREME_INTENTS = [0, 1].flatMap((calmEnergetic) =>
  [0, 1].flatMap((classicModern) =>
    [0, 1].flatMap((structuredLoose) =>
      [0, 1].map((organicGeometric) => ({ calmEnergetic, classicModern, structuredLoose, organicGeometric })),
    ),
  ),
);

/** How colourful a "#rrggbb" colour is: the gap between its strongest and its weakest channel. */
export const colourfulness = (hex: string) => Math.max(...rgbFromHex(hex)) - Math.min(...rgbFromHex(hex));
