import * as fontkit from 'fontkit/core';
import type { Font } from 'fontkit/core';
import { WOFF2Font } from 'fontkit/formats/WOFF2Font';
import { LICENCE_NAMES, type BrandGuide } from '../core/brand-guide.ts';
import { CATALOGUE, type Language } from '../messages/catalogue.ts';

fontkit.registerFormat(WOFF2Font);

/** The side of the square the mark is drawn in: the unit of the whole file. */
const MARK_SIDE = 100;
/** The logo as the sheet sets it (.sheet-logo in src/sheet/sheet.css): a mark of 96 pixels, 16 pixels from the brand name, which is set in the size of titles. */
const MARK_PIXELS = 96;
const GAP_PIXELS = 16;

/**
 * The logo export: the text of a standalone SVG file holding the logo of a brand guide, the
 * kept mark beside the brand name, as the sheet sets them.
 *
 * The brand name is drawn as outlines, taken from the font files of the family of the headings
 * at the weight of the headings: the file needs no typeface to show it. `fontFiles` are those
 * files, the one to draw from first. A name they cannot draw whole is set as text instead, and
 * the file names the typeface it needs, in the language of the page.
 */
export function exportLogo(guide: BrandGuide, fontFiles: readonly Uint8Array[], language: Language): string {
  const { brandName, mark } = guide.logo;
  // A mark that holds the brand name is the logo on its own: the name is not set beside it again.
  if (mark.holdsName) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MARK_SIDE} ${MARK_SIDE}" role="img"><title>${escaped(brandName)}</title>${insideOf(mark.svg)}</svg>\n`;
  }
  const setting = guide.typography.settings.headings;
  const fonts = fontFiles.map((file) => fontkit.create(file).getVariation({ wght: setting.weight }));
  const font = fonts[0]!;

  const unit = MARK_SIDE / MARK_PIXELS;
  const size = guide.typeScale.sizes.find(({ name }) => name === 'title')!.size * unit;
  const scale = size / font.unitsPerEm;
  const left = MARK_SIDE + GAP_PIXELS * unit;
  // The baseline where CSS puts it when the line of the name is centred on the mark.
  const baseline = MARK_SIDE / 2 + ((font.ascent + font.descent) * scale) / 2;

  // As CSS sets it: in capitals when the headings are, and with the tracking of the headings between letters.
  const text = setting.uppercase ? brandName.toUpperCase() : brandName;
  const tracking = setting.tracking * font.unitsPerEm;
  const runs = runsOf(text, fonts);
  const drawable = runs.every((run) => run.font);

  let pen = 0;
  /** How far the outlines reach left and right of where the name starts: a letter may reach past its advance. */
  let reach = { left: 0, right: 0 };
  const glyphs: string[] = [];
  // A name the files cannot draw whole is only measured, with the box they draw for what they miss.
  for (const run of drawable ? runs : [{ text, font }]) {
    const laidOut = (run.font ?? font).layout(run.text);
    laidOut.glyphs.forEach((glyph, rank) => {
      const position = laidOut.positions[rank]!;
      const outline = glyph.path.toSVG();
      const x = pen + position.xOffset;
      if (outline) {
        glyphs.push(`<path d="${outline}" transform="translate(${round(x)} ${round(position.yOffset)})"/>`);
        reach = { left: Math.min(reach.left, x + glyph.bbox.minX), right: Math.max(reach.right, x + glyph.bbox.maxX) };
      }
      pen += position.xAdvance + tracking;
    });
  }
  // The file ends where the name does, at its advance or where an outline reaches past it; a
  // letter that reaches left of the name keeps its distance from the mark by moving the name right.
  const shift = -reach.left * scale;
  const width = left + shift + Math.max(pen - tracking, reach.right) * scale;

  const colour = guide.palette.text.colour;
  const name = drawable
    ? `<g fill="${colour}" transform="translate(${round(left + shift)} ${round(baseline)}) scale(${scale} ${-scale})">${glyphs.join('')}</g>`
    : liveName(guide, text, language, { x: round(left + shift), y: round(baseline), size: round(size), colour });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(width * 100) / 100} ${MARK_SIDE}" role="img"><title>${escaped(brandName)}</title>${insideOf(mark.svg)}${name}</svg>\n`;
}

/**
 * The brand name set as text in the family of the headings, for a name its files cannot draw
 * whole: the file then shows it as the brand guide sets it only where that family is
 * installed, and says so, with where to obtain it. Its width is the one the files give it.
 */
function liveName(
  guide: BrandGuide,
  text: string,
  language: Language,
  at: { x: number; y: number; size: number; colour: string },
): string {
  const { family, generic, weight, tracking } = guide.typography.settings.headings;
  const { licence, source } = guide.typography.families.find(({ name }) => name === family)!;
  const note = `<!-- ${CATALOGUE[language].exports.nameNeedsTypeface(family, LICENCE_NAMES[licence], source)} -->`;
  return `${note}<text x="${at.x}" y="${at.y}" font-family="'${family}', ${generic}" font-size="${at.size}" font-weight="${weight}" letter-spacing="${tracking}em" fill="${at.colour}">${escaped(text)}</text>`;
}

/** A stretch of the brand name drawn from one font; with none, a stretch no font holds. */
interface Run {
  text: string;
  font: Font | undefined;
}

/**
 * A text cut where the font that draws it changes: each character is drawn from the first font
 * that holds it, as a browser picks among the files of a family by their unicode-range; by
 * none, when no font holds it.
 */
function runsOf(text: string, fonts: readonly Font[]): Run[] {
  const runs: Run[] = [];
  for (const character of text) {
    const font = fonts.find((candidate) => candidate.hasGlyphForCodePoint(character.codePointAt(0)!));
    const last = runs.at(-1);
    if (last && last.font === font) last.text += character;
    else runs.push({ text: character, font });
  }
  return runs;
}

/** The inside of an SVG document: what lies between the tags of its root. */
export function insideOf(svg: string): string {
  return svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
}

/** Text as it is written inside an element or an attribute of XML. */
function escaped(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** A length to the hundredth of a unit. */
const round = (length: number) => Math.round(length * 100) / 100;
