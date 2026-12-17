import { contrastRatio } from './contrast.ts';
import type { ExtractedColour } from './extract-colours.ts';
import { between, type Intent } from './intent.ts';
import {
  chroma,
  distanceSquared,
  hexFromRgb,
  labFromRgb,
  rgbFromLab,
  withChroma,
  withLightness,
  type Lab,
  type Rgb,
} from './oklab.ts';

export const ROLES = ['background', 'text', 'primary', 'secondary', 'accent'] as const;

/** The job a palette colour holds in the brand guide. */
export type Role = (typeof ROLES)[number];

export interface PaletteColour {
  /** The colour, as "#rrggbb". */
  colour: string;
  /** The role this colour is legible against: text set in one on a surface of the other can be read. */
  pairedWith: Role;
  /** Contrast ratio between the two, measured on the colours as displayed and rounded down. */
  contrast: number;
}

export type Palette = Record<Role, PaletteColour>;

/** Contrast that body text must reach against the background (WCAG 2 AAA). */
const BODY_TEXT_CONTRAST = 7;

/** Contrast that any other text must reach against the surface it sits on (WCAG 2 AA). */
const OTHER_TEXT_CONTRAST = 4.5;

/** Contrast the accent must reach against the background or the text: it is drawn, never set as text (WCAG 2 non-text contrast). */
const ACCENT_CONTRAST = 3;

/**
 * Two roles must not look the same. They are told apart either by their hue and
 * colourfulness (distance in the a–b plane of OKLab) or by how light they are
 * (contrast ratio between them). Working values, to be judged on the reference set.
 */
const DISTINCT_HUE = 0.04;
const DISTINCT_CONTRAST = 1.25;

/**
 * OKLab lightness under which a colour is too dark for its hue to show: only lightness
 * tells it apart. A working value, not a measured one.
 */
const HUE_VISIBLE_FROM = 0.25;

/**
 * The accent must be seen on the background, more than any two roles must be told apart (#54):
 * by its lightness, or by its colour (OKLab distance) when both are light enough for a hue to show.
 * Set from the author's verdict on the accents of the reference set, at the page's size: every accent
 * nearer than these looked lost on its background, a near black on black included.
 */
const ACCENT_APART_CONTRAST = 1.75;
const ACCENT_APART_DISTANCE = 0.16;

/** Chroma above which a colour counts as having a hue of its own. A working value, not a measured one. */
const COLOURFUL = 0.04;

/** Step, in OKLab lightness, of the search for a corrected colour. */
const LIGHTNESS_STEP = 0.01;

/** Used when the source image has no visible pixel: there is no hue to draw from. */
const NEUTRAL: ExtractedColour = { lab: [0.6, 0, 0], share: 1 };

/** OKLab lightness that a light background reaches at least, and a dark one at most. */
const LIGHT_BACKGROUND = 0.93;
const DARK_BACKGROUND = 0.2;

/** Backgrounds of the softer proposals that complete the list when the image offers too few. */
const SOFT_LIGHT_BACKGROUND = 0.85;
const SOFT_DARK_BACKGROUND = 0.3;

/**
 * How colourful the palette is, as a multiple of what the image gives, from a calm
 * intent to an energetic one. The middle of the axis leaves the image's colours as
 * they are. Working values.
 */
const CALM_SATURATION = 0.5;
const ENERGETIC_SATURATION = 1.5;

/** The share of a surface that the accent holds, from a calm intent to an energetic one. Working values. */
const CALM_ACCENT_SHARE = 0.05;
const ENERGETIC_ACCENT_SHARE = 0.2;

const FEWEST_PROPOSALS = 3;
const MOST_PROPOSALS = 4;

/**
 * What sets a palette proposal apart, which is its background: light, dark, the most
 * present colour of the image, its most colourful colour, another of its colours,
 * or a softer version of the light or dark one. The singular proposal is set apart by its
 * accent instead: a colour of the image that the extraction left out (#52).
 */
export type PaletteKind = 'light' | 'dark' | 'dominant' | 'vivid' | 'other' | 'soft' | 'singular';

export interface PaletteProposal {
  kind: PaletteKind;
  palette: Palette;
}

/** Which extracted colour becomes the background, and the lightness it is brought to, if any. */
interface BackgroundChoice {
  kind: PaletteKind;
  from: Lab;
  lightness?: number;
}

