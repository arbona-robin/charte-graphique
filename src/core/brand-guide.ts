/**
 * The core of the tool: a pure function from inputs to a brand guide.
 * No DOM, no randomness, no clock: the same inputs always give the same brand guide.
 */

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
  /** Placeholder for the palette: the mean colour of the source image, as "#rrggbb". */
  averageColour: string;
}

export function generateBrandGuide({ pixels }: BrandGuideInputs): BrandGuide {
  return { averageColour: averageColour(pixels) };
}

function averageColour({ data }: SourcePixels): string {
  const sums = [0, 0, 0];
  const count = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    sums[0]! += data[i]!;
    sums[1]! += data[i + 1]!;
    sums[2]! += data[i + 2]!;
  }
  return '#' + sums.map((sum) => Math.round(sum / count).toString(16).padStart(2, '0')).join('');
}
