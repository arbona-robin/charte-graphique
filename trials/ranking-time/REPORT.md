# Ranking the marks in the browser: time, and SVG in a worker

Ticket #42. Run on 2026-12-14, in Chrome 158 on the author's Mac, one run. `npm run dev`, then `/trials/ranking-time/` and "run": it draws every mark candidate of a brand name on the first palette's background, 224 × 224, on a canvas of the page, then has the tool's own worker read them one after the other, the model already loaded.

## Measured

- **Candidates:** 21 for "Kiosque Sud" and for "Atelier Brume", every family and variant counted.
- **Drawing on the main thread:** 4 to 12 ms a mark, 0.1 to 0.3 s for all.
- **Reading by the model, already loaded:** 106 to 111 ms a mark, 2.5 s for the 21 ("Atelier Brume"). The first run of the page overlapped the model's loading and gave readings up to 7 s: it is not counted.
- **In the tool itself** (Chrome 158, the visitor's image of a street in Kathmandu): the ranking took 2,176 ms, measured by the worker, after a reading of 160 ms. It was over before the visitor reached the mark step.
- **SVG in a worker:** Chrome 158 does not decode an SVG blob in a worker ("InvalidStateError: The source image could not be decoded"). The page draws the marks, as the spec planned.

## Not measured yet

- Firefox and Safari: the time, and whether their workers decode an SVG. Open the page in each and press "run".
- Reading the marks as one batch rather than one by one, which might be faster.
