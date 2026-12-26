/**
 * The words around the article's text (#75), in each language: its description, its figures'
 * captions and labels, and what the Markdown calls each figure and the credits. They stand here and
 * not in the message catalogue, which the tool sends to every visitor and which holds the tool's own
 * texts. Apostrophes are straight, as in the article.
 */
import type { Language } from '../messages/catalogue.ts';
import type { TrialGuide } from './pictures.ts';

/** The three figures of the article. */
export type Figure = 'axes' | 'painting' | 'guides';

interface ArticleWords {
  /** What search engines and link previews show under the title: at most 160 characters. */
  description: string;
  /** What the Markdown writes after "image :" on the line of each figure. */
  figureLines: Record<Figure, string>;
  /** The heading of the last section, set as notes. */
  creditsHeading: string;
  /** The name of the table for screen readers, on the block that scrolls. */
  tableLabel: string;
  axesCaption: string;
  /** The painting, its maker, its date and its rights: the alternative text of its picture, then its caption. */
  painting: { alt: string; before: string; title: string; after: string };
  guideLabels: Record<TrialGuide['key'], string>;
  guidePage: (label: string, page: number, pages: number) => string;
  guidesCaption: string;
}

export const ARTICLE_WORDS: Record<Language, ArticleWords> = {
  fr: {
    description:
      'un cas traité comme une vraie demande\u00a0: partir du besoin, le découper en fonctions et choisir pour chacune une solution, avec ou sans LLM.',
    figureLines: {
      axes: 'les 27 images de référence placées par le modèle sur deux axes',
      painting: "le tableau donné à l'outil et au LLM",
      guides: "la charte de l'outil et les deux chartes du LLM, page à page",
    },
    creditsHeading: 'crédits',
    tableLabel: "résumé de l'essai",
    axesCaption:
      'Les 27 images de référence, placées par le modèle. De gauche à droite, de calme à énergique. De bas en haut, de classique à moderne.',
    painting: {
      alt: 'Painterly Architectonic, Lioubov Popova, 1916',
      before: "L'image donnée à l'outil et au LLM. ",
      title: 'Painterly Architectonic',
      after: ', Lioubov Popova, 1916, domaine public.',
    },
    guideLabels: {
      tool: "l'outil",
      llmFirst: 'le LLM, premier lancement',
      llmSecond: 'le LLM, second lancement',
    },
    guidePage: (label, page, pages) => `${label}, page ${page} sur ${pages}`,
    guidesCaption:
      'Les six pages de chaque charte, dans le même ordre\u00a0: couverture, logo, palette, typographie, typographie et espacement, espacement et angles.',
  },
  en: {
    description:
      'a case treated as a real request: start from the need, break it down into functions and pick a solution for each one, with or without an LLM.',
    figureLines: {
      axes: 'the 27 reference images placed by the model on two axes',
      painting: 'the painting given to the tool and to the LLM',
      guides: "the tool's brand guide and the LLM's two brand guides, page by page",
    },
    creditsHeading: 'credits',
    tableLabel: 'summary of the trial',
    axesCaption:
      'The 27 reference images, placed by the model. From left to right, from calm to energetic. From bottom to top, from classic to modern.',
    painting: {
      alt: 'Painterly Architectonic, Lyubov Popova, 1916',
      before: 'The image given to the tool and to the LLM. ',
      title: 'Painterly Architectonic',
      after: ', Lyubov Popova, 1916, public domain.',
    },
    guideLabels: { tool: 'the tool', llmFirst: 'the LLM, first run', llmSecond: 'the LLM, second run' },
    guidePage: (label, page, pages) => `${label}, page ${page} of ${pages}`,
    guidesCaption:
      'The six pages of each brand guide, in the same order: cover, logo, palette, typography, type and spacing, spacing and corners.',
  },
};
