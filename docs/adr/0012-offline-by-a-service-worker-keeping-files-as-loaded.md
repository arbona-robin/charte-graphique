# Offline after a reload: a hand-written service worker keeps the site's files as the page loads them

The arbona.app tools promise to work offline once their model is kept (principle 2). The library keeps the model and the runtime in the browser's Cache API, but the page, its scripts and the worker's code were only in the browser's HTTP cache: a page reloaded offline did not load (#47). A service worker answers the site's requests from a cache of its own when the network is missing.

**What we chose.** A service worker written by hand, with no dependency, built at the site's root as `sw.js`, in one file, and registered by a production build only. What it does with a request is a pure function, `src/offline/policy.ts`, tested:

- **the page**, from the network while there is one, from its last copy otherwise;
- **the site's versioned files** (`assets/`: scripts, styles, fonts, the example image, the worker's code), whose names change with their content, from the copy kept the first time the page loaded them;
- **everything else passes:** the model and the runtime, which the library keeps itself after the visitor's consent, so nothing is kept twice; what comes from another site; anything but a reading.

It fetches nothing in advance. A file is kept only once the page has asked for it, so the worker's code, part of what the consent link's size counts, is kept only after the visitor agreed to the download (principle 4). On a first visit the page loads before the service worker is ready; once it is, the page sends it the addresses of the files it already loaded, and it keeps the site's own ones: nothing beyond what the page has loaded. It keeps nothing of the visitor's and sends nothing.

**Versions, and the other tools.** The tools share an origin (arbona.app/outils/), and so the Cache API: each tool names its caches after itself (here `charte-graphique-`) and lets only its own go. The build names the cache after a fingerprint of the names of every file it made. A new version waits, as service workers do, until no page of the old one is open, then takes over and lets the old version's files go. A copy is looked up whatever the request's headers (`ignoreVary`): the site's own files are the same for every request, and a server's `Vary: Origin` would otherwise keep a copy from answering the page's module script. Only whole answers (200) are kept; a copy that cannot be kept is let go.

**Checked** in Chrome 158 on the author's Mac, on 2026-12-14, with the production build, on an origin with no service worker before (each run of a page under an earlier version leaves that version alive while the page is open, which muddled the first checks):

- **First visit:** the page came under the service worker at once, and its page, script and style were kept.
- **Reading:** the visitor agreed and an image was read, the model downloading from the local server; the worker's code was then kept too.
- **Offline:** the server was stopped and the page reloaded. It ran, asked no consent again, read a new image and ranked its marks; the dashboard counted no request of the page.

The readings took 0.9 to 1.0 s and the rankings 13 to 14 s, several times more than measured before (about 0.15 s and 2.5 s in trials/ranking-time/REPORT.md), with and without the service worker, online and offline, while other programs loaded the machine. That slowness is not put down to the service worker.

**Limits.** After a new version, the new worker's code is kept only at the first reading made online. A heading typeface the page never showed online is missing offline: the brand guide then shows its stand-in, and the logo export, which reads the typeface's files, cannot be made.

## Considered Options

- **vite-plugin-pwa (Workbox).** Rejected: a dependency for what a few dozen lines do, and it fetches every file in advance by default, which would have had to be undone for the worker's code, the model and the fonts.
- **Fetching the site's files in advance at install.** Rejected: the worker's code would be downloaded before the visitor's consent.
- **A new version taking over at once (skipWaiting).** Rejected: a page of the old version still open could lose the old files it has not loaded yet.
- **A service worker shared with the page's modules.** Rejected: it would have to be loaded as a module, which not every current browser runs in a service worker. The policy imports nothing; a test checks that every file the library keeps passes.
