/**
 * The page as it leaves the site, before any script (#70): each language's page has its body and
 * its head written in that language, names itself as canonical and its counterpart as an alternate,
 * and describes the tool for search engines and link previews.
 */
import { describe, expect, it } from 'vitest';
import page from '../../index.html?raw';
import { fillEntries, prefillHtml } from './prefill-html.ts';

const french = prefillHtml(page, 'fr');
const english = prefillHtml(page, 'en');

/** The content of the meta tag with a name or property, as written in the page. */
const meta = (html: string, key: string) =>
  new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`).exec(html)?.[1];

/** The structured data of the page, parsed. */
const structuredData = (html: string): unknown =>
  JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1]!);

/** The text of every element of a kind, in the order of the page. */
const texts = (html: string, tag: string) =>
  [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([^<]*)</${tag}>`, 'g'))].map(([, text]) => text);

describe('the French page', () => {
  it('writes the French text of each element that names an entry, so that a reader running no script reads the page', () => {
    expect(french).toContain('<html lang="fr">');
    expect(french).toContain('data-message="steps.name.title">le nom de votre marque</h2>');
    expect(french).toContain('data-message="steps.name.validate">valider le nom</a>');
    expect(french).toMatch(/alt="image choisie"[^>]*data-message-alt="sourceImage"/);
  });

  it('has one main heading, the name of the tool', () => {
    expect(texts(french, 'h1')).toEqual(['charte graphique']);
  });

  it('says in French alone that the tool needs a script', () => {
    const noscript = /<noscript>([\s\S]*?)<\/noscript>/.exec(french)![1]!;
    expect(noscript).toContain('cet outil a besoin de javascript, qui reste désactivé dans ce navigateur.');
    expect(noscript).not.toContain('this tool needs javascript');
  });

  it('links to the English page, in English', () => {
    expect(french).toMatch(
      /<a class="detail link" id="language-switch" href="\/en\/tools\/brand-guide\/" lang="en" hreflang="en">english<\/a>/,
    );
  });

  it('has its title and its description', () => {
    expect(french).toContain('<title>générateur de charte graphique à partir d’une image — arbona</title>');
    expect(meta(french, 'description')).toMatch(/^un outil gratuit, sans inscription, qui crée une charte graphique/);
  });

  it('names itself as canonical, both languages as alternates, and English for any other language', () => {
    expect(french).toContain('<link rel="canonical" href="https://arbona.app/outils/charte-graphique/" />');
    expect(french).toContain(
      '<link rel="alternate" hreflang="fr" href="https://arbona.app/outils/charte-graphique/" />',
    );
    expect(french).toContain('<link rel="alternate" hreflang="en" href="https://arbona.app/en/tools/brand-guide/" />');
    expect(french).toContain(
      '<link rel="alternate" hreflang="x-default" href="https://arbona.app/en/tools/brand-guide/" />',
    );
  });

  it('carries the tags of its link preview, with no image yet', () => {
    expect(meta(french, 'og:type')).toBe('website');
    expect(meta(french, 'og:site_name')).toBe('arbona');
    expect(meta(french, 'og:url')).toBe('https://arbona.app/outils/charte-graphique/');
    expect(meta(french, 'og:title')).toBe('générateur de charte graphique à partir d’une image — arbona');
    expect(meta(french, 'og:description')).toMatch(
      /^un outil gratuit, sans inscription, qui crée une charte graphique/,
    );
    expect(meta(french, 'og:locale')).toBe('fr_FR');
    expect(meta(french, 'og:locale:alternate')).toBe('en_GB');
    expect(meta(french, 'og:image')).toBeUndefined();
  });

  it('describes the tool as a free web application in French, tied to the identifiers the portfolio publishes', () => {
    expect(structuredData(french)).toEqual({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebApplication',
          '@id': 'https://arbona.app/outils/charte-graphique/#application',
          url: 'https://arbona.app/outils/charte-graphique/',
          name: 'charte graphique',
          description: expect.stringMatching(/^un outil gratuit, sans inscription, qui crée une charte graphique/),
          inLanguage: 'fr',
          applicationCategory: 'DesignApplication',
          operatingSystem: 'any',
          browserRequirements: 'JavaScript',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
          isAccessibleForFree: true,
          author: { '@id': 'https://arbona.app/#robin-arbona' },
          provider: { '@id': 'https://arbona.app/#service' },
          isPartOf: { '@id': 'https://arbona.app/#site' },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'arbona', item: 'https://arbona.app/' },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'charte graphique',
              item: 'https://arbona.app/outils/charte-graphique/',
            },
          ],
        },
      ],
    });
  });
});

