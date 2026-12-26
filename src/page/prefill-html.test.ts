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
    expect(texts(french, 'h1')).toEqual(['générateur de charte graphique']);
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
    expect(meta(french, 'description')).toBe(
      'créez votre charte graphique gratuite à partir d’une image\u00a0: palette, typographie et logo, en pdf et css. sans inscription, l’image reste dans votre navigateur.',
    );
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

  it('carries the tags of its link preview', () => {
    expect(meta(french, 'og:type')).toBe('website');
    expect(meta(french, 'og:site_name')).toBe('arbona');
    expect(meta(french, 'og:url')).toBe('https://arbona.app/outils/charte-graphique/');
    expect(meta(french, 'og:title')).toBe('générateur de charte graphique à partir d’une image — arbona');
    expect(meta(french, 'og:description')).toBe(
      'créez votre charte graphique gratuite à partir d’une image\u00a0: palette, typographie et logo, en pdf et css. sans inscription, l’image reste dans votre navigateur.',
    );
    expect(meta(french, 'og:locale')).toBe('fr_FR');
    expect(meta(french, 'og:locale:alternate')).toBe('en_GB');
    expect(meta(french, 'og:image')).toBe('https://arbona.app/src/explainer/pictures/preview-fr.jpg');
    expect(meta(french, 'og:image:width')).toBe('1200');
    expect(meta(french, 'og:image:height')).toBe('630');
    expect(meta(french, 'og:image:alt')).toMatch(/^la charte graphique de l’image d’exemple/);
    expect(meta(french, 'twitter:card')).toBe('summary_large_image');
  });

  it('describes the tool as a free web application in French, tied to the identifiers the portfolio publishes', () => {
    expect(structuredData(french)).toEqual({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebApplication',
          '@id': 'https://arbona.app/outils/charte-graphique/#application',
          url: 'https://arbona.app/outils/charte-graphique/',
          name: 'générateur de charte graphique',
          description:
            'créez votre charte graphique gratuite à partir d’une image\u00a0: palette, typographie et logo, en pdf et css. sans inscription, l’image reste dans votre navigateur.',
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
              name: 'générateur de charte graphique',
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
    expect(texts(english, 'h1')).toEqual(['brand guide generator']);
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
    expect(meta(english, 'description')).toBe(
      'free brand guidelines from an image: palette, typography and logo, as pdf and css. no sign-up, and your image stays in your browser.',
    );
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
    expect(meta(english, 'og:image')).toBe('https://arbona.app/src/explainer/pictures/preview-en.jpg');
    expect(meta(english, 'og:image:alt')).toMatch(/^the brand guide of the example image/);
    expect(meta(english, 'twitter:card')).toBe('summary_large_image');
  });

  it('describes the tool as a web application in English, at its English address', () => {
    expect(structuredData(english)).toMatchObject({
      '@graph': [
        {
          '@type': 'WebApplication',
          '@id': 'https://arbona.app/en/tools/brand-guide/#application',
          url: 'https://arbona.app/en/tools/brand-guide/',
          name: 'brand guide generator',
          inLanguage: 'en',
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { name: 'arbona', item: 'https://arbona.app/' },
            { name: 'brand guide generator', item: 'https://arbona.app/en/tools/brand-guide/' },
          ],
        },
      ],
    });
  });
});

/** The explainer of a page, as written before any script. */
const explainerOf = (html: string) =>
  /<section class="explainer"[\s\S]*?<\/section>\s*<arbona-dashboard|<section class="explainer"[\s\S]*$/.exec(html)![0];
/** The words a reader reads in a piece of markup: its text, without tags or comments. */
const wordsIn = (html: string) =>
  html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ')
    .split(/[\s\u00a0]+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word));
/** Each image of the explainer, its attributes by name. */
const picturesOf = (html: string) =>
  [...explainerOf(html).matchAll(/<img\b([^>]*)>/g)].map(
    ([, attributes]) =>
      new Map([...attributes!.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, name, value]) => [name!, value!])),
  );

