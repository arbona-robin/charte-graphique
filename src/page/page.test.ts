// @vitest-environment happy-dom
/**
 * The page seen as the visitor sees it: the whole page runs, step by step (#46), with a fake
 * in place of the two edges happy-dom lacks, the model worker and the browser's decoding of an
 * image. The worker is driven by fabricated events. The model reads the visitor's source image
 * once they agree to its download (#30).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import page from '../../index.html?raw';
import { PHRASINGS } from '../core/intent.ts';
import type { ModelEvent } from '../model/model-events.ts';
import { CALIBRATION } from '../model/calibration.ts';
import { prefillHtml } from './prefill-html.ts';

/** The readings the page asked of the fake worker, and a way to answer as the worker would. */
const worker = vi.hoisted(() => ({
  readings: [] as { reading: number; image: Blob }[],
  rankings: [] as { ranking: number; vector: Float32Array; images: unknown[] }[],
  listeners: [] as ((event: ModelEvent) => void)[],
  send(event: ModelEvent) {
    for (const listener of this.listeners) listener(event);
  },
}));

/** Whether the browser keeps the model already, as the page's check of the cache would find. */
const kept = vi.hoisted(() => ({ model: false }));
vi.mock('../model/kept-model.ts', () => ({ modelIsKept: async () => kept.model }));

vi.mock('../model/model-reader.ts', () => ({
  createModelReader: () => ({
    read: (reading: number, image: Blob) => worker.readings.push({ reading, image }),
    rank: (ranking: number, vector: Float32Array, images: unknown[]) =>
      worker.rankings.push({ ranking, vector, images }),
    listen: (listener: (event: ModelEvent) => void) => worker.listeners.push(listener),
  }),
}));

// A mark rendered as the model reads it: canvas drawing is beyond happy-dom; the pixels do not matter to the fake worker.
vi.mock('./render-mark.ts', () => ({
  renderForModel: async () => ({ width: 224, height: 224, data: new Uint8ClampedArray(4) }),
}));

// Decoding for the palette: a small image of mid-tones, whatever the file.
vi.mock('./read-source-image.ts', async (original) => ({
  ...(await original<typeof import('./read-source-image.ts')>()),
  readSourceImage: vi.fn(async () => {
    const colours = [
      [120, 140, 90],
      [150, 110, 100],
      [100, 130, 160],
      [140, 140, 140],
      [160, 120, 60],
    ];
    return {
      width: colours.length,
      height: 1,
      data: new Uint8ClampedArray(colours.flatMap((colour) => [...colour, 255])),
    };
  }),
}));

/** The image vector the model would give for an image nearest to one phrasing. */
const vectorOf = (phrase: string) => new Float32Array(CALIBRATION.vectors[phrase]!);
const CLASSIC = vectorOf(PHRASINGS.classicModern[0]![0]);
const MODERN = vectorOf(PHRASINGS.classicModern[0]![1]);

const element = <Element extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<Element>(selector)!;
const consentLink = () => element<HTMLAnchorElement>('#read-image');
const sheet = () => element('#sheet');
const status = () => element('#status').textContent;

/** The steps shown in the main area: one only, by its name. */
const shownSteps = () =>
  [...document.querySelectorAll<HTMLElement>('.step')].filter((step) => !step.hidden).map((step) => step.dataset.step);

/** The column of steps, each line as it reads, and whether it is a link back. */
const column = () =>
  [...document.querySelectorAll('#step-list li')].map((line) => ({
    text: line.textContent!.replace(/\s+/g, ' ').trim(),
    link: line.querySelector('a') !== null,
  }));

/** Types a brand name in its field, as the visitor does. */
function typeBrandName(name: string): void {
  const field = element<HTMLInputElement>('#brand-name');
  field.value = name;
  field.dispatchEvent(new Event('input'));
}

/** Follows a link, as a click does. */
const follow = (selector: string) => element<HTMLAnchorElement>(selector).click();

/** Whether a validation is offered greyed and out of use: shown, so that the visitor sees where the step leads, but not followed. */
const disabled = (selector: string) => element(selector).getAttribute('aria-disabled') === 'true';

/** The name of each typography proposal: the families it sets, without the sample shown large. */
const typographyNames = () =>
  [...document.querySelectorAll('#typography-proposals .proposal-name')].map((name) => name.textContent ?? '');

/** Chooses a source image through the file control, as the visitor does. */
async function chooseImage(name = 'photo.jpg'): Promise<Blob> {
  const file = new File([new Uint8Array([1, 2, 3])], name, { type: 'image/jpeg' });
  const input = element<HTMLInputElement>('#source-image');
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  input.dispatchEvent(new Event('change'));
  await vi.waitFor(() => expect(element<HTMLImageElement>('#source-preview').hidden).toBe(false));
  return file;
}

/** From the start: the name validated, an image chosen and validated, at the reading step. */
async function reachReading(): Promise<Blob> {
  follow('#validate-name');
  const image = await chooseImage();
  follow('#validate-image');
  return image;
}

/** The worker's answer to the last reading asked: the model loads, then reads the image as `vector`. */
function answer(vector: Float32Array): void {
  const { reading } = worker.readings.at(-1)!;
  worker.send({
    type: 'download-progress',
    file: 'onnx/vision_model_quantized.onnx',
    received: 4,
    total: 9,
    origin: 'network',
  });
  worker.send({ type: 'ready' });
  worker.send({ type: 'step', name: 'reading the image', durationMs: 30 });
  worker.send({ type: 'done', reading, vector, durationMs: 50 });
}

/** The worker's answer to the last ranking of the marks, once asked: the candidates in the order they were sent, their declaration order. */
async function rankInDeclarationOrder(): Promise<void> {
  await vi.waitFor(() => expect(worker.rankings.length).toBeGreaterThan(0));
  const { ranking, images } = worker.rankings.at(-1)!;
  worker.send({ type: 'ranked', ranking, order: images.map((_, rank) => rank), durationMs: 2400 });
}

/** The figure of what the model read, on the reading step. */
const readingFigure = () => element('#reading-figure');

/** From the start to the palette, the image read as `vector`, the reading seen and left through its link. */
async function reachPalette(vector = CLASSIC): Promise<void> {
  await reachReading();
  consentLink().click();
  answer(vector);
  await vi.waitFor(() => expect(readingFigure().hidden).toBe(false));
  follow('#continue-reading');
  expect(shownSteps()).toEqual(['palette']);
}

/**
 * The values the page's style rules give a property of an element as it is now, focus included, as
 * written in the rules: happy-dom leaves a value drawn in a custom property, such as the colour of
 * the focus, var(--focus), or of the ink, var(--ink), out of the computed style.
 */
function declaredFor(shown: Element, property: string): string[] {
  const rules = (list: CSSRuleList): CSSRule[] =>
    [...list].flatMap((rule) =>
      rule instanceof CSSMediaRule ? (rule.media.mediaText === 'print' ? [] : rules(rule.cssRules)) : [rule],
    );
  return [...document.styleSheets]
    .flatMap((sheet) => rules(sheet.cssRules))
    .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule && shown.matches(rule.selectorText))
    .map((rule) => rule.style.getPropertyValue(property))
    .filter(Boolean);
}

/** The listeners the page under test put on the window. */
const windowListeners: [string, EventListenerOrEventListenerObject][] = [];

/**
 * Runs the page, and waits for its development controls, which load on their own after it: a load
 * still pending when a test ends would add them to the next test's page, tied to nothing there.
 */
async function openPage(): Promise<void> {
  // The window outlives a page between tests: the listeners an earlier page left on it (the browser's
  // Back and Forward) are taken off, so that only the page under test answers them.
  for (const [type, listener] of windowListeners.splice(0)) window.removeEventListener(type, listener);
  const listen = window.addEventListener.bind(window);
  const spy = vi
    .spyOn(window, 'addEventListener')
    .mockImplementation(
      (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => {
        windowListeners.push([type, listener]);
        listen(type, listener, options);
      },
    );
  await import('../main.ts');
  spy.mockRestore();
  await vi.waitFor(() => expect(document.querySelectorAll('input[type=range]')).toHaveLength(4));
}

/** The address of each page, as the site publishes it, on the origin happy-dom gives the window. */
const ADDRESSES = {
  fr: 'http://localhost:3000/outils/charte-graphique/',
  en: 'http://localhost:3000/en/tools/brand-guide/',
};

// happy-dom's own control of the window's address, which its typings leave off the window: it sets the address without loading it.
const { happyDOM } = window as unknown as { happyDOM: { setURL(url: string): void } };

/**
 * Opens the page at an address, as the site sends it there: the page of the language it names,
 * prefilled before any script (prefill-html.ts), the French one at any other address.
 */
async function openAt(address: string): Promise<void> {
  vi.resetModules();
  worker.readings = [];
  worker.rankings = [];
  worker.listeners = [];
  const language = address.includes('/en/') ? 'en' : 'fr';
  const sent = prefillHtml(page, language);
  happyDOM.setURL(address);
  document.documentElement.innerHTML = sent
    .slice(sent.indexOf('<head>'), sent.lastIndexOf('</html>'))
    .replace(/<script[^>]*><\/script>/, '');
  document.documentElement.lang = language;
  await openPage();
}

beforeEach(async () => {
  kept.model = false;
  // A browser that prefers French, as the author's does: the page never reads it, which tests of the language check.
  Object.defineProperty(navigator, 'languages', { value: ['fr-FR'], configurable: true });
  // The example image, as the tool's origin serves it: its bytes do not matter, the decoding is faked.
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' }))),
  );
  await openAt(ADDRESSES.fr);
});

afterEach(() => {
  document.documentElement.innerHTML = '';
  vi.unstubAllGlobals();
});

