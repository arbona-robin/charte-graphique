import { describe, expect, it } from 'vitest';
import { fieldColours, motifInOneColour, pageFields } from './fields.ts';

const colour = (hex: string, pairedWith: 'background' | 'text') => ({ colour: hex, pairedWith, contrast: 5 });
const palette = (primary: string, secondary: string) => ({
  background: colour('#f4f1ea', 'text'),
  text: colour('#111111', 'background'),
  primary: colour(primary, 'background'),
  secondary: colour(secondary, 'text'),
  accent: colour('#ddaa00', 'text'),
});

describe('the fields of the sheet pages', () => {
  it('gives the cover to whichever of the primary and the secondary stands farther from the background, the typography page to the other', () => {
    expect(pageFields(palette('#2a3d66', '#c9c3b5'), 'light')).toEqual({ cover: 'primary', typography: 'secondary' });
    expect(pageFields(palette('#c9c3b5', '#2a3d66'), 'dark')).toEqual({ cover: 'secondary', typography: 'primary' });
    expect(pageFields(palette('#2a3d66', '#c9c3b5'), undefined)).toEqual({ cover: 'primary', typography: 'secondary' });
  });

  it('on a vivid palette leaves the cover on the background and gives its colour to the spacing and corners page', () => {
    expect(pageFields(palette('#2a3d66', '#c9c3b5'), 'vivid')).toEqual({
      typography: 'secondary',
      spacingAndCorners: 'primary',
    });
    expect(pageFields(palette('#c9c3b5', '#2a3d66'), 'vivid')).toEqual({
      typography: 'primary',
      spacingAndCorners: 'secondary',
    });
  });

  it('sets what stands on a field in the colour the palette pairs with its role, never in the accent', () => {
    expect(fieldColours(palette('#2a3d66', '#c9c3b5'), 'primary')).toEqual({ field: '#2a3d66', on: '#f4f1ea' });
    expect(fieldColours(palette('#2a3d66', '#c9c3b5'), 'secondary')).toEqual({ field: '#c9c3b5', on: '#111111' });
  });

  it('draws the mark behind the brand name in one colour only where one of its own colours is the colour of the field', () => {
    expect(motifInOneColour('<svg><path fill="#2A3D66"/></svg>', '#2a3d66')).toBe(true);
    expect(motifInOneColour('<svg><path fill="#111111" stroke="#555555"/></svg>', '#2a3d66')).toBe(false);
  });
});