/**
 * The palette proposals for a source image, best first: three or four ways of giving
 * the same extracted colours to the five roles, which differ by their background, then,
 * when the extraction left a colour of the image out, a singular one that takes it as its
 * accent (#52). There is always a light background and a dark one among them, and the first
 * follows the image: light for a light image, dark for a dark one.
 *
 * Calm–energetic sets the saturation of every proposal. Roles are given on the colours
 * as the image has them, so the intent changes how colourful a role is, never which
 * colour of the image it draws from; legibility is settled afterwards, on the colours as
 * they will be shown. A proposal may still come or go with the intent, when its background
 * starts or stops looking like another's.
 */
export function proposePalettes(
  extracted: ExtractedColour[],
  intent: Intent,
  leftOut?: ExtractedColour,
): PaletteProposal[] {
  const saturation = between(CALM_SATURATION, ENERGETIC_SATURATION, intent.calmEnergetic);

  const weighted = extracted.length > 0 ? extracted : [NEUTRAL];
  const sources = weighted.map(({ lab }) => lab);

  const lightest = sources.reduce((best, lab) => (lab[0] > best[0] ? lab : best));
  const darkest = sources.reduce((best, lab) => (lab[0] < best[0] ? lab : best));
  const light: BackgroundChoice = { kind: 'light', from: lightest, lightness: Math.max(lightest[0], LIGHT_BACKGROUND) };
  const dark: BackgroundChoice = { kind: 'dark', from: darkest, lightness: Math.min(darkest[0], DARK_BACKGROUND) };

  const meanLightness = weighted.reduce((sum, { lab, share }) => sum + lab[0] * share, 0);
  const [asTheImage, opposite] = meanLightness >= 0.5 ? [light, dark] : [dark, light];

  const mostPresent = sources[0]!;
  const vivid = mostColourful(sources.filter((lab) => chroma(lab) >= COLOURFUL));

  const preferred: BackgroundChoice[] = [
    asTheImage,
    { kind: 'dominant', from: mostPresent },
    opposite,
    ...(vivid ? [{ kind: 'vivid' as const, from: vivid }] : []),
  ];
  // Tried, one after the other, only until the image has three proposals: the light and
  // the dark one always differ, so a single filler is ever kept.
  const fillers: BackgroundChoice[] = [
    ...sources.slice(1).map((from) => ({ kind: 'other' as const, from })),
    {
      kind: 'soft',
      from: asTheImage.from,
      lightness: asTheImage === light ? SOFT_LIGHT_BACKGROUND : SOFT_DARK_BACKGROUND,
    },
    { kind: 'soft', from: opposite.from, lightness: opposite === light ? SOFT_LIGHT_BACKGROUND : SOFT_DARK_BACKGROUND },
  ];

  // Proposals differ by their background: one whose background looks like another's is not offered.
  const proposals: PaletteProposal[] = [];
  const backgrounds: Lab[] = [];
  const chosen: BackgroundChoice[] = [];
  const offer = (choice: BackgroundChoice) => {
    const { palette, background } = buildPalette(sources, choice, saturation);
    if (!looksDifferent(background, backgrounds)) return;
    proposals.push({ kind: choice.kind, palette });
    backgrounds.push(background);
    chosen.push(choice);
  };
  for (const choice of preferred) if (proposals.length < MOST_PROPOSALS) offer(choice);
  for (const choice of fillers) if (proposals.length < FEWEST_PROPOSALS) offer(choice);

  // The singular proposal (#52): the first proposal's background and text, the colour left out as the
  // accent; offered last, and only when it differs from every proposal before it.
  if (leftOut) {
    const { palette } = buildPalette(sources, { ...chosen[0]!, kind: 'singular' }, saturation, leftOut.lab);
    const shown = JSON.stringify(palette);
    if (proposals.every((proposal) => JSON.stringify(proposal.palette) !== shown))
      proposals.push({ kind: 'singular', palette });
  }
  return proposals;
}

/**
 * Derivation rule of the accent's share: how much of a surface the
 * accent colour holds, from 0 to 1. The more energetic the intent, the larger it is.
 */
export function deriveAccentShare(intent: Intent): number {
  return Math.round(between(CALM_ACCENT_SHARE, ENERGETIC_ACCENT_SHARE, intent.calmEnergetic) * 1000) / 1000;
}

