import { describe, expect, it } from 'vitest';
import { MODEL_INPUT_SIDE, prepareModelInput } from './model-input.ts';

/** TinyCLIP's preprocessing, as its published preprocessor_config.json states it. */
const MEAN = [0.48145466, 0.4578275, 0.40821073];
const STD = [0.26862954, 0.26130258, 0.27577711];
const SIDE = 224;

/** What the model reads for a channel value from 0 to 255. */
const normalised = (value: number, channel: number) => (value / 255 - MEAN[channel]!) / STD[channel]!;

/** An image whose every pixel is given by a function of its column and row. */
function imageOf(width: number, height: number, pixel: (x: number, y: number) => [number, number, number, number]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(pixel(x, y), (y * width + x) * 4);
  return { width, height, data };
}

/** The value the model reads at a column and row of one channel. */
const at = (input: Float32Array, channel: number, x: number, y: number) => input[channel * SIDE * SIDE + y * SIDE + x]!;

describe('the image as the model reads it', () => {
  it('is three planes of 224 by 224 values, red then green then blue', () => {
    expect(MODEL_INPUT_SIDE).toBe(SIDE);
    expect(prepareModelInput(imageOf(300, 500, () => [10, 20, 30, 255]))).toHaveLength(3 * SIDE * SIDE);
  });

  it('reads a plain image as its colour everywhere, rescaled and normalised as the model was trained', () => {
    const input = prepareModelInput(imageOf(300, 500, () => [200, 100, 50, 255]));

    for (const [channel, value] of [200, 100, 50].entries()) {
      for (const [x, y] of [
        [0, 0],
        [223, 223],
        [17, 140],
      ] as const)
        expect(at(input, channel, x, y)).toBeCloseTo(normalised(value, channel), 5);
    }
  });

  it('lays transparent areas on white', () => {
    const input = prepareModelInput(imageOf(224, 224, () => [0, 0, 0, 0]));
    const half = prepareModelInput(imageOf(224, 224, () => [0, 0, 0, 128]));

    for (const channel of [0, 1, 2]) {
      expect(at(input, channel, 100, 100)).toBeCloseTo(normalised(255, channel), 5);
      expect(at(half, channel, 100, 100)).toBeCloseTo(normalised(255 * (1 - 128 / 255), channel), 4);
    }
  });

  it('keeps the middle of a wide image, at its size when its short side is already 224', () => {
    // Each pixel's red is half its column, in whole values: the middle 224 columns start at column 112.
    const input = prepareModelInput(imageOf(448, 224, (x) => [Math.floor(x / 2), 0, 0, 255]));

    for (const x of [0, 50, 223]) expect(at(input, 0, x, 7)).toBeCloseTo(normalised(Math.floor((112 + x) / 2), 0), 5);
  });

  it('keeps the middle of a tall image', () => {
    const input = prepareModelInput(imageOf(224, 448, (_, y) => [0, Math.floor(y / 2), 0, 255]));

    for (const y of [0, 50, 223]) expect(at(input, 1, 9, y)).toBeCloseTo(normalised(Math.floor((112 + y) / 2), 1), 5);
  });

  it('reduces a large image so that a linear ramp stays the same ramp', () => {
    // At half size, output column j is centred between input columns 2j and 2j + 1: on a ramp
    // whose value is the column, it reads 2j + 0.5. The ramp stops at 255; the columns checked
    // read only below it, and away from the left edge, where the filter is cut short.
    const input = prepareModelInput(imageOf(448, 448, (x) => [Math.min(x, 255), 0, 0, 255]));

    for (const x of [5, 50, 120]) expect(at(input, 0, x, 100)).toBeCloseTo(normalised(2 * x + 0.5, 0), 5);
  });

  it('reduces a wide image, then keeps its middle', () => {
    // Reduced to half, 448 wide, its middle starts at column 112, centred on input column 224 + 2x + 1.
    // A ramp starting at column 224 so reads 2x + 0.5 there.
    const input = prepareModelInput(imageOf(896, 448, (x) => [Math.min(Math.max(x - 224, 0), 255), 0, 0, 255]));

    for (const x of [5, 50, 120]) expect(at(input, 0, x, 100)).toBeCloseTo(normalised(2 * x + 0.5, 0), 5);
  });

  it('reads detail finer than its pixels as their mean, never as one of them', () => {
    // One white column in three, reduced to a third: each pixel of the model covers three
    // columns, one of them white, so it reads the mean, 85, and not whichever column it falls on.
    const input = prepareModelInput(imageOf(672, 672, (x) => (x % 3 === 1 ? [255, 255, 255, 255] : [0, 0, 0, 255])));

    for (const x of [10, 100, 200])
      expect(Math.abs(at(input, 0, x, 50) - normalised(85, 0))).toBeLessThan(normalised(90, 0) - normalised(85, 0));
  });

  it('enlarges a small image to 224 on its short side', () => {
    const input = prepareModelInput(imageOf(20, 10, () => [30, 60, 90, 255]));

    expect(input).toHaveLength(3 * SIDE * SIDE);
    expect(at(input, 2, 223, 223)).toBeCloseTo(normalised(90, 2), 5);
  });

  it('gives the same values for the same pixels, and leaves the pixels untouched', () => {
    const image = imageOf(333, 251, (x, y) => [(x * 7 + y) % 256, (x * y) % 256, (y * 3) % 256, (x + y) % 256]);
    const before = image.data.slice();

    expect(prepareModelInput(image)).toEqual(prepareModelInput(image));
    expect(image.data).toEqual(before);
  });
});
