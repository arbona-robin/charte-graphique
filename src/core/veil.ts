import { contrastRatio } from './contrast.ts';
import type { Rgb } from './oklab.ts';

/** A colour that stands on a veiled image, and the contrast it needs against what is under it. */
export interface VeiledColour {
  /** As "#rrggbb". */
  colour: string;
  contrast: number;
}

/** The steps the opacity of a veil is counted in. */
const STEPS = 20;
/** How many pixels of the image are looked at, at most: more would say nothing new. */
const MOST_SAMPLES = 4000;
/** The share of the pixels looked at that may be left under the contrast asked for: a few stray pixels do not make a text illegible. */
const STRAY_SHARE = 0.01;

/** The [r, g, b] bytes of a "#rrggbb" colour. */
function rgbOf(hex: string): Rgb {
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as unknown as Rgb;
}

/**
 * The least opacity a veil of one colour needs over an image for every colour that stands on it
 * to keep its contrast: from 0, no veil, to 1, the image hidden. A pixel the image leaves
 * transparent shows `through`, the colour behind the image.
 */
export function veilOpacity(
  pixels: { width: number; height: number; data: Uint8ClampedArray },
  veil: string,
  through: string,
  standing: readonly VeiledColour[],
): number {
  const veilRgb = rgbOf(veil);
  const throughRgb = rgbOf(through);
  const needs = standing.map(({ colour, contrast }) => ({ rgb: rgbOf(colour), contrast }));

  const count = pixels.width * pixels.height;
  const stride = Math.max(1, Math.floor(count / MOST_SAMPLES));
  const samples: Rgb[] = [];
  for (let pixel = 0; pixel < count; pixel += stride) {
    const at = pixel * 4;
    samples.push(pixels.data[at + 3]! < 128 ? throughRgb : [pixels.data[at]!, pixels.data[at + 1]!, pixels.data[at + 2]!]);
  }
  const strays = Math.floor(samples.length * STRAY_SHARE);

  for (let step = 0; step < STEPS; step++) {
    const opacity = step / STEPS;
    let under = 0;
    for (const sample of samples) {
      // The veil and the image mix channel by channel, as a browser mixes them.
      const ground = sample.map((channel, at) => Math.round(veilRgb[at]! * opacity + channel * (1 - opacity))) as unknown as Rgb;
      if (needs.some(({ rgb, contrast }) => contrastRatio(rgb, ground) < contrast) && ++under > strays) break;
    }
    if (under <= strays) return opacity;
  }
  return 1;
}
