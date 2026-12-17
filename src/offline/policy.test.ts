/**
 * What the service worker does with each request (#47), from each page's copy of it (#70): the page
 * from the network first, the site's versioned files from the cache once kept, and the rest left
 * alone, the model first of all. And what a new version's worker lets go of an older version's
 * cache, which both pages share.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { keptFiles } from '../model/model-files.ts';
import { policyFor, release } from './policy.ts';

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

describe('an older version’s cache, as a new version’s worker activates', () => {
  const FRENCH_SCOPE = 'https://arbona.app/outils/charte-graphique/';
  const ENGLISH_SCOPE = 'https://arbona.app/en/tools/brand-guide/';
  const SCRIPT = 'https://arbona.app/outils/charte-graphique/assets/index-nHsBrRzm.js';

  it('loses the copy of the worker’s own page, and goes when it holds no copy of the other page', () => {
    expect(release([FRENCH_SCOPE, SCRIPT], FRENCH_SCOPE)).toEqual({ forget: [FRENCH_SCOPE], drop: true });
    expect(release([ENGLISH_SCOPE, SCRIPT], ENGLISH_SCOPE)).toEqual({ forget: [ENGLISH_SCOPE], drop: true });
  });

  it('stays while it holds a copy of the other page, whose worker of that version may still need its files', () => {
    expect(release([FRENCH_SCOPE, ENGLISH_SCOPE, SCRIPT], FRENCH_SCOPE)).toEqual({
      forget: [FRENCH_SCOPE],
      drop: false,
    });
    expect(release([FRENCH_SCOPE, SCRIPT], ENGLISH_SCOPE)).toEqual({ forget: [], drop: false });
  });

  it('counts a copy of a page kept with a query string or without its final slash', () => {
    expect(release([`${FRENCH_SCOPE}?from=a-link`, SCRIPT], FRENCH_SCOPE)).toEqual({
      forget: [`${FRENCH_SCOPE}?from=a-link`],
      drop: true,
    });
    expect(release(['https://arbona.app/en/tools/brand-guide', SCRIPT], FRENCH_SCOPE)).toEqual({
      forget: [],
      drop: false,
    });
  });

  it('goes once both pages’ workers have activated, whichever comes last, each removing its copy before it checks', () => {
    let kept = [FRENCH_SCOPE, ENGLISH_SCOPE, SCRIPT];
    const activate = (scope: string) => {
      kept = kept.filter((address) => !release(kept, scope).forget.includes(address));
      return release(kept, scope).drop;
    };

    expect(activate(ENGLISH_SCOPE)).toBe(false);
    expect(activate(FRENCH_SCOPE)).toBe(true);
  });

  it('goes when it holds no page at all', () => {
    expect(release([SCRIPT], FRENCH_SCOPE)).toEqual({ forget: [], drop: true });
  });
});
