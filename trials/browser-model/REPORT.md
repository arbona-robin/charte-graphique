# Browser trial of the model

Ticket #27. Run on 2026-12-11. Throwaway code, kept as the record of what it measured (`trials/README.md`): it is not maintained and may no longer run.

## Question

Which image encoder, at which precision, should the tool ship? Can its runtime be served from our own hosts? Can the reference scores be computed in Node, or must they come from the browser?

## The two candidates left

| | SigLIP base, q4f16 | TinyCLIP 8M, q8, combined file | TinyCLIP 8M, q8, image encoder cut out (§5) |
|---|---|---|---|
| Repository and revision | `Xenova/siglip-base-patch16-224` at `4649052` | `onnx-community/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX` at `9463a9c` | made from the combined file |
| Licence | Apache-2.0 | MIT | MIT |
| Model file | 54.6 MB | 24.3 MB | 9.0 MB |
| Inference per image, WebGPU | 43 ms | 84 ms | 520 ms |
| Inference per image, WASM | 291 ms | 32 ms | 30 ms |
| Decode, prepare and infer, WASM | 314 ms | 53 ms | 50 ms |
| Ordering kept from its own fp32, browser | 0.90 to 0.97 by axis | 0.91 to 0.99 by axis | as the combined file |
| WebGPU against WASM | at most 0.001 apart, at most 3 images moved | at most 0.005 apart, at most 13 images moved by one to four ranks | not compared |
| Labelled structured–loose pairs in order (fp32, Node) | 53 of 56 | 54 of 56 | as the combined file |

The orderings of the 26 reference images by the three, one under the other on each axis, are on the trial page (`npm run dev`, then `http://localhost:5180/?view`). The page shows only these; every other candidate, precision and engine is in `tables.md`.

## Method

- **Library.** `@huggingface/transformers` 4.3.2, with the `onnxruntime-web` build it pins, a development build: `1.31.0-dev.20260914-8d85527a0`.
- **TinyCLIP's file.** Its only published export holds both encoders in one file. The image is read through the whole model, which is fed a fixed one-word text. §5 cuts the image encoder out of it.
- **Phrasings.** Those of the end-to-end trial, chosen with SigLIP. Their vectors come from each model's text encoder at fp32, computed in Node, as the tool will compute them offline.
- **Two paths in the browser.** In the first, the browser is fed the pixels Node prepared, so that only the engine differs from Node. In the second, the browser decodes and prepares each image itself, as the tool will.
- **Serving.** Everything came from the page's own origin by Vite: model files, the runtime's WASM files and images. The page was cross-origin isolated (COOP and COEP), and the browser cache was off, so that each run downloaded its file. "MB received" counts the model's files only, not the runtime's, and see §3 on the second fetch.
- **Machine.** The author's Mac, Chrome 158, WebGPU adapter "apple metal-3". The runtime used 4 threads. **Every time here was measured on this machine and this browser only**, mostly in a single run over the 26 images. A repeat run of SigLIP q4f16 on WebGPU once gave 72 ms instead of 43 ms, so read the times as orders of magnitude. Every run quoted here is saved in a `results-*.json` file.

The scripts are:
- `node-scores.mjs`, the Node side;
- the page, `index.html` with `main.js` and `worker.js`;
- `analyze.mjs`, which writes `tables.md` with every candidate and precision;
- `labelled-structured-loose.mjs`, whose output is `labelled-structured-loose.txt`;
- `extract-vision.py` and `verify-vision.mjs`, whose output is `verify-vision.txt` (§5).

The raw measurements are in the `results-*.json` files.

## Findings

### 1. The two models read the reference images differently

- **Agreement between the two models**, rank by rank, at fp32 in Node:

  | Axis | Agreement |
  |---|---|
  | Calm–energetic | 0.80 |
  | Classic–modern | 0.65 |
  | Structured–loose | 0.18 |
  | Organic–geometric | 0.49 |

