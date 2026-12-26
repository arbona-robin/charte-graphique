/**
 * Where the plot of the article puts each reference image (#75): at its rank on each axis, whatever
 * the distance between the scores.
 */
import { describe, expect, it } from 'vitest';
import calibration from '../model/calibration.json';
import { placeByRank } from './axis-plot.ts';

describe('the place of a reference image on the plot', () => {
  it('is its rank on each axis, spread evenly from 0, calm and classic, to 1, energetic and modern', () => {
    const scores = {
      'a.jpg': { calmEnergetic: -0.5, classicModern: 0.9 },
      'b.jpg': { calmEnergetic: 0.4, classicModern: -0.2 },
      'c.jpg': { calmEnergetic: 0.41, classicModern: 0.1 },
    };
    expect(placeByRank(scores)).toEqual([
      { file: 'a.jpg', energetic: 0, modern: 1 },
      { file: 'b.jpg', energetic: 0.5, modern: 0 },
      { file: 'c.jpg', energetic: 1, modern: 0.5 },
    ]);
  });

  it('puts the 27 images where the author saw them in the preview he validated', () => {
    const places = new Map(placeByRank(calibration.references).map((place) => [place.file, place]));
    expect(places.size).toBe(27);
    // Read in the preview of 2026-12-26: the calmest, the most energetic, the most classic, the most modern, and one in the middle.
    expect(places.get('platt-cornish-landscape.jpg')!.energetic).toBe(0);
    expect(places.get('synthetic-vivid-bands.png')!.energetic).toBe(1);
    expect(places.get('church-cotopaxi.jpg')!.modern).toBe(0);
    expect(places.get('synthetic-flat-mark-transparent.png')!.modern).toBe(1);
    expect(places.get('chase-at-the-seaside.jpg')!.energetic).toBe(0.5);
  });
});
