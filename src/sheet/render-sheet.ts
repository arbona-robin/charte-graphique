import { LICENCE_NAMES, ROLES, type BrandGuide, type Composition, type Logo, type Role, type SpecimenBlock, type Specimen, type SpacingStep, type TypeSetting, type TypeSize, type UsedTypeface } from '../core/brand-guide.ts';
import './sheet.css';
import './typefaces.css';

/**
 * Text shown inside the brand guide, in the two languages of the tool.
 * To be moved into the shared message catalogue when it exists.
 */
const MESSAGES = {
  fr: {
    guide: 'charte graphique',
    roles: { background: 'fond', text: 'texte', primary: 'principale', secondary: 'secondaire', accent: 'accent' },
    palette: 'palette',
    contrast: (ratio: string, role: string) => `${ratio} avec ${role}`,
    accentShare: (share: string) => `${share} de la surface`,
    typography: 'typographie',
    uses: { headings: 'titres', body: 'texte courant' },
    weight: (use: string, weight: number, tracking: string) => `${use}\u00a0: graisse ${weight}, interlettrage ${tracking}\u00a0em`,
    leading: (leading: string) => `interligne ${leading}`,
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
    notes: { arrangement: 'disposition', image: 'image', forms: 'formes' },
    arrangements: {
      axis: (columns: number) => `Les éléments se centrent sur un même axe, au milieu de la hauteur, dans une grille de ${columns} colonnes.`,
      axisUnderImage: (columns: number) => `Les éléments se centrent sur un même axe, sous l’image qui prend toute la hauteur libre, dans une grille de ${columns} colonnes.`,
      edge: (columns: number) => `Les éléments s’alignent sur un même bord, le logo en haut et le reste en bas, dans une grille de ${columns} colonnes.`,
      free: (columns: number) => `Les éléments se placent librement dans une grille de ${columns} colonnes, sur toute la hauteur\u00a0: décalés, parfois inclinés, sans axe commun.`,
    },
    rhythms: { regular: 'Un même espace sépare tous les éléments.', varied: 'Les espaces entre les éléments varient.' },
    images: {
      contained: 'L’image tient dans les marges, à côté du texte.',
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
    guide: 'brand guide',
    roles: { background: 'background', text: 'text', primary: 'primary', secondary: 'secondary', accent: 'accent' },
    palette: 'palette',
    contrast: (ratio: string, role: string) => `${ratio} with ${role}`,
    accentShare: (share: string) => `${share} of the surface`,
    typography: 'typography',
    uses: { headings: 'headings', body: 'body' },
    weight: (use: string, weight: number, tracking: string) => `${use}: weight ${weight}, letter spacing ${tracking}\u00a0em`,
    leading: (leading: string) => `line height ${leading}`,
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
    notes: { arrangement: 'arrangement', image: 'image', forms: 'forms' },
    arrangements: {
      axis: (columns: number) => `Elements are centred on one axis, in the middle of the height, in a grid of ${columns} columns.`,
      axisUnderImage: (columns: number) => `Elements are centred on one axis, under the image, which takes all the free height, in a grid of ${columns} columns.`,
      edge: (columns: number) => `Elements are aligned on one edge, the logo at the top and the rest at the bottom, in a grid of ${columns} columns.`,
      free: (columns: number) => `Elements are placed freely in a grid of ${columns} columns, over the whole height: shifted, sometimes tilted, with no shared axis.`,
    },
    rhythms: { regular: 'The same space separates all the elements.', varied: 'The spaces between the elements vary.' },
    images: {
      contained: 'The image is held within the margins, beside the text.',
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
 * A sheet page is laid out at this width, in CSS pixels: A4 in landscape, 297 mm at 96 pixels
 * to the inch. The brand guide gives its sizes in pixels, so a sheet page is drawn at its true
 * size and scaled as a whole to the width the sheet has. The style sheet holds the same number.
 */
const SHEET_PAGE_WIDTH = 1123;

/** The sheets whose width is already watched: a sheet is drawn many times, and watched once. */
const watched = new WeakSet<HTMLElement>();

/** Scales the sheet pages to the width of the sheet, now and whenever that width changes. */
function fitSheetPages(sheet: HTMLElement): void {
  // The width as it is laid out, to a fraction of a pixel: rounded, it would leave a hairline beside a sheet page.
  const fit = () => sheet.style.setProperty('--sheet-page-scale', String(sheet.getBoundingClientRect().width / SHEET_PAGE_WIDTH));
  fit();
  if (watched.has(sheet)) return;
  watched.add(sheet);
  new ResizeObserver(fit).observe(sheet);
}

/**
 * Draws a brand guide into the sheet, as its sheet pages: a cover, then one subject a sheet
 * page, the spacing scale beside the composition principle it serves. It displays the object and decides nothing: which sheet page holds what is presentation.
 * The source image is not part of the brand guide: its address is handed over for the one
 * place it is shown, the figure of the specimen.
 */
export function renderSheet(sheet: HTMLElement, guide: BrandGuide, sourceImage?: string): void {
  const messages = document.documentElement.lang.startsWith('en') ? MESSAGES.en : MESSAGES.fr;
  const language = document.documentElement.lang || undefined;
  const decimal = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  const toThousandths = new Intl.NumberFormat(language, { maximumFractionDigits: 3 });
  const percent = new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 1 });

  // The sheet pages take their own colours from the brand guide they show.
  sheet.style.setProperty('--guide-background', guide.palette.background.colour);
  sheet.style.setProperty('--guide-text', guide.palette.text.colour);
  sheet.style.setProperty('--guide-accent', guide.palette.accent.colour);

  // And their own typefaces: running text everywhere, the setting of a heading on the headings.
  const { settings, sizes: setAs } = guide.typography;
  setText(sheet, settings.body, leadingOf(guide, 'body'));
  const titleSize = sizeOf(guide, 'title');
  const titleLeading = leadingOf(guide, 'title');
  // The largest size the brand guide has: the display size where the scale holds one, the title otherwise.
  const largest = guide.typeScale.sizes.at(-1)!;
  const largestSize = largest.size;
  const { logo } = guide;

  /** The heading of a sheet page, set as a title of the brand guide. */
  const heading = (text: string) => {
    const set = setText(element('h2', 'sheet-heading', text), settings.headings, titleLeading);
    set.style.fontSize = `${titleSize}px`;
    return set;
  };

  /** One sheet page: its heading, then what it holds. A bare one shows what it holds over its whole surface, its heading out of sight. */
  const sheetPage = (kind: string, title: string, holds: HTMLElement[], bare = false): HTMLElement => {
    const body = element('div', 'sheet-page-body');
    body.append(...holds);
    const content = element('div', 'sheet-page-content');
    content.append(heading(title), body);
    const drawn = element('section', `sheet-page sheet-page--${kind}`);
    if (bare) drawn.classList.add('is-bare');
    drawn.append(content);
    return drawn;
  };

  const families = element('ul', 'sheet-families');
  families.append(...guide.typography.families.map((family) => familyItem(family, guide, messages, decimal)));

  const roles = element('ul', 'sheet-roles');
  // The accent is as wide as its share of a surface, and never too narrow to read; the other roles share the rest.
  roles.style.gridTemplateColumns = ROLES.map((role) =>
    // In hundredths: tracks whose shares add up to less than one would leave a part of the width empty.
    role === 'accent' ? `minmax(150px, ${guide.accentShare * 100}fr)` : `minmax(0, ${((1 - guide.accentShare) * 100) / (ROLES.length - 1)}fr)`,
  ).join(' ');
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
  sizes.append(...[...guide.typeScale.sizes].reverse().map((size) => sizeItem(size, settings[setAs[size.name]], messages, decimal)));

  const steps = element('ul', 'sheet-steps');
  steps.append(...guide.spacingScale.map((step) => stepItem(step, messages)));

  // The cover: the logo above, the name of the document below in the largest size, and when it was made;
  // behind them the mark, very large and faint, cut by the edge.
  const motif = drawnMark(logo);
  motif.setAttribute('class', 'sheet-cover-motif');
  motif.setAttribute('aria-hidden', 'true');

  const coverTitle = heading(messages.guide);
  coverTitle.style.fontSize = `${largestSize}px`;
  coverTitle.style.lineHeight = String(largest.leading);
  const made = new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' }).format(new Date());
  const opening = element('div', 'sheet-cover-title');
  opening.append(coverTitle, element('p', 'sheet-note', `${logo.brandName} · ${made}`));
  const coverContent = element('div', 'sheet-page-content');
  coverContent.append(motif, logoItem(logo, settings.headings, sizeNamed(guide, 'title'), messages), opening);
  const cover = element('section', 'sheet-page sheet-page--cover');
  cover.append(coverContent);

  const largeLogo = logoItem(logo, settings.headings, largest, messages);
  largeLogo.classList.add('is-large');

  // The mark alone, at the sizes where the brand name no longer fits beside it.
  const markSizes = element('ul', 'sheet-mark-sizes');
  markSizes.append(
    ...MARK_SIZES.map((size) => {
      const small = drawnMark(logo);
      small.setAttribute('aria-hidden', 'true');
      small.setAttribute('width', String(size));
      small.setAttribute('height', String(size));
      const item = element('li', 'sheet-mark-size');
      item.append(small, element('code', 'sheet-value', `${size}px`));
      return item;
    }),
  );

  const spacing = element('div', 'sheet-spacing');
  spacing.append(element('h3', 'sheet-subheading', messages.spacingScale), steps);

  const pages = [
    cover,
    sheetPage('logo', messages.logo, [largeLogo, markSizes]),
    sheetPage('palette', messages.palette, [roles]),
    sheetPage('typography', messages.typography, [families]),
    sheetPage('type-scale', messages.typeScale, [sizes, element('p', 'sheet-note', messages.ratio(toThousandths.format(guide.typeScale.ratio)))]),
    sheetPage('composition', messages.composition, [compositionSchema(guide), spacing, compositionItem(guide.composition, messages)]),
    sheetPage('specimen', messages.specimen, [specimenItem(guide, sourceImage, messages)], true),
  ];

  // The foot of a sheet page: whose brand guide this is, and where the sheet page stands in it. The cover and a bare one have none.
  // Said once by the cover and by the order of the sheet pages: it is kept from assistive technology.
  const numbered = new Intl.NumberFormat(language, { minimumIntegerDigits: 2 });
  pages.forEach((drawn, rank) => {
    if (drawn === cover || drawn.classList.contains('is-bare')) return;
    const foot = element('p', 'sheet-page-foot');
    foot.setAttribute('aria-hidden', 'true');
    foot.append(
      element('span', '', `${logo.brandName} · ${messages.guide}`),
      element('span', '', `${numbered.format(rank + 1)} / ${numbered.format(pages.length)}`),
    );
    drawn.firstElementChild!.append(foot);
  });

  sheet.replaceChildren(...pages);
  sheet.hidden = false;
  fitSheetPages(sheet);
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

/**
 * One family: two letters of it set very large, its name and a sentence set in it, what the
 * brand guide sets in it and at which weight, then where to obtain it and under which licence.
 */
function familyItem({ name, uses, licence, source }: UsedTypeface, guide: BrandGuide, messages: Messages, decimal: Intl.NumberFormat): HTMLElement {
  const { settings } = guide.typography;
  // The letters show the drawing of the family, a capital and a lower case: they are no text to read,
  // and stand alone, without the leading of a line of text.
  const letters = setText(element('span', 'sheet-family-letters', 'Aa'), settings[uses[0]!], 1);
  letters.setAttribute('aria-hidden', 'true');
  const title = setText(element('span', 'sheet-family-name', name), settings[uses[0]!], leadingOf(guide, 'title'));
  title.style.fontSize = `${sizeOf(guide, 'title')}px`;
  // A name is what the visitor will look for: it keeps its own capitals, even where headings are in capitals; so do the letters.
  title.style.textTransform = letters.style.textTransform = 'none';
  // The sentence shows the accents, ligatures and punctuation of the family, in the setting of its last use.
  // Set larger than running text, it takes the leading of running text when that is its last use, that of the title otherwise.
  const sample = setText(element('p', 'sheet-family-sample', messages.sample), settings[uses.at(-1)!], leadingOf(guide, uses.at(-1) === 'body' ? 'body' : 'title'));

  const link = element('a', 'sheet-family-source', new URL(source).hostname) as HTMLAnchorElement;
  link.href = source;
  // The page keeps nothing: followed in place, the link would lose the brand guide.
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const obtain = element('p', 'sheet-family-obtain');
  obtain.append(messages.obtain.before, link, messages.obtain.after(LICENCE_NAMES[licence]));

  const item = element('li', 'sheet-family');
  const details = element('div', 'sheet-family-details');
  details.append(
    title,
    sample,
    ...uses.map((use) => element('p', 'sheet-family-use', messages.weight(messages.uses[use], settings[use].weight, decimal.format(settings[use].tracking)))),
    obtain,
  );
  item.append(letters, details);
  return item;
}

/** One size of the type scale: its name set at that size as the brand guide sets it, then its value, its leading and what it is used for. */
function sizeItem({ name, size, leading }: TypeSize, setting: TypeSetting, messages: Messages, decimal: Intl.NumberFormat): HTMLElement {
  const sample = setText(element('span', 'sheet-size-sample', messages.sizes[name].name), setting, leading);
  sample.style.fontSize = `${size}px`;

  const item = element('li', 'sheet-size');
  item.append(
    sample,
    element('code', 'sheet-value', `${size}px`),
    element('span', 'sheet-size-leading', messages.leading(decimal.format(leading))),
    element('span', 'sheet-size-use', messages.sizes[name].use),
  );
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
function logoItem({ brandName, mark }: Logo, setting: TypeSetting, { size, leading }: Pick<TypeSize, 'size' | 'leading'>, messages: Messages): HTMLElement {
  const drawn = drawnMark({ brandName, mark });
  drawn.setAttribute('class', 'sheet-mark');
  drawn.setAttribute('role', 'img');
  drawn.setAttribute('aria-label', messages.markOf(brandName));

  const name = setText(element('span', 'sheet-logo-name', brandName), setting, leading);
  name.style.fontSize = `${size}px`;

  const logo = element('div', 'sheet-logo');
  logo.append(drawn, name);
  return logo;
}

/** The mark of a logo, drawn. It is an SVG document of its own, the one the logo export will hold: it is read as such, never as markup of the page. */
function drawnMark({ mark }: Logo): Element {
  return document.importNode(new DOMParser().parseFromString(mark.svg, 'image/svg+xml').documentElement, true);
}

/** The sizes the mark is shown at when it stands alone, in CSS pixels: down to those of a tab icon, 32 and 16. */
const MARK_SIZES = [96, 48, 32, 16];

/** The sheet page of the composition principle is drawn smaller than the specimen it sums up, by this much. */
const SCHEMA_SCALE = 0.5;

/**
 * The composition principle, drawn: the specimen with each block as a plain bar, so that only
 * the arrangement shows. Every block stands where the brand guide puts it in the specimen.
 */
function compositionSchema(guide: BrandGuide): HTMLElement {
  const { specimen, composition } = guide;
  const scaled = (pixels: number) => `${pixels * SCHEMA_SCALE}px`;
  const padding = stepOf(guide, specimen.padding);

  const schema = element('div', 'sheet-schema');
  schema.setAttribute('aria-hidden', 'true');
  schema.style.gridTemplateColumns = `repeat(${composition.columns}, 1fr)`;
  schema.style.columnGap = scaled(stepOf(guide, specimen.gap));
  schema.style.gridTemplateRows = specimenRows(specimen);
  schema.style.padding = scaled(padding);

  schema.append(
    ...specimen.blocks.map((block) => {
      const bar = element('div', `sheet-schema-block sheet-schema-${block.content}`);
      bar.style.gridColumn = `${block.column} / span ${block.span}`;
      bar.style.gridRow = specimenRow(block, specimen);
      if (block.content === 'figure') {
        if (specimen.figure.fills) bar.style.placeSelf = 'stretch';
        else {
          if (specimen.figure.fitsRow) fitRow(bar, specimen.figure.side);
          else bar.style.width = `${specimen.figure.side * 100}%`;
          bar.style.justifySelf = block.align;
        }
        bar.style.aspectRatio = String(specimen.figure.aspect);
        setCorners(bar, specimen.figure.cornerRadius * SCHEMA_SCALE, specimen.figure.cornerShare);
      } else bar.style.justifySelf = block.align;
      if (block.spaceBefore) bar.style.marginTop = scaled(stepOf(guide, block.spaceBefore));
      for (const edge of block.bleed ?? []) bar.style.setProperty(`margin-${edge}`, scaled(-padding));
      bar.style.transform = `translate(${scaled(block.shift.x)}, ${scaled(block.shift.y)}) rotate(${block.turn}deg)`;
      return bar;
    }),
  );
  return schema;
}

/** The composition principle, in words, as three notes: the arrangement and the rhythm; the room of the image; the form and the decoration. */
function compositionItem({ arrangement, rhythm, columns, image, form, cornerRadius, decoration }: Composition, messages: Messages): HTMLElement {
  const { frame, shadow, underline, titleEmphasis } = decoration;
  const surfaces =
    frame > 0 ? messages.frame(frame) : shadow.offset > 0 ? messages.shadows[shadow.blur > 0 ? 'soft' : 'sharp'](shadow.offset) : messages.bare;

  const note = (title: string, ...sentences: string[]) => {
    const item = element('li', 'sheet-composition-note');
    item.append(element('strong', 'sheet-composition-note-title', title), element('p', '', sentences.join(' ')));
    return item;
  };
  const principle = element('ul', 'sheet-composition');
  principle.append(
    // A band of image above the text takes the free height: the text is then not in the middle of the height.
    note(messages.notes.arrangement, (arrangement === 'axis' && image === 'expansive' ? messages.arrangements.axisUnderImage : messages.arrangements[arrangement])(columns), messages.rhythms[rhythm]),
    note(messages.notes.image, messages.images[image]),
    note(messages.notes.forms, messages.forms[form](cornerRadius), surfaces, titleEmphasis === 'highlight' ? messages.highlight : messages.underline(underline)),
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
  page.style.gridTemplateRows = specimenRows(specimen);
  page.style.padding = `${padding}px`;

  page.append(
    ...specimen.blocks.map((block) => {
      const drawn = specimenBlock(block, guide, sourceImage, messages);
      drawn.classList.add('sheet-specimen-block');
      drawn.style.gridColumn = `${block.column} / span ${block.span}`;
      drawn.style.gridRow = specimenRow(block, specimen);
      // A figure that fills its place takes all its columns, and what it runs to beyond them; any other block stands where it is aligned.
      drawn.style.justifySelf = block.content === 'figure' && specimen.figure.fills ? 'stretch' : block.align;
      drawn.style.textAlign = block.align;
      if (block.spaceBefore) drawn.style.marginTop = `${stepOf(guide, block.spaceBefore)}px`;
      // A block that runs to an edge of the page crosses the padding of the page on that side.
      for (const edge of block.bleed ?? []) drawn.style.setProperty(`margin-${edge}`, `${-padding}px`);
      drawn.style.transform = `translate(${block.shift.x}px, ${block.shift.y}px) rotate(${block.turn}deg)`;
      // The logo sets its own brand name; every other text is the block itself.
      if (block.size && block.content !== 'logo') {
        setText(drawn, settings[setAs[block.size]], leadingOf(guide, block.size));
        drawn.style.fontSize = `${sizeOf(guide, block.size)}px`;
      }
      if (block.colour) drawn.style.color = palette[block.colour].colour;
      // The band behind a highlighted title follows its lines, not the block, and the figure shows its colour on its own surface: each draws it itself.
      if (block.surface && block.content !== 'title' && block.content !== 'figure') drawn.style.backgroundColor = palette[block.surface].colour;
      return drawn;
    }),
  );
  return page;
}

/**
 * The rows of the grid of the specimen: a track for each gap and each row of the brand guide, top to
 * bottom, the gap above the first row first. A gap is no higher than its share of the free height;
 * a row is as high as what it holds, and grows by its share. The shares are counted in hundredths:
 * tracks whose shares add up to less than one would leave a part of the height to no one.
 */
function specimenRows({ freeHeight }: Specimen): string {
  return freeHeight.map((share, at) => (at % 2 === 0 ? `minmax(0, ${share * 100}fr)` : share > 0 ? `minmax(auto, ${share * 100}fr)` : 'auto')).join(' ');
}

/**
 * Where a block stands in those rows: row `n` of the brand guide is track `2n`, between two gaps. A
 * block that runs to the top or the bottom edge of the page runs over the gap there too.
 */
function specimenRow({ row, rows, bleed = [] }: SpecimenBlock, { freeHeight }: Specimen): string {
  const start = bleed.includes('top') ? 1 : 2 * row;
  const end = bleed.includes('bottom') ? freeHeight.length + 1 : 2 * (row + rows - 1) + 1;
  return `${start} / ${end}`;
}

/** What one block of the specimen shows, before it is placed. */
function specimenBlock(block: SpecimenBlock, guide: BrandGuide, sourceImage: string | undefined, messages: Messages): HTMLElement {
  const { specimen, composition, palette, logo } = guide;
  const texts = messages.specimenTexts;
  switch (block.content) {
    case 'logo':
      return logoItem(logo, guide.typography.settings.headings, sizeNamed(guide, block.size ?? 'title'), messages);
    case 'figure': {
      // The source image, cropped to the form of the brand guide; where there is none, the name of what belongs there,
      // unless the figure is the backdrop of the page: the name would lie under the text.
      // The figure is the place; its surface, inside it, is what shows: rounded, framed, holding the image.
      const figure = element('div', 'sheet-specimen-figure');
      const surface = element('div', 'sheet-specimen-figure-surface', sourceImage || specimen.figure.veil ? '' : texts.figure);
      figure.append(surface);
      figure.style.aspectRatio = String(specimen.figure.aspect);
      // A figure that fills its place is as high as the rows it spans; when the page is full, it gives up height to the text (sheet.css).
      if (specimen.figure.fills) figure.style.alignSelf = 'stretch';
      else if (specimen.figure.fitsRow) fitRow(figure, specimen.figure.side);
      else figure.style.width = `${specimen.figure.side * 100}%`;
      setCorners(figure, specimen.figure.cornerRadius, specimen.figure.cornerShare);
      if (block.surface) surface.style.backgroundColor = palette[block.surface].colour;
      // An image that runs to an edge of the page has no edge of its own there to frame or to cast a shadow.
      if (!block.bleed) setOff(surface, guide);
      if (sourceImage) {
        const image = document.createElement('img');
        image.src = sourceImage;
        image.alt = texts.figure;
        if (!specimen.figure.veil) cropAround(image, specimen.figure.focus);
        if (specimen.figure.veil) {
          // Blurred, and a little larger than the figure, so that the blur has no soft edge to show.
          const { blur } = specimen.figure.veil;
          image.style.filter = `blur(${blur}px)`;
          image.style.inset = `${-2 * blur}px`;
          image.style.width = image.style.height = `calc(100% + ${4 * blur}px)`;
        }
        surface.append(image);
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
        surface.append(veil);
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

/**
 * Makes a figure as high as its row, its width following from its proportions, and no wider than the
 * share of its columns the brand guide gives it.
 */
function fitRow(figure: HTMLElement, side: number): void {
  figure.style.alignSelf = 'stretch';
  figure.style.width = 'auto';
  figure.style.maxWidth = `${side * 100}%`;
}

/**
 * Crops the image around the part the brand guide shows: that part fills the figure, centred, and the
 * image never ends inside it. The style sheet does the arithmetic from the size of the figure; it
 * needs the proportions of the image, known once it is decoded. Until then the image fills the figure from its centre.
 */
function cropAround(image: HTMLImageElement, { x, y, width, height }: Specimen['figure']['focus']): void {
  for (const [name, value] of Object.entries({ x, y, width, height })) image.style.setProperty(`--focus-${name}`, String(value));
  const crop = () => {
    image.style.setProperty('--image-aspect', String(image.naturalWidth / image.naturalHeight));
    image.classList.add('is-cropped');
  };
  if (image.complete && image.naturalWidth > 0) crop();
  else image.addEventListener('load', crop, { once: true });
}

/**
 * Gives a figure the corners of the brand guide: a share of its shorter side, never less than a
 * radius in pixels. Only the page knows the size of a figure that fills its place: the style sheet
 * reads the two values from the figure, measured as a container.
 */
function setCorners(figure: HTMLElement, radius: number, share: number): void {
  figure.style.setProperty('--corner-radius', `${radius}px`);
  figure.style.setProperty('--corner-share', String(share));
}

/** Sets a surface off as the composition principle says: a rule around it, or a shadow under it. */
function setOff(surface: HTMLElement, guide: BrandGuide): void {
  const { frame, shadow } = guide.composition.decoration;
  const colour = guide.palette[guide.specimen.outline].colour;
  if (frame > 0) surface.style.border = `${frame}px solid ${colour}`;
  if (shadow.offset > 0) {
    // The farthest layer as the brand guide states it; each nearer one a third as far and as spread.
    const tint = `color-mix(in srgb, ${colour} ${shadow.strength * 100}%, transparent)`;
    surface.style.boxShadow = Array.from({ length: shadow.layers }, (_, nearer) => {
      const share = 1 / 3 ** nearer;
      return `${shadow.offset * share}px ${shadow.offset * share}px ${shadow.blur * share}px ${tint}`;
    }).join(', ');
  }
}

/** The space a step of the spacing scale holds, in CSS pixels. */
function stepOf(guide: BrandGuide, name: SpacingStep['name']): number {
  return guide.spacingScale.find((step) => step.name === name)!.size;
}

/** A size of the type scale, in CSS pixels. */
function sizeOf(guide: BrandGuide, name: TypeSize['name']): number {
  return sizeNamed(guide, name).size;
}

/** The leading of a size of the type scale. */
function leadingOf(guide: BrandGuide, name: TypeSize['name']): number {
  return sizeNamed(guide, name).leading;
}

/** A size of the type scale, by its name. */
function sizeNamed(guide: BrandGuide, name: TypeSize['name']): TypeSize {
  return guide.typeScale.sizes.find((size) => size.name === name)!;
}

/** Sets the text of an element as the brand guide sets a size: family, weight, case and tracking, and the leading of that size. */
function setText<Target extends HTMLElement>(target: Target, { family, generic, weight, uppercase, tracking }: TypeSetting, leading: number): Target {
  // The generic family only shows while the file of the family is on its way.
  target.style.fontFamily = `'${family}', ${generic}`;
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
