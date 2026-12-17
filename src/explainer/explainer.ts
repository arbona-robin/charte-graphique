/**
 * The explainer (#72, ADR 0021): the text under the tool at the name step, in one language, as
 * markup. What a brand guide holds, how it is made, three examples beside their source images,
 * how to check that the image stays in the browser, the limits, a few questions, and who made it.
 * Every word comes from the message catalogue; which picture goes where, from examples.ts. The
 * page before any script holds it (prefill-html.ts), and the page's script writes it again after a
 * switch of language in place, so that its words and its pictures change together.
 *
 * Its layout, chosen by the author ("en regard"): each section's title in the left quarter, its text
 * in the right three quarters; each example's source image, name, description and credit on the
 * left, four of its sheet pages two by two on the right (page.css).
 */
import { CATALOGUE, type Language } from '../messages/catalogue.ts';
import { escapeMarkup } from '../markup.ts';
import { EXAMPLES, PAGE_PICTURE, pagePicture, SHOWN_PAGES, sourcePicture, type Example } from './examples.ts';

/** Where the explainer's links lead: the same from both pages. The licences are those of the built site, at the French address. */
const LINKS = {
  portfolio: 'https://arbona.app/',
  sourceCode: 'https://github.com/arbona-robin/charte-graphique',
  licences: '/outils/charte-graphique/licences.txt',
  legalNotice: 'https://arbona.app/mentions-legales/',
};
/** The address the contact link writes to. */
const CONTACT = 'contact@arbona.app';

/** The address a picture is served at, from its file in the repository: the build gives it a name of its own. */
export type PictureAddress = (file: string) => string;

const text = escapeMarkup;
const link = (href: string, words: string) => `<a class="link" href="${text(href)}">${text(words)}</a>`;

/** A section: its title on the left, its body on the right. The first section's title takes the focus the link of the first screen gives. */
const section = (title: string, body: string, first = false) =>
  `<div class="explainer-section"><h2${first ? ' tabindex="-1"' : ''}>${text(title)}</h2>` +
  `<div class="explainer-body">${body}</div></div>`;
const paragraph = (words: string) => `<p class="explainer-text">${text(words)}</p>`;
const list = (items: readonly string[]) =>
  `<ul class="explainer-list explainer-text">${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;

/** A picture fetched only as it nears the window, decoded apart from the page, its room kept before it comes. */
const picture = (src: string, width: number, height: number, alt: string) =>
  `<img src="${text(src)}" width="${width}" height="${height}" loading="lazy" decoding="async" alt="${text(alt)}" />`;

/** The explainer of a page, in its language, with the pictures at the addresses given. */
export function explainerHtml(language: Language, pictureAt: PictureAddress): string {
  const words = CATALOGUE[language].page.explainer;
  const { opening, how, examples, staysHere, limits, questions, who } = words;

  const example = ({ key, brandName, source }: Example) => {
    const said = examples[key];
    const again = 'again' in said ? `<p>${text(said.again)}</p>` : '';
    return (
      `<div class="explainer-example">` +
      `<div class="explainer-example-source">` +
      picture(pictureAt(sourcePicture(key)), source.width, source.height, said.alt.source) +
      `<h3>${text(brandName)}</h3>` +
      `<p>${text(said.description)}</p>${again}<p>${text(said.credit)}</p>` +
      `</div><div class="explainer-pages">` +
      SHOWN_PAGES.map((page) =>
        picture(pictureAt(pagePicture(key, page, language)), PAGE_PICTURE.width, PAGE_PICTURE.height, said.alt[page]),
      ).join('') +
      `</div></div>`
    );
  };

  const { sourceCode } = staysHere;
  const contact = `mailto:${CONTACT}?subject=${encodeURIComponent(who.contactSubject)}`;
  return [
    section(
      opening.title,
      paragraph(opening.paragraph) +
        paragraph(opening.holdsIntro) +
        list(opening.holds.map(text)) +
        paragraph(opening.exports),
      true,
    ),
    section(how.title, how.paragraphs.map(paragraph).join('')),
    section(examples.title, paragraph(examples.intro)),
    `<div class="explainer-examples">${EXAMPLES.map(example).join('')}</div>`,
    section(
      staysHere.title,
      paragraph(staysHere.intro) +
        list([
          ...staysHere.checks.map(text),
          text(sourceCode.before) + link(LINKS.sourceCode, sourceCode.link) + text(sourceCode.after),
        ]) +
        paragraph(staysHere.noTracker),
    ),
    section(limits.title, limits.paragraphs.map(paragraph).join('')),
    section(
      questions.title,
      questions.items
        .map(
          ({ question, answer }) =>
            `<div class="explainer-question explainer-text"><h3>${text(question)}</h3><p>${text(answer)}</p></div>`,
        )
        .join(''),
    ),
    section(
      who.title,
      paragraph(who.sentence) +
        `<p class="explainer-links">` +
        link(LINKS.portfolio, who.links.portfolio) +
        // Kept from the host's e-mail obfuscation, which would rewrite the page on the way (checks/site.ts).
        `<!--email_off-->${link(contact, who.links.contact)}<!--/email_off-->` +
        link(LINKS.sourceCode, who.links.sourceCode) +
        link(LINKS.licences, who.links.licences) +
        link(LINKS.legalNotice, who.links.legalNotice) +
        `</p>`,
    ),
  ].join('');
}
