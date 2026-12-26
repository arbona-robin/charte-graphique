/**
 * The pictures of the article (#75), and which file holds each: the one source of that pairing, read
 * by the figures (figures.ts), by the build that serves them (src/build/article-pages.ts) and by the
 * script that makes them (scripts/article-pictures/make.ts).
 */
import { sourcePicture } from '../explainer/examples.ts';

/** The folder of the pictures, from the root of the repository. */
export const ARTICLE_PICTURES_FOLDER = 'src/article/pictures';

/**
 * The side of a reference image's thumbnail, square, in its own pixels: twice what it takes on the
 * plot, about 49 CSS pixels in the widest column. Working value.
 */
export const THUMBNAIL_SIDE = 112;

/** The file of the thumbnail of a reference image, from its file in reference-set/. */
export const thumbnailPicture = (referenceImage: string) =>
  `${ARTICLE_PICTURES_FOLDER}/reference-${referenceImage.replace(/\.\w+$/, '')}.webp`;

/** The brand guides of the trial, in the order the article shows them, each with its PDF in trials/llm-comparison/outputs/. */
export const TRIAL_GUIDES = [
  { key: 'tool', pdf: 'tool.pdf' },
  { key: 'llmFirst', pdf: 'llm-run-1.pdf' },
  { key: 'llmSecond', pdf: 'llm-run-2.pdf' },
] as const;
export type TrialGuide = (typeof TRIAL_GUIDES)[number];

/** How many pages each brand guide of the trial has. */
export const GUIDE_PAGES = 6;

/** The size of the picture of a page of a brand guide, as pdftoppm draws A4 in landscape at 55 dots an inch. */
export const GUIDE_PAGE_PICTURE = { width: 644, height: 455 };

/** The file of the picture of a page of a brand guide of the trial, its first page being 1. */
export const guidePagePicture = ({ pdf }: TrialGuide, page: number) =>
  `${ARTICLE_PICTURES_FOLDER}/${pdf.replace('.pdf', '')}-${page}.webp`;

/** The painting of the trial: the reduced copy the explainer already shows, so that the site serves it once. */
export const PAINTING_PICTURE = { file: sourcePicture('popova'), width: 640, height: 975 };
