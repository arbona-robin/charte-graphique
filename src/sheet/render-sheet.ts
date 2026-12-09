import { ROLES, type BrandGuide, type Role, type SpacingStep, type TypeSize } from '../core/brand-guide.ts';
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
    accentShare: (share: string) => `${share} de la surface`,
    typeScale: 'échelle typographique',
    ratio: (ratio: string) => `rapport entre deux tailles\u00a0: ${ratio}`,
    sizes: {
      caption: { name: 'légende', use: 'notes, légendes et mentions' },
      body: { name: 'texte courant', use: 'paragraphes' },
      subheading: { name: 'intertitre', use: 'titres à l’intérieur d’une section' },
      heading: { name: 'titre de section', use: 'ouverture d’une section' },
      title: { name: 'titre', use: 'titre d’une page' },
      display: { name: 'grand titre', use: 'quelques mots en très grand, sur une couverture ou une affiche' },
    },
    spacingScale: 'échelle d’espacement',
    steps: { xs: 'très petit', s: 'petit', m: 'moyen', l: 'grand', xl: 'très grand' },
  },
  en: {
    roles: { background: 'background', text: 'text', primary: 'primary', secondary: 'secondary', accent: 'accent' },
    palette: 'palette',
    fromImage: 'colours of the image',
    contrast: (ratio: string, role: string) => `${ratio} with ${role}`,
    accentShare: (share: string) => `${share} of the surface`,
    typeScale: 'type scale',
    ratio: (ratio: string) => `ratio between two sizes: ${ratio}`,
    sizes: {
      caption: { name: 'caption', use: 'notes, captions and small print' },
      body: { name: 'body', use: 'paragraphs' },
      subheading: { name: 'subheading', use: 'headings inside a section' },
      heading: { name: 'heading', use: 'the opening of a section' },
      title: { name: 'title', use: 'the title of a page' },
      display: { name: 'display', use: 'a few words set very large, on a cover or a poster' },
    },
    spacingScale: 'spacing scale',
    steps: { xs: 'extra small', s: 'small', m: 'medium', l: 'large', xl: 'extra large' },
  },
};

type Messages = (typeof MESSAGES)['fr'];

/** Draws a brand guide into the sheet. It displays the object and decides nothing. */
export function renderSheet(sheet: HTMLElement, guide: BrandGuide): void {
  const messages = document.documentElement.lang.startsWith('en') ? MESSAGES.en : MESSAGES.fr;
  const language = document.documentElement.lang || undefined;
  const decimal = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  const toThousandths = new Intl.NumberFormat(language, { maximumFractionDigits: 3 });
  const percent = new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 1 });

  // The sheet takes its own colours from the brand guide it shows.
  sheet.style.setProperty('--guide-background', guide.palette.background.colour);
  sheet.style.setProperty('--guide-text', guide.palette.text.colour);

  const roles = element('ul', 'sheet-roles');
  // The typefaces of a brand guide hold the ordinary no-break space, not the narrow one.
  const accentShare = percent.format(guide.accentShare).replace('\u202f', '\u00a0');
  roles.append(
    ...ROLES.map((role) => {
      const item = roleItem(guide, role, messages, decimal);
      if (role === 'accent') item.append(element('span', 'sheet-role-share', messages.accentShare(accentShare)));
      return item;
    }),
  );

  const sizes = element('ul', 'sheet-sizes');
  sizes.append(...[...guide.typeScale.sizes].reverse().map((size) => sizeItem(size, messages)));

  const steps = element('ul', 'sheet-steps');
  steps.append(...guide.spacingScale.map((step) => stepItem(step, messages)));

  const extracted = element('ul', 'sheet-extracted');
  extracted.append(...guide.extractedColours.map(extractedItem));

  sheet.replaceChildren(
    element('h2', 'sheet-heading', messages.palette),
    roles,
    element('h2', 'sheet-heading', messages.fromImage),
    extracted,
    element('h2', 'sheet-heading', messages.typeScale),
    sizes,
    element('p', 'sheet-note', messages.ratio(toThousandths.format(guide.typeScale.ratio))),
    element('h2', 'sheet-heading', messages.spacingScale),
    steps,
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

/** One size of the type scale: its name set at that size, then its value and what it is used for. */
function sizeItem({ name, size }: TypeSize, messages: Messages): HTMLElement {
  const sample = element('span', 'sheet-size-sample', messages.sizes[name].name);
  sample.style.fontSize = `${size}px`;

  const item = element('li', 'sheet-size');
  item.append(sample, element('code', 'sheet-value', `${size}px`), element('span', 'sheet-size-use', messages.sizes[name].use));
  return item;
}

/** One step of the spacing scale: a bar as wide as the space it holds, its name and its value. */
function stepItem({ name, size }: SpacingStep, messages: Messages): HTMLElement {
  const bar = element('div', 'sheet-step-bar');
  bar.style.width = `${size}px`;

  const item = element('li', 'sheet-step');
  item.append(bar, element('code', 'sheet-value', name), element('span', 'sheet-step-name', messages.steps[name]), element('code', 'sheet-value', `${size}px`));
  return item;
}

function element(tag: string, className: string, text = ''): HTMLElement {
  const created = document.createElement(tag);
  created.className = className;
  created.textContent = text;
  return created;
}