describe.each([
  {
    language: 'French',
    html: french,
    headings: [
      'h2 une charte graphique à partir d’une image',
      'h2 comment l’image devient une charte',
      'h2 pourquoi un petit modèle plutôt qu’un LLM',
      'h2 trois exemples de charte graphique',
      'h3 Arbona Robin',
      'h3 Minuit',
      'h3 Mariner 10',
      'h2 votre image reste dans votre navigateur',
      'h2 ce que l’outil ne sait pas',
      'h2 quelques questions',
      'h3 pourquoi faut-il télécharger quelque chose\u00a0?',
      'h3 puis-je utiliser cette charte pour un projet commercial\u00a0?',
      'h3 quelles typographies peut-elle contenir\u00a0?',
      'h3 l’outil marche-t-il sur un téléphone\u00a0?',
      'h2 qui l’a fait',
    ],
    /** What the ticket asks the explainer to answer, each by words of its answer. */
    answers: {
      free: 'L’outil est gratuit et ne demande aucune inscription.',
      logo: 'Vous n’avez pas besoin d’en avoir déjà un.',
      typefaces: 'Dix familles libres, Atkinson\u00a0Hyperlegible\u00a0Next',
      licences: 'les typographies sous SIL Open Font License',
      commercial: 'ces licences permettent un usage commercial',
      download: 'l’outil a besoin du modèle, qui pèse 9\u00a0Mo, et du moteur qui l’exécute, 14,7\u00a0Mo.',
      offline:
        'Une fois le modèle téléchargé, coupez votre connexion et donnez une autre image, l’outil marche encore.',
      phone: 'Oui. Pour lire la charte, préférez le PDF.',
    },
    sourceCode:
      'et le <a class="link" href="https://github.com/arbona-robin/charte-graphique">code source</a> est public.',
    link: 'ce que fait l’outil',
    contact: 'mailto:contact@arbona.app?subject=G%C3%A9n%C3%A9rateur%20de%20charte%20graphique',
    portfolio: 'voir ses réalisations',
    article:
      'L’article <a class="link" href="/outils/charte-graphique/faut-il-integrer-un-llm/">Faut-il intégrer un LLM à votre outil\u00a0?</a> raconte comment cet outil a été fait.',
    pictureLanguage: 'fr',
    sizes: 'du modèle, qui pèse 9\u00a0Mo, et du moteur qui l’exécute, 14,7\u00a0Mo.',
  },
  {
    language: 'English',
    html: english,
    headings: [
      'h2 a brand guide from an image',
      'h2 how the image becomes a brand guide',
      'h2 why a small model rather than an LLM',
      'h2 three brand guide examples',
      'h3 Arbona Robin',
      'h3 Minuit',
      'h3 Mariner 10',
      'h2 your image stays in your browser',
      'h2 what the tool does not know',
      'h2 a few questions',
      'h3 why do I have to download something?',
      'h3 can I use this brand guide for a commercial project?',
      'h3 which typefaces can it use?',
      'h3 does the tool work on a phone?',
      'h2 who made it',
    ],
    answers: {
      free: 'The tool is free and asks for no sign-up.',
      logo: 'You do not need to have one already.',
      typefaces: 'Ten free families, Atkinson\u00a0Hyperlegible\u00a0Next',
      licences: 'the typefaces under the SIL Open Font License',
      commercial: 'these licences allow commercial use',
      download: 'the tool needs the model, which weighs 9\u00a0MB, and the engine that runs it, 14.7\u00a0MB.',
      offline: 'Once the model is downloaded, turn off your connection and give another image, the tool still works.',
      phone: 'Yes. To read the brand guide, use the PDF.',
    },
    sourceCode:
      'and the <a class="link" href="https://github.com/arbona-robin/charte-graphique">source code</a> is public.',
    link: 'what this tool does',
    contact: 'mailto:contact@arbona.app?subject=Brand%20guide%20generator',
    portfolio: 'see the portfolio (in French)',
    article:
      'The article <a class="link" href="/en/tools/brand-guide/should-you-integrate-an-llm/">Should you integrate an LLM into your tool?</a> tells how this tool was made.',
    pictureLanguage: 'en',
    sizes: 'the model, which weighs 9\u00a0MB, and the engine that runs it, 14.7\u00a0MB.',
  },
])(
  'the explainer of the $language page, before any script',
  ({ html, headings, answers, sourceCode, link, contact, portfolio, article, pictureLanguage, sizes }) => {
    it('stands under the tool, its sections and questions under headings one level down at a time', () => {
      const explainer = explainerOf(html);
      expect(html.indexOf('<section class="explainer"')).toBeGreaterThan(html.indexOf('</main>'));
      expect(
        [...explainer.matchAll(/<(h[1-6])\b[^>]*>([^<]*)<\/\1>/g)].map(([, tag, text]) => `${tag} ${text}`),
      ).toEqual(headings);
      expect(explainer).not.toContain('hidden');
    });

    it('answers what the ticket asks: free, a logo, typefaces and licences, commercial use, the download, offline, a phone', () => {
      const explainer = explainerOf(html);
      for (const [question, words] of Object.entries(answers)) expect(explainer, question).toContain(words);
    });

    it('links to the source code where it says the code is public', () => {
      expect(explainerOf(html)).toContain(sourceCode);
    });

    it('holds from 600 to 1,000 words', () => {
      const words = wordsIn(explainerOf(html)).length;
      expect(words).toBeGreaterThanOrEqual(600);
      expect(words).toBeLessThanOrEqual(1000);
    });

    it('is announced on the first screen by a real link to it', () => {
      expect(html).toMatch(new RegExp(`<a class="link" id="explainer-link" href="#explainer"[^>]*>${link}</a>`));
      expect(explainerOf(html)).toMatch(new RegExp(`<section class="explainer" id="explainer" aria-label="${link}"`));
    });

    it('shows each example’s source image and the six sheet pages of its brand guide in this language, sized, described, and fetched only when near', () => {
      const pictures = picturesOf(html);
      expect(pictures.map((picture) => picture.get('src'))).toEqual(
        ['popova', 'minuit', 'mariner'].flatMap((example) => [
          `/src/explainer/pictures/${example}-source.webp`,
          ...['cover', 'logo', 'palette', 'typography', 'type-and-spacing', 'spacing-and-corners'].map(
            (page) => `/src/explainer/pictures/${example}-${page}-${pictureLanguage}.webp`,
          ),
        ]),
      );
      for (const picture of pictures) {
        expect(Number(picture.get('width'))).toBeGreaterThan(0);
        expect(Number(picture.get('height'))).toBeGreaterThan(0);
        expect(picture.get('loading')).toBe('lazy');
        expect(picture.get('decoding')).toBe('async');
        expect(picture.get('alt')!.length).toBeGreaterThan(20);
      }
      expect(new Set(pictures.map((picture) => picture.get('alt'))).size).toBe(pictures.length);
    });

    it('ends with the author, a contact naming the tool kept from the host’s rewriting, and the links to the code, the licences and the legal notice', () => {
      const explainer = explainerOf(html);
      expect(explainer).toMatch(
        new RegExp(`<a class="link" href="https://arbona.app/">${portfolio.replace(/[()]/g, '\\$&')}</a>`),
      );
      expect(explainer).toContain(`<!--email_off--><a class="link" href="${contact}">`);
      expect(explainer).toMatch(/<a class="link" href="mailto:[^"]*">[^<]*<\/a><!--\/email_off-->/);
      expect(explainer).toContain('href="https://github.com/arbona-robin/charte-graphique"');
      expect(explainer).toContain('href="/outils/charte-graphique/licences.txt"');
      expect(explainer).toContain('href="https://arbona.app/mentions-legales/"');
    });

    it('leads, in its last sentence, to the article of this language on how the tool was made', () => {
      const paragraphs = explainerOf(html).match(/<p\b[^>]*>.*?<\/p>/g)!;
      expect(paragraphs.at(-1)).toContain(article);
    });

    it('gives the sizes of the download', () => {
      expect(explainerOf(html)).toContain(sizes);
    });
  },
);

