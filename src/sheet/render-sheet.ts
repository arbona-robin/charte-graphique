import { ROLES, type BrandGuide, type Composition, type Logo, type Role, type SpecimenBlock, type SpacingStep, type TypeSetting, type TypeSize, type Typeface, type Typography, type UsedTypeface } from '../core/brand-guide.ts';
import './sheet.css';
import './typefaces.css';

/** What each licence of the typeface selection is called. A licence keeps its name in every language. */
const LICENCE_NAMES: Record<Typeface['licence'], string> = { 'OFL-1.1': 'SIL Open Font License 1.1' };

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
    typography: 'typographie',
    uses: { headings: 'titres', body: 'texte courant' },
    weight: (use: string, weight: number, leading: string, tracking: string) => `${use}\u00a0: graisse ${weight}, interligne ${leading}, interlettrage ${tracking}\u00a0em`,
    sample: 'Voix ambiguë d’un cœur qui, au zéphyr, préfère les jattes de kiwis. «\u00a0Affiche officielle\u00a0»\u00a0: déjà\u00a0? Où ça\u00a0!',
    obtain: { before: 'à obtenir sur ', after: (licence: string) => `, sous licence ${licence}` },
    typeScale: 'échelle typographique',
    ratio: (ratio: string) => `rapport entre deux tailles voisines de l’échelle complète\u00a0: ${ratio}`,
    sizes: {
      caption: { name: 'légende', use: 'notes, légendes et mentions' },
      body: { name: 'texte courant', use: 'paragraphes' },
      subheading: { name: 'intertitre', use: 'titres à l’intérieur d’une section' },
      heading: { name: 'titre de section', use: 'ouverture d’une section' },
      title: { name: 'titre', use: 'titre d’une page' },
      display: { name: 'grand titre', use: 'quelques mots en très grand, sur une couverture ou une affiche' },
    },
    spacingScale: 'échelle d’espacement',
    logo: 'logo',
    markOf: (brandName: string) => `marque dessinée pour ${brandName}`,
    composition: 'principe de composition',
    arrangements: {
      axis: (columns: number) => `Les éléments se centrent sur un même axe, dans une grille de ${columns} colonnes.`,
      edge: (columns: number) => `Les éléments s’alignent sur un même bord, dans une grille de ${columns} colonnes.`,
      free: (columns: number) => `Les éléments se placent librement dans une grille de ${columns} colonnes\u00a0: décalés, parfois inclinés, sans axe commun.`,
    },
    rhythms: { regular: 'Un même espace sépare tous les éléments.', varied: 'Les espaces entre les éléments varient.' },
    images: {
      contained: 'L’image tient dans les marges, parmi les autres éléments.',
      expansive: 'L’image prend tout un côté de la page\u00a0: toute la largeur, ou toute la hauteur à côté du texte.',
      backdrop: 'L’image occupe tout le fond de la page, légèrement floutée, sous un voile léger de la couleur de fond.',
    },
    frame: (width: number) => `Les surfaces sont encadrées d’un filet de ${width}\u00a0px.`,
    shadows: {
      sharp: (offset: number) => `Les surfaces portent une ombre nette, décalée de ${offset}\u00a0px.`,
      soft: (offset: number) => `Les surfaces portent une ombre douce, décalée de ${offset}\u00a0px.`,
    },
    bare: 'Les surfaces sont nues\u00a0: ni filet, ni ombre.',
    underline: (thickness: number) => `Le titre est souligné d’un filet de ${thickness}\u00a0px.`,
    highlight: 'Le titre est surligné d’une bande de couleur.',
    forms: {
      curved: (radius: number) => `Les formes sont courbes, les coins arrondis de ${radius}\u00a0px.`,
      soft: (radius: number) => `Les formes sont adoucies, les coins arrondis de ${radius}\u00a0px.`,
      angular: () => 'Les formes sont anguleuses, les coins vifs.',
    },
    specimen: 'spécimen',
    specimenTexts: {
      figure: 'image source',
      title: 'La forme suit l’intention.',
      body: 'Cette page applique la palette, la typographie, l’échelle d’espacement et le principe de composition de la charte graphique, tous ensemble.',
      action: 'en savoir plus',
      caption: (brandName: string) => `${brandName}, page spécimen`,
    },
    steps: { xs: 'très petit', s: 'petit', m: 'moyen', l: 'grand', xl: 'très grand' },
  },
  en: {
    roles: { background: 'background', text: 'text', primary: 'primary', secondary: 'secondary', accent: 'accent' },
    palette: 'palette',
    fromImage: 'colours of the image',
    contrast: (ratio: string, role: string) => `${ratio} with ${role}`,
    accentShare: (share: string) => `${share} of the surface`,
    typography: 'typography',
    uses: { headings: 'headings', body: 'body' },
    weight: (use: string, weight: number, leading: string, tracking: string) => `${use}: weight ${weight}, line height ${leading}, letter spacing ${tracking}\u00a0em`,
    sample: 'Sphinx of black quartz, judge my vow. “Official offices”: déjà vu, façade, naïve, cœur?',
    obtain: { before: 'available from ', after: (licence: string) => `, under the ${licence}` },
    typeScale: 'type scale',
    ratio: (ratio: string) => `ratio between two neighbouring sizes of the full scale: ${ratio}`,
    sizes: {
      caption: { name: 'caption', use: 'notes, captions and small print' },
      body: { name: 'body', use: 'paragraphs' },
      subheading: { name: 'subheading', use: 'headings inside a section' },
      heading: { name: 'heading', use: 'the opening of a section' },
      title: { name: 'title', use: 'the title of a page' },
      display: { name: 'display', use: 'a few words set very large, on a cover or a poster' },
    },
    spacingScale: 'spacing scale',
    logo: 'logo',
    markOf: (brandName: string) => `mark drawn for ${brandName}`,
    composition: 'composition principle',
    arrangements: {
      axis: (columns: number) => `Elements are centred on one axis, in a grid of ${columns} columns.`,
      edge: (columns: number) => `Elements are aligned on one edge, in a grid of ${columns} columns.`,
      free: (columns: number) => `Elements are placed freely in a grid of ${columns} columns: shifted, sometimes tilted, with no shared axis.`,
    },
    rhythms: { regular: 'The same space separates all the elements.', varied: 'The spaces between the elements vary.' },
    images: {
      contained: 'The image is held within the margins, among the other elements.',
      expansive: 'The image takes a whole side of the page: the whole width, or the whole height beside the text.',
      backdrop: 'The image is the backdrop of the whole page, slightly blurred, under a light veil of the background colour.',
    },
    frame: (width: number) => `Surfaces are framed by a rule of ${width}\u00a0px.`,
    shadows: {
      sharp: (offset: number) => `Surfaces cast a sharp shadow, offset by ${offset}\u00a0px.`,
      soft: (offset: number) => `Surfaces cast a soft shadow, offset by ${offset}\u00a0px.`,
    },
    bare: 'Surfaces are bare: no rule and no shadow.',
    underline: (thickness: number) => `The title is underlined by a rule of ${thickness}\u00a0px.`,
    highlight: 'The title is highlighted by a band of colour.',
    forms: {
      curved: (radius: number) => `Forms are curved, with corners rounded by ${radius}\u00a0px.`,
      soft: (radius: number) => `Forms are softened, with corners rounded by ${radius}\u00a0px.`,
      angular: () => 'Forms are angular, with sharp corners.',
    },
    specimen: 'specimen',
    specimenTexts: {
      figure: 'source image',
      title: 'Form follows intent.',
      body: 'This page applies the palette, the typography, the spacing scale and the composition principle of the brand guide, all together.',
      action: 'find out more',
      caption: (brandName: string) => `${brandName}, specimen page`,
    },
    steps: { xs: 'extra small', s: 'small', m: 'medium', l: 'large', xl: 'extra large' },
  },
};

