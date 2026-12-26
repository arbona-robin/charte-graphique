/**
 * What the head of every page of the site holds, in one language: the page's description, its
 * canonical address and its counterpart's, the portfolio's icons and the tags of a link preview
 * with its picture (#70, #72). The tool's pages (prefill-html.ts) and the article's
 * (src/article/article-html.ts) write theirs with it.
 */
import { PREVIEW_PICTURE } from '../explainer/examples.ts';
import { escapeMarkup } from '../markup.ts';
import { LANGUAGES, otherLanguage, type Language } from '../messages/catalogue.ts';

/** The site the pages are published on: their canonical addresses, and the identifiers the portfolio publishes, are on it. */
export const SITE = 'https://arbona.app';

/** The locale of each language, as link previews name it. */
const LOCALES: Record<Language, string> = { fr: 'fr_FR', en: 'en_GB' };

/**
 * The portfolio's icons, declared as its home page declares them: on arbona.app the tool's routes cover
 * its own addresses alone, so the portfolio answers these, on the site's own origin, which the policy's
 * img-src 'self' allows. Locally (development, `vite preview`, `wrangler dev` of dist/) they answer 404,
 * as expected: this repository holds no icon. Written here, at the root, where the build leaves them.
 */
const ICONS = [
  '<link rel="icon" href="/favicon.ico" sizes="48x48" media="(prefers-color-scheme: light)" />',
  '<link rel="icon" href="/favicon-light.png" type="image/png" media="(prefers-color-scheme: light)" />',
  '<link rel="icon" href="/favicon-dark.png" type="image/png" media="(prefers-color-scheme: dark)" />',
  '<link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
];

/** The language a search engine offers to a reader of any other language. */
const ANY_OTHER_LANGUAGE: Language = 'en';

/** What a page says of itself in its head. */
export interface PageHead {
  language: Language;
  /** The address of the page in each language, on the site. */
  addresses: Record<Language, string>;
  title: string;
  description: string;
  /** What the page is, as link previews name it. */
  type: 'website' | 'article';
  /** The link preview's picture, by its address on the site, and what it shows. */
  preview: { address: string; alt: string };
}

/** The tags of the head, one a line: all but the title, the style sheets and the scripts. */
export function headTags({ language, addresses, title, description, type, preview }: PageHead): string[] {
  const publicAddress = (of: Language) => `${SITE}${addresses[of]}`;
  return [
    `<meta name="description" content="${escapeMarkup(description)}" />`,
    `<link rel="canonical" href="${publicAddress(language)}" />`,
    ...LANGUAGES.map(
      (alternate) => `<link rel="alternate" hreflang="${alternate}" href="${publicAddress(alternate)}" />`,
    ),
    `<link rel="alternate" hreflang="x-default" href="${publicAddress(ANY_OTHER_LANGUAGE)}" />`,
    ...ICONS,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:site_name" content="arbona" />`,
    `<meta property="og:url" content="${publicAddress(language)}" />`,
    `<meta property="og:title" content="${escapeMarkup(title)}" />`,
    `<meta property="og:description" content="${escapeMarkup(description)}" />`,
    `<meta property="og:locale" content="${LOCALES[language]}" />`,
    `<meta property="og:locale:alternate" content="${LOCALES[otherLanguage(language)]}" />`,
    `<meta property="og:image" content="${SITE}${preview.address}" />`,
    `<meta property="og:image:width" content="${PREVIEW_PICTURE.width}" />`,
    `<meta property="og:image:height" content="${PREVIEW_PICTURE.height}" />`,
    `<meta property="og:image:alt" content="${escapeMarkup(preview.alt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ];
}
