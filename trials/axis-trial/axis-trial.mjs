// Throwaway trial for ticket #5: can a zero-shot image-text classifier read
// the four axes from an image? Scores every reference image on every axis and
// writes scores.json and report.html next to this file.
//
// Run: npm run trial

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
const referenceSet = path.resolve(here, '../../reference-set');

const MODEL = 'Xenova/siglip-base-patch16-224';
const REVISION = '4649052661e53c7000355844105f8a1792088239';
// Full precision first, so a verdict does not depend on quantisation; then
// 8-bit, to see whether the orderings survive it.
const VARIANTS = ['fp32', 'q8'];

env.cacheDir = path.join(here, '.cache');

// Three phrasings per pole. `from` is the pole at 0, `to` the pole at 1.
const AXES = [
  {
    name: 'calm–energetic',
    from: 'calm',
    to: 'energetic',
    pairs: [
      ['a calm, quiet image', 'an energetic, intense image'],
      ['a serene and restrained picture', 'a vivid and dynamic picture'],
      ['soft muted colours and stillness', 'bold saturated colours and movement'],
    ],
  },
  {
    name: 'classic–modern',
    from: 'classic',
    to: 'modern',
    pairs: [
      ['a classic, traditional image', 'a modern, contemporary image'],
      ['an old-fashioned, historical picture', 'a present-day, up-to-date picture'],
      ['classical art from a past century', 'modern design from this century'],
    ],
  },
  {
    name: 'structured–loose',
    from: 'structured',
    to: 'loose',
    pairs: [
      ['a structured, orderly composition', 'a loose, free composition'],
      ['elements arranged on a strict grid', 'elements scattered freely'],
      ['a symmetrical, regular arrangement', 'an asymmetrical, irregular arrangement'],
    ],
  },
  {
    name: 'organic–geometric',
    from: 'organic',
    to: 'geometric',
    pairs: [
      ['organic, curved, irregular shapes', 'geometric, angular, constructed shapes'],
      ['soft natural flowing forms', 'straight lines and sharp angles'],
      ['hand-drawn rounded shapes', 'precise shapes drawn with ruler and compass'],
    ],
  },
];

const manifest = JSON.parse(await readFile(path.join(referenceSet, 'manifest.json'), 'utf8'));
const files = manifest.images.map((image) => image.file);

/** Decodes an image to RGB, transparent areas flattened onto white. */
async function readImage(file) {
  const { data, info } = await sharp(path.join(referenceSet, file))
    .flatten({ background: '#ffffff' })
    .toColourspace('srgb')
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return new RawImage(new Uint8ClampedArray(data), info.width, info.height, 3);
}

/** Splits a [n, d] tensor into n unit-length vectors. */
function unitRows(tensor) {
  const [n, d] = tensor.dims;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const row = Array.from(tensor.data.subarray(i * d, (i + 1) * d));
    const norm = Math.hypot(...row);
    rows.push(row.map((value) => value / norm));
  }
  return rows;
}

const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

function ranks(values) {
  const order = values.map((value, index) => [value, index]).sort((a, b) => a[0] - b[0]);
  const result = new Array(values.length);
  order.forEach(([, index], rank) => (result[index] = rank));
  return result;
}

/** Spearman rank correlation (no tie handling: scores are continuous). */
function spearman(a, b) {
  const ra = ranks(a);
  const rb = ranks(b);
  const ma = mean(ra);
  const mb = mean(rb);
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < ra.length; i++) {
    num += (ra[i] - ma) * (rb[i] - mb);
    da += (ra[i] - ma) ** 2;
    db += (rb[i] - mb) ** 2;
  }
  return num / Math.sqrt(da * db);
}