/**
 * Gives each of the five roles a colour, around a chosen background, and an accent from a
 * given colour when there is one. Hues come from
 * the extracted colours; only lightness is corrected, and by the smallest change that
 * makes text legible. When the source image has fewer colours than roles, the hues it
 * has are reused at other lightnesses: no hue is invented. Every colour is `saturation`
 * times as colourful as its source, before its lightness is corrected.
 */
function buildPalette(
  sources: Lab[],
  choice: BackgroundChoice,
  saturation: number,
  accentFrom?: Lab,
): { palette: Palette; background: Lab } {
  const saturated = (source: Lab) => withChroma(source, saturation);
  const colourful = (list: Lab[]) => list.filter((lab) => chroma(lab) >= COLOURFUL);

  const backgroundSource = choice.from;
  const textSource =
    mostContrasting(
      sources.filter((source) => source !== backgroundSource),
      backgroundSource,
    ) ?? backgroundSource;
  const [background, text] = legiblePair(
    saturated(choice.lightness === undefined ? backgroundSource : withLightness(backgroundSource, choice.lightness)),
    saturated(textSource),
  );

  // A colour given for the accent takes the place of the colour left that is nearest to it: the one
  // it would repeat, rather than the least present, which may be the one that sets the image apart.
  const left = sources.filter((source) => source !== backgroundSource && source !== textSource).slice(0, 3);
  const replaced = accentFrom && left.length === 3 ? nearest(left, accentFrom) : undefined;
  const others = accentFrom ? [...left.filter((source) => source !== replaced), accentFrom] : left;
  // The accent is the colour given for it, or else the most colourful colour left, if any has a hue of its own.
  const accentSource = accentFrom ?? (colourful(others).length > 0 ? mostColourful(others) : undefined);
  const [primarySource, secondarySource] = others.filter((source) => source !== accentSource);

  // Hues to reuse for the roles the image leaves empty: those of the text and the background
  // first, since no other role carries them yet, then those of the remaining colours.
  const spare = [...colourful([textSource, backgroundSource]), ...colourful(others), backgroundSource];
  let reused = 0;
  const reuse = () => spare[reused++ % spare.length]!;

  const settled: Lab[] = [background, text];
  const settle = (source: Lab, accent = false) => {
    const colour = accent
      ? legibleAndDistinct(saturated(source), background, text, settled, ACCENT_CONTRAST, (candidate) =>
          apartFrom(candidate, background),
        )
      : legibleAndDistinct(saturated(source), background, text, settled);
    settled.push(colour);
    return colour;
  };
  // Colours the image provides settle first, so that they are the ones least corrected.
  // The accent, drawn and never set as text, has its own contrast and must be seen on the background.
  const provided = [primarySource, secondarySource, accentSource].map(
    (source, role) => source && settle(source, role === 2),
  );
  const [primary, secondary, accent] = provided.map((colour, role) => colour ?? settle(reuse(), role === 2)) as [
    Lab,
    Lab,
    Lab,
  ];

  const colours: Record<Role, Lab> = { background, text, primary, secondary, accent };
  const describe = (role: Role, pairedWith: Role): PaletteColour => ({
    colour: hexFromRgb(rgbFromLab(colours[role])),
    pairedWith,
    contrast: Math.floor(contrastBetween(colours[role], colours[pairedWith]) * 100) / 100,
  });
  const bestPartner = (role: Role): Role =>
    contrastBetween(colours[role], background) >= contrastBetween(colours[role], text) ? 'background' : 'text';

  const palette = {
    background: describe('background', 'text'),
    text: describe('text', 'background'),
    primary: describe('primary', bestPartner('primary')),
    secondary: describe('secondary', bestPartner('secondary')),
    accent: describe('accent', bestPartner('accent')),
  };
  return { palette, background };
}

/** Whether a colour can be told from each of the others, by its lightness or by its hue. */
function looksDifferent(colour: Lab, others: Lab[]): boolean {
  return others.every(
    (other) =>
      contrastBetween(colour, other) >= DISTINCT_CONTRAST ||
      (Math.min(colour[0], other[0]) >= HUE_VISIBLE_FROM &&
        Math.hypot(colour[1] - other[1], colour[2] - other[2]) >= DISTINCT_HUE),
  );
}

/**
 * Whether an accent is seen on the background: by its lightness, or by its colour when a hue can show;
 * both measured on the colours as they will be displayed, rounded to sRGB bytes, as the contrast is.
 */
