# Ranking the marks in the browser: time, and SVG in a worker

Ticket #42. Run on 2026-12-14, in Chrome 158 on the author's Mac, one run. `npm run dev`, then `/trials/ranking-time/` and "run": it draws every mark candidate of a brand name on the first palette's background, 224 × 224, on a canvas of the page, then has the tool's own worker read them one after the other, the model already loaded.

## Measured

- **Candidates:** 21 for "Kiosque Sud" and for "Atelier Brume", every family and variant counted.
- **Drawing on the main thread:** 4 to 12 ms a mark, 0.1 to 0.3 s for all.
- **Reading by the model, already loaded:** 106 to 111 ms a mark, 2.5 s for the 21 ("Atelier Brume"). The first run of the page overlapped the model's loading and gave readings up to 7 s: it is not counted.
- **In the tool itself** (Chrome 158, the visitor's image of a street in Kathmandu): the ranking took 2,176 ms, measured by the worker, after a reading of 160 ms. It was over before the visitor reached the mark step.
- **SVG in a worker:** Chrome 158 does not decode an SVG blob in a worker ("InvalidStateError: The source image could not be decoded"). The page draws the marks, as the spec planned.

- **The author's run, Chrome 158, same Mac, 2026-12-14:** reading 104 to 108 ms a mark, 2.4 to 2.5 s for the 21; drawing slower than in the first run, 28 to 56 ms a mark, 0.6 to 1.2 s for the 21. Ranking and drawing together may so take up to about 3.7 s. SVG in a worker: no, as above.

- **The author's runs in Firefox 162 and Safari 27.2, same Mac, 2026-12-14:**
  - Firefox: drawing 1.9 to 2.0 ms a mark; reading 105 to 109 ms a mark, 2.6 to 2.7 s for the 21; SVG in a worker: no ("InvalidStateError: The image could not be decoded").
  - Safari: drawing 2.8 to 5.1 ms a mark; reading 101 to 111 ms a mark, 2.4 to 2.6 s for the 21; SVG in a worker: no ("InvalidStateError: Cannot decode the data in the argument to createImageBitmap").

## Finding

No current browser of the three decodes an SVG in a worker: the page draws the marks, as the spec planned. The ranking of 21 marks takes about 2.5 s in each, the model already loaded.

## The four proposals across browsers (#44)

Every reference image's four mark proposals computed by the visitor's path (scripts/model/mark-orders/, "copy the proposals") in Chrome 158, Firefox 162 and Safari 27.2 on the author's Mac, 2026-12-14, one run each: `proposals-chrome.txt`, `proposals-firefox.txt`, `proposals-safari.txt`.

| browsers | same set of four | families in common | same first |
|---|---|---|---|
| Chrome / Firefox | 9 of 26 | 3.12 of 4 | 17 of 26 |
| Chrome / Safari | 13 of 26 | 3.42 of 4 | 21 of 26 |
| Firefox / Safari | 7 of 26 | 3.00 of 4 | 17 of 26 |
| all three | 6 of 26 | 2.85 of 4 | |

Within one browser the ranking is stable: Chrome's run gave the very proposals, in the same order, as the orders computed in Chrome earlier the same day and shipped in src/model/mark-orders.json. Across browsers the last places change: the marks are a few thousandths apart for the model, and each browser draws the SVGs and decodes the image a little differently.

**The author's decision, 2026-12-14:** each browser keeps its own ranking. A visitor uses one browser and gets the same proposals there every time; the marks that change between browsers are those the model finds nearly as close.

## Not measured yet

- Reading the marks as one batch rather than one by one, which might be faster.
