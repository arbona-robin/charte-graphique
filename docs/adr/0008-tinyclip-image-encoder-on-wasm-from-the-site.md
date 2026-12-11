# The model is TinyCLIP's image encoder, run on WASM only and served from the site's origin

The axes were confirmed and their phrasings chosen with SigLIP base. The project's shared instructions set the stack as "WebGPU if available, otherwise WASM with a warning", and the roadmap put the model's weights on a separate R2 host. This decision departs from both for this tool. The browser trial (#27, `trials/browser-model/REPORT.md`) measured the candidates in the author's browser: one Mac, Chrome only, mostly one run each, so its times are orders of magnitude.

**What we chose.**
- **The model is TinyCLIP ViT-8M/16 (MIT).** Its image encoder was cut out of the published q8 file, with no weight changed: 9.0 MB, where SigLIP's image encoder in q4f16 is 54.6 MB.
- **It runs on WASM only.** The runtime is the plain build of 14.3 MB.
- **Everything comes from the site's origin**: the tool, the model and the runtime.

**Why.**
- **TinyCLIP reads better where it counts.** The two models order the reference images very differently on structured–loose and organic–geometric. On those two axes, the author judged TinyCLIP's orderings better. On the fifteen images labelled structured or loose, both models read the axis: 54 of 56 pairs in order for TinyCLIP, 53 for SigLIP.
- **WebGPU brings nothing on this model, in the browser measured.** On WASM TinyCLIP's cut image encoder takes about 30 ms of inference per image (50 ms with decoding). On WebGPU the combined file took 84 ms and the cut file 520 ms. Dropping WebGPU removes a second engine, the detection between the two and the slowness warning, and leaves one path to test.
- **No second host is needed.** The model and the plain runtime each fit under the 25 MiB per-file limit of Cloudflare Pages. The page so contacts only its own origin, the simplest proof that nothing leaves the browser.

## Consequences

- **The phrasings must be reviewed with TinyCLIP** before the calibration is computed. Some of the phrasings chosen with SigLIP order the labelled images poorly with it, for example "evenly spaced repeated elements": 29 of 56.
- **Cutting the encoder is a build step of our own.** A script makes it from the pinned published file, and the cut file has to be made again whenever that file's revision changes. TinyCLIP's licence and attribution ship beside it.
- **A later model larger than 25 MiB would need another host.** R2 is the planned one, to be decided then.
- **The other browsers are unmeasured.** The plain runtime build was tried in Chrome only; the lot acceptance (#33) runs the tool in Chrome, Edge, Firefox and Safari. A browser where WASM proves too slow would reopen this decision.

## Considered Options

- **SigLIP base, image encoder in q4f16, on WebGPU with WASM as fallback, hosted on R2.** Rejected: six times the weight, a second host, and orderings the author found worse on the two disputed axes.
- **SigLIP 2 base.** Rejected: no gain in size or speed, and its q4f16 file reads wrongly on WebGPU.
- **TinyCLIP's published combined file (24.3 MB).** Rejected: it carries the text encoder, which the visitor never needs. The cut gives the same readings, to the bit.
- **A new export of TinyCLIP's image encoder from its PyTorch weights.** Not needed: the cut gives a file of the expected size, and a re-quantisation would round the weights differently and call for new checks.
