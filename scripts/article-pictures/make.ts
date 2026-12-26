/**
 * Makes the pictures of the article (#75) into src/article/pictures/, as src/article/pictures.ts names them:
 * - a square thumbnail of each image of the reference set, cut to its middle, transparency laid on
 *   white as the model reads it (src/core/model-input.ts);
 * - the pages of the three brand guides of the trial, from the PDFs of trials/llm-comparison/outputs/,
 *   drawn by `pdftoppm -r 55`.
 *
 * sharp compresses, in WebP. Run it with `node scripts/article-pictures/make.ts` again whenever the
 * reference set or the trial's PDFs change. It needs pdftoppm, of Poppler (`brew install poppler`;
 * the pictures were made with 26.04.0). The painting of the trial is the explainer's own picture,
 * made by scripts/explainer-pictures/make.ts.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  GUIDE_PAGE_PICTURE,
  GUIDE_PAGES,
  guidePagePicture,
  THUMBNAIL_SIDE,
  thumbnailPicture,
  TRIAL_GUIDES,
} from '../../src/article/pictures.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));

/** Dots an inch pdftoppm draws the pages at: A4 in landscape is then 644 pixels wide, over twice the room a page takes. */
const PAGES_DPI = 55;
/** WebP quality of the thumbnails, and of the pages, whose small text shows compression first: working values. */
const THUMBNAIL_QUALITY = 75;
const PAGE_QUALITY = 82;

const written: string[] = [];
const write = (file: string, bytes: Buffer) => {
  writeFileSync(join(root, file), bytes);
  written.push(`${file}: ${(bytes.length / 1000).toFixed(1)} kB`);
};

const { images } = JSON.parse(readFileSync(join(root, 'reference-set/manifest.json'), 'utf8')) as {
  images: { file: string }[];
};
for (const { file } of images)
  write(
    thumbnailPicture(file),
    await sharp(join(root, 'reference-set', file))
      .autoOrient()
      .flatten({ background: '#ffffff' })
      .resize(THUMBNAIL_SIDE, THUMBNAIL_SIDE, { fit: 'cover' })
      .webp({ quality: THUMBNAIL_QUALITY })
      .toBuffer(),
  );

const drawn = mkdtempSync(join(tmpdir(), 'article-pictures-'));
try {
  for (const guide of TRIAL_GUIDES) {
    execFileSync('pdftoppm', [
      '-r',
      String(PAGES_DPI),
      '-png',
      join(root, 'trials/llm-comparison/outputs', guide.pdf),
      join(drawn, guide.key),
    ]);
    for (let page = 1; page <= GUIDE_PAGES; page++) {
      const picture = await sharp(join(drawn, `${guide.key}-${page}.png`))
        .webp({ quality: PAGE_QUALITY })
        .toBuffer({ resolveWithObject: true });
      const { width, height } = picture.info;
      if (width !== GUIDE_PAGE_PICTURE.width || height !== GUIDE_PAGE_PICTURE.height)
        throw new Error(`Page ${page} of ${guide.pdf} is ${width} by ${height}, not the size pictures.ts says`);
      write(guidePagePicture(guide, page), picture.data);
    }
  }
} finally {
  rmSync(drawn, { recursive: true, force: true });
}
console.log(written.join('\n'));