type Messages = (typeof MESSAGES)['fr'];

/**
 * Draws a brand guide into the sheet. It displays the object and decides nothing.
 * The source image is not part of the brand guide: its address is handed over for the one
 * place it is shown, the figure of the specimen.
 */
export function renderSheet(sheet: HTMLElement, guide: BrandGuide, sourceImage?: string): void {
  const messages = document.documentElement.lang.startsWith('en') ? MESSAGES.en : MESSAGES.fr;
  const language = document.documentElement.lang || undefined;
  const decimal = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  const toThousandths = new Intl.NumberFormat(language, { maximumFractionDigits: 3 });
  const percent = new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 1 });

  // The sheet takes its own colours from the brand guide it shows.
  sheet.style.setProperty('--guide-background', guide.palette.background.colour);
  sheet.style.setProperty('--guide-text', guide.palette.text.colour);

  // And its own typefaces: running text everywhere, the setting of a heading on its headings.
  const { settings, sizes: setAs } = guide.typography;
  setText(sheet, settings.body);
  const heading = (text: string) => setText(element('h2', 'sheet-heading', text), settings.headings);
  const titleSize = sizeOf(guide, 'title');

  const families = element('ul', 'sheet-families');
  families.append(...guide.typography.families.map((family) => familyItem(family, settings, titleSize, messages, decimal)));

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
  sizes.append(...[...guide.typeScale.sizes].reverse().map((size) => sizeItem(size, settings[setAs[size.name]], messages)));

  const steps = element('ul', 'sheet-steps');
  steps.append(...guide.spacingScale.map((step) => stepItem(step, messages)));

  const extracted = element('ul', 'sheet-extracted');
  extracted.append(...guide.extractedColours.map(extractedItem));

  sheet.replaceChildren(
    heading(messages.palette),
    roles,
    heading(messages.fromImage),
    extracted,
    heading(messages.typography),
    families,
    heading(messages.typeScale),
    sizes,
    element('p', 'sheet-note', messages.ratio(toThousandths.format(guide.typeScale.ratio))),
    heading(messages.spacingScale),
    steps,
    heading(messages.logo),
    logoItem(guide.logo, settings.headings, titleSize, messages),
    heading(messages.composition),
    compositionItem(guide.composition, messages),
    heading(messages.specimen),
    specimenItem(guide, sourceImage, messages),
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

/**
 * One family: its name and a sentence set in it, what the brand guide sets in it and
 * at which weight, then where to obtain it and under which licence.
 */
function familyItem({ name, uses, licence, source }: UsedTypeface, settings: Typography['settings'], titleSize: number, messages: Messages, decimal: Intl.NumberFormat): HTMLElement {
  const title = setText(element('span', 'sheet-family-name', name), settings[uses[0]!]);
  title.style.fontSize = `${titleSize}px`;
  // A name is what the visitor will look for: it keeps its own capitals, even where headings are in capitals.
  title.style.textTransform = 'none';
  // The sentence shows the accents, ligatures and punctuation of the family, in the setting of its last use.
  const sample = setText(element('p', 'sheet-family-sample', messages.sample), settings[uses.at(-1)!]);

  const link = element('a', 'sheet-family-source', new URL(source).hostname) as HTMLAnchorElement;
  link.href = source;
  // The page keeps nothing: followed in place, the link would lose the brand guide.
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const obtain = element('p', 'sheet-family-obtain');
  obtain.append(messages.obtain.before, link, messages.obtain.after(LICENCE_NAMES[licence]));

  const item = element('li', 'sheet-family');
  item.append(
    title,
    sample,
    ...uses.map((use) => element('p', 'sheet-family-use', messages.weight(messages.uses[use], settings[use].weight, decimal.format(settings[use].leading), decimal.format(settings[use].tracking)))),
    obtain,
  );
  return item;
}

/** One size of the type scale: its name set at that size as the brand guide sets it, then its value and what it is used for. */
function sizeItem({ name, size }: TypeSize, setting: TypeSetting, messages: Messages): HTMLElement {
  const sample = setText(element('span', 'sheet-size-sample', messages.sizes[name].name), setting);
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

/** The logo: the mark, then the brand name set as a title of the brand guide. */
function logoItem({ brandName, mark }: Logo, setting: TypeSetting, titleSize: number, messages: Messages): HTMLElement {
  // The mark is an SVG document of its own, the one the logo export will hold: it is read as such, never as markup of the page.
  const drawn = document.importNode(new DOMParser().parseFromString(mark.svg, 'image/svg+xml').documentElement, true);
  drawn.setAttribute('class', 'sheet-mark');
  drawn.setAttribute('role', 'img');
  drawn.setAttribute('aria-label', messages.markOf(brandName));

  const name = setText(element('span', 'sheet-logo-name', brandName), setting);
  name.style.fontSize = `${titleSize}px`;

  const logo = element('div', 'sheet-logo');
  logo.append(drawn, name);
  return logo;
}

/** The composition principle, in words: the arrangement, the rhythm and the room of the image; then the form and the decoration. */
function compositionItem({ arrangement, rhythm, columns, image, form, cornerRadius, decoration }: Composition, messages: Messages): HTMLElement {
  const { frame, shadow, underline, titleEmphasis } = decoration;
  const surfaces =
    frame > 0 ? messages.frame(frame) : shadow.offset > 0 ? messages.shadows[shadow.blur > 0 ? 'soft' : 'sharp'](shadow.offset) : messages.bare;

  const principle = element('div', 'sheet-composition');
  principle.append(
    element('p', '', [messages.arrangements[arrangement](columns), messages.rhythms[rhythm], messages.images[image]].join(' ')),
    element('p', '', [messages.forms[form](cornerRadius), surfaces, titleEmphasis === 'highlight' ? messages.highlight : messages.underline(underline)].join(' ')),
  );
  return principle;
}

/**
 * The specimen: one page on the grid of the composition principle. Each block is put where the
 * brand guide says, in the size, the colours and the typeface it says.
 */
function specimenItem(guide: BrandGuide, sourceImage: string | undefined, messages: Messages): HTMLElement {
  const { specimen, composition, palette } = guide;
  const { settings, sizes: setAs } = guide.typography;
  const padding = stepOf(guide, specimen.padding);

  const page = element('div', 'sheet-specimen');
  page.style.gridTemplateColumns = `repeat(${composition.columns}, 1fr)`;
  page.style.columnGap = `${stepOf(guide, specimen.gap)}px`;
  // When the image is higher than the text beside it, one row takes what is left: the text above it stays together.
  page.style.gridTemplateRows = `repeat(${specimen.flexibleRow - 1}, auto) 1fr`;
  page.style.padding = `${padding}px`;

  page.append(
    ...specimen.blocks.map((block) => {
      const drawn = specimenBlock(block, guide, sourceImage, messages);
      drawn.classList.add('sheet-specimen-block');
      drawn.style.gridColumn = `${block.column} / span ${block.span}`;
      drawn.style.gridRow = `${block.row} / span ${block.rows}`;
      // A figure that fills its place takes all its columns, and what it runs to beyond them; any other block stands where it is aligned.
      drawn.style.justifySelf = block.content === 'figure' && specimen.figure.fills ? 'stretch' : block.align;
      drawn.style.textAlign = block.align;
      if (block.spaceBefore) drawn.style.marginTop = `${stepOf(guide, block.spaceBefore)}px`;
      // A block that runs to an edge of the page crosses the padding of the page on that side.
      for (const edge of block.bleed ?? []) drawn.style.setProperty(`margin-${edge}`, `${-padding}px`);
      drawn.style.transform = `translate(${block.shift.x}px, ${block.shift.y}px) rotate(${block.turn}deg)`;
      // The logo sets its own brand name; every other text is the block itself.
      if (block.size && block.content !== 'logo') {
        setText(drawn, settings[setAs[block.size]]);
        drawn.style.fontSize = `${sizeOf(guide, block.size)}px`;
      }
      if (block.colour) drawn.style.color = palette[block.colour].colour;
      // The band behind a highlighted title follows its lines, not the block: the title draws it itself.
      if (block.surface && block.content !== 'title') drawn.style.backgroundColor = palette[block.surface].colour;
      return drawn;
    }),
  );
  return page;
}

/** What one block of the specimen shows, before it is placed. */
function specimenBlock(block: SpecimenBlock, guide: BrandGuide, sourceImage: string | undefined, messages: Messages): HTMLElement {
  const { specimen, composition, palette, logo } = guide;
  const texts = messages.specimenTexts;
  switch (block.content) {
    case 'logo':
      return logoItem(logo, guide.typography.settings.headings, sizeOf(guide, block.size ?? 'title'), messages);
    case 'figure': {
      // The source image, cropped to the form of the brand guide; where there is none, the name of what belongs there,
      // unless the figure is the backdrop of the page: the name would lie under the text.
      const figure = element('div', 'sheet-specimen-figure', sourceImage || specimen.figure.veil ? '' : texts.figure);
      figure.style.aspectRatio = String(specimen.figure.aspect);
      // A figure that fills its place is as high as the rows it spans, and never flatter than its proportions.
      if (specimen.figure.fills) figure.style.alignSelf = 'stretch';
      else figure.style.width = `${specimen.figure.side * 100}%`;
      figure.style.borderRadius = `${specimen.figure.cornerRadius}px`;
      // An image that runs to an edge of the page has no edge of its own there to frame or to cast a shadow.
      if (!block.bleed) setOff(figure, guide);
      if (sourceImage) {
        const image = document.createElement('img');
        image.src = sourceImage;
        image.alt = texts.figure;
        if (specimen.figure.veil) {
          // Blurred, and a little larger than the figure, so that the blur has no soft edge to show.
          const { blur } = specimen.figure.veil;
          image.style.filter = `blur(${blur}px)`;
          image.style.inset = `${-2 * blur}px`;
          image.style.width = image.style.height = `calc(100% + ${4 * blur}px)`;
        }
        figure.append(image);
      }
      if (specimen.figure.veil) {
        const veil = element('div', 'sheet-specimen-veil');
        veil.style.backgroundColor = palette[specimen.figure.veil.role].colour;
        veil.style.opacity = String(specimen.figure.veil.opacity);
        if (specimen.figure.veil.fadeFrom !== undefined) {
          // Whole under the text, then thinner and thinner to the far edge of the page.
          const fading = `linear-gradient(to right, #000 ${specimen.figure.veil.fadeFrom * 100}%, transparent)`;
          veil.style.setProperty('-webkit-mask-image', fading);
          veil.style.setProperty('mask-image', fading);
        }
        figure.append(veil);
      }
      return figure;
    }
    case 'action': {
      const action = element('span', 'sheet-specimen-action', texts.action);
      action.style.borderRadius = `${composition.cornerRadius}px`;
      action.style.padding = `${stepOf(guide, specimen.surfacePadding.block)}px ${stepOf(guide, specimen.surfacePadding.inline)}px`;
      setOff(action, guide);
      return action;
    }
    case 'caption':
      return element('p', 'sheet-specimen-text', texts.caption(logo.brandName));
    case 'title': {
      const title = element('p', 'sheet-specimen-title');
      const words = element('span', 'sheet-specimen-title-words', texts.title);
      if (block.surface) {
        words.classList.add('is-highlighted');
        words.style.backgroundColor = palette[block.surface].colour;
      } else title.style.borderBottom = `${composition.decoration.underline}px solid ${palette[specimen.underline].colour}`;
      title.append(words);
      return title;
    }
    case 'body':
      return element('p', 'sheet-specimen-text', texts.body);
  }
}

/** Sets a surface off as the composition principle says: a rule around it, or a shadow under it. */
function setOff(surface: HTMLElement, guide: BrandGuide): void {
  const { frame, shadow } = guide.composition.decoration;
  const colour = guide.palette[guide.specimen.outline].colour;
  if (frame > 0) surface.style.border = `${frame}px solid ${colour}`;
  if (shadow.offset > 0) {
    surface.style.boxShadow = `${shadow.offset}px ${shadow.offset}px ${shadow.blur}px color-mix(in srgb, ${colour} ${shadow.strength * 100}%, transparent)`;
  }
}

/** The space a step of the spacing scale holds, in CSS pixels. */
function stepOf(guide: BrandGuide, name: SpacingStep['name']): number {
  return guide.spacingScale.find((step) => step.name === name)!.size;
}

/** A size of the type scale, in CSS pixels. */
function sizeOf(guide: BrandGuide, name: TypeSize['name']): number {
  return guide.typeScale.sizes.find((size) => size.name === name)!.size;
}

/** Sets the text of an element as the brand guide sets a size: family, weight, case, tracking and leading. */
function setText<Target extends HTMLElement>(target: Target, { family, weight, uppercase, tracking, leading }: TypeSetting): Target {
  // The generic family only shows while the file of the family is on its way.
  target.style.fontFamily = `'${family}', sans-serif`;
  target.style.fontWeight = String(weight);
  target.style.textTransform = uppercase ? 'uppercase' : 'none';
  target.style.letterSpacing = `${tracking}em`;
  target.style.lineHeight = String(leading);
  return target;
}

function element(tag: string, className: string, text = ''): HTMLElement {
  const created = document.createElement(tag);
  created.className = className;
  created.textContent = text;
  return created;
}
