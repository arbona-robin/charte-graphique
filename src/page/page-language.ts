/**
 * The language of the page and of the brand guide, the fixed texts of the document written in it,
 * and the status line, kept by its entry in the catalogue so that it is said again in another
 * language. The browser's preference decides the language until the visitor switches; nothing is stored.
 */
import type { ArbonaDashboard } from '../dashboard/arbona-dashboard.ts';
import { EXAMPLE_BRAND_NAME } from '../core/brand-guide.ts';
import { CATALOGUE, chooseLanguage, LANGUAGES, type Language, type PageMessages } from '../messages/catalogue.ts';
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

  let language: Language = chooseLanguage(navigator.languages);
  /** What the status line says, if anything. */
  let shownStatus: Status | undefined;

  /** The text of the page, in its language. */
  const messages = (): PageMessages => CATALOGUE[language].page;

  /** The language the switch leads to. */
  const otherLanguage = (): Language => LANGUAGES.find((candidate) => candidate !== language)!;

  /** The text of an entry of the page, by its path ("steps.name.title"), as an element of the document names it. */
  function entryText(path: string): string {
    return path
      .split('.')
      .reduce<unknown>((entries, key) => (entries as Record<string, unknown>)[key], messages()) as string;
  }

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
    sheet.setAttribute('aria-label', text.sheetLabel);
    stepList.parentElement!.setAttribute('aria-label', text.stepsLabel);
    // Each element of the document names the entry it shows (index.html).
    for (const shown of document.querySelectorAll<HTMLElement>('[data-message]'))
      shown.textContent = entryText(shown.dataset.message!);
    for (const image of document.querySelectorAll<HTMLImageElement>('[data-message-alt]'))
      image.alt = entryText(image.dataset.messageAlt!);
    brandNameField.placeholder = text.brandNameExample(EXAMPLE_BRAND_NAME);
    const files = CATALOGUE[language].exports;
    dashboard.speak(CATALOGUE[language].dashboard, formatsFor(language).tenths);
    tokenExport.download = files.tokensFile;
    logoExport.download = files.logoFile;

    // The switch is written in the language it leads to, and says so.
    const other = otherLanguage();
    languageSwitch.textContent = CATALOGUE[other].languageName;
    languageSwitch.lang = other;
    languageSwitch.hreflang = other;

    say(shownStatus);
  }

  return {
    language: (): Language => language,
    write,
    /** Writes the page in the other language. */
    switchLanguage(): void {
      language = otherLanguage();
      write();
    },
    say,
    /** What the status line says, if anything. */
    said: (): Status | undefined => shownStatus,
  };
}