async function runVariant(dtype) {
  const options = { revision: REVISION, dtype };
  const tokenizer = await AutoTokenizer.from_pretrained(MODEL, { revision: REVISION });
  const processor = await AutoProcessor.from_pretrained(MODEL, { revision: REVISION });
  const textModel = await SiglipTextModel.from_pretrained(MODEL, options);
  const visionModel = await SiglipVisionModel.from_pretrained(MODEL, options);

  const texts = AXES.flatMap((axis) => axis.pairs.flat());
  const textInputs = tokenizer(texts, { padding: 'max_length', truncation: true });
  const textVectors = unitRows((await textModel(textInputs)).pooler_output);

  const started = performance.now();
  const imageVectors = [];
  for (const file of files) {
    const inputs = await processor(await readImage(file));
    imageVectors.push(unitRows((await visionModel(inputs)).pooler_output)[0]);
  }
  const msPerImage = (performance.now() - started) / files.length;

  // Score of an image on one phrasing: similarity to the `to` pole minus
  // similarity to the `from` pole. Score on the axis: mean over phrasings.
  const axes = AXES.map((axis, axisIndex) => {
    const perPair = axis.pairs.map((_, pairIndex) => {
      const base = (axisIndex * axis.pairs.length + pairIndex) * 2;
      return imageVectors.map(
        (image) => dot(image, textVectors[base + 1]) - dot(image, textVectors[base]),
      );
    });
    const scores = files.map((_, i) => mean(perPair.map((pair) => pair[i])));
    const agreement = [];
    for (let a = 0; a < perPair.length; a++) {
      for (let b = a + 1; b < perPair.length; b++) {
        agreement.push(spearman(perPair[a], perPair[b]));
      }
    }
    return { name: axis.name, scores, perPair, phrasingAgreement: agreement };
  });

  return { dtype, msPerImage, axes };
}

const results = [];
for (const dtype of VARIANTS) {
  console.log(`Scoring ${files.length} images with ${MODEL} (${dtype})…`);
  results.push(await runVariant(dtype));
}

const [full, quantised] = results;
const betweenAxes = [];
for (let a = 0; a < AXES.length; a++) {
  for (let b = a + 1; b < AXES.length; b++) {
    betweenAxes.push({
      axes: [AXES[a].name, AXES[b].name],
      spearman: spearman(full.axes[a].scores, full.axes[b].scores),
    });
  }
}
const acrossVariants = AXES.map((axis, i) => ({
  axis: axis.name,
  spearman: spearman(full.axes[i].scores, quantised.axes[i].scores),
}));

await writeFile(
  path.join(here, 'scores.json'),
  JSON.stringify(
    { model: MODEL, revision: REVISION, files, prompts: AXES, results, betweenAxes, acrossVariants },
    null,
    1,
  ),
);

// --- Report ---------------------------------------------------------------

const fmt = (value) => value.toFixed(2);
const signed = (value) => (value >= 0 ? '+' : '') + value.toFixed(3);

function strip(axisIndex, result) {
  const axis = AXES[axisIndex];
  const order = files
    .map((file, i) => ({ file, score: result.axes[axisIndex].scores[i] }))
    .sort((a, b) => a.score - b.score);
  const cells = order
    .map(
      ({ file, score }) =>
        `<figure><img src="../../reference-set/${file}" alt="" loading="lazy"><figcaption>${signed(score)}<br>${file.replace(/\.\w+$/, '')}</figcaption></figure>`,
    )
    .join('\n');
  return `<h3>${result.dtype}</h3>
<p class="poles"><span>${axis.from}</span><span>${axis.to}</span></p>
<div class="strip">${cells}</div>`;
}

/** Positions between 0 and 1, relative to the lowest and highest image of the set. */
function relative(scores) {
  const low = Math.min(...scores);
  const high = Math.max(...scores);
  return scores.map((score) => (score - low) / (high - low));
}
const positions = full.axes.map((axis) => relative(axis.scores));

