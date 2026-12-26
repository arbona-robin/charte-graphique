/**
 * The three figures of the article (#75), as markup in one language: the reference images on two
 * axes, the painting of the trial, and the trial's three brand guides page by page.
 */
import manifest from '../../reference-set/manifest.json';
import type { PictureAddress } from '../explainer/explainer.ts';
import { escapeMarkup } from '../markup.ts';
import { CATALOGUE, type Language } from '../messages/catalogue.ts';
import calibration from '../model/calibration.json';
import { placeByRank } from './axis-plot.ts';
import {
  GUIDE_PAGE_PICTURE,
  GUIDE_PAGES,
  guidePagePicture,
  PAINTING_PICTURE,
  THUMBNAIL_SIDE,
  thumbnailPicture,
  TRIAL_GUIDES,
} from './pictures.ts';
import { ARTICLE_WORDS, type Figure } from './words.ts';

/** A picture fetched only as it nears the window, its room kept before it comes. */
const picture = (src: string, width: number, height: number, alt: string, more = '') =>
  `<img src="${escapeMarkup(src)}" width="${width}" height="${height}" loading="lazy" decoding="async" alt="${escapeMarkup(alt)}"${more} />`;

/** A place on the plot in percent, to the hundredth. */
const percent = (share: number) => `${Math.round(share * 10_000) / 100}%`;

/** The reference images at their ranks, calm to energetic across, classic to modern upwards, the poles named on the four sides. */
function axes(language: Language, pictureAt: PictureAddress): string {
  const { calmEnergetic, classicModern } = CATALOGUE[language].page.readingFigure.poles;
  const pole = (name: string | undefined, side: string) =>
    `<p class="article-pole article-pole-${side}">${escapeMarkup(name!)}</p>`;
  const images = placeByRank(calibration.references).map(({ file, energetic, modern }) => {
    const entry = manifest.images.find((image) => image.file === file);
    if (!entry) throw new Error(`reference-set/manifest.json has no ${file}, which the calibration scores`);
    const name = `${entry.title}, ${entry.maker}`;
    // The manifest gives titles and makers in English.
    const more = ` title="${escapeMarkup(name)}"${language === 'en' ? '' : ' lang="en"'}`;
    return (
      `<span style="left: ${percent(energetic)}; top: ${percent(1 - modern)}">` +
      `${picture(pictureAt(thumbnailPicture(file)), THUMBNAIL_SIDE, THUMBNAIL_SIDE, name, more)}</span>`
    );
  });
  return (
    `<div class="article-plot">${pole(classicModern[1], 'top')}${pole(calmEnergetic[0], 'left')}` +
    `<div class="article-plot-space"><div class="article-plot-images">${images.join('')}</div></div>` +
    `${pole(calmEnergetic[1], 'right')}${pole(classicModern[0], 'bottom')}</div>` +
    `<figcaption>${escapeMarkup(ARTICLE_WORDS[language].axesCaption)}</figcaption>`
  );
}

function painting(language: Language, pictureAt: PictureAddress): string {
  const { alt, before, title, after } = ARTICLE_WORDS[language].painting;
  const { file, width, height } = PAINTING_PICTURE;
  return (
    picture(pictureAt(file), width, height, alt) +
    `<figcaption>${escapeMarkup(before)}<em>${escapeMarkup(title)}</em>${escapeMarkup(after)}</figcaption>`
  );
}

function guides(language: Language, pictureAt: PictureAddress): string {
  const { guideLabels, guidePage, guidesCaption } = ARTICLE_WORDS[language];
  const { width, height } = GUIDE_PAGE_PICTURE;
  const groups = TRIAL_GUIDES.map((guide) => {
    const label = guideLabels[guide.key];
    const pages = Array.from({ length: GUIDE_PAGES }, (_, index) =>
      picture(pictureAt(guidePagePicture(guide, index + 1)), width, height, guidePage(label, index + 1, GUIDE_PAGES)),
    );
    return `<p class="article-label">${escapeMarkup(label)}</p><div class="article-pages">${pages.join('')}</div>`;
  });
  return `${groups.join('')}<figcaption>${escapeMarkup(guidesCaption)}</figcaption>`;
}

const DRAWN = { axes, painting, guides };

/** A figure of the article, with its pictures at the addresses given. */
export const figureHtml = (figure: Figure, language: Language, pictureAt: PictureAddress) =>
  `<figure class="article-${figure}">${DRAWN[figure](language, pictureAt)}</figure>\n`;
