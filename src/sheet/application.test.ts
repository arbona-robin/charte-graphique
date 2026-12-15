import { describe, expect, it } from 'vitest';
import type { SizeName, TypeScale } from '../core/brand-guide.ts';
import { cardFaces, cardTitleSize, filledButton, motifInOneColour, outlinedButton, titleSizeInUse, withLabels } from './application.ts';

const colour = (hex: string, pairedWith: 'background' | 'text') => ({ colour: hex, pairedWith, contrast: 5 });
const palette = (primaryWith: 'background' | 'text', secondaryWith: 'background' | 'text') => ({
  background: colour('#f0f0f0', 'text'),
  text: colour('#111111', 'background'),
  primary: colour('#3355aa', primaryWith),
  secondary: colour('#aa5533', secondaryWith),
  accent: colour('#ddaa00', 'text'),
});
const size = (name: SizeName, px: number) => ({ name, size: px, leading: 1.4 });

describe('the buttons of the application page', () => {
  it('fills a button with the primary when the palette pairs it with the background, its label in the background colour', () => {
    expect(filledButton(palette('background', 'text'))).toEqual({ fill: '#3355aa', label: '#f0f0f0' });
  });

  it('fills it with the text colour when the primary is paired with the text, too pale to stand on the background', () => {
    expect(filledButton(palette('text', 'text'))).toEqual({ fill: '#111111', label: '#f0f0f0' });
  });

  it('outlines the other button in the secondary when it is paired with the background, in the text colour otherwise', () => {
    expect(outlinedButton(palette('text', 'background'))).toBe('#aa5533');
    expect(outlinedButton(palette('text', 'text'))).toBe('#111111');
  });
});

describe('the sizes of the application page', () => {
  const scale: TypeScale = { ratio: 1.25, sizes: [size('caption', 13), size('body', 16), size('heading', 25), size('title', 31)] };

  it('sets the title at the largest size up the scale within a bound', () => {
    expect(titleSizeInUse(scale, 72)).toBe(61);
  });

  it('sets the title of the card at the first size between running text and the title', () => {
    expect(cardTitleSize(scale).size).toBe(25);
  });

  it('sets it at the size of running text when the scale holds nothing between running text and the title', () => {
    expect(cardTitleSize({ ratio: 1.5, sizes: [size('body', 16), size('title', 54)] }).size).toBe(16);
  });
});

describe('the labels of the application page', () => {
  it('are set where the brand guide sets its levels apart by case and tracking, and nowhere else', () => {
    expect(withLabels('case-and-tracking')).toBe(true);
    expect(withLabels('size-and-weight')).toBe(false);
  });
});

describe('the business card', () => {
  const withColours = (primary: string, secondary: string) => ({
    ...palette('background', 'text'),
    background: colour('#f4f1ea', 'text'),
    primary: colour(primary, 'background'),
    secondary: colour(secondary, 'text'),
  });

  it('gives the recto to whichever of the primary and the secondary stands farther from the background, the verso to the other', () => {
    expect(cardFaces(withColours('#2a3d66', '#c9c3b5'))).toEqual({ recto: 'primary', verso: 'secondary' });
    expect(cardFaces(withColours('#c9c3b5', '#2a3d66'))).toEqual({ recto: 'secondary', verso: 'primary' });
  });

  it('draws the mark in one colour on the recto only where one of its own colours is the colour of the field', () => {
    expect(motifInOneColour('<svg><path fill="#2A3D66"/></svg>', '#2a3d66')).toBe(true);
    expect(motifInOneColour('<svg><path fill="#111111" stroke="#555555"/></svg>', '#2a3d66')).toBe(false);
  });
});
