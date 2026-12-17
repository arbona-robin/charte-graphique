import { describe, expect, it } from 'vitest';
import { TYPEFACE_SELECTION } from '../core/brand-guide.ts';
import rules from './typefaces.css?raw';

/** The font-face rules of the sheet, each as its declarations by property. */
const FONT_FACES = [...rules.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) =>
  Object.fromEntries([...body!.matchAll(/([a-z-]+):\s*([^;]+);/g)].map(([, property, value]) => [property!, value!])),
);

describe('the font files of the typeface selection', () => {
  it.each(TYPEFACE_SELECTION.map((family) => [family.name, family] as const))(
    'declares %s over its whole weight range, in two subsets',
    (name, family) => {
      const declared = FONT_FACES.filter((face) => face['font-family'] === `'${name}'`);

      expect(declared).toHaveLength(2);
      for (const face of declared) expect(face['font-weight']).toBe(family.weights.join(' '));
      // Latin comes last: where the two ranges overlap, the last rule declared is the one fetched.
      expect(declared[0]!.src).toMatch(/-latin-ext-wght-normal\.woff2/);
      expect(declared[1]!.src).toMatch(/-latin-wght-normal\.woff2/);
      expect(declared[1]!['unicode-range']).toMatch(/^U\+0000-00FF,/);
    },
  );

  it('declares no family outside the selection, and only upright weight-axis files of the tool’s own packages', () => {
    const names = TYPEFACE_SELECTION.map(({ name }) => `'${name}'`);

    expect(FONT_FACES).toHaveLength(2 * names.length);
    for (const face of FONT_FACES) {
      expect(names).toContain(face['font-family']);
      expect(face['font-style']).toBe('normal');
      expect(face.src).toMatch(
        /^url\('@fontsource-variable\/[a-z-]+\/files\/[a-z-]+-wght-normal\.woff2'\)\s+format\('woff2'\)$/,
      );
    }
  });
});
