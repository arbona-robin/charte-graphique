/**
 * The calibration file ships with the tool and is computed offline (scripts/model/calibrate.mjs).
 * These tests fail when it no longer matches what the tool reads it with: the core's
 * phrasings, or the images of the reference set.
 */
import { describe, expect, it } from 'vitest';
import manifest from '../../reference-set/manifest.json';
import { AXES, PHRASINGS } from '../core/intent.ts';
import { CALIBRATION } from './calibration.ts';

describe('the calibration of the model', () => {
  it('was computed from the core’s phrasings: computed again whenever one changes', () => {
    expect(CALIBRATION.phrasings).toEqual(PHRASINGS);
  });

  it('records the model, its revision and the precision of each encoder: the image one the visitor gets, the text one offline', () => {
    expect(CALIBRATION.model).toEqual({
      id: expect.stringMatching(/TinyCLIP/),
      revision: expect.stringMatching(/^[0-9a-f]{40}$/),
      precision: { image: 'q8', text: 'fp32' },
    });
  });

  it('holds a vector for every phrasing, all of one length', () => {
    const phrases = AXES.flatMap((axis) => PHRASINGS[axis].flat());
    const lengths = new Set(phrases.map((phrase) => CALIBRATION.vectors[phrase]?.length));

    expect(lengths.size).toBe(1);
    expect([...lengths][0]).toBeGreaterThan(0);
  });

  it('holds a score on every axis for every image of the reference set, and for nothing else', () => {
    expect(Object.keys(CALIBRATION.references).sort()).toEqual(manifest.images.map(({ file }) => file).sort());
    for (const [file, scores] of Object.entries(CALIBRATION.references)) {
      for (const axis of AXES) expect(Number.isFinite(scores[axis]), `${file} on ${axis}`).toBe(true);
    }
  });
});