describe('the step-by-step page', () => {
  it('shows the name step alone, current in the column, every later step ahead and out of reach', () => {
    expect(shownSteps()).toEqual(['name']);
    expect(element('#step-name .step-count').textContent).toBe('étape 1 sur 7');
    expect(column()).toEqual([
      { text: '1 nom', link: false },
      { text: '2 image', link: false },
      { text: '3 lecture', link: false },
      { text: '4 palette', link: false },
      { text: '5 typographie', link: false },
      { text: '6 marque', link: false },
      { text: '7 charte', link: false },
    ]);
  });

  it('has one main heading, the name of the tool, set on the line of the wordmark as the text around it', () => {
    expect([...document.querySelectorAll('h1')].map((heading) => heading.textContent)).toEqual([
      'générateur de charte graphique',
    ]);
    const heading = getComputedStyle(element('h1'));
    expect(heading.display).toBe('inline');
    expect(heading.fontWeight).toBe('400');
    expect(declaredFor(element('h1'), 'font')).toContain('inherit');
    // Nothing between the wordmark and the name, whose slash brings its own spaces.
    expect(element('.tool-heading').textContent).toBe('arbonagénérateur de charte graphique');
  });

  it('gives the brand guide headings under the title of the step, one level down at a time', async () => {
    await reachPalette();
    await rankInDeclarationOrder();
    follow('#validate-palette');
    follow('#validate-typography');
    follow('#validate-mark');

    const level = (selector: string) => [
      ...new Set([...document.querySelectorAll(selector)].map(({ tagName }) => tagName)),
    ];
    expect(level('.step-title')).toEqual(['H2']);
    expect(level('#sheet .sheet-heading')).toEqual(['H3']);
    expect(level('#sheet .sheet-subheading')).toEqual(['H4']);
  });

  it('gives the name that stands in for an empty field as an example, in the language of the page', async () => {
    expect(element<HTMLInputElement>('#brand-name').placeholder).toBe('ex.\u00a0: Arbona Robin');

    await openAt(ADDRESSES.en);

    expect(element<HTMLInputElement>('#brand-name').placeholder).toBe('e.g. Arbona Robin');
  });

  it('moves on to the image once the name is validated, the name a link back with the example name standing in', () => {
    follow('#validate-name');

    expect(shownSteps()).toEqual(['image']);
    expect(column().slice(0, 2)).toEqual([
      { text: '1 nom — Arbona Robin', link: true },
      { text: '2 image', link: false },
    ]);
  });

  it('validates the name with the Enter key, and gives the focus to the title of the next step', () => {
    const field = element<HTMLInputElement>('#brand-name');
    field.focus();
    field.value = 'Rivage';
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(shownSteps()).toEqual(['image']);
    expect(document.activeElement).toBe(element('#step-image h2'));
    expect(column()[0]!.text).toBe('1 nom — Rivage');
  });

  it('gives the focus to the title of the next step with no frame around it, where a link keeps its frame', () => {
    const field = element<HTMLInputElement>('#brand-name');
    field.focus();
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const title = element('#step-image h2');

    expect(document.activeElement).toBe(title);
    expect(title.matches(':focus-visible')).toBe(true);
    expect(declaredFor(title, 'outline').some((outline) => outline.includes('var(--focus)'))).toBe(false);

    const link = element('#use-example');
    link.focus();
    expect(declaredFor(link, 'outline').some((outline) => outline.includes('var(--focus)'))).toBe(true);
  });

  it('shows the validation of the image greyed and out of use before one is in place', () => {
    follow('#validate-name');

    expect(element('#validate-image').hidden).toBe(false);
    expect(disabled('#validate-image')).toBe(true);
    expect(element<HTMLAnchorElement>('#validate-image').tabIndex).toBe(-1);
    follow('#validate-image');
    expect(shownSteps()).toEqual(['image']);
    expect(element('#choose-image').hidden).toBe(false);
    expect(element('#use-example').hidden).toBe(false);
  });

  it('hides the ways to choose an image once one is in place, and brings them back when it is removed', async () => {
    follow('#validate-name');
    await chooseImage();

    expect(element('#choose-image').hidden).toBe(true);
    expect(element('#use-example').hidden).toBe(true);
    expect(element('#remove-image').hidden).toBe(false);
    expect(disabled('#validate-image')).toBe(false);

    follow('#remove-image');

    expect(element<HTMLImageElement>('#source-preview').hidden).toBe(true);
    expect(element('#choose-image').hidden).toBe(false);
    expect(element('#use-example').hidden).toBe(false);
    expect(disabled('#validate-image')).toBe(true);
  });

  it('puts the steps after the image out of reach again once the image is removed', async () => {
    await reachPalette();
    follow('#step-list li:nth-child(2) a');

    follow('#remove-image');

    expect(shownSteps()).toEqual(['image']);
    expect(
      column()
        .slice(2)
        .every(({ link }) => !link),
    ).toBe(true);
  });

  it('explains the reading with the sizes of the two parts of the download, and downloads nothing before the click', async () => {
    await reachReading();

    expect(shownSteps()).toEqual(['reading']);
    // The sizes of the files on 2026-12-16 (ls -l): the model, its weights and configuration, 8,957,217 and 850 bytes, as the
    // dashboard counts it, 9.0 MB written to the tenth as 9; the engine, the runtime's WASM build and its loader and the
    // library's code, 14,264,838, 24,381 and 456,110 bytes.
    expect(element('#step-reading .step-explained').textContent).toContain(
      'le modèle (9 Mo) et le moteur qui l’exécute (14,7 Mo)',
    );
    expect(consentLink().textContent).toBe('lire l’image');
    expect(worker.readings).toEqual([]);
  });

  it('keeps the keyboard focus on the reading step while the model reads and once it has read, then gives it to the palette', async () => {
    await reachReading();
    consentLink().focus();
    consentLink().click();

    expect(document.activeElement).toBe(element('#step-reading h2'));
    answer(CLASSIC);
    await vi.waitFor(() => expect(readingFigure().hidden).toBe(false));
    expect(document.activeElement).toBe(element('#step-reading h2'));
    follow('#continue-reading');
    expect(document.activeElement).toBe(element('#step-palette h2'));
  });

  it('draws the figure of a reading once, so that its strokes come in once, however often the page is drawn again', async () => {
    await reachReading();
    consentLink().click();
    answer(CLASSIC);
    await vi.waitFor(() => expect(readingFigure().hidden).toBe(false));
    const drawn = readingFigure().firstElementChild;

    follow('#continue-reading');
    follow('#step-list li:nth-child(3) a');

    expect(readingFigure().firstElementChild).toBe(drawn);
  });

  it('gives the focus to the title of the image step once the image is removed', async () => {
    follow('#validate-name');
    await chooseImage();

    follow('#remove-image');

    expect(document.activeElement).toBe(element('#step-image h2'));
  });

  it('shows what the model read once it has read: the image, a sentence on what the reading is for, and the four axes', async () => {
    await reachReading();
    expect(readingFigure().hidden).toBe(true);
    consentLink().click();
    answer(CLASSIC);

    await vi.waitFor(() => expect(readingFigure().hidden).toBe(false));
    expect(element('#step-reading h2').textContent).toBe('le modèle a lu l’image');
    // The link onwards names what follows, never a bare "continue".
    expect(element('#continue-reading').textContent).toBe('voir les palettes');
    expect(element('#step-reading .step-explained').textContent).toContain(
      'regardez ce que le modèle y a lu. cette lecture guide les palettes, les typographies et les marques qui vous seront proposées.',
    );
    expect(element<HTMLImageElement>('#reading-preview').hidden).toBe(false);
    expect(element<HTMLImageElement>('#reading-preview').src).toBe(element<HTMLImageElement>('#source-preview').src);
    expect([...readingFigure().querySelectorAll('.reading-axis')]).toHaveLength(4);
  });

  it('shows the intent in use: one set by hand with the development controls is the one drawn', async () => {
    await reachReading();
    consentLink().click();
    answer(CLASSIC);
    await vi.waitFor(() => expect(readingFigure().hidden).toBe(false));

    const classicModern = document.querySelectorAll<HTMLInputElement>('input[type=range]')[1]!;
    classicModern.value = '1';
    classicModern.dispatchEvent(new Event('input'));

    expect(readingFigure().querySelectorAll('.visually-hidden li')[1]!.textContent).toBe('très moderne');
    expect(readingFigure().querySelectorAll('.reading-stroke')[1]!.getAttribute('x1')).toBe('100%');
  });

  it('words what the model read in English for an English visitor', async () => {
    await openAt(ADDRESSES.en);
    await reachReading();
    consentLink().click();
    answer(CLASSIC);

    await vi.waitFor(() => expect(readingFigure().hidden).toBe(false));
    expect(element('#step-reading h2').textContent).toBe('the model has read the image');
    expect([...readingFigure().querySelectorAll('.reading-pole')].slice(0, 2).map((pole) => pole.textContent)).toEqual([
      'calm',
      'energetic',
    ]);
  });

  it('offers the reading again after it failed on the device, so that the step is never a dead end', async () => {
    await reachReading();
    consentLink().click();
    const { reading } = worker.readings[0]!;

    worker.send({ type: 'error', reading, kind: 'reading', detail: 'out of memory' });

    expect(consentLink().hidden).toBe(false);
  });

  it('says the model is reading, shows what it read, then goes to the palette through its link, the palettes shown as bands of their five colours', async () => {
    await reachReading();
    consentLink().click();

    expect(status()).toBe('le modèle lit l’image dans ce navigateur');
    answer(CLASSIC);

    await vi.waitFor(() => expect(readingFigure().hidden).toBe(false));
    expect(shownSteps()).toEqual(['reading']);
    follow('#continue-reading');
    expect(shownSteps()).toEqual(['palette']);
    const bands = [...document.querySelectorAll('#palette-proposals .palette-band')];
    expect(bands.length).toBeGreaterThan(1);
    expect(bands.every((band) => band.children.length === 5)).toBe(true);
    // The column says the reading by its strongest trait, one of the axes said in words under the figure.
    const said = [...readingFigure().querySelectorAll('.visually-hidden li')].map((item) => item.textContent);
    const reading = column()[2]!;
    expect(reading.link).toBe(true);
    expect(reading.text).toMatch(/^3 lecture — /);
    const trait = reading.text.replace('3 lecture — ', '');
    expect(trait === 'lue' || (said.includes(trait) && !trait.startsWith('entre'))).toBe(true);
  });

  it('notes the kept palette in the column', async () => {
    await reachPalette();
    const second = document.querySelectorAll<HTMLInputElement>('#palette-proposals input')[1]!;
    second.click();
    const kept = second.labels![0]!.querySelector('.proposal-name')!.textContent;
    follow('#validate-palette');

    expect(column()[3]).toEqual({ text: `4 palette — ${kept}`, link: true });
  });

  it('shows every palette in its true colours, the kept one marked by a rule on its left and its name in full ink, the others’ names lighter', async () => {
    await reachPalette();
    const second = document.querySelectorAll<HTMLInputElement>('#palette-proposals input')[1]!;
    second.click();
    const proposals = [...document.querySelectorAll<HTMLElement>('#palette-proposals .proposal')];
    const style = (shown: Element) => getComputedStyle(shown);

    // No proposal fades, kept or not.
    expect(proposals.map((proposal) => style(proposal).opacity || '1')).toEqual(proposals.map(() => '1'));
    // The kept one alone has its rule drawn, 4 pixels wide on its left; the others keep its room, unseen.
    expect(proposals.map((proposal) => style(proposal).borderLeftWidth)).toEqual(proposals.map(() => '4px'));
    expect(proposals.map((proposal) => declaredFor(proposal, 'border-left-color').includes('var(--ink)'))).toEqual(
      proposals.map((_, rank) => rank === 1),
    );
    // Names: the kept one in full ink, the others at 60 % of it; the rule says which is kept, not an underline.
    expect(proposals.map((proposal) => style(proposal.querySelector('.proposal-caption')!).opacity || '1')).toEqual(
      proposals.map((_, rank) => (rank === 1 ? '1' : '0.6')),
    );
    expect(style(proposals[1]!.querySelector('.proposal-number')!).textDecorationLine || 'none').toBe('none');
  });

  it('marks the kept mark by a rule under its drawing, every mark in its true colours', async () => {
    await reachPalette();
    await rankInDeclarationOrder();
    follow('#validate-palette');
    follow('#validate-typography');
    const proposals = [...document.querySelectorAll<HTMLElement>('#mark-proposals .proposal')];
    const kept = [...document.querySelectorAll<HTMLInputElement>('#mark-proposals input')].findIndex(
      (input) => input.checked,
    );

    expect(proposals.length).toBeGreaterThan(1);
    expect(kept).toBeGreaterThanOrEqual(0);
    expect(proposals.map((proposal) => getComputedStyle(proposal).opacity || '1')).toEqual(proposals.map(() => '1'));
    expect(proposals.map((proposal) => getComputedStyle(proposal).borderBottomWidth)).toEqual(
      proposals.map(() => '4px'),
    );
    expect(proposals.map((proposal) => declaredFor(proposal, 'border-bottom-color').includes('var(--ink)'))).toEqual(
      proposals.map((_, rank) => rank === kept),
    );
    expect(proposals.map((proposal) => getComputedStyle(proposal).borderLeftWidth || '0px')).toEqual(
      proposals.map(() => '0px'),
    );
  });

  it('shows the typographies set in their faces and the marks drawn, then the sheet at the export step only', async () => {
    await reachPalette();
    expect(sheet().hidden).toBe(true);

    follow('#validate-palette');
    expect(shownSteps()).toEqual(['typography']);
    expect(document.querySelectorAll('#typography-proposals .type-sample').length).toBeGreaterThan(1);

    await rankInDeclarationOrder();
    follow('#validate-typography');
    expect(shownSteps()).toEqual(['mark']);
    expect(document.querySelectorAll('#mark-proposals .mark-drawing svg').length).toBeGreaterThan(1);
    expect(sheet().hidden).toBe(true);

    follow('#validate-mark');
    expect(shownSteps()).toEqual(['export']);
    expect(sheet().hidden).toBe(false);
    expect(element('#export-links').hidden).toBe(false);
  });

  describe('the name of the PDF, which the browser takes from the title while the page prints', () => {
    /** The title while the page prints, and once it has printed. */
    function printedTitles(): { printing: string; after: string } {
      window.dispatchEvent(new Event('beforeprint'));
      const printing = document.title;
      window.dispatchEvent(new Event('afterprint'));
      return { printing, after: document.title };
    }

    it('is the brand name typed, trimmed, then the document, and the page has its title back after', () => {
      typeBrandName('  Maison Ocre ');

      expect(printedTitles()).toEqual({
        printing: 'Maison Ocre — charte graphique',
        after: 'générateur de charte graphique à partir d’une image — arbona',
      });
    });

    it('is the example name with no name typed', () => {
      expect(printedTitles().printing).toBe('Arbona Robin — charte graphique');
    });

    it('is in the language in use after a switch in place, the page’s title in it too after', () => {
      typeBrandName('Maison Ocre');
      expect(clickLanguageLink()).toBe(true);

      expect(printedTitles()).toEqual({
        printing: 'Maison Ocre — brand guide',
        after: 'brand guidelines from an image, free — arbona',
      });
    });
  });

  describe('the PDF, which the browser’s print dialog saves', () => {
    /** The typefaces of the document as the browser holds them: their state, and when they are all settled. */
    let typefaces: { status: 'loaded' | 'loading'; ready: Promise<unknown> };
    /** The browser's print: by default it opens its dialog, which announces itself to the page first. */
    let print: ReturnType<typeof vi.fn>;
    const opensItsDialog = () => window.dispatchEvent(new Event('beforeprint'));

    /** Lets the browser run what the page left for later, as it does between two tasks. */
    const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0));

    beforeEach(async () => {
      typefaces = { status: 'loaded', ready: Promise.resolve() };
      Object.defineProperty(document, 'fonts', { configurable: true, get: () => typefaces });
      print = vi.fn(opensItsDialog);
      Object.defineProperty(window, 'print', { configurable: true, value: print });
      await reachPalette();
      await rankInDeclarationOrder();
      follow('#validate-palette');
      follow('#validate-typography');
      follow('#validate-mark');
      expect(shownSteps()).toEqual(['export']);
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
      Reflect.deleteProperty(document, 'fonts');
      Reflect.deleteProperty(window, 'print');
    });

    it('opens at once, in the click itself, and says nothing, when the typefaces are loaded', async () => {
      follow('#print-sheet');
      expect(print).toHaveBeenCalledTimes(1);

      await nextTask();
      expect(status()).toBe('');
    });

    it('says the PDF is being prepared while a typeface is loading, and opens once they are ready', async () => {
      let settle!: () => void;
      typefaces = { status: 'loading', ready: new Promise<void>((resolve) => (settle = resolve)) };

      follow('#print-sheet');
      expect(print).not.toHaveBeenCalled();
      expect(status()).toBe('le pdf se prépare');

      settle();
      await vi.waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    });

    it('still opens after a limit when a typeface never settles', async () => {
      typefaces = { status: 'loading', ready: new Promise(() => {}) };
      vi.useFakeTimers();

      follow('#print-sheet');
      await vi.advanceTimersByTimeAsync(1999);
      expect(print).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      expect(print).toHaveBeenCalledTimes(1);
    });

    it('opens once for two clicks while it waits for the typefaces', async () => {
      let settle!: () => void;
      typefaces = { status: 'loading', ready: new Promise<void>((resolve) => (settle = resolve)) };

      follow('#print-sheet');
      follow('#print-sheet');
      settle();
      await vi.waitFor(() => expect(print).toHaveBeenCalled());
      await nextTask();
      expect(print).toHaveBeenCalledTimes(1);
    });

    it('says the dialog did not open when the browser ignored the print', async () => {
      print.mockImplementation(() => {});

      follow('#print-sheet');
      await nextTask();
      expect(status()).toBe(
        'l’impression ne s’est pas ouverte. le menu imprimer de votre navigateur enregistre la même charte',
      );
    });

    it('says the dialog did not open when the browser refused the print', async () => {
      print.mockImplementation(() => {
        throw new Error('print refused');
      });
      vi.spyOn(console, 'error').mockImplementation(() => {});

      follow('#print-sheet');
      await nextTask();
      expect(status()).toBe(
        'l’impression ne s’est pas ouverte. le menu imprimer de votre navigateur enregistre la même charte',
      );
    });

    it('says nothing of the kind once the dialog opens, the PDF no longer being prepared', async () => {
      let settle!: () => void;
      typefaces = { status: 'loading', ready: new Promise<void>((resolve) => (settle = resolve)) };

      follow('#print-sheet');
      expect(status()).toBe('le pdf se prépare');
      settle();
      await vi.waitFor(() => expect(print).toHaveBeenCalledTimes(1));
      await nextTask();
      expect(status()).toBe('');
    });

    it('says in English, on the English page, that the dialog did not open', async () => {
      expect(clickLanguageLink()).toBe(true);
      print.mockImplementation(() => {});

      follow('#print-sheet');
      await nextTask();
      expect(status()).toBe('the print dialog did not open. your browser’s print menu saves the same brand guide');
    });
  });

  describe('at the last step', () => {
    /** From the start to the last step, then the sentence that sends the visitor to the PDF, whether shown or not. */
    async function pdfSentence(): Promise<HTMLElement | undefined> {
      await reachPalette();
      await rankInDeclarationOrder();
      follow('#validate-palette');
      follow('#validate-typography');
      follow('#validate-mark');
      return [...document.querySelectorAll<HTMLElement>('#step-export .step-explained *')].find((shown) =>
        shown.textContent!.includes('trop petite'),
      );
    }

    // happy-dom's own control of the window's size, which its typings leave off the window. It keeps a style once computed: the size is set first.
    const { happyDOM } = window as unknown as {
      happyDOM: { setViewport(size: { width: number; height: number }): void };
    };

    it('says on a narrow screen that the PDF is the version of the brand guide to read', async () => {
      happyDOM.setViewport({ width: 390, height: 844 });
      try {
        const sentence = await pdfSentence();

        expect(sentence?.textContent?.trim()).toBe(
          'sur un écran si étroit, la charte est trop petite pour être lue\u00a0: lisez-la en pdf.',
        );
        expect(getComputedStyle(sentence!).display).not.toBe('none');
      } finally {
        happyDOM.setViewport({ width: 1024, height: 768 });
      }
    });

    it('does not say it on a wide screen, where the brand guide reads in the page', async () => {
      expect(getComputedStyle((await pdfSentence())!).display).toBe('none');
    });
  });

  it('shows the brand guide as six sheet pages: the palette, the type scale with the spacing applied, then the spacing scale and the corners', async () => {
    await reachPalette();
    follow('#validate-palette');
    await rankInDeclarationOrder();
    follow('#validate-typography');
    follow('#validate-mark');

    const pages = [...sheet().querySelectorAll('.sheet-page')];
    expect(pages.slice(1).map((page) => page.querySelector('.sheet-heading')!.textContent)).toEqual([
      'logo',
      'palette',
      'typographie',
      'typographie et espacement',
      'espacement et angles',
    ]);

    expect(sheet().querySelector('img')).toBeNull();

    // The palette: four roles as bars, the background the page itself, named without a bar.
    const palette = sheet().querySelector('.sheet-page--palette')!;
    expect(palette.querySelectorAll('.sheet-role-bar')).toHaveLength(4);
    expect(palette.querySelector('.sheet-role--background .sheet-role-bar')).toBeNull();
    expect(palette.querySelector('.sheet-role--background .sheet-role-name')!.textContent).toBe('fond');

    // The text opens with the brand name; every size of the example's scale is named once in a note, and every space is noted with its step.
    const type = pages[4]!;
    expect(type.querySelector('.sheet-sample-text')!.textContent).toBe('Arbona Robin');
    expect([...type.querySelectorAll('.sheet-sample-size')].map((note) => note.textContent)).toEqual([
      'titre',
      'titre de section',
      'texte courant',
      'légende',
    ]);
    const stepNotes = [...type.querySelectorAll('.sheet-sample-step')];
    expect(stepNotes.length).toBeGreaterThan(0);
    expect(stepNotes.every((note) => /^(xs|s|m|l|xl) · \d+px$/.test(note.textContent!))).toBe(true);
    expect(type.querySelector('.sheet-table')).toBeNull();

    const corners = pages[5]!;
    expect([...corners.querySelectorAll('.sheet-subheading')].map((heading) => heading.textContent)).toEqual([
      'échelle d’espacement',
      'angles',
    ]);
    // The whole circle of the radius holds in the 380 pixels of the drawing: the enlargement is the largest whole factor at which its diameter does.
    const [, radius, zoom] = /^border-radius: (\d+)px · dessin agrandi ×(\d+)$/
      .exec(corners.querySelector('.sheet-corner-caption')!.textContent!)!
      .map(Number);
    expect(2 * radius! * zoom!).toBeLessThanOrEqual(380);
    expect(2 * radius! * (zoom! + 1)).toBeGreaterThan(380);
  });

  it('goes back to a step done through its link in the column, the steps reached staying done', async () => {
    await reachPalette();
    follow('#validate-palette');

    follow('#step-list li:nth-child(1) a');

    expect(shownSteps()).toEqual(['name']);
    expect(
      column()
        .slice(1, 5)
        .map(({ link }) => link),
    ).toEqual([true, true, true, true]);
  });

  it('writes the steps in English for an English visitor', async () => {
    await openAt(ADDRESSES.en);

    expect(element('#step-name .step-count').textContent).toBe('step 1 of 7');
    expect(column()[0]!.text).toBe('1 name');
  });
});

