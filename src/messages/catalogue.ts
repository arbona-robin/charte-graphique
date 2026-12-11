/** The languages the tool speaks, French first: the tool is made in French. */
export const LANGUAGES = ['fr', 'en'] as const;

export type Language = (typeof LANGUAGES)[number];

/** The language for a visitor whose browser prefers none the tool speaks. */
const FALLBACK: Language = 'en';

/**
 * The language of the tool for a visitor: the first of the browser's preferred languages
 * that the tool speaks, whatever its region, English when there is none. The address will
 * name a language too once the tool has one address per language; nothing is stored.
 */
export function chooseLanguage(preferences: readonly string[]): Language {
  for (const preference of preferences) {
    const language = preference.toLowerCase().split('-')[0];
    const spoken = LANGUAGES.find((candidate) => candidate === language);
    if (spoken) return spoken;
  }
  return FALLBACK;
}

/**
 * Every text the tool shows, in its two languages: the page, then the text inside the brand
 * guide. French is written first and sets the entries; English must hold the same ones.
 * French spaces with the ordinary no-break space (U+00A0), never the narrow one.
 */
const fr = {
  /** The name of the language, in that language: how the link that switches to it reads. */
  languageName: 'français',
  page: {
    title: 'charte graphique — arbona',
    sourceImage: 'image choisie',
    chooseImage: 'choisir une image',
    useExample: 'ou utiliser l’image d’exemple',
    brandName: 'nom de la marque',
    printSheet: 'enregistrer en pdf',
    tokenExport: 'télécharger les valeurs en css',
    logoExport: 'télécharger le logo en svg',
    notice: 'cette charte graphique est une première intention, générée automatiquement. faites appel à un graphiste pour capter l’essence de votre projet.',
    /** The consent link: what a click downloads, then reads. */
    readImage: (megabytes: string) => `lire l’image avec le modèle (${megabytes}\u00a0Mo à télécharger)`,
    legends: { palette: 'palette', typography: 'typographie', mark: 'marque' },
    paletteKinds: { light: 'claire', dark: 'sombre', dominant: 'dominante', vivid: 'vive', other: 'autre', soft: 'douce' },
    /** The name each family of marks is proposed by. Strokes, inline and cut-out are provisional families. */
    markFamilies: { strokes: 'au trait', inline: 'filetée', 'cut-out': 'en creux', 'initial-in-pixels': 'initiale en pixels' },
    /** What the status line can say. */
    status: {
      dropHere: 'déposez l’image sur la page',
      unreadable: 'ce fichier n’est pas une image lisible',
      exampleUnavailable: 'l’image d’exemple n’a pas pu être chargée',
      logoUnavailable: 'le logo n’a pas pu être préparé',
      reading: 'le modèle lit l’image dans ce navigateur',
      readingFailed: 'le modèle n’a pas pu lire l’image',
    },
    /** How assistive technology names the sheet. */
    sheetLabel: 'charte graphique',
  },
  /** The names and the comments of the files the visitor downloads; their code keeps the names of CSS and SVG. */
  exports: {
    tokensFile: 'charte-graphique-valeurs.css',
    logoFile: 'charte-graphique-logo.svg',
    sizesSetAs: { headings: 'Tailles des titres', body: 'Tailles du texte courant' },
    listed: (label: string, items: string) => `${label}\u00a0: ${items}.`,
    typeface: (family: string, licence: string, source: string) => `${family}\u00a0: ${licence}, ${source}`,
    nameNeedsTypeface: (family: string, licence: string, source: string) =>
      `Le nom de la marque est composé en ${family} (${licence}), à installer depuis ${source}\u00a0; ailleurs, il s’affiche dans un autre caractère.`,
  },
  sheet: {
    guide: 'charte graphique',
    roles: { background: 'fond', text: 'texte', primary: 'principale', secondary: 'secondaire', accent: 'accent' },
    palette: 'palette',
    contrast: (ratio: string, role: string) => `${ratio} avec ${role}`,
    accentShare: (share: string) => `${share} de la surface`,
    typography: 'typographie',
    uses: { headings: 'titres', body: 'texte courant' },
    weight: (use: string, weight: number, tracking: string) => `${use}\u00a0: graisse ${weight}, interlettrage ${tracking}\u00a0em`,
    leading: (leading: string) => `interligne ${leading}`,
    sample: 'Voix ambiguë d’un cœur qui, au zéphyr, préfère les jattes de kiwis. «\u00a0Affiche officielle\u00a0»\u00a0: déjà\u00a0? Où ça\u00a0!',
    obtain: { before: 'à obtenir sur ', after: (licence: string) => `, sous licence ${licence}` },
    typeScale: 'échelle typographique',
    ratio: (ratio: string) => `rapport entre deux tailles voisines de l’échelle complète\u00a0: ${ratio}`,
    sizes: {
      caption: { name: 'légende', use: 'notes, légendes et mentions' },
      body: { name: 'texte courant', use: 'paragraphes' },
      subheading: { name: 'intertitre', use: 'titres à l’intérieur d’une section' },
      heading: { name: 'titre de section', use: 'ouverture d’une section' },
      title: { name: 'titre', use: 'titre d’une page' },
      display: { name: 'grand titre', use: 'quelques mots en très grand, sur une couverture ou une affiche' },
    },
    spacingScale: 'échelle d’espacement',
    logo: 'logo',
    markOf: (brandName: string) => `marque dessinée pour ${brandName}`,
    composition: 'principe de composition',
    notes: { arrangement: 'disposition', image: 'image', forms: 'formes' },
    arrangements: {
      axis: (columns: number) => `Les éléments se centrent sur un même axe, au milieu de la hauteur, dans une grille de ${columns} colonnes.`,
      axisUnderImage: (columns: number) => `Les éléments se centrent sur un même axe, sous l’image qui prend toute la hauteur libre, dans une grille de ${columns} colonnes.`,
      edge: (columns: number) => `Les éléments s’alignent sur un même bord, le logo en haut et le reste en bas, dans une grille de ${columns} colonnes.`,
      free: (columns: number) => `Les éléments se placent librement dans une grille de ${columns} colonnes, sur toute la hauteur\u00a0: décalés, parfois inclinés, sans axe commun.`,
    },
    rhythms: { regular: 'Un même espace sépare tous les éléments.', varied: 'Les espaces entre les éléments varient.' },
    images: {
      contained: 'L’image tient dans les marges, à côté du texte.',
      expansive: 'L’image prend tout un côté de la page\u00a0: toute la largeur, ou toute la hauteur à côté du texte.',
      backdrop: 'L’image occupe tout le fond de la page, légèrement floutée, sous un voile léger de la couleur de fond.',
    },
    frame: (width: number) => `Les surfaces sont encadrées d’un filet de ${width}\u00a0px.`,
    shadows: {
      sharp: (offset: number) => `Les surfaces portent une ombre nette, décalée de ${offset}\u00a0px.`,
      soft: (offset: number) => `Les surfaces portent une ombre douce, décalée de ${offset}\u00a0px.`,
    },
    bare: 'Les surfaces sont nues\u00a0: ni filet, ni ombre.',
    underline: (thickness: number) => `Le titre est souligné d’un filet de ${thickness}\u00a0px.`,
    highlight: 'Le titre est surligné d’une bande de couleur.',
    forms: {
      curved: (radius: number) => `Les formes sont courbes, les coins arrondis de ${radius}\u00a0px.`,
      soft: (radius: number) => `Les formes sont adoucies, les coins arrondis de ${radius}\u00a0px.`,
      angular: () => 'Les formes sont anguleuses, les coins vifs.',
    },
    specimen: 'spécimen',
    specimenTexts: {
      figure: 'image source',
      title: 'La forme suit l’intention.',
      body: 'Cette page applique la palette, la typographie, l’échelle d’espacement et le principe de composition de la charte graphique, tous ensemble.',
      action: 'en savoir plus',
      caption: (brandName: string) => `${brandName}, page spécimen`,
    },
    steps: { xs: 'très petit', s: 'petit', m: 'moyen', l: 'grand', xl: 'très grand' },
  },
};

