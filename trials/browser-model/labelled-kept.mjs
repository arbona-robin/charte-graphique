// Ticket #28: the fifteen images labelled structured or loose (../axis-trial/extra-images),
// read by the tool's own path (core preparation, cut q8 encoder, WASM engine) and scored with
// the shipped calibration: how many structured–loose pairs the kept phrasings put in order,
// together and one by one. Run from the repository: node trials/browser-model/labelled-kept.mjs
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CUT_FILE, modelInputOf, sessionOf } from '../../scripts/model/model.mjs';
import { axisScore } from '../../src/core/reading.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const folder = path.resolve(here, '../axis-trial/extra-images');
const calibration = JSON.parse(await readFile(path.resolve(here, '../../src/model/calibration.json'), 'utf8'));
const { images } = JSON.parse(await readFile(path.join(folder, 'manifest.json'), 'utf8'));

const encoder = await sessionOf(CUT_FILE);
const vectors = [];
for (const { file } of images) vectors.push((await encoder.run({ pixel_values: await modelInputOf(path.join(folder, file)) })).image_embeds.data);

const count = (pairs) => {
  const chosen = { ...calibration, phrasings: { ...calibration.phrasings, structuredLoose: pairs } };
  const scores = vectors.map((vector) => axisScore(vector, 'structuredLoose', chosen));
  let right = 0, total = 0;
  images.forEach((a, i) => images.forEach((b, j) => {
    if (a.expected === 'structured' && b.expected === 'loose') { total++; if (scores[i] < scores[j]) right++; }
  }));
  return `${right} of ${total}`;
};
const kept = calibration.phrasings.structuredLoose;
console.log(`kept phrasings together: ${count(kept)}`);
for (const pair of kept) console.log(`  "${pair[0]}" / "${pair[1]}": ${count([pair])}`);
