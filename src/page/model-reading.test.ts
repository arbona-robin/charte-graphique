// @vitest-environment happy-dom
/**
 * The model reads the visitor's source image (#30), seen as the visitor sees it: the whole
 * page runs, with a fake in place of the two edges happy-dom lacks, the model worker and the
 * browser's decoding of an image. The worker is driven by fabricated events.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import page from '../../index.html?raw';
import { PHRASINGS } from '../core/intent.ts';
import type { ModelEvent } from '../model/model-events.ts';
import { CALIBRATION } from '../model/calibration.ts';

/** The readings the page asked of the fake worker, and a way to answer as the worker would. */
const worker = vi.hoisted(() => ({
  readings: [] as { reading: number; image: Blob }[],
  listeners: [] as ((event: ModelEvent) => void)[],
  send(event: ModelEvent) {
    for (const listener of this.listeners) listener(event);
  },
}));

vi.mock('../model/model-reader.ts', () => ({
  createModelReader: () => ({
    read: (reading: number, image: Blob) => worker.readings.push({ reading, image }),
    listen: (listener: (event: ModelEvent) => void) => worker.listeners.push(listener),
  }),
}));

// Decoding for the palette: a small image of mid-tones, whatever the file.
vi.mock('./read-source-image.ts', async (original) => ({
  ...(await original<typeof import('./read-source-image.ts')>()),
  readSourceImage: vi.fn(async () => {
    const colours = [[120, 140, 90], [150, 110, 100], [100, 130, 160], [140, 140, 140], [160, 120, 60]];
    return { width: colours.length, height: 1, data: new Uint8ClampedArray(colours.flatMap((colour) => [...colour, 255])) };
  }),
}));

/** The image vector the model would give for an image nearest to one phrasing. */
const vectorOf = (phrase: string) => new Float32Array(CALIBRATION.vectors[phrase]!);
const CLASSIC = vectorOf(PHRASINGS.classicModern[0]![0]);
const MODERN = vectorOf(PHRASINGS.classicModern[0]![1]);

const consentLink = () => document.querySelector<HTMLAnchorElement>('#read-image')!;
const sheet = () => document.querySelector<HTMLElement>('#sheet')!;
const typographyLabels = () => [...document.querySelectorAll('#typography-proposals label')].map((label) => label.textContent ?? '');

/** Chooses a source image through the file control, as the visitor does. */
async function chooseImage(name = 'photo.jpg'): Promise<Blob> {
  const file = new File([new Uint8Array([1, 2, 3])], name, { type: 'image/jpeg' });
  const input = document.querySelector<HTMLInputElement>('#source-image')!;
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  input.dispatchEvent(new Event('change'));
  await vi.waitFor(() => expect(document.querySelector<HTMLImageElement>('#source-preview')!.hidden).toBe(false));
  return file;
}

/** The worker's answer to the last reading asked: the model loads, then reads the image as `vector`. */
function answer(vector: Float32Array): void {
  const { reading } = worker.readings.at(-1)!;
  worker.send({ type: 'download-progress', file: 'onnx/vision_model_quantized.onnx', received: 4, total: 9, origin: 'network' });
  worker.send({ type: 'ready' });
  worker.send({ type: 'step', name: 'reading the image', durationMs: 30 });
  worker.send({ type: 'done', reading, vector, durationMs: 50 });
}

beforeEach(async () => {
  vi.resetModules();
  worker.readings = [];
  worker.listeners = [];
  Object.defineProperty(navigator, 'languages', { value: ['fr-FR'], configurable: true });
  document.documentElement.innerHTML = page.slice(page.indexOf('<head>'), page.lastIndexOf('</html>')).replace(/<script[^>]*><\/script>/, '');
  await import('../main.ts');
});

afterEach(() => {
  document.documentElement.innerHTML = '';
});