describe('the English page', () => {
  it('writes the English text of each element that names an entry, and no French one', () => {
    expect(english).toContain('<html lang="en">');
    expect(english).toContain('data-message="steps.name.title">the name of your brand</h2>');
    expect(english).toMatch(/alt="chosen image"[^>]*data-message-alt="sourceImage"/);
    expect(english).not.toContain('le nom de votre marque');
  });

  it('has one main heading, the name of the tool', () => {
    expect(texts(english, 'h1')).toEqual(['brand guide']);
  });

  it('says in English alone that the tool needs a script', () => {
    const noscript = /<noscript>([\s\S]*?)<\/noscript>/.exec(english)![1]!;
    expect(noscript).toContain('this tool needs javascript, which this browser keeps turned off.');
    expect(noscript).not.toContain('cet outil a besoin de javascript');
  });

  it('links to the French page, in French', () => {
    expect(english).toMatch(
      /<a class="detail link" id="language-switch" href="\/outils\/charte-graphique\/" lang="fr" hreflang="fr">français<\/a>/,
    );
  });

  it('has its title and its description', () => {
    expect(english).toContain('<title>brand guidelines from an image, free — arbona</title>');
    expect(meta(english, 'description')).toMatch(/^a free tool, with no sign-up, that makes a brand guide/);
  });

  it('names itself as canonical, both languages as alternates, and itself for any other language', () => {
    expect(english).toContain('<link rel="canonical" href="https://arbona.app/en/tools/brand-guide/" />');
    expect(english).toContain(
      '<link rel="alternate" hreflang="fr" href="https://arbona.app/outils/charte-graphique/" />',
    );
    expect(english).toContain('<link rel="alternate" hreflang="en" href="https://arbona.app/en/tools/brand-guide/" />');
    expect(english).toContain(
      '<link rel="alternate" hreflang="x-default" href="https://arbona.app/en/tools/brand-guide/" />',
    );
  });

  it('carries the tags of its link preview in English', () => {
    expect(meta(english, 'og:url')).toBe('https://arbona.app/en/tools/brand-guide/');
    expect(meta(english, 'og:title')).toBe('brand guidelines from an image, free — arbona');
    expect(meta(english, 'og:locale')).toBe('en_GB');
    expect(meta(english, 'og:locale:alternate')).toBe('fr_FR');
  });

  it('describes the tool as a web application in English, at its English address', () => {
    expect(structuredData(english)).toMatchObject({
      '@graph': [
        {
          '@type': 'WebApplication',
          '@id': 'https://arbona.app/en/tools/brand-guide/#application',
          url: 'https://arbona.app/en/tools/brand-guide/',
          name: 'brand guide',
          inLanguage: 'en',
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { name: 'arbona', item: 'https://arbona.app/' },
            { name: 'brand guide', item: 'https://arbona.app/en/tools/brand-guide/' },
          ],
        },
      ],
    });
  });
});

it('escapes the text it writes into the page', () => {
  expect(fillEntries('<p data-message="title"></p>', { title: 'a < b & "c"' })).toBe(
    '<p data-message="title">a &lt; b &amp; "c"</p>',
  );
});