describe('a visitor’s source image', () => {
  it('shows no brand guide before the model has read it', async () => {
    await reachReading();
    consentLink().click();

    expect(worker.readings).toHaveLength(1);
    expect(shownSteps()).toEqual(['reading']);
    expect(
      column()
        .slice(3)
        .every(({ link }) => !link),
    ).toBe(true);
  });

  it('reads the image after the click, and shows the proposals of the intent it reads', async () => {
    const image = await reachReading();
    consentLink().click();

    expect(worker.readings[0]!.image).toBe(image);
    answer(CLASSIC);

    await vi.waitFor(() => expect(readingFigure().hidden).toBe(false));
    follow('#continue-reading');
    follow('#validate-palette');
    // A classic intent pairs two families; a modern one sets everything in one.
    expect(typographyNames().length).toBeGreaterThan(0);
    expect(typographyNames().every((name) => name.includes('+'))).toBe(true);
  });

  it('reads a later image at once, the model being loaded, and follows its intent', async () => {
    await reachPalette(CLASSIC);

    await chooseImage('other.jpg');

    expect(shownSteps()).toEqual(['image']);
    expect(worker.readings).toHaveLength(2);
    answer(MODERN);
    follow('#validate-image');
    expect(shownSteps()).toEqual(['reading']);
    follow('#continue-reading');
    expect(shownSteps()).toEqual(['palette']);
    follow('#validate-palette');
    expect(typographyNames().length).toBeGreaterThan(0);
    expect(typographyNames().some((name) => name.includes('+'))).toBe(false);
  });

  it('keeps a kept palette proposal for the next image, where it still exists', async () => {
    await reachPalette();
    const second = document.querySelectorAll<HTMLInputElement>('#palette-proposals input')[1]!;
    second.click();
    const keptName = second.labels![0]!.querySelector('.proposal-name')!.textContent;

    await chooseImage('other.jpg');
    answer(CLASSIC);
    follow('#validate-image');
    follow('#continue-reading');

    await vi.waitFor(() => {
      const checked = element<HTMLInputElement>('#palette-proposals input:checked');
      expect(checked.labels![0]!.querySelector('.proposal-name')!.textContent).toBe(keptName);
    });
  });

  it('words the consent and its explanation in English for an English visitor', async () => {
    await openAt(ADDRESSES.en);
    await reachReading();

    expect(consentLink().textContent).toBe('read the image');
    expect(element('#step-reading .step-explained').textContent).toContain(
      'the model (9 MB) and the engine that executes it (14.7 MB)',
    );
  });

  it('says so when the download fails, shows no brand guide, and offers the link again', async () => {
    await reachReading();
    consentLink().click();
    const { reading } = worker.readings[0]!;

    worker.send({ type: 'error', reading, kind: 'download', detail: 'network' });

    expect(status()).toBe('le téléchargement du modèle s’est interrompu.');
    expect(shownSteps()).toEqual(['reading']);
    expect(consentLink().hidden).toBe(false);
  });

  it('shows only the reading of the image in use, never one that came too late', async () => {
    await reachReading();
    consentLink().click();
    const first = worker.readings[0]!.reading;
    await chooseImage('other.jpg');

    worker.send({ type: 'done', reading: first, vector: CLASSIC, durationMs: 50 });
    expect(
      column()
        .slice(3)
        .every(({ link }) => !link),
    ).toBe(true);

    answer(MODERN);
    follow('#validate-image');
    expect(shownSteps()).toEqual(['reading']);
    follow('#continue-reading');
    expect(shownSteps()).toEqual(['palette']);
    follow('#validate-palette');
    expect(typographyNames().length).toBeGreaterThan(0);
    expect(typographyNames().some((name) => name.includes('+'))).toBe(false);
  });

  it('still shows the reading of the image in use when a later file cannot be read', async () => {
    await reachReading();
    consentLink().click();
    const { reading } = worker.readings[0]!;
    const { readSourceImage } = await import('./read-source-image.ts');
    vi.mocked(readSourceImage).mockRejectedValueOnce(new Error('not an image'));
    const input = element<HTMLInputElement>('#source-image');
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'notes.txt')], configurable: true });
    input.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(status()).toBe('ce fichier n’est pas une image lisible'));

    worker.send({ type: 'done', reading, vector: CLASSIC, durationMs: 50 });

    await vi.waitFor(() => expect(readingFigure().hidden).toBe(false));
  });
});

