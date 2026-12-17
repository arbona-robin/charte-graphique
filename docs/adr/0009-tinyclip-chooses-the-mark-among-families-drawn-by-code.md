# TinyCLIP chooses the mark among families drawn by code; the axes only tune each family

Today every mark draws the same thing: the first character of the brand name, repeated once, three or four times, in four treatments. The intent only tunes that drawing, so the author found the marks too simple and too alike. The prototype of #34 tried eighteen families of marks drawn by code, as SVG, and compared three ways of choosing among them. It lives on the branch `prototype/mark-families`, never merged, with its report in `trials/mark-families/REPORT.md` and the verdict in a comment on #34. The author judged every family and every comparison by eye. Nothing there was measured against a truth.

**What we chose.**
- **The code draws every kept family** for the brand name, the intent and the palette. Fifteen families are kept:
  - initials interlaced, initials joined (one shared bar), initial in the hollow;
  - name stacked, name in a band;
  - concentric arcs, blocks of primitives (always 2 × 2);
  - mirror, tiling, rotation with n arms, shrinking scales, counter-form, cropping (out of frame since #68), containers (shield, arch, circle), hatching.

  The report records the author's comment on each, and the drawing that was judged.
- **Amended during the spec: a sixteenth family, the initial in pixels.** Today's pixel treatment was the one the author found worked best, and the fifteen families left it out.
- **Amended (#68): the cropping becomes the initial out of its frame.** The cropping drew the initial much enlarged and cut by a circle or a square. The author had it drawn whole instead, standing out of a smaller frame drawn in a line, a square or below the middle of organic–geometric a circle, and the family took a name that says so, `out-of-frame` ("hors du cadre" in French). It is drawn still: structured–loose no longer acts on it. The orders of the marks read in advance are computed again for it, in a browser (src/model/mark-orders.json).
- **TinyCLIP's image encoder ranks them** by closeness to the source image: the cosine between each mark's vector and the image's. The nearest are the mark proposals. It is the encoder already loaded to read the intent (ADR 0008).
- **The axes no longer choose what is drawn; they tune each family.**
  - Calm–energetic sets the weight and the number of elements.
  - Organic–geometric sets the rounding, circle against square.
  - Structured–loose sets the drift and the arrangement: nested against in a row, for the shrinking scales.

**Why.**
- **The author preferred the model's choice to a written rule.** On eight reference images, each with the one intent TinyCLIP reads in it, three methods each proposed four of the fifteen families. The author found:
  - TinyCLIP by closeness to the image most right for six images;
  - TinyCLIP by its own reading of each mark's intent for two;
  - a rule by axes for none.
- **A rule by axes ignores the image.** The rule gave the same four families to every image of the same intent: classic–modern chose what is drawn, structured–loose the composition. The image reached the mark through its palette only.
- **The cost is small.** In the trial each mark took about 20 ms, rendering included, in Node, on the author's Mac, in one run. Fifteen marks take well under a second. In the browser this is not measured.

## Consequences

- **The mark generator is rewritten** from a spec of its own. Today's treatments and repetition give way to the families. The families keep today's skeletons, so the mark still needs no font file and the logo export can stay a standalone SVG.
- **The ranking runs where the model runs, in the worker**; the core stays free of chance. The core draws the candidates and the worker orders them.
- **The order may not hold in the browser.** The cosines are close together: for one image, the fifteen marks fell between 0.302 and 0.418, and neighbours were often a few thousandths apart. Marks were rendered by sharp in Node, and #27 found that the browser's own decoding moves readings. The spec must check the order in the browser before relying on it.
- **Left to the spec**:
  - which of the structured arrangements A, B and D the shrinking scales take: settled in the spec, each variant is a candidate and the model ranks it;
  - how many proposals are kept, and whether two may come from one family: settled in the spec, four, from four families;
  - what is drawn for a brand name with no letter or digit: settled in the spec, only the families that need none, so fewer than four proposals may be offered.
- **Settled in the spec: the marks are ranked once, in the first palette proposal.** Keeping another palette recolours them in the same order, so a kept mark is never lost. Ranking in every palette was measured on the eight images (Node, sharp, one run): another palette keeps on average 2.8 of the four families (61 of 88), and the first family in 14 cases of 22. The gap between the fourth and fifth mark is often under 0.005, so much of that change is within the noise of rendering. A grid of every palette with its own marks was set aside: four times the ranking for about one family of difference.
- **No family is drawn from the image's shapes.** The image's colour masses, on a grid or simplified to shapes, were dropped twice: "it represents nothing", "nothing can be recognised".

## Considered Options

- **A rule by axes: each family placed on the four axes, the nearest kept.** Rejected: the author could not judge it as shown, and its working positions were set by hand.
- **A rule with one role per axis: classic–modern chooses what is drawn, structured–loose the composition.** Rejected: preferred for no image, and blind to the image.
- **TinyCLIP reading each mark on the four axes, the marks nearest the image's intent kept.** Not chosen: preferred for two images out of eight. It stays the fallback, should ranking by closeness to the image prove unstable.
- **A model that draws the mark.** Rejected before the trial: no model under 25 MB draws a usable logo (see the comment of 2026-12-11 on #34).

## Done

The sixteen families were drawn in #37, each judged by the author on the contact sheet on 2026-12-12 and 2026-12-13, and the treatments and the repetition were then removed: classic–modern no longer acts on any mark. Until the model ranks the marks (#42), every candidate is proposed (the author's decision of 2026-12-12).

The ranking runs in the browser since #42: the page draws every candidate on the first palette's background, 224 × 224 (neither Chrome 158, Firefox 162 nor Safari 27.2 decodes an SVG in a worker, measured on 2026-12-14), and the worker reads them one by one, 101 to 111 ms a mark, 2.4 to 2.7 s for 21 candidates in the three browsers on the author's Mac; in the one run in the tool it was over before the visitor reached the mark step (trials/ranking-time/REPORT.md). The orders the visitor does not compute, the example image's and the contact sheet's, are computed in a browser by the same path and shipped in src/model/mark-orders.json (scripts/model/mark-orders/); each holds for its image's brand name only. Under another name, the example image's order is carried over by family alone (#66): the visitor is offered the first four families the model preferred under the example name, drawn from their own name, a family their name cannot draw passed over for the next, and the step says so, never that the model ranked these drawings; until then they were offered every candidate, unranked.

**Across browsers (#44).** On the reference set, the four proposals are the same set in Chrome 158, Firefox 162 and Safari 27.2 for 6 images of 26, two browsers agreeing on 7 to 13; on average 2.85 families of the four are common to the three, and the first proposal is the same in two browsers for 17 to 21 images. Within one browser the ranking is stable. The author decided on 2026-12-14 to keep the ranking by closeness to the image, each browser with its own: the marks that change are those the model finds nearly as close, and a visitor sees one browser's. Ranking by each mark's own reading of the intent stays unused: it would draw the marks in each browser too. The orders read in advance (the example image's, the contact sheet's) are Chrome's.
