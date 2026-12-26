/**
 * What the service worker does with each request (#47), from each page's copy of it (#70): the page
 * from the network first, the site's versioned files from the cache once kept, and the rest left
 * alone, the model first of all. And what a new version's worker lets go of an older version's
 * cache, which both pages share.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { keptFiles } from '../model/model-files.ts';
import { filesNamedIn, holdsOtherPage, ownPageCopies, policyFor } from './policy.ts';

// The tool as the site publishes it: its files under the French page's address.
beforeEach(() => {
  vi.stubEnv('BASE_URL', '/outils/charte-graphique/');
});
afterEach(() => {
  vi.unstubAllEnvs();
});

const FRENCH_WORKER = 'https://arbona.app/outils/charte-graphique/sw.js';
const ENGLISH_WORKER = 'https://arbona.app/en/tools/brand-guide/sw.js';

describe.each([
  ['the French page', FRENCH_WORKER, 'https://arbona.app/outils/charte-graphique/'],
  ['the English page', ENGLISH_WORKER, 'https://arbona.app/en/tools/brand-guide/'],
])('the service worker of %s', (_, worker, page) => {
  const asked = (url: string, more: { method?: string; mode?: string } = {}) =>
    policyFor({ url, method: more.method ?? 'GET', mode: more.mode ?? 'cors' }, worker);

  it('serves its page from the network while there is one, from its copy when there is none', () => {
    expect(asked(page, { mode: 'navigate' })).toBe('network-first');
    expect(asked(`${page}?from=a-link`, { mode: 'navigate' })).toBe('network-first');
    // The page asked for by the list the page sends, to keep it: from the network, never from an older copy.
    expect(asked(page)).toBe('network-first');
  });

  it('serves a versioned file of the site from the cache once kept: its name changes with its content', () => {
    for (const file of [
      'index-nHsBrRzm.js',
      'index-5jTDgy-K.css',
      'inter-latin-wght-normal-Dx4kXJAl.woff2',
      'medici-ewer-BDX7QlEO.jpg',
      'model-worker-DDgPXb07.js',
    ]) {
      expect(asked(`https://arbona.app/outils/charte-graphique/assets/${file}`), file).toBe('cache-first');
    }
  });

  it('leaves alone the model and the runtime, which the library keeps itself, so that nothing is kept twice', () => {
    const files = keptFiles(page);
    expect(files).toContain('https://arbona.app/outils/charte-graphique/models/tinyclip-vision/config.json');
    for (const file of files) expect(asked(file), file).toBe('pass');
  });

  it('leaves alone what comes from another site, and anything but a reading', () => {
    expect(asked('https://example.com/outils/charte-graphique/assets/index-nHsBrRzm.js')).toBe('pass');
    expect(asked('https://arbona.app/outils/charte-graphique/assets/index-nHsBrRzm.js', { method: 'POST' })).toBe(
      'pass',
    );
  });
});

/** The article's pages and PDFs (#75, ADR 0022), under the tool's addresses and so within its workers' reach. */
const FRENCH_ARTICLE = 'https://arbona.app/outils/charte-graphique/faut-il-integrer-un-llm/';
const ENGLISH_ARTICLE = 'https://arbona.app/en/tools/brand-guide/should-you-integrate-an-llm/';

describe.each([
  ['French', FRENCH_WORKER, FRENCH_ARTICLE],
  ['English', ENGLISH_WORKER, ENGLISH_ARTICLE],
])('the %s article, under the tool’s service worker', (_, worker, article) => {
  it('comes from the network while there is one, as the PDFs opened from it, and from their copies when there is none', () => {
    for (const url of [article, `${FRENCH_ARTICLE}charte-outil.pdf`, `${FRENCH_ARTICLE}charte-llm-1.pdf`])
      expect(policyFor({ url, method: 'GET', mode: 'navigate' }, worker), url).toBe('network-first');
  });

  it('has its pictures and its style from the cache once kept', () => {
    for (const file of ['tool-1-BaAObfGr.webp', 'article-DlvB70m0.css'])
      expect(
        policyFor(
          { url: `https://arbona.app/outils/charte-graphique/assets/${file}`, method: 'GET', mode: 'no-cors' },
          worker,
        ),
        file,
      ).toBe('cache-first');
  });
});

