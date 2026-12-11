import { expect, it } from 'vitest';
import page from '../../index.html?raw';
import { CATALOGUE } from '../messages/catalogue.ts';

/** The entries of the page's text that an element of the document names, for its text or for an attribute. */
const named = [...page.matchAll(/data-message(?:-([a-z-]+))?="([^"]*)"/g)].map(([, attribute, entry]) => ({ attribute: attribute ?? 'text', entry: entry! }));

it('names, for each text of the document, an entry of the page in the message catalogue', () => {
  expect(named.length).toBeGreaterThan(5);
  for (const { entry } of named) {
    for (const language of ['fr', 'en'] as const) expect(typeof CATALOGUE[language].page[entry as keyof (typeof CATALOGUE)['fr']['page']], `${entry} in ${language}`).toBe('string');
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
