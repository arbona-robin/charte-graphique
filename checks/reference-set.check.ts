/**
 * The automated publication threshold: for every image of the reference set at each of
 * the sixteen extreme intents, generation does not fail and every contrast rule holds,
 * in every palette proposal. The same run writes the contact sheet for the author's review.
 *
 * Usage: npm run check:reference-set
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { afterAll, describe, expect, it } from 'vitest';
import { generateBrandGuide, type BrandGuide, type Intent, type SourcePixels } from '../src/core/brand-guide.ts';
import { MAX_SIDE } from '../src/page/read-source-image.ts';
import { contactSheet, describeIntent, type ContactSheetImage } from '../src/reference-check/contact-sheet.ts';
import { brokenContrastRules } from '../src/reference-check/contrast-rules.ts';

const here = dirname(fileURLToPath(import.meta.url));
const referenceSet = join(here, '../reference-set');
const contactSheetFile = join(here, 'contact-sheet.html');

interface ReferenceImage {
  file: string;
  covers: string;
}

const { images } = JSON.parse(readFileSync(join(referenceSet, 'manifest.json'), 'utf8')) as { images: ReferenceImage[] };

/** The sixteen intents that sit at a pole of every axis. */
const EXTREME_INTENTS: Intent[] = [0, 1].flatMap((calmEnergetic) =>
  [0, 1].flatMap((classicModern) =>
    [0, 1].flatMap((structuredLoose) =>
      [0, 1].map((organicGeometric) => ({ calmEnergetic, classicModern, structuredLoose, organicGeometric })),
    ),
  ),
);

/** Decodes a reference image as the page does a source image: reduced to the size the core analyses, as RGBA bytes. */
async function decode(file: string): Promise<SourcePixels> {
  const { data, info } = await sharp(join(referenceSet, file))
    .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8ClampedArray(data) };
}

const sheet: ContactSheetImage[] = [];

afterAll(() => {
  writeFileSync(contactSheetFile, contactSheet(sheet));
  console.log(`Contact sheet written to ${contactSheetFile}`);
});

describe.each(images)('$file', ({ file, covers }) => {
  const onSheet: ContactSheetImage = { address: `../reference-set/${file}`, file, covers, entries: [] };
  sheet.push(onSheet);
  let pixels: Promise<SourcePixels> | undefined;

  it.each(EXTREME_INTENTS.map((intent) => ({ intent, named: describeIntent(intent) })))('at $named', async ({ intent }) => {
    let guide: BrandGuide | undefined;
    let failure: string | undefined;
    try {
      guide = generateBrandGuide({ pixels: await (pixels ??= decode(file)), intent });
    } catch (error) {
      failure = String(error);
    }
    const brokenRules = guide ? brokenContrastRules(guide) : [];
    onSheet.entries.push({ intent, guide, failure, brokenRules });

    expect(failure, 'generation failed').toBeUndefined();
    expect(brokenRules, 'broken contrast rules').toEqual([]);
  });
});
