/**
 * The page as it leaves the site, before any script: every element that names an entry of the
 * catalogue gets its French text, and the head gets the page's title, a description, the tags of a
 * link preview and the description of the tool as a web application. Search engines and link
 * previews that run no script so read the page; the script then writes it again in the visitor's
 * language. index.html itself holds no text, so that the catalogue stays the one source of it.
 */
import { CATALOGUE, type PageMessages } from '../messages/catalogue.ts';

/** The characters that would break the markup, as entities. */
const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const escapeAttribute = (text: string) => escape(text).replaceAll('"', '&quot;');

/** The text of an entry at a path such as "steps.name.title", when the entry is text. */
function entryAt(entries: unknown, path: string): string | undefined {
  const entry = path
    .split('.')
    .reduce<unknown>((holder, key) => (holder as Record<string, unknown> | undefined)?.[key], entries);
  return typeof entry === 'string' ? entry : undefined;
}

/** The page with its texts written in, from the given entries: the French page by default. */
export function prefillHtml(html: string, entries: unknown = CATALOGUE.fr.page): string {
  const written = html
    // An empty element naming an entry gets its text.
    .replace(
      /(<([a-z0-9]+)\b[^>]*\bdata-message="([^"]+)"[^>]*>)(<\/\2>)/g,
      (whole, open: string, _tag, path: string, close: string) => {
        const text = entryAt(entries, path);
        return text === undefined ? whole : `${open}${escape(text)}${close}`;
      },
    )
    // An image naming the entry of its alternative text gets it.
    .replace(/alt=""([^>]*\bdata-message-alt="([^"]+)")/g, (whole, rest: string, path: string) => {
      const text = entryAt(entries, path);
      return text === undefined ? whole : `alt="${escapeAttribute(text)}"${rest}`;
    });
  return entries === CATALOGUE.fr.page ? withHead(written, CATALOGUE.fr.page) : written;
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
    `<meta name="description" content="${escapeAttribute(page.description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapeAttribute(page.title)}" />`,
    `<meta property="og:description" content="${escapeAttribute(page.description)}" />`,
    `<meta property="og:locale" content="fr_FR" />`,
    `<meta property="og:locale:alternate" content="en_GB" />`,
    `<script type="application/ld+json">${JSON.stringify(application).replaceAll('<', '\\u003c')}</script>`,
  ].join('\n    ');
  return html.replace(/<title>[^<]*<\/title>/, `<title>${escape(page.title)}</title>\n    ${head}`);
}
