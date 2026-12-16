// @vitest-environment happy-dom
/**
 * The sheet as drawn by the renderer: which sheet pages it holds, and which of them wear the brand guide's own
 * colours as fields (#64). Layout and sizes are measured in a browser, not here: happy-dom lays nothing out.
 */
import { describe, expect, it } from 'vitest';
import { generateBrandGuide, type BrandGuide, type SourcePixels } from '../core/brand-guide.ts';
import { renderSheet } from './render-sheet.ts';

/** A small image of mid-tones, as the page test reads. */
const pixels: SourcePixels = (() => {
  const colours = [[120, 140, 90], [150, 110, 100], [100, 130, 160], [140, 140, 140], [160, 120, 60]];
  return { width: colours.length, height: 1, data: new Uint8ClampedArray(colours.flatMap((colour) => [...colour, 255])) };
})();

const colour = (hex: string, pairedWith: 'background' | 'text') => ({ colour: hex, pairedWith, contrast: 5 });

/** A brand guide with a palette written by hand: a deep blue primary, far from the cream background, and a pale grey secondary. */
const guide: BrandGuide = {
  ...generateBrandGuide({ pixels, brandName: 'Atelier Brume' }),
  palette: {
    background: colour('#f4f1ea', 'text'),
    text: colour('#111111', 'background'),
    primary: colour('#2a3d66', 'background'),
    secondary: colour('#c9c3b5', 'text'),
    accent: colour('#dd5500', 'text'),
  },
};

const drawn = (language: 'fr' | 'en' = 'fr') => {
  const sheet = document.createElement('div');
  document.body.append(sheet);
  renderSheet(sheet, guide, language);
  return [...sheet.querySelectorAll<HTMLElement>('.sheet-page')];
};

/** The colours a sheet page sets for itself: its surface, its text and the rule of its heading. */
const coloursOf = (page: HTMLElement) => ['--guide-background', '--guide-text', '--guide-accent'].map((name) => page.style.getPropertyValue(name));

describe('the sheet', () => {
  it('holds six sheet pages, the cover first, each other one numbered out of six', () => {
    const pages = drawn();
    expect(pages.slice(1).map((page) => page.querySelector('.sheet-heading')!.textContent)).toEqual(['logo', 'palette', 'typographie', 'typographie et espacement', 'espacement et angles']);
    expect(pages.slice(1).map((page) => page.querySelector('.sheet-page-foot')!.lastElementChild!.textContent)).toEqual(['02 / 06', '03 / 06', '04 / 06', '05 / 06', '06 / 06']);
    expect(pages[0]!.querySelector('.sheet-page-foot')).toBeNull();
  });

  it('makes the cover one field of the colour farther from the background, everything on it in the colour paired with it', () => {
    expect(coloursOf(drawn()[0]!)).toEqual(['#2a3d66', '#f4f1ea', '#f4f1ea']);
  });

  it('says the brand name once on the cover, with the name of the document and no logo', () => {
    const cover = drawn('en')[0]!;
    expect(cover.querySelector('.sheet-cover-name')!.textContent).toBe('Atelier Brume');
    expect(cover.textContent!.split('Atelier Brume')).toHaveLength(2);
    expect(cover.querySelector('.sheet-heading')!.textContent).toBe('brand guide');
    expect(cover.querySelector('.sheet-logo')).toBeNull();
  });

  it('makes the typography page one field of the other colour, its text and rule in the colour paired with it', () => {
    expect(coloursOf(drawn()[3]!)).toEqual(['#c9c3b5', '#111111', '#111111']);
  });

  it('leaves the logo, palette, type and spacing, and spacing and corners pages on the background', () => {
    const pages = drawn();
    for (const page of [pages[1]!, pages[2]!, pages[4]!, pages[5]!]) expect(coloursOf(page)).toEqual(['', '', '']);
  });
});