describe('the example image', () => {
  /** From the start to the reading step, with the example image. */
  async function reachReadingWithExample(): Promise<void> {
    follow('#validate-name');
    follow('#use-example');
    await vi.waitFor(() => expect(element<HTMLImageElement>('#source-preview').hidden).toBe(false));
    follow('#validate-image');
  }

  it('says at the reading step, in its own words, that the same model read it in advance, with nothing to download and no reading', async () => {
    await reachReadingWithExample();

    expect(shownSteps()).toEqual(['reading']);
    expect(element('#step-reading h2').textContent).toBe('le modèle a déjà lu l’image');
    expect(element('#step-reading .step-explained').textContent).toContain(
      'le même modèle y a lu d’avance, sans rien télécharger',
    );
    expect(element('#step-reading .step-explained').textContent).not.toContain('Mo');
    expect(consentLink().hidden).toBe(true);
    expect(worker.readings).toEqual([]);
    expect(readingFigure().hidden).toBe(false);
  });

  it('leads to the proposals of the intent read in advance, still with no reading', async () => {
    await reachReadingWithExample();
    follow('#continue-reading');
    expect(column()[2]).toEqual({ text: '3 lecture — lue d’avance', link: true });
    follow('#validate-palette');

    // The example image's intent in the calibration (energetic, modern, fully geometric) keeps Space Grotesk first, as the
    // contact sheet of the reference-set check shows it for the Popova; the page offers it among others.
    expect(typographyNames()[0]).toBe('Space Grotesk');
    expect(typographyNames().length).toBeGreaterThan(1);
    expect(worker.readings).toEqual([]);
  });

  it('is never read by the model, even once the visitor has agreed to its download', async () => {
    await reachPalette();
    follow('#step-list li:nth-child(2) a');

    follow('#remove-image');
    follow('#use-example');
    await vi.waitFor(() => expect(element<HTMLImageElement>('#source-preview').hidden).toBe(false));
    follow('#validate-image');

    expect(worker.readings).toHaveLength(1);
    expect(element('#step-reading h2').textContent).toBe('le modèle a déjà lu l’image');
  });

  it('proposes its marks in the order read in advance, with no reading and no ranking', async () => {
    await reachReadingWithExample();
    follow('#continue-reading');
    follow('#validate-palette');
    follow('#validate-typography');

    const names = [...document.querySelectorAll('#mark-proposals .proposal-name')].map((name) => name.textContent);
    // The first four families of the order the model gave the example image under its brand name, Arbona Robin (src/model/mark-orders.json).
    expect(names).toEqual(['échelles décroissantes', 'arcs concentriques', 'hors du cadre', 'blocs de formes']);
    expect(element('#marks-waiting').hidden).toBe(true);
    expect(worker.readings).toEqual([]);
    expect(worker.rankings).toEqual([]);
  });

  it('proposes under another brand name four marks of the families the model preferred for it, drawn from that name, with no ranking (#66)', async () => {
    const field = element<HTMLInputElement>('#brand-name');
    field.value = 'Maison Verdier';
    field.dispatchEvent(new Event('input'));
    await reachReadingWithExample();
    follow('#continue-reading');
    follow('#validate-palette');
    follow('#validate-typography');

    const names = [...document.querySelectorAll('#mark-proposals .proposal-name')].map((name) => name.textContent);
    // The first four families of the order read in advance under Arbona Robin (src/model/mark-orders.json), each drawn for Maison Verdier.
    expect(names).toEqual(['échelles décroissantes', 'arcs concentriques', 'hors du cadre', 'blocs de formes']);
    expect(element('#step-mark .step-explained').textContent).toBe(
      'choisissez une marque. elle compose le logo, avec votre nom. ce sont les types de marques que le modèle a préférés pour cette image sous le nom d’exemple, dessinés à partir de votre nom.',
    );
    expect(element('#marks-waiting').hidden).toBe(true);
    expect(worker.readings).toEqual([]);
    expect(worker.rankings).toEqual([]);
  });

  it('says in English that the marks under another name are of the families the model preferred under the example name', async () => {
    await openAt(ADDRESSES.en);
    const field = element<HTMLInputElement>('#brand-name');
    field.value = 'Maison Verdier';
    field.dispatchEvent(new Event('input'));
    await reachReadingWithExample();
    follow('#continue-reading');
    follow('#validate-palette');
    follow('#validate-typography');

    expect(element('#step-mark .step-explained').textContent).toBe(
      'choose a mark. it makes up the logo, with your name. these are the types of mark the model preferred for this image under the example name, drawn from your name.',
    );
  });

  it('says under the example name that the model ranked the marks themselves', async () => {
    await reachReadingWithExample();
    follow('#continue-reading');
    follow('#validate-palette');
    follow('#validate-typography');

    expect(element('#step-mark .step-explained').textContent).toContain(
      'puis classée par le modèle selon sa proximité avec votre image',
    );
  });

  it('says so in English for an English visitor', async () => {
    await openAt(ADDRESSES.en);
    await reachReadingWithExample();

    expect(element('#step-reading h2').textContent).toBe('the model has already read the image');
    expect(element('#step-reading .step-explained').textContent).toContain(
      'the same model read in it in advance, with nothing to download',
    );
    follow('#continue-reading');
    expect(column()[2]!.text).toBe('3 reading — read in advance');
  });

  it('gives way to an intent set by hand with the development controls', async () => {
    await reachReadingWithExample();
    follow('#continue-reading');
    follow('#validate-palette');
    const classicModern = document.querySelectorAll<HTMLInputElement>('input[type=range]')[1]!;

    for (const position of ['0', '1']) {
      classicModern.value = position;
      classicModern.dispatchEvent(new Event('input'));
      // A classic intent pairs two families; a modern one sets everything in one.
      expect(typographyNames().every((name) => name.includes('+'))).toBe(position === '0');
    }
  });

  it('reads an image of the visitor’s after it, once they agree, never at the intent read in advance', async () => {
    await reachReadingWithExample();
    follow('#step-list li:nth-child(2) a');

    await chooseImage('mine.jpg');
    follow('#validate-image');

    expect(element('#step-reading h2').textContent).toBe('le modèle lit l’image');
    expect(element('#step-reading .step-explained').textContent).toContain('le modèle (9\u00a0Mo)');
    expect(consentLink().hidden).toBe(false);
    expect(
      column()
        .slice(3)
        .every(({ link }) => !link),
    ).toBe(true);
  });
});

