/**
 * The source image as the model reads it. As TinyCLIP's processor configuration states, the
 * image is reduced to 224 pixels on its short side with an antialiased bicubic filter, its
 * middle square kept and each channel normalised. Two choices are ours: transparency is laid on
 * white, as in the earlier trials, and values stay unrounded between the two passes of the
 * filter, where Pillow rounds them to bytes. Done here rather than by the browser's canvas, so
 * that Node and every browser compute the same values from the same decoded pixels: the
 * reference scores are then read by the path a visitor's image takes (ADR 0010).
 * Only additions, products, divisions and truncations are used, all of them exact in IEEE
 * arithmetic whatever the JavaScript engine.
 */
import type { SourcePixels } from './brand-guide.ts';

/** The side of the square the model reads. */
export const MODEL_INPUT_SIDE = 224;

/** TinyCLIP's normalisation of each channel, red, green and blue, from its preprocessor_config.json. */
const MEAN = [0.48145466, 0.4578275, 0.40821073] as const;
const STD = [0.26862954, 0.26130258, 0.27577711] as const;

/** The bicubic filter of the image libraries the model was trained with (a = −0.5), and how far it reaches at full size. */
const A = -0.5;
const SUPPORT = 2;

function bicubic(distance: number): number {
  const x = Math.abs(distance);
  if (x < 1) return ((A + 2) * x - (A + 3)) * x * x + 1;
  if (x < 2) return (((x - 5) * x + 8) * x - 4) * A;
  return 0;
}

/** The input positions an output position reads, and their weights, which add up to one. */
interface Taps {
  first: number;
  weights: Float64Array;
}

/**
 * For each output position from `offset` on, the input positions it reads when `inputSize`
 * positions are resized to `resizedSize`. When reducing, the filter widens by the ratio, so
 * that every input pixel counts: that is the antialiasing.
 */
function tapsOf(inputSize: number, resizedSize: number, offset: number, count: number): Taps[] {
  const scale = inputSize / resizedSize;
  const widening = Math.max(1, scale);
  const reach = SUPPORT * widening;
  return Array.from({ length: count }, (_, index) => {
    const centre = (offset + index + 0.5) * scale;
    const first = Math.max(0, Math.trunc(centre - reach + 0.5));
    const last = Math.min(inputSize, Math.trunc(centre + reach + 0.5));
    const weights = new Float64Array(last - first);
    let total = 0;
    for (let at = first; at < last; at++) total += weights[at - first] = bicubic((at - centre + 0.5) / widening);
    for (let at = 0; at < weights.length; at++) weights[at]! /= total;
    return { first, weights };
  });
}

const clamp = (value: number) => (value < 0 ? 0 : value > 255 ? 255 : value);

/**
 * The values the model reads for an image: three planes of 224 × 224, red then green then
 * blue, each value rescaled to 0–1 then normalised by the channel's mean and spread.
 */
export function prepareModelInput({ width, height, data }: SourcePixels): Float32Array {
  const side = MODEL_INPUT_SIDE;
  // The short side becomes 224, the long one in proportion, truncated as the processor does.
  const short = Math.min(width, height);
  const resizedWidth = width === short ? side : Math.trunc((side * width) / short);
  const resizedHeight = height === short ? side : Math.trunc((side * height) / short);
  const columns = tapsOf(width, resizedWidth, Math.trunc((resizedWidth - side) / 2), side);
  const rows = tapsOf(height, resizedHeight, Math.trunc((resizedHeight - side) / 2), side);

  // Across first: every input row, reduced to the 224 columns kept, transparency laid on white.
  const across = new Float64Array(height * side * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < side; x++) {
      const { first, weights } = columns[x]!;
      let red = 0;
      let green = 0;
      let blue = 0;
      for (let tap = 0; tap < weights.length; tap++) {
        const at = (y * width + first + tap) * 4;
        const opacity = data[at + 3]! / 255;
        const white = 255 * (1 - opacity);
        const weight = weights[tap]!;
        red += weight * (data[at]! * opacity + white);
        green += weight * (data[at + 1]! * opacity + white);
        blue += weight * (data[at + 2]! * opacity + white);
      }
      const to = (y * side + x) * 3;
      across[to] = clamp(red);
      across[to + 1] = clamp(green);
      across[to + 2] = clamp(blue);
    }
  }

  // Then down: the 224 rows kept, each channel into its own plane.
  const input = new Float32Array(3 * side * side);
  for (let y = 0; y < side; y++) {
    const { first, weights } = rows[y]!;
    for (let x = 0; x < side; x++) {
      for (let channel = 0; channel < 3; channel++) {
        let value = 0;
        for (let tap = 0; tap < weights.length; tap++)
          value += weights[tap]! * across[((first + tap) * side + x) * 3 + channel]!;
        input[channel * side * side + y * side + x] = (clamp(value) / 255 - MEAN[channel]!) / STD[channel]!;
      }
    }
  }
  return input;
}
