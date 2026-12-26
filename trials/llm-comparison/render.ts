/**
 * The tool's brand guide for the trial (REPORT.md): scripts/explainer-pictures/render.ts as it was on
 * 2026-12-26, with one addition, the palette proposal kept (?palette=<rank>).
 */
import '../../src/brand/tokens.css';
import '../../src/brand/base.css';
import { generateBrandGuide } from '../../src/core/brand-guide.ts';
import { intentOfScores } from '../../src/core/reading.ts';
import { LANGUAGES, type Language } from '../../src/messages/catalogue.ts';
import { CALIBRATION } from '../../src/model/calibration.ts';
import { orderReadInAdvance } from '../../src/model/mark-orders.ts';
import { readSourceImage } from '../../src/page/read-source-image.ts';
import { renderSheet } from '../../src/sheet/render-sheet.ts';

/**
 * The date the cover shows, fixed so that the pictures are the same from one run to the next: the
 * month of the going online. The renderer reads the clock; only this page's clock is set.
 */
const COVER_DATE = new Date(2026, 11, 1);
const RealDate = Date;
globalThis.Date = class extends RealDate {
  constructor(...given: unknown[]) {
    if (given.length === 0) super(COVER_DATE.getTime());
    else super(...(given as [number]));
  }
} as DateConstructor;

const asked = new URLSearchParams(location.search);
const file = asked.get('file')!;
const brandName = asked.get('name')!;
const language = asked.get('language') as Language;
if (!LANGUAGES.includes(language)) throw new Error(`No language ${language}`);

const pixels = await readSourceImage(await (await fetch(`/reference-set/${file}`)).blob());
const markOrder = orderReadInAdvance(file, brandName);
if (!markOrder) throw new Error(`No order of the marks read in advance for ${file} under ${brandName}`);
/** The rank of the palette proposal kept, as a visitor keeps one at the palette step: 0, the first, when none is asked. */
const palette = Number(asked.get('palette') ?? 0);
const guide = generateBrandGuide({
  pixels,
  brandName,
  intent: intentOfScores(CALIBRATION.references[file]!, CALIBRATION),
  markOrder,
  keptProposals: { palette },
});
renderSheet(document.querySelector<HTMLElement>('#sheet')!, guide, language);
await document.fonts.ready;
/**
 * How long the page waits once the typefaces are loaded before it says it is drawn: the cover's name is
 * fitted again once its typeface has loaded, a frame or two later. Working value.
 */
const SETTLE_MS = 400;
await new Promise((done) => setTimeout(done, SETTLE_MS));
document.body.dataset.ready = '1';
