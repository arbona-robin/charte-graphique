import { describe, expect, it } from 'vitest';
import { MARK_FAMILIES } from '../core/brand-guide.ts';
import { CATALOGUE, chooseLanguage, LANGUAGES } from './catalogue.ts';

describe('the language of the tool', () => {
  it('is the first of the browser’s preferred languages the tool speaks, whatever its region', () => {
    expect(chooseLanguage(['fr-CA', 'en-US'])).toBe('fr');
    expect(chooseLanguage(['de-DE', 'en-GB', 'fr'])).toBe('en');
    expect(chooseLanguage(['FR'])).toBe('fr');
  });

  it('is English when the browser prefers no language the tool speaks', () => {
    expect(chooseLanguage(['de', 'es-ES'])).toBe('en');
    expect(chooseLanguage([])).toBe('en');
  });
});

/** Every entry of a catalogue, by its path: a text, or a message written from parameters, called with sample values. */
function entriesOf(messages: object, path = ''): Map<string, { kind: string; texts: string[] }> {
  const entries = new Map<string, { kind: string; texts: string[] }>();
  for (const [key, value] of Object.entries(messages)) {
    const at = path ? `${path}.${key}` : key;
    if (typeof value === 'string') entries.set(at, { kind: 'text', texts: [value] });
    else if (typeof value === 'function') {
      const samples = [
        Array.from({ length: value.length }, () => 1234567),
        Array.from({ length: value.length }, () => 'Atelier Brume'),
      ];
      entries.set(at, { kind: `message of ${value.length}`, texts: samples.map((sample) => String(value(...sample))) });
    } else for (const [inner, entry] of entriesOf(value as object, at)) entries.set(inner, entry);
  }
  return entries;
}

describe('the message catalogue', () => {
  const french = entriesOf(CATALOGUE.fr);
  const english = entriesOf(CATALOGUE.en);

  it('holds every entry in both languages, each written from the same parameters', () => {
    const kinds = (entries: typeof french) => Object.fromEntries([...entries].map(([path, { kind }]) => [path, kind]));

    expect(kinds(english)).toEqual(kinds(french));
    // The walk reaches inside the groups of entries.
    expect(french.size).toBeGreaterThan(50);
  });

  it('gives no entry an empty text', () => {
    for (const entries of [french, english])
      for (const [path, { texts }] of entries) for (const text of texts) expect(text.trim(), path).not.toBe('');
  });

  it('spaces French with the ordinary no-break space, never the narrow one', () => {
    for (const [path, { texts }] of french) for (const text of texts) expect(text, path).not.toContain('\u202f');
  });

  it('keeps French punctuation on the line of the word it follows: no ordinary space before : ; ? ! » or after «', () => {
    for (const [path, { texts }] of french) for (const text of texts) expect(text, path).not.toMatch(/ [:;?!»]|« /);
  });

  it.each(LANGUAGES)('names every family of marks, and nothing else, in %s', (language) => {
    const names = CATALOGUE[language].page.markFamilies;

    expect(Object.keys(names).sort()).toEqual([...MARK_FAMILIES].sort());
  });
});
