import { between, type Intent } from './intent.ts';
import { GRAPHIC_CONTRAST } from './logo.ts';
import type { Palette, Role } from './palette.ts';
import type { StepName } from './spacing-scale.ts';
import type { SizeName, TypeScale } from './type-scale.ts';

/** Where the elements of a composition are placed: centred on one axis, aligned on one edge, or freely. */
export type Arrangement = 'axis' | 'edge' | 'free';

/** How surfaces and titles are set off: a rule around a surface or a shadow under it; a rule under the title or a band of colour behind it. */
export interface Decoration {
  /** The width of the rule drawn around surfaces, in CSS pixels; none at 0. */
  frame: number;
  /** The shadow cast by surfaces. */
  shadow: {
    /** How far it falls, to the right and down, in CSS pixels; none at 0. */
    offset: number;
    /** How far it spreads, in CSS pixels: sharp at 0. */
    blur: number;
    /** How much of its colour it keeps, from 0 to 1: a sharp shadow keeps it all, a soft one is lighter. */
    strength: number;
  };
  /** How the title is set off: a rule under it, or a band of colour behind its lines. */
  titleEmphasis: 'underline' | 'highlight';
  /** The thickness of the rule under an underlined title, in CSS pixels. */
  underline: number;
}

/** The composition principle of a brand guide: how its elements are arranged, what form they take and how they are set off. */
export interface Composition {
  arrangement: Arrangement;
  /** Whether the same space separates all the elements, or the spaces vary. */
  rhythm: 'regular' | 'varied';
  /** The columns of the grid the elements are placed on. */
  columns: number;
  /**
   * The room the image takes, from classic to modern: held within the margins among the other
   * elements; the whole page, as the backdrop of everything else; or a whole side of the page,
   * the whole width or the whole height beside the text.
   */
  image: 'contained' | 'backdrop' | 'expansive';
  /** The form of surfaces and shapes: curved, softened or angular. */
  form: 'curved' | 'soft' | 'angular';
  /** The radius of the corners of a surface, in CSS pixels, a whole number; none when the form is angular. */
  cornerRadius: number;
  decoration: Decoration;
}

/** What a block of the specimen shows. The words come from the renderer, in its language; the logo is that of the brand guide. */
export type SpecimenContent = 'logo' | 'figure' | 'title' | 'body' | 'action' | 'caption';

/** An edge of the page. */
export type Edge = 'top' | 'right' | 'bottom' | 'left';

/** One block of the specimen and where it stands. */
export interface SpecimenBlock {
  content: SpecimenContent;
  /** The first column of the grid the block holds, counted from 1, and how many it spans. */
  column: number;
  span: number;
  /** The first row the block holds, counted from 1, and how many it spans. */
  row: number;
  rows: number;
  /** Where the block stands in the columns it spans. */
  align: 'start' | 'center' | 'end';
  /** The step of the spacing scale left above the block; none above a block of the first row. */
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
  /** The edges of the page the block runs to, through the padding of the page. */
  bleed?: Edge[];
}

