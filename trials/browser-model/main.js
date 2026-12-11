// Throwaway trial, ticket #27. Runs each candidate (model × precision × engine) in its
// own worker, compares its scores with Node's, saves the measurements in the trial's
// folder and shows them with the images ordered on each axis.

import { MODELS, REFERENCE_DTYPE } from './candidates.mjs';

const DEVICES = ['webgpu', 'wasm'];
const log = (line) => (document.querySelector('#log').textContent += `${line}\n`);
const report = document.querySelector('#report');

document.querySelector('#about').textContent =
  `Moteur d'exécution : variante ${__RUNTIME__}, servie depuis cette origine. ` +
  `Isolation cross-origin : ${self.crossOriginIsolated ? 'oui' : 'non'}. Cœurs annoncés : ${navigator.hardwareConcurrency}.`;

/** Node's scores and text vectors for a model; the cut-out encoder shares TinyCLIP's. */
const nodeKey = (key) => MODELS.find((m) => m.key === key)?.sameAs ?? key;

const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);

/** Each image's score on each axis, from its unit vector. */
function scoresOf(vectors, axes, textVectors) {
  return vectors.map((image) =>
    Object.fromEntries(
      axes.map(({ key, pairs }) => [
        key,
        pairs.reduce((sum, [from, to]) => sum + dot(image, textVectors[to]) - dot(image, textVectors[from]), 0) / pairs.length,
      ]),
    ),
  );
}

/** The rank of each value among the others, from 0. */
function ranks(values) {
  const order = values.map((value, i) => [value, i]).sort((a, b) => a[0] - b[0]);
  const result = new Array(values.length);
  order.forEach(([, i], rank) => (result[i] = rank));
  return result;
}

/** Spearman's rank correlation: 1 when two scorings order the images the same way. */
function rankAgreement(a, b) {
  const ra = ranks(a), rb = ranks(b), n = a.length;
  const d2 = ra.reduce((sum, r, i) => sum + (r - rb[i]) ** 2, 0);
  return 1 - (6 * d2) / (n * (n * n - 1));
}

/** How far two scorings of the same images are apart on one axis. */
function gap(a, b) {
  const ra = ranks(a), rb = ranks(b);
  const shifts = ra.map((r, i) => Math.abs(r - rb[i]));
  return {
    maxScoreDiff: Math.max(...a.map((value, i) => Math.abs(value - b[i]))),
    maxRankShift: Math.max(...shifts),
    imagesMoved: shifts.filter((s) => s > 0).length,
  };
}

const axisColumn = (scores, key) => scores.map((s) => s[key]);

async function adapterDescription() {
  if (!navigator.gpu) return 'pas de WebGPU';
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) return 'WebGPU sans adaptateur';
  const info = adapter.info ?? {};
  return [info.vendor, info.architecture, info.description].filter(Boolean).join(' ') || 'adaptateur sans description';
}

function runOne(model, dtype, device, node) {
  return new Promise((resolve) => {
    const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.stage) return log(`  ${data.stage}`);
      worker.terminate();
      resolve(data);
    };
    worker.onerror = (event) => {
      worker.terminate();
      resolve({ ok: false, error: event.message || 'worker error' });
    };
    worker.postMessage({
      // `?cache` turns the browser cache on, to see what a second visit fetches.
      useBrowserCache: new URLSearchParams(location.search).has('cache'),
      modelId: model.id,
      visionOnly: Boolean(model.visionOnly),
      combined: node.models[nodeKey(model.key)].combined,
      dummyText: node.models[nodeKey(model.key)].dummyText,
      dtype,
      device,
      files: node.files,
      pixelsAddress: `/data/pixels-${nodeKey(model.key)}.bin`,
      pixelShape: node.models[nodeKey(model.key)].pixelShape,
    });
  });
}

