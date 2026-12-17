/**
 * Whether the visitor's browser already keeps the model (#31): a returning visitor agreed to
 * its download once, so the page does not ask again and the reading starts as soon as they give
 * an image. The page reads the library's cache itself, so that a visitor who has not agreed yet
 * fetches nothing, not even the library's code, to find out. The library's code is not in that
 * cache but in the browser's ordinary one: a returning visitor whose browser has let it go
 * fetches it again (the model worker's file: 503 kB uncompressed, as `vite build` wrote it on
 * 2026-12-17) without a new click, as part of the download they agreed to.
 * The check only reads: a browser that has no such cache is given none.
 */
import { keptFiles, MODEL_CACHE } from './model-files.ts';

export async function modelIsKept(): Promise<boolean> {
  if (typeof caches === 'undefined' || !(await caches.has(MODEL_CACHE))) return false;
  const cache = await caches.open(MODEL_CACHE);
  const found = await Promise.all(keptFiles(location.href).map((file) => cache.match(file)));
  return found.every((response) => response !== undefined);
}
