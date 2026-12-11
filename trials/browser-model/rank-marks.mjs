// PROTOTYPE, throwaway (ticket #34, follow-up): TinyCLIP ranks the kept families of marks.
// Lives here because this folder holds Transformers.js and sharp; writes into ../mark-families.
//
// For each image below, the intent is the one TinyCLIP reads in it, as the tool will (ADR 0005: on each
// axis, the rank of its q8 score among the 26 reference images). The kept families, and the second
// versions of those to rework, are
// drawn in that case's palette, rendered to PNG by sharp, and read by TinyCLIP's image encoder
// (q8, the precision the tool ships). Two ways of ranking them:
//   - image: the cosine between the mark's vector and the source image's vector;
//   - intent: the mark read on the four axes with the tool's phrasings, each score turned into its
//     rank among all the marks drawn here, and the distance of that position to the case's intent.
// The draft rule "one role per axis" is written beside them. Nothing here is measured against a truth:
// the author judges by eye.
//
// Run: node rank-marks.mjs   (from this folder; the model is read from the axis trial's cache)

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import { AutoProcessor, CLIPModel, RawImage, Tensor, env } from '@huggingface/transformers';
import { generateBrandGuide } from '../../src/core/brand-guide.ts';
import { CANDIDATES, FAMILIES, REWORKED_IDS, axisRule, markColours, svg } from '../mark-families/families.ts';
import { AXES as AXIS_KEYS } from '../../src/core/intent.ts';
import { MODELS } from './candidates.mjs';
import { AXES } from './phrasings.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const referenceSet = path.resolve(here, '../../reference-set');
env.cacheDir = path.resolve(here, '../axis-trial/.cache');
const DTYPE = 'q8';
const model = MODELS.find((m) => m.key === 'tinyclip');

const saved = JSON.parse(await readFile(path.join(here, 'public/data/node-scores.json'), 'utf8')).models.tinyclip;
const vectorOf = saved.textVectors;
const dummy = saved.dummyText;
const text = {
  input_ids: new Tensor('int64', BigInt64Array.from(dummy.input_ids, BigInt), [1, dummy.input_ids.length]),
  attention_mask: new Tensor('int64', BigInt64Array.from(dummy.attention_mask, BigInt), [1, dummy.attention_mask.length]),
};

const processor = await AutoProcessor.from_pretrained(model.id, { revision: model.revision });
const clip = await CLIPModel.from_pretrained(model.id, { revision: model.revision, dtype: DTYPE });
const unit = (row) => {
  const norm = Math.hypot(...row);
  return row.map((v) => v / norm);
};
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const vectorOfImage = async (rawImage) => unit(Array.from((await clip({ ...text, pixel_values: (await processor(rawImage)).pixel_values })).image_embeds.data));
const axisScores = (vector) =>
  Object.fromEntries(AXES.map(({ key, pairs }) => [key, pairs.reduce((s, [from, to]) => s + dot(vector, vectorOf[to]) - dot(vector, vectorOf[from]), 0) / pairs.length]));

