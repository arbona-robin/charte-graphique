/**
 * The article as it leaves the site (#75): its Markdown converted, its three figures drawn, its links
 * to the PDFs of the trial resolved, and the head of its page in each language.
 */
import { describe, expect, it } from 'vitest';
import english from './en.md?raw';
import french from './fr.md?raw';
import { articleHtml } from './article-html.ts';
import { articleBody } from './markdown.ts';

/** The three figure lines, which every article holds, for the small examples below. */
const FIGURES =
  '\n\n[image : les 27 images de référence placées par le modèle sur deux axes]' +
  "\n\n[image : le tableau donné à l'outil et au LLM]" +
  "\n\n[image : la charte de l'outil et les deux chartes du LLM, page à page]\n";
const CREDITS = '\n\n## crédits\n\n- **Le modèle.** TinyCLIP.\n';

/** A small French article converted, its figures and credits after the text given. */
const converted = (markdown: string, after = FIGURES + CREDITS) =>
  articleBody(`# un titre\n\n${markdown}${after}`, 'fr', (file) => `/${file}`);

describe('the conversion of the article', () => {
  it('keeps the headings as written, in lower case, the first one alone at the first level', () => {
    const { title, html } = converted('## le besoin\n\nUne entreprise.');
    expect(title).toBe('un titre');
    expect(html).toContain('<h1>un titre</h1>');
    expect(html).toContain('<h2>le besoin</h2>');
    expect(html.match(/<h1/g)).toHaveLength(1);
  });

  it('keeps French punctuation on the line of the word it follows', () => {
    expect(converted('Est-ce « la bonne » solution ? Oui : ici.').html).toContain(
      '<p>Est-ce «\u00a0la bonne\u00a0» solution\u00a0? Oui\u00a0: ici.</p>',
    );
  });

  it('puts the table in a block of its own that scrolls sideways, by the keyboard too', () => {
    const { html } = converted("| | l'outil |\n| --- | --- |\n| le coût | rien |");
    expect(html).toMatch(
      /<div class="article-table" role="region" aria-label="[^"]+" tabindex="0"><table>[\s\S]*<td>le coût<\/td>\s*<td>rien<\/td>[\s\S]*<\/table>\s*<\/div>/,
    );
  });

  it('sets the credits apart, as the notes at the end', () => {
    const { html } = converted('Une entreprise.');
    expect(html).toMatch(/<section class="article-notes">\s*<h2>crédits<\/h2>[\s\S]*TinyCLIP\.[\s\S]*<\/section>\s*$/);
  });

  it('underlines its links, those to another site as written', () => {
    expect(converted('Un [script](https://example.com/a.py) court.').html).toContain(
      '<a class="link" href="https://example.com/a.py">script</a>',
    );
  });

  it('leads to the PDFs of the trial beside the French article', () => {
    expect(converted('[celle](charte-outil.pdf)').html).toContain(
      'href="/outils/charte-graphique/faut-il-integrer-un-llm/charte-outil.pdf"',
    );
  });

  it.each([
    ['a figure it does not know', '[image : un chat]', undefined, /un chat/],
    ['a figure written inside a sentence', 'Voici [image : un chat] assis.', undefined, /\[image/],
    ['a figure left out', '', CREDITS, /figure/],
    ['a figure shown twice', "[image : le tableau donné à l'outil et au LLM]", undefined, /figure/],
    ['a file it does not serve', '[celle](essai/charte.pdf)', undefined, /essai\/charte\.pdf/],
    ['credits it cannot find', '', FIGURES, /crédits/],
  ])('stops the build on %s', (_, markdown, after, message) => {
    expect(() => converted(markdown, after)).toThrow(message);
  });
});

