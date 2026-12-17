/// <reference types="node" />
// The test reads the font files of the selection from disk, as the page fetches them.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { generateBrandGuide, type BrandGuide, type BrandGuideInputs } from '../core/brand-guide.ts';
import { exportLogo, insideOf } from './logo-export.ts';

/** A small source image of five distinct colours, one row. */
const PIXELS = {
  width: 5,
  height: 1,
  data: new Uint8ClampedArray(
    [
      [120, 140, 90],
      [150, 110, 100],
      [100, 130, 160],
      [240, 236, 228],
      [160, 120, 60],
    ].flatMap((rgb) => [...rgb, 255]),
  ),
};

const guideOf = (inputs: Omit<BrandGuideInputs, 'pixels'> = {}) => generateBrandGuide({ pixels: PIXELS, ...inputs });

/** The font files of the family of the headings, Latin first then Latin-extended, as the sheet declares them. */
function fontFilesOnDisk(guide: BrandGuide): Uint8Array[] {
  const slug = guide.typography.settings.headings.family.toLowerCase().replace(/ /g, '-');
  return ['latin', 'latin-ext'].map((subset) =>
    readFileSync(
      new URL(
        `../../node_modules/@fontsource-variable/${slug}/files/${slug}-${subset}-wght-normal.woff2`,
        import.meta.url,
      ),
    ),
  );
}

/** The logo export written for an English page, as most tests read it. */
const logoOf = (guide: BrandGuide) => exportLogo(guide, fontFilesOnDisk(guide), 'en');

/** Whether a text is well-formed XML, as far as SVG needs: every tag closed in order, every attribute quoted, every ampersand an entity, no comment holding "--". */
function isWellFormed(document: string): boolean {
  const comments = [...document.matchAll(/<!--(.*?)-->/gs)].map(([, inside]) => inside!);
  if (comments.some((inside) => inside.includes('--') || inside.endsWith('-'))) return false;
  const xml = document.replace(/<!--.*?-->/gs, '');
  const open: string[] = [];
  for (const [, closing, name, , selfClosing] of xml.matchAll(
    /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/g,
  )) {
    if (closing) {
      if (open.pop() !== name) return false;
    } else if (!selfClosing) open.push(name!);
  }
  const tags = xml.replace(/<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/g, '');
  return open.length === 0 && !/[<>]/.test(tags) && !/&(?!(amp|lt|gt|quot|apos);)/.test(xml);
}

