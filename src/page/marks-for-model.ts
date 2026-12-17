/**
 * The mark candidates as the model ranks them (#42): every candidate a brand name and an intent
 * draw, in the colours of the first palette proposal, each with its identity, and their images
 * as the model reads them. The page ranks the visitor's marks from it, and the orders read in
 * advance are computed from it (scripts/model/mark-orders/), so that both follow the same path.
 */
import { generateBrandGuide, type Intent, type MarkIdentity, type SourcePixels } from '../core/brand-guide.ts';
import type { Pixels } from '../model/model-events.ts';
import { renderForModel } from './render-mark.ts';

export function marksForModel(
  pixels: SourcePixels,
  brandName: string,
  intent: Intent,
): { candidates: MarkIdentity[]; images: () => Promise<Pixels[]> } {
  // Without kept proposals the marks are drawn in the first palette, the one they are ranked in.
  const { markCandidates, paletteProposals } = generateBrandGuide({ pixels, brandName, intent });
  const background = paletteProposals[0]!.palette.background.colour;
  return {
    candidates: markCandidates.map(({ family, variant }) => ({ family, variant })),
    images: async () => {
      const images: Pixels[] = [];
      for (const { svg } of markCandidates) images.push(await renderForModel(svg, background));
      return images;
    },
  };
}
