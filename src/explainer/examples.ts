/**
 * The pictures of the explainer (#72), and which file holds each, in each language: the one source
 * of that pairing, read by the page before any script (prefill-html.ts), by the page's script on a
 * switch of language in place (pictures.ts), and by the script that makes them
 * (scripts/explainer-pictures/). They are drawn in advance from the brand guides of three images of
 * the reference set, made by the visitor's path with the first proposals kept.
 */
import type { Language } from '../messages/catalogue.ts';

/**
 * The examples, in the order the explainer shows them, the author's choice: each image of the
 * reference set, its brand name there, and the size of its reduced copy. The first is the example
 * image, under the example brand name, which a visitor can make again at once; its brand guide
 * also makes the link previews.
 */
export const EXAMPLES = [
  {
    key: 'popova',
    file: 'popova-painterly-architectonic.jpg',
    brandName: 'Arbona Robin',
    source: { width: 640, height: 975 },
  },
  { key: 'minuit', file: 'elsberg-midnight-sun.jpg', brandName: 'Minuit', source: { width: 640, height: 805 } },
  { key: 'mariner', file: 'mariner-10-spacecraft.jpg', brandName: 'Mariner 10', source: { width: 640, height: 339 } },
] as const;

export type Example = (typeof EXAMPLES)[number];
export type ExampleKey = Example['key'];

/** The sheet pages each example shows, in the order of the brand guide. */
export const SHOWN_PAGES = [
  'cover',
  'logo',
  'palette',
  'typography',
  'type-and-spacing',
  'spacing-and-corners',
] as const;
export type ShownPage = (typeof SHOWN_PAGES)[number];

/** The size of a picture of a sheet page: A4 in landscape, twice as wide as the room it takes on a wide screen. */
export const PAGE_PICTURE = { width: 1000, height: 707 };

/** The size of a link preview, as LinkedIn and others ask for it. */
export const PREVIEW_PICTURE = { width: 1200, height: 630 };

/** The folder of the pictures, from the root of the repository. */
export const PICTURES_FOLDER = 'src/explainer/pictures';

/** The file of the picture of a sheet page of an example, in a language: the sheet's own words are in it. */
export const pagePicture = (example: ExampleKey, page: ShownPage, language: Language) =>
  `${PICTURES_FOLDER}/${example}-${page}-${language}.webp`;

/** The file of the reduced source image of an example: it has no words, so one serves both languages. */
export const sourcePicture = (example: ExampleKey) => `${PICTURES_FOLDER}/${example}-source.webp`;

/** The file of the link preview of a language: the brand guide of the example image, in that language. */
export const previewPicture = (language: Language) => `${PICTURES_FOLDER}/preview-${language}.jpg`;
