/**
 * The proposals the visitor kept, the palette, the typography and the mark, and the brand guide of
 * the present inputs with them. A kept proposal is held by what identifies it, not by its rank, so
 * that it stays kept where the next brand guide still offers it. It touches no element of the page.
 */
import {
  generateBrandGuide,
  type BrandGuide,
  type Intent,
  type MarkIdentity,
  type PaletteKind,
  type SourcePixels,
} from '../core/brand-guide.ts';
import type { MarkOrders } from './mark-ranking.ts';

/** What the brand guide is made from, besides the kept proposals. */
interface GuideInputs extends MarkOrders {
  pixels: SourcePixels | undefined;
  brandName: string;
  intent: Intent | undefined;
}

/** The steps whose proposals the visitor keeps one of. */
export type KeptProposal = 'palette' | 'typography' | 'mark';

export function createKeptProposals(present: () => GuideInputs) {
  /** The kept palette proposal, by its kind: its rank may change when the intent does. None before a choice. */
  let keptPalette: PaletteKind | undefined;
  /** The kept typography proposal, by the family of its headings, which no two proposals share: its rank may change when the intent does. None before a choice. */
  let keptTypography: string | undefined;
  /** The kept mark proposal, by its family and variant, which the order of the marks keeps among the proposals whatever palette is kept. None before a choice. */
  let keptMark: MarkIdentity | undefined;

  return {
    /** Keeps the proposal of a brand guide at a rank. */
    keep(guide: BrandGuide, proposal: KeptProposal, rank: number): void {
      if (proposal === 'palette') keptPalette = guide.paletteProposals[rank]!.kind;
      else if (proposal === 'typography') keptTypography = guide.typographyProposals[rank]!.settings.headings.family;
      else {
        const { family, variant } = guide.markProposals[rank]!;
        keptMark = { family, variant };
      }
    },

    /** Whether the visitor has kept a proposal: it stays kept, though the image it was kept for is removed. */
    anyKept: (): boolean => keptPalette !== undefined || keptTypography !== undefined || keptMark !== undefined,

    /** The brand guide of the present inputs, with the kept proposals. None before the model has read the image: there is no intent yet. */
    guide(): BrandGuide | undefined {
      const { pixels, brandName, intent, markOrder, familyOrder } = present();
      if (!pixels || !intent) return undefined;
      // A first pass lists the proposals of this intent, to find where the kept palette and typography now rank.
      // When the intent no longer offers a kept proposal, the first one is kept.
      const offered = generateBrandGuide({ pixels, brandName, intent });
      const palette = offered.paletteProposals.findIndex(({ kind }) => kind === keptPalette);
      const typography = offered.typographyProposals.findIndex(
        ({ settings }) => settings.headings.family === keptTypography,
      );
      // The mark is kept by its family and variant, which the core finds among its proposals itself.
      return generateBrandGuide({
        pixels,
        brandName,
        intent,
        markOrder,
        familyOrder,
        keptProposals: { palette, typography, mark: keptMark },
      });
    },
  };
}