- **This agreement does not say which model is right.** On the fifteen images whose arrangement was marked in advance in the structured–loose retrial, both read the axis: TinyCLIP puts 54 of 56 pairs in the expected order, SigLIP 53, where chance would give 28. Their disagreement lies in the ordinary photographs and paintings of the reference set, where only the author's eye can judge.
- **The phrasings that work differ between the models.** "Evenly spaced repeated elements" gives 29 of 56 with TinyCLIP against 54 with SigLIP. "A rigid, orderly design" gives 55 against 40. Choosing TinyCLIP would mean choosing phrasings with it.

### 2. The gap between Node and the browser comes mostly from decoding the image

| Candidate on WASM | Fed the pixels Node prepared: only the engine differs | Image decoded and resized by the browser, as the tool will |
|---|---|---|
| SigLIP q4f16 | 0.000, no image moved | up to 0.012, an image moved by up to 6 of 26 ranks |
| TinyCLIP q8 | up to 0.004, an image moved by up to 3 ranks | up to 0.014, an image moved by up to 6 ranks |

The engine alone moves TinyCLIP's q8 readings a little, since its 8-bit operations are computed differently in Node and in the browser. Decoding moves them twice as much.

Six ranks move an image by about 0.24 on that axis. **The reference scores must therefore be computed by the path the visitor's image takes**, decoding and engine alike, not by Node with sharp. Two ways to get there:
- compute them in the browser;
- make the tool's preparation of the image deterministic, so that Node and every browser compute the same pixels.

Not measured: how much decoding and resizing differ between Chrome, Firefox and Safari.

### 3. Downloads and the cache

- **At a first visit the model file is fetched twice, on either engine.** The full list of files a run fetched was printed twice: for SigLIP q4f16 on WebGPU and for TinyCLIP q8 on WASM, plain build. Both times the model file appears twice, and so does `config.json`. The "MB received" in the tables were read just after loading, so they include the second fetch only when it had already happened. That is why WebGPU shows twice the file and WASM once. The cause was not looked into; #30 or #31 should.
- **At a second visit with the cache on, nothing goes over the network**, model and runtime included. The library keeps both in the Cache API.

### 4. The runtime can be served from our own hosts

Both runtime builds work in Chrome, on WebGPU and on WASM, when served from the page's origin, and give identical scores:
- asyncify, Transformers.js's default: 26,861,777 bytes, over the 25 MiB per-file limit of Cloudflare Pages;
- jspi, swapped in by an import alias: 16,811,691 bytes, under the limit, tried in Chrome only.

A third build, the plain one, has no WebGPU at all: 14,264,838 bytes. It works in Chrome; other browsers were not tried. Its saved runs of TinyCLIP q8:

| Run | Inference per image | With decoding |
|---|---|---|
| Combined file, all precisions in one page, after a failed WebGPU attempt | 797 ms | 293 ms |
| Cut file, after a failed WebGPU attempt in the same page | 611 ms | 486 ms |
| Combined file, alone in a freshly opened page | 30 ms | 50 ms |
| Cut file, alone in a freshly opened page, twice | 30 ms and 29 ms | 50 ms and 49 ms |

The slow runs both came right after the plain build had failed to start WebGPU in the same page, and were slow across the whole run, not on the first image only. The three runs in a fresh page with no WebGPU attempt were fast. The tool will never try WebGPU, but this was not proved to be the cause: #30 times a visitor's first reading in a freshly opened page.

On TinyCLIP q8, WASM is faster than WebGPU in this browser anyway: 32 ms of inference against 84 ms for the combined file, and 30 ms against 520 ms for the cut file.

SigLIP's file (54.6 MB) is over the 25 MiB limit of Pages. TinyCLIP's q8 file, at 24,281,512 bytes (23.2 MiB), fits, with 1.8 MiB to spare. So does the plain runtime.

### 5. TinyCLIP's image encoder alone: 9.0 MB, the same readings

The author chose TinyCLIP, then asked to try the cut before deciding. `extract-vision.py` cuts the path from the pixels to the image vector out of the combined ONNX graph, with the Python `onnx` package (1.19.1, pinned in `requirements.txt`, in a `uv` environment in this folder that git ignores). It keeps the nodes and weights that path crosses and drops the text encoder and its word table. No weight is changed, re-exported or re-quantised.