it.each([
  ['French', french],
  ['English', english],
])('declares on the %s page the portfolio’s icons, at the root of the site', (_, html) => {
  expect(html).toContain('<link rel="icon" href="/favicon.ico" sizes="48x48" media="(prefers-color-scheme: light)" />');
  expect(html).toContain(
    '<link rel="icon" href="/favicon-light.png" type="image/png" media="(prefers-color-scheme: light)" />',
  );
  expect(html).toContain(
    '<link rel="icon" href="/favicon-dark.png" type="image/png" media="(prefers-color-scheme: dark)" />',
  );
  expect(html).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png" />');
});

it.each([
  ['French', french],
  ['English', english],
])('keeps the %s description within 160 characters, near where a search engine cuts it', (_, html) => {
  expect([...meta(html, 'description')!].length).toBeLessThanOrEqual(160);
});

it('writes the pictures at the addresses the build gives them', () => {
  const built = prefillHtml(page, 'en', (file) => `/outils/charte-graphique/assets/${file.split('/').at(-1)}`);
  expect(built).toContain('src="/outils/charte-graphique/assets/popova-cover-en.webp"');
  expect(meta(built, 'og:image')).toBe('https://arbona.app/outils/charte-graphique/assets/preview-en.jpg');
});

it('escapes the text it writes into the page', () => {
  expect(fillEntries('<p data-message="title"></p>', { title: 'a < b & "c"' })).toBe(
    '<p data-message="title">a &lt; b &amp; "c"</p>',
  );
});
