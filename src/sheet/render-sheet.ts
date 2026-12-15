import { LICENCE_NAMES, ROLES, type BrandGuide, type Logo, type Role, type SizeName, type SpacingStep, type TypeSetting, type TypeSize, type UsedTypeface } from '../core/brand-guide.ts';
import { CATALOGUE, type Language, type SheetMessages as Messages } from '../messages/catalogue.ts';
import { formatsFor, type Formats } from '../messages/formats.ts';
import { cardFaces, cardTitleSize, filledButton, motifInOneColour, outlinedButton, titleSizeInUse, withLabels } from './application.ts';
import { fittingSizeUpTheScale, sizesUpTheScale } from './cover-title.ts';
import './sheet.css';
import './typefaces.css';



/**
 * A sheet page is laid out at this width, in CSS pixels: A4 in landscape, 297 mm at 96 pixels
 * to the inch. The brand guide gives its sizes in pixels, so a sheet page is drawn at its true
 * size and scaled as a whole to the width the sheet has. The style sheet holds the same number.
 */
const SHEET_PAGE_WIDTH = 1123;

/** The namespace of the drawings the sheet makes itself. */
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** The logo on the cover is a signature: the whole logo, its mark, its gap and its name, at this share of its size elsewhere. */
const SIGNATURE = 0.6;

/** Text is never set under this size (the type scale's own floor). */
const SMALLEST_TEXT = 12;

/** What watches the line of the title of the cover drawn last. */
let coverWatch: ResizeObserver | undefined;

/** The largest size the title of the cover may take, in CSS pixels. */
const LARGEST_COVER_TITLE = 240;

/**
 * Sets the title of the cover at the largest size up the scale at which it holds on its line, measured as laid out:
 * again when its line changes width, as when the sheet is first shown, and once the typefaces have loaded.
 */
function fitCoverTitle(title: HTMLElement, sizes: number[]): void {
  // The sheet is drawn anew at every change: the line of the cover drawn before is no longer watched.
  coverWatch?.disconnect();
  const line = title.parentElement!;
  const fit = () => {
    if (line.clientWidth === 0) return;
    const fits = (size: number) => {
      title.style.fontSize = `${size}px`;
      return title.scrollWidth <= line.clientWidth;
    };
    title.style.fontSize = `${fittingSizeUpTheScale(sizes, fits)}px`;
  };
  fit();
  coverWatch = new ResizeObserver(fit);
  coverWatch.observe(line);
  void document.fonts?.ready.then(fit);
}

/**
 * Sets the brand name on the recto at the largest size up the scale at which it holds on one line; a name too
 * long for one line at the scale's largest size goes on two, at that size. Again once the typefaces have loaded.
 */
