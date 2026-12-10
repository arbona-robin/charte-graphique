import { describe, expect, it } from 'vitest';
import { formatsFor } from './formats.ts';

describe('the formats of numbers and dates', () => {
  it('write French numbers with a decimal comma and the ordinary no-break space', () => {
    const french = formatsFor('fr');

    expect(french.decimal(1234.5)).toBe('1\u00a0234,5');
    expect(french.decimal(4.567)).toBe('4,57');
    expect(french.thousandths(1.2345)).toBe('1,235');
    expect(french.percent(0.125)).toBe('12,5\u00a0%');
    expect(french.twoDigits(3)).toBe('03');
    expect(french.monthYear(new Date(2026, 11, 10))).toBe('décembre 2026');
  });

  it('write English numbers with a decimal point', () => {
    const english = formatsFor('en');

    expect(english.decimal(1234.5)).toBe('1,234.5');
    expect(english.percent(0.125)).toBe('12.5%');
    expect(english.monthYear(new Date(2026, 11, 10))).toBe('December 2026');
  });
});
