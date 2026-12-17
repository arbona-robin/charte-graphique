/**
 * The core of the tool: a pure function from inputs to a brand guide.
 * No DOM, no randomness, no clock: the same inputs always give the same brand guide.
 */

import { deriveCornerRadius } from './corners.ts';
import { extractColours, findDistinctColour } from './extract-colours.ts';
import { completeIntent, type Intent } from './intent.ts';
import { drawMarkCandidates, nameOrExample, type Logo } from './logo.ts';
import { findKeptMark, inFamilyOrder, inOrder, proposeMarks, type Mark, type MarkIdentity } from './marks.ts';
import { hexFromLab } from './oklab.ts';
import { deriveAccentShare, proposePalettes, type Palette, type PaletteProposal, type PaletteKind } from './palette.ts';
import { deriveSpacingScale, type SpacingScale } from './spacing-scale.ts';
import { deriveTypeScale, type TypeScale } from './type-scale.ts';
import { proposeTypographies, type Typography } from './typography.ts';

export type { Palette, PaletteColour, PaletteKind, PaletteProposal, Role } from './palette.ts';
export { ROLES } from './palette.ts';
export type { Axis, Intent } from './intent.ts';
export { AXES, POLES, completeIntent } from './intent.ts';
export type { SpacingScale, SpacingStep, StepName } from './spacing-scale.ts';
export type { Logo } from './logo.ts';
export { EXAMPLE_BRAND_NAME, nameOrExample } from './logo.ts';
export type { Mark, MarkFamily, MarkIdentity } from './marks.ts';
export { isSameMark, MARK_FAMILIES, MARK_PROPOSAL_COUNT, markName } from './marks.ts';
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
   * What the model reads in the source image, one position from 0 to 1 on each axis. An axis
   * that is not given sits in the middle; a position beyond a pole is brought back to that pole.
   */
  intent?: Partial<Intent>;
  /**
   * The order of the marks: candidates by their family and variant, nearest to the source image
   * first, as the model ranks them. Candidates it does not name follow in declaration order;
   * without it, all do, which serves the tests and the development page only (ADR 0007).
   */
  markOrder?: readonly MarkIdentity[];
  /**
   * An order the model gave the marks of another brand name, the example image's under the example
   * name (#66), in place of an order of these marks: the candidates are ranked by its families
   * alone, and the proposals are the first four families it prefers that this name draws. An order
   * of these marks, when given, comes first.
   */
  familyOrder?: readonly MarkIdentity[];
  /**
   * The proposals the visitor kept: the palette and the typography by their rank in the lists of
   * the brand guide, the mark by its family and variant. The first proposal is kept wherever
   * nothing, or something that is not offered, is given.
   */
  keptProposals?: { palette?: number; typography?: number; mark?: MarkIdentity };
}

/** A serialisable description of the brand guide. Renderers draw it and decide nothing. */
export interface BrandGuide {
  /** The dominant colours of the source image, most present first, as "#rrggbb". */
  extractedColours: string[];
  /** The palette proposals, best first: the same extracted colours given to the roles in different ways. */
  paletteProposals: PaletteProposal[];
  /** The kept proposal: the colour of each role, the role it is legible against and the contrast reached. */
  palette: Palette;
  /** The share of a surface that the accent colour holds, from 0 to 1. */
  accentShare: number;
  /** The typography proposals, best first: the families nearest to the intent. */
  typographyProposals: Typography[];
  /** The kept proposal: the family or families, and how the text of each size is set in them. */
  typography: Typography;
  /** The named sizes of text, smallest first, and the ratio that separates them. */
  typeScale: TypeScale;
  /** The named steps of space between elements, smallest first. */
  spacingScale: SpacingScale;
  /** The radius of the corners of a surface, in CSS pixels, a whole number; none for square corners. */
  cornerRadius: number;
  /** Every candidate mark, in the order of the marks, drawn in the colours of the kept palette. */
  markCandidates: Mark[];
  /** The mark proposals: the first candidates of the order from different families, four at most. */
  markProposals: Mark[];
  /** The brand name and the kept mark proposal. */
  logo: Logo;
}

export function generateBrandGuide({
  pixels,
  brandName,
  intent: givenIntent,
  markOrder,
  familyOrder,
  keptProposals,
}: BrandGuideInputs): BrandGuide {
  const intent = completeIntent(givenIntent);
  const extracted = extractColours(pixels);
  // A colour of the image the extraction left out, if any, makes a proposal of its own (#52).
  const paletteProposals = proposePalettes(
    extracted,
    intent,
    findDistinctColour(
      pixels,
      extracted.map(({ lab }) => lab),
    ),
  );
  const typographyProposals = proposeTypographies(intent);
  const { palette } = kept(paletteProposals, keptProposals?.palette);
  const name = nameOrExample(brandName);
  // The order never depends on the palette: keeping another one recolours the same marks, in the same order.
  const drawn = drawMarkCandidates(name, intent, palette);
  const markCandidates = familyOrder && !markOrder ? inFamilyOrder(drawn, familyOrder) : inOrder(drawn, markOrder);
  const markProposals = proposeMarks(markCandidates, markOrder !== undefined || familyOrder !== undefined);
  const accentShare = deriveAccentShare(intent);
  const typeScale = deriveTypeScale(intent);
  return {
    extractedColours: extracted.map(({ lab }) => hexFromLab(lab)),
    paletteProposals,
    palette,
    accentShare,
    typographyProposals,
    typography: kept(typographyProposals, keptProposals?.typography),
    typeScale,
    spacingScale: deriveSpacingScale(intent),
    cornerRadius: deriveCornerRadius(intent),
    markCandidates,
    markProposals,
    logo: { brandName: name, mark: findKeptMark(markProposals, keptProposals?.mark) },
  };
}

/**
 * The rank of the palette proposal a brand guide kept, the one whose palette is its own; -1 for a brand guide put
 * together by hand, whose palette no proposal holds.
 */
export function keptPaletteRank({ paletteProposals, palette }: BrandGuide): number {
  return paletteProposals.findIndex((proposal) => proposal.palette === palette);
}

/** The kind of the palette proposal a brand guide kept; undefined where `keptPaletteRank` finds none. */
export function keptPaletteKind(guide: BrandGuide): PaletteKind | undefined {
  return guide.paletteProposals[keptPaletteRank(guide)]?.kind;
}

/** The proposal of the given rank, or the first one when that rank does not exist. */
function kept<Proposal>(proposals: Proposal[], rank: unknown): Proposal {
  const chosen = typeof rank === 'number' && Number.isInteger(rank) ? proposals[rank] : undefined;
  return chosen ?? proposals[0]!;
}
