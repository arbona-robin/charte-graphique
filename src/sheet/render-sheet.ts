import { LICENCE_NAMES, ROLES, type BrandGuide, type Logo, type Role, type SizeName, type SpacingStep, type TypeSetting, type TypeSize, type UsedTypeface } from '../core/brand-guide.ts';
import { CATALOGUE, type Language, type SheetMessages as Messages } from '../messages/catalogue.ts';
import { formatsFor, type Formats } from '../messages/formats.ts';
import { coverNameSetting, sizesUpTheScale, type CoverNameLines } from './cover-name.ts';
import { fieldColours, motifInOneColour, pageFields, type FieldRole } from './fields.ts';
import { sampleEnlargement, type SampleTextKind } from './sample-enlargement.ts';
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

/** What watches the drawing of each sheet, for what it fits to be fitted again: released when the sheet is drawn anew. */
const drawingWatches = new WeakMap<HTMLElement, ResizeObserver[]>();

/** The largest size the brand name on the cover may take, in CSS pixels: working value, the prototype's the author chose (#64). */
const LARGEST_COVER_NAME = 300;

/**
 * Fits a part of the sheet's drawing as laid out (the brand name on the cover, the text of the type and spacing
 * page): now, again when the element it fits in changes size, as when the sheet is first shown, and once the
 * typefaces have loaded. While that element is not laid out there is nothing to measure, and nothing is fitted.
 */
function fitAsLaidOut(sheet: HTMLElement, within: HTMLElement, fit: () => void): void {
  const fitOnceLaidOut = () => {
    if (within.clientWidth === 0) return;
    fit();
    // Asked after the fit, whose layout is what starts the loading of a typeface: a sheet shown late has its faces load late.
    void document.fonts?.ready.then(fit);
  };
  fitOnceLaidOut();
  const watch = new ResizeObserver(fitOnceLaidOut);
  watch.observe(within);
  drawingWatches.get(sheet)!.push(watch);
}

/**
 * The fit of the brand name on the cover: at the size and on the lines cover-name.ts chooses, measured as laid out.
 * It holds at a size when it is no wider than its line, on no more lines than asked, and the cover does not overflow.
 */
