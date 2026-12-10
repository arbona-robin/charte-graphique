import { LICENCE_NAMES, ROLES, TYPEFACE_USES, type BrandGuide, type TypefaceUse } from '../core/brand-guide.ts';

/**
 * The token export: the text of a CSS file that declares the values of a brand guide as
 * custom properties. It writes the object down and decides nothing.
 *
 * A property is named after the CSS property it feeds, in the spelling of CSS: "color",
 * "font-size". A family is named alone, with no fallback: the brand guide holds none.
 * Comments name the brand and, for each typeface, its licence and where to obtain it;
 * the file holds no font and fetches nothing.
 */
export function exportTokens(guide: BrandGuide): string {
  const { settings } = guide.typography;
  /** One declaration for headings and one for running text. */
  const forEachUse = (property: string, value: (use: TypefaceUse) => string | number) => TYPEFACE_USES.map((use) => declaration(`${property}-${use}`, value(use)));

  const declarations = [
    ROLES.map((role) => declaration(`color-${role}`, guide.palette[role].colour)),
    [
      ...forEachUse('font', (use) => `'${settings[use].family}'`),
      ...forEachUse('font-weight', (use) => settings[use].weight),
      ...forEachUse('line-height', (use) => settings[use].leading),
      ...forEachUse('letter-spacing', (use) => `${settings[use].tracking}em`),
      ...forEachUse('text-transform', (use) => (settings[use].uppercase ? 'uppercase' : 'none')),
    ],
    guide.typeScale.sizes.map(({ name, size }) => declaration(`font-size-${name}`, `${size}px`)),
    guide.spacingScale.map(({ name, size }) => declaration(`space-${name}`, `${size}px`)),
  ];
  const comments = [
    guide.logo.brandName,
    ...guide.typography.families.map(({ name, licence, source }) => `${name}: ${LICENCE_NAMES[licence]}, ${source}`),
  ].map(comment);
  return [...comments, ':root {', declarations.map((group) => group.join('\n')).join('\n\n'), '}', ''].join('\n');
}

/** A comment of one line. Text that would close it, or break the line, is taken apart. */
function comment(text: string): string {
  return `/* ${text.replace(/\s+/g, ' ').replace(/\*\//g, '* /')} */`;
}

/** One custom property, indented as inside its rule. */
function declaration(name: string, value: string | number): string {
  return `  --${name}: ${value};`;
}
