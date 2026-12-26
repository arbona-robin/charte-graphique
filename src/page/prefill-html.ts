/**
 * The page as it leaves the site, before any script, in one language (#70, ADR 0019): every element
 * that names an entry of the catalogue gets its text in that language, the link to the other language
 * gets the other page's address, and the head gets the page's title, a description, its canonical
 * address and its counterpart's, the tags of a link preview with its picture and the description of
 * the tool as a web application, and the explainer is written under the tool (#72). Search engines,
 * link previews and readers that run no script so read each page in its own language. index.html
 * itself holds no text, so that the catalogue stays the one source of it.
 */
import { previewPicture } from '../explainer/examples.ts';
import { explainerHtml, type PictureAddress } from '../explainer/explainer.ts';
import { CATALOGUE, entryAt, otherLanguage, type Language } from '../messages/catalogue.ts';
import { escapeMarkup } from '../markup.ts';
import { headTags, SITE } from './page-head.ts';

/** The characters that would break the text of an element, as entities; a quotation mark is left as it is. */
const escapeText = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/**
 * Where a picture of the explainer is served, by default: at its file's own path, as the development
 * server and the tests serve it. The build passes the address it gave the file (vite.config.ts).
 */
const AT_ITS_PATH: PictureAddress = (file) => `/${file}`;

/**
 * The page as it leaves the site at the address of a language: its texts, its explainer and its head
 * written in that language.
 */
export function prefillHtml(html: string, language: Language, pictureAt: PictureAddress = AT_ITS_PATH): string {
  const filled = fillEntries(html, CATALOGUE[language].page)
    .replace(/<html lang="[^"]*">/, `<html lang="${language}">`)
    .replace(/(<a\b[^>]*\bid="language-switch")([^>]*)><\/a>/, (_whole, open: string, rest: string) => {
      const other = otherLanguage(language);
      const { address, languageName } = CATALOGUE[other];
      return `${open}${rest} href="${address}" lang="${other}" hreflang="${other}">${escapeText(languageName)}</a>`;
    })
    .replace(
      '<section class="explainer" id="explainer"></section>',
      () =>
        `<section class="explainer" id="explainer" aria-label="${escapeMarkup(CATALOGUE[language].page.explainer.link)}"` +
        ` data-language="${language}">${explainerHtml(language, pictureAt)}</section>`,
    );
  return withHead(filled, language, pictureAt);
}

/** The page with the text of every element that names an entry written in, from the given entries. */
export function fillEntries(html: string, entries: unknown): string {
  return (
    html
      // An empty element naming an entry gets its text.
      .replace(
        /(<([a-z0-9]+)\b[^>]*\bdata-message="([^"]+)"[^>]*>)(<\/\2>)/g,
        (whole, open: string, _tag, path: string, close: string) => {
          const text = entryAt(entries, path);
          return text === undefined ? whole : `${open}${escapeText(text)}${close}`;
        },
      )
      // An image naming the entry of its alternative text gets it.
      .replace(/alt=""([^>]*\bdata-message-alt="([^"]+)")/g, (whole, rest: string, path: string) => {
        const text = entryAt(entries, path);
        return text === undefined ? whole : `alt="${escapeMarkup(text)}"${rest}`;
      })
  );
}

/**
 * The head of the page: its title, what the head of every page of the site holds (page-head.ts), and
 * the tool described for search engines as a free web application in this one language, tied to the
 * author, the business and the site the portfolio describes.
 */
function withHead(html: string, language: Language, pictureAt: PictureAddress): string {
  const page = CATALOGUE[language].page;
  const addresses = { fr: CATALOGUE.fr.address, en: CATALOGUE.en.address };
  const url = `${SITE}${addresses[language]}`;
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${url}#application`,
        url,
        name: page.toolName,
        description: page.description,
        inLanguage: language,
        applicationCategory: 'DesignApplication',
        operatingSystem: 'any',
        browserRequirements: 'JavaScript',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
        isAccessibleForFree: true,
        author: { '@id': `${SITE}/#robin-arbona` },
        provider: { '@id': `${SITE}/#service` },
        isPartOf: { '@id': `${SITE}/#site` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'arbona', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: page.toolName, item: url },
        ],
      },
    ],
  };
  const head = [
    ...headTags({
      language,
      addresses,
      title: page.title,
      description: page.description,
      type: 'website',
      preview: { address: pictureAt(previewPicture(language)), alt: page.previewAlt },
    }),
    `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`,
  ].join('\n    ');
  return html.replace(/<title>[^<]*<\/title>/, `<title>${escapeText(page.title)}</title>\n    ${head}`);
}
