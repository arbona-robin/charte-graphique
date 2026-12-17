// @vitest-environment happy-dom
/**
 * The sheet as drawn by the renderer: which sheet pages it holds, which of them wear the brand guide's own colours
 * as fields (#64), what the type and spacing page draws and notes (#67), and how the corner is drawn (#68): its
 * geometry is the drawing's own numbers. Layout and sizes are measured in a browser, not here: happy-dom lays nothing out.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { generateBrandGuide, type BrandGuide, type SizeName, type SourcePixels } from '../core/brand-guide.ts';
import { renderSheet } from './render-sheet.ts';

/** A small image of mid-tones, as the page test reads. */
const pixels: SourcePixels = (() => {
  const colours = [
    [120, 140, 90],
    [150, 110, 100],
    [100, 130, 160],
    [140, 140, 140],
    [160, 120, 60],
  ];
  return {
    width: colours.length,
    height: 1,
    data: new Uint8ClampedArray(colours.flatMap((colour) => [...colour, 255])),
  };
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

const drawn = (language: 'fr' | 'en' = 'fr', shown: BrandGuide = guide) => {
  const sheet = document.createElement('div');
  document.body.append(sheet);
  renderSheet(sheet, shown, language);
  return [...sheet.querySelectorAll<HTMLElement>('.sheet-page')];
};

/** The colours a sheet page sets for itself: its surface, its text and the rule of its heading. */
const coloursOf = (page: HTMLElement) =>
  ['--guide-background', '--guide-text', '--guide-accent'].map((name) => page.style.getPropertyValue(name));

describe('the sheet', () => {
  it('holds six sheet pages, the cover first, each other one numbered out of six', () => {
    const pages = drawn();
    expect(pages.slice(1).map((page) => page.querySelector('.sheet-heading')!.textContent)).toEqual([
      'logo',
      'palette',
      'typographie',
      'typographie et espacement',
      'espacement et angles',
    ]);
    expect(pages.slice(1).map((page) => page.querySelector('.sheet-page-foot')!.lastElementChild!.textContent)).toEqual(
      ['02 / 06', '03 / 06', '04 / 06', '05 / 06', '06 / 06'],
    );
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

/** The same brand guide, its palette kept as the vivid proposal: its background is the palette's most colourful colour. */
const vivid: BrandGuide = {
  ...guide,
  paletteProposals: [
    { kind: 'light', palette: { ...guide.palette } },
    { kind: 'vivid', palette: guide.palette },
  ],
};

describe('the sheet of a vivid palette', () => {
  it('leaves the cover on the background, its faint mark in its own colours', () => {
    const cover = drawn('fr', vivid)[0]!;
    expect(coloursOf(cover)).toEqual(['', '', '']);
    expect(cover.classList.contains('is-field')).toBe(false);
    expect(cover.querySelector('.sheet-cover-motif')!.innerHTML).not.toContain('currentColor');
  });

  it('keeps the typography page a field of the colour nearer the background', () => {
    expect(coloursOf(drawn('fr', vivid)[3]!)).toEqual(['#c9c3b5', '#111111', '#111111']);
  });

  it('makes the spacing and corners page the field the cover leaves, its bands and the corner in the colour paired with it', () => {
    const page = drawn('fr', vivid)[5]!;
    expect(coloursOf(page)).toEqual(['#2a3d66', '#f4f1ea', '#f4f1ea']);
    expect(page.classList.contains('is-field')).toBe(true);
  });

  it('leaves the logo, palette and type and spacing pages on the background', () => {
    const pages = drawn('fr', vivid);
    for (const page of [pages[1]!, pages[2]!, pages[4]!]) expect(coloursOf(page)).toEqual(['', '', '']);
  });
});

/** The brand guide with a type scale and a spacing scale written by hand, with the values of a reference image's. */
const withScales = (sizes: [SizeName, number, number][], steps: number[]): BrandGuide => ({
  ...guide,
  typeScale: { ratio: 1.2, sizes: sizes.map(([name, size, leading]) => ({ name, size, leading })) },
  spacingScale: (['xs', 's', 'm', 'l', 'xl'] as const).map((name, rank) => ({ name, size: steps[rank]! })),
});
/** Six sizes, as for duncanson-romantic-landscape.jpg. */
const sixSizes = withScales(
  [
    ['caption', 13, 1.6],
    ['body', 16, 1.6],
    ['subheading', 19, 1.28],
    ['heading', 23, 1.25],
    ['title', 28, 1.21],
    ['display', 33, 1.18],
  ],
  [4, 8, 20, 36, 72],
);
/** Five sizes, as for myers-italians-in-jefferson-park.jpg. */
const fiveSizes = withScales(
  [
    ['caption', 12, 1.41],
    ['body', 16, 1.41],
    ['subheading', 24, 1.19],
    ['heading', 35, 1.12],
    ['title', 52, 1.06],
  ],
  [4, 8, 12, 24, 48],
);
/** Two sizes, as for synthetic-vivid-bands.png. */
const twoSizes = withScales(
  [
    ['body', 16, 1.4],
    ['title', 54, 1.05],
  ],
  [4, 8, 12, 24, 48],
);

/** What stands on each row of the drawing of the type and spacing page, in order, as its grid lays it out. */
const rowsOf = (page: HTMLElement, selector: string) => {
  const rows = new Map<string, string[]>();
  for (const cell of page.querySelectorAll<HTMLElement>('.sheet-sample > *'))
    rows.set(cell.style.gridRow, [
      ...(rows.get(cell.style.gridRow) ?? []),
      ...(cell.matches(selector) ? [cell.textContent!] : []),
    ]);
  return [...rows.values()].filter((row) => row.length > 0);
};
/** The lines of the type and spacing page, in order: each text, then the name of its size and its values as noted beside it. */
const linesOf = (page: HTMLElement) => rowsOf(page, '.sheet-sample-text, .sheet-sample-size, .sheet-sample-values');

describe('the type and spacing page', () => {
  it('sets every size of a scale of six once, the brand name at the display size, each noted with its true values', () => {
    expect(linesOf(drawn('fr', sixSizes)[4]!)).toEqual([
      ['Atelier Brume', 'grand titre', '33/1,18'],
      ['Carnet de printemps', 'titre', '28/1,21'],
      ['L’atelier', 'titre de section', '23/1,25'],
      ['Une nouvelle collection', 'intertitre', '19/1,28'],
      ['Voix ambiguë d’un cœur qui, au zéphyr, préfère les jattes de kiwis.', 'texte courant', '16/1,6'],
      ['Photographie de l’atelier, printemps.', 'légende', '13/1,6'],
    ]);
  });

  it('sets every size of a scale of five once, the brand name at the title size, with no other title', () => {
    expect(linesOf(drawn('fr', fiveSizes)[4]!)).toEqual([
      ['Atelier Brume', 'titre', '52/1,06'],
      ['L’atelier', 'titre de section', '35/1,12'],
      ['Une nouvelle collection', 'intertitre', '24/1,19'],
      ['Voix ambiguë d’un cœur qui, au zéphyr, préfère les jattes de kiwis.', 'texte courant', '16/1,41'],
      ['Photographie de l’atelier, printemps.', 'légende', '12/1,41'],
    ]);
  });

  it('sets a scale of two sizes as the brand name and the paragraph alone', () => {
    expect(linesOf(drawn('fr', twoSizes)[4]!)).toEqual([
      ['Atelier Brume', 'titre', '54/1,05'],
      ['Voix ambiguë d’un cœur qui, au zéphyr, préfère les jattes de kiwis.', 'texte courant', '16/1,4'],
    ]);
  });

  it('draws each space between two lines as a band as high as its step, noted beside it with its true value', () => {
    const page = drawn('fr', sixSizes)[4]!;

    expect(rowsOf(page, '.sheet-sample-step')).toEqual([
      ['m · 20px'],
      ['l · 36px'],
      ['s · 8px'],
      ['s · 8px'],
      ['m · 20px'],
    ]);
    expect([...page.querySelectorAll<HTMLElement>('.sheet-sample-band')].map((band) => band.style.height)).toEqual([
      '20px',
      '36px',
      '8px',
      '8px',
      '20px',
    ]);
    expect(rowsOf(drawn('fr', twoSizes)[4]!, '.sheet-sample-step')).toEqual([['l · 24px']]);
  });

  it('notes the sizes in English, their values written as English writes numbers', () => {
    expect(linesOf(drawn('en', fiveSizes)[4]!)).toEqual([
      ['Atelier Brume', 'title', '52/1.06'],
      ['The workshop', 'heading', '35/1.12'],
      ['A new collection', 'subheading', '24/1.19'],
      ['The quick brown fox jumps over the lazy dog, then judges my vow.', 'body', '16/1.41'],
      ['Photograph of the workshop, spring.', 'caption', '12/1.41'],
    ]);
  });

  /** The lines under the drawing, as shown: how much it is enlarged, when it is, then the ratio of the scale. */
  const footOf = (page: HTMLElement) =>
    [...page.querySelectorAll<HTMLElement>('.sheet-sample-foot .sheet-note')]
      .filter((note) => !note.hidden)
      .map((note) => note.textContent);

  it('draws the text at its true sizes and says nothing of an enlargement where the page is not laid out', () => {
    const page = drawn('fr', twoSizes)[4]!;

    expect(page.querySelector<HTMLElement>('.sheet-sample-text')!.style.fontSize).toBe('54px');
    expect(footOf(page)).toEqual(['rapport entre deux tailles voisines de l’échelle complète\u00a0: 1,2']);
  });

  describe('laid out, as a browser would', () => {
    /**
     * A page 140 pixels high, its body 1011 wide, whose drawing is as high as its brand name is large: the brand name
     * at 54 pixels holds up to 2.5 times larger, 135 pixels. Every other measure is 0, as happy-dom gives it.
     */
    const measures: [string, keyof HTMLElement, (element: HTMLElement) => number][] = [
      ['.sheet-page-body', 'clientWidth', () => 1011],
      ['.sheet-type-and-spacing', 'clientHeight', () => 140],
      [
        '.sheet-type-and-spacing',
        'scrollHeight',
        (element) => parseFloat(element.querySelector<HTMLElement>('.sheet-sample-text')!.style.fontSize),
      ],
    ];
    const kept = new Map<string, PropertyDescriptor | undefined>();
    beforeEach(() => {
      for (const property of new Set(measures.map(([, name]) => name))) {
        kept.set(property, Object.getOwnPropertyDescriptor(HTMLElement.prototype, property));
        Object.defineProperty(HTMLElement.prototype, property, {
          configurable: true,
          get(this: HTMLElement) {
            const measure = measures.find(([selector, name]) => name === property && this.matches(selector));
            return measure ? measure[2](this) : 0;
          },
        });
      }
    });
    afterEach(() => {
      for (const [property, descriptor] of kept) {
        if (descriptor) Object.defineProperty(HTMLElement.prototype, property, descriptor);
        else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[property];
      }
    });

    it('enlarges the text and its spaces by the largest factor that holds, the notes keeping the true values', () => {
      const page = drawn('fr', twoSizes)[4]!;

      expect([...page.querySelectorAll<HTMLElement>('.sheet-sample-text')].map((text) => text.style.fontSize)).toEqual([
        '135px',
        '40px',
      ]);
      expect(page.querySelector<HTMLElement>('.sheet-sample-band')!.style.height).toBe('60px');
      expect(linesOf(page)[0]).toEqual(['Atelier Brume', 'titre', '54/1,05']);
      expect(rowsOf(page, '.sheet-sample-step')).toEqual([['l · 24px']]);
    });

    it.each([
      [
        'fr',
        'dessiné 2,5\u00a0fois plus grand\u00a0; les valeurs notées sont les vraies',
        'rapport entre deux tailles voisines de l’échelle complète\u00a0: 1,2',
      ],
      [
        'en',
        'drawn 2.5 times larger; the values noted are the true ones',
        'ratio between two neighbouring sizes of the full scale: 1.2',
      ],
    ] as const)('says how much the drawing is enlarged, then the ratio, in %s', (language, enlarged, ratio) => {
      expect(footOf(drawn(language, twoSizes)[4]!)).toEqual([enlarged, ratio]);
    });
  });
});

/** The drawing of the corner on the spacing and corners page, for a brand guide of the given corner radius. */
const cornerOf = (cornerRadius: number, language: 'fr' | 'en' = 'fr') =>
  drawn(language, { ...guide, cornerRadius })[5]!.querySelector('.sheet-corner-item')!;
/** The numbers of a drawn shape, by attribute name. */
const numbersOf = (shape: Element, ...names: string[]) => names.map((name) => Number(shape.getAttribute(name)));

describe('the corner on the spacing and corners page', () => {
  it('draws a round corner as a band of the accent, its outer edge the arc enlarged by the largest whole factor at which the whole circle holds', () => {
    // 380 / 2 = 190 holds the circle's diameter; 24 goes 7 times into 190: drawn at 168, its centre at (380 − 168, 168) = (212, 168).
    // The band is 36 thick: inside, the arc of 168 − 36 = 132 from (344, 168) back to (212, 36).
    const svg = cornerOf(24).querySelector('svg')!;

    expect(svg.getAttribute('viewBox')).toBe('0 0 380 380');
    expect(svg.querySelector('.sheet-corner-band')!.getAttribute('d')).toBe(
      'M0 0 H212 A168 168 0 0 1 380 168 V380 H344 V168 A132 132 0 0 0 212 36 H0 Z',
    );
  });

  it('draws the whole circle of the radius set 6 pixels inside the band, its centre, one radius on the diagonal and the radius noted, with no axes', () => {
    // 5 goes 38 times into 190: drawn at 190, centred at (190, 190). The circle is drawn 1 + 6 inside: r = 183, from 7 to 373 both ways.
    // The radius goes up and right at 45°: 183 / √2 ≈ 129.40, to (319.40, 60.60).
    const item = cornerOf(5);
    const construction = item.querySelector('.sheet-corner-construction')!;

    expect([...construction.children].map((shape) => shape.tagName.toLowerCase())).toEqual(['circle', 'line']);
    expect(numbersOf(construction.querySelector('circle')!, 'cx', 'cy', 'r', 'stroke-width')).toEqual([
      190, 190, 183, 2,
    ]);
    const [x1, y1, x2, y2, width] = numbersOf(
      construction.querySelector('line')!,
      'x1',
      'y1',
      'x2',
      'y2',
      'stroke-width',
    );
    expect([x1, y1, width]).toEqual([190, 190, 3]);
    expect(x2).toBeCloseTo(319.4, 1);
    expect(y2).toBeCloseTo(60.6, 1);
    expect(numbersOf(item.querySelector('.sheet-corner-centre')!, 'cx', 'cy', 'r')).toEqual([190, 190, 6]);
    expect(item.querySelector('.sheet-corner-label')!.textContent).toBe('r 5px');
    expect(item.querySelector('.sheet-corner-right-angle')).toBeNull();
  });

  it('draws a square corner as a square band with a right-angle mark and 90°, and no circle', () => {
    // The band 36 thick along the top and the right edge. The mark: 100 pixels from the corner, 6 inside the edges, its
    // angle at (380 − 100, 100) = (280, 100); "90°" stands as the radius's note does from the centre, 14 left and 26 below: (266, 126).
    const item = cornerOf(0);
    const construction = item.querySelector('.sheet-corner-construction')!;

    expect(item.querySelector('.sheet-corner-band')!.getAttribute('d')).toBe('M0 0 H380 V380 H344 V36 H0 Z');
    expect([...construction.children].map((shape) => shape.tagName.toLowerCase())).toEqual(['path']);
    expect(construction.querySelector('path')!.getAttribute('d')).toBe('M280 6 V100 H374');
    expect(numbersOf(construction.querySelector('path')!, 'stroke-width')).toEqual([3]);
    expect(item.querySelector('.sheet-corner-centre')).toBeNull();
    const label = item.querySelector('.sheet-corner-label')!;
    expect([label.textContent, ...numbersOf(label, 'x', 'y')]).toEqual(['90°', 266, 126]);
  });

  /** What a shape is drawn in: its stroke or fill, as its style sets it. */
  const paintOf = (shape: Element) => shape.getAttribute('style');

  it.each([24, 0])(
    'draws the band in the accent, the construction in the colour of the text, and again in the colour of the background where it crosses the band (radius %i)',
    (radius) => {
      // The palette guarantees the text against the background and the background against the accent (ADR 0014).
      const svg = cornerOf(radius).querySelector('svg')!;
      const band = svg.querySelector('.sheet-corner-band')!;
      const [onBackground, onBand, ...more] = svg.querySelectorAll('.sheet-corner-construction');

      expect(paintOf(band)).toBe('fill: var(--guide-accent)');
      expect(more).toEqual([]);
      expect(paintOf(onBackground!)).toBe('fill: none; stroke: var(--guide-text)');
      expect(paintOf(onBand!)).toBe('fill: none; stroke: var(--guide-background)');
      expect(onBand!.innerHTML).toBe(onBackground!.innerHTML);
      const [, clipId] = /^url\(#(.+)\)$/.exec(onBand!.getAttribute('clip-path')!)!;
      expect(svg.querySelector(`clipPath[id="${clipId}"] path`)!.getAttribute('d')).toBe(band.getAttribute('d'));
      expect(onBackground!.hasAttribute('clip-path')).toBe(false);
      for (const noted of svg.querySelectorAll('.sheet-corner-centre, .sheet-corner-label'))
        expect(paintOf(noted)).toBe('fill: var(--guide-text)');
    },
  );

  it('gives the clip of the band an id of its own each time the sheet is drawn', () => {
    const ids = [cornerOf(24), cornerOf(24)].map((item) => item.querySelector('clipPath')!.id);

    expect(new Set(ids).size).toBe(2);
    for (const id of ids) expect(document.querySelectorAll(`[id="${id}"]`)).toHaveLength(1);
  });

  it.each([
    ['fr', 24, 'border-radius: 24px · dessin agrandi ×7'],
    ['en', 24, 'border-radius: 24px · drawing enlarged ×7'],
    ['fr', 1, 'border-radius: 1px · dessin agrandi ×190'],
    // 190 goes once into 190: drawn at its true size, nothing is said of an enlargement.
    ['en', 190, 'border-radius: 190px'],
    ['fr', 0, 'border-radius: 0'],
    ['en', 0, 'border-radius: 0'],
  ] as const)(
    'says the radius in text, in %s, and how much the drawing is enlarged when it is (radius %i)',
    (language, radius, caption) => {
      const item = cornerOf(radius, language);

      expect(item.querySelector('.sheet-corner-caption')!.textContent).toBe(caption);
      expect(item.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    },
  );

  it('holds the whole circle in the drawing for every radius the derivation rule gives, from 1 to 24 pixels', () => {
    for (let radius = 1; radius <= 24; radius++) {
      const [cx, cy, r] = numbersOf(
        cornerOf(radius).querySelector('.sheet-corner-construction circle')!,
        'cx',
        'cy',
        'r',
      );

      expect(Math.min(cx! - r!, cy! - r!), `radius ${radius}`).toBeGreaterThanOrEqual(0);
      expect(Math.max(cx! + r!, cy! + r!), `radius ${radius}`).toBeLessThanOrEqual(380);
      // Wider than the band, 36 pixels, so that its inner edge is an arc too.
      expect(r!, `radius ${radius}`).toBeGreaterThan(36);
    }
  });
});
