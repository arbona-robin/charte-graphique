# Families of marks: prototype

Ticket #34. Run on 2026-12-11. Throwaway code, kept on the branch `prototype/mark-families` and never merged. Nothing here is to be reused as it is: the derivation rules follow in a spec of their own.

## Question

Which richer families of marks should the tool draw, and how should each axis choose among them, rather than only tune one drawing?

## Method

`index.html` and `main.ts` form one page, served by the dev server (`npm run dev`, then `/trials/mark-families/`). `?family=<id>` shows one family large; ← → step through the views. `screenshots.mjs` saves one PNG per view into `screenshots/`. The PNG of each family alone shows its first version, as judged first; `reworked.png` shows the second versions, `shrinking-variants.png` the four variants, `compare.png` the comparison.

Each family is drawn by code, as SVG, with no model, on three reference images (`medici-ewer.jpg` as "Atelier Brume", `dove-sun.jpg` as "Maison Ocre", `kathmandu-street.jpg` as "Kiosque Sud") at four contrasting intents (both opposite corners, and two mixed ones), in the first palette proposed for each case, beside today's four treatments.

Eighteen families, in five groups:

- **Monogram**: initials interlaced, joined, one in the hollow of the other.
- **The whole name**: stacked and justified, in a band across a container, cut by the frame.
- **Shapes from the image**: its colour masses on a grid; its two or three largest masses simplified to ellipses or rectangles.
- **Primitives**: blocks of quarter discs, half discs, squares, triangles and bands chosen by the name; concentric arcs or squares.
- **Gestures on the letter**: mirror, tiling, rotation with n arms, shrinking scales, counter-form, cropping, containers (shield, arch, circle), hatching.

A draft rule is shown last: each family has a working position on the four axes, and the four families nearest to the intent are kept, one per group.

**Judgement**: by eye only. Nothing was measured.

## Outcome

The author ticked a verdict for each family on the page on 2026-12-11. Judged by eye, on the screenshots in `screenshots/`.

**Kept (11)**: initials interlaced, name stacked, name in a band, concentric arcs, mirror, tiling, rotation with n arms, counter-form, cropping, containers, hatching.

**Dropped (1)**: name cut by the frame. The text no longer reads as anything, yet it is not abstract either.

**To rework (6)**, in the author's words:

- **Initials joined**: works less well with heavy strokes; the bars of the A and the B could be shared.
- **Initial in the hollow**: the idea is not bad, but it does not work; the two colours do not help.
- **Image masses on a grid**: the first column (calm, classic, structured, organic) works, the others do not.
- **Image masses simplified**: no example is interesting. It counts as "to rework", but the comment says it is close to dropped.
- **Blocks of primitives**: too jumpy when energetic; too many shapes.
- **Shrinking scales**: the energetic, modern, loose, geometric column is weak; the others work.

**Second versions of the six to rework**, judged on 2026-12-11 (view `?family=reworked`):

- **Kept (3)**: initials joined (one shared bar, stroke capped), initial in the hollow (one colour, the second initial larger and cut out), blocks of primitives (always 2 × 2 large shapes, one block left empty when calm).
- **Dropped (2)**: image masses on a grid ("too many shapes, it represents nothing"); image masses simplified, as a silhouette ("nothing can be recognised"). No family drawn from the image's shapes is left: the image reaches the mark through its palette only.
- **To rework again (1)**: shrinking scales. The K at calm, modern, structured, geometric is weak; "the rest is great".

**Shrinking scales, structured arrangement**, four variants judged on 2026-12-11 (view `?family=shrinking-variants`): kept A (nested in the bottom-left corner), B (each copy where it touches the previous one least: the gap between the branches of a K) and D (nested in the centre, on the foot line); dropped C (one colour, no cut-out: heavy strokes merge into a blob). Which of A, B and D a mark takes is not decided. The loose arrangement, a decreasing row on one foot line, was liked as it is.

**How the family is chosen**: compared on 2026-12-11 (view `?family=compare`), following the author's remark that in the tool TinyCLIP reads one intent per image, not four set by hand.

- **Set-up.** Eight reference images, each given a brand name. For each, the intent TinyCLIP reads in it, converted as the tool does (ADR 0005: on each axis the rank of its q8 score among the 26 reference images). The 15 kept families were drawn with that intent in its palette, then three methods each proposed four:
  - **rule by axes**: classic–modern chooses what is drawn (a legible letter or name, or a form where the letter is no longer read), structured–loose the composition; working positions, set by hand;
  - **TinyCLIP, image**: the four marks whose vector is closest (cosine) to the source image's;
  - **TinyCLIP, intent**: each mark read on the four axes with the tool's phrasings, its scores turned into ranks among all the marks drawn, and the four nearest to the image's intent kept.
- **Script.** `trials/browser-model/rank-marks.mjs` (it lives there for Transformers.js and sharp) writes `tinyclip-ranking.json`. `onnx-community/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX` at `9463a9c`, q8, in Node; marks rendered to PNG by sharp. About 20 ms a mark, rendering included, on the author's Mac, one run.
- **Verdict.** For each image the author ticked the method whose four proposals seemed most right: **TinyCLIP, image** for 6 images (Kiosque Sud, Disque Vif, Victoire, Grand Pavois, Tour Nord, Lande Douce), **TinyCLIP, intent** for 2 (Atelier Brume, Maison Ocre), **the rule by axes for none**.
- **Limits.** Eight images, one judge, by eye, one run. The cosines between a mark and its image are close together (for example 0.302 to 0.418 over the fifteen marks of Kiosque Sud), so neighbours in the ranking are often a few thousandths apart: how stable that order is under the browser's own decoding (finding §2 of #27) was not measured. Rendering went through sharp, not the browser.

## Decision for the spec

- **The families**: the fifteen kept above, with the comments recorded for each.
- **The family is chosen by the model, not by a written rule**: the code draws every kept family for the brand name, the intent and the palette; TinyCLIP's image encoder, already loaded to read the intent, ranks them by closeness to the source image, and the nearest are the proposals. Ranking by the marks' own reading of the intent is the fallback to compare in the spec, not the default.
- **The axes tune each family**, as they do today: weight and number of elements (calm–energetic), rounding and circle against square (organic–geometric), drift and the loose arrangement (structured–loose).
- **Open for the spec**: which of the variants A, B and D the structured shrinking scales take; how many proposals are kept and whether two from one family are allowed; the order's stability in the browser; the ranking runs in the worker, and the core stays free of chance.
