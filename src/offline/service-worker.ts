/**
 * The service worker (#47, ADR 0012): it keeps the site's own files as the page loads them, so
 * that the tool works offline after a reload once a visitor has used it. What it does with each
 * request is the policy's (policy.ts). It keeps nothing of the visitor's, fetches nothing in
 * advance and sends nothing anywhere. Built into the site's root as sw.js, one file.
 */
/// <reference lib="webworker" />
import { policyFor } from './policy.ts';

declare const self: ServiceWorkerGlobalScope;

/** The version of the site, set by the build from the names of the files it made: a new version keeps its files apart and lets the old ones go. */
const CACHE = `site-${__SITE_VERSION__}`;
/** The prefix of every cache this service worker makes: the library's cache of the model is no part of it. */
const CACHES = 'site-';

// A new version takes over at once: its files are those the page now loads.
self.addEventListener('install', () => void self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith(CACHES) && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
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
  const kept = await cache.match(request);
  if (kept) return kept;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

/** The page: the network's, kept for next time; its last copy when there is no network. */
async function fromNetworkFirst(request: Request): Promise<Response> {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const kept = await cache.match(request, { ignoreSearch: true });
    if (kept) return kept;
    throw error;
  }
}