/** The single example page of a brand guide: its content and where each block stands. The sheet draws it and decides nothing. */
export interface Specimen {
  /** The step of the spacing scale left around the page, and the one left between two columns. */
  padding: StepName;
  gap: StepName;
  /** The steps of the spacing scale left inside a block that has a surface, above and below its text, then on either side of it. */
  surfacePadding: { block: StepName; inline: StepName };
  /**
   * The figure: the place of the source image, the only place it has in a brand guide. The brand
   * guide does not hold the image: whoever draws the specimen is handed it.
   */
  figure: {
    /** Whether it fills its place: all the columns and all the rows it spans, and what it runs to beyond them. */
    fills: boolean;
    /** Its width, as a share of the columns it spans; 1 when it fills its place. */
    side: number;
    /**
     * Its width over its height. A figure that fills its place is as high as the rows it spans:
     * these proportions only keep it from being flatter when those rows hold little.
     */
    aspect: number;
    /**
     * The radius of the corners the image is cropped to, in CSS pixels, the same across and down:
     * 0 leaves them square; a radius larger than the figure rounds its shorter sides fully.
     */
    cornerRadius: number;
    /**
     * What is done to an image that is the backdrop of the page so that text can stand on it: a
     * light veil, in the colour of a role and at an opacity from 0 to 1, and a blur of the image, in
     * CSS pixels. A designer's hand, not a guarantee: over some images the text will want more.
     */
    veil?: {
      role: Role;
      opacity: number;
      blur: number;
      /**
       * Where the veil starts to fade, as a share of the width of the page from its left edge: it
       * is whole up to about there, under the columns that hold text, and gone at the right edge.
       * A veil without it is whole all over the page.
       */
      fadeFrom?: number;
    };
  };
  /**
   * How the height the blocks leave on the page is shared out: a share above the first row, then
   * one under each row, adding up to 1. Where it goes says the arrangement in the height of the
   * page: around the text centred on an axis, under the logo of text aligned on one edge, between
   * the rows of text placed freely. Each row is otherwise as high as what it holds.
   */
  freeHeight: number[];
  /** The role the rule under the title takes its colour from, and the role frames and shadows take theirs from. */
  underline: Role;
  outline: Role;
  blocks: SpecimenBlock[];
}

/** The grid of a composition. */
const COLUMNS = 6;

/** Up to where on structured–loose the elements are centred on an axis, then aligned on an edge; beyond, they are placed freely. Working values. */
const AXIS_UNTIL = 1 / 3;
const EDGE_UNTIL = 2 / 3;
/** From where on structured–loose the rhythm varies, and the title is highlighted in place of underlined. A working value. */
const VARIED_FROM = 0.5;
/** Up to where on classic–modern the image is held within the margins, then made the backdrop of the page; beyond, it is given a whole side of the page. Working values. */
const CONTAINED_UNTIL = 0.5;
const BACKDROP_UNTIL = 0.75;
/** From where on classic–modern surfaces cast a shadow in place of a frame. A working value. */
const SHADOW_FROM = 0.5;

/** The corner radius of the most organic intent, in CSS pixels, and from where on organic–geometric the form is angular, with no radius at all. Working values. */
const ROUNDEST_CORNER = 24;
const SOFT_FROM = 1 / 3;
const ANGULAR_FROM = 2 / 3;

/** The frame of a classic intent, from calm to energetic, in CSS pixels. Working values. */
const CALM_FRAME = 1;
const ENERGETIC_FRAME = 3;
/** The shadow of a modern intent: how far it falls, from calm (none) to energetic, in CSS pixels. Working values. */
const CALM_SHADOW = 0;
const ENERGETIC_SHADOW = 12;
/**
 * A shadow is sharp, and keeps all its colour, only where the form is angular. Elsewhere it is soft:
 * how far it spreads, as a share of how far it falls, and how much of its colour it keeps, from the
 * least round form to the roundest. Working values.
 */
const LEAST_BLUR = 1.5;
const SOFTEST_BLUR = 3;
const LEAST_SOFT_STRENGTH = 0.3;
const SOFTEST_STRENGTH = 0.18;

/** The corner radius of the figure of the most organic intent, in CSS pixels: more than half of any figure, so that it is fully round. A working value. */
const ROUNDEST_FIGURE = 400;
/** The rule under the title: one pixel for a classic intent; for a modern one, from calm to energetic, in CSS pixels. Working values. */
const CLASSIC_UNDERLINE = 1;
const CALM_UNDERLINE = 2;
const ENERGETIC_UNDERLINE = 8;

/**
 * Derivation rule of the composition principle. Structured–loose sets the arrangement, from
 * elements centred on an axis to elements placed freely, and the regularity of the rhythm.
 * Organic–geometric sets the form, from curves and round corners to angles and sharp ones, and
 * whether a shadow is soft or sharp. Classic–modern sets the room the image takes and how
 * surfaces are set off: framed towards classic, with a shadow towards modern. Calm–energetic
 * sets how heavy frame, shadow and underline are. A title is underlined when the rhythm is
 * regular, highlighted when it varies.
 */
