/**
 * The orders of the marks read in advance (#42), computed in a browser by the visitor's path and
 * shipped with the tool: they cover the reference set, record the model they come from, and each
 * holds exactly the candidates its brand name draws.
 */
import { expect, it } from 'vitest';
import manifest from '../../reference-set/manifest.json';
import { generateBrandGuide, isSameMark } from '../core/brand-guide.ts';
import { intentOfScores } from '../core/reading.ts';
import { CALIBRATION } from './calibration.ts';
import calibration from './calibration.json';
import { MARK_ORDERS, orderReadInAdvance } from './mark-orders.ts';

const PIXELS = { width: 1, height: 1, data: new Uint8ClampedArray([120, 140, 90, 255]) };

it('holds an order for every image of the reference set, under its brand name', () => {
  expect(Object.keys(MARK_ORDERS.orders).sort()).toEqual(manifest.images.map(({ file }) => file).sort());
  for (const { file, brandName } of manifest.images) expect(MARK_ORDERS.orders[file]!.brandName, file).toBe(brandName);
});

it('records the model, its revision and its precision, those of the calibration', () => {
  expect(MARK_ORDERS.model).toEqual(calibration.model);
});

it('orders exactly the candidates each brand name draws at the intent read in the image, each once', () => {
  const name = ({ family, variant }: { family: string; variant: string | null }) =>
    variant ? `${family}/${variant}` : family;
  for (const { file, brandName } of manifest.images) {
    // A family may draw or not according to the intent, as the initial in the hollow finds room or not.
    const intent = intentOfScores(CALIBRATION.references[file]!, CALIBRATION);
    const candidates = generateBrandGuide({ pixels: PIXELS, brandName, intent }).markCandidates.map(name).sort();

    expect(MARK_ORDERS.orders[file]!.order.map(name).sort(), file).toEqual(candidates);
  }
});

it('gives an image’s order for its own brand name only: the marks of another name are others', () => {
  const order = orderReadInAdvance('medici-ewer.jpg', 'Atelier Brume')!;

  expect(order.some((mark) => isSameMark(mark, { family: 'rotation', variant: null }))).toBe(true);
  expect(orderReadInAdvance('medici-ewer.jpg', 'Rivage')).toBeUndefined();
  expect(orderReadInAdvance('unknown.jpg', 'Atelier Brume')).toBeUndefined();
});
