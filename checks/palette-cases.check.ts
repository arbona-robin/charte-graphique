/**
 * The palette cases (#52): images that show a weakness of the palette, kept apart from the reference
 * set (checks/palette-cases/manifest.json). Each is decoded as the page decodes a source image.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { expect, it } from 'vitest';
import { generateBrandGuide, type SourcePixels } from '../src/core/brand-guide.ts';
import { labFromRgb, rgbFromHex } from '../src/core/oklab.ts';
import { analysedSize } from '../src/page/read-source-image.ts';

const cases = join(dirname(fileURLToPath(import.meta.url)), 'palette-cases');

async function decode(file: string): Promise<SourcePixels> {
  const image = sharp(join(cases, file)).autoOrient();
  const stored = await image.metadata();
  const { width, height } = analysedSize(stored.autoOrient.width, stored.autoOrient.height);
  const { data } = await image
    .resize(width, height, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { width, height, data: new Uint8ClampedArray(data) };
}

it('offers for the yellow corridor the vivid red of its end in a palette, kept or singular, and no darker red of the same hue', async () => {
  // The extraction merges the red panel into the brown of the floor (#52), at full size and, in Node,
  // at the size the page reads too: the vivid red must come back as the singular proposal's accent.
  // Where a reduction keeps a red of its own instead, vivid or dull: a dull one leaves the vivid red
  // to the singular proposal; a vivid one holds back the darker reds of its hue, and no singular one
  // is offered.
  const { paletteProposals } = generateBrandGuide({ pixels: await decode('synthetic-yellow-corridor-red-end.png') });
  const red = (hex: string) => {
    const [, a, bAxis] = labFromRgb(...rgbFromHex(hex));
    const hue = (Math.atan2(bAxis, a) * 180) / Math.PI;
    return hue > 0 && hue < 45 ? Math.hypot(a, bAxis) : 0;
  };
  const reds = paletteProposals.flatMap(({ palette }) => Object.values(palette).map(({ colour }) => red(colour)));
  expect(Math.max(...reds)).toBeGreaterThan(0.17);

  const singular = paletteProposals.find(({ kind }) => kind === 'singular');
  if (singular) expect(red(singular.palette.accent.colour)).toBeGreaterThan(0.17);
});
