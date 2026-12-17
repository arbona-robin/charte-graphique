import { between, type Intent } from './intent.ts';
import { TYPEFACE_SELECTION, type Typeface, type TypefaceUse } from './typefaces.ts';
import { RUNNING_TEXT_SIZES, SIZE_NAMES, type SizeName } from './type-scale.ts';

/** How a brand guide tells a heading from running text. */
export type Hierarchy = 'size-and-weight' | 'case-and-tracking';

/** A family as a brand guide uses it: its name, its licence and where to obtain it. */
export interface UsedTypeface extends Pick<Typeface, 'name' | 'licence' | 'source'> {
  /** What the brand guide sets in it: headings, running text or both. */
  uses: TypefaceUse[];
}

/** How headings, or running text, are set. */
export interface TypeSetting {
  family: string;
  /** The generic family that stands in for the family where it is missing. */
  generic: Typeface['generic'];
  /** A weight the family holds. */
  weight: number;
  uppercase: boolean;
  /** Space added between letters, in ems; under 0, the letters are brought closer. */
  tracking: number;
}

export interface Typography {
  /** One family or two; when there are two, the family of the headings comes first. */
  families: UsedTypeface[];
  hierarchy: Hierarchy;
  /** How headings are set, and how running text is. */
  settings: Record<TypefaceUse, TypeSetting>;
  /** Which of the two each size of the type scale is set as, whether or not the scale holds it. */
  sizes: Record<SizeName, TypefaceUse>;
}

/** Each size set as running text or as a heading; its leading is set by the type scale. */
const SIZES = Object.fromEntries(
  SIZE_NAMES.map((name) => [name, RUNNING_TEXT_SIZES.includes(name) ? 'body' : 'headings']),
) as Record<SizeName, TypefaceUse>;

/** Weights from a calm intent to an energetic one, before a family's range limits them. Working values. */
const CALM_BODY_WEIGHT = 300;
const ENERGETIC_BODY_WEIGHT = 500;
const CALM_HEADING_WEIGHT = 500;
const ENERGETIC_HEADING_WEIGHT = 900;

/**
 * Space between the capitals of a heading told apart by its case, in ems, from a calm intent (wide and
 * airy) to an energetic one. Capitals need some: typographic guidance asks for at least 5 %. Working values.
 */
const CALM_CAPITALS_TRACKING = 0.16;
const ENERGETIC_CAPITALS_TRACKING = 0.05;
/** Space between the letters of a lower-case heading, in ems: as drawn for a calm intent, brought closer for an energetic one. Working values. */
const CALM_HEADING_TRACKING = 0;
const ENERGETIC_HEADING_TRACKING = -0.03;

/** How many typography proposals a brand guide offers. */
const PROPOSAL_COUNT = 3;

/**
 * Derivation rule of the typography: the proposals for an intent, best first. Classic–modern
 * and organic–geometric choose the families, as the nearest of the selection: each proposal
 * sets its headings in another family, from the nearest on. Classic–modern also sets how
 * many families a proposal holds and how the hierarchy is carried: towards classic, the
 * heading family is paired with the nearest other family that suits running text, headings
 * heavier than the text; towards modern, a single family, headings in tracked capitals of
 * the weight of the text. Calm–energetic sets the weight and how close the letters of headings
 * are; the type scale sets how tight the lines are.
 */
export function proposeTypographies(intent: Intent): Typography[] {
  const modern = intent.classicModern >= 0.5;
  const suiting = (...uses: TypefaceUse[]) =>
    nearestFirst(
      TYPEFACE_SELECTION.filter(({ suits }) => uses.every((use) => (suits as readonly TypefaceUse[]).includes(use))),
      intent,
    );

  const bodyWeight = between(CALM_BODY_WEIGHT, ENERGETIC_BODY_WEIGHT, intent.calmEnergetic);
  const headingWeight = modern
    ? bodyWeight
    : between(CALM_HEADING_WEIGHT, ENERGETIC_HEADING_WEIGHT, intent.calmEnergetic);
  const forBody = suiting('body');
  // To the nearest hundredth, never the negative zero a small negative value rounds to: the sheet would write it "-0".
  const hundredth = (value: number) => Math.round(value * 100) / 100 || 0;
  const headingTracking = modern
    ? between(CALM_CAPITALS_TRACKING, ENERGETIC_CAPITALS_TRACKING, intent.calmEnergetic)
    : between(CALM_HEADING_TRACKING, ENERGETIC_HEADING_TRACKING, intent.calmEnergetic);

  const usedFor = ({ name, licence, source }: Typeface, uses: TypefaceUse[]): UsedTypeface => ({
    name,
    uses,
    licence,
    source,
  });
  return (modern ? suiting('headings', 'body') : suiting('headings')).slice(0, PROPOSAL_COUNT).map((headingFamily) => {
    const bodyFamily = modern ? headingFamily : forBody.find((family) => family !== headingFamily)!;
    return {
      families: modern
        ? [usedFor(headingFamily, ['headings', 'body'])]
        : [usedFor(headingFamily, ['headings']), usedFor(bodyFamily, ['body'])],
      hierarchy: modern ? 'case-and-tracking' : 'size-and-weight',
      settings: {
        headings: {
          family: headingFamily.name,
          generic: headingFamily.generic,
          weight: weightWithin(headingFamily, headingWeight),
          uppercase: modern,
          tracking: hundredth(headingTracking),
        },
        body: {
          family: bodyFamily.name,
          generic: bodyFamily.generic,
          weight: weightWithin(bodyFamily, bodyWeight),
          uppercase: false,
          tracking: 0,
        },
      },
      sizes: SIZES,
    };
  });
}

/** The families from the one placed nearest to the intent on classic–modern and organic–geometric; equally near ones stay as listed. */
function nearestFirst(families: readonly Typeface[], intent: Intent): Typeface[] {
  const distance = (family: Typeface) =>
    Math.hypot(family.classicModern - intent.classicModern, family.organicGeometric - intent.organicGeometric);
  return [...families].sort((one, other) => distance(one) - distance(other));
}

/** The whole weight nearest to the one asked for that the family holds. */
function weightWithin({ weights: [lightest, heaviest] }: Typeface, weight: number): number {
  return Math.min(heaviest, Math.max(lightest, Math.round(weight)));
}