function fitCardName(name: HTMLElement, sizes: number[]): void {
  const fit = () => {
    name.style.whiteSpace = 'nowrap';
    const fits = (size: number) => {
      name.style.fontSize = `${size}px`;
      return name.scrollWidth <= CARD_NAME_WIDTH;
    };
    const size = fittingSizeUpTheScale(sizes, fits);
    name.style.fontSize = `${size}px`;
    if (!fits(size)) name.style.whiteSpace = 'normal';
  };
  fit();
  void document.fonts?.ready.then(fit);
}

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
 * page, the type scale and the spacing scale together on one (#49). It displays the object and
 * decides nothing: which sheet page holds what is presentation.
 */
export function renderSheet(sheet: HTMLElement, guide: BrandGuide, language: Language): void {
  const messages = CATALOGUE[language].sheet;
  const formats = formatsFor(language);

  // The sheet pages take their own colours from the brand guide they show.
  sheet.style.setProperty('--guide-background', guide.palette.background.colour);
  sheet.style.setProperty('--guide-text', guide.palette.text.colour);
  sheet.style.setProperty('--guide-accent', guide.palette.accent.colour);

  // And their own typefaces: running text everywhere, the setting of a heading on the headings.
  const { settings } = guide.typography;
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

  /** One sheet page: its heading, then what it holds. */
  const sheetPage = (kind: string, title: string, holds: HTMLElement[]): HTMLElement => {
    const body = element('div', 'sheet-page-body');
    body.append(...holds);
    const content = element('div', 'sheet-page-content');
    content.append(heading(title), body);
    const drawn = element('section', `sheet-page sheet-page--${kind}`);
    drawn.append(content);
    return drawn;
  };

  const families = element('ul', 'sheet-families');
  families.append(...guide.typography.families.map((family) => familyItem(family, guide, messages, formats)));

  // Four roles as bars of the same width, the background as the page itself (sheet.css, #50); the accent's share of a surface is said in its text.
  const roles = element('ul', 'sheet-roles');
  const accentShare = formats.percent(guide.accentShare);
  roles.append(
    ...ROLES.map((role) => {
      const item = roleItem(guide, role, messages, formats);
      if (role === 'accent') item.append(element('span', 'sheet-role-share', messages.accentShare(accentShare)));
      return item;
    }),
  );

  // The tables of the type and spacing page: the sizes, largest first, the steps, smallest first, and the corners.
  // The type scale, as a text set at its sizes with the spacing applied between them, and its ratio under it.
  const typeAndSpacing = element('div', 'sheet-type-and-spacing');
  typeAndSpacing.append(typeAndSpacingText(guide, messages, formats), element('p', 'sheet-note', messages.ratio(formats.thousandths(guide.typeScale.ratio))));

  // The spacing scale on the left, the corners drawn large on the right.
  const steps = element('ul', 'sheet-steps');
  steps.append(...guide.spacingScale.map((step) => stepItem(step, messages)));
  const spacingTable = table(messages.spacingScale, steps);
  const cornersTable = table(messages.corners, cornerItem(guide.cornerRadius, messages, formats));

  // The cover (#57): the logo above, small, as a signature; the name of the document below, on one line, as
  // large as the line lets it be up the type scale (cover-title.ts), and when it was made; behind them the mark,
  // very large and faint, cut by the edge. The brand name is said once, by the logo.
  const motif = drawnMark(logo);
  motif.setAttribute('class', 'sheet-cover-motif');
  motif.setAttribute('aria-hidden', 'true');

  const coverTitle = heading(messages.guide);
  coverTitle.classList.add('sheet-cover-heading');
  coverTitle.style.fontSize = `${largestSize}px`;
  const made = formats.monthYear(new Date());
  const opening = element('div', 'sheet-cover-title');
  opening.append(coverTitle, element('p', 'sheet-note', made));
  const signature = logoItem(logo, settings.headings, { size: Math.max(SMALLEST_TEXT, Math.round(titleSize * SIGNATURE)), leading: titleLeading }, messages);
  signature.classList.add('is-signature');
  const coverContent = element('div', 'sheet-page-content');
  coverContent.append(motif, signature, opening);
  const cover = element('section', 'sheet-page sheet-page--cover');
  cover.append(coverContent);
  const coverSizes = sizesUpTheScale(largestSize, guide.typeScale.ratio, LARGEST_COVER_TITLE);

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

  const card = businessCard(guide, messages);
  const pages = [
    cover,
    sheetPage('logo', messages.logo, [largeLogo, markSizes]),
    sheetPage('palette', messages.palette, [roles]),
    sheetPage('typography', messages.typography, [families]),
    sheetPage('type-and-spacing', messages.typeAndSpacing, [typeAndSpacing]),
    sheetPage('spacing-and-corners', messages.spacingAndCorners, [spacingTable, cornersTable]),
    sheetPage('in-use', messages.inUse, [inUse(guide, messages)]),
    sheetPage('business-card', messages.businessCard, [card.drawn]),
  ];

  // The foot of a sheet page: whose brand guide this is, and where the sheet page stands in it. The cover has none.
  // Said once by the cover and by the order of the sheet pages: it is kept from assistive technology.
  pages.forEach((drawn, rank) => {
    if (drawn === cover) return;
    const foot = element('p', 'sheet-page-foot');
    foot.setAttribute('aria-hidden', 'true');
    foot.append(
      element('span', '', `${logo.brandName} · ${messages.guide}`),
      element('span', '', `${formats.twoDigits(rank + 1)} / ${formats.twoDigits(pages.length)}`),
    );
    drawn.firstElementChild!.append(foot);
  });

  sheet.replaceChildren(...pages);
  fitCoverTitle(coverTitle, coverSizes);
  fitCardName(card.name, card.sizes);
  sheet.hidden = false;
  fitSheetPages(sheet);
}

/**
 * One role: a bar of its colour, then its name, its value and the contrast it reaches with the
 * role it is paired with. The background has no bar: the sheet page is its colour.
 */
function roleItem(guide: BrandGuide, role: Role, messages: Messages, formats: Formats): HTMLElement {
  const { colour, pairedWith, contrast } = guide.palette[role];

  const item = element('li', `sheet-role sheet-role--${role}`);
  if (role !== 'background') {
    const bar = element('div', 'sheet-role-bar');
    bar.style.backgroundColor = colour;
    item.append(bar);
  }
  item.append(
    element('span', 'sheet-role-name', messages.roles[role]),
    element('code', 'sheet-value', colour),
    element('span', 'sheet-role-contrast', messages.contrast(`${formats.decimal(contrast)}:1`, messages.roles[pairedWith])),
  );
  return item;
}

/**
 * One family: two letters of it set very large, its name and a sentence set in it, what the
 * brand guide sets in it and at which weight, then where to obtain it and under which licence.
 */
function familyItem({ name, uses, licence, source }: UsedTypeface, guide: BrandGuide, messages: Messages, formats: Formats): HTMLElement {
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
    ...uses.map((use) => element('p', 'sheet-family-use', messages.weight(messages.uses[use], settings[use].weight, formats.decimal(settings[use].tracking)))),
    obtain,
  );
  item.append(letters, details);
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

/** A table of the type and spacing page: its heading over a rule, then what it holds. */
function table(title: string, ...holds: HTMLElement[]): HTMLElement {
  const drawn = element('div', 'sheet-table');
  drawn.append(element('h3', 'sheet-subheading', title), ...holds);
  return drawn;
}

/**
 * The text of the type and spacing page: the brand name at the largest size of the scale, then a
 * title where that size is the display size, two sections and a caption, each set at its size of
 * the type scale, as far as the scale holds them, so that every size appears once at least. Each line
 * is noted with the name of its size, its size and leading, beside it; each space between two of them
 * is drawn as a band, its step of the spacing scale noted at the end of the band.
 */
function typeAndSpacingText(guide: BrandGuide, messages: Messages, formats: Formats): HTMLElement {
  const { settings, sizes: setAs } = guide.typography;
  const has = (name: SizeName) => guide.typeScale.sizes.some((size) => size.name === name);
  const { title, sections, paragraphs, caption } = messages.typeAndSpacingText;
  // The sections take the headings the scale holds under the title: the larger for the first, the smaller for the second.
  const sectionSizes = (['heading', 'subheading'] as const).filter(has);

  const text = element('div', 'sheet-sample');
  const line = (name: SizeName, words: string) => {
    const { size, leading } = sizeNamed(guide, name);
    const set = setText(element('p', 'sheet-sample-text', words), settings[setAs[name]], leading);
    set.style.fontSize = `${size}px`;
    text.append(set, element('code', 'sheet-sample-size', `${messages.sizes[name].name} · ${size}/${formats.decimal(leading)}`));
  };
  const space = (step: SpacingStep['name']) => {
    const band = element('div', 'sheet-sample-space');
    band.style.height = `${stepOf(guide, step)}px`;
    band.append(element('code', 'sheet-sample-step', `${step} · ${stepOf(guide, step)}px`));
    text.append(band);
  };

  if (has('display')) {
    line('display', guide.logo.brandName);
    space('m');
    line('title', title);
  } else line('title', guide.logo.brandName);
  sections.forEach((section, rank) => {
    space(rank === 0 ? 'l' : 'm');
    const sectionSize = sectionSizes[rank] ?? sectionSizes[0];
    if (sectionSize) {
      line(sectionSize, section);
      space('s');
    }
    line('body', paragraphs[rank]!);
  });
  if (has('caption')) {
    space('m');
    line('caption', caption);
  }
  return text;
}

/**
 * The radius the corner's arc is drawn at, whatever its true radius: the drawing is enlarged by the
 * whole factor that brings it nearest, so that a small radius shows as well as a large one, and the
 * straight lines are only the start of the edges. 24 pixels drawn ten times larger, as the author chose.
 */
const CORNER_ARC = 240;
/** The side of the square the drawing of the corner holds, in CSS pixels: the circle of the largest radius fits in it, with the start of its straight lines. */
const CORNER_SIDE = 380;

/**
 * The corners of the brand guide: the top-right corner of a surface, drawn large and close on the arc,
 * its edge thick, the circle of its radius dotted and cut at the edges of the drawing, the radius itself
 * in the accent, noted; then, small, its CSS value and how much the drawing is enlarged. A square corner
 * is drawn square, with no circle.
 */
function cornerItem(radius: number, messages: Messages, formats: Formats): HTMLElement {
  const zoom = radius > 0 ? Math.max(1, Math.round(CORNER_ARC / radius)) : 1;
  const drawn = radius * zoom;
  const centre = { x: CORNER_SIDE - drawn, y: drawn };
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('class', 'sheet-corner');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', `0 0 ${CORNER_SIDE} ${CORNER_SIDE}`);
  svg.setAttribute('width', String(CORNER_SIDE));
  svg.setAttribute('height', String(CORNER_SIDE));
  const shape = (tag: string, attributes: Record<string, string | number>, text?: string) => {
    const made = document.createElementNS(SVG_NAMESPACE, tag);
    for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, String(value));
    if (text) made.textContent = text;
    svg.append(made);
  };
  // The circle of the radius is cut at the edges of the drawing, as large as the zoom makes it.
  const clip = document.createElementNS(SVG_NAMESPACE, 'clipPath');
  clip.id = 'sheet-corner-frame';
  const frame = document.createElementNS(SVG_NAMESPACE, 'rect');
  for (const [name, value] of Object.entries({ x: 0, y: 0, width: CORNER_SIDE, height: CORNER_SIDE })) frame.setAttribute(name, String(value));
  clip.append(frame);
  svg.append(clip);
  if (drawn > 0) {
    const reach = drawn * Math.SQRT1_2;
    shape('circle', { class: 'sheet-corner-circle', cx: centre.x, cy: centre.y, r: drawn, 'clip-path': 'url(#sheet-corner-frame)' });
    shape('line', { class: 'sheet-corner-radius', x1: centre.x, y1: centre.y, x2: centre.x + reach, y2: centre.y - reach });
    shape('circle', { class: 'sheet-corner-centre', cx: centre.x, cy: centre.y, r: 3 });
    shape('text', { class: 'sheet-corner-label', x: centre.x - 12, y: centre.y + 22, 'text-anchor': 'end' }, `r ${radius}px`);
  }
  shape('path', { class: 'sheet-corner-edge', d: `M0 0 H${CORNER_SIDE - drawn} A${drawn} ${drawn} 0 0 1 ${CORNER_SIDE} ${drawn} V${CORNER_SIDE}` });

  const caption = element('p', 'sheet-corner-caption', `border-radius: ${radius}${radius > 0 ? 'px' : ''} · ${messages.enlarged(formats.decimal(zoom))}`);
  const item = element('div', 'sheet-corner-item');
  item.append(svg, caption);
  return item;
}

