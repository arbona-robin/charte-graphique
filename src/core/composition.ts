import type { Intent } from './intent.ts';
import type { Palette, Role } from './palette.ts';
import type { StepName } from './spacing-scale.ts';
import type { SizeName, TypeScale } from './type-scale.ts';

/** Where the elements of a composition are placed: centred on one axis, aligned on one edge, or freely. */
export type Arrangement = 'axis' | 'edge' | 'free';

/** The composition principle of a brand guide: how its elements are arranged and what form they take. */
export interface Composition {
  arrangement: Arrangement;
  /** Whether the same space separates all the elements, or the spaces vary. */
  rhythm: 'regular' | 'varied';
  /** The columns of the grid the elements are placed on. */
  columns: number;
  /** The form of surfaces and shapes: curved, softened or angular. */
  form: 'curved' | 'soft' | 'angular';
  /** The radius of the corners of a surface, in CSS pixels, a whole number; none when the form is angular. */
  cornerRadius: number;
}

/** What a block of the specimen shows. The words come from the renderer, in its language; the logo is that of the brand guide. */
/** The side of the figure, as a share of the width of the page inside its padding. A working value. */
const FIGURE_SIDE = 0.45;

export type SpecimenContent = 'logo' | 'figure' | 'title' | 'body' | 'action' | 'caption';

/** One block of the specimen and where it stands. */
export interface SpecimenBlock {
  content: SpecimenContent;
  /** The first column of the grid the block holds, counted from 1, and how many it spans. */
  column: number;
  span: number;
  /** Where the block stands in the columns it spans. */
  align: 'start' | 'center' | 'end';
  /** The step of the spacing scale left above the block; none above the first. */
  spaceBefore?: StepName;
  /** How far the block is moved from its place, in CSS pixels, and turned, in degrees. */
  shift: { x: number; y: number };
  turn: number;
  /** The size of the type scale the text of the block is set in. */
  size?: SizeName;
  /** The role the text of the block takes its colour from. */
  colour?: Role;
  /** The role the block is filled with; a block with none stands on the background. */
  surface?: Role;
}

/** The single example page of a brand guide: its content and where each block stands. The sheet draws it and decides nothing. */
export interface Specimen {
  /** The step of the spacing scale left around the page. */
  padding: StepName;
  /** The steps of the spacing scale left inside the action, above and below its text, then on either side of it. */
  actionPadding: { block: StepName; inline: StepName };
  /**
   * The figure: the place of the source image, the only place it has in a brand guide. The brand
   * guide does not hold the image: whoever draws the specimen is handed it.
   */
  figure: {
    /** Its side, as a share of the width of the page inside its padding. */
    side: number;
    /** The radius of the corners the image is cropped to, as a share of its side: 0.5 makes it a disc, 0 a square. */
    rounding: number;
  };
  blocks: SpecimenBlock[];
}

/** The grid of a composition. */
const COLUMNS = 6;

/** Up to where on structured–loose the elements are centred on an axis, then aligned on an edge; beyond, they are placed freely. Working values. */
const AXIS_UNTIL = 1 / 3;
const EDGE_UNTIL = 2 / 3;
/** From where on structured–loose the rhythm varies. A working value. */
const VARIED_FROM = 0.5;

/** The corner radius of the most organic intent, in CSS pixels, and from where on organic–geometric the form is angular, with no radius at all. Working values. */
const ROUNDEST_CORNER = 24;
const SOFT_FROM = 1 / 3;
const ANGULAR_FROM = 2 / 3;

/**
 * Derivation rule of the composition principle. Structured–loose sets the arrangement, from
 * elements centred on an axis to elements placed freely, and the regularity of the rhythm.
 * Organic–geometric sets the form, from curves and round corners to angles and sharp ones.
 */
export function deriveComposition(intent: Intent): Composition {
  const { structuredLoose, organicGeometric } = intent;
  const cornerRadius = Math.round(ROUNDEST_CORNER * roundness(intent));
  return {
    arrangement: structuredLoose < AXIS_UNTIL ? 'axis' : structuredLoose < EDGE_UNTIL ? 'edge' : 'free',
    rhythm: structuredLoose < VARIED_FROM ? 'regular' : 'varied',
    columns: COLUMNS,
    // A form whose corners round to nothing is angular, so that the words never name a radius of no pixel.
    form: cornerRadius === 0 ? 'angular' : organicGeometric < SOFT_FROM ? 'curved' : 'soft',
    cornerRadius,
  };
}

/** A number to the nearest given share of a unit; never the negative zero that rounding a small negative number gives. */
function toNearest(value: number, perUnit: number): number {
  return Math.round(value * perUnit) / perUnit || 0;
}

