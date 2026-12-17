// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '../messages/catalogue.ts';
import { positionInWords, readingFigure, strongestTrait } from './reading-figure.ts';

const fr = CATALOGUE.fr.page.readingFigure;
const en = CATALOGUE.en.page.readingFigure;

describe('a position on an axis, in words', () => {
  it.each([
    [0.05, 'très calme'],
    [0.3, 'plutôt calme'],
    [0.5, 'entre calme et énergique'],
    [0.7, 'plutôt énergique'],
    [0.95, 'très énergique'],
  ])('reads %s on calm–energetic as "%s"', (position, words) => {
    expect(positionInWords('calmEnergetic', position, fr)).toBe(words);
  });

  it('says it in English for an English visitor', () => {
    expect(positionInWords('structuredLoose', 0.9, en)).toBe('very loose');
    expect(positionInWords('classicModern', 0.5, en)).toBe('between classic and modern');
  });
});

describe('the strongest trait of a reading', () => {
  it('is the axis read farthest from its middle, in words', () => {
    expect(
      strongestTrait({ calmEnergetic: 0.3, classicModern: 0.5, structuredLoose: 0.92, organicGeometric: 0.4 }, fr),
    ).toBe('très libre');
    expect(
      strongestTrait({ calmEnergetic: 0.3, classicModern: 0.5, structuredLoose: 0.55, organicGeometric: 0.4 }, en),
    ).toBe('rather calm');
  });

  it('is nothing when every axis is read between its poles', () => {
    expect(
      strongestTrait({ calmEnergetic: 0.45, classicModern: 0.5, structuredLoose: 0.6, organicGeometric: 0.4 }, fr),
    ).toBeUndefined();
  });
});

describe('the figure of the reading', () => {
  const intent = { calmEnergetic: 0.2, classicModern: 0.5, structuredLoose: 1, organicGeometric: 0 };

  it('shows one row per axis, the first pole on the left and the second on the right', () => {
    const figure = readingFigure(intent, fr);
    const rows = [...figure.querySelectorAll('.reading-axis')].map((row) =>
      [...row.querySelectorAll('.reading-pole')].map((pole) => pole.textContent),
    );
    expect(rows).toEqual([
      ['calme', 'énergique'],
      ['classique', 'moderne'],
      ['structurée', 'libre'],
      ['organique', 'géométrique'],
    ]);
  });

  it('puts the stroke of each axis at the position read, as a share of the rule', () => {
    const figure = readingFigure(intent, fr);
    const strokes = [...figure.querySelectorAll<SVGLineElement>('.reading-stroke')].map((stroke) =>
      stroke.getAttribute('x1'),
    );
    expect(strokes).toEqual(['20%', '50%', '100%', '0%']);
  });

  it('graduates each rule in tenths, its ends included, the ticks taller toward the poles and shortest at the middle', () => {
    const rule = readingFigure(intent, fr).querySelector('.reading-rule')!;
    const ticks = [...rule.querySelectorAll('.reading-tick')];
    expect(ticks.map((tick) => tick.getAttribute('x1'))).toEqual([
      '0%',
      '10%',
      '20%',
      '30%',
      '40%',
      '50%',
      '60%',
      '70%',
      '80%',
      '90%',
      '100%',
    ]);
    const height = (tick: Element) => parseFloat(tick.getAttribute('y2')!) - parseFloat(tick.getAttribute('y1')!);
    expect(height(ticks[5]!)).toBeLessThan(height(ticks[4]!));
    expect(height(ticks[0]!)).toBe(height(ticks[10]!));
    expect(height(ticks[0]!)).toBeGreaterThan(height(ticks[1]!));
  });

  it('tells each stroke how far it stands from the middle and its rank, for it to come in from the middle, one after the other', () => {
    const strokes = [...readingFigure(intent, fr).querySelectorAll<SVGLineElement>('.reading-stroke')];
    expect(strokes.map((stroke) => stroke.style.getPropertyValue('--from'))).toEqual(['30%', '0%', '-50%', '50%']);
    expect(strokes.map((stroke) => stroke.style.getPropertyValue('--rank'))).toEqual(['0', '1', '2', '3']);
  });

  it('gives screen readers the reading in words, the drawing kept from them', () => {
    const figure = readingFigure(intent, fr);
    expect([...figure.querySelectorAll('.visually-hidden li')].map((item) => item.textContent)).toEqual([
      'plutôt calme',
      'entre classique et moderne',
      'très libre',
      'très organique',
    ]);
    expect([...figure.querySelectorAll('svg')].every((drawing) => drawing.getAttribute('aria-hidden') === 'true')).toBe(
      true,
    );
  });
});
