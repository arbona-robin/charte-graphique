# The reference scores follow the visitor's path: the core prepares the image, Node runs the browser's engine

ADR 0005 turns an image's score into a position by its rank among the scores of the reference set, so those scores must be what a visitor's browser would compute for the same images. The browser trial (#27) found that they were not: scored in Node with sharp, then in Chrome from images the browser decoded and resized itself, an image moved by up to 6 of 26 ranks (scores up to 0.014 apart). Feeding Chrome the pixels Node had prepared left a gap of up to 3 ranks, which the trial put down to the engine. Ticket #28 had to choose between computing the reference scores in the browser and making the preparation of the image deterministic.

**What we chose.**
- **The core prepares the image the model reads.** A pure function, `prepareModelInput`, does what TinyCLIP's processor states in its configuration:
  - the short side reduced to 224 with an antialiased bicubic filter;
  - the middle square kept;
  - each channel normalised.

  Two choices are ours: transparency is laid on white, and values stay unrounded between the filter's two passes, where Pillow rounds them to bytes.

  It uses only arithmetic that IEEE makes exact in every JavaScript engine. The visitor's worker and the calibration script run the same code. The browser's canvas no longer resizes anything.
- **The calibration script runs the browser's own engine in Node.** The Node build of `onnxruntime-web` runs the same WASM binary as the plain build the browser loads (ADR 0008), on one thread.
- **Only decoding the file stays the browser's.** In Node, sharp decodes it at full size, upright, in sRGB.

**Measured.** In the author's Chrome 158, on the author's Mac, in one run (`trials/browser-model/calibration-check.html`, results in `results-wasm-calibration-check.json`):
- **Fed the pixels Node prepared, Chrome gives every reference score to the bit**, with one thread and with four. The engine is the same.
- **From its own decoding, Chrome's scores lie at most 0.0043 from the calibration.** At most 2 ranks of 26 move, on structured–loose; none move on classic–modern. The trial measured 0.014 and 6 ranks.
- **That gap comes only from colour management.** Seven of the reference images decode identically in Chrome and in sharp: the PNGs, and the JPEGs without a colour profile. The nineteen JPEGs with a profile come out up to about one level in 255 apart. Both apply the profile, but with different colour libraries that round differently. Ignoring the profile instead would move those images' colours by up to 72 levels.

**Accepted.** The author kept colour management as it is and accepted that gap: a visitor's image is read with its colours right, at the cost of up to 2 ranks on a profiled image.

## Consequences

- **The worker of #30 decodes the source image at full size** and hands its RGBA bytes to `prepareModelInput`. It never lets the canvas or the library's processor resize it.
- **Firefox and Safari are not measured.** Safari decodes JPEG with its own library, which may differ further. The lot acceptance (#33) runs `calibration-check.html` in each current browser.
- **The phrasing vectors come from TinyCLIP's text encoder at full precision (fp32), in Node**, as in the trial; only the image side is the q8 file the visitor gets. The calibration records both precisions.
- **The calibration is reproducible.** Two runs of `scripts/model/calibrate.mjs` wrote the same file, byte for byte. It must be run again whenever the model, its revision, its precision, the phrasings or the preparation change.
- **The phrasings were reviewed with TinyCLIP on the same path.** Two structured–loose pairs were dropped because they ordered the fifteen labelled images poorly: "evenly spaced repeated elements" (29 of 56) and "a symmetrical, centred composition" (42 of 56). The threshold was 45, set before any reference score was looked at. The four pairs kept put 55 of the 56 labelled pairs in order (`trials/browser-model/labelled-kept.txt`). The other axes keep the phrasings of the end-to-end trial.

## Considered Options

- **Computing the reference scores in the browser.** Not chosen: they would be exact for the browser that computed them only, and each recalibration would mean running a page by hand.
- **Converting the profiled reference images to sRGB without a profile.** Not chosen: Chrome would then read them exactly as Node does, but the reference images would change once, and Safari's own decoder would remain.
- **Decoding without colour conversion, in Node and in the browser.** Rejected: exact, but the model would read profiled images in wrong colours, by up to 72 levels.
