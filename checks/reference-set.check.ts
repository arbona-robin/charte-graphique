/**
 * The automated publication threshold: for every image of the reference set, at the intent
 * the model reads in it and at each of the sixteen extreme intents, generation does not fail
 * and every contrast rule holds,
 * in every palette proposal, for the palette and for the main colour of every mark candidate.
 * The same run writes the contact sheet for the author's review: each image at its read intent.
 *
 * Usage: npm run check:reference-set
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { afterAll, describe, expect, it } from 'vitest';
import { generateBrandGuide, type BrandGuide, type Intent, type SourcePixels } from '../src/core/brand-guide.ts';
import { intentOfScores } from '../src/core/reading.ts';
import { CALIBRATION } from '../src/model/calibration.ts';
import { orderReadInAdvance } from '../src/model/mark-orders.ts';
import { analysedSize } from '../src/page/read-source-image.ts';
import { contactSheet, describeIntent, type ContactSheetImage } from '../src/reference-check/contact-sheet.ts';
import { brokenContrastRules, brokenMarkRules } from '../src/reference-check/contrast-rules.ts';

const here = dirname(fileURLToPath(import.meta.url));
const referenceSet = join(here, '../reference-set');
const contactSheetFile = join(here, 'contact-sheet.html');

interface ReferenceImage {
  file: string;
  covers: string;
  /** The brand name the image is checked under, so that the marks are seen drawing more than one name. */
  brandName: string;
}

const { images } = JSON.parse(readFileSync(join(referenceSet, 'manifest.json'), 'utf8')) as {
  images: ReferenceImage[];
};

/** The sixteen intents that sit at a pole of every axis. */
const EXTREME_INTENTS: Intent[] = [0, 1].flatMap((calmEnergetic) =>
  [0, 1].flatMap((classicModern) =>
    [0, 1].flatMap((structuredLoose) =>
      [0, 1].map((organicGeometric) => ({ calmEnergetic, classicModern, structuredLoose, organicGeometric })),
    ),
  ),
);

/**
 * Decodes a reference image as the page does a source image: upright, reduced to the size
 * the core analyses, as RGBA bytes. The size is the page's own; the resampling is not the
 * browser's, so the pixels are close to what a visitor's browser gives, not identical.
 */
async function decode(file: string): Promise<SourcePixels> {
  const image = sharp(join(referenceSet, file)).autoOrient();
  const stored = await image.metadata();
  const { width, height } = analysedSize(stored.autoOrient.width, stored.autoOrient.height);
  const { data } = await image
    .resize(width, height, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { width, height, data: new Uint8ClampedArray(data) };
}

const contactSheetImages: ContactSheetImage[] = [];

afterAll(() => {
  writeFileSync(contactSheetFile, contactSheet(contactSheetImages));
  console.log(`Contact sheet written to ${contactSheetFile}`);
});

it('covers every image of the reference set', () => {
  const onDisk = readdirSync(referenceSet).filter((file) => file !== 'manifest.json');

  expect(images.map(({ file }) => file).sort()).toEqual(onDisk.sort());
  expect(images.length).toBeGreaterThan(0);
});

describe.each(images)('$file', ({ file, covers, brandName }) => {
  const image: ContactSheetImage = { address: `../reference-set/${file}`, file, covers, entries: [] };
  contactSheetImages.push(image);
  let pixels: Promise<SourcePixels> | undefined;

  // The intent the model reads in the image, from the scores the calibration holds for it, then the extremes.
  const readIntent = {
    intent: intentOfScores(CALIBRATION.references[file]!, CALIBRATION),
    read: true,
    inWords: 'the intent the model reads',
  };
  const extremes = EXTREME_INTENTS.map((intent) => ({ intent, read: false, inWords: describeIntent(intent) }));

  it.each([readIntent, ...extremes])('at $inWords', async ({ intent, read }) => {
    let guide: BrandGuide | undefined;
    let failure: string | undefined;
    const brokenRules: string[] = [];
    try {
      const source = await (pixels ??= decode(file));
      // At the read intent, the marks in the order the model gave them in advance (#42); at an extreme, in declaration order.
      const markOrder = read ? orderReadInAdvance(file, brandName) : undefined;
      guide = generateBrandGuide({ pixels: source, brandName, intent, markOrder });
      brokenRules.push(...brokenContrastRules(guide));
      // The marks are drawn in the kept palette: each palette proposal is kept in turn.
      for (const [rank, { kind }] of guide.paletteProposals.entries()) {
        const kept =
          rank === 0
            ? guide
            : generateBrandGuide({ pixels: source, brandName, intent, markOrder, keptProposals: { palette: rank } });
        brokenRules.push(
          ...brokenMarkRules(kept).map((rule) => `palette proposal ${rank + 1} (${kind}) kept: ${rule}`),
        );
      }
    } catch (error) {
      guide = undefined;
      failure = String(error);
    }
    image.entries.push({ intent, read, guide, failure, brokenRules });

    expect(failure, 'generation failed').toBeUndefined();
    expect(brokenRules, 'broken contrast rules').toEqual([]);
  });
});
