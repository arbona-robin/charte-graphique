/**
 * The core is a pure function (spec #1): the same inputs always give the same brand guide,
 * and nothing about the visitor is kept. Its tsconfig already keeps the DOM out; these
 * tests keep out what a type check cannot see: chance, the clock and storage.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const src = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Every source file under `folder`, tests left out: a test may use what the code may not. */
function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
    .map((file) => join(folder, file));
}

/** The places where a file uses a forbidden name, as `file:line name`. */
function uses(files: string[], forbidden: RegExp): string[] {
  return files.flatMap((file) =>
    readFileSync(file, 'utf8')
      .split('\n')
      .flatMap((line, index) =>
        [...line.matchAll(new RegExp(forbidden, 'g'))].map(([name]) => `${relative(src, file)}:${index + 1} ${name}`),
      ),
  );
}

describe('the core', () => {
  it('draws on neither chance nor the clock', () => {
    expect(uses(sourceFiles(join(src, 'core')), /\bMath\.random\b|\bDate\b|\bperformance\b|\bcrypto\b/)).toEqual([]);
  });
});

describe('the page', () => {
  it('stores nothing on the visitor’s device', () => {
    expect(
      uses(
        sourceFiles(src),
        /\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b|\bdocument\.cookie\b|\bcaches\b/,
      ).filter(outsideModelCache),
    ).toEqual([]);
  });
});

/**
 * The one exception: the browser's Cache API, which holds the site's own files, never anything of
 * the visitor's. The library keeps the model and the runtime there (spec #26): the model worker
 * reads it to tell whether a file came from the network or from the cache, and the page to tell
 * whether the model is kept already (#31). The service worker keeps the site's other files there,
 * as the page loads them, for offline use after a reload (#47).
 */
const outsideModelCache = (use: string) =>
  !/^(model\/(model-worker|kept-model)|offline\/service-worker)\.ts:\d+ caches$/.test(use);
