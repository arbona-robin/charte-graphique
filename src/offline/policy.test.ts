/**
 * What the service worker does with each request (#47): the page from the network first, the
 * site's versioned files from the cache once kept, and the rest left alone, the model first of all.
 */
import { expect, it } from 'vitest';
import { keptFiles } from '../model/model-files.ts';
import { policyFor } from './policy.ts';

const SITE = 'https://arbona.app/';
const asked = (url: string, more: { method?: string; mode?: string } = {}) =>
  policyFor({ url, method: more.method ?? 'GET', mode: more.mode ?? 'cors' }, SITE);

it('serves the page from the network while there is one, from its copy when there is none', () => {
  expect(asked('https://arbona.app/', { mode: 'navigate' })).toBe('network-first');
  expect(asked('https://arbona.app/index.html', { mode: 'navigate' })).toBe('network-first');
});

it('serves a versioned file of the site from the cache once kept: its name changes with its content', () => {
  for (const file of [
    'index-nHsBrRzm.js',
    'index-5jTDgy-K.css',
    'inter-latin-wght-normal-Dx4kXJAl.woff2',
    'medici-ewer-BDX7QlEO.jpg',
    'model-worker-DDgPXb07.js',
  ]) {
    expect(asked(`https://arbona.app/assets/${file}`), file).toBe('cache-first');
  }
});

it('leaves alone the model and the runtime, which the library keeps itself, so that nothing is kept twice', () => {
  for (const file of keptFiles(SITE)) expect(asked(file), file).toBe('pass');
});

it('leaves alone what comes from another site, and anything but a reading', () => {
  expect(asked('https://example.com/assets/index-nHsBrRzm.js')).toBe('pass');
  expect(asked('https://arbona.app/assets/index-nHsBrRzm.js', { method: 'POST' })).toBe('pass');
});