describe('a model the browser keeps already', () => {
  /** The page as a returning visitor opens it, the model in their browser's cache. */
  async function openWithModelKept(): Promise<void> {
    kept.model = true;
    vi.resetModules();
    document.documentElement.innerHTML = page
      .slice(page.indexOf('<head>'), page.lastIndexOf('</html>'))
      .replace(/<script[^>]*><\/script>/, '');
    await openPage();
    // The page's check of the cache answers.
    await new Promise((settled) => setTimeout(settled));
  }

  it('is not asked for again: the reading starts as soon as an image is given', async () => {
    await openWithModelKept();
    follow('#validate-name');
    await chooseImage();

    expect(worker.readings).toHaveLength(1);
    follow('#validate-image');

    expect(consentLink().hidden).toBe(true);
    expect(status()).toBe('le modèle lit l’image dans ce navigateur');
    answer(CLASSIC);
    await vi.waitFor(() => expect(readingFigure().hidden).toBe(false));
  });

  it('keeps the line of the status at the image step while the model reads the image there and once it has read it, so that the validation stays in place', async () => {
    await openWithModelKept();
    follow('#validate-name');
    const statusLine = element('#status');
    // Before an image is shown the step has nothing to say: the line takes no room.
    expect(getComputedStyle(statusLine).display).toBe('none');

    await chooseImage();
    expect(status()).toBe('le modèle lit l’image dans ce navigateur');
    expect(getComputedStyle(statusLine).display).not.toBe('none');

    answer(CLASSIC);
    await vi.waitFor(() => expect(status()).toBe(''));
    expect(getComputedStyle(statusLine).display).not.toBe('none');
    expect(statusLine.nextElementSibling).toBe(element('#validate-image').parentElement);
  });

  it('reads an image chosen before the check of the cache answered, as soon as it answers', async () => {
    kept.model = true;
    let answerCheck!: () => void;
    const answered = new Promise<void>((settle) => (answerCheck = settle));
    vi.doMock('../model/kept-model.ts', () => ({ modelIsKept: async () => (await answered, true) }));
    vi.resetModules();
    document.documentElement.innerHTML = page
      .slice(page.indexOf('<head>'), page.lastIndexOf('</html>'))
      .replace(/<script[^>]*><\/script>/, '');
    await openPage();
    await reachReading();

    expect(consentLink().hidden).toBe(true);
    expect(worker.readings).toEqual([]);

    answerCheck();

    await vi.waitFor(() => expect(worker.readings).toHaveLength(1));
    vi.doUnmock('../model/kept-model.ts');
  });
});

describe('a reading that fails', () => {
  it.each([
    [
      'unsupported',
      'ce navigateur ne peut pas faire tourner le modèle\u00a0: sans lui, pas de charte.',
      'this browser cannot run the model: without it, there is no brand guide.',
      false,
    ],
    ['download', 'le téléchargement du modèle s’est interrompu.', 'the model’s download broke off.', true],
    ['reading', 'le modèle n’a pas pu lire cette image.', 'the model could not read this image.', true],
  ] as const)(
    'of kind %s says so in its own words, in both languages, shows no brand guide, and offers a retry where one can help',
    async (kind, french, english, retry) => {
      await reachReading();
      consentLink().click();
      const { reading } = worker.readings[0]!;

      worker.send({ type: 'error', reading, kind, detail: 'fabricated' });

      expect(status()).toBe(french);
      expect(shownSteps()).toEqual(['reading']);
      expect(
        column()
          .slice(3)
          .every(({ link }) => !link),
      ).toBe(true);
      expect(consentLink().hidden).toBe(!retry);
      follow('#language-switch');
      expect(status()).toBe(english);
    },
  );

  it('asks no consent again for the next image after a reading that failed: the model is loaded', async () => {
    await reachReading();
    consentLink().click();
    worker.send({ type: 'error', reading: worker.readings[0]!.reading, kind: 'reading', detail: 'fabricated' });

    await chooseImage('other.jpg');

    expect(worker.readings).toHaveLength(2);
  });

  it('is tried again from the link, and then gives its brand guide', async () => {
    await reachReading();
    consentLink().click();
    worker.send({ type: 'error', reading: worker.readings[0]!.reading, kind: 'download', detail: 'network' });

    consentLink().click();

    expect(worker.readings).toHaveLength(2);
    expect(status()).toBe('le modèle lit l’image dans ce navigateur');
    answer(CLASSIC);
    await vi.waitFor(() => expect(readingFigure().hidden).toBe(false));
  });
});

describe('the dashboard of the model', () => {
  const dashboard = () => element('arbona-dashboard');
  /** Whether the dashboard shows something: it is not hidden by the page, and has something to show. */
  const shown = () => !dashboard().hidden && dashboard().dataset.state !== 'empty';

  it('shows nothing before the model does anything, then what the model does, at rest once it has read', async () => {
    expect(shown()).toBe(false);

    await reachReading();
    consentLink().click();
    worker.send({
      type: 'download-progress',
      file: 'onnx/vision_model_quantized.onnx',
      received: 4,
      total: 9,
      origin: 'network',
    });
    expect(dashboard().dataset.state).toBe('loading');
    expect(shown()).toBe(true);

    answer(CLASSIC);
    expect(dashboard().dataset.state).toBe('rest');
  });

  it('shows no reading for the example image, whose intent was read in advance', async () => {
    await reachPalette();
    follow('#step-list li:nth-child(2) a');
    follow('#remove-image');

    follow('#use-example');
    await vi.waitFor(() => expect(element<HTMLImageElement>('#source-preview').hidden).toBe(false));

    // The model stays loaded, which is true; the last reading was of another image, and none is given.
    await vi.waitFor(() => expect(dashboard().querySelector('.dashboard-doing')!.textContent).toBe('modèle chargé'), {
      timeout: 5000,
    });
    expect(dashboard().querySelector('.dashboard-value')!.textContent).toBe('');
  });

  it('shows nothing for the example image chosen first: the model has done nothing', async () => {
    follow('#validate-name');
    follow('#use-example');
    await vi.waitFor(() => expect(element<HTMLImageElement>('#source-preview').hidden).toBe(false));

    expect(shown()).toBe(false);
  });

  it('speaks the language of the page', async () => {
    await reachPalette();

    follow('#language-switch');

    // The phase shown is said in the new language at once, never queued as a new phase.
    expect(dashboard().querySelector('.dashboard-doing')!.textContent).toBe('model loaded');
  });
});

