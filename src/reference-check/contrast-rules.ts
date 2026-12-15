/**
 * The contrast rules of the publication threshold, judged on a brand guide as a reader
 * would: from the colours it shows, never from the contrast it states.
 */
import { markName, ROLES, type BrandGuide, type Role } from '../core/brand-guide.ts';
import { contrastRatio } from '../core/contrast.ts';
import { labFromRgb } from '../core/oklab.ts';

// The thresholds are stated here a second time, apart from the core's, on purpose: the
// check holds the brand guide to the spec, not to whatever the core happens to aim for.

/** Contrast that body text must reach against the background (WCAG 2 AAA). */
const BODY_TEXT_CONTRAST = 7;

/** Contrast that any other text must reach against the role it is paired with (WCAG 2 AA). */
const OTHER_TEXT_CONTRAST = 4.5;

/** Contrast that the part of a mark carrying its reading must reach against the background (WCAG 2 AA, graphics). */
const MARK_CONTRAST = 3;

/** Contrast that the accent, drawn and never set as text, must reach against the role it is paired with (WCAG 2 AA, graphics; ADR 0014). */
const ACCENT_CONTRAST = 3;

/**
 * The accent must be seen on the background (ADR 0014): by a contrast, or, when both are light
 * enough for a hue to show, by a distance in OKLab.
 */
const ACCENT_APART_CONTRAST = 1.75;
const ACCENT_APART_DISTANCE = 0.16;
const HUE_VISIBLE_FROM = 0.25;

/** The roles other than the background and the body text: the accent among them, held to the contrast of a graphic. */
export const OTHER_ROLES = ['primary', 'secondary', 'accent'] as const satisfies readonly Role[];

/** The contrast a role other than the background and the body text must reach against the role it is paired with. */
const contrastFor = (role: (typeof OTHER_ROLES)[number]) => (role === 'accent' ? ACCENT_CONTRAST : OTHER_TEXT_CONTRAST);

const rgbOf = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];

/** A contrast ratio as the brand guide states it: rounded down to two decimals. */
const stated = (ratio: number) => `${Math.floor(ratio * 100) / 100}:1`;

/**
 * Every contrast rule that a brand guide breaks, in any of its palette proposals.
 * Each is a sentence naming the proposal, the role and the rule. Empty when all hold.
 */
export function brokenContrastRules(guide: BrandGuide): string[] {
  return guide.paletteProposals.flatMap(({ kind, palette }, rank) => {
    const broken: string[] = [];
    const reached = (role: Role) => contrastRatio(rgbOf(palette[role].colour), rgbOf(palette[palette[role].pairedWith].colour));

    const bodyText = contrastRatio(rgbOf(palette.text.colour), rgbOf(palette.background.colour));
    if (bodyText < BODY_TEXT_CONTRAST) {
      broken.push(`body text reaches ${stated(bodyText)} against the background, under ${BODY_TEXT_CONTRAST}:1`);
    }
    for (const role of OTHER_ROLES) {
      if (reached(role) < contrastFor(role)) {
        broken.push(`${role} reaches ${stated(reached(role))} against the ${palette[role].pairedWith}, under ${contrastFor(role)}:1`);
      }
    }
    const accent = labFromRgb(...rgbOf(palette.accent.colour));
    const background = labFromRgb(...rgbOf(palette.background.colour));
    const apart =
      contrastRatio(rgbOf(palette.accent.colour), rgbOf(palette.background.colour)) >= ACCENT_APART_CONTRAST ||
      (Math.min(accent[0], background[0]) >= HUE_VISIBLE_FROM &&
        Math.hypot(accent[0] - background[0], accent[1] - background[1], accent[2] - background[2]) >= ACCENT_APART_DISTANCE);
    if (!apart) broken.push('accent cannot be seen on the background');
    for (const role of ROLES) {
      if (palette[role].contrast > reached(role)) {
        broken.push(`${role} states a contrast of ${palette[role].contrast}:1 but reaches ${stated(reached(role))}`);
      }
    }
    return broken.map((rule) => `palette proposal ${rank + 1} (${kind}): ${rule}`);
  });
}

/**
 * Every rule that the mark candidates of a brand guide break, as drawn in its kept palette:
 * each must draw in the main colour it states, and that colour must stand out from the
 * background. Every candidate is held to it, proposed or not, since the order of the marks
 * may bring any of them to the top. Its other colours are ornament, held to no contrast.
 */
export function brokenMarkRules(guide: BrandGuide): string[] {
  const background = guide.palette.background.colour;
  return guide.markCandidates.flatMap((mark) => {
    const { svg, mainColour } = mark;
    const broken: string[] = [];
    if (!svg.includes(mainColour)) broken.push(`main colour ${mainColour} is not drawn`);
    const reached = contrastRatio(rgbOf(mainColour), rgbOf(background));
    if (reached < MARK_CONTRAST) broken.push(`main colour reaches ${stated(reached)} against the background, under ${MARK_CONTRAST}:1`);
    return broken.map((rule) => `mark candidate ${markName(mark)}: ${rule}`);
  });
}
