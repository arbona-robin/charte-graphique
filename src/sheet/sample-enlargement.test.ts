import { describe, expect, it } from 'vitest';
import { sampleEnlargement, type SampleLaidOut } from './sample-enlargement.ts';

/** A drawing that holds up to a factor, every text on one line and uncut, as the browser would lay it out. */
const holdingUpTo =
  (largest: number) =>
  (factor: number): SampleLaidOut => ({ overflows: factor > largest, texts: [{ kind: 'line', lines: 1, cut: false }] });

describe('the enlargement of the text on the type and spacing page', () => {
  it('is the largest factor, by halves, at which the drawing holds in the page', () => {
    expect(sampleEnlargement(holdingUpTo(2.7))).toEqual({ factor: 2.5, fits: true });
    expect(sampleEnlargement(holdingUpTo(3))).toEqual({ factor: 3, fits: true });
  });

  it('is twelve at most, however much room there is', () => {
    expect(sampleEnlargement(holdingUpTo(40))).toEqual({ factor: 12, fits: true });
  });

  it('is one, the true sizes, when the drawing holds at no larger factor', () => {
    expect(sampleEnlargement(holdingUpTo(1.2))).toEqual({ factor: 1, fits: true });
  });

  it('is one, and says that nothing fits, when the drawing overflows even at its true sizes', () => {
    expect(sampleEnlargement(holdingUpTo(0.5))).toEqual({ factor: 1, fits: false });
  });

  it('lets the brand name go on two lines, never three', () => {
    const brandName =
      (linesAt: (factor: number) => number) =>
      (factor: number): SampleLaidOut => ({
        overflows: false,
        texts: [{ kind: 'brand name', lines: linesAt(factor), cut: false }],
      });

    expect(sampleEnlargement(brandName((factor) => (factor > 6 ? 3 : 2)))).toEqual({ factor: 6, fits: true });
  });

  it('lets the paragraph go on three lines, never four', () => {
    const paragraph = (factor: number): SampleLaidOut => ({
      overflows: false,
      texts: [{ kind: 'paragraph', lines: factor > 4 ? 4 : 3, cut: false }],
    });

    expect(sampleEnlargement(paragraph)).toEqual({ factor: 4, fits: true });
  });

  it('keeps every other text on one line', () => {
    const title = (factor: number): SampleLaidOut => ({
      overflows: false,
      texts: [{ kind: 'line', lines: factor > 3.5 ? 2 : 1, cut: false }],
    });

    expect(sampleEnlargement(title)).toEqual({ factor: 3.5, fits: true });
  });

  it('never holds a text wider than its column, as a brand name of one long word', () => {
    const longWord = (factor: number): SampleLaidOut => ({
      overflows: false,
      texts: [{ kind: 'brand name', lines: 1, cut: factor > 1.5 }],
    });

    expect(sampleEnlargement(longWord)).toEqual({ factor: 1.5, fits: true });
  });
});
