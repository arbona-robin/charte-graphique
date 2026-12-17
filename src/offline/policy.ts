/**
 * What the service worker does with a request (#47, ADR 0012), so that the tool works offline after a reload once a
 * visitor has used it, the same for the worker of each page (#70):
 * - network-first: the page, from the network while there is one, from its last copy otherwise;
 * - cache-first: the site's versioned files, whose names change with their content;
 * - pass: the rest, left to the browser: the model and the runtime, which the library keeps in its own cache after the
 *   visitor's consent, so that nothing is kept twice; what comes from another site; anything but a reading.
 * Nothing is fetched in advance, so the code of the model's worker is kept only after the visitor agreed to the
 * download. It imports nothing, so that the service worker is one file every browser can run; a test checks that
 * every file the library keeps (model-files.ts) is left alone. The addresses of the pages come from the build
 * (vite.config.ts), for the same reason.
 *
 * And what a new version's worker lets go of an older version's cache, which the workers of both pages share: the
 * copy of its own page, then the cache itself once it holds no copy of the other page, whose worker of that version
 * may still serve an open page from it. And the files a kept page's document names, which its worker keeps with it.
 */

/** The runtime's files, whatever folder and fingerprint the build gives them. */
const RUNTIME = /\/ort-wasm-simd-threaded[^/]*\.(wasm|mjs)$/;

type Policy = 'network-first' | 'cache-first' | 'pass';

/** What a request says that the policy depends on, as a service worker's fetch event gives it. */
export interface Asked {
  url: string;
  method: string;
  mode: string;
}

/** What to do with a request, for the site at an address. */
export function policyFor({ url, method, mode }: Asked, site: string): Policy {
  const address = new URL(url);
  if (method !== 'GET' || address.origin !== new URL(site).origin) return 'pass';
  if (
    address.pathname.startsWith(new URL(`${import.meta.env.BASE_URL}models/`, site).pathname) ||
    RUNTIME.test(address.pathname)
  )
    return 'pass';
  if (mode === 'navigate') return 'network-first';
  const assets = new URL(`${import.meta.env.BASE_URL}assets/`, site).pathname;
  return address.pathname.startsWith(assets) ? 'cache-first' : 'network-first';
}

/**
 * Whether an address is that of a page, whatever its query string, with or without its final slash: the same rule
 * as the page's own for its language (languageAt in src/messages/catalogue.ts), which this file cannot import.
 */
function isCopyOf(address: string, page: string): boolean {
  const { pathname } = new URL(address);
  return pathname === page || pathname === page.slice(0, -1);
}

/**
 * The copies of its own page that a new version's worker, the worker of the page at `scope`, removes from an older
 * version's cache, among the addresses that cache keeps.
 */
export function ownPageCopies(kept: string[], scope: string): string[] {
  const page = new URL(scope).pathname;
  return kept.filter((address) => isCopyOf(address, page));
}

/**
 * Whether an older version's cache still holds a copy of the other page than the one at `scope`: that page's worker
 * of that version may still serve an open page from it, so the cache stays. A worker removes its own page's copies
 * first and asks after: so, when the workers of both pages activate together, the last one to ask finds no page left
 * and lets the cache go.
 */
export function holdsOtherPage(kept: string[], scope: string): boolean {
  const page = new URL(scope).pathname;
  const otherPages = __PAGE_ADDRESSES__.filter((address) => address !== page);
  return kept.some((address) => otherPages.some((other) => isCopyOf(address, other)));
}

/**
 * The site's versioned files a page's document names in its script and link elements, at the page's address: its
 * entry script, its style and what they preload. A worker keeps them with the document, so that a document of a new
 * version, kept while the page that sent the list was of an older one, has its own files offline. The code of the
 * model's worker is never among them: the page loads it only after the visitor's consent.
 */
export function filesNamedIn(html: string, page: string): string[] {
  const named = [...html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)="([^"]+)"/g)].map(
    ([, address]) => new URL(address!, page).href,
  );
  return named.filter((url) => policyFor({ url, method: 'GET', mode: 'cors' }, page) === 'cache-first');
}
