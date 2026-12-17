/**
 * Offline after a reload (#47, ADR 0012): each page registers the service worker under its own
 * address, which keeps the site's own files as the page loads them, and tells it the files it
 * loaded that it did not see pass. A switch of language in place does the same for the other page
 * (#70), so that it works offline too.
 */

/** The site's own files this page has loaded so far, by their addresses. */
const loadedFiles = () =>
  performance
    .getEntriesByType('resource')
    .map(({ name }) => name)
    .filter((address) => address.startsWith(location.origin));

/**
 * Registers the service worker of the page at an address, in a production build only: in
 * development the files change at every save. Every worker of its registration, installing,
 * waiting or active, is told the files loaded so far and the page's address: at once, when a new
 * version is found, once it is installed and once it is active. So a first visit is kept, and a new
 * version's cache holds the page's files before it takes over from the old one, whose cache then
 * goes. `update` asks the site for a new version of a registration made earlier, which registering
 * again does not: for the other page after a switch, whose address was not opened. A failure,
 * offline or in a browser that has no service worker, is left to the console: the page works the same.
 */
export function keepOffline(page: string, { update = false } = {}): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker
    .register(`${page}sw.js`)
    .then(async (registration) => {
      const tell = () => {
        const loaded = [new URL(page, location.origin).href, ...loadedFiles()];
        for (const worker of new Set([registration.installing, registration.waiting, registration.active]))
          worker?.postMessage({ loaded });
      };
      const follow = (worker: ServiceWorker | null) =>
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' || worker.state === 'activated') tell();
        });
      registration.addEventListener('updatefound', () => {
        follow(registration.installing);
        tell();
      });
      follow(registration.installing);
      follow(registration.waiting);
      tell();
      if (update) await registration.update();
    })
    .catch((error: unknown) => console.error(error));
}
