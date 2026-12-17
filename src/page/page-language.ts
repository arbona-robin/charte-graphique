/**
 * The language of the page and of the brand guide, the fixed texts of the document and the explainer
 * written in it, and the status line, kept by its entry in the catalogue so that it is said again in another
 * language. The page's address alone decides the language (ADR 0019): the browser's preferred
 * languages are never read. A switch in place writes the page in the other language and puts the
 * other page's address in the address bar; nothing is stored.
 */
import type { ArbonaDashboard } from '../dashboard/arbona-dashboard.ts';
import { EXAMPLE_BRAND_NAME } from '../core/brand-guide.ts';
import { explainerHtml } from '../explainer/explainer.ts';
import { pictureAddress } from '../explainer/pictures.ts';
import {
  CATALOGUE,
  entryAt,
  languageAt,
  otherLanguage,
  type Language,
  type PageMessages,
} from '../messages/catalogue.ts';
import { formatsFor } from '../messages/formats.ts';
import { element } from './elements.ts';

/** What the status line can say, by its entry in the catalogue. */
export type Status = keyof PageMessages['status'];

export function createPageLanguage() {
  const status = element('#status');
  const sheet = element('#sheet');
  const stepList = element('#step-list');
  const brandNameField = element<HTMLInputElement>('#brand-name');
  const dashboard = element<ArbonaDashboard>('arbona-dashboard');
  const tokenExport = element<HTMLAnchorElement>('#token-export');
  const logoExport = element<HTMLAnchorElement>('#logo-export');
  const languageSwitch = element<HTMLAnchorElement>('#language-switch');
  const explainer = element('#explainer');

  let language: Language = languageAt(location.pathname);
  /** What the status line says, if anything. */
  let shownStatus: Status | undefined;

  /** The text of the page, in its language. */
  const messages = (): PageMessages => CATALOGUE[language].page;

  /** Has the status line say something, or nothing. */
  function say(said: Status | undefined): void {
    shownStatus = said;
    status.textContent = said ? messages().status[said] : '';
  }

  /** Writes the fixed texts of the document in its language, and says the status again in it. */
  function write(): void {
    const text = messages();
    document.documentElement.lang = language;
    document.title = text.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', text.description);
    // The page names its own address as canonical, on the site its head names (prefill-html.ts).
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    canonical?.setAttribute('href', new URL(CATALOGUE[language].address, canonical.href).href);
    sheet.setAttribute('aria-label', text.sheetLabel);
    stepList.parentElement!.setAttribute('aria-label', text.stepsLabel);
    // Each element of the document names the entry it shows (index.html).
    for (const shown of document.querySelectorAll<HTMLElement>('[data-message]'))
      shown.textContent = entryAt(messages(), shown.dataset.message!) ?? '';
    for (const image of document.querySelectorAll<HTMLImageElement>('[data-message-alt]'))
      image.alt = entryAt(messages(), image.dataset.messageAlt!) ?? '';
    brandNameField.placeholder = text.brandNameExample(EXAMPLE_BRAND_NAME);
    // The explainer, as the site wrote it in the page's language: written again, pictures and all, only in another.
    if (explainer.dataset.language !== language) {
      explainer.innerHTML = explainerHtml(language, pictureAddress);
      explainer.dataset.language = language;
    }
    explainer.setAttribute('aria-label', text.explainer.link);
    const files = CATALOGUE[language].exports;
    dashboard.speak(CATALOGUE[language].dashboard, formatsFor(language).tenths);
    tokenExport.download = files.tokensFile;
    logoExport.download = files.logoFile;

    // The switch is a link to the other page, written in the language it leads to, and says so.
    const other = otherLanguage(language);
    languageSwitch.setAttribute('href', CATALOGUE[other].address);
    languageSwitch.textContent = CATALOGUE[other].languageName;
    languageSwitch.lang = other;
    languageSwitch.hreflang = other;

    say(shownStatus);
  }

  return {
    language: (): Language => language,
    /** The address of the page in its language, on the site. */
    address: (): string => CATALOGUE[language].address,
    write,
    /**
     * Writes the page in the other language, in place, and puts that language's address in the
     * address bar in place of this one: no entry is added to the history, and the step's entry keeps
     * what it holds.
     */
    switchLanguage(): void {
      language = otherLanguage(language);
      write();
      history.replaceState(history.state, '', CATALOGUE[language].address);
    },
    say,
    /** What the status line says, if anything. */
    said: (): Status | undefined => shownStatus,
  };
}
