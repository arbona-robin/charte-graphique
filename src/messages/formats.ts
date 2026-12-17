import type { Language } from './catalogue.ts';

/** How numbers and dates are written in a language. */
export interface Formats {
  /** A number to the hundredth. */
  decimal(value: number): string;
  /** A number to the tenth. */
  tenths(value: number): string;
  /** A number to the thousandth. */
  thousandths(value: number): string;
  /** A share, from 0 to 1, as a percentage to the tenth. */
  percent(share: number): string;
  /** A whole number on two digits at least: 03. */
  twoDigits(value: number): string;
  /** The month and the year of a date. */
  monthYear(date: Date): string;
}

/**
 * The formats of a language, as the browser writes them. French is spaced with the ordinary
 * no-break space: the browser's narrow one (U+202F), before % and between thousands, is
 * replaced, since not every typeface of the selection draws it.
 */
export function formatsFor(language: Language): Formats {
  const written = (format: Intl.NumberFormat | Intl.DateTimeFormat) => (value: number & Date) =>
    format.format(value).replace(/\u202f/g, '\u00a0');
  return {
    decimal: written(new Intl.NumberFormat(language, { maximumFractionDigits: 2 })),
    tenths: written(new Intl.NumberFormat(language, { maximumFractionDigits: 1 })),
    thousandths: written(new Intl.NumberFormat(language, { maximumFractionDigits: 3 })),
    percent: written(new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 1 })),
    twoDigits: written(new Intl.NumberFormat(language, { minimumIntegerDigits: 2 })),
    monthYear: written(new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' })),
  };
}
