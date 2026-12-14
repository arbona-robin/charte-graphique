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
    removeImage: 'retirer l’image',
    /** How assistive technology names the column of steps. */
    stepsLabel: 'étapes',
    /** Above the title of a step: where it stands among the steps. */
    stepCount: (step: number, steps: number) => `étape ${step} sur ${steps}`,
    /**
     * Each step: its name in the column, the title and the sentence that explain it, and the
     * link that validates it. The reading's sentence gives the size of what its link downloads.
     */
    steps: {
      name: { label: 'nom', title: 'le nom de votre marque', explained: 'il compose le logo. sans nom, un nom d’exemple tient sa place.', validate: 'valider le nom' },
      image: {
        label: 'image',
        title: 'une image qui porte votre intention',
        explained: 'une photo, une œuvre, une matière\u00a0: ses couleurs font la palette, et le modèle y lit une intention.',
        validate: 'valider l’image',
      },
      reading: {
        label: 'lecture',
        title: 'le modèle lit l’image',
        explained: (megabytes: string) =>
          `il y lit une intention\u00a0: calme ou énergique, classique ou moderne, structuré ou libre, organique ou géométrique. il tourne dans ce navigateur\u00a0; l’image ne le quitte pas. il pèse ${megabytes}\u00a0Mo, téléchargés une fois.`,
        /** The consent to the model's download: the sentence above gives its size. */
        validate: 'lire l’image',
        /** The step for the example image, whose intent ships with the tool (ADR 0007): never presented as read on the visitor's device. */
        titleReadInAdvance: 'le modèle a déjà lu l’image',
        explainedReadInAdvance:
          'il y lit une intention\u00a0: calme ou énergique, classique ou moderne, structuré ou libre, organique ou géométrique. le même modèle l’a lue d’avance\u00a0: rien à télécharger. votre propre image, elle, sera lue ici, sans quitter ce navigateur.',
        /** The step once the model has read the visitor's image, above the figure of what it read. */
        titleRead: 'le modèle a lu l’image',
        explainedRead:
          'le modèle compare votre image à de courtes phrases décrivant chaque mot. cette lecture guide ensuite le choix des palettes, des typographies et des marques qui vous seront proposées.',
      },
      palette: { label: 'palette', title: 'la palette', explained: 'les couleurs de l’image, chacune à un rôle\u00a0: fond, texte, principale, secondaire, accent. gardez celle qui vous parle.', validate: 'valider la palette' },
      typography: { label: 'typographie', title: 'la typographie', explained: 'les familles les plus proches de l’intention lue dans l’image, essayées sur votre nom.', validate: 'valider la typographie' },
      mark: { label: 'marque', title: 'la marque', explained: 'des marques dessinées à partir de votre nom, sur le fond de la palette gardée. gardez-en une\u00a0: elle compose le logo.', validate: 'valider la marque' },
      export: { label: 'export', title: 'votre charte', explained: 'enregistrez-la en pdf, et emportez ses valeurs et son logo.' },
    },
    /** What the column says was chosen at the image and reading steps. */
    chosen: { exampleImage: 'image d’exemple', ownImage: 'votre image', read: 'lue', readInAdvance: 'lue d’avance' },
    /**
     * The figure of what the model read: the two poles of each axis, said of an image, and how a
     * position on an axis is said in words for screen readers.
     */
    readingFigure: {
      label: 'ce que le modèle lit dans l’image',
      poles: {
        calmEnergetic: ['calme', 'énergique'],
        classicModern: ['classique', 'moderne'],
        structuredLoose: ['structurée', 'libre'],
        organicGeometric: ['organique', 'géométrique'],
      },
      very: (pole: string) => `très ${pole}`,
      rather: (pole: string) => `plutôt ${pole}`,
      between: (first: string, second: string) => `entre ${first} et ${second}`,
    },
    /** The mark step while the model ranks the marks. */
    rankingMarks: 'le modèle classe les marques',
    /** The link onwards from the reading, which has no choice to validate: it names what follows. */
    toPalettes: 'voir les palettes',
    /** The line of running text under the brand name, in each typography proposal: a pangram, every letter shown (with accents in French). */
    typographySample: 'Voix ambiguë d’un cœur qui, au zéphyr, préfère les jattes de kiwis.',
    legends: { palette: 'palette', typography: 'typographie', mark: 'marque' },
    paletteKinds: { light: 'claire', dark: 'sombre', dominant: 'dominante', vivid: 'vive', other: 'autre', soft: 'douce' },
    /** The name each family of marks is proposed by. */
    markFamilies: {
      'interlaced-initials': 'initiales entrelacées',
      'joined-initials': 'initiales jointes',
      'initial-in-hollow': 'initiale dans le creux',
      'name-stacked': 'nom empilé',
      'name-in-band': 'nom dans un bandeau',
      'concentric-arcs': 'arcs concentriques',
      'blocks-of-primitives': 'blocs de formes',
      containers: 'contenant',
      mirror: 'miroir',
      tiling: 'pavage',
      rotation: 'rotation',
      'counter-form': 'contre-forme',
      cropping: 'recadrage',
      hatching: 'hachures',
      'shrinking-scales': 'échelles décroissantes',
      'initial-in-pixels': 'initiale en pixels',
    },
    /** What the status line can say. */
    status: {
      dropHere: 'déposez l’image sur la page',
      unreadable: 'ce fichier n’est pas une image lisible',
      exampleUnavailable: 'l’image d’exemple n’a pas pu être chargée',
      logoUnavailable: 'le logo n’a pas pu être préparé',
      reading: 'le modèle lit l’image dans ce navigateur',
      /** One message for each kind of failure of the model. After a download or a reading that failed, the link to try again follows. */
      unsupported: 'ce navigateur ne peut pas faire tourner le modèle\u00a0: sans lui, pas de charte.',
      downloadFailed: 'le téléchargement du modèle s’est interrompu.',
      readingFailed: 'le modèle n’a pas pu lire cette image.',
      rankingFailed: 'le modèle n’a pas pu classer les marques.',
    },
    /** How assistive technology names the sheet. */
    sheetLabel: 'charte graphique',
  },
  /**
   * The dashboard of the model (#32): its three states and their measured values. Values are
   * written in the language's numbers by the dashboard itself. Draft texts, to be written with the author.
   */
  dashboard: {
    /** How assistive technology names the band. */
    label: 'tableau de bord du modèle',
    states: { loading: 'chargement', computing: 'calcul', rest: 'au repos' },
    origin: 'origine',
    origins: { network: 'réseau', cache: 'cache du navigateur' },
    /** The library reports the files of the model alone: not the runtime nor its own code, which the 23,7 Mo of the reading step count too. */
    received: 'modèle reçu',
    megabytesOf: (received: string, total: string) => `${received} sur ${total}\u00a0Mo`,
    engine: 'moteur',
    engineValue: 'webassembly, dans ce navigateur',
    step: 'étape',
    steps: { decoding: 'décodage de l’image', reading: 'lecture de l’image', ranking: 'classement des marques' },
    milliseconds: (value: string) => `${value}\u00a0ms`,
    model: 'modèle',
    inMemory: 'en mémoire',
    lastReading: 'dernière lecture',
    lastRanking: 'dernier classement',
    requests: 'requêtes de la page pendant la lecture',
    invitation: 'passez en mode avion, puis lisez une autre image',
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
    /** The sheet page of the type scale, the spacing shown applied between its sizes (#49, #51). */
    typeAndSpacing: 'typographie et espacement',
    /** The text set at the sizes of the type scale: the brand name, a title where the brand name takes the display size, two sections and a caption. */
    typeAndSpacingText: {
      title: 'Carnet de printemps',
      sections: ['Une nouvelle collection', 'L’atelier'],
      paragraphs: [
        'Voix ambiguë d’un cœur qui, au zéphyr, préfère les jattes de kiwis.',
        'Le vif zéphyr jubile sur les kumquats du clown gracieux.',
      ],
      caption: 'Photographie de l’atelier, printemps.',
    },
    /** The sheet page of the spacing scale and the corners (#51). */
    spacingAndCorners: 'espacement et angles',
    corners: 'angles',
    /** How much larger than its true size the corner is drawn. */
    enlarged: (factor: string) => `dessin agrandi ×${factor}`,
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
/** The text of the dashboard of the model. */
export type DashboardText = Messages['dashboard'];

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
    removeImage: 'remove the image',
    stepsLabel: 'steps',
    stepCount: (step: number, steps: number) => `step ${step} of ${steps}`,
    steps: {
      name: { label: 'name', title: 'the name of your brand', explained: 'it makes up the logo. without a name, an example name stands in.', validate: 'confirm the name' },
      image: {
        label: 'image',
        title: 'an image that carries your intent',
        explained: 'a photo, a work of art, a material: its colours make the palette, and the model reads an intent in it.',
        validate: 'confirm the image',
      },
      reading: {
        label: 'reading',
        title: 'the model reads the image',
        explained: (megabytes: string) =>
          `it reads an intent in it: calm or energetic, classic or modern, structured or loose, organic or geometric. it runs in this browser; the image never leaves it. it weighs ${megabytes}\u00a0MB, downloaded once.`,
        validate: 'read the image',
        titleReadInAdvance: 'the model has already read the image',
        explainedReadInAdvance:
          'it reads an intent in it: calm or energetic, classic or modern, structured or loose, organic or geometric. the same model read this one in advance: nothing to download. your own image will be read here, without leaving this browser.',
        titleRead: 'the model has read the image',
        explainedRead: 'the model compares your image with short phrases describing each word. this reading then guides the choice of the palettes, typefaces and marks you will be offered.',
      },
      palette: { label: 'palette', title: 'the palette', explained: 'the colours of the image, each given a role: background, text, primary, secondary, accent. keep the one that speaks to you.', validate: 'confirm the palette' },
      typography: { label: 'typography', title: 'the typography', explained: 'the families nearest to the intent read in the image, tried on your name.', validate: 'confirm the typography' },
      mark: { label: 'mark', title: 'the mark', explained: 'marks drawn from your name, on the background of the kept palette. keep one: it makes up the logo.', validate: 'confirm the mark' },
      export: { label: 'export', title: 'your brand guide', explained: 'save it as pdf, and take its values and its logo with you.' },
    },
    chosen: { exampleImage: 'example image', ownImage: 'your image', read: 'read', readInAdvance: 'read in advance' },
    readingFigure: {
      label: 'what the model reads in the image',
      poles: {
        calmEnergetic: ['calm', 'energetic'],
        classicModern: ['classic', 'modern'],
        structuredLoose: ['structured', 'loose'],
        organicGeometric: ['organic', 'geometric'],
      },
      very: (pole: string) => `very ${pole}`,
      rather: (pole: string) => `rather ${pole}`,
      between: (first: string, second: string) => `between ${first} and ${second}`,
    },
    rankingMarks: 'the model is ranking the marks',
    toPalettes: 'see the palettes',
    typographySample: 'The quick brown fox jumps over the lazy dog.',
    legends: { palette: 'palette', typography: 'typography', mark: 'mark' },
    paletteKinds: { light: 'light', dark: 'dark', dominant: 'dominant', vivid: 'vivid', other: 'other', soft: 'soft' },
    markFamilies: {
      'interlaced-initials': 'interlaced initials',
      'joined-initials': 'joined initials',
      'initial-in-hollow': 'initial in the hollow',
      'name-stacked': 'name stacked',
      'name-in-band': 'name in a band',
      'concentric-arcs': 'concentric arcs',
      'blocks-of-primitives': 'blocks of shapes',
      containers: 'container',
      mirror: 'mirror',
      tiling: 'tiling',
      rotation: 'rotation',
      'counter-form': 'counter-form',
      cropping: 'cropping',
      hatching: 'hatching',
      'shrinking-scales': 'shrinking scales',
      'initial-in-pixels': 'initial in pixels',
    },
    status: {
      dropHere: 'drop the image on the page',
      unreadable: 'this file is not an image that can be read',
      exampleUnavailable: 'the example image could not be loaded',
      logoUnavailable: 'the logo could not be prepared',
      reading: 'the model is reading the image in this browser',
      unsupported: 'this browser cannot run the model: without it, there is no brand guide.',
      downloadFailed: 'the model’s download broke off.',
      readingFailed: 'the model could not read this image.',
      rankingFailed: 'the model could not rank the marks.',
    },
    sheetLabel: 'brand guide',
  },
  dashboard: {
    label: 'the model’s dashboard',
    states: { loading: 'loading', computing: 'computing', rest: 'at rest' },
    origin: 'origin',
    origins: { network: 'network', cache: 'browser’s cache' },
    received: 'model received',
    megabytesOf: (received: string, total: string) => `${received} of ${total}\u00a0MB`,
    engine: 'engine',
    engineValue: 'webassembly, in this browser',
    step: 'step',
    steps: { decoding: 'decoding the image', reading: 'reading the image', ranking: 'ranking the marks' },
    milliseconds: (value: string) => `${value}\u00a0ms`,
    model: 'model',
    inMemory: 'in memory',
    lastReading: 'last reading',
    lastRanking: 'last ranking',
    requests: 'requests of the page during the reading',
    invitation: 'switch to airplane mode, then read another image',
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
    typeAndSpacing: 'type and spacing',
    typeAndSpacingText: {
      title: 'Spring notebook',
      sections: ['A new collection', 'The workshop'],
      paragraphs: [
        'The quick brown fox jumps over the lazy dog, then judges my vow.',
        'Jackdaws love my big sphinx of quartz.',
      ],
      caption: 'Photograph of the workshop, spring.',
    },
    spacingAndCorners: 'spacing and corners',
    corners: 'corners',
    enlarged: (factor: string) => `drawing enlarged ×${factor}`,
    steps: { xs: 'extra small', s: 'small', m: 'medium', l: 'large', xl: 'extra large' },
  },
};

export const CATALOGUE: Record<Language, Messages> = { fr, en };
