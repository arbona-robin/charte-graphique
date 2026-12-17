import { expect, it } from 'vitest';
import page from '../../index.html?raw';
import { CATALOGUE } from '../messages/catalogue.ts';

/** The entries of the page's text that an element of the document names, for its text or for an attribute. */
const named = [...page.matchAll(/data-message(?:-([a-z-]+))?="([^"]*)"/g)].map(([, attribute, entry]) => ({
  attribute: attribute ?? 'text',
  entry: entry!,
}));

/** The entry of the page's text at a path such as "steps.name.title", if there is one. */
const entryAt = (language: 'fr' | 'en', path: string) =>
  path
    .split('.')
    .reduce<unknown>(
      (entries, key) => (entries as Record<string, unknown> | undefined)?.[key],
      CATALOGUE[language].page,
    );

it('names, for each text of the document, an entry of the page in the message catalogue', () => {
  expect(named.length).toBeGreaterThan(5);
  for (const { entry } of named) {
    for (const language of ['fr', 'en'] as const)
      expect(typeof entryAt(language, entry), `${entry} in ${language}`).toBe('string');
  }
});

it('writes no text of its own but the wordmark, and the notice shown without a script, in both languages', () => {
  const body = page.slice(page.indexOf('<body>'));
  const noscript = /<noscript>([\s\S]*?)<\/noscript>/.exec(body)?.[1] ?? '';
  const texts = body
    .replace(/<noscript>[\s\S]*?<\/noscript>/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, '\n')
    .split('\n')
    .map((text) => text.trim())
    .filter(Boolean);

  expect(texts).toEqual(['arbona']);
  expect(noscript).toMatch(/lang="fr"[^>]*>[^<]*javascript/i);
  expect(noscript).toMatch(/lang="en"[^>]*>[^<]*javascript/i);
});

it('never forbids the browser to zoom, which reads the smallest text of a sheet page on a phone (docs/adr/0004)', () => {
  const viewport = /<meta name="viewport" content="([^"]*)"/.exec(page)?.[1];
  expect(viewport).toContain('width=device-width');
  expect(viewport).not.toMatch(/user-scalable\s*=\s*(no|0)|maximum-scale/);
});
