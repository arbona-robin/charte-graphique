/** The search for a colour of the image that the extraction left out (#52). */
import { describe, expect, it } from 'vitest';
import { findDistinctColour } from './extract-colours.ts';
import { labFromRgb, type Lab } from './oklab.ts';
import { pixelsOf, times, type Rgb } from './brand-guide.test-helpers.ts';

const lab = ([r, g, b]: Rgb): Lab => labFromRgb(r, g, b);
const NEUTRALS: Rgb[] = [
  [240, 236, 230],
  [40, 30, 28],
  [120, 80, 60],
];
/** An image of the neutrals, 98 pixels each, and the given pixels besides. */
const imageWith = (extra: Rgb[]) => pixelsOf([...NEUTRALS.flatMap((colour) => times(98, colour)), ...extra]);
const kept = NEUTRALS.map(lab);

describe('a colour of the image that the extraction left out', () => {
  it('is found when a colourful hue far from every kept colour covers enough of the image', () => {
    const red: Rgb = [200, 30, 40];
    const found = findDistinctColour(imageWith(times(6, red)), kept);

    expect(found).toBeDefined();
    expect(found!.share).toBeCloseTo(6 / 300, 5);
    // The colour found is the red's own: its hue, in OKLab, is the red's.
    expect(Math.hypot(found!.lab[1] - lab(red)[1], found!.lab[2] - lab(red)[2])).toBeLessThan(0.01);
  });

  it('is not found when that hue covers less than a hundredth of the image', () => {
    expect(findDistinctColour(imageWith(times(2, [200, 30, 40])), kept)).toBeUndefined();
  });

  it('is not found when the colourful pixels are close to a kept colour', () => {
    expect(findDistinctColour(imageWith(times(6, [130, 85, 60])), kept)).toBeUndefined();
  });

  it('is not found when the colourful pixels share the hue of a kept colour, however darker or duller', () => {
    const red: Rgb = [200, 30, 40];
    // A dark red, from a red wall in shadow: the same hue as the red kept, far from it in colourfulness.
    expect(findDistinctColour(imageWith(times(6, [95, 18, 10])), [...kept, lab(red)])).toBeUndefined();
  });

  it('is found when the colourful pixels share the hue of a kept colour but are much more vivid', () => {
    // A vivid red umbrella on a beach whose browns are kept: the same hue, far more colourful.
    const found = findDistinctColour(imageWith(times(6, [190, 50, 30])), kept);

    expect(found).toBeDefined();
  });

  it('is not found in an image with no colour', () => {
    expect(
      findDistinctColour(pixelsOf([...times(150, [20, 20, 20]), ...times(150, [230, 230, 230])]), [
        lab([20, 20, 20]),
        lab([230, 230, 230]),
      ]),
    ).toBeUndefined();
  });
});