/** How round the forms are, from 1 for the most organic intent to 0 where the form turns angular. */
function roundness(intent: Intent): number {
  return Math.max(0, 1 - intent.organicGeometric / ANGULAR_FROM);
}

/** Where each block of the specimen stands in each arrangement: its first column, its span and its alignment. */
const PLACES: Record<Arrangement, Record<SpecimenContent, readonly [column: number, span: number, align: SpecimenBlock['align']]>> = {
  axis: { logo: [2, 4, 'center'], figure: [1, 6, 'center'], title: [1, 6, 'center'], body: [2, 4, 'center'], action: [3, 2, 'center'], caption: [2, 4, 'center'] },
  edge: { logo: [1, 4, 'start'], figure: [1, 6, 'start'], title: [1, 6, 'start'], body: [1, 4, 'start'], action: [1, 2, 'start'], caption: [1, 4, 'start'] },
  free: { logo: [1, 3, 'start'], figure: [1, 6, 'end'], title: [2, 5, 'start'], body: [1, 4, 'start'], action: [4, 2, 'start'], caption: [3, 4, 'start'] },
};

/** The blocks of the specimen, from the top of the page down. */
const CONTENTS: readonly SpecimenContent[] = ['logo', 'figure', 'title', 'body', 'action', 'caption'];

/** The space above each block after the first: one step for a regular rhythm, a different one each time for a varied one. */
const REGULAR_SPACE: StepName = 'l';
const VARIED_SPACES: readonly StepName[] = ['s', 'xl', 'm', 'l', 'xl'];

/**
 * How far the freest arrangement moves each block, in CSS pixels across and down, and turns it, in
 * degrees; and the share of that an arrangement that has only just become free already takes, so
 * that a free arrangement is always seen to be one. Working values.
 */
const LEAST_FREEDOM = 0.4;
const FREEST_MOVES: Record<SpecimenContent, readonly [x: number, y: number, turn: number]> = {
  logo: [0, 0, 0],
  figure: [-16, 16, 8],
  title: [8, 0, -2],
  body: [0, 8, 0],
  action: [16, -8, 3],
  caption: [-8, 0, -1],
};

/**
 * Derivation rule of the specimen: one page that applies the composition principle to the logo,
 * the source image cropped to the form of the composition, a title, running text, an action and a caption.
 */
export function deriveSpecimen(intent: Intent, composition: Composition, palette: Palette, typeScale: TypeScale): Specimen {
  const freedom =
    composition.arrangement === 'free' ? LEAST_FREEDOM + (1 - LEAST_FREEDOM) * ((intent.structuredLoose - EDGE_UNTIL) / (1 - EDGE_UNTIL)) : 0;
  const sizes = typeScale.sizes.map(({ name }) => name);
  // A role may colour text on the background only when the background is what it is legible against.
  const onBackground = (role: Role): Role => (palette[role].pairedWith === 'background' ? role : 'text');

  /** The size of small print: the caption size when the type scale holds it, the size of running text otherwise. */
  const smallest: SizeName = sizes.includes('caption') ? 'caption' : 'body';

  const styles: Record<SpecimenContent, Pick<SpecimenBlock, 'size' | 'colour' | 'surface'>> = {
    // The brand name of the logo is set as a title, whatever the largest size of the scale is.
    logo: { size: 'title' },
    // What shows behind the image while it has none, or through one that is transparent: the secondary colour, and the name of what belongs there.
    figure: { size: smallest, colour: palette.secondary.pairedWith, surface: 'secondary' },
    title: { size: sizes.at(-1)!, colour: 'text' },
    body: { size: 'body', colour: 'text' },
    // The action is where the accent colour goes: small, and what the eye is meant to find.
    action: { size: 'body', colour: palette.accent.pairedWith, surface: 'accent' },
    caption: { size: smallest, colour: onBackground('secondary') },
  };

  return {
    padding: 'xl',
    actionPadding: { block: 's', inline: 'm' },
    figure: { side: FIGURE_SIDE, rounding: Math.round(roundness(intent) * 50) / 100 },
    blocks: CONTENTS.map((content, rank) => {
      const [column, span, align] = PLACES[composition.arrangement][content];
      const [x, y, turn] = FREEST_MOVES[content];
      const spaceBefore = rank === 0 ? undefined : composition.rhythm === 'regular' ? REGULAR_SPACE : VARIED_SPACES[(rank - 1) % VARIED_SPACES.length]!;
      return {
        content,
        column,
        span,
        align,
        ...(spaceBefore && { spaceBefore }),
        shift: { x: toNearest(x * freedom, 1), y: toNearest(y * freedom, 1) },
        turn: toNearest(turn * freedom, 10),
        ...styles[content],
      };
    }),
  };
}