function fitCoverName(name: HTMLElement, sizes: number[]): () => void {
  const cover = name.parentElement!;
  const setAt = (size: number, lines: CoverNameLines) => {
    name.style.fontSize = `${size}px`;
    name.style.whiteSpace = lines === 1 ? 'nowrap' : 'normal';
    // Between words on two lines; anywhere, so as never to be cut, when no size holds two.
    name.style.overflowWrap = lines === 'as many as needed' ? 'anywhere' : 'normal';
  };
  return () => {
    const holds = (size: number, lines: 1 | 2) => {
      setAt(size, lines);
      // The name is set on a leading of 1: its height counts its lines.
      return name.scrollWidth <= name.clientWidth && Math.round(name.offsetHeight / size) <= lines && cover.scrollHeight <= cover.clientHeight;
    };
    const { size, lines } = coverNameSetting(sizes, holds);
    setAt(size, lines);
  };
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
 * Draws a brand guide into the sheet, as its six sheet pages: a cover, then one subject a sheet page, the
 * cover and the typography page each one field of the primary or the secondary (#64). It displays the object
 * and decides nothing: which sheet page holds what is presentation.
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

  // The type scale, as a text set at its sizes with the spacing applied between them, enlarged as the page lets it be, and its ratio under it.
  const typeAndSpacing = typeAndSpacingDrawing(guide, messages, formats);

  // The spacing scale on the left, the corners drawn large on the right.
  const steps = element('ul', 'sheet-steps');
  steps.append(...guide.spacingScale.map((step) => stepItem(step, messages)));
  const spacingTable = table(messages.spacingScale, steps);
  const cornersTable = table(messages.corners, cornerItem(guide.cornerRadius, messages, formats));

  // The fields (#64, fields.ts): the cover of one of the primary and the secondary, the typography page of the other.
  const fields = pageFields(guide.palette);

  // The cover (#57, #64): one field. The brand name first and said once, as large as the cover lets it be up the
  // type scale (cover-name.ts), at its foot; the name of the document and when it was made plainly above it, at the
  // top; behind them the mark, very large and faint, cut by the edge.
  const coverName = setText(element('p', 'sheet-cover-name', logo.brandName), settings.headings, 1);
  coverName.style.fontSize = `${largestSize}px`;
  const opening = element('div', 'sheet-cover-title');
  opening.append(heading(messages.guide), element('p', 'sheet-note', formats.monthYear(new Date())));
  const coverContent = element('div', 'sheet-page-content');
  // The brand name first for assistive technology too; the grid sets it at the foot.
  coverContent.append(fieldMotif(guide, fields.cover), coverName, opening);
  const cover = asField(element('section', 'sheet-page sheet-page--cover'), guide, fields.cover);
  cover.append(coverContent);
  const coverSizes = sizesUpTheScale(largestSize, guide.typeScale.ratio, LARGEST_COVER_NAME);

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

  const pages = [
    cover,
    sheetPage('logo', messages.logo, [largeLogo, markSizes]),
    sheetPage('palette', messages.palette, [roles]),
    asField(sheetPage('typography', messages.typography, [families]), guide, fields.typography),
    sheetPage('type-and-spacing', messages.typeAndSpacing, [typeAndSpacing.drawn]),
    sheetPage('spacing-and-corners', messages.spacingAndCorners, [spacingTable, cornersTable]),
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
  // The drawing before is no longer watched.
  for (const watch of drawingWatches.get(sheet) ?? []) watch.disconnect();
  drawingWatches.set(sheet, []);
  fitAsLaidOut(sheet, coverContent, fitCoverName(coverName, coverSizes));
  fitAsLaidOut(sheet, typeAndSpacing.drawn.parentElement!, typeAndSpacing.fit);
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

/** A table of the spacing and corners page: its heading over a rule, then what it holds. */
function table(title: string, ...holds: HTMLElement[]): HTMLElement {
  const drawn = element('div', 'sheet-table');
  drawn.append(element('h3', 'sheet-subheading', title), ...holds);
  return drawn;
}

/**
 * The type and spacing page (#67): a text set at the sizes of the type scale, the brand name at the largest, a title
 * where that size is the display size, one section, a paragraph and a caption, as far as the scale holds them, so
 * that every size appears once. The spaces between them are bands of the accent. Notes stand in columns at the
 * right: the step beside its band, then the name and the values of each size on its first line. Text and spaces are
 * enlarged by one factor, as large as the page lets them be (sample-enlargement.ts); the notes keep the true values,
 * and the lines under the drawing say how much it is enlarged, when it is, then the ratio of the scale.
 */
function typeAndSpacingDrawing(guide: BrandGuide, messages: Messages, formats: Formats): { drawn: HTMLElement; fit: () => void } {
  const { settings, sizes: setAs } = guide.typography;
  const has = (name: SizeName) => guide.typeScale.sizes.some((size) => size.name === name);
  const { title, sectionTitles, paragraph, caption } = messages.typeAndSpacingText;

  const sample = element('div', 'sheet-sample');
  const texts: { set: HTMLElement; kind: SampleTextKind; size: number; leading: number }[] = [];
  const bands: { band: HTMLElement; size: number }[] = [];
  let row = 0;
  const line = (name: SizeName, words: string, kind: SampleTextKind = 'line') => {
    row += 1;
    const { size, leading } = sizeNamed(guide, name);
    const set = setText(element('p', 'sheet-sample-text', words), settings[setAs[name]], leading);
    const cells = [set, element('code', 'sheet-sample-note sheet-sample-size', messages.sizes[name].name), element('code', 'sheet-sample-note sheet-sample-values', `${size}/${formats.decimal(leading)}`)];
    for (const cell of cells) cell.style.gridRow = String(row);
    sample.append(...cells);
    texts.push({ set, kind, size, leading });
  };
  const space = (step: SpacingStep['name']) => {
    row += 1;
    const size = stepOf(guide, step);
    const band = element('div', 'sheet-sample-band');
    const note = element('code', 'sheet-sample-note sheet-sample-step', `${step} · ${size}px`);
    band.style.gridRow = note.style.gridRow = String(row);
    sample.append(band, note);
    bands.push({ band, size });
  };

  if (has('display')) {
    line('display', guide.logo.brandName, 'brand name');
    space('m');
    line('title', title);
  } else line('title', guide.logo.brandName, 'brand name');
  space('l');
  // One section: the shorter of its two titles at the larger of the headings the scale holds, so that the larger does not narrow the drawing.
  const [shorter, longer] = [...sectionTitles].sort((a, b) => a.length - b.length);
  (['heading', 'subheading'] as const).filter(has).forEach((name, rank) => {
    line(name, rank === 0 ? shorter! : longer!);
    space('s');
  });
  line('body', paragraph, 'paragraph');
  if (has('caption')) {
    space('m');
    line('caption', caption);
  }

  const enlarged = element('p', 'sheet-note');
  const foot = element('div', 'sheet-sample-foot');
  foot.append(enlarged, element('p', 'sheet-note', messages.ratio(formats.thousandths(guide.typeScale.ratio))));
  const drawn = element('div', 'sheet-type-and-spacing');
  drawn.append(sample, foot);

  /** Draws text and spaces enlarged by a factor; where nothing fits, the texts wrap anywhere rather than be cut. */
  const drawAt = (factor: number, fits: boolean) => {
    for (const { set, kind, size } of texts) {
      set.style.fontSize = `${size * factor}px`;
      set.style.whiteSpace = kind === 'line' && fits ? 'nowrap' : 'normal';
      set.style.overflowWrap = fits ? 'normal' : 'anywhere';
    }
    for (const { band, size } of bands) band.style.height = `${size * factor}px`;
    enlarged.hidden = factor === 1;
    enlarged.textContent = messages.sampleEnlarged(formats.decimal(factor));
  };
  drawAt(1, true);

  // Measured as laid out at each factor tried: whether the drawing overflows its page, and each text's lines and width.
  const fit = () => {
    const { factor, fits } = sampleEnlargement((at) => {
      drawAt(at, true);
      return {
        overflows: drawn.scrollHeight > drawn.clientHeight || drawn.scrollWidth > drawn.clientWidth,
        texts: texts.map(({ set, kind, size, leading }) => ({ kind, lines: Math.round(set.offsetHeight / (size * at * leading)), cut: set.scrollWidth > set.clientWidth })),
      };
    });
    drawAt(factor, fits);
  };
  return { drawn, fit };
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

/**
 * Makes a sheet page one field of a role's colour (#64): its surface in that colour, and every text and the rule of its
 * heading in the colour the palette pairs with it. The page's own colours are set anew on it, so that what it holds
 * keeps to them as it does to the background's elsewhere; the accent gives way, guaranteed on the background only.
 */
function asField(page: HTMLElement, guide: BrandGuide, role: FieldRole): HTMLElement {
  const { field, on } = fieldColours(guide.palette, role);
  // On a field, --guide-background holds the field's colour: what the sheet sets on the background sets on the field.
  page.style.setProperty('--guide-background', field);
  page.style.setProperty('--guide-text', on);
  page.style.setProperty('--guide-accent', on);
  return page;
}

/**
 * The mark behind the brand name on the cover, very large and faint, cut by the edge: in its own colours, unless one of
 * them is the field's, where it would vanish; then in the one colour set on the field, its parts in the background's left out.
 */
function fieldMotif(guide: BrandGuide, role: FieldRole): Element {
  const motif = drawnMark(guide.logo);
  motif.setAttribute('class', 'sheet-cover-motif');
  motif.setAttribute('aria-hidden', 'true');
  if (!motifInOneColour(guide.logo.mark.svg, guide.palette[role].colour)) return motif;
  const background = guide.palette.background.colour.toLowerCase();
  for (const part of motif.querySelectorAll('*')) {
    for (const attribute of ['fill', 'stroke']) {
      const value = part.getAttribute(attribute);
      if (!value || value === 'none') continue;
      part.setAttribute(attribute, value.toLowerCase() === background ? 'none' : 'currentColor');
    }
  }
  return motif;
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