| | Combined file | Image encoder alone |
|---|---|---|
| q8 | 24.3 MB | **9.0 MB** |
| fp32 | 94.1 MB | 33.3 MB |

- **Same readings.** In Node (`verify-vision.mjs`), the image vectors of the 26 images from both files are identical, in q8 and in fp32: the largest difference over 26 × 512 numbers is 0. In the browser, the cut file gives the same ranks and the same gaps with Node as the combined file, on every axis.
- **Same speed on WASM.** 29 to 30 ms of inference and 49 to 50 ms with decoding per image, on the default build and, in a fresh page, on the plain build (§4).
- **Slow on WebGPU.** 520 ms of inference per image and 6.3 s to load. WebGPU is not used.
- **Licence.** TinyCLIP is MIT: the cut file can be served by the site, with the licence and the attribution kept beside it.

## Set aside

- **SigLIP 2 base** (`onnx-community/siglip2-base-patch16-224-ONNX` at `dedd1e3`). It brings no gain in size or speed over SigLIP. Its q4f16 file reads wrongly on WebGPU: up to 25 of 26 images change rank against its own WASM run. Its orderings also agree with SigLIP's at only 0.65 on structured–loose.
- **q8 for SigLIP.** It is slower on WebGPU than on WASM (343 ms against 244 ms) and twice the weight of q4f16.
- **TinyCLIP in fp16 and q4f16.** They are faster on WebGPU but larger than its q8 (47.2 MB and 32.1 MB), and its q8 is already fast on WASM.

Every figure is in `tables.md`.

## Choices of the author

Decided on 2026-12-11, after looking at the orderings: TinyCLIP orders the reference images better than SigLIP on structured–loose and organic–geometric, the two axes where they disagree most.

- **Model and precision:** TinyCLIP ViT-8M/16, its image encoder cut out of the combined q8 file, 9.0 MB.
- **Engine:** WASM only, with the plain runtime build (14.3 MB). There is no WebGPU: on this model, in this browser, it is slower than WASM. The plain build was tried in Chrome only; the lot acceptance (#33) checks the other browsers.
- **Hosting:** everything from the site's origin, on Cloudflare Pages: the tool, the model and the runtime. There is no R2 and no other host in `connect-src`. If a later model outgrows the 25 MiB per-file limit of Pages, R2 becomes the way, decided then.
- **Reference scores:** computed by the path the visitor's image takes, never by Node with sharp. Ticket #28 chooses between computing them in the browser and a deterministic preparation of the image.
- **Phrasings:** reviewed with TinyCLIP in #28, before the calibration is computed. On structured–loose, the phrasings that order the fifteen labelled images poorly are dropped. On the other axes, the current phrasings are kept unless the author's eye contradicts one. As in the axis trial, several phrasings are kept per pole, fixed before the scores are looked at.

## Reproduce

`public/data/node-scores.json`, the Node scores of every candidate that the trial page, `analyze.mjs` and `verify-vision.mjs` read, was taken out of the repository on 2026-12-17 (#65): 1.3 MB of figures already summed up in `tables.md`. `npm run node-scores` writes it again, downloading the candidate models; the scores it gives may differ from the removed ones if a dependency has changed since.

```
cd trials/browser-model
npm install
npm run node-scores     # downloads into ../axis-trial/.cache if needed; writes public/data/
npm run prepare-public  # links the models and the reference set, copies the runtime into public/
npm run dev             # http://localhost:5180/ (asyncify build); ?models=tinyclip runs TinyCLIP alone
RUNTIME=jspi npx vite --bypass-lock   # http://localhost:5181/, jspi build
RUNTIME=wasm npx vite --bypass-lock   # http://localhost:5182/, plain build, WASM only
# ?models=tinyclipVision runs the cut file; ?only=<model>,<precision>,<engine> runs one candidate
uv venv --python 3.12 .venv && uv pip install --python .venv/bin/python -r requirements.txt
.venv/bin/python extract-vision.py   # derived/tinyclip-vision/, then npm run prepare-public again
node verify-vision.mjs > verify-vision.txt
node labelled-structured-loose.mjs > labelled-structured-loose.txt
node analyze.mjs results-*.json > tables.md
```
