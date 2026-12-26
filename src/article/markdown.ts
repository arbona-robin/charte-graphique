/**
 * The article's Markdown converted to markup (#75, ADR 0022), by marked, at build time: nothing of the
 * library reaches the visitor. Around the plain conversion, what the article needs: a line
 * "[image : …]" becomes the figure it names, a link to a PDF of the trial leads where the site serves
 * it, the table scrolls sideways in a block of its own, and the credits are set as notes. Whatever it
 * cannot place stops the build, so that no figure or link is lost in silence.
 */
import { Marked, Renderer } from 'marked';
import type { PictureAddress } from '../explainer/explainer.ts';
import { escapeMarkup } from '../markup.ts';
import type { Language } from '../messages/catalogue.ts';
import { pdfAddress } from './addresses.ts';
import { figureHtml } from './figures.ts';
import { ARTICLE_WORDS, type Figure } from './words.ts';

/** A paragraph that stands for a figure: "[image : …]" in French, "[image: …]" in English. */
const FIGURE_LINE = /^\[image\s*:\s*(.+)\]$/;

/** French text with the no-break spaces its punctuation asks for, as the message catalogue writes them. */
const withFrenchSpaces = (text: string) => text.replace(/ (?=[:;?!»])/g, '\u00a0').replace(/« /g, '«\u00a0');

/** The article's title and its markup, from its Markdown, with the figures' pictures at the addresses given. */
export function articleBody(
  markdown: string,
  language: Language,
  pictureAt: PictureAddress,
): { title: string; html: string } {
  const words = ARTICLE_WORDS[language];
  const shown: Figure[] = [];
  const marked = new Marked({
    renderer: {
      paragraph({ text, tokens }) {
        const line = FIGURE_LINE.exec(text)?.[1];
        if (line === undefined) return `<p>${this.parser.parseInline(tokens)}</p>\n`;
        const figure = (Object.keys(words.figureLines) as Figure[]).find((name) => words.figureLines[name] === line);
        if (!figure) throw new Error(`The article (${language}) names a figure there is none of: ${line}`);
        shown.push(figure);
        return figureHtml(figure, language, pictureAt);
      },
      link({ href, tokens }) {
        const address = /^https:\/\//.test(href) ? href : pdfAddress(href);
        if (!address) throw new Error(`The article (${language}) links to ${href}, which the site does not serve`);
        return `<a class="link" href="${escapeMarkup(address)}">${this.parser.parseInline(tokens)}</a>`;
      },
      table(token) {
        const table = Renderer.prototype.table.call(this, token);
        return `<div class="article-table" role="region" aria-label="${escapeMarkup(words.tableLabel)}" tabindex="0">${table}</div>\n`;
      },
    },
  });

  const tokens = marked.lexer(language === 'fr' ? withFrenchSpaces(markdown) : markdown);
  const headings = tokens.flatMap((token, at) =>
    token.type === 'heading' ? [{ at, depth: token.depth as number, text: token.text as string }] : [],
  );
  const titles = headings.filter(({ depth }) => depth === 1);
  if (titles.length !== 1) throw new Error(`The article (${language}) has ${titles.length} titles, not one`);
  const credits = headings.find(({ depth, text }) => depth === 2 && text === words.creditsHeading);
  if (!credits) throw new Error(`The article (${language}) has no section "${words.creditsHeading}"`);

  const html =
    marked.parser(tokens.slice(0, credits.at)) +
    `<section class="article-notes">${marked.parser(tokens.slice(credits.at))}</section>\n`;
  for (const figure of Object.keys(words.figureLines) as Figure[]) {
    const times = shown.filter((name) => name === figure).length;
    if (times !== 1) throw new Error(`The article (${language}) shows the figure "${figure}" ${times} times, not once`);
  }
  // A figure's line is a paragraph of its own: anywhere else it would be read as text.
  if (html.includes('[image')) throw new Error(`The article (${language}) has an "[image" left in its text`);
  return { title: titles[0]!.text, html };
}