describe('the logo export of a brand guide', () => {
  it('holds the kept mark and the brand name drawn as outlines, named by a title', () => {
    const guide = guideOf({ brandName: 'Atelier Brume' });

    const svg = logoOf(guide);

    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="[^"]+" role="img">/);
    expect(svg).toContain('<title>Atelier Brume</title>');
    expect(svg).toContain(insideOf(guide.logo.mark.svg));
    expect(svg).not.toContain('<text');
    // One outline for each letter of the name: the space draws nothing.
    const outlines = svg
      .slice(svg.indexOf(insideOf(guide.logo.mark.svg)) + insideOf(guide.logo.mark.svg).length)
      .match(/<path d="M/g);
    expect(outlines).toHaveLength('AtelierBrume'.length);
  });

  it('holds the mark alone when the mark holds the brand name: the name is not set beside it again', () => {
    const guide = guideOf({
      brandName: 'Tour Nord',
      keptProposals: { mark: { family: 'name-stacked', variant: null } },
    });

    const svg = logoOf(guide);

    expect(guide.logo.mark.holdsName).toBe(true);
    expect(svg).toMatch(
      /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 (\d+) \1" role="img"><title>Tour Nord<\/title>/,
    );
    expect(svg.replace(/<title>.*<\/title>/, '')).toBe(
      svg.replace(/<title>.*<\/title>/, '').replace(insideOf(guide.logo.mark.svg), insideOf(guide.logo.mark.svg)),
    );
    // Nothing but the mark after its title: no outline of a name, no text.
    expect(svg.slice(svg.indexOf('</title>') + '</title>'.length)).toBe(`${insideOf(guide.logo.mark.svg)}</svg>\n`);
  });

  it('is a well-formed, standalone file in the colours of the palette alone, whatever mark proposal is kept', () => {
    for (const intent of [
      { organicGeometric: 0, structuredLoose: 1, calmEnergetic: 1 },
      { organicGeometric: 1, structuredLoose: 0, classicModern: 1 },
    ]) {
      for (const { family, variant } of guideOf({ intent }).markProposals) {
        const guide = guideOf({ intent, keptProposals: { mark: { family, variant } } });

        const svg = logoOf(guide);

        expect(svg).toContain(insideOf(guide.logo.mark.svg));
        expect(guide.logo.mark.family).toBe(family);
        expect(isWellFormed(svg)).toBe(true);
        // Nothing is fetched: no image, no style sheet, no address but the namespace and the clip of a cut-out mark.
        expect(svg).not.toMatch(/<image|<style|<use|@import|href=/);
        expect(svg.match(/https?:\/\/[^"]*/g)).toEqual(['http://www.w3.org/2000/svg']);
        const palette = Object.values(guide.palette).map(({ colour }) => colour);
        for (const [colour] of svg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) expect(palette).toContain(colour);
        expect(svg).not.toMatch(/(fill|stroke)="(?!#|none|url\(#)/);
      }
    }
  });

  it('writes a brand name that holds the characters of markup as text', () => {
    const guide = guideOf({ brandName: 'Fil & <Aiguille> "co"' });

    const svg = logoOf(guide);

    expect(isWellFormed(svg)).toBe(true);
    expect(svg).toContain('<title>Fil &amp; &lt;Aiguille&gt; &quot;co&quot;</title>');
  });

  it('draws the brand name in capitals when the headings are set in capitals', () => {
    const modern = { classicModern: 1 };
    const withoutTitle = (svg: string) => svg.replace(/<title>.*<\/title>/, '');

    const lowercase = guideOf({ brandName: 'atelier', intent: modern });
    const capitals = guideOf({ brandName: 'ATELIER', intent: modern });

    expect(lowercase.typography.settings.headings.uppercase).toBe(true);
    expect(withoutTitle(logoOf(lowercase))).toBe(withoutTitle(logoOf(capitals)));
    // The title keeps the name as it was given.
    expect(logoOf(lowercase)).toContain('<title>atelier</title>');
  });

  it('draws letters of Latin-extended from the file that holds them', () => {
    // Both letters are missing from the Latin file: drawn from it, they would both be the same empty box.
    const outlinesOf = (brandName: string) =>
      logoOf(guideOf({ brandName: `A${brandName}` })).replace(/^.*<g fill[^>]*>/, '');

    expect(outlinesOf('Ł')).not.toBe(outlinesOf('Ħ'));
    expect(outlinesOf('Ł')).not.toContain('<text');
  });

  it('sets as text, naming its typeface and where to obtain it, a brand name its typeface cannot draw', () => {
    const guide = guideOf({ brandName: 'MAISON 東京' });
    const { family, generic, weight } = guide.typography.settings.headings;
    const { source } = guide.typography.families.find(({ name }) => name === family)!;

    const svg = logoOf(guide);

    expect(isWellFormed(svg)).toBe(true);
    expect(svg).toMatch(/<text [^>]*>MAISON 東京<\/text>/);
    expect(svg).toContain(`font-family="'${family}', ${generic}"`);
    expect(svg).toContain(`font-weight="${weight}"`);
    expect(svg).toMatch(new RegExp(`<!-- [^>]*${family}[^>]*${source.replace(/[.+]/g, '\\$&')}[^>]* -->`));
    // The name is not also drawn: no outline follows the mark.
    expect(svg.slice(svg.indexOf(insideOf(guide.logo.mark.svg)) + insideOf(guide.logo.mark.svg).length)).not.toContain(
      '<path',
    );
  });

  it('says in the language of the page which typeface a name set as text needs', () => {
    const guide = guideOf({ brandName: 'MAISON 東京' });
    const { family } = guide.typography.settings.headings;

    const french = exportLogo(guide, fontFilesOnDisk(guide), 'fr');

    expect(french).toMatch(
      new RegExp(
        `<!-- Le nom de la marque est composé en ${family} \\(SIL Open Font License 1\\.1\\), à installer depuis https://[^ ]+\u00a0; ailleurs, il s’affiche dans un autre caractère\\. -->`,
      ),
    );
    expect(french.replace(/<!--.*?-->/, '')).toBe(logoOf(guide).replace(/<!--.*?-->/, ''));
  });
});
