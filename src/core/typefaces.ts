/**
 * The typeface selection: the closed list of families a brand guide may use. None declares
 * a Reserved Font Name (docs/adr/0003). It is data: derivation rules read it and never
 * name a family, so replacing a family leaves the rules alone: it touches this list, the
 * font package and the font-face rules of the sheet (src/sheet/typefaces.css).
 */

/** What a family may be set as in a brand guide, headings first. */
export const TYPEFACE_USES = ['headings', 'body'] as const;

export type TypefaceUse = (typeof TYPEFACE_USES)[number];

export interface Typeface {
  /** The name of the family, as its licence gives it and as a visitor would install it. */
  name: string;
  /** The generic family that stands in for it on a device that does not hold it. */
  generic: 'serif' | 'sans-serif';
  /** Where the family sits on classic–modern: 0 is classic, 1 modern. A judgement. */
  classicModern: number;
  /** Where the family sits on organic–geometric: 0 is organic, 1 geometric. A judgement. */
  organicGeometric: number;
  /** The lightest and the heaviest weight of the family's weight axis. */
  weights: readonly [lightest: number, heaviest: number];
  /** What the family reads well as. */
  suits: readonly TypefaceUse[];
  /** The licence of the family, as an SPDX identifier. */
  licence: 'OFL-1.1';
  /** Where to obtain the family. */
  source: string;
}

/** What each licence of the typeface selection is called. A licence keeps its name in every language. */
export const LICENCE_NAMES: Record<Typeface['licence'], string> = { 'OFL-1.1': 'SIL Open Font License 1.1' };

/** Weight ranges are those of the Fontsource variable packages, read from their metadata. */
export const TYPEFACE_SELECTION = [
  {
    name: 'EB Garamond',
    generic: 'serif',
    classicModern: 0.05,
    organicGeometric: 0.3,
    weights: [400, 800],
    suits: ['headings', 'body'],
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/EB+Garamond',
  },
  {
    name: 'Fraunces',
    generic: 'serif',
    classicModern: 0.2,
    organicGeometric: 0.05,
    weights: [100, 900],
    suits: ['headings'],
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/Fraunces',
  },
  {
    name: 'Literata',
    generic: 'serif',
    classicModern: 0.15,
    organicGeometric: 0.4,
    weights: [200, 900],
    suits: ['headings', 'body'],
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/Literata',
  },
  {
    name: 'Libre Franklin',
    generic: 'sans-serif',
    classicModern: 0.4,
    organicGeometric: 0.6,
    weights: [100, 900],
    suits: ['headings', 'body'],
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/Libre+Franklin',
  },
  {
    name: 'Jost',
    generic: 'sans-serif',
    classicModern: 0.3,
    organicGeometric: 1,
    weights: [100, 900],
    suits: ['headings', 'body'],
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/Jost',
  },
  {
    name: 'Atkinson Hyperlegible Next',
    generic: 'sans-serif',
    classicModern: 0.6,
    organicGeometric: 0.5,
    weights: [200, 800],
    suits: ['headings', 'body'],
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next',
  },
  {
    name: 'Nunito',
    generic: 'sans-serif',
    classicModern: 0.7,
    organicGeometric: 0.1,
    weights: [200, 1000],
    suits: ['headings', 'body'],
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/Nunito',
  },
  {
    name: 'Bricolage Grotesque',
    generic: 'sans-serif',
    classicModern: 0.85,
    organicGeometric: 0.3,
    weights: [200, 800],
    suits: ['headings', 'body'],
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/Bricolage+Grotesque',
  },
  {
    name: 'Inter',
    generic: 'sans-serif',
    classicModern: 0.8,
    organicGeometric: 0.7,
    weights: [100, 900],
    suits: ['headings', 'body'],
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/Inter',
  },
  {
    name: 'Space Grotesk',
    generic: 'sans-serif',
    classicModern: 1,
    organicGeometric: 1,
    weights: [300, 700],
    suits: ['headings', 'body'],
    licence: 'OFL-1.1',
    source: 'https://fonts.google.com/specimen/Space+Grotesk',
  },
] as const satisfies readonly Typeface[];
