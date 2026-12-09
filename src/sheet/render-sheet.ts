import { ROLES, type BrandGuide, type Role } from '../core/brand-guide.ts';
import './sheet.css';

/**
 * Text shown inside the brand guide, in the two languages of the tool.
 * To be moved into the shared message catalogue when it exists.
 */
const MESSAGES = {
  fr: {
    roles: { background: 'fond', text: 'texte', primary: 'principale', secondary: 'secondaire', accent: 'accent' },
    palette: 'palette',
    fromImage: 'couleurs de l’image',
    contrast: (ratio: string, role: string) => `${ratio} avec ${role}`,
  },
  en: {
    roles: { background: 'background', text: 'text', primary: 'primary', secondary: 'secondary', accent: 'accent' },
    palette: 'palette',
    fromImage: 'colours of the image',
    contrast: (ratio: string, role: string) => `${ratio} with ${role}`,
  },
};

type Messages = (typeof MESSAGES)['fr'];

/** Draws a brand guide into the sheet. It displays the object and decides nothing. */
export function renderSheet(sheet: HTMLElement, guide: BrandGuide): void {
  const messages = document.documentElement.lang.startsWith('en') ? MESSAGES.en : MESSAGES.fr;
  const decimal = new Intl.NumberFormat(document.documentElement.lang || undefined, { maximumFractionDigits: 2 });

  // The sheet takes its own colours from the brand guide it shows.
  sheet.style.setProperty('--guide-background', guide.palette.background.colour);
  sheet.style.setProperty('--guide-text', guide.palette.text.colour);

  const roles = element('ul', 'sheet-roles');
  roles.append(...ROLES.map((role) => roleItem(guide, role, messages, decimal)));

  const extracted = element('ul', 'sheet-extracted');
  extracted.append(...guide.extractedColours.map(extractedItem));

  sheet.replaceChildren(
    element('h2', 'sheet-heading', messages.palette),
    roles,
    element('h2', 'sheet-heading', messages.fromImage),
    extracted,
  );
  sheet.hidden = false;
}

/**
 * One role: a surface of its colour carrying, in the colour it is paired with,
 * its name, its value and the contrast between the two. The text is its own proof.
 */
function roleItem(guide: BrandGuide, role: Role, messages: Messages, decimal: Intl.NumberFormat): HTMLElement {
  const { colour, pairedWith, contrast } = guide.palette[role];

  const item = element('li', 'sheet-role');
  item.style.backgroundColor = colour;
  item.style.color = guide.palette[pairedWith].colour;
  item.append(
    element('span', 'sheet-role-name', messages.roles[role]),
    element('code', 'sheet-value', colour),
    element('span', 'sheet-role-contrast', messages.contrast(`${decimal.format(contrast)}:1`, messages.roles[pairedWith])),
  );
  return item;
}

/** One extracted colour: a chip of it, and its value in a form the visitor can copy. */
function extractedItem(colour: string): HTMLElement {
  const chip = element('div', 'sheet-chip');
  chip.style.backgroundColor = colour;

  const item = element('li', 'sheet-extracted-colour');
  item.append(chip, element('code', 'sheet-value', colour));
  return item;
}

function element(tag: string, className: string, text = ''): HTMLElement {
  const created = document.createElement(tag);
  created.className = className;
  created.textContent = text;
  return created;
}