describe('the marks offered on the page', () => {
  /** The proposals of the mark step, by the name each is read by. */
  const markNames = () =>
    [...document.querySelectorAll('#mark-proposals .proposal-name')].map((name) => name.textContent);

  it('sets a mark that holds the brand name as the logo on its own on the sheet, with no name beside it', async () => {
    await reachPalette();
    // The model ranks the whole name first, so that it is among the four proposals.
    await vi.waitFor(() => expect(worker.rankings).toHaveLength(1));
    const { ranking, images } = worker.rankings[0]!;
    const stackedFirst = [3, ...images.map((_, rank) => rank).filter((rank) => rank !== 3)];
    worker.send({ type: 'ranked', ranking, order: stackedFirst, durationMs: 2400 });
    follow('#validate-palette');
    follow('#validate-typography');
    const stacked = [...document.querySelectorAll<HTMLInputElement>('#mark-proposals input')].find((input) =>
      input.labels![0]!.textContent!.includes('nom empilé'),
    )!;
    stacked.click();
    follow('#validate-mark');

    const logos = [...sheet().querySelectorAll('.sheet-logo')];
    expect(logos.length).toBeGreaterThan(0);
    for (const logo of logos) expect(logo.querySelector('.sheet-logo-name')).toBeNull();
  });

  it('offers a name with no drawable character the three families that need no letter, and takes it to the export', async () => {
    const field = element<HTMLInputElement>('#brand-name');
    field.value = '東京';
    field.dispatchEvent(new Event('input'));
    await reachPalette();
    await rankInDeclarationOrder();
    follow('#validate-palette');
    follow('#validate-typography');

    expect(markNames()).toEqual(['arcs concentriques', 'blocs de formes', 'contenant']);
    follow('#validate-mark');
    expect(shownSteps()).toEqual(['export']);
    expect(sheet().hidden).toBe(false);
    expect(element('#export-links').hidden).toBe(false);
  });
});

describe('the marks ranked by the model', () => {
  /** The proposals of the mark step, by the name each is read by. */
  const markNames = () =>
    [...document.querySelectorAll('#mark-proposals .proposal-name')].map((name) => name.textContent);
  /** The worker's answer to the last ranking asked: the images in the given order, by their indices. */
  const rankAs = (order: (count: number) => number[]) => {
    const { ranking, images } = worker.rankings.at(-1)!;
    worker.send({ type: 'started', name: 'ranking the images' });
    worker.send({ type: 'ranked', ranking, order: order(images.length), durationMs: 2400 });
  };
  /** From the start to the mark step, the image read, its marks not ranked yet. */
  async function reachMarks(): Promise<void> {
    await reachPalette();
    await vi.waitFor(() => expect(worker.rankings).toHaveLength(1));
    follow('#validate-palette');
    follow('#validate-typography');
  }

  it('asks the worker, once the image is read, to rank one image of each candidate by closeness to the image’s vector', async () => {
    await reachPalette();

    await vi.waitFor(() => expect(worker.rankings).toHaveLength(1));
    const { vector, images } = worker.rankings[0]!;
    expect([...vector!]).toEqual([...CLASSIC]);
    expect(images.length).toBeGreaterThan(4);
  });

  it('waits at the mark step, saying so, until the order comes, then proposes its first four', async () => {
    await reachMarks();

    expect(element('#marks-waiting').hidden).toBe(false);
    expect(element('#marks-waiting').textContent).toBe('le modèle classe les marques');
    expect(markNames()).toEqual([]);
    expect(disabled('#validate-mark')).toBe(true);

    rankAs((count) => Array.from({ length: count }, (_, rank) => count - 1 - rank));

    expect(element('#marks-waiting').hidden).toBe(true);
    expect(markNames()).toHaveLength(4);
    // The last candidate declared comes first: the initial in pixels.
    expect(markNames()[0]).toBe('initiale en pixels');
    expect(disabled('#validate-mark')).toBe(false);
  });

  it('ranks the marks again for a new brand name, and passes over an order that comes too late', async () => {
    await reachMarks();
    const first = worker.rankings[0]!;
    follow('#step-list li:nth-child(1) a');
    const field = element<HTMLInputElement>('#brand-name');
    field.value = 'Kiosque Sud';
    field.dispatchEvent(new Event('input'));
    follow('#validate-name');

    await vi.waitFor(() => expect(worker.rankings).toHaveLength(2));
    worker.send({
      type: 'ranked',
      ranking: first.ranking,
      order: first.images.map((_, rank) => rank),
      durationMs: 2400,
    });
    follow('#step-list li:nth-child(6) a');
    expect(element('#marks-waiting').hidden).toBe(false);

    rankAs((count) => Array.from({ length: count }, (_, rank) => count - 1 - rank));
    expect(markNames()[0]).toBe('initiale en pixels');
  });

  it('keeps the order of the marks when another palette is kept', async () => {
    await reachMarks();
    rankAs((count) => Array.from({ length: count }, (_, rank) => count - 1 - rank));
    const before = markNames();
    follow('#step-list li:nth-child(4) a');

    document.querySelectorAll<HTMLInputElement>('#palette-proposals input')[1]!.click();
    follow('#validate-palette');
    follow('#validate-typography');

    expect(markNames()).toEqual(before);
    expect(worker.rankings).toHaveLength(1);
  });

  it('shows no mark at the export step nor in the column while a new name’s marks are ranked: no order the model did not give', async () => {
    await reachMarks();
    rankAs((count) => Array.from({ length: count }, (_, rank) => count - 1 - rank));
    follow('#validate-mark');
    expect(sheet().hidden).toBe(false);
    follow('#step-list li:nth-child(1) a');
    const field = element<HTMLInputElement>('#brand-name');
    field.value = 'Kiosque Sud';
    field.dispatchEvent(new Event('input'));
    follow('#validate-name');

    follow('#step-list li:nth-child(7) a');

    expect(shownSteps()).toEqual(['export']);
    expect(sheet().hidden).toBe(true);
    expect(element('#export-waiting').hidden).toBe(false);
    expect(column()[5]!.text).toBe('6 marque');
    await vi.waitFor(() => expect(worker.rankings).toHaveLength(2));
    rankAs((count) => Array.from({ length: count }, (_, rank) => rank));
    expect(sheet().hidden).toBe(false);
    expect(element('#export-waiting').hidden).toBe(true);
  });

  it('ranks no name the visitor is still typing: not from the name step', async () => {
    await reachMarks();
    rankAs((count) => Array.from({ length: count }, (_, rank) => rank));
    follow('#step-list li:nth-child(1) a');
    const field = element<HTMLInputElement>('#brand-name');
    field.value = 'Kiosq';
    field.dispatchEvent(new Event('input'));

    follow('#language-switch');
    await new Promise((settled) => setTimeout(settled));

    expect(worker.rankings).toHaveLength(1);
  });

  it('clears the message of a ranking that failed once a later ranking succeeds', async () => {
    await reachMarks();
    worker.send({ type: 'error', ranking: worker.rankings[0]!.ranking, kind: 'reading', detail: 'fabricated' });
    follow('#step-list li:nth-child(1) a');
    const field = element<HTMLInputElement>('#brand-name');
    field.value = 'Kiosque Sud';
    field.dispatchEvent(new Event('input'));
    follow('#validate-name');

    await vi.waitFor(() => expect(worker.rankings).toHaveLength(2));
    rankAs((count) => Array.from({ length: count }, (_, rank) => rank));

    expect(status()).toBe('');
  });

  it('says so when the ranking fails, and offers every candidate', async () => {
    await reachMarks();
    const { ranking } = worker.rankings[0]!;

    worker.send({ type: 'error', ranking, kind: 'reading', detail: 'fabricated' });

    expect(status()).toBe('le modèle n’a pas pu classer les marques.');
    expect(element('#marks-waiting').hidden).toBe(true);
    expect(markNames().length).toBeGreaterThan(4);
  });
});

/** Presses the browser's Back or Forward button, and waits for the page to answer. */
async function press(button: 'back' | 'forward', shown: string): Promise<void> {
  history[button]();
  await vi.waitFor(() => expect(shownSteps()).toEqual([shown]));
}

/** The link to the other language. */
const languageLink = () => element<HTMLAnchorElement>('#language-switch');

/**
 * Clicks the language link as the visitor would, and says whether the page kept the click from the
 * browser. Whatever the page did, the click is then kept from happy-dom, which would load the address.
 */
function clickLanguageLink(click: MouseEventInit = {}): boolean {
  let prevented = false;
  const watch = (event: Event) => {
    prevented = event.defaultPrevented;
    event.preventDefault();
  };
  document.addEventListener('click', watch);
  languageLink().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...click }));
  document.removeEventListener('click', watch);
  return prevented;
}

