/**
 * What the service worker does with a request (#47, ADR 0012), so that the tool works offline
 * after a reload once a visitor has used it:
 * - network-first: the page, from the network while there is one, from its last copy otherwise;
 * - cache-first: the site's versioned files, whose names change with their content, from the copy
 *   kept the first time the page loaded them;
 * - pass: the rest, left to the browser. The model and the runtime first of all: the library keeps
 *   them in its own cache after the visitor's consent, and nothing is kept twice. What comes from
 *   another site, and anything but a reading, too.
 * Nothing is fetched in advance: a file is kept only once the page has asked for it, so the code
 * of the model's worker is kept only after the visitor agreed to the download.
 *
 * It imports nothing, so that the service worker is one file, as every browser can run it. It
 * knows the model by its folder and the runtime by its files' names; a test checks that every
 * file the library keeps (model-files.ts) is left alone.
 */

/** The runtime's files, whatever folder and fingerprint the build gives them. */
const RUNTIME = /\/ort-wasm-simd-threaded[^/]*\.(wasm|mjs)$/;

export type Policy = 'network-first' | 'cache-first' | 'pass';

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