async function rawFromFile(file) {
  const { data, info } = await sharp(path.join(referenceSet, file)).flatten({ background: '#ffffff' }).toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return new RawImage(new Uint8ClampedArray(data), info.width, info.height, 3);
}
async function rawFromSvg(markSvg, background) {
  const withGround = markSvg.replace(/^<svg([^>]*)>/, `<svg$1><rect width="100" height="100" fill="${background}"/>`);
  const { data, info } = await sharp(Buffer.from(withGround), { density: 300 }).resize(224, 224).flatten({ background }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return new RawImage(new Uint8ClampedArray(data), info.width, info.height, 3);
}
/** The pixels the core is handed, as the page hands them: longest side 200, RGBA. */
async function sourcePixels(file) {
  const { data, info } = await sharp(path.join(referenceSet, file)).resize(200, 200, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8ClampedArray(data) };
}

/** The images compared, each with a brand name for its marks. */
const IMAGES = [
  { file: 'medici-ewer.jpg', name: 'Atelier Brume' },
  { file: 'dove-sun.jpg', name: 'Maison Ocre' },
  { file: 'kathmandu-street.jpg', name: 'Kiosque Sud' },
  { file: 'phenakistoscope-disc.jpg', name: 'Disque Vif' },
  { file: 'saint-gaudens-victory.jpg', name: 'Victoire' },
  { file: 'flag-one-hundred-years.jpg', name: 'Grand Pavois' },
  { file: 'winnipeg-tower.jpg', name: 'Tour Nord' },
  { file: 'platt-cornish-landscape.jpg', name: 'Lande Douce' },
];
/** The intent TinyCLIP reads in a reference image: on each axis, the rank of its q8 score among the 26, from 0 to 1. */
const referenceFiles = JSON.parse(await readFile(path.join(here, 'public/data/node-scores.json'), 'utf8')).files;
const referenceScores = saved.node[DTYPE].scores;
const intentOf = (file) => {
  const at = referenceFiles.indexOf(file);
  return Object.fromEntries(
    AXIS_KEYS.map((axis) => {
      const sorted = referenceScores.map((s) => s[axis]).sort((a, b) => a - b);
      return [axis, sorted.indexOf(referenceScores[at][axis]) / (sorted.length - 1)];
    }),
  );
};
const POLE_NAMES = { calmEnergetic: ['calme', 'énergique'], classicModern: ['classique', 'moderne'], structuredLoose: ['structuré', 'libre'], organicGeometric: ['organique', 'géométrique'] };
const describe = (intent) => AXIS_KEYS.map((axis) => `${POLE_NAMES[axis][intent[axis] < 0.5 ? 0 : 1]} ${intent[axis].toFixed(2)}`).join(' · ');

const cases = [];
const started = performance.now();
let marksRead = 0;
for (const { file, name } of IMAGES) {
  const pixels = await sourcePixels(file);
  const imageVector = await vectorOfImage(await rawFromFile(file));
  const intent = intentOf(file);
  {
    const label = describe(intent);
    const palette = generateBrandGuide({ pixels, brandName: name, intent }).palette;
    const context = { name, intent, palette, pixels, today: [], ...markColours(palette) };
    const candidates = [];
    for (const id of CANDIDATES) {
      const family = FAMILIES.find((f) => f.id === id);
      const markSvg = svg(family.draw(context));
      const vector = await vectorOfImage(await rawFromSvg(markSvg, context.background));
      marksRead++;
      candidates.push({ id, label: family.label + (REWORKED_IDS.includes(id) ? ' v2' : ''), svg: markSvg, imageSimilarity: dot(vector, imageVector), scores: axisScores(vector) });
    }
    cases.push({ file, name, label, intent, background: context.background, candidates });
  }
}
const msPerMark = (performance.now() - started) / marksRead;

// Each axis score turned into its rank among every mark drawn here, from 0 to 1.
const all = cases.flatMap((c) => c.candidates);
for (const { key } of AXES) {
  const sorted = all.map((c) => c.scores[key]).sort((a, b) => a - b);
  for (const candidate of all) {
    candidate.position ??= {};
    candidate.position[key] = sorted.indexOf(candidate.scores[key]) / (sorted.length - 1);
  }
}
for (const c of cases) {
  for (const candidate of c.candidates) {
    candidate.intentDistance = Math.hypot(...AXES.map(({ key }) => candidate.position[key] - c.intent[key]));
  }
  c.rule = axisRule(c.intent);
  c.byImage = [...c.candidates].sort((p, q) => q.imageSimilarity - p.imageSimilarity).map((x) => x.id);
  c.byIntent = [...c.candidates].sort((p, q) => p.intentDistance - q.intentDistance).map((x) => x.id);
}

await writeFile(
  path.resolve(here, '../mark-families/tinyclip-ranking.json'),
  JSON.stringify({ model: model.id, revision: model.revision, dtype: DTYPE, msPerMark: Math.round(msPerMark), cases }, null, 1),
);
console.log(`${marksRead} marks read, ${msPerMark.toFixed(0)} ms each (decode, render and inference, Node).`);
for (const c of cases) {
  const sims = c.candidates.map((x) => x.imageSimilarity);
  console.log(`${c.name} | ${c.label}\n  rule:   ${c.rule.join(', ')}\n  image:  ${c.byImage.slice(0, 4).join(', ')}   (cosines ${Math.min(...sims).toFixed(3)} to ${Math.max(...sims).toFixed(3)})\n  intent: ${c.byIntent.slice(0, 4).join(', ')}`);
}
