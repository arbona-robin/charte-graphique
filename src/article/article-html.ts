/**
 * The article's page (#75, ADR 0022), whole, in one language: static markup with no script, its head
 * as every page's of the site (src/page/page-head.ts), and at its top the wordmark, the link back to
 * the tool and the link to the article in the other language. Its look is article.css.
 */
import { previewPicture } from '../explainer/examples.ts';
import type { PictureAddress } from '../explainer/explainer.ts';
import { escapeMarkup } from '../markup.ts';
import { CATALOGUE, otherLanguage, type Language } from '../messages/catalogue.ts';
import { headTags, SITE } from '../page/page-head.ts';
import { ARTICLE_ADDRESSES } from './addresses.ts';
import { articleBody } from './markdown.ts';
import { ARTICLE_WORDS } from './words.ts';

/** The style sheet of the page, from the root of the repository. */
export const ARTICLE_STYLE = 'src/article/article.css';

/** The page of the article, from its Markdown, its pictures and its style sheet at the addresses given for their files. */
export function articleHtml(markdown: string, language: Language, addressOf: PictureAddress): string {
  const { title, html } = articleBody(markdown, language, addressOf);
  const { address: tool, page } = CATALOGUE[language];
  const other = otherLanguage(language);
  const pageTitle = `${title} — arbona`;
  const head = headTags({
    language,
    addresses: ARTICLE_ADDRESSES,
    title: pageTitle,
    description: ARTICLE_WORDS[language].description,
    type: 'article',
    // The tool's own link preview: the brand guide of the painting the article's trial uses.
    preview: { address: addressOf(previewPicture(language)), alt: page.previewAlt },
  });
  return `<!doctype html>
<html lang="${language}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeMarkup(pageTitle)}</title>
    ${head.join('\n    ')}
    <link rel="stylesheet" href="${escapeMarkup(addressOf(ARTICLE_STYLE))}" />
  </head>
  <body>
    <header class="article-header">
      <p class="article-place"><a class="wordmark" href="${SITE}/">arbona</a> / <a class="link" href="${tool}">${escapeMarkup(page.toolName)}</a></p>
      <a class="detail link" href="${ARTICLE_ADDRESSES[other]}" lang="${other}" hreflang="${other}">${escapeMarkup(CATALOGUE[other].languageName)}</a>
    </header>
    <main class="article">
${html}    </main>
  </body>
</html>
`;
}
