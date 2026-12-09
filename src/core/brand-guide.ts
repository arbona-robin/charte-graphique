/**
 * The core of the tool: a pure function from inputs to a brand guide.
 * No DOM, no randomness, no clock: the same inputs always give the same brand guide.
 */

import { extractColours } from './extract-colours.ts';
import { hexFromLab } from './oklab.ts';
import { proposePalettes, type Palette, type PaletteProposal } from './palette.ts';

export type { Palette, PaletteColour, PaletteKind, PaletteProposal, Role } from './palette.ts';
export { ROLES } from './palette.ts';

/** The decoded source image: `data` holds RGBA bytes, row by row. */
export interface SourcePixels {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface BrandGuideInputs {
  pixels: SourcePixels;
  /**
   * The proposals the visitor kept, by their rank in the lists of the brand guide.
   * The first proposal is kept wherever nothing, or something that does not exist, is given.
   */
  keptProposals?: { palette?: number };
}

/** A serialisable description of the brand guide. Renderers draw it and decide nothing. */
export interface BrandGuide {
  /** The dominant colours of the source image, most present first, as "#rrggbb". */
  extractedColours: string[];
  /** The palette proposals, best first: the same extracted colours given to the roles in different ways. */
  paletteProposals: PaletteProposal[];
  /** The kept proposal: the colour of each role, the role it is legible against and the contrast reached. */
  palette: Palette;
}

export function generateBrandGuide({ pixels, keptProposals }: BrandGuideInputs): BrandGuide {
  const extracted = extractColours(pixels);
  const paletteProposals = proposePalettes(extracted);
  return {
    extractedColours: extracted.map(({ lab }) => hexFromLab(lab)),
    paletteProposals,
    palette: kept(paletteProposals, keptProposals?.palette).palette,
  };
}

/** The proposal of the given rank, or the first one when that rank does not exist. */
function kept<Proposal>(proposals: Proposal[], rank: unknown): Proposal {
  const chosen = typeof rank === 'number' && Number.isInteger(rank) ? proposals[rank] : undefined;
  return chosen ?? proposals[0]!;
}
