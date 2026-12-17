import { describe, expect, it } from 'vitest';
import { generateBrandGuide, type BrandGuide } from '../core/brand-guide.ts';
import { brokenContrastRules, brokenMarkRules } from './contrast-rules.ts';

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

    expect(broken.some((rule) => rule.includes(`palette proposal 2 (${second.kind})`) && rule.includes('7:1'))).toBe(
      true,
    );
    expect(broken.every((rule) => !rule.includes('palette proposal 1 '))).toBe(true);
  });

  it('names the role that cannot be read against the role it is paired with', () => {
    const guide = blackOnWhite();
    const { palette } = guide.paletteProposals[0]!;
    palette.accent.colour = palette[palette.accent.pairedWith].colour;

    expect(brokenContrastRules(guide)).toEqual([
      expect.stringMatching(/^palette proposal 1 \(\w+\): accent reaches 1:1 against the \w+, under 3:1$/),
      expect.stringMatching(/^palette proposal 1 \(\w+\): accent states a contrast of .+:1 but reaches 1:1$/),
    ]);
  });

  it('names the accent that cannot be seen on the background', () => {
    const guide = blackOnWhite();
    const { palette } = guide.paletteProposals[0]!;
    palette.accent.colour = palette.background.colour;

    expect(brokenContrastRules(guide)).toContainEqual(
      expect.stringMatching(/^palette proposal 1 \(\w+\): accent cannot be seen on the background$/),
    );
  });

  it('names the role that states more contrast than it reaches', () => {
    const guide = blackOnWhite();
    guide.paletteProposals[0]!.palette.text.contrast = 22;

    expect(brokenContrastRules(guide)).toEqual([
      expect.stringMatching(/^palette proposal 1 \(\w+\): text states a contrast of 22:1 but reaches 21:1$/),
    ]);
  });
});

describe('the contrast rules of the marks of a brand guide', () => {
  it('finds nothing broken in a generated brand guide, whatever palette is kept', () => {
    const { paletteProposals } = blackOnWhite();
    const data = new Uint8ClampedArray([255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 255]);

    paletteProposals.forEach((_, palette) => {
      expect(
        brokenMarkRules(generateBrandGuide({ pixels: { width: 4, height: 1, data }, keptProposals: { palette } })),
      ).toEqual([]);
    });
  });

  it('names every candidate, proposed or not, whose main colour cannot be told from the background', () => {
    const guide = blackOnWhite();
    const last = guide.markCandidates.at(-1)!;
    last.svg = last.svg.replaceAll(last.mainColour, guide.palette.background.colour);
    last.mainColour = guide.palette.background.colour;

    expect(brokenMarkRules(guide)).toEqual([
      `mark candidate ${last.family}: main colour reaches 1:1 against the background, under 3:1`,
    ]);
  });

  it('names the candidate that does not draw in the main colour it states', () => {
    const guide = blackOnWhite();
    const first = guide.markCandidates[0]!;
    first.svg = first.svg.replaceAll(first.mainColour, guide.palette.background.colour);

    expect(brokenMarkRules(guide)).toEqual([
      `mark candidate ${first.family}: main colour ${first.mainColour} is not drawn`,
    ]);
  });
});
