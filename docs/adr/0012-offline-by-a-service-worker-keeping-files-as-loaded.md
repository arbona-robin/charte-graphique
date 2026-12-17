# Offline after a reload: a hand-written service worker keeps the site's files as the page loads them

The arbona.app tools promise to work offline once their model is kept (principle 2). The library keeps the model and the runtime in the browser's Cache API, but the page, its scripts and the worker's code were only in the browser's HTTP cache: a page reloaded offline did not load (#47). A service worker answers the site's requests from a cache of its own when the network is missing.

**What we chose.** A service worker written by hand, with no dependency, built at the site's root as `sw.js` (since two pages, at the address of each: see the amendment below), in one file, and registered by a production build only. What it does with a request is a pure function, `src/offline/policy.ts`, tested:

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

**Amended (#70): two pages.** The tool has one page per language, `/outils/charte-graphique/` and `/en/tools/brand-guide/` (ADR 0019), and a service worker only reaches the pages under its own address. The build so serves the same `sw.js` at both addresses, and each page registers the one under its own, with the default scope of its folder. The tool's files (`assets/`, the model, the runtime) stay under the French address alone, served from there to both pages; the policy is the same from either worker.

- **One cache per version, shared.** Both workers of a version keep their files in `charte-graphique-<version>`, so that the files both pages load are kept once, and each page's copy stands beside the other's.
- **The rule of release.** A new version's worker, once active, removes its own page's copy from each older cache of the tool, then deletes that cache only if it holds no copy of the other page: the other page's worker of that version may still serve an open page from it. It removes before it looks again, so that when both workers activate together the last one deletes the cache. The decision is two pure functions of `policy.ts`, tested: `ownPageCopies`, the copies a worker removes, and `holdsOtherPage`, whether the cache stays. The policy and the service worker import nothing the page's bundle shares, or `sw.js` would be split into chunks: the addresses of the pages come from the build, as the version does.
- **A switch in place.** A visitor with work in progress who changes language stays on the page, whose address becomes the other one's (ADR 0019). The page then registers the other page's worker too, asks it for a new version (registering again does not), and sends it the files already loaded and the other page's address: it fetches the other page's document, and nothing else that was not loaded.
- **The list passed to a new version.** Until now, a new version's cache was empty when it took over, the old one was deleted, and the next opening offline failed. The page now sends the list of files it loaded, and its page's address, to every worker of its registration, installing, waiting and active: at once, when a new version is found, once it is installed and once it is active. A page of the older version can make a new version's worker appear (a switch in place asks for one, or one is found on its own registration): its list then names the older version's files, and the new document alone would have no script offline. So the worker, once it has kept its page's document, reads the kept copy and keeps the site's versioned files its script and link elements name, the entry script, the style and what they preload, never the model's worker's code, which no document names. A file already kept is not fetched again. The extraction is a pure function of `policy.ts`, `filesNamedIn`, tested.

Failures, offline or with no service worker, are caught and only reach the console.

**Limits of two pages.** With no work in progress, the language link opens the other page: followed offline to a page never used, it opens nothing. A first switch in place made offline cannot prepare the other page, whose worker cannot be fetched. An older version's cache stays while the other page is not opened online again, since only that page's new worker lets go of its copy.

**Checked by hand** in Chrome 159 on the author's Mac, on 2026-12-17, on `vite preview` of the production build, before the fix of the files a kept page names, on an origin cleared of any service worker and cache, the server stopped for each offline check:

- a French page with a name typed and an image read, switched in place: the English page's worker became active and its document was kept, the history had no new entry, Back and Forward kept the English address;
- server stopped: the English page, never opened by its address since the clearing, reloaded, asked no consent and read a new image; the French page opened too;
- a second version, simulated by renaming the page's script and the cache's version, opened on the French page alone: its worker took over with its files already kept, the older cache lost its French copy and stayed, and offline each page opened in its own version; once the English page had been opened online too and left, the older cache was gone.

Checked again after that fix, the same day, in the same browser and the same way: a French page of the first version open, the second version put in its place on the server, the first version's script gone, then a switch in place. The English page was kept with the second version's script, and Forward past entries of a replaced image kept the English address. Server stopped, the English page opened in the second version and the French one in the first.

## Considered Options

- **vite-plugin-pwa (Workbox).** Rejected: a dependency for what a few dozen lines do, and it fetches every file in advance by default, which would have had to be undone for the worker's code, the model and the fonts.
- **Fetching the site's files in advance at install.** Rejected: the worker's code would be downloaded before the visitor's consent.
- **A new version taking over at once (skipWaiting).** Rejected: a page of the old version still open could lose the old files it has not loaded yet.
- **A service worker shared with the page's modules.** Rejected: it would have to be loaded as a module, which not every current browser runs in a service worker. The policy imports nothing; a test checks that every file the library keeps passes.
