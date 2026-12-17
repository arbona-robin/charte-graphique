/**
 * Offline after a reload (#47): the page registers the service worker, which keeps the site's own
 * files as the page loads them, and tells it the files it loaded before it was ready.
 */

/**
 * Registers the service worker, in a production build only: in development the files change at
 * every save. The files loaded before it was ready are passed on, so that a first visit is kept too.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((error: unknown) => console.error(error));
  void navigator.serviceWorker.ready.then(({ active }) => {
    const loaded = [location.href, ...performance.getEntriesByType('resource').map(({ name }) => name)].filter(
      (address) => address.startsWith(location.origin),
    );
    active?.postMessage({ loaded });
  });
}
