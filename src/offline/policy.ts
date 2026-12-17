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
 * may still serve an open page from it.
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

/** Whether an address is that of a page, whatever its query string, with or without its final slash. */
function isCopyOf(address: string, page: string): boolean {
  const { pathname } = new URL(address);
  return pathname === page || pathname === page.slice(0, -1);
}

/**
 * What a new version's worker, the worker of the page at `scope`, lets go of an older version's cache, from the
 * addresses that cache keeps: the copies of its own page to forget, and whether the cache goes. A worker forgets its
 * page's copies first and asks again after: so, when the workers of both pages activate together, the last one to
 * ask finds no page left and lets the cache go.
 */
export function release(kept: string[], scope: string): { forget: string[]; drop: boolean } {
  const page = new URL(scope).pathname;
  const forget = kept.filter((address) => isCopyOf(address, page));
  const otherPages = __PAGE_ADDRESSES__.filter((address) => address !== page);
  const drop = !kept.some((address) => otherPages.some((other) => isCopyOf(address, other)));
  return { forget, drop };
}
