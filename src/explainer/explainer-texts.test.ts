/**
 * What the explainer's words say of the model's reading (#72): the phrases it quotes for the
 * calm–energetic axis are the first pair the calibration reads that axis with, as the model reads
 * them, the French ones a translation held to nothing.
 */
import { describe, expect, it } from 'vitest';
import calibration from '../model/calibration.json';
import { CATALOGUE, type Language } from '../messages/catalogue.ts';

const smallModel = (language: Language) => CATALOGUE[language].page.explainer.smallModel.paragraphs.join(' ');

describe('the explainer’s words on the model', () => {
  it('quote in English the first pair of phrases the calibration reads calm–energetic with', () => {
    const [calm, energetic] = calibration.phrasings.calmEnergetic[0]!;

    expect(smallModel('en')).toContain(`“${calm}”`);
    expect(smallModel('en')).toContain(`“${energetic}”`);
  });
});
