/**
 * The service worker (#47, ADR 0012): it keeps the site's own files as the page loads them, so
 * that the tool works offline after a reload once a visitor has used it. What it does with each
 * request is the policy's (policy.ts). It keeps nothing of the visitor's, fetches nothing in
 * advance and sends nothing anywhere. Built into the site's root as sw.js, one file.
 */
/// <reference lib="webworker" />
import { policyFor } from './policy.ts';

declare const self: ServiceWorkerGlobalScope;

/**
 * The prefix of every cache this tool's service worker makes. The tools share an origin
 * (arbona.app/outils/), so each names its caches after itself and lets only its own go; the
 * library's cache of the model is no part of it.
 */
const CACHE_PREFIX = 'charte-graphique-';
/** The version of the tool, set by the build from the names of the files it made: a new version keeps its files apart. */
const CACHE = `${CACHE_PREFIX}${__SITE_VERSION__}`;
/**
 * How a kept copy is looked up: the site's own files are the same whatever header a request
 * carries, so a server's "Vary: Origin" does not keep a copy kept from the page's list (a request
 * with no Origin) from answering the page's module script (a request with one).
 */
const LOOKUP: CacheQueryOptions = { ignoreVary: true };
/** The page is looked up whatever its query string too. */
const PAGE_LOOKUP: CacheQueryOptions = { ignoreVary: true, ignoreSearch: true };

// A new version waits, as service workers do, until no page of the old one is open: an open page
// may still need the old files. Once it takes over, the old version's files go.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(CACHE_PREFIX) && name !== CACHE) await caches.delete(name);
      // The page of a first visit, loaded before the service worker, comes under it at once.
      await self.clients.claim();
    })(),
  );
});

/**
 * The files the page loaded before the service worker controlled it, on a first visit: the page
 * sends their addresses once the service worker is ready, and the site's own ones are kept as if
 * it had seen them pass. Only what the page has already loaded: nothing in advance.
 */
self.addEventListener('message', (event: ExtendableMessageEvent) => {
  const addresses: unknown = event.data?.loaded;
  if (!Array.isArray(addresses)) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      for (const address of addresses) {
        if (
          typeof address !== 'string' ||
          policyFor({ url: address, method: 'GET', mode: 'cors' }, self.location.href) === 'pass'
        )
          continue;
        if (!(await cache.match(address, PAGE_LOOKUP)))
          await keep(cache, new Request(address), await fetch(address).catch(() => undefined));
      }
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const policy = policyFor(event.request, self.location.href);
  if (policy === 'pass') return;
  event.respondWith(policy === 'cache-first' ? fromCacheFirst(event.request) : fromNetworkFirst(event.request));
});

/** A versioned file: its kept copy, or the network's, kept for next time. */
async function fromCacheFirst(request: Request): Promise<Response> {
  const cache = await caches.open(CACHE);
  const kept = await cache.match(request, LOOKUP);
  if (kept) return kept;
  const response = await fetch(request);
  await keep(cache, request, response);
  return response;
}

/** The page: the network's, kept for next time; its last copy when there is no network. */
async function fromNetworkFirst(request: Request): Promise<Response> {
  const cache = await caches.open(CACHE);
  let response: Response;
  try {
    response = await fetch(request);
  } catch (error) {
    const kept = await cache.match(request, PAGE_LOOKUP);
    if (kept) return kept;
    throw error;
  }
  await keep(cache, request, response);
  return response;
}

/**
 * Keeps a copy of a whole answer (200), never a part of one (206) nor an error. A copy that
 * cannot be kept, the storage being full, is let go: the page has its answer all the same.
 */
async function keep(cache: Cache, request: Request, response: Response | undefined): Promise<void> {
  if (response?.status !== 200) return;
  try {
    await cache.put(request, response.clone());
  } catch {
    // Nothing kept this time: the next load tries again.
  }
}
