# Offline after a reload: a hand-written service worker keeps the site's files as the page loads them

The arbona.app tools promise to work offline once their model is kept (principle 2). The library keeps the model and the runtime in the browser's Cache API, but the page, its scripts and the worker's code were only in the browser's HTTP cache: a page reloaded offline did not load (#47). A service worker answers the site's requests from a cache of its own when the network is missing.

**What we chose.** A service worker written by hand, with no dependency, built at the site's root as `sw.js`, in one file, and registered by a production build only. What it does with a request is a pure function, `src/offline/policy.ts`, tested:

- **the page**, from the network while there is one, from its last copy otherwise;
- **the site's versioned files** (`assets/`: scripts, styles, fonts, the example image, the worker's code), whose names change with their content, from the copy kept the first time the page loaded them;
- **everything else passes:** the model and the runtime, which the library keeps itself after the visitor's consent, so nothing is kept twice; what comes from another site; anything but a reading.

It fetches nothing in advance. A file is kept only once the page has asked for it, so the worker's code, part of what the consent link's size counts, is kept only after the visitor agreed to the download (principle 4). It keeps nothing of the visitor's and sends nothing. The build names its cache after a fingerprint of the names of every file it made: a new version of the tool takes over at once, and the files kept for the old one go.

**Checked** in Chrome 158 on the author's Mac, on 2026-12-14, with the production build. The tool was used once online, through a reading and the ranking of the marks. Then the server was stopped, and the page was reloaded. The page loaded, no consent was asked again (the model kept), and a new image was read and its marks ranked. The service worker's cache held the page, its script and style, the worker's code and the fonts shown, and nothing of the model or the runtime. The readings were several times slower than measured before (about 0.8 s against 0.15 s), with and without the service worker, while other programs loaded the machine. That slowness is not put down to the service worker.

## Considered Options

- **vite-plugin-pwa (Workbox).** Rejected: a dependency for what a few dozen lines do, and it fetches every file in advance by default, which would have had to be undone for the worker's code, the model and the fonts.
- **Fetching the site's files in advance at install.** Rejected: the worker's code would be downloaded before the visitor's consent.
- **A service worker shared with the page's modules.** Rejected: it would have to be loaded as a module, which not every current browser runs in a service worker. The policy imports nothing; a test checks that every file the library keeps passes.
