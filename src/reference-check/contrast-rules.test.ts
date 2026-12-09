import { describe, expect, it } from 'vitest';
import { generateBrandGuide, type BrandGuide } from '../core/brand-guide.ts';
import { brokenContrastRules } from './contrast-rules.ts';

/** A brand guide from black and white pixels: black text on a white background. */
function blackOnWhite(): BrandGuide {
  const data = new Uint8ClampedArray([255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 255]);
  return generateBrandGuide({ pixels: { width: 4, height: 1, data } });
}

describe('the contrast rules of a brand guide', () => {
  it('finds nothing broken in a generated brand guide', () => {
    expect(brokenContrastRules(blackOnWhite())).toEqual([]);
  });

  it('names the proposal whose body text cannot be read on its background', () => {
    const guide = blackOnWhite();
    const second = guide.paletteProposals[1]!;
    second.palette.text.colour = second.palette.background.colour;

    const broken = brokenContrastRules(guide);

    expect(broken.some((rule) => rule.includes(`palette proposal 2 (${second.kind})`) && rule.includes('7:1'))).toBe(true);
    expect(broken.every((rule) => !rule.includes('palette proposal 1 '))).toBe(true);
  });

  it('names the role that cannot be read against the role it is paired with', () => {
    const guide = blackOnWhite();
    const { palette } = guide.paletteProposals[0]!;
    palette.accent.colour = palette[palette.accent.pairedWith].colour;

    expect(brokenContrastRules(guide)).toEqual([
      expect.stringMatching(/^palette proposal 1 \(\w+\): accent reaches 1:1 against the \w+, under 4\.5:1$/),
      expect.stringMatching(/^palette proposal 1 \(\w+\): accent states a contrast of .+:1 but reaches 1:1$/),
    ]);
  });

  it('names the role that states more contrast than it reaches', () => {
    const guide = blackOnWhite();
    guide.paletteProposals[0]!.palette.text.contrast = 22;

    expect(brokenContrastRules(guide)).toEqual([
      expect.stringMatching(/^palette proposal 1 \(\w+\): text states a contrast of 22:1 but reaches 21:1$/),
    ]);
  });
});