function apartFrom(colour: Lab, background: Lab): boolean {
  if (contrastBetween(colour, background) >= ACCENT_APART_CONTRAST) return true;
  const [shown, shownBackground] = [colour, background].map((lab) => labFromRgb(...displayed(lab))) as [Lab, Lab];
  return (
    Math.min(shown[0], shownBackground[0]) >= HUE_VISIBLE_FROM &&
    Math.sqrt(distanceSquared(shown, shownBackground)) >= ACCENT_APART_DISTANCE
  );
}

/** Contrast between two colours as they will be displayed, that is, once rounded to sRGB bytes. */
function contrastBetween(p: Lab, q: Lab): number {
  return contrastRatio(displayed(p), displayed(q));
}

/**
 * The sRGB bytes of colours already converted, by the colour itself: the palette compares the same
 * background and text colours with thousands of candidates. Each is forgotten with its colour.
 */
const DISPLAYED = new WeakMap<Lab, Rgb>();

/** A colour as it will be displayed, rounded to sRGB bytes. */
function displayed(colour: Lab): Rgb {
  let rgb = DISPLAYED.get(colour);
  if (!rgb) DISPLAYED.set(colour, (rgb = rgbFromLab(colour)));
  return rgb;
}

function mostContrasting(candidates: Lab[], against: Lab): Lab | undefined {
  let best: Lab | undefined;
  for (const candidate of candidates) {
    if (!best || contrastBetween(candidate, against) > contrastBetween(best, against)) best = candidate;
  }
  return best;
}

/** The candidate nearest to a colour, in OKLab; the last when two are as near. Undefined when there is none. */
function nearest(candidates: Lab[], to: Lab): Lab | undefined {
  let best: Lab | undefined;
  for (const candidate of candidates) {
    if (!best || distanceSquared(candidate, to) <= distanceSquared(best, to)) best = candidate;
  }
  return best;
}

function mostColourful(candidates: Lab[]): Lab | undefined {
  let best: Lab | undefined;
  for (const candidate of candidates) {
    if (!best || chroma(candidate) > chroma(best)) best = candidate;
  }
  return best;
}

/**
 * The versions of a colour at every lightness, nearest to its own first,
 * so that the first one to pass a test is the smallest correction.
 */
function* nearestLightnessFirst(colour: Lab): Generator<Lab> {
  yield colour;
  for (let offset = LIGHTNESS_STEP; offset <= 1; offset += LIGHTNESS_STEP) {
    if (colour[0] + offset <= 1) yield withLightness(colour, colour[0] + offset);
    if (colour[0] - offset >= 0) yield withLightness(colour, colour[0] - offset);
  }
}

/**
 * A background and a text colour that body text can be read with. The text moves
 * first; the background moves only when no lightness of the text is enough, which
 * happens when the background is a mid-tone.
 */
function legiblePair(backgroundSource: Lab, textSource: Lab): [background: Lab, text: Lab] {
  for (const background of nearestLightnessFirst(backgroundSource)) {
    for (const text of nearestLightnessFirst(textSource)) {
      if (contrastBetween(text, background) >= BODY_TEXT_CONTRAST) return [background, text];
    }
  }
  // Not expected: the lightnesses tried run close to white and to black, which always suffice.
  return [withLightness(backgroundSource, 1), withLightness(textSource, 0)];
}

/**
 * The nearest version of a colour that text can be read with, against the background
 * or against the text colour, that does not look like a colour already settled, and that is apart
 * from the background when the role asks it.
 */
function legibleAndDistinct(
  source: Lab,
  background: Lab,
  text: Lab,
  settled: Lab[],
  contrast = OTHER_TEXT_CONTRAST,
  apart: (colour: Lab) => boolean = () => true,
): Lab {
  const legible = (colour: Lab) =>
    Math.max(contrastBetween(colour, background), contrastBetween(colour, text)) >= contrast;
  const distinct = (colour: Lab) => looksDifferent(colour, settled);

  let apartOnly: Lab | undefined;
  let legibleOnly: Lab | undefined;
  for (const colour of nearestLightnessFirst(source)) {
    if (!legible(colour)) continue;
    if (!apart(colour)) {
      legibleOnly ??= colour;
      continue;
    }
    if (distinct(colour)) return colour;
    apartOnly ??= colour;
  }
  // No lightness is legible, distinct and apart: legibility comes first, then standing apart from the background.
  return apartOnly ?? legibleOnly ?? text;
}
