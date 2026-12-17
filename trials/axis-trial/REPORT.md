# Axis trial

Ticket #5. Run on 2026-12-09. Throwaway code, kept as the record of what it measured (`trials/README.md`): it is not maintained and may no longer run.

## Question

Can a model read each of the four axes from an image? ADR 0002 makes this a condition for writing derivation rules on an axis.

## Method

- **Model**: `Xenova/siglip-base-patch16-224` at revision `4649052`, the ONNX export of `google/siglip-base-patch16-224` (Apache-2.0). Approved by the author before download. Run in Node with `@huggingface/transformers` 4.3.2. No paid service.
- **Images**: the 26 images of the reference set.
- **Score**: each axis has three phrasings per pole. An image's score on a phrasing is its cosine similarity to the second pole's text minus its similarity to the first pole's. Its score on the axis is the mean over the three phrasings.
- **Two passes**: full precision (fp32, 813 MB) and 8-bit quantised (q8, 211 MB).
- **Judgement**: the author looked at the images ordered along each axis. No accuracy was measured: there are no labels to measure it against.

`report.html` shows the images ordered along each axis and a four-spoke diagram of each image's position on the four axes. `scores.json` holds every score.

## Outcome

| Axis | Outcome | Decision |
|---|---|---|
| Calm–energetic | Readable | Kept |
| Classic–modern | Doubtful | Kept, read as the era of the source image |
| Structured–loose | Not readable in the first trial; readable in the second, with concrete phrasings | Kept |
| Organic–geometric | Readable | Kept |

The four axes are confirmed by the author.

### Calm–energetic: readable

Landscapes and the pale pencil sketch sit at the calm end; the vivid bands, the flat mark and the busy street at the energetic end. The two phrasings that describe what is seen agree with each other (rank agreement 0.67); the abstract one ("a calm, quiet image" against "an energetic, intense image") agrees with neither (0.21 and 0.23). That gap is specific to the fp32 pass: in q8 the three phrasings agree about equally (0.31 to 0.52).

### Classic–modern: doubtful, kept

The ordering is clear, but what it separates is old paintings from recent photographs: the model reads the era of the source image's subject and medium. The author accepts this reading as what sets the typographic tradition; the visitor can still keep another typography proposal. In fp32 the abstract phrasing again disagrees with the other two (0.14 and 0.15, against 0.78 between them); in q8 the gap is smaller (0.42 and 0.63, against 0.71).

### Structured–loose: readable with concrete phrasings

In the first trial the three phrasings contradicted each other (rank agreements −0.39, 0.27, −0.06) and the ordering meant nothing.

The author asked for a second trial (`structured-loose-retrial.mjs`, `retrial-report.html`). It differs in two ways:

- **Images of known arrangement.** The reference set was chosen for colour difficulties, not composition. Fifteen images were added to the trial only, each marked structured or loose before any score was looked at: nine CC0 works from the Cleveland Museum of Art and six synthetic drawings (`extra-images/manifest.json`).
- **Six phrasings fixed in advance**, more concrete than the first three.

Among the 56 pairings of one structured image with one loose image, the count the model puts in the expected order (28 would be chance):

| Phrasing | In the expected order |
|---|---|
| "evenly spaced repeated elements" against "unevenly spaced elements of different sizes" | 54 of 56 |
| "a neat grid of rows and columns" against "things scattered at random" | 53 of 56 |
| "straight rows in perfect order" against "a jumble in disorder" | 47 of 56 |
| "a tidy, aligned layout" against "a messy, scattered layout" | 46 of 56 |
| "a symmetrical, centred composition" against "an off-centre, asymmetrical composition" | 40 of 56 |
| "a rigid, orderly design" against "a spontaneous, free-flowing design" | 40 of 56 |
| Mean of the six | 53 of 56 |

This is a count on fifteen images picked to be unambiguous, six of them synthetic. It is not an accuracy.

Limits:

- On ordinary photographs and paintings the arrangement is less clear-cut, and the six phrasings still agree poorly with each other over the 41 images (rank agreements from 0.02 to 0.70).
- One known image is misplaced: Sesshū's splashed-ink landscape, expected loose, reads as structured. It is nearly empty and centred.
- What is read is the arrangement of the source image. That it should set the arrangement of the brand guide is the author's choice.

### Organic–geometric: readable

The gradient, Dove's sun and the pencil sketch sit at the organic end; the patterned disc, the flag, the spacecraft and the tower at the geometric end. The three phrasings agree (0.59 to 0.78).

### Do two axes carry the same information?

No pair of axes orders the reference set the same way: the strongest rank correlation between two axes in the first trial is −0.48 (structured–loose with organic–geometric), and with the second trial's phrasings that pair falls to −0.19.

## For the choice of the in-browser model

- **Only the image encoder needs to reach the visitor.** The pole phrasings are fixed, so their text vectors can be computed at build time and shipped as a few kilobytes. For this model the image encoder is 372 MB in fp32, 99.5 MB in q8 and about 55 MB in the 4-bit variants (sizes read on Hugging Face; the 4-bit variants were not tried).
- **8-bit quantisation keeps the orderings of the axis scores.** Rank agreement between fp32 and q8 scores is 0.92 to 0.96 depending on the axis, on 26 images, with the first trial's phrasings. Single phrasings move more than their mean. The second trial ran in fp32 only, so its phrasings are untested in q8.
- **Phrasing matters, and one phrasing is not enough.** On structured–loose, phrasings that describe what is visible (rows, grids, spacing) put 53 or 54 of 56 pairs in order where abstract ones put 40. On calm–energetic and classic–modern the abstract phrasing disagreed with the others in fp32 but much less in q8, so that evidence is weak. Two phrasings of the same pole can order the images quite differently: the final phrasings need the same care as a derivation rule, with several per pole.
- **Scores are narrow.** Similarity differences span roughly ±0.05. Turning them into a position between 0 and 1 needs a calibration against a set of images; the radar in `report.html` stretches each axis to the reference set's own range, which is not such a calibration.
- **Time per image**, decoding and preprocessing included, text encoder excluded, in Node on this machine's CPU: about 110 ms in fp32 and 55 ms in q8 in the run recorded in `scores.json`; it moves by a few milliseconds from run to run. This says nothing yet about a browser, WebGPU or WASM.
- **Not tried**: any smaller model (MobileCLIP S0's image encoder is 11.8 MB in 8-bit, under an Apple licence still to be read), SigLIP 2, CLIP, and any measurement in a browser.

## Reproduce

```
cd trials/axis-trial
npm install
npm run trial          # scores.json, report.html
npm run extra-images   # redraws the six synthetic images
npm run retrial        # retrial-scores.json, retrial-report.html; reads scores.json
```

The first run downloads about 1 GB of model files into `.cache/`, which is ignored by git.