async function runAll() {
  const node = await (await fetch('/data/node-scores.json')).json();
  const results = {
    runtime: __RUNTIME__,
    date: new Date().toISOString(),
    userAgent: navigator.userAgent,
    adapter: await adapterDescription(),
    crossOriginIsolated: self.crossOriginIsolated,
    runs: [],
  };
  // ?only=siglip,q4f16,webgpu runs one candidate, and saves it with its files listed to
  // results-<runtime>-only-<candidate>-<time>.json, so that no figure goes unrecorded.
  const only = new URLSearchParams(location.search).get('only')?.split(',');
  // ?models=tinyclip runs only those models, and saves them to their own file.
  const chosen = new URLSearchParams(location.search).get('models')?.split(',');
  for (const model of MODELS.filter((m) => !chosen || chosen.includes(m.key)))
    for (const dtype of model.dtypes)
      for (const device of DEVICES) {
        if (only && (only[0] !== model.key || only[1] !== dtype || only[2] !== device)) continue;
        log(`${model.key} ${dtype} ${device}…`);
        const outcome = await runOne(model, dtype, device, node);
        const run = { model: model.key, dtype, device, ok: outcome.ok };
        if (outcome.ok) {
          const { textVectors } = node.models[nodeKey(model.key)];
          Object.assign(run, {
            resources: outcome.resources,
            threads: outcome.threads,
            loadMs: outcome.loadMs,
            bytes: outcome.bytes,
            inferenceMs: outcome.inferenceMs,
            fullMs: outcome.fullMs,
            fromNodePixels: scoresOf(outcome.fromNodePixels, node.axes, textVectors),
            fromImages: scoresOf(outcome.fromImages, node.axes, textVectors),
          });
          log(`  ${(outcome.bytes / 1e6).toFixed(1)} MB, ${outcome.inferenceMs.toFixed(0)} ms (inférence), ${outcome.fullMs.toFixed(0)} ms (décodage compris)`);
        } else {
          run.error = outcome.error;
          log(`  échec : ${outcome.error.split('\n')[0]}`);
        }
        results.runs.push(run);
      }
  window.results = results;
  if (only) {
    log(JSON.stringify(results.runs.map(({ resources, threads }) => ({ resources, threads }))));
    await fetch(`/save?models=only-${only.join('-')}-${Date.now()}`, { method: 'POST', body: JSON.stringify(results) });
    return log('Mesure enregistrée.');
  }
  await fetch(`/save${chosen ? `?models=${chosen.join(',')}` : ''}`, { method: 'POST', body: JSON.stringify(results) });
  log('Mesures enregistrées.');
  render(node, results);
}

