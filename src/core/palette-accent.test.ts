/** The accent kept apart from the background (#54): seen on it by its lightness, or by its colour when its hue shows. */
import { describe, expect, it } from 'vitest';
import { rgbOf } from './brand-guide.test-helpers.ts';
import { contrastRatio } from './contrast.ts';
import { completeIntent } from './intent.ts';
import { labFromRgb, type Lab } from './oklab.ts';
import { proposePalettes } from './palette.ts';

const lab = (hex: string): Lab => labFromRgb(...rgbOf(hex));
const extracted = (shares: Record<string, number>) => Object.entries(shares).map(([hex, share]) => ({ lab: lab(hex), share }));

/** Colours as the extraction keeps them from images whose accent fell close to the background. */
const CASES = {
  // Two blues of the Medici ewer, a step of lightness apart.
  'two close blues': extracted({ '#2b538b': 0.45, '#39629b': 0.2, '#8d99a3': 0.15, '#f1ede6': 0.12, '#141618': 0.08 }),
  // Greys only, as a greyscale photograph of a street gives them.
  'greys only': extracted({ '#565656': 0.4, '#727272': 0.25, '#e8e8e8': 0.15, '#cecece': 0.1, '#121212': 0.1 }),
  // A black, a near black and light greys, as the photograph of a spacecraft gives them.
  'a near black on black': extracted({ '#000000': 0.55, '#1e1e1e': 0.2, '#48403b': 0.1, '#f3e5d8': 0.1, '#cabdb0': 0.05 }),
  // Browns and an ochre, close in lightness, as a sunny landscape gives them.
  'close browns': extracted({ '#705225': 0.4, '#4a563e': 0.2, '#949982': 0.15, '#917144': 0.15, '#0e190e': 0.1 }),
};
const INTENTS = [completeIntent({}), completeIntent({ calmEnergetic: 0 }), completeIntent({ calmEnergetic: 1 })];

/** OKLab lightness under which a hue no longer shows (the palette's own working value). */
const HUE_VISIBLE_FROM = 0.25;

describe('the accent of every proposal', () => {
  for (const [name, colours] of Object.entries(CASES)) {
    it(`stands apart from the background, ${name}`, () => {
      for (const intent of INTENTS) {
        for (const { kind, palette } of proposePalettes(colours, intent)) {
          const background = palette.background.colour;
          const accent = palette.accent.colour;
          const contrast = contrastRatio(rgbOf(background), rgbOf(accent));
          const [p, q] = [lab(background), lab(accent)];
          const hueShows = Math.min(p[0], q[0]) >= HUE_VISIBLE_FROM;
          const distance = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
          expect(contrast >= 1.75 || (hueShows && distance >= 0.16), `${kind}: ${accent} on ${background}`).toBe(true);
        }
      }
    });
  }
});
