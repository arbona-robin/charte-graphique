/**
 * The core of the tool: a pure function from inputs to a brand guide.
 * No DOM, no randomness, no clock: the same inputs always give the same brand guide.
 */

import { findFocus } from './focus.ts';
import { deriveComposition, deriveSpecimen, type Composition, type Specimen } from './composition.ts';
import { extractColours } from './extract-colours.ts';
import { completeIntent, type Intent } from './intent.ts';
import { nameOrExample, proposeMarks, type Logo, type Mark } from './logo.ts';
import { hexFromLab } from './oklab.ts';
import { deriveAccentShare, proposePalettes, type Palette, type PaletteProposal } from './palette.ts';
import { deriveSpacingScale, type SpacingScale } from './spacing-scale.ts';
import { deriveTypeScale, type TypeScale } from './type-scale.ts';
import { proposeTypographies, type Typography } from './typography.ts';

export type { Palette, PaletteColour, PaletteKind, PaletteProposal, Role } from './palette.ts';
export { ROLES } from './palette.ts';
export type { Arrangement, Composition, Specimen, SpecimenBlock, SpecimenContent } from './composition.ts';
export type { Axis, Intent } from './intent.ts';
export { AXES, POLES, completeIntent } from './intent.ts';
export type { SpacingScale, SpacingStep, StepName } from './spacing-scale.ts';
export type { Logo, Mark, Repetition, Treatment } from './logo.ts';
export { EXAMPLE_BRAND_NAME, TREATMENTS } from './logo.ts';
export type { SizeName, TypeScale, TypeSize } from './type-scale.ts';
export type { Typeface, TypefaceUse } from './typefaces.ts';
export { LICENCE_NAMES, TYPEFACE_SELECTION, TYPEFACE_USES } from './typefaces.ts';
export type { Hierarchy, TypeSetting, Typography, UsedTypeface } from './typography.ts';

/** The decoded source image: `data` holds RGBA bytes, row by row. */
export interface SourcePixels {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface BrandGuideInputs {
  pixels: SourcePixels;
  /** The name of the brand, which the logo carries. An example name stands in when it is missing or blank. */
  brandName?: string;
  /**
   * The character of the brand, one position from 0 to 1 on each axis. An axis that is
   * not given sits in the middle; a position beyond a pole is brought back to that pole.
   */
  intent?: Partial<Intent>;
  /**
   * The proposals the visitor kept, by their rank in the lists of the brand guide.
   * The first proposal is kept wherever nothing, or something that does not exist, is given.
   */
  keptProposals?: { palette?: number; typography?: number; mark?: number };
}

/** A serialisable description of the brand guide. Renderers draw it and decide nothing. */
export interface BrandGuide {
  /** The dominant colours of the source image, most present first, as "#rrggbb". */
  extractedColours: string[];
  /** The palette proposals, best first: the same extracted colours given to the roles in different ways. */
  paletteProposals: PaletteProposal[];
  /** The kept proposal: the colour of each role, the role it is legible against and the contrast reached. */
  palette: Palette;
  /** The share of a composition's surface that the accent colour holds, from 0 to 1. */
  accentShare: number;
  /** The typography proposals, best first: the families nearest to the intent. */
  typographyProposals: Typography[];
  /** The kept proposal: the family or families, and how the text of each size is set in them. */
  typography: Typography;
  /** The named sizes of text, smallest first, and the ratio that separates them. */
  typeScale: TypeScale;
  /** The named steps of space between elements, smallest first. */
  spacingScale: SpacingScale;
  /** The composition principle: how elements are arranged and what form they take. */
  composition: Composition;
  /** The single example page that applies every element of the brand guide together. */
  specimen: Specimen;
  /** The mark proposals, in the colours of the kept palette: one for each treatment of the drawn character. */
  markProposals: Mark[];
  /** The brand name and the kept mark proposal. */
  logo: Logo;
}

export function generateBrandGuide({ pixels, brandName, intent: givenIntent, keptProposals }: BrandGuideInputs): BrandGuide {
  const intent = completeIntent(givenIntent);
  const extracted = extractColours(pixels);
  const paletteProposals = proposePalettes(extracted, intent);
  const typographyProposals = proposeTypographies(intent);
  const { palette } = kept(paletteProposals, keptProposals?.palette);
  const name = nameOrExample(brandName);
  const markProposals = proposeMarks(name, intent, palette);
  const accentShare = deriveAccentShare(intent);
  const typeScale = deriveTypeScale(intent);
  const composition = deriveComposition(intent);
  return {
    extractedColours: extracted.map(({ lab }) => hexFromLab(lab)),
    paletteProposals,
    palette,
    accentShare,
    typographyProposals,
    typography: kept(typographyProposals, keptProposals?.typography),
    typeScale,
    spacingScale: deriveSpacingScale(intent),
    composition,
    // The proportions of the source image shape the figure; the image itself stays out of the brand guide.
    specimen: deriveSpecimen(intent, composition, palette, typeScale, pixels.width / pixels.height, findFocus(pixels)),
    markProposals,
    logo: { brandName: name, mark: kept(markProposals, keptProposals?.mark) },
  };
}

/** The proposal of the given rank, or the first one when that rank does not exist. */
function kept<Proposal>(proposals: Proposal[], rank: unknown): Proposal {
  const chosen = typeof rank === 'number' && Number.isInteger(rank) ? proposals[rank] : undefined;
  return chosen ?? proposals[0]!;
}