describe('an older version’s cache, as a new version’s worker activates', () => {
  const FRENCH_SCOPE = 'https://arbona.app/outils/charte-graphique/';
  const ENGLISH_SCOPE = 'https://arbona.app/en/tools/brand-guide/';
  const SCRIPT = 'https://arbona.app/outils/charte-graphique/assets/index-nHsBrRzm.js';

  it('names the copies of the worker’s own page, whatever their query string or final slash', () => {
    expect(ownPageCopies([FRENCH_SCOPE, ENGLISH_SCOPE, SCRIPT], FRENCH_SCOPE)).toEqual([FRENCH_SCOPE]);
    expect(ownPageCopies([ENGLISH_SCOPE, SCRIPT], ENGLISH_SCOPE)).toEqual([ENGLISH_SCOPE]);
    expect(
      ownPageCopies(
        [`${FRENCH_SCOPE}?from=a-link`, 'https://arbona.app/outils/charte-graphique', SCRIPT],
        FRENCH_SCOPE,
      ),
    ).toEqual([`${FRENCH_SCOPE}?from=a-link`, 'https://arbona.app/outils/charte-graphique']);
    expect(ownPageCopies([FRENCH_SCOPE, SCRIPT], ENGLISH_SCOPE)).toEqual([]);
  });

  it('says whether it holds a copy of the other page, whose worker of that version may still need its files', () => {
    expect(holdsOtherPage([FRENCH_SCOPE, ENGLISH_SCOPE, SCRIPT], FRENCH_SCOPE)).toBe(true);
    expect(holdsOtherPage([FRENCH_SCOPE, SCRIPT], ENGLISH_SCOPE)).toBe(true);
    expect(holdsOtherPage(['https://arbona.app/en/tools/brand-guide?from=a-link', SCRIPT], FRENCH_SCOPE)).toBe(true);
    expect(holdsOtherPage([FRENCH_SCOPE, SCRIPT], FRENCH_SCOPE)).toBe(false);
    expect(holdsOtherPage([SCRIPT], FRENCH_SCOPE)).toBe(false);
  });

  it('is not held back by a copy of an article, which is no page of the tool and goes with it', () => {
    expect(ownPageCopies([FRENCH_ARTICLE, SCRIPT], FRENCH_SCOPE)).toEqual([]);
    expect(holdsOtherPage([FRENCH_ARTICLE, ENGLISH_ARTICLE, SCRIPT], FRENCH_SCOPE)).toBe(false);
    expect(holdsOtherPage([FRENCH_ARTICLE, ENGLISH_ARTICLE, SCRIPT], ENGLISH_SCOPE)).toBe(false);
  });

  it('goes once both pages’ workers have activated, whichever comes last, each removing its copy before it checks', () => {
    let kept = [FRENCH_SCOPE, ENGLISH_SCOPE, SCRIPT];
    const activate = (scope: string) => {
      const copies = ownPageCopies(kept, scope);
      kept = kept.filter((address) => !copies.includes(address));
      return !holdsOtherPage(kept, scope);
    };

    expect(activate(ENGLISH_SCOPE)).toBe(false);
    expect(activate(FRENCH_SCOPE)).toBe(true);
  });
});

describe('the files a kept page names', () => {
  it('are the site’s versioned files its script and link elements name, and nothing else', () => {
    const html = `<!doctype html>
<html lang="en">
  <head>
    <link rel="canonical" href="https://arbona.app/en/tools/brand-guide/" />
    <link rel="alternate" hreflang="fr" href="https://arbona.app/outils/charte-graphique/" />
    <link rel="alternate" hreflang="x-default" href="https://arbona.app/en/tools/brand-guide/" />
    <script type="application/ld+json">{"url":"https://arbona.app/outils/charte-graphique/assets/not-a-file.js"}</script>
    <script type="module" crossorigin src="/outils/charte-graphique/assets/index-B4K-QfkQ.js"></script>
    <link rel="modulepreload" crossorigin href="/outils/charte-graphique/assets/chunk-Cx9a.js">
    <link rel="stylesheet" crossorigin href="/outils/charte-graphique/assets/index-BRGMWXct.css">
    <script src="https://example.com/assets/tracker.js"></script>
    <link rel="icon" href="/outils/charte-graphique/models/tinyclip-vision/config.json">
  </head>
  <body>
    <a class="wordmark" href="https://arbona.app/">arbona</a>
    <img src="/outils/charte-graphique/assets/medici-ewer-BDX7QlEO.jpg" alt="" />
  </body>
</html>`;

    expect(filesNamedIn(html, 'https://arbona.app/en/tools/brand-guide/')).toEqual([
      'https://arbona.app/outils/charte-graphique/assets/index-B4K-QfkQ.js',
      'https://arbona.app/outils/charte-graphique/assets/chunk-Cx9a.js',
      'https://arbona.app/outils/charte-graphique/assets/index-BRGMWXct.css',
    ]);
  });
});