function table(headers, rows) {
  const head = `<tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr>`;
  return `<table>${head}${rows.map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
}

const f2 = (x) => x.toFixed(2);
const f3 = (x) => x.toFixed(3);

/** The two candidates left for the author to compare; SigLIP 2 is out (see REPORT.md). */
const COMPARED = [
  { model: 'siglip', dtype: 'q4f16', name: 'SigLIP base, q4f16 (54,6 Mo)' },
  { model: 'tinyclip', dtype: 'q8', name: 'TinyCLIP 8M, q8 (24,3 Mo)' },
  { model: 'tinyclipVision', dtype: 'q8', name: 'TinyCLIP 8M, encodeur d’image seul, q8 (9,0 Mo)' },
];
const isCompared = (r) => COMPARED.some((c) => c.model === r.model && c.dtype === r.dtype);

function render(node, givenResults) {
  const results = { ...givenResults, runs: givenResults.runs.filter(isCompared) };
  const axes = node.axes.map((a) => a.key);
  const reference = node.models.siglip.node[REFERENCE_DTYPE].scores;
  const ok = results.runs.filter((r) => r.ok);
  let html = `<p>${results.userAgent}<br>Adaptateur : ${results.adapter}. Mesuré le ${results.date}, variante ${results.runtime}.</p>`;

  html += '<h2>Poids et temps</h2>';
  html += table(
    ['candidat', 'Mo reçus', 'chargement (ms)', 'inférence par image (ms)', 'décodage + préparation + inférence (ms)', 'Node, inférence (ms)'],
    results.runs.map((r) =>
      r.ok
        ? [`${r.model} ${r.dtype} ${r.device}`, (r.bytes / 1e6).toFixed(1), r.loadMs.toFixed(0), r.inferenceMs.toFixed(0), r.fullMs.toFixed(0), node.models[nodeKey(r.model)].node[r.dtype].msPerImage.toFixed(0)]
        : [`${r.model} ${r.dtype} ${r.device}`, `échec : ${r.error.split('\n')[0]}`, '', '', '', ''],
    ),
  );

  html += '<h2>Accord de rang avec SigLIP fp32 dans Node (chemin de l’outil : le navigateur décode l’image)</h2>';
  html += table(
    ['candidat', ...axes],
    [
      ...MODELS.filter((m) => COMPARED.some((c) => c.model === m.key)).flatMap((m) => [REFERENCE_DTYPE, COMPARED.find((c) => c.model === m.key).dtype].map((d) => [`${m.key} ${d} Node`, ...axes.map((k) => f2(rankAgreement(axisColumn(node.models[nodeKey(m.key)].node[d].scores, k), axisColumn(reference, k))))])),
      ...ok.map((r) => [`${r.model} ${r.dtype} ${r.device}`, ...axes.map((k) => f2(rankAgreement(axisColumn(r.fromImages, k), axisColumn(reference, k))))]),
    ],
  );

  html += '<h2>Accord de rang avec le même modèle en fp32 dans Node</h2>';
  html += table(
    ['candidat', ...axes],
    ok.map((r) => [`${r.model} ${r.dtype} ${r.device}`, ...axes.map((k) => f2(rankAgreement(axisColumn(r.fromImages, k), axisColumn(node.models[nodeKey(r.model)].node[REFERENCE_DTYPE].scores, k))))]),
  );

  const gapTable = (title, pick) => {
    html += `<h2>${title}</h2><p>Par axe : plus grand écart de score · plus grand déplacement de rang · images déplacées sur 26.</p>`;
    html += table(
      ['candidat', ...axes],
      ok.map((r) => [
        `${r.model} ${r.dtype} ${r.device}`,
        ...axes.map((k) => {
          const g = gap(axisColumn(pick(r), k), axisColumn(node.models[nodeKey(r.model)].node[r.dtype].scores, k));
          return `${f3(g.maxScoreDiff)} · ${g.maxRankShift} · ${g.imagesMoved}`;
        }),
      ]),
    );
  };
  gapTable('Écart avec Node, mêmes pixels (seul le moteur diffère)', (r) => r.fromNodePixels);
  gapTable('Écart avec Node, image décodée par le navigateur (chemin de l’outil)', (r) => r.fromImages);

  html += '<h2>WebGPU contre WASM, même modèle et même précision (image décodée par le navigateur)</h2>';
  html += table(
    ['candidat', ...axes],
    COMPARED.map(({ model, dtype }) => [{ key: model }, dtype]).map(([m, d]) => (() => {
        const gpu = ok.find((r) => r.model === m.key && r.dtype === d && r.device === 'webgpu');
        const cpu = ok.find((r) => r.model === m.key && r.dtype === d && r.device === 'wasm');
        if (!gpu || !cpu) return [`${m.key} ${d}`, ...axes.map(() => '—')];
        return [`${m.key} ${d}`, ...axes.map((k) => { const g = gap(axisColumn(gpu.fromImages, k), axisColumn(cpu.fromImages, k)); return `${f3(g.maxScoreDiff)} · ${g.maxRankShift} · ${g.imagesMoved}`; })];
      })(),
    ),
  );

  html += '<h2>Les 26 images ordonnées sur chaque axe</h2><p>Du premier pôle (à gauche) au second. Les deux candidats, l’un sous l’autre : lecture WASM, image décodée par le navigateur, comme dans l’outil.</p>';
  const orderings = COMPARED.map(({ model, dtype, name }) => {
    const run = ok.find((r) => r.model === model && r.dtype === dtype && r.device === 'wasm');
    return run && { name, scores: run.fromImages };
  }).filter(Boolean);
  for (const axis of node.axes) {
    const [from, to] = axis.pairs[0];
    html += `<h3>${axis.key}</h3><div class="poles"><span>${from}</span><span>${to}</span></div>`;
    for (const { name, scores } of orderings) {
      const order = node.files.map((file, i) => [scores[i][axis.key], file]).sort((a, b) => a[0] - b[0]);
      html += `<div>${name}</div><div class="order">${order.map(([, file]) => `<img src="/reference-set/${file}" alt="${file}" title="${file}">`).join('')}</div>`;
    }
  }
  report.innerHTML = html;
}

document.querySelector('#run').addEventListener('click', (event) => {
  event.preventDefault();
  void runAll();
});

if (new URLSearchParams(location.search).has('view')) {
  const node = await (await fetch('/data/node-scores.json')).json();
  const saved = await fetch(`/results-${__RUNTIME__}.json`);
  if (saved.ok) {
    const results = await saved.json();
    for (const name of ['tinyclip', 'tinyclipVision']) {
      const extra = await fetch(`/results-${__RUNTIME__}-${name}.json`);
      if (extra.ok) results.runs.push(...(await extra.json()).runs);
    }
    render(node, results);
  } else log('Aucune mesure enregistrée pour cette variante.');
}