describe('the explainer under the tool', () => {
  const explainer = () => element('#explainer');
  const explainerLink = () => element<HTMLAnchorElement>('#explainer-link');
  /** Whether the explainer and the link that announces it are shown. */
  const explainerShown = () => ({ explainer: !explainer().hidden, link: !explainerLink().closest('p')!.hidden });

  it('stands under the name step with the link that announces it, leaves once the name is validated, and comes back with the name step', async () => {
    expect(explainerShown()).toEqual({ explainer: true, link: true });
    expect(explainer().querySelector('h2')!.textContent).toBe('une charte graphique à partir d’une image');

    follow('#validate-name');
    expect(explainerShown()).toEqual({ explainer: false, link: false });

    await press('back', 'name');
    expect(explainerShown()).toEqual({ explainer: true, link: true });

    await press('forward', 'image');
    expect(explainerShown()).toEqual({ explainer: false, link: false });
    follow('#step-list li:nth-child(1) a');
    expect(shownSteps()).toEqual(['name']);
    expect(explainerShown()).toEqual({ explainer: true, link: true });
  });

  /**
   * Follows the link to the explainer as a plain click does, the visitor asking for reduced motion or not, and
   * returns how the page scrolled to the explainer and whether it kept the click from the browser.
   */
  function followExplainerLink(reducedMotion: boolean): { scrolled: ScrollIntoViewOptions[]; prevented: boolean } {
    const scrolled: ScrollIntoViewOptions[] = [];
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(function (
      this: HTMLElement,
      options?: boolean | ScrollIntoViewOptions,
    ) {
      if (this.id === 'explainer') scrolled.push(options as ScrollIntoViewOptions);
    });
    const matchMedia = vi
      .spyOn(window, 'matchMedia')
      .mockImplementation(
        (query: string) =>
          ({ matches: reducedMotion && query === '(prefers-reduced-motion: reduce)', media: query }) as MediaQueryList,
      );
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    explainerLink().dispatchEvent(click);
    scroll.mockRestore();
    matchMedia.mockRestore();
    return { scrolled, prevented: click.defaultPrevented };
  }

  it('is reached by its link in place, scrolling smoothly, the focus on its first heading, with no entry in the history and the address unchanged', () => {
    const entries = history.length;
    const address = location.href;

    expect(followExplainerLink(false)).toEqual({
      scrolled: [{ behavior: 'smooth', block: 'start' }],
      prevented: true,
    });

    expect(document.activeElement).toBe(explainer().querySelector('h2'));
    expect(history.length).toBe(entries);
    expect(location.href).toBe(address);
    expect(shownSteps()).toEqual(['name']);
  });

  it('is reached at once by its link when the visitor asks for less motion', () => {
    expect(followExplainerLink(true).scrolled).toEqual([{ behavior: 'instant', block: 'start' }]);
    expect(document.activeElement).toBe(explainer().querySelector('h2'));
  });

  it('is written in the other language, its pictures too, on a switch in place', () => {
    typeBrandName('Rivage');

    expect(clickLanguageLink()).toBe(true);

    expect(explainer().querySelector('h2')!.textContent).toBe('a brand guide from an image');
    expect(explainer().getAttribute('aria-label')).toBe('what this tool does');
    expect(explainerLink().textContent).toBe('what this tool does');
    const pictures = [...explainer().querySelectorAll('img')].map((picture) => picture.getAttribute('src'));
    expect(pictures).toContain('/src/explainer/pictures/popova-cover-en.webp');
    expect(pictures.filter((src) => src!.endsWith('-fr.webp'))).toEqual([]);
    expect(explainer().querySelector('a[href^="mailto:"]')!.getAttribute('href')).toBe(
      'mailto:contact@arbona.app?subject=Brand%20guide%20generator',
    );
  });
});

describe('the credit of the example image at the image step', () => {
  const credit = () => element('#example-credit');

  it('names the painter, the painting and its year beside the example image in use', async () => {
    follow('#validate-name');
    expect(credit().hidden).toBe(true);

    follow('#use-example');
    await vi.waitFor(() => expect(element<HTMLImageElement>('#source-preview').hidden).toBe(false));

    expect(credit().hidden).toBe(false);
    expect(credit().textContent).toBe('Lioubov Popova, Painterly Architectonic, 1916');
  });

  it('is not shown beside an image of the visitor’s', async () => {
    follow('#validate-name');
    await chooseImage();

    expect(credit().hidden).toBe(true);
  });

  it('is said in English on the English page', async () => {
    await openAt(ADDRESSES.en);
    follow('#validate-name');
    follow('#use-example');
    await vi.waitFor(() => expect(element<HTMLImageElement>('#source-preview').hidden).toBe(false));

    expect(credit().textContent).toBe('Lyubov Popova, Painterly Architectonic, 1916');
  });
});

describe('the language of the page', () => {
  /** What tells the page's language: its own, its title, the link to the other one and its canonical address. */
  const languageShown = () => ({
    lang: document.documentElement.lang,
    title: document.title,
    step: element('#step-name .step-title').textContent,
    link: languageLink().getAttribute('href'),
    canonical: element<HTMLLinkElement>('link[rel="canonical"]').getAttribute('href'),
  });

  const FRENCH = {
    lang: 'fr',
    title: 'générateur de charte graphique à partir d’une image — arbona',
    step: 'le nom de votre marque',
    link: '/en/tools/brand-guide/',
    canonical: 'https://arbona.app/outils/charte-graphique/',
  };
  const ENGLISH = {
    lang: 'en',
    title: 'brand guidelines from an image, free — arbona',
    step: 'the name of your brand',
    link: '/outils/charte-graphique/',
    canonical: 'https://arbona.app/en/tools/brand-guide/',
  };

  it('is French at the French address, whatever languages the browser prefers', async () => {
    Object.defineProperty(navigator, 'languages', { value: ['en-GB', 'en'], configurable: true });
    await openAt(ADDRESSES.fr);

    expect(languageShown()).toEqual(FRENCH);
  });

  it('is English at the English address, whatever languages the browser prefers', async () => {
    Object.defineProperty(navigator, 'languages', { value: ['fr-FR', 'fr'], configurable: true });
    await openAt(ADDRESSES.en);

    expect(languageShown()).toEqual(ENGLISH);
    expect(element('#step-name .step-count').textContent).toBe('step 1 of 7');
  });

  it('is English at the English address with no final slash, and French at any other address', async () => {
    await openAt('http://localhost:3000/en/tools/brand-guide');
    expect(document.documentElement.lang).toBe('en');

    Object.defineProperty(navigator, 'languages', { value: ['en-GB'], configurable: true });
    await openAt('http://localhost:3000/checks/a-test-page.html');
    expect(document.documentElement.lang).toBe('fr');
  });

  it('with no work in progress, leaves the click on the link to the browser, which opens the other page', () => {
    const entries = history.length;

    expect(clickLanguageLink()).toBe(false);

    expect(languageShown()).toEqual(FRENCH);
    expect(location.href).toBe(ADDRESSES.fr);
    expect(history.length).toBe(entries);
  });

  it('with a brand name typed, switches in place on a plain click, keeps the name, and replaces the address with no new entry in the history', () => {
    const field = element<HTMLInputElement>('#brand-name');
    field.value = 'Rivage';
    field.dispatchEvent(new Event('input'));
    const entries = history.length;

    expect(clickLanguageLink()).toBe(true);

    expect(languageShown()).toEqual(ENGLISH);
    expect(element<HTMLMetaElement>('meta[name="description"]').content).toBe(
      'free brand guidelines from an image: palette, typography and logo, as pdf and css. no sign-up, and your image stays in your browser.',
    );
    expect(field.value).toBe('Rivage');
    expect(location.href).toBe(ADDRESSES.en);
    expect(history.length).toBe(entries);

    expect(clickLanguageLink()).toBe(true);
    expect(languageShown()).toEqual(FRENCH);
    expect(location.href).toBe(ADDRESSES.fr);
  });

  it('with a source image chosen, switches in place and keeps the image', async () => {
    follow('#validate-name');
    await chooseImage();

    expect(clickLanguageLink()).toBe(true);

    expect(languageShown()).toEqual(ENGLISH);
    expect(shownSteps()).toEqual(['image']);
    expect(element<HTMLImageElement>('#source-preview').hidden).toBe(false);
  });

  it('with a source image still being decoded, switches in place', async () => {
    const { readSourceImage } = await import('./read-source-image.ts');
    vi.mocked(readSourceImage).mockImplementationOnce(() => new Promise(() => {}));
    follow('#validate-name');
    const input = element<HTMLInputElement>('#source-image');
    Object.defineProperty(input, 'files', { value: [new File([new Uint8Array([1])], 'slow.jpg')], configurable: true });
    input.dispatchEvent(new Event('change'));

    expect(clickLanguageLink()).toBe(true);
    expect(languageShown()).toEqual(ENGLISH);
  });

  it('with a proposal kept and the image since removed, switches in place', async () => {
    await reachPalette();
    document.querySelectorAll<HTMLInputElement>('#palette-proposals input')[1]!.click();
    follow('#step-list li:nth-child(2) a');
    follow('#remove-image');

    expect(clickLanguageLink()).toBe(true);
    expect(languageShown()).toEqual(ENGLISH);
  });

  it.each([
    ['the Ctrl key', { ctrlKey: true }],
    ['the Command key', { metaKey: true }],
    ['the Shift key', { shiftKey: true }],
    ['the Alt key', { altKey: true }],
    ['the middle button', { button: 1 }],
  ])('with work in progress, leaves a click with %s to the browser', (_, click) => {
    const field = element<HTMLInputElement>('#brand-name');
    field.value = 'Rivage';
    field.dispatchEvent(new Event('input'));

    expect(clickLanguageLink(click)).toBe(false);

    expect(languageShown()).toEqual(FRENCH);
    expect(location.href).toBe(ADDRESSES.fr);
  });

  it('gives the address of the language in use to the steps the browser’s Back button leads to after a switch', async () => {
    element<HTMLInputElement>('#brand-name').value = 'Rivage';
    await reachPalette();
    expect(location.href).toBe(ADDRESSES.fr);

    expect(clickLanguageLink()).toBe(true);
    expect(location.href).toBe(ADDRESSES.en);

    // Back only: happy-dom's replaceState drops the entries after the one it replaces, which a browser keeps, so Forward
    // after a switch cannot be pressed here.
    await press('back', 'reading');
    expect(location.href).toBe(ADDRESSES.en);
    await press('back', 'image');
    expect(location.href).toBe(ADDRESSES.en);
    await press('back', 'name');
    expect(location.href).toBe(ADDRESSES.en);
    expect(languageShown()).toEqual(ENGLISH);
  });

  it('gives the address of the language in use to an entry the browser’s Back button lands on and the page passes over, even when there is nowhere further to go', async () => {
    element<HTMLInputElement>('#brand-name').value = 'Rivage';
    await reachPalette();
    follow('#step-list li:nth-child(2) a');
    follow('#remove-image');
    expect(clickLanguageLink()).toBe(true);
    // The palette's entry, made in French, no longer holds once the image is removed: the page passes over it. In
    // happy-dom, going on would land on entries of earlier tests; history.go is stubbed to go nowhere, as a browser
    // does past the first entry or the last. What a browser then shows in its bar is beyond happy-dom: the test reads
    // the address the page leaves.
    const go = vi.spyOn(history, 'go').mockImplementation(() => {});
    try {
      history.back();
      await vi.waitFor(() => expect(go).toHaveBeenCalledWith(-1));

      expect(location.href).toBe(ADDRESSES.en);
      expect(shownSteps()).toEqual(['image']);
    } finally {
      go.mockRestore();
    }
  });
});

