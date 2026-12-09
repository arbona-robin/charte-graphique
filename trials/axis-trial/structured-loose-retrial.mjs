// Throwaway, ticket #5: second trial of the structured–loose axis, which the
// first trial found not readable. Six phrasings fixed in advance, scored on
// the reference set plus fifteen images whose arrangement is known
// (extra-images/manifest.json). Writes retrial-scores.json and
// retrial-report.html.
//
// Run: npm run retrial

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import {
  AutoProcessor,
  AutoTokenizer,
  RawImage,
  SiglipTextModel,
  SiglipVisionModel,
  env,
} from '@huggingface/transformers';

const here = path.dirname(fileURLToPath(import.meta.url));
const MODEL = 'Xenova/siglip-base-patch16-224';
const REVISION = '4649052661e53c7000355844105f8a1792088239';
env.cacheDir = path.join(here, '.cache');

// [structured, loose]. Fixed before any score was looked at.
const PAIRS = [
  ['a neat grid of rows and columns', 'things scattered at random'],
  ['a tidy, aligned layout', 'a messy, scattered layout'],
  ['a symmetrical, centred composition', 'an off-centre, asymmetrical composition'],
  ['evenly spaced repeated elements', 'unevenly spaced elements of different sizes'],
  ['a rigid, orderly design', 'a spontaneous, free-flowing design'],
  ['straight rows in perfect order', 'a jumble in disorder'],
];

async function load(dir) {
  const manifest = JSON.parse(await readFile(path.join(here, dir, 'manifest.json'), 'utf8'));
  return manifest.images.map((image) => ({
    src: `${dir}/${image.file}`,
    name: image.file.replace(/\.\w+$/, ''),
    expected: image.expected ?? null,
  }));
}
const images = [...(await load('extra-images')), ...(await load('../../reference-set'))];

async function readImage(src) {
  const { data, info } = await sharp(path.join(here, src))
    .flatten({ background: '#ffffff' })
    .toColourspace('srgb')
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return new RawImage(new Uint8ClampedArray(data), info.width, info.height, 3);
}

function unitRows(tensor) {
  const [n, d] = tensor.dims;
  return Array.from({ length: n }, (_, i) => {
    const row = Array.from(tensor.data.subarray(i * d, (i + 1) * d));
    const norm = Math.hypot(...row);
    return row.map((value) => value / norm);
  });
}
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);

const options = { revision: REVISION, dtype: 'fp32' };
const tokenizer = await AutoTokenizer.from_pretrained(MODEL, { revision: REVISION });
const processor = await AutoProcessor.from_pretrained(MODEL, { revision: REVISION });
const textModel = await SiglipTextModel.from_pretrained(MODEL, options);
const visionModel = await SiglipVisionModel.from_pretrained(MODEL, options);

const textVectors = unitRows(
  (await textModel(tokenizer(PAIRS.flat(), { padding: 'max_length', truncation: true }))).pooler_output,
);
const imageVectors = [];
for (const image of images) {
  imageVectors.push(unitRows((await visionModel(await processor(await readImage(image.src)))).pooler_output)[0]);
}

// Positive means closer to the loose phrasing.
const perPair = PAIRS.map((_, p) =>
  imageVectors.map((image) => dot(image, textVectors[p * 2 + 1]) - dot(image, textVectors[p * 2])),
);
const meanScores = images.map((_, i) => perPair.reduce((sum, pair) => sum + pair[i], 0) / PAIRS.length);

/** Of all (structured, loose) pairs of known images, how many are in the expected order. */
function pairsInOrder(scores) {
  let right = 0;
  let total = 0;
  images.forEach((a, i) => {
    if (a.expected !== 'structured') return;
    images.forEach((b, j) => {
      if (b.expected !== 'loose') return;
      total++;
      if (scores[i] < scores[j]) right++;
    });
  });
  return { right, total };
}

const rows = [
  ...PAIRS.map(([structured, loose], p) => ({ label: `“${structured}” against “${loose}”`, scores: perPair[p] })),
  { label: 'Mean of the six phrasings', scores: meanScores },
].map((row) => ({ ...row, ...pairsInOrder(row.scores) }));

