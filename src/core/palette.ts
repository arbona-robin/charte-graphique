import { contrastRatio } from './contrast.ts';
import type { ExtractedColour } from './extract-colours.ts';
import { chroma, hexFromRgb, rgbFromLab, withLightness, type Lab } from './oklab.ts';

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

/** Chroma above which a colour counts as having a hue of its own. A working value, not a measured one. */
const COLOURFUL = 0.04;

/** Step, in OKLab lightness, of the search for a corrected colour. */
const LIGHTNESS_STEP = 0.01;

/** Used when the source image has no visible pixel: there is no hue to draw from. */
const NEUTRAL: ExtractedColour = { lab: [0.6, 0, 0], share: 1 };

/**
 * Gives each of the five roles a colour. Hues come from the extracted colours;
 * only lightness is corrected, and by the smallest change that makes text legible.
 * When the source image has fewer colours than roles, the hues it has are reused
 * at other lightnesses: no hue is invented.
 */
export function buildPalette(extracted: ExtractedColour[]): Palette {
  const sources = (extracted.length > 0 ? extracted : [NEUTRAL]).map(({ lab }) => lab);

  const colourful = (list: Lab[]) => list.filter((lab) => chroma(lab) >= COLOURFUL);

  const backgroundSource = sources[0]!;
  const textSource = mostContrasting(sources.slice(1), backgroundSource) ?? backgroundSource;
  const [background, text] = legiblePair(backgroundSource, textSource);

  const others = sources.filter((source) => source !== backgroundSource && source !== textSource).slice(0, 3);
  // The accent is the most colourful colour left, if any has a hue of its own.
  const accentSource = colourful(others).length > 0 ? mostColourful(others) : undefined;
  const [primarySource, secondarySource] = others.filter((source) => source !== accentSource);

  // Hues to reuse for the roles the image leaves empty: those of the text and the background
  // first, since no other role carries them yet, then those of the remaining colours.
  const spare = [...colourful([textSource, backgroundSource]), ...colourful(others), backgroundSource];
  let reused = 0;
  const reuse = () => spare[reused++ % spare.length]!;

  const settled: Lab[] = [background, text];
  const settle = (source: Lab) => {
    const colour = legibleAndDistinct(source, background, text, settled);
    settled.push(colour);
    return colour;
  };
  // Colours the image provides settle first, so that they are the ones least corrected.
  const provided = [primarySource, secondarySource, accentSource].map((source) => source && settle(source));
  const [primary, secondary, accent] = provided.map((colour) => colour ?? settle(reuse())) as [Lab, Lab, Lab];

  const colours: Record<Role, Lab> = { background, text, primary, secondary, accent };
  const describe = (role: Role, pairedWith: Role): PaletteColour => ({
    colour: hexFromRgb(rgbFromLab(colours[role])),
    pairedWith,
    contrast: Math.floor(contrastBetween(colours[role], colours[pairedWith]) * 100) / 100,
  });
  const bestPartner = (role: Role): Role =>
    contrastBetween(colours[role], background) >= contrastBetween(colours[role], text) ? 'background' : 'text';

  return {
    background: describe('background', 'text'),
    text: describe('text', 'background'),
    primary: describe('primary', bestPartner('primary')),
    secondary: describe('secondary', bestPartner('secondary')),
    accent: describe('accent', bestPartner('accent')),
  };
}

/** Contrast between two colours as they will be displayed, that is, once rounded to sRGB bytes. */
function contrastBetween(p: Lab, q: Lab): number {
  return contrastRatio(rgbFromLab(p), rgbFromLab(q));
}

function mostContrasting(candidates: Lab[], against: Lab): Lab | undefined {
  let best: Lab | undefined;
  for (const candidate of candidates) {
    if (!best || contrastBetween(candidate, against) > contrastBetween(best, against)) best = candidate;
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
 * or against the text colour, and that does not look like a colour already settled.
 */
function legibleAndDistinct(source: Lab, background: Lab, text: Lab, settled: Lab[]): Lab {
  const legible = (colour: Lab) =>
    Math.max(contrastBetween(colour, background), contrastBetween(colour, text)) >= OTHER_TEXT_CONTRAST;
  const distinct = (colour: Lab) =>
    settled.every(
      (other) =>
        contrastBetween(colour, other) >= DISTINCT_CONTRAST ||
        (Math.min(colour[0], other[0]) >= HUE_VISIBLE_FROM &&
          Math.hypot(colour[1] - other[1], colour[2] - other[2]) >= DISTINCT_HUE),
    );

  let fallback: Lab | undefined;
  for (const colour of nearestLightnessFirst(source)) {
    if (!legible(colour)) continue;
    if (distinct(colour)) return colour;
    fallback ??= colour;
  }
  // No lightness is both legible and distinct: legibility comes first.
  return fallback ?? text;
}