export function deriveComposition(intent: Intent): Composition {
  const { structuredLoose, organicGeometric, classicModern, calmEnergetic } = intent;
  const cornerRadius = Math.round(ROUNDEST_CORNER * roundness(intent));
  const modern = classicModern >= SHADOW_FROM;
  const shadow = modern ? Math.round(between(CALM_SHADOW, ENERGETIC_SHADOW, calmEnergetic)) : 0;
  return {
    arrangement: structuredLoose < AXIS_UNTIL ? 'axis' : structuredLoose < EDGE_UNTIL ? 'edge' : 'free',
    rhythm: structuredLoose < VARIED_FROM ? 'regular' : 'varied',
    columns: COLUMNS,
    image: classicModern < CONTAINED_UNTIL ? 'contained' : classicModern < BACKDROP_UNTIL ? 'backdrop' : 'expansive',
    // A form whose corners round to nothing is angular, so that the words never name a radius of no pixel.
    form: cornerRadius === 0 ? 'angular' : organicGeometric < SOFT_FROM ? 'curved' : 'soft',
    cornerRadius,
    decoration: {
      frame: modern ? 0 : Math.round(between(CALM_FRAME, ENERGETIC_FRAME, calmEnergetic)),
      shadow: {
        offset: shadow,
        blur: cornerRadius === 0 ? 0 : Math.round(shadow * between(LEAST_BLUR, SOFTEST_BLUR, roundness(intent))),
        strength: cornerRadius === 0 ? 1 : toNearest(between(LEAST_SOFT_STRENGTH, SOFTEST_STRENGTH, roundness(intent)), 100),
      },
      titleEmphasis: structuredLoose < VARIED_FROM ? 'underline' : 'highlight',
      underline: modern ? Math.round(between(CALM_UNDERLINE, ENERGETIC_UNDERLINE, calmEnergetic)) : CLASSIC_UNDERLINE,
    },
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

/** Where a block stands: its first column, its span, its first row, the rows it spans and its alignment. */
type Place = readonly [column: number, span: number, row: number, rows: number, align: SpecimenBlock['align']];

/**
 * Where each block of the specimen stands, for each room the image takes and each arrangement.
 * A contained image stands beside the text, in the columns it leaves: one under the other, they
 * would not fit the height of a page in landscape. An expansive one holds
 * the whole width above the text, or the whole height beside it. A backdrop lies under all the
 * other blocks, which keep the places of their arrangement.
 */
const PLACES: Record<Composition['image'], Record<Arrangement, Record<SpecimenContent, Place>>> = {
  contained: {
    axis: { logo: [1, 3, 1, 1, 'center'], figure: [4, 3, 1, 5, 'center'], title: [1, 3, 2, 1, 'center'], body: [1, 3, 3, 1, 'center'], action: [1, 3, 4, 1, 'center'], caption: [1, 3, 5, 1, 'center'] },
    edge: { logo: [1, 3, 1, 1, 'start'], figure: [4, 3, 1, 5, 'start'], title: [1, 3, 2, 1, 'start'], body: [1, 3, 3, 1, 'start'], action: [1, 2, 4, 1, 'start'], caption: [1, 3, 5, 1, 'start'] },
    free: { logo: [1, 3, 1, 1, 'start'], figure: [4, 3, 1, 3, 'end'], body: [1, 3, 2, 1, 'start'], title: [1, 6, 4, 1, 'start'], caption: [1, 3, 5, 1, 'start'], action: [4, 2, 5, 1, 'start'] },
  },
  expansive: {
    axis: { figure: [1, 6, 1, 1, 'center'], logo: [2, 4, 2, 1, 'center'], title: [1, 6, 3, 1, 'center'], body: [2, 4, 4, 1, 'center'], action: [3, 2, 5, 1, 'center'], caption: [2, 4, 6, 1, 'center'] },
    edge: { figure: [5, 2, 1, 5, 'start'], logo: [1, 4, 1, 1, 'start'], title: [1, 4, 2, 1, 'start'], body: [1, 3, 3, 1, 'start'], action: [1, 2, 4, 1, 'start'], caption: [1, 4, 5, 1, 'start'] },
    free: { figure: [4, 3, 1, 2, 'start'], logo: [1, 3, 1, 1, 'start'], body: [1, 3, 2, 1, 'start'], title: [1, 6, 3, 1, 'start'], caption: [1, 3, 4, 1, 'start'], action: [5, 2, 4, 1, 'start'] },
  },
  backdrop: {
    axis: { figure: [1, 6, 1, 5, 'center'], logo: [2, 4, 1, 1, 'center'], title: [1, 6, 2, 1, 'center'], body: [2, 4, 3, 1, 'center'], action: [3, 2, 4, 1, 'center'], caption: [2, 4, 5, 1, 'center'] },
    edge: { figure: [1, 6, 1, 5, 'start'], logo: [1, 4, 1, 1, 'start'], title: [1, 4, 2, 1, 'start'], body: [1, 3, 3, 1, 'start'], action: [1, 2, 4, 1, 'start'], caption: [1, 4, 5, 1, 'start'] },
    free: { figure: [1, 6, 1, 5, 'start'], logo: [1, 3, 1, 1, 'start'], title: [2, 5, 2, 1, 'start'], body: [3, 3, 3, 1, 'start'], action: [1, 2, 4, 1, 'start'], caption: [4, 3, 5, 1, 'start'] },
  },
};

/** The blocks of the specimen. */
const CONTENTS: readonly SpecimenContent[] = ['logo', 'figure', 'title', 'body', 'action', 'caption'];

/** The figure of a contained image: its width as a share of the columns it spans, and its proportions, a square. Working values. */
const CONTAINED_FIGURE = { side: 0.8, aspect: 1 };
/** The least proportions of an expansive image, width over height, in each arrangement: a band above the text, a strip beside it, a block in a corner. Working values. */
const EXPANSIVE_ASPECTS: Record<Arrangement, number> = { axis: 2.4, edge: 0.5, free: 1.2 };
/** The least proportions of a page whose backdrop is the image, width over height. A working value. */
const BACKDROP_ASPECT = 1.5;

/** The space above a block below the first row: one step for a regular rhythm, a different one from row to row for a varied one. */
const REGULAR_SPACE: StepName = 'l';
const VARIED_SPACES: readonly StepName[] = ['s', 'xl', 'l', 'm', 'xl'];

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
  body: [0, 0, 0],
  // Never upwards: the action would cover the last line of the running text above it.
  action: [16, 4, 3],
  caption: [-8, 0, -1],
};

/** The veil of a backdrop, from a calm intent (more veil, more blur) to an energetic one: its opacity, and the blur of the image in CSS pixels. Working values. */
const CALM_VEIL = 0.55;
const ENERGETIC_VEIL = 0.35;
const CALM_BLUR = 6;
const ENERGETIC_BLUR = 2;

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
  // A rule needs less contrast than text: the accent when the background lets it be seen, the text colour otherwise.
  const ruleRole: Role = palette.accent.pairedWith === 'background' && palette.accent.contrast >= GRAPHIC_CONTRAST ? 'accent' : 'text';

  /** The size of small print: the caption size when the type scale holds it, the size of running text otherwise. */
  const smallest: SizeName = sizes.includes('caption') ? 'caption' : 'body';

  const backdrop = composition.image === 'backdrop';

  const styles: Record<SpecimenContent, Pick<SpecimenBlock, 'size' | 'colour' | 'surface'>> = {
    // The brand name of the logo is set as a title, whatever the largest size of the scale is.
    logo: { size: 'title' },
    // What shows behind the image while it has none, or through one that is transparent: the secondary colour, and the name of what belongs there.
    figure: { size: smallest, colour: palette.secondary.pairedWith, surface: 'secondary' },
    // A highlighted title stands on a band of the primary colour, in the role legible against it.
    title:
      composition.decoration.titleEmphasis === 'highlight'
        ? { size: 'title', colour: palette.primary.pairedWith, surface: 'primary' }
        : { size: 'title', colour: 'text' },
    body: { size: 'body', colour: 'text' },
    // The action is where the accent colour goes: small, and what the eye is meant to find.
    action: { size: 'body', colour: palette.accent.pairedWith, surface: 'accent' },
    caption: { size: smallest, colour: onBackground('secondary') },
  };

  const places = PLACES[composition.image][composition.arrangement];
  const lastRow = Math.max(...CONTENTS.map((content) => places[content][2] + places[content][3] - 1));
  // The figure is as angular as the composition says: square corners exactly when the form is angular.
  const figureRadius = composition.cornerRadius === 0 ? 0 : Math.max(composition.cornerRadius, Math.round(ROUNDEST_FIGURE * roundness(intent) ** 2));

  /** Text aligned on one edge leaves the other side of the page free: there the veil fades and the image shows as it is. */
  function fade(): { fadeFrom?: number } {
    if (composition.arrangement !== 'edge') return {};
    const textColumns = Math.max(...CONTENTS.filter((content) => content !== 'figure').map((content) => places[content][0] + places[content][1] - 1));
    return { fadeFrom: Math.round((textColumns / composition.columns) * 100) / 100 };
  }

  /** The rows that hold text: all but one that holds nothing but an image filling its place. */
  const fillsItsPlace = composition.image !== 'contained';
  const textRows = CONTENTS.filter((content) => content !== 'figure' || !fillsItsPlace).flatMap((content) => {
    const [, , row, rows] = places[content];
    return Array.from({ length: rows }, (_, down) => row + down);
  });
  const firstText = Math.min(...textRows);
  const lastText = Math.max(...textRows);
  const freeHeight = Array.from({ length: lastRow + 1 }, () => 0);
  if (composition.arrangement === 'axis') {
    freeHeight[firstText - 1] = 0.5;
    freeHeight[lastText] = 0.5;
  } else if (composition.arrangement === 'edge') freeHeight[places.logo[2]] = 1;
  else for (let under = firstText; under < lastText; under++) freeHeight[under] = 1 / (lastText - firstText);

  const figure: Specimen['figure'] =
    composition.image === 'contained'
      ? { fills: false, ...CONTAINED_FIGURE, cornerRadius: figureRadius }
      : backdrop
        ? // A backdrop has the corners of the page, a light veil of the background colour and a little blur.
          {
            fills: true,
            side: 1,
            aspect: BACKDROP_ASPECT,
            cornerRadius: 0,
            veil: {
              role: 'background',
              opacity: toNearest(between(CALM_VEIL, ENERGETIC_VEIL, intent.calmEnergetic), 100),
              blur: Math.round(between(CALM_BLUR, ENERGETIC_BLUR, intent.calmEnergetic)),
              ...fade(),
            },
          }
        : { fills: true, side: 1, aspect: EXPANSIVE_ASPECTS[composition.arrangement], cornerRadius: figureRadius };

  return {
    padding: 'xl',
    gap: 'l',
    surfacePadding: { block: 's', inline: 'm' },
    figure,
    freeHeight,
    underline: ruleRole,
    outline: 'text',
    blocks: CONTENTS.map((content) => {
      const [column, span, row, rows, align] = places[content];
      // An image that fills its place stays where it is: moved or turned, it would leave a gap at the edge it runs to.
      const [x, y, turn] = content === 'figure' && figure.fills ? [0, 0, 0] : FREEST_MOVES[content];
      const spaceBefore = row === 1 ? undefined : composition.rhythm === 'regular' ? REGULAR_SPACE : VARIED_SPACES[(row - 2) % VARIED_SPACES.length]!;
      // Only an image with square corners runs to the edges of the page: a rounded one would be cut by them.
      const bleed: Edge[] =
        content === 'figure' && figure.fills && figure.cornerRadius === 0
          ? [...(row === 1 ? (['top'] as const) : []), ...(column + span - 1 === composition.columns ? (['right'] as const) : []), ...(row + rows - 1 === lastRow ? (['bottom'] as const) : []), ...(column === 1 ? (['left'] as const) : [])]
          : [];
      return {
        content,
        column,
        span,
        row,
        rows,
        align,
        ...(spaceBefore && { spaceBefore }),
        shift: { x: toNearest(x * freedom, 1), y: toNearest(y * freedom, 1) },
        turn: toNearest(turn * freedom, 10),
        ...styles[content],
        ...(bleed.length > 0 && { bleed }),
      };
    }),
  };
}