/** Every text of the tool in one language. */
export type Messages = typeof fr;
/** The text of the page around the sheet. */
export type PageMessages = Messages['page'];
/** The text inside the brand guide. */
export type SheetMessages = Messages['sheet'];
/** The names and the comments of the downloaded files. */
export type ExportMessages = Messages['exports'];

const en: Messages = {
  languageName: 'english',
  page: {
    title: 'brand guide — arbona',
    sourceImage: 'chosen image',
    chooseImage: 'choose an image',
    useExample: 'or use the example image',
    brandName: 'brand name',
    printSheet: 'save as pdf',
    tokenExport: 'download the values as css',
    logoExport: 'download the logo as svg',
    notice: 'this brand guide is a first draft, generated automatically. work with a graphic designer to capture the essence of your project.',
    readImage: (megabytes: string) => `read the image with the model (${megabytes}\u00a0MB to download)`,
    legends: { palette: 'palette', typography: 'typography', mark: 'mark' },
    paletteKinds: { light: 'light', dark: 'dark', dominant: 'dominant', vivid: 'vivid', other: 'other', soft: 'soft' },
    markFamilies: { strokes: 'strokes', inline: 'inline', 'cut-out': 'cut-out', 'initial-in-pixels': 'initial in pixels' },
    status: {
      dropHere: 'drop the image on the page',
      unreadable: 'this file is not an image that can be read',
      exampleUnavailable: 'the example image could not be loaded',
      logoUnavailable: 'the logo could not be prepared',
      reading: 'the model is reading the image in this browser',
      readingFailed: 'the model could not read the image',
    },
    sheetLabel: 'brand guide',
  },
  exports: {
    tokensFile: 'brand-guide-tokens.css',
    logoFile: 'brand-guide-logo.svg',
    sizesSetAs: { headings: 'Set as headings', body: 'Set as body' },
    listed: (label: string, items: string) => `${label}: ${items}.`,
    typeface: (family: string, licence: string, source: string) => `${family}: ${licence}, ${source}`,
    nameNeedsTypeface: (family: string, licence: string, source: string) =>
      `The brand name is set in ${family} (${licence}), to install from ${source}; elsewhere it shows in another typeface.`,
  },
  sheet: {
    guide: 'brand guide',
    roles: { background: 'background', text: 'text', primary: 'primary', secondary: 'secondary', accent: 'accent' },
    palette: 'palette',
    contrast: (ratio: string, role: string) => `${ratio} with ${role}`,
    accentShare: (share: string) => `${share} of the surface`,
    typography: 'typography',
    uses: { headings: 'headings', body: 'body' },
    weight: (use: string, weight: number, tracking: string) => `${use}: weight ${weight}, letter spacing ${tracking}\u00a0em`,
    leading: (leading: string) => `line height ${leading}`,
    sample: 'Sphinx of black quartz, judge my vow. “Official offices”: déjà vu, façade, naïve, cœur?',
    obtain: { before: 'available from ', after: (licence: string) => `, under the ${licence}` },
    typeScale: 'type scale',
    ratio: (ratio: string) => `ratio between two neighbouring sizes of the full scale: ${ratio}`,
    sizes: {
      caption: { name: 'caption', use: 'notes, captions and small print' },
      body: { name: 'body', use: 'paragraphs' },
      subheading: { name: 'subheading', use: 'headings inside a section' },
      heading: { name: 'heading', use: 'the opening of a section' },
      title: { name: 'title', use: 'the title of a page' },
      display: { name: 'display', use: 'a few words set very large, on a cover or a poster' },
    },
    spacingScale: 'spacing scale',
    logo: 'logo',
    markOf: (brandName: string) => `mark drawn for ${brandName}`,
    composition: 'composition principle',
    notes: { arrangement: 'arrangement', image: 'image', forms: 'forms' },
    arrangements: {
      axis: (columns: number) => `Elements are centred on one axis, in the middle of the height, in a grid of ${columns} columns.`,
      axisUnderImage: (columns: number) => `Elements are centred on one axis, under the image, which takes all the free height, in a grid of ${columns} columns.`,
      edge: (columns: number) => `Elements are aligned on one edge, the logo at the top and the rest at the bottom, in a grid of ${columns} columns.`,
      free: (columns: number) => `Elements are placed freely in a grid of ${columns} columns, over the whole height: shifted, sometimes tilted, with no shared axis.`,
    },
    rhythms: { regular: 'The same space separates all the elements.', varied: 'The spaces between the elements vary.' },
    images: {
      contained: 'The image is held within the margins, beside the text.',
      expansive: 'The image takes a whole side of the page: the whole width, or the whole height beside the text.',
      backdrop: 'The image is the backdrop of the whole page, slightly blurred, under a light veil of the background colour.',
    },
    frame: (width: number) => `Surfaces are framed by a rule of ${width}\u00a0px.`,
    shadows: {
      sharp: (offset: number) => `Surfaces cast a sharp shadow, offset by ${offset}\u00a0px.`,
      soft: (offset: number) => `Surfaces cast a soft shadow, offset by ${offset}\u00a0px.`,
    },
    bare: 'Surfaces are bare: no rule and no shadow.',
    underline: (thickness: number) => `The title is underlined by a rule of ${thickness}\u00a0px.`,
    highlight: 'The title is highlighted by a band of colour.',
    forms: {
      curved: (radius: number) => `Forms are curved, with corners rounded by ${radius}\u00a0px.`,
      soft: (radius: number) => `Forms are softened, with corners rounded by ${radius}\u00a0px.`,
      angular: () => 'Forms are angular, with sharp corners.',
    },
    specimen: 'specimen',
    specimenTexts: {
      figure: 'source image',
      title: 'Form follows intent.',
      body: 'This page applies the palette, the typography, the spacing scale and the composition principle of the brand guide, all together.',
      action: 'find out more',
      caption: (brandName: string) => `${brandName}, specimen page`,
    },
    steps: { xs: 'extra small', s: 'small', m: 'medium', l: 'large', xl: 'extra large' },
  },
};

export const CATALOGUE: Record<Language, Messages> = { fr, en };