/** The logo: the mark, then the brand name set as a title of the brand guide; a mark that holds the name alone, the logo on its own. */
function logoItem({ brandName, mark }: Logo, setting: TypeSetting, { size, leading }: Pick<TypeSize, 'size' | 'leading'>, messages: Messages): HTMLElement {
  const drawn = drawnMark({ brandName, mark });
  drawn.setAttribute('class', 'sheet-mark');
  drawn.setAttribute('role', 'img');
  // A mark that holds the name is read as the name itself.
  drawn.setAttribute('aria-label', mark.holdsName ? brandName : messages.markOf(brandName));
  if (mark.holdsName) {
    const alone = element('div', 'sheet-logo');
    alone.append(drawn);
    return alone;
  }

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

/** The largest size the title of the application page may take, in CSS pixels: three lines of it fit beside the card. */
const LARGEST_TITLE_IN_USE = 72;

/**
 * The brand guide in use (#61, docs/adr/0016): the opening of a website, in a composition drawn once, filled with the
 * brand guide's values alone (application.ts): a title, a paragraph and two buttons, and a card in the secondary
 * colour, at the foot of the sheet page under its heading. Sample content: assistive technology reads
 * it as text.
 */
function inUse(guide: BrandGuide, messages: Messages): HTMLElement {
  const text = messages.inUseText;
  const { headings, body: running } = guide.typography.settings;
  const body = sizeNamed(guide, 'body');
  const caption = guide.typeScale.sizes.find((size) => size.name === 'caption') ?? body;
  const sized = <Target extends HTMLElement>(target: Target, setting: TypeSetting, { size, leading }: Pick<TypeSize, 'size' | 'leading'>) => {
    setText(target, setting, leading).style.fontSize = `${size}px`;
    return target;
  };
  const radius = `${guide.cornerRadius}px`;
  const filled = filledButton(guide.palette);
  const button = (label: string, outlined: boolean) => {
    const drawn = sized(element('span', 'sheet-use-button', label), running, { size: body.size, leading: 1 });
    drawn.style.borderRadius = radius;
    if (outlined) {
      const outline = outlinedButton(guide.palette);
      drawn.style.color = outline;
      drawn.style.boxShadow = `inset 0 0 0 1.5px ${outline}`;
    } else {
      drawn.style.background = filled.fill;
      drawn.style.color = filled.label;
    }
    return drawn;
  };
  const labels = withLabels(guide.typography.hierarchy);
  const label = (said: string) => sized(element('p', 'sheet-use-label', said), headings, { size: caption.size, leading: 1 });

  // The opening: the label where the brand guide sets its levels apart by case, the title, the paragraph, the two buttons.
  // No bar and no rule of its own: the heading of the sheet page and its rule are the only ones (the author's choice).
  const title = sized(element('p', 'sheet-use-title', text.title), headings, { size: titleSizeInUse(guide.typeScale, LARGEST_TITLE_IN_USE), leading: guide.typeScale.sizes.at(-1)!.leading });
  const actions = element('div', 'sheet-use-actions');
  actions.append(button(text.primary, false), button(text.secondary, true));
  const opening = element('div', 'sheet-use-opening');
  opening.style.gap = `${stepOf(guide, 'm')}px`;
  opening.append(...(labels ? [label(text.label)] : []), title, element('p', 'sheet-use-text', text.text), actions);

  // The card, in the secondary colour: the date as its title, under the label where there is one.
  const card = element('div', 'sheet-use-card');
  card.style.background = guide.palette.secondary.colour;
  card.style.color = guide.palette[guide.palette.secondary.pairedWith].colour;
  card.style.borderRadius = radius;
  // A label in the card only when it is smaller than the card's title: on a scale of running text and the title alone, both
  // would be at the size of running text, the same twice.
  const cardTitle = cardTitleSize(guide.typeScale);
  const cardLabel = labels && caption.size < cardTitle.size;
  card.append(
    ...(cardLabel ? [label(text.cardLabel)] : []),
    sized(element('p', 'sheet-use-card-title', text.cardTitle), headings, cardTitle),
    element('p', 'sheet-use-card-text', cardLabel ? text.cardText : text.cardTextAlone),
  );
  const hero = element('div', 'sheet-use-hero');
  hero.append(opening, card);

  const composition = element('div', 'sheet-use');
  composition.append(hero);
  return composition;
}

/** The width the brand name may take on the recto of the business card, at the card's own size, in CSS pixels. */
const CARD_NAME_WIDTH = 642 - 2 * 56;

/** The largest size the brand name may take on the recto, in CSS pixels. */
const LARGEST_CARD_NAME = 220;

/**
 * The business card (#62, docs/adr/0017): a recto and a verso, each a field of one colour. The recto a field of
 * whichever of the primary and the secondary stands farther from the background, the brand name as large as the
 * card lets it be up the type scale, and behind it the mark, very large and faint, cut by the edge, as on the cover;
 * the verso a field of the other, a name, a role and three lines, in the colour the palette pairs with the field.
 */
function businessCard(guide: BrandGuide, messages: Messages): { drawn: HTMLElement; name: HTMLElement; sizes: number[] } {
  const { headings, body: running } = guide.typography.settings;
  const faces = cardFaces(guide.palette);
  const on = (role: 'primary' | 'secondary') => guide.palette[guide.palette[role].pairedWith].colour;
  const caption = guide.typeScale.sizes.find((size) => size.name === 'caption') ?? sizeNamed(guide, 'body');
  const sized = <Target extends HTMLElement>(target: Target, setting: TypeSetting, size: number, leading = 1) => {
    setText(target, setting, leading).style.fontSize = `${size}px`;
    return target;
  };
  const face = (role: 'primary' | 'secondary') => {
    const drawn = element('div', 'sheet-card');
    drawn.style.background = guide.palette[role].colour;
    drawn.style.color = on(role);
    return drawn;
  };

  // The recto: the faint mark, in its own colours unless one of them is the field's, then the brand name.
  const recto = face(faces.recto);
  const motif = drawnMark(guide.logo);
  motif.setAttribute('class', 'sheet-card-motif');
  motif.setAttribute('aria-hidden', 'true');
  if (motifInOneColour(guide.logo.mark.svg, guide.palette[faces.recto].colour)) {
    for (const part of motif.querySelectorAll('*')) {
      for (const attribute of ['fill', 'stroke']) {
        const value = part.getAttribute(attribute);
        if (!value || value === 'none') continue;
        part.setAttribute(attribute, value.toLowerCase() === guide.palette.background.colour.toLowerCase() ? 'none' : 'currentColor');
      }
    }
  }
  const largest = guide.typeScale.sizes.at(-1)!;
  const name = sized(element('p', 'sheet-card-name', guide.logo.brandName), headings, largest.size, largest.leading);
  recto.append(motif, name);

  // The verso: a name, a role and three lines.
  const verso = face(faces.verso);
  const text = messages.cardText;
  const lines = element('div', 'sheet-card-lines');
  lines.append(...text.lines.map((line) => sized(element('p', '', line), running, caption.size)));
  const details = element('div', 'sheet-card-details');
  details.append(sized(element('p', '', text.name), headings, cardTitleSize(guide.typeScale).size), sized(element('p', '', text.role), headings, caption.size), lines);
  verso.append(details);

  // Each face at three quarters of the card's own size, named under it.
  const shown = (drawn: HTMLElement, said: string) => {
    const holder = element('figure', 'sheet-card-face');
    const frame = element('div', 'sheet-card-frame');
    frame.append(drawn);
    holder.append(frame, element('figcaption', 'sheet-note', said));
    return holder;
  };
  const both = element('div', 'sheet-card-faces');
  both.append(shown(recto, messages.cardFaces.recto), shown(verso, messages.cardFaces.verso));
  return { drawn: both, name, sizes: sizesUpTheScale(largest.size, guide.typeScale.ratio, LARGEST_CARD_NAME) };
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
