/**
 * The core of the tool: a pure function from inputs to a brand guide.
 * No DOM, no randomness, no clock: the same inputs always give the same brand guide.
 */

import { extractColours } from './extract-colours.ts';
import { hexFromLab } from './oklab.ts';
import { buildPalette, type Palette } from './palette.ts';

export type { Palette, PaletteColour, Role } from './palette.ts';
export { ROLES } from './palette.ts';

/** The decoded source image: `data` holds RGBA bytes, row by row. */
export interface SourcePixels {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface BrandGuideInputs {
  pixels: SourcePixels;
}

/** A serialisable description of the brand guide. Renderers draw it and decide nothing. */
export interface BrandGuide {
  /** The dominant colours of the source image, most present first, as "#rrggbb". */
  extractedColours: string[];
  /** The colour of each role, with the role it is legible against and the contrast reached. */
  palette: Palette;
}

export function generateBrandGuide({ pixels }: BrandGuideInputs): BrandGuide {
  const extracted = extractColours(pixels);
  return {
    extractedColours: extracted.map(({ lab }) => hexFromLab(lab)),
    palette: buildPalette(extracted),
  };
}