function spearman(a, b) {
  const ranks = (values) => {
    const result = [];
    values.map((value, i) => [value, i]).sort((x, y) => x[0] - y[0]).forEach(([, i], rank) => (result[i] = rank));
    return result;
  };
  const ra = ranks(a);
  const rb = ranks(b);
  const middle = (a.length - 1) / 2;
  let num = 0;
  let den = 0;
  for (let i = 0; i < a.length; i++) {
    num += (ra[i] - middle) * (rb[i] - middle);
    den += (ra[i] - middle) ** 2;
  }
  return num / den;
}

// Do the six phrasings order the images the same way?
const phrasingAgreement = [];
for (let a = 0; a < perPair.length; a++)
  for (let b = a + 1; b < perPair.length; b++) phrasingAgreement.push(spearman(perPair[a], perPair[b]));

// Does this reading of structured–loose repeat an axis of the first trial?
// Compared on the reference set, against the first trial's fp32 scores.
const firstTrial = JSON.parse(await readFile(path.join(here, 'scores.json'), 'utf8'));
const referenceScores = firstTrial.files.map(
  (file) => meanScores[images.findIndex((image) => image.src === `../../reference-set/${file}`)],
);
const againstFirstTrial = firstTrial.results[0].axes.map((axis) => ({
  axis: axis.name,
  spearman: spearman(referenceScores, axis.scores),
}));

await writeFile(
  path.join(here, 'retrial-scores.json'),
  JSON.stringify(
    { model: MODEL, revision: REVISION, dtype: 'fp32', images, pairs: PAIRS, rows, phrasingAgreement, againstFirstTrial },
    null,
    1,
  ),
);

const signed = (value) => (value >= 0 ? '+' : '') + value.toFixed(3);
const strip = (scores) =>
  images
    .map((image, i) => ({ image, score: scores[i] }))
    .sort((a, b) => a.score - b.score)
    .map(
      ({ image, score }) =>
        `<figure class="${image.expected ?? 'unknown'}"><img src="${image.src}" alt="" loading="lazy"><figcaption>${image.expected ? `<b>${image.expected === 'structured' ? 'S' : 'L'}</b> ` : ''}${signed(score)}<br>${image.name}</figcaption></figure>`,
    )
    .join('\n');

const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Structured–loose: second trial</title>
<style>
  body { font: 14px/1.4 system-ui, sans-serif; margin: 2rem; background: #fff; color: #111; }
  h2 { margin-top: 3rem; }
  .poles { display: flex; justify-content: space-between; margin: 0.5rem 0; }
  .strip { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; }
  figure { margin: 0; padding: 4px; border: 3px solid transparent; }
  figure.structured { border-style: solid; border-color: #111; }
  figure.loose { border-style: dashed; border-color: #111; }
  img { width: 100%; aspect-ratio: 1; object-fit: contain; background: #ddd; display: block; }
  figcaption { font-size: 11px; overflow-wrap: anywhere; }
  b { font-weight: inherit; background: #111; color: #fff; padding: 0 3px; }
</style>
<h1>Structured–loose: second trial</h1>
<p>${MODEL} at revision ${REVISION.slice(0, 7)}, fp32. ${images.length} images: the reference set
plus ${images.filter((image) => image.expected).length} images whose arrangement was fixed in advance, marked
<b>S</b> with a solid frame (expected structured) or <b>L</b> with a dashed frame (expected loose).
Each strip runs from structured to loose. If the axis is readable, solid frames come first and dashed
frames last.</p>
<p>“Pairs in the expected order” counts, among every pairing of one S image with one L image, those
the model orders S before L. Half of them would be chance. It is a count on fifteen images, not an accuracy.</p>
${rows
  .map(
    (row) => `<section><h2>${row.label}</h2>
<p>Pairs in the expected order: ${row.right} of ${row.total}.</p>
<p class="poles"><span>structured</span><span>loose</span></p>
<div class="strip">${strip(row.scores)}</div></section>`,
  )
  .join('\n')}
</html>
`;
await writeFile(path.join(here, 'retrial-report.html'), html);

for (const row of rows) console.log(`${row.right}/${row.total}  ${row.label}`);
console.log(`Rank agreement between phrasings: ${phrasingAgreement.map((value) => value.toFixed(2)).join(', ')}`);
for (const row of againstFirstTrial) console.log(`Against first-trial ${row.axis}: ${row.spearman.toFixed(2)}`);
const ordered = images.map((image, i) => ({ ...image, score: meanScores[i] })).sort((a, b) => a.score - b.score);
console.log(ordered.map((k) => `${signed(k.score)} ${k.expected ? k.expected[0].toUpperCase() : ' '} ${k.name}`).join('\n'));