/** The content of the meta tag with a name or property, as written in the page. */
const meta = (html: string, key: string) =>
  new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`).exec(html)?.[1];

/** The address of an article on the site. */
const FRENCH = 'https://arbona.app/outils/charte-graphique/faut-il-integrer-un-llm/';
const ENGLISH = 'https://arbona.app/en/tools/brand-guide/should-you-integrate-an-llm/';

describe.each([
  {
    name: 'French',
    language: 'fr' as const,
    markdown: french,
    address: FRENCH,
    title: 'faut-il intégrer un LLM à votre outil\u00a0?',
    tool: '/outils/charte-graphique/',
    toolName: 'générateur de charte graphique',
    other: '<a class="detail link" href="/en/tools/brand-guide/should-you-integrate-an-llm/" lang="en" hreflang="en">',
    locale: 'fr_FR',
    poles: ['moderne', 'calme', 'énergique', 'classique'],
    painting: 'Lioubov Popova, 1916, domaine public.',
    labels: ["l'outil", 'le LLM, premier lancement', 'le LLM, second lancement'],
    lastPage: 'le LLM, second lancement, page 6 sur 6',
    credits: 'crédits',
  },
  {
    name: 'English',
    language: 'en' as const,
    markdown: english,
    address: ENGLISH,
    title: 'should you integrate an LLM into your tool?',
    tool: '/en/tools/brand-guide/',
    toolName: 'brand guide generator',
    other: '<a class="detail link" href="/outils/charte-graphique/faut-il-integrer-un-llm/" lang="fr" hreflang="fr">',
    locale: 'en_GB',
    poles: ['modern', 'calm', 'energetic', 'classic'],
    painting: 'Lyubov Popova, 1916, public domain.',
    labels: ['the tool', 'the LLM, first run', 'the LLM, second run'],
    lastPage: 'the LLM, second run, page 6 of 6',
    credits: 'credits',
  },
])('the $name article', (expected) => {
  const html = articleHtml(expected.markdown, expected.language, (file) => `/${file}`);
  const figures = html.match(/<figure[\s\S]*?<\/figure>/g)!;
  /** The pictures of a piece of markup, each by its attributes. */
  const pictures = (markup: string) =>
    [...markup.matchAll(/<img\b([^>]*)>/g)].map(
      ([, attributes]) =>
        new Map([...attributes!.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key!, value!])),
    );

  it('is a page of its language, with its title as its one main heading', () => {
    expect(html).toMatch(new RegExp(`^<!doctype html>\\s*<html lang="${expected.language}">`));
    expect([...html.matchAll(/<h1>([^<]*)<\/h1>/g)].map(([, text]) => text)).toEqual([expected.title]);
    expect(html).toContain(`<title>${expected.title} — arbona</title>`);
  });

  it('names itself as canonical, both articles as alternates, and English for any other language', () => {
    expect(html).toContain(`<link rel="canonical" href="${expected.address}" />`);
    expect(html).toContain(`<link rel="alternate" hreflang="fr" href="${FRENCH}" />`);
    expect(html).toContain(`<link rel="alternate" hreflang="en" href="${ENGLISH}" />`);
    expect(html).toContain(`<link rel="alternate" hreflang="x-default" href="${ENGLISH}" />`);
    expect(html).not.toMatch(/noindex/);
  });

  it('has a description a search engine shows whole, and the tags of its link preview', () => {
    const description = meta(html, 'description')!;
    expect(description.length).toBeGreaterThan(80);
    expect([...description].length).toBeLessThanOrEqual(160);
    expect(meta(html, 'og:type')).toBe('article');
    expect(meta(html, 'og:url')).toBe(expected.address);
    expect(meta(html, 'og:title')).toBe(`${expected.title} — arbona`);
    expect(meta(html, 'og:locale')).toBe(expected.locale);
    expect(meta(html, 'og:image')).toBe(`https://arbona.app/src/explainer/pictures/preview-${expected.language}.jpg`);
  });

  it('holds no script, and loads nothing from another site', () => {
    expect(html).not.toMatch(/<script|<iframe|\son\w+="/);
    for (const [, address] of html.matchAll(/\ssrc="([^"]*)"/g)) expect(address).toMatch(/^\/[^/]/);
    expect(html).toContain('<link rel="stylesheet" href="/src/article/article.css" />');
  });

  it('leads back to the tool from its top, and to the article in the other language', () => {
    const header = /<header[\s\S]*?<\/header>/.exec(html)![0];
    expect(header).toContain('<a class="wordmark" href="https://arbona.app/">arbona</a>');
    expect(header).toContain(`<a class="link" href="${expected.tool}">${expected.toolName}</a>`);
    expect(header).toContain(expected.other);
  });

  it('shows the 27 reference images between the four poles, each named by its title and its maker', () => {
    const shown = pictures(figures[0]!);
    expect(shown).toHaveLength(27);
    expect([...figures[0]!.matchAll(/<p class="article-pole[^"]*">([^<]*)<\/p>/g)].map(([, pole]) => pole)).toEqual(
      expected.poles,
    );
    expect(shown.map((picture) => picture.get('alt'))).toContain('At the Seaside, William Merritt Chase');
    // In the middle from calm to energetic, 18 ranks out of 26 down from the most modern: 69.23 % as the preview had it.
    expect(figures[0]).toMatch(
      /style="left: 50%; top: 69\.23%"[^>]*><img src="[^"]*reference-chase-at-the-seaside\.webp"/,
    );
    expect(figures[0]).toContain('<figcaption>');
  });

  it('shows the painting of the trial, credited', () => {
    expect(pictures(figures[1]!).map((picture) => picture.get('src'))).toEqual([
      '/src/explainer/pictures/popova-source.webp',
    ]);
    expect(figures[1]).toContain(expected.painting);
  });

  it('shows the six pages of each of the three brand guides, under the name of who made it', () => {
    const shown = pictures(figures[2]!);
    expect(shown.map((picture) => picture.get('src'))).toEqual(
      ['tool', 'llm-run-1', 'llm-run-2'].flatMap((guide) =>
        [1, 2, 3, 4, 5, 6].map((page) => `/src/article/pictures/${guide}-${page}.webp`),
      ),
    );
    expect([...figures[2]!.matchAll(/<p class="article-label">([^<]*)<\/p>/g)].map(([, label]) => label)).toEqual(
      expected.labels,
    );
    expect(shown.at(-1)!.get('alt')).toBe(expected.lastPage);
  });

  it('sizes every picture, so that the text does not move as they come', () => {
    for (const picture of pictures(html)) {
      expect(Number(picture.get('width'))).toBeGreaterThan(0);
      expect(Number(picture.get('height'))).toBeGreaterThan(0);
    }
  });

  it('links to the three PDFs of the trial, at the same addresses in both languages', () => {
    expect([...html.matchAll(/href="([^"]*\.pdf)"/g)].map(([, address]) => address)).toEqual([
      '/outils/charte-graphique/faut-il-integrer-un-llm/charte-outil.pdf',
      '/outils/charte-graphique/faut-il-integrer-un-llm/charte-llm-1.pdf',
      '/outils/charte-graphique/faut-il-integrer-un-llm/charte-llm-2.pdf',
    ]);
  });

  it('holds the table of the trial and ends with the credits', () => {
    expect(html.match(/<table>/g)).toHaveLength(1);
    expect(html).toContain(`<section class="article-notes"><h2>${expected.credits}</h2>`);
    expect(html).not.toContain('[image');
  });
});
