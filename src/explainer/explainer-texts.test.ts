/**
 * What the explainer's words say of the model's reading (#72): the phrases it quotes for the
 * calm–energetic axis are the first pair the calibration reads that axis with, as the model reads
 * them, the French ones a translation held to nothing.
 */
import { describe, expect, it } from 'vitest';
import calibration from '../model/calibration.json';
import { intentOfScores } from '../core/reading.ts';
import { CATALOGUE, type Language } from '../messages/catalogue.ts';
import { CALIBRATION } from '../model/calibration.ts';
import { positionInWords } from '../page/reading-figure.ts';
import { EXAMPLES } from './examples.ts';

const smallModel = (language: Language) => CATALOGUE[language].page.explainer.smallModel.paragraphs.join(' ');

describe('the explainer’s words on the model', () => {
  it('quote in English the first pair of phrases the calibration reads calm–energetic with', () => {
    const [calm, energetic] = calibration.phrasings.calmEnergetic[0]!;

    expect(smallModel('en')).toContain(`“${calm}”`);
    expect(smallModel('en')).toContain(`“${energetic}”`);
  });
});

/**
 * What each example's text says the model read, by the author: the axes named, hand-written; how
 * near each pole, in the reading figure's own words, from the intent the model read in advance.
 */
const READ_IN_EXAMPLES = {
  popova: ['calmEnergetic', 'organicGeometric'],
  minuit: ['structuredLoose'],
  mariner: ['structuredLoose'],
} as const;

describe('the examples’ texts', () => {
  it.each(EXAMPLES.map((example) => [example.key, example] as const))(
    'say of %s what the model read in it, in the reading figure’s words',
    (key, { file }) => {
      const intent = intentOfScores(CALIBRATION.references[file]!, CALIBRATION);
      for (const axis of READ_IN_EXAMPLES[key]) {
        const english = positionInWords(axis, intent[axis], CATALOGUE.en.page.readingFigure);
        expect(CATALOGUE.en.page.explainer.examples[key].description, axis).toContain(english);
        // The French figure speaks of an image, the text sometimes of a fabric: a feminine ending may drop.
        const french = positionInWords(axis, intent[axis], CATALOGUE.fr.page.readingFigure);
        const description = CATALOGUE.fr.page.explainer.examples[key].description;
        expect(description.includes(french) || description.includes(french.replace(/e$/, '')), axis).toBe(true);
      }
    },
  );

  it('say what the author read in the figures: very energetic and geometric, very structured, rather loose', () => {
    const said = EXAMPLES.map(({ key }) => CATALOGUE.en.page.explainer.examples[key].description).join(' ');
    for (const words of ['very energetic', 'very geometric', 'very structured', 'rather loose'])
      expect(said).toContain(words);
  });
});
