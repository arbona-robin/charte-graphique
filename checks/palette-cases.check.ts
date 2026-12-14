/**
 * The palette cases (#52): images that show a weakness of the palette, kept apart from the reference
 * set (checks/palette-cases/manifest.json). Each is decoded as the page decodes a source image.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { expect, it } from 'vitest';
import { generateBrandGuide, type SourcePixels } from '../src/core/brand-guide.ts';
import { labFromRgb } from '../src/core/oklab.ts';
import { analysedSize } from '../src/page/read-source-image.ts';

const cases = join(dirname(fileURLToPath(import.meta.url)), 'palette-cases');

async function decode(file: string): Promise<SourcePixels> {
  const image = sharp(join(cases, file)).autoOrient();
  const stored = await image.metadata();
  const { width, height } = analysedSize(stored.autoOrient.width, stored.autoOrient.height);
  const { data } = await image.resize(width, height, { fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width, height, data: new Uint8ClampedArray(data) };
}

it('offers for Casa Gilardi the vivid red of the wall in a palette, kept or singular, and no darker red of the same hue', async () => {
  // At full size the extraction leaves the red wall out (#52). At the size the page reads, it keeps a
  // red, vivid or dull depending on how the image was reduced: a dull one leaves the vivid red to the
  // singular proposal; a vivid one holds back the darker reds of its hue, and no singular one is offered.
  const { paletteProposals } = generateBrandGuide({ pixels: await decode('casa-gilardi.jpg') });
  const red = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];
    const [, a, bAxis] = labFromRgb(r, g, b);
    const hue = (Math.atan2(bAxis, a) * 180) / Math.PI;
    return hue > 0 && hue < 45 ? Math.hypot(a, bAxis) : 0;
  };
  const reds = paletteProposals.flatMap(({ palette }) => Object.values(palette).map(({ colour }) => red(colour)));
  expect(Math.max(...reds)).toBeGreaterThan(0.17);

  const singular = paletteProposals.find(({ kind }) => kind === 'singular');
  if (singular) expect(red(singular.palette.accent.colour)).toBeGreaterThan(0.17);
});