describe('the page kept offline, in a production build', () => {
  /** A fake service worker of a registration: what it is told, and a way to move it to a new state. */
  function fakeWorker(state: ServiceWorkerState) {
    const listeners: (() => void)[] = [];
    const worker = {
      state,
      told: [] as unknown[],
      postMessage(message: unknown) {
        this.told.push(message);
      },
      addEventListener: (_type: string, listener: () => void) => listeners.push(listener),
      become(next: ServiceWorkerState) {
        worker.state = next;
        for (const listener of listeners) listener();
      },
    };
    return worker;
  }
  type FakeWorker = ReturnType<typeof fakeWorker>;

  /** The registrations the page made, by the address of their script, each with its workers and its asks for an update. */
  let registrations: Map<
    string,
    {
      installing: FakeWorker | null;
      waiting: FakeWorker | null;
      active: FakeWorker | null;
      update: ReturnType<typeof vi.fn>;
      found: (() => void)[];
    }
  >;
  /** The workers a new registration has: an active one unless a test says otherwise. */
  let workersOfNext: () => { installing?: FakeWorker; waiting?: FakeWorker; active?: FakeWorker };

  /** What the page has loaded of the site and of another, as the browser lists it. */
  const LOADED = [
    'http://localhost:3000/outils/charte-graphique/assets/index-B4K-QfkQ.js',
    'http://localhost:3000/outils/charte-graphique/assets/index-BRGMWXct.css',
    'https://example.com/font.woff2',
  ];
  const LOADED_OF_THE_SITE = LOADED.slice(0, 2);

  beforeEach(() => {
    registrations = new Map();
    workersOfNext = () => ({ active: fakeWorker('activated') });
    vi.stubEnv('PROD', true);
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue(
      LOADED.map((name) => ({ name })) as unknown as PerformanceEntryList,
    );
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        register: async (script: string) => {
          if (!registrations.has(script)) {
            const { installing = null, waiting = null, active = null } = workersOfNext();
            const found: (() => void)[] = [];
            registrations.set(script, {
              installing,
              waiting,
              active,
              found,
              update: vi.fn(async () => {}),
            });
          }
          const registration = registrations.get(script)!;
          return {
            get installing() {
              return registration.installing;
            },
            get waiting() {
              return registration.waiting;
            },
            get active() {
              return registration.active;
            },
            update: registration.update,
            addEventListener: (_type: string, listener: () => void) => registration.found.push(listener),
          };
        },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });

  it('registers the service worker of its own address, and tells it its page and the site’s files it loaded', async () => {
    await openAt(ADDRESSES.fr);

    await vi.waitFor(() => expect([...registrations.keys()]).toEqual(['/outils/charte-graphique/sw.js']));
    const { active } = registrations.get('/outils/charte-graphique/sw.js')!;
    await vi.waitFor(() =>
      expect(active!.told).toContainEqual({
        loaded: ['http://localhost:3000/outils/charte-graphique/', ...LOADED_OF_THE_SITE],
      }),
    );
  });

  it('registers the English page’s own service worker at the English address', async () => {
    await openAt(ADDRESSES.en);

    await vi.waitFor(() => expect([...registrations.keys()]).toEqual(['/en/tools/brand-guide/sw.js']));
  });

  it('registers the other page’s service worker on a switch in place, asks it for a new version, and tells it that page and the files loaded', async () => {
    await openAt(ADDRESSES.fr);
    const field = element<HTMLInputElement>('#brand-name');
    field.value = 'Rivage';
    field.dispatchEvent(new Event('input'));

    expect(clickLanguageLink()).toBe(true);

    await vi.waitFor(() =>
      expect([...registrations.keys()]).toEqual(['/outils/charte-graphique/sw.js', '/en/tools/brand-guide/sw.js']),
    );
    const english = registrations.get('/en/tools/brand-guide/sw.js')!;
    await vi.waitFor(() => expect(english.update).toHaveBeenCalled());
    expect(english.active!.told).toContainEqual({
      loaded: ['http://localhost:3000/en/tools/brand-guide/', ...LOADED_OF_THE_SITE],
    });
    expect(registrations.get('/outils/charte-graphique/sw.js')!.update).not.toHaveBeenCalled();
  });

  it('tells a waiting new version too, and again once it is active', async () => {
    const waiting = fakeWorker('installed');
    const active = fakeWorker('activated');
    workersOfNext = () => ({ waiting, active });
    await openAt(ADDRESSES.fr);
    const loaded = { loaded: ['http://localhost:3000/outils/charte-graphique/', ...LOADED_OF_THE_SITE] };

    await vi.waitFor(() => expect(waiting.told).toEqual([loaded]));
    expect(active.told).toEqual([loaded]);

    const registration = registrations.get('/outils/charte-graphique/sw.js')!;
    registration.active = waiting;
    registration.waiting = null;
    waiting.become('activated');

    expect(waiting.told).toEqual([loaded, loaded]);
  });

  it('tells a new version found later, as it installs and once installed', async () => {
    await openAt(ADDRESSES.fr);
    await vi.waitFor(() => expect(registrations.size).toBe(1));
    const registration = registrations.get('/outils/charte-graphique/sw.js')!;
    const installing = fakeWorker('installing');

    registration.installing = installing;
    for (const found of registration.found) found();
    expect(installing.told).toHaveLength(1);

    registration.installing = null;
    registration.waiting = installing;
    installing.become('installed');
    expect(installing.told).toHaveLength(2);
  });
});

describe('the browser’s Back and Forward buttons', () => {
  it('go from step to step, the inputs and choices kept, the focus on the title of the step', async () => {
    element<HTMLInputElement>('#brand-name').value = 'Rivage';
    await reachPalette();

    await press('back', 'reading');
    expect(document.activeElement).toBe(element('#step-reading h2'));
    await press('back', 'image');
    expect(element<HTMLImageElement>('#source-preview').hidden).toBe(false);
    await press('back', 'name');
    expect(element<HTMLInputElement>('#brand-name').value).toBe('Rivage');

    await press('forward', 'image');
    await press('forward', 'reading');
    expect(readingFigure().hidden).toBe(false);
    await press('forward', 'palette');
    expect(document.activeElement).toBe(element('#step-palette h2'));
  });

  it('have one entry for each step moved to, none for the page opening on the name nor for a link that moves no step, and leave the address as it was', async () => {
    const address = location.href;
    const entries = history.length;

    follow('#validate-image');
    follow('#validate-name');
    follow('#validate-image');
    await chooseImage();
    follow('#remove-image');

    expect(shownSteps()).toEqual(['image']);
    expect(history.length).toBe(entries + 1);
    expect(location.href).toBe(address);
  });

  it('never show a step out of reach once the image is removed, and are never pressed for nothing', async () => {
    await reachPalette();
    follow('#step-list li:nth-child(2) a');
    follow('#remove-image');

    // The palette and the reading before it are out of reach, and the image is the step shown: Back goes on to the name.
    await press('back', 'name');
    await press('forward', 'image');
    expect(
      column()
        .slice(2)
        .every(({ link }) => !link),
    ).toBe(true);
  });

  it('pass over the steps reached with an image since replaced, while the new one is read', async () => {
    await reachPalette();
    follow('#validate-palette');
    follow('#step-list li:nth-child(2) a');
    follow('#remove-image');
    await chooseImage('other.jpg');

    // The model reads the new image: the typography, the palette and the reading were the image before's.
    expect(status()).toBe('le modèle lit l’image dans ce navigateur');
    await press('back', 'name');
  });

  /** Gives a new image at a later step, through the file control, and waits for the page to bring the visitor back to the image step. */
  async function replaceImage(name: string): Promise<void> {
    const input = element<HTMLInputElement>('#source-image');
    Object.defineProperty(input, 'files', {
      value: [new File([new Uint8Array([4, 5, 6])], name, { type: 'image/jpeg' })],
      configurable: true,
    });
    input.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(shownSteps()).toEqual(['image']));
  }

  it('never lead back to the steps of an image no longer in use, once the new one is read', async () => {
    follow('#validate-name');
    follow('#use-example');
    await vi.waitFor(() => expect(element<HTMLImageElement>('#source-preview').hidden).toBe(false));
    follow('#validate-image');
    follow('#continue-reading');
    expect(shownSteps()).toEqual(['palette']);

    await replaceImage('new.jpg');
    follow('#validate-image');
    consentLink().click();
    answer(MODERN);
    await vi.waitFor(() => expect(readingFigure().hidden).toBe(false));
    follow('#continue-reading');
    expect(shownSteps()).toEqual(['palette']);

    await press('back', 'reading');
    await press('back', 'image');
    await press('back', 'name');
    await press('forward', 'image');
    await press('forward', 'reading');
    await press('forward', 'palette');
  });

  it('lead from the image step, once a new image given at a later step is read, back to the name and not to a later step', async () => {
    await reachPalette();
    follow('#validate-palette');
    expect(shownSteps()).toEqual(['typography']);

    await replaceImage('new.jpg');
    answer(MODERN);
    await vi.waitFor(() => expect(status()).toBe(''));

    await press('back', 'name');
    await press('forward', 'image');
  });

  it('keep the image step once when an image is removed and chosen again, or replaced several times at the image step', async () => {
    await reachPalette();
    follow('#step-list li:nth-child(2) a');
    follow('#remove-image');
    await chooseImage('again.jpg');
    answer(MODERN);
    await vi.waitFor(() => expect(status()).toBe(''));
    follow('#validate-image');
    follow('#continue-reading');
    expect(shownSteps()).toEqual(['palette']);
    follow('#step-list li:nth-child(2) a');
    for (const name of ['third.jpg', 'fourth.jpg']) {
      follow('#remove-image');
      await chooseImage(name);
      answer(CLASSIC);
      await vi.waitFor(() => expect(status()).toBe(''));
    }

    // The palette and reading reached with 'again.jpg' belong to an image no longer in use.
    await press('back', 'name');
    await press('forward', 'image');
  });
});
