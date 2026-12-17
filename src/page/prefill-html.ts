/**
 * The page as it leaves the site, before any script: every element that names an entry of the
 * catalogue gets its French text, and the head gets the page's title, a description, the tags of a
 * link preview and the description of the tool as a web application. Search engines and link
 * previews that run no script so read the page; the script then writes it again in the visitor's
 * language. index.html itself holds no text, so that the catalogue stays the one source of it.
 */
import { CATALOGUE, entryAt, type PageMessages } from '../messages/catalogue.ts';
import { escapeMarkup } from '../markup.ts';

/** The characters that would break the text of an element, as entities; a quotation mark is left as it is. */
const escapeText = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** The page as it leaves the site: its texts written in French, and its head completed. */
export function prefillHtml(html: string): string {
  return withHead(fillEntries(html, CATALOGUE.fr.page), CATALOGUE.fr.page);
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

/** The head of the page: its title, its description, a link preview, and the tool described for search engines. */
function withHead(html: string, page: PageMessages): string {
  const application = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: page.title,
    description: page.description,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'any',
    browserRequirements: 'JavaScript',
    isAccessibleForFree: true,
    inLanguage: ['fr', 'en'],
  };
  const head = [
    `<meta name="description" content="${escapeMarkup(page.description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapeMarkup(page.title)}" />`,
    `<meta property="og:description" content="${escapeMarkup(page.description)}" />`,
    `<meta property="og:locale" content="fr_FR" />`,
    `<meta property="og:locale:alternate" content="en_GB" />`,
    `<script type="application/ld+json">${JSON.stringify(application).replaceAll('<', '\\u003c')}</script>`,
  ].join('\n    ');
  return html.replace(/<title>[^<]*<\/title>/, `<title>${escapeText(page.title)}</title>\n    ${head}`);
}
