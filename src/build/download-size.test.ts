/// <reference types="node" />
/**
 * The sizes of the download the explainer states (#72): its answer on why a download, and how
 * large, writes them as text, which must say what the files weigh, to the tenth of a megabyte, as
 * the reading step does from the same files.
 */
import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '../messages/catalogue.ts';
import { downloadBytes } from './download-size.ts';

const answer = (language: 'fr' | 'en') =>
  CATALOGUE[language].page.explainer.questions.items.find(({ question }) => /télécharger|download/.test(question))!
    .answer;

describe('the sizes of the download the explainer states', () => {
  const { model, engine } = downloadBytes();
  /** A size in megabytes to the tenth, a whole number without its tenth, as the explainer writes it. */
  const megabytes = (bytes: number, separator: string) =>
    (Math.round(bytes / 1e5) / 10).toFixed(1).replace(/\.0$/, '').replace('.', separator);

  it('are those of the files in French', () => {
    expect(answer('fr')).toContain(
      `du modèle, qui pèse ${megabytes(model, ',')}\u00a0Mo, et du moteur qui l’exécute, ${megabytes(engine, ',')}\u00a0Mo.`,
    );
  });

  it('are those of the files in English', () => {
    expect(answer('en')).toContain(
      `the model, which weighs ${megabytes(model, '.')}\u00a0MB, and the engine that runs it, ${megabytes(engine, '.')}\u00a0MB.`,
    );
  });
});
