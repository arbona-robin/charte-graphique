import { LICENCE_NAMES, ROLES, TYPEFACE_USES, type BrandGuide, type TypefaceUse } from '../core/brand-guide.ts';
import { CATALOGUE, type Language } from '../messages/catalogue.ts';

/**
 * The token export: the text of a CSS file that declares the values of a brand guide as
 * custom properties. It writes the object down and decides nothing.
 *
 * A property is named after the CSS property it feeds, in the spelling of CSS: "color",
 * "font-size". A family is followed by its generic family, for a device that does not hold it.
 * Comments name the brand, the licence of each typeface and where to obtain it, and which
 * sizes are set as headings and which as running text, in the language of the page; the
 * names of the properties and of the sizes are code, and stay as CSS writes them.
 * The file holds no font and fetches nothing.
 */
export function exportTokens(guide: BrandGuide, language: Language): string {
  const messages = CATALOGUE[language].exports;
  const { settings, sizes: setAs } = guide.typography;
  const sizeNames = guide.typeScale.sizes.map(({ name }) => name);
  /** One declaration for headings and one for running text. */
  const forEachUse = (property: string, value: (use: TypefaceUse) => string | number) =>
    TYPEFACE_USES.map((use) => declaration(`${property}-${use}`, value(use)));

  const declarations = [
    ROLES.map((role) => declaration(`color-${role}`, guide.palette[role].colour)),
    [
      ...forEachUse('font', (use) => `'${settings[use].family}', ${settings[use].generic}`),
      ...forEachUse('font-weight', (use) => settings[use].weight),
      ...forEachUse('letter-spacing', (use) => `${settings[use].tracking}em`),
      ...forEachUse('text-transform', (use) => (settings[use].uppercase ? 'uppercase' : 'none')),
    ],
    [
      `  ${comment(TYPEFACE_USES.map((use) => messages.listed(messages.sizesSetAs[use], sizeNames.filter((name) => setAs[name] === use).join(', '))).join(' '))}`,
      // Each size with the leading it is set on.
      ...guide.typeScale.sizes.flatMap(({ name, size, leading }) => [
        declaration(`font-size-${name}`, `${size}px`),
        declaration(`line-height-${name}`, leading),
      ]),
    ],
    guide.spacingScale.map(({ name, size }) => declaration(`space-${name}`, `${size}px`)),
  ];
  const comments = [
    guide.logo.brandName,
    ...guide.typography.families.map(({ name, licence, source }) =>
      messages.typeface(name, LICENCE_NAMES[licence], source),
    ),
  ].map(comment);
  return [...comments, ':root {', declarations.map((group) => group.join('\n')).join('\n\n'), '}', ''].join('\n');
}

/** A comment of one line. Text that would close it, or break the line, is taken apart; a no-break space stays. */
function comment(text: string): string {
  return `/* ${text.replace(/[^\S\u00a0]+/g, ' ').replace(/\*\//g, '* /')} */`;
}

/** One custom property, indented as inside its rule. */
function declaration(name: string, value: string | number): string {
  return `  --${name}: ${value};`;
}
