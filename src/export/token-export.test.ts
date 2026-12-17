import { describe, expect, it } from 'vitest';
import { generateBrandGuide, type BrandGuide, type BrandGuideInputs } from '../core/brand-guide.ts';
import { exportTokens } from './token-export.ts';

/** The token export written for an English page, as most tests read it. */
const englishTokens = (guide: BrandGuide) => exportTokens(guide, 'en');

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

/** The custom properties a CSS text declares, by name. */
function propertiesOf(css: string): Record<string, string> {
  return Object.fromEntries(
    [...css.matchAll(/^\s*(--[a-z0-9-]+):\s*([^;]+);$/gm)].map(([, name, value]) => [name!, value!]),
  );
}

describe('the token export of a brand guide', () => {
  it('declares the colour of every role as a custom property', () => {
    const guide = guideOf();

    const properties = propertiesOf(englishTokens(guide));

    expect(properties['--color-background']).toBe(guide.palette.background.colour);
    expect(properties['--color-text']).toBe(guide.palette.text.colour);
    expect(properties['--color-primary']).toBe(guide.palette.primary.colour);
    expect(properties['--color-secondary']).toBe(guide.palette.secondary.colour);
    expect(properties['--color-accent']).toBe(guide.palette.accent.colour);
    expect(properties['--color-background']).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('declares how headings and running text are set: family, weight, tracking and case', () => {
    const classic = guideOf({ intent: { classicModern: 0, calmEnergetic: 1 } });
    const { headings, body } = classic.typography.settings;

    const properties = propertiesOf(englishTokens(classic));

    expect(headings.family).not.toBe(body.family);
    expect(properties['--font-headings']).toMatch(new RegExp(`^'${headings.family}', (serif|sans-serif)$`));
    expect(properties['--font-body']).toMatch(new RegExp(`^'${body.family}', (serif|sans-serif)$`));
    expect(properties['--font-weight-headings']).toBe(String(headings.weight));
    expect(properties['--font-weight-body']).toBe(String(body.weight));
    expect(properties['--font-weight-body']).toBe('500');
    expect(properties['--letter-spacing-headings']).toBe('-0.03em');
    expect(properties['--letter-spacing-body']).toBe('0em');
    expect(properties['--text-transform-headings']).toBe('none');
    expect(properties['--text-transform-body']).toBe('none');
  });

  it('declares the capitals of the headings of a modern brand guide', () => {
    const properties = propertiesOf(englishTokens(guideOf({ intent: { classicModern: 1, calmEnergetic: 0 } })));

    expect(properties['--text-transform-headings']).toBe('uppercase');
    expect(properties['--text-transform-body']).toBe('none');
    expect(properties['--letter-spacing-headings']).toBe('0.16em');
    expect(properties['--font-headings']).toBe(properties['--font-body']);
  });

  it('declares every size of the type scale and every step of the spacing scale, in pixels', () => {
    const classic = guideOf({ intent: { classicModern: 0 } });

    const properties = propertiesOf(englishTokens(classic));

    expect(classic.typeScale.sizes).toHaveLength(6);
    for (const { name, size, leading } of classic.typeScale.sizes) {
      expect(properties[`--font-size-${name}`]).toBe(`${size}px`);
      // Each size with the leading it is set on.
      expect(properties[`--line-height-${name}`]).toBe(String(leading));
    }
    expect(properties['--font-size-body']).toBe('16px');
    expect(classic.spacingScale).toHaveLength(5);
    for (const { name, size } of classic.spacingScale) expect(properties[`--space-${name}`]).toBe(`${size}px`);
  });

  it('declares no size the type scale does not hold', () => {
    const modern = guideOf({ intent: { classicModern: 1 } });

    const sizes = Object.keys(propertiesOf(englishTokens(modern))).filter((name) => name.startsWith('--font-size-'));

    expect(sizes).toEqual(['--font-size-body', '--font-size-title']);
  });

  it('declares these custom properties and no other', () => {
    const modern = guideOf({ intent: { classicModern: 1 } });

    expect(Object.keys(propertiesOf(englishTokens(modern)))).toEqual([
      '--color-background',
      '--color-text',
      '--color-primary',
      '--color-secondary',
      '--color-accent',
      '--font-headings',
      '--font-body',
      '--font-weight-headings',
      '--font-weight-body',
      '--letter-spacing-headings',
      '--letter-spacing-body',
      '--text-transform-headings',
      '--text-transform-body',
      '--font-size-body',
      '--line-height-body',
      '--font-size-title',
      '--line-height-title',
      '--space-xs',
      '--space-s',
      '--space-m',
      '--space-l',
      '--space-xl',
    ]);
  });

  it('follows each family with its generic family, for a device that does not hold it', () => {
    const generics: Record<string, string> = {
      'EB Garamond': 'serif',
      Fraunces: 'serif',
      Literata: 'serif',
      'Libre Franklin': 'sans-serif',
      Jost: 'sans-serif',
      'Atkinson Hyperlegible Next': 'sans-serif',
      Nunito: 'sans-serif',
      'Bricolage Grotesque': 'sans-serif',
      Inter: 'sans-serif',
      'Space Grotesk': 'sans-serif',
    };
    const seen = new Set<string>();

    for (const classicModern of [0, 1]) {
      for (const organicGeometric of [0, 1]) {
        for (const typography of [0, 1, 2]) {
          const guide = guideOf({ intent: { classicModern, organicGeometric }, keptProposals: { typography } });
          const properties = propertiesOf(englishTokens(guide));
          for (const use of ['headings', 'body'] as const) {
            const { family } = guide.typography.settings[use];
            seen.add(generics[family]!);
            expect(properties[`--font-${use}`]).toBe(`'${family}', ${generics[family]}`);
          }
        }
      }
    }
    expect(seen).toEqual(new Set(['serif', 'sans-serif']));
  });

  it('says, in a comment, which sizes are set as headings and which as running text', () => {
    expect(englishTokens(guideOf({ intent: { classicModern: 0 } }))).toContain(
      '  /* Set as headings: subheading, heading, title, display. Set as body: caption, body. */\n  --font-size-caption:',
    );
    expect(englishTokens(guideOf({ intent: { classicModern: 1 } }))).toContain(
      '  /* Set as headings: title. Set as body: body. */\n  --font-size-body:',
    );
  });

  it('names, in a comment, the source and the licence of each typeface', () => {
    const classic = guideOf({ intent: { classicModern: 0 } });
    const [headings, body] = classic.typography.families;

    const css = englishTokens(classic);

    expect(classic.typography.families).toHaveLength(2);
    expect(css).toContain(`/* ${headings!.name}: SIL Open Font License 1.1, ${headings!.source} */`);
    expect(css).toContain(`/* ${body!.name}: SIL Open Font License 1.1, ${body!.source} */`);
    expect(css).toContain('https://fonts.google.com/specimen/');
  });

  it('holds no font file and fetches nothing: no font-face rule, no import, no address outside a comment', () => {
    const css = englishTokens(guideOf());
    const outsideComments = css.replace(/\/\*[\s\S]*?\*\//g, '');

    expect(css).not.toMatch(/@font-face|@import|url\(|base64|woff/i);
    expect(outsideComments).not.toMatch(/https?:|\/\//);
  });

  it('opens with the brand name, which cannot close its comment', () => {
    expect(englishTokens(guideOf({ brandName: 'Maison Lune' }))).toMatch(/^\/\* Maison Lune \*\/\n/);
    expect(englishTokens(guideOf({ brandName: 'Maison\n\tLune *' }))).toMatch(/^\/\* Maison Lune \* \*\/\n/);

    const css = englishTokens(guideOf({ brandName: 'a */ body { display: none } /* b' }));
    const outsideComments = css.replace(/\/\*[\s\S]*?\*\//g, '');

    expect(outsideComments).not.toContain('display');
    expect(outsideComments.trim()).toMatch(/^:root \{[^{}]*\}$/);
  });

  it('gives the same text for the same brand guide, and another when a kept proposal changes', () => {
    const first = guideOf();
    const other = guideOf({ keptProposals: { palette: 1, typography: 1 } });

    expect(other.palette.background.colour).not.toBe(first.palette.background.colour);
    expect(other.typography.settings.headings.family).not.toBe(first.typography.settings.headings.family);
    expect(englishTokens(guideOf())).toBe(englishTokens(first));
    expect(propertiesOf(englishTokens(other))['--color-background']).toBe(other.palette.background.colour);
    expect(propertiesOf(englishTokens(other))['--font-headings']).toContain(
      `'${other.typography.settings.headings.family}'`,
    );
    expect(englishTokens(other)).not.toBe(englishTokens(first));
  });

  it('writes its comments in the language of the page, its code in that of CSS', () => {
    const classic = guideOf({ intent: { classicModern: 0 } });
    const [headings] = classic.typography.families;

    const french = exportTokens(classic, 'fr');

    expect(french).toContain(
      '  /* Tailles des titres\u00a0: subheading, heading, title, display. Tailles du texte courant\u00a0: caption, body. */\n  --font-size-caption:',
    );
    expect(french).toContain(`/* ${headings!.name}\u00a0: SIL Open Font License 1.1, ${headings!.source} */`);
    expect(propertiesOf(french)).toEqual(propertiesOf(englishTokens(classic)));
  });
});