describe('a visitor’s source image', () => {
  it('shows the image with a link giving the size of the download, and downloads nothing before the click', async () => {
    await chooseImage();

    expect(consentLink().hidden).toBe(false);
    expect(consentLink().textContent).toMatch(/^lire l’image avec le modèle \(23,7 Mo à télécharger\)$/);
    expect(worker.readings).toEqual([]);
  });

  it('shows no brand guide before the model has read it', async () => {
    await chooseImage();
    consentLink().click();

    expect(worker.readings).toHaveLength(1);
    expect(sheet().hidden).toBe(true);
  });

  it('shows no brand guide when the brand name is typed before the reading', async () => {
    await chooseImage();
    const field = document.querySelector<HTMLInputElement>('#brand-name')!;
    field.value = 'Rivage';
    field.dispatchEvent(new Event('input'));

    expect(sheet().hidden).toBe(true);
    expect(document.querySelector<HTMLElement>('#export-links')!.hidden).toBe(true);
  });

  it('reads the image after the click, and shows the brand guide of the intent it reads', async () => {
    const image = await chooseImage();
    consentLink().click();

    expect(worker.readings[0]!.image).toBe(image);
    answer(CLASSIC);

    await vi.waitFor(() => expect(sheet().hidden).toBe(false));
    expect(consentLink().hidden).toBe(true);
    // A classic intent pairs two families; a modern one sets everything in one.
    expect(typographyLabels().every((label) => label.includes('+'))).toBe(true);
  });

  it('reads a later image at once, the model being loaded, and follows its intent', async () => {
    await chooseImage();
    consentLink().click();
    answer(CLASSIC);
    await vi.waitFor(() => expect(sheet().hidden).toBe(false));

    await chooseImage('other.jpg');

    expect(consentLink().hidden).toBe(true);
    expect(worker.readings).toHaveLength(2);
    answer(MODERN);
    await vi.waitFor(() => expect(typographyLabels().some((label) => label.includes('+'))).toBe(false));
  });

  it('keeps a kept palette proposal for the next image, where it still exists', async () => {
    await chooseImage();
    consentLink().click();
    answer(CLASSIC);
    await vi.waitFor(() => expect(sheet().hidden).toBe(false));
    const second = document.querySelectorAll<HTMLInputElement>('#palette-proposals input')[1]!;
    second.click();
    const keptLabel = second.labels![0]!.textContent;

    await chooseImage('other.jpg');
    answer(CLASSIC);

    await vi.waitFor(() => {
      const checked = document.querySelector<HTMLInputElement>('#palette-proposals input:checked')!;
      expect(checked.labels![0]!.textContent).toBe(keptLabel);
    });
  });

  it('words the consent link in English for an English visitor', async () => {
    document.querySelector<HTMLAnchorElement>('#language-switch')!.click();
    await chooseImage();

    expect(consentLink().textContent).toBe('read the image with the model (23.7 MB to download)');
  });

  it('says so when the download fails, shows no brand guide, and offers the link again', async () => {
    await chooseImage();
    consentLink().click();
    const { reading } = worker.readings[0]!;

    worker.send({ type: 'error', reading, kind: 'download', detail: 'network' });

    expect(document.querySelector('#status')!.textContent).toBe('le modèle n’a pas pu lire l’image');
    expect(sheet().hidden).toBe(true);
    expect(consentLink().hidden).toBe(false);
  });

  it('shows only the reading of the image in use, never one that came too late', async () => {
    await chooseImage();
    consentLink().click();
    const first = worker.readings[0]!.reading;
    await chooseImage('other.jpg');

    worker.send({ type: 'done', reading: first, vector: CLASSIC, durationMs: 50 });
    expect(sheet().hidden).toBe(true);

    answer(MODERN);
    await vi.waitFor(() => expect(sheet().hidden).toBe(false));
    expect(typographyLabels().some((label) => label.includes('+'))).toBe(false);
  });

  it('still shows the reading of the image in use when a later file cannot be read', async () => {
    await chooseImage();
    consentLink().click();
    const { reading } = worker.readings[0]!;
    const { readSourceImage } = await import('./read-source-image.ts');
    vi.mocked(readSourceImage).mockRejectedValueOnce(new Error('not an image'));
    const input = document.querySelector<HTMLInputElement>('#source-image')!;
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'notes.txt')], configurable: true });
    input.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(document.querySelector('#status')!.textContent).toBe('ce fichier n’est pas une image lisible'));

    worker.send({ type: 'done', reading, vector: CLASSIC, durationMs: 50 });

    await vi.waitFor(() => expect(sheet().hidden).toBe(false));
  });
});