/** A four-spoke radar: centre is the first pole, rim the second. */
function radar(fileIndex) {
  const size = 150;
  const centre = size / 2;
  const radius = 46;
  const point = (axisIndex, value) => {
    const angle = -Math.PI / 2 + (axisIndex * 2 * Math.PI) / AXES.length;
    return [centre + Math.cos(angle) * radius * value, centre + Math.sin(angle) * radius * value];
  };
  const ring = (value) =>
    `<polygon points="${AXES.map((_, i) => point(i, value).map((n) => n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#bbb"/>`;
  const spokes = AXES.map((_, i) => {
    const [x, y] = point(i, 1);
    return `<line x1="${centre}" y1="${centre}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#bbb"/>`;
  }).join('');
  const labels = AXES.map((axis, i) => {
    const [x, y] = point(i, 1.32);
    return `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" font-size="9">${axis.to}</text>`;
  }).join('');
  const shape = AXES.map((_, i) => point(i, positions[i][fileIndex]).map((n) => n.toFixed(1)).join(',')).join(' ');
  return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="${AXES.map((axis, i) => `${axis.to} ${fmt(positions[i][fileIndex])}`).join(', ')}">${ring(1)}${ring(0.5)}${spokes}<polygon points="${shape}" fill="#1113" stroke="#111"/>${labels}</svg>`;
}

const profiles = files
  .map(
    (file, i) =>
      `<figure><img src="../../reference-set/${file}" alt="" loading="lazy">${radar(i)}<figcaption>${file.replace(/\.\w+$/, '')}</figcaption></figure>`,
  )
  .join('\n');

const sections = AXES.map((axis, i) => {
  const prompts = axis.pairs
    .map(([from, to]) => `<li>“${from}” against “${to}”</li>`)
    .join('');
  return `<section>
<h2>${axis.name}</h2>
<ul>${prompts}</ul>
<p>Rank agreement between phrasings (Spearman, fp32): ${full.axes[i].phrasingAgreement.map(fmt).join(', ')}.
Rank agreement between fp32 and q8: ${fmt(acrossVariants[i].spearman)}.</p>
${strip(i, full)}
${strip(i, quantised)}
</section>`;
}).join('\n');

const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Axis trial</title>
<style>
  body { font: 14px/1.4 system-ui, sans-serif; margin: 2rem; background: #fff; color: #111; }
  h2 { margin-top: 3rem; }
  .poles { display: flex; justify-content: space-between; margin: 0.5rem 0; }
  .strip { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; }
  .profiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 16px; }
  figure { margin: 0; }
  svg { width: 100%; display: block; }
  img { width: 100%; aspect-ratio: 1; object-fit: contain; background: #ddd; display: block; }
  figcaption { font-size: 11px; overflow-wrap: anywhere; }
  table { border-collapse: collapse; }
  td, th { padding: 2px 12px 2px 0; text-align: left; font-weight: inherit; }
</style>
<h1>Axis trial</h1>
<p>${MODEL} at revision ${REVISION.slice(0, 7)}, ${files.length} reference images.
Each strip reads left to right, top to bottom, from the first pole to the second.
The number under an image is its mean similarity to the second pole's phrasings minus
its mean similarity to the first pole's. It orders the images; it is not an accuracy.</p>
<p>Time per image on this machine, decoding and preprocessing included, text encoder excluded, Node on CPU:
${results.map((r) => `${r.dtype} ${Math.round(r.msPerImage)} ms`).join(', ')}.</p>
<h2>Profile of each image</h2>
<p>fp32. On each spoke the centre is the first pole (${AXES.map((axis) => axis.from).join(', ')}) and the rim
the second. Positions are relative to this set: the lowest image on an axis sits at the centre, the
highest at the rim. The inner ring marks the middle.</p>
<div class="profiles">${profiles}</div>
<h2>Do two axes order the images the same way?</h2>
<p>Spearman rank correlation between axis scores (fp32). Near +1 or −1 means the two
axes carry the same information on this set.</p>
<table>${betweenAxes.map((row) => `<tr><td>${row.axes.join(' / ')}</td><td>${fmt(row.spearman)}</td></tr>`).join('')}</table>
${sections}
</html>
`;
await writeFile(path.join(here, 'report.html'), html);

console.log(`Time per image: ${results.map((r) => `${r.dtype} ${Math.round(r.msPerImage)} ms`).join(', ')}`);
for (const [i, axis] of AXES.entries()) {
  console.log(
    `${axis.name}: phrasing agreement ${full.axes[i].phrasingAgreement.map(fmt).join(', ')}; fp32 vs q8 ${fmt(acrossVariants[i].spearman)}`,
  );
}
for (const row of betweenAxes) console.log(`${row.axes.join(' / ')}: ${fmt(row.spearman)}`);
console.log('Wrote scores.json and report.html');
