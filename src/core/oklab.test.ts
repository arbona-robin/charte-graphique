import { expect, it } from 'vitest';
import { hexFromRgb, rgbFromHex } from './oklab.ts';

it('reads the sRGB bytes of a colour written in hexadecimal', () => {
  // The tokens' light ink and background, read by hand.
  expect(rgbFromHex('#0b1024')).toEqual([11, 16, 36]);
  expect(rgbFromHex('#f3f0e6')).toEqual([243, 240, 230]);
});

it('reads back what it writes', () => {
  expect(rgbFromHex(hexFromRgb([0, 128, 255]))).toEqual([0, 128, 255]);
});
