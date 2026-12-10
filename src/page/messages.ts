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
    printSheet: 'enregistrer en pdf',
    tokenExport: 'télécharger les valeurs en css',
    logoExport: 'télécharger le logo en svg',
    logoUnavailable: 'le logo n’a pas pu être préparé',
    notice: 'cette charte graphique est une première intention, générée automatiquement. faites appel à un graphiste pour capter l’essence de votre projet.',
  },
  en: {
    sourceImage: 'chosen image',
    chooseImage: 'choose an image',
    useExample: 'or use the example image',
    dropHere: 'drop the image on the page',
    unreadable: 'this file is not an image that can be read',
    exampleUnavailable: 'the example image could not be loaded',
    brandName: 'brand name',
    printSheet: 'save as pdf',
    tokenExport: 'download the values as css',
    logoExport: 'download the logo as svg',
    logoUnavailable: 'the logo could not be prepared',
    notice: 'this brand guide is a first draft, generated automatically. work with a graphic designer to capture the essence of your project.',
  },
};

export type PageMessages = (typeof MESSAGES)['fr'];

/** The messages in the language of the document. */
export function pageMessages(): PageMessages {
  return document.documentElement.lang.startsWith('en') ? MESSAGES.en : MESSAGES.fr;
}
