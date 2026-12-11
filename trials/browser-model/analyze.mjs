// Throwaway trial, ticket #27. Turns the saved measurements into the Markdown tables of
// REPORT.md, with the same measures as the trial page.
// Run: node analyze.mjs results-*.json > tables.md

import { readFile } from 'node:fs/promises';
import { MODELS } from './candidates.mjs';

const node = JSON.parse(await readFile('public/data/node-scores.json', 'utf8'));
const axes = node.axes.map((a) => a.key);

function ranks(values) {
  const order = values.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const r = new Array(values.length);
  order.forEach(([, i], k) => (r[i] = k));
  return r;
}
function rankAgreement(a, b) {
  const ra = ranks(a), rb = ranks(b), n = a.length;
  return 1 - (6 * ra.reduce((s, r, i) => s + (r - rb[i]) ** 2, 0)) / (n * (n * n - 1));
}
function gap(a, b) {
  const ra = ranks(a), rb = ranks(b);
  const shifts = ra.map((r, i) => Math.abs(r - rb[i]));
  return { diff: Math.max(...a.map((v, i) => Math.abs(v - b[i]))), shift: Math.max(...shifts), moved: shifts.filter((s) => s > 0).length };
}
const col = (scores, k) => scores.map((s) => s[k]);
const row = (cells) => `| ${cells.join(' | ')} |`;
const tableOf = (headers, rows) => [row(headers), row(headers.map(() => '---')), ...rows.map(row)].join('\n');
const f2 = (x) => x.toFixed(2);
const f3 = (x) => x.toFixed(3);
const gapCell = (g) => `${f3(g.diff)} · ${g.shift} · ${g.moved}`;

const reference = node.models.siglip.node.fp32.scores;
/** Node's scores for a model; the cut-out encoder shares TinyCLIP's. */
const nodeKey = (key) => MODELS.find((m) => m.key === key)?.sameAs ?? key;

console.log('### Node (CPU of this machine, all its threads)\n');
console.log(
  tableOf(
    ['model', 'precision', 'inference per image (ms)', ...axes.map((k) => `${k} vs SigLIP fp32`), ...axes.map((k) => `${k} vs own fp32`)],
    Object.entries(node.models).flatMap(([key, m]) =>
      Object.entries(m.node).map(([dtype, d]) => [
        key,
        dtype,
        d.msPerImage.toFixed(0),
        ...axes.map((k) => f2(rankAgreement(col(d.scores, k), col(reference, k)))),
        ...axes.map((k) => f2(rankAgreement(col(d.scores, k), col(m.node.fp32.scores, k)))),
      ]),
    ),
  ),
);

for (const file of process.argv.slice(2)) {
  const results = JSON.parse(await readFile(file, 'utf8'));
  const ok = results.runs.filter((r) => r.ok);
  const name = (r) => `${r.model} ${r.dtype} ${r.device}`;
  console.log(`\n## Runtime build: ${results.runtime}\n\n${results.userAgent}; adapter ${results.adapter}; cross-origin isolated: ${results.crossOriginIsolated}; ${results.date}.\n`);

  console.log('### Weight and time\n');
  console.log(
    tableOf(
      ['candidate', 'MB received', 'load (ms)', 'inference per image (ms)', 'decode + prepare + inference (ms)'],
      results.runs.map((r) => (r.ok ? [name(r), (r.bytes / 1e6).toFixed(1), r.loadMs.toFixed(0), r.inferenceMs.toFixed(0), r.fullMs.toFixed(0)] : [name(r), `failed: ${r.error.split('\n')[0]}`, '', '', ''])),
    ),
  );

  console.log('\n### Rank agreement with SigLIP fp32 in Node (images decoded by the browser)\n');
  console.log(tableOf(['candidate', ...axes], ok.map((r) => [name(r), ...axes.map((k) => f2(rankAgreement(col(r.fromImages, k), col(reference, k))))])));

  console.log('\n### Rank agreement with the same model at fp32 in Node (images decoded by the browser)\n');
  console.log(tableOf(['candidate', ...axes], ok.map((r) => [name(r), ...axes.map((k) => f2(rankAgreement(col(r.fromImages, k), col(node.models[nodeKey(r.model)].node.fp32.scores, k))))])));

  console.log('\n### Gap with Node, same model and precision. Each cell: largest score difference · largest rank shift · images moved, of 26\n');
  console.log(
    tableOf(
      ['candidate', 'path', ...axes],
      ok.flatMap((r) => [
        [name(r), 'pixels prepared by Node', ...axes.map((k) => gapCell(gap(col(r.fromNodePixels, k), col(node.models[nodeKey(r.model)].node[r.dtype].scores, k))))],
        [name(r), 'image decoded by the browser', ...axes.map((k) => gapCell(gap(col(r.fromImages, k), col(node.models[nodeKey(r.model)].node[r.dtype].scores, k))))],
      ]),
    ),
  );

  console.log('\n### WebGPU against WASM, same model and precision (images decoded by the browser)\n');
  const pairs = [...new Set(ok.map((r) => `${r.model} ${r.dtype}`))];
  console.log(
    tableOf(
      ['candidate', ...axes],
      pairs.map((p) => {
        const gpu = ok.find((r) => `${r.model} ${r.dtype}` === p && r.device === 'webgpu');
        const cpu = ok.find((r) => `${r.model} ${r.dtype}` === p && r.device === 'wasm');
        return [p, ...axes.map((k) => (gpu && cpu ? gapCell(gap(col(gpu.fromImages, k), col(cpu.fromImages, k))) : '—'))];
      }),
    ),
  );
}

// Spread of each axis's reference scores: how wide a gap must be to move an image.
console.log('\n### Spread of the reference scores (SigLIP fp32, Node)\n');
console.log(
  tableOf(
    ['axis', 'lowest', 'highest', 'smallest step between neighbours'],
    axes.map((k) => {
      const sorted = col(reference, k).sort((a, b) => a - b);
      const steps = sorted.slice(1).map((v, i) => v - sorted[i]);
      return [k, f3(sorted[0]), f3(sorted.at(-1)), f3(Math.min(...steps))];
    }),
  ),
);
