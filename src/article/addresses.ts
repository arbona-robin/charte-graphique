/**
 * Where the article (#75, ADR 0022) is served: one page per language, under the tool's page of that
 * language, and the PDFs of the trial's brand guides beside the French one, for both.
 */
import type { Language } from '../messages/catalogue.ts';

/** The address of the article in each language, on the site. */
export const ARTICLE_ADDRESSES: Record<Language, string> = {
  fr: '/outils/charte-graphique/faut-il-integrer-un-llm/',
  en: '/en/tools/brand-guide/should-you-integrate-an-llm/',
};

/** The PDFs the article links to: the name each is served under, and links are written with, and its file in trials/llm-comparison/outputs/. */
export const SERVED_PDFS = {
  'charte-outil.pdf': 'tool.pdf',
  'charte-llm-1.pdf': 'llm-run-1.pdf',
  'charte-llm-2.pdf': 'llm-run-2.pdf',
};

/** The address of a PDF of the trial from the name a link gives it, if the site serves it. */
export const pdfAddress = (name: string) =>
  Object.hasOwn(SERVED_PDFS, name) ? `${ARTICLE_ADDRESSES.fr}${name}` : undefined;
