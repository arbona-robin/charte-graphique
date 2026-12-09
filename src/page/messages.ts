/**
 * Text of the inputs of the page, in the two languages of the tool.
 * To be moved into the shared message catalogue when it exists.
 */
const MESSAGES = {
  fr: {
    sourceImage: 'image choisie',
    chooseImage: 'choisir une image',
    useExample: 'ou utiliser l’image d’exemple',
    dropHere: 'déposez l’image sur la page',
    unreadable: 'ce fichier n’est pas une image lisible',
    exampleUnavailable: 'l’image d’exemple n’a pas pu être chargée',
    brandName: 'nom de la marque',
    notice: 'cette charte graphique est un point de départ généré automatiquement\u00a0: elle peut se tromper et demande une relecture humaine.',
  },
  en: {
    sourceImage: 'chosen image',
    chooseImage: 'choose an image',
    useExample: 'or use the example image',
    dropHere: 'drop the image on the page',
    unreadable: 'this file is not an image that can be read',
    exampleUnavailable: 'the example image could not be loaded',
    brandName: 'brand name',
    notice: 'this brand guide is a generated starting point: it can be wrong and calls for human review.',
  },
};

export type PageMessages = (typeof MESSAGES)['fr'];

/** The messages in the language of the document. */
export function pageMessages(): PageMessages {
  return document.documentElement.lang.startsWith('en') ? MESSAGES.en : MESSAGES.fr;
}
