/** The singular palette proposal: the extracted colours, with a colour the extraction left out as the accent (#52). */
import { describe, expect, it } from 'vitest';
import { completeIntent } from './intent.ts';
import { labFromRgb, type Lab } from './oklab.ts';
import { proposePalettes } from './palette.ts';
import { rgbOf } from './brand-guide.test-helpers.ts';

const lab = (hex: string): Lab => labFromRgb(...rgbOf(hex));
/** The colours the extraction keeps from the author's photograph of Casa Luis Barragán (#52), with their shares. */
const EXTRACTED = [
  { lab: lab('#704844'), share: 0.379 },
  { lab: lab('#281717'), share: 0.303 },
  { lab: lab('#dbd3cd'), share: 0.146 },
  { lab: lab('#a17b73'), share: 0.133 },
  { lab: lab('#d6b868'), share: 0.039 },
];
/** The pink the search finds in it, left out by the extraction. */
const PINK = { lab: lab('#8d465d'), share: 0.031 };
const intent = completeIntent({});

describe('the singular palette proposal', () => {
  it('comes last, with the background of the first proposal and the colour left out as its accent', () => {
    const proposals = proposePalettes(EXTRACTED, intent, PINK);
    const singular = proposals.at(-1)!;

    expect(singular.kind).toBe('singular');
    expect(singular.palette.background).toEqual(proposals[0]!.palette.background);
    const accent = lab(singular.palette.accent.colour);
    // The accent keeps the pink's hue; only its lightness and colourfulness may be adjusted.
    const hue = (colour: Lab) => Math.atan2(colour[2], colour[1]);
    expect(Math.abs(hue(accent) - hue(PINK.lab))).toBeLessThan(0.15);
  });

  it('makes room for its accent by leaving out the colour nearest to it, so that the gold stays', () => {
    const singular = proposePalettes(EXTRACTED, intent, PINK).at(-1)!;
    const hue = (colour: Lab) => Math.atan2(colour[2], colour[1]);
    const gold = lab('#d6b868');
    const kept = [singular.palette.primary, singular.palette.secondary].map(({ colour }) => lab(colour));
    // The gold keeps its hue, whatever lightness the palette gives it.
    expect(kept.some((colour) => Math.abs(hue(colour) - hue(gold)) < 0.15)).toBe(true);
  });

  it('leaves every other proposal as it is', () => {
    expect(proposePalettes(EXTRACTED, intent, PINK).slice(0, -1)).toEqual(proposePalettes(EXTRACTED, intent));
  });

  it('is not offered when no colour was left out', () => {
    expect(proposePalettes(EXTRACTED, intent).map(({ kind }) => kind)).not.toContain('singular');
  });
});
