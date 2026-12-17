import { expect, it } from 'vitest';
import page from '../../index.html?raw';
import { fillEntries, prefillHtml } from './prefill-html.ts';

const filled = prefillHtml(page);

it('writes the French text of each element that names an entry, so that a reader running no script reads the page', () => {
  expect(filled).toContain('data-message="steps.name.title">le nom de votre marque</h1>');
  expect(filled).toContain('data-message="steps.name.validate">valider le nom</a>');
  expect(filled).toMatch(/alt="image choisie"[^>]*data-message-alt="sourceImage"/);
});

it('escapes the text it writes into the page', () => {
  expect(fillEntries('<p data-message="title"></p>', { title: 'a < b & "c"' })).toBe(
    '<p data-message="title">a &lt; b &amp; "c"</p>',
  );
});

it('gives the page its title, a description and the tags of a link preview, from the catalogue', () => {
  expect(filled).toContain('<title>charte graphique — arbona</title>');
  expect(filled).toMatch(/<meta name="description" content="[^"]{60,}"/);
  expect(filled).toMatch(/<meta property="og:title" content="charte graphique — arbona"/);
  expect(filled).toMatch(/<meta property="og:description" content="[^"]+"/);
});

it('describes the tool as a free web application for search engines', () => {
  const data = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(filled)![1]!);
  expect(data).toMatchObject({ '@type': 'WebApplication', isAccessibleForFree: true, inLanguage: ['fr', 'en'] });
});
