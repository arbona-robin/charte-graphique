/** The languages the tool speaks, French first: the tool is made in French. */
export const LANGUAGES = ['fr', 'en'] as const;

export type Language = (typeof LANGUAGES)[number];

/**
 * The language of a page at an address that is neither page's, such as a development or test page:
 * French, the language the tool is made in. Search engines are offered English for any other
 * language (prefill-html.ts); that is a choice among the published pages, not this one.
 */
const LANGUAGE_ELSEWHERE: Language = 'fr';

/**
 * The language of the page at an address, on the site (ADR 0019): the one whose page it is, with or
 * without its final slash, the same rule as the service worker's for a copy of a page (isCopyOf in
 * src/offline/policy.ts, which cannot import this file).
 */
export function languageAt(path: string): Language {
  return (
    LANGUAGES.find((language) => {
      const { address } = CATALOGUE[language];
      return path === address || path === address.slice(0, -1);
    }) ?? LANGUAGE_ELSEWHERE
  );
}

/** The other language than the one given: the one the language link leads to. */
export const otherLanguage = (language: Language): Language => LANGUAGES.find((candidate) => candidate !== language)!;

/** The text of an entry at a path such as "steps.name.title", as an element of the page names it; none when it is not text. */
export function entryAt(entries: unknown, path: string): string | undefined {
  const entry = path
    .split('.')
    .reduce<unknown>((holder, key) => (holder as Record<string, unknown> | undefined)?.[key], entries);
  return typeof entry === 'string' ? entry : undefined;
}

/**
 * Every text the tool shows, in its two languages, with the address of the page in each: the
 * page, then the text inside the brand guide. French is written first and sets the entries; English must hold the same ones.
 * French spaces with the ordinary no-break space (U+00A0), never the narrow one.
 */
const fr = {
  /** The name of the language, in that language: how the link that switches to it reads. */
  languageName: 'français',
  /** The address of the page in this language, on the site (ADR 0019): it alone decides the language of the page. */
  address: '/outils/charte-graphique/',
  page: {
    /** The title of the page, for the browser's tab, search engines and link previews. */
    title: 'générateur de charte graphique à partir d’une image — arbona',
    /** The name of the tool, after the wordmark and a slash. */
    toolName: 'charte graphique',
    /** What the tool is, for search engines and link previews: the page as it leaves the site. */
    description:
      'un outil gratuit, sans inscription, qui crée une charte graphique à partir d’une image et du nom de votre marque\u00a0: palette, typographie, marque et logo, exportés en pdf, css et svg. le modèle d’IA tourne dans votre navigateur\u00a0; votre image ne le quitte pas.',
    /** The one text of a browser that runs no script: the tool cannot work without one. */
    noScript: 'cet outil a besoin de javascript, qui reste désactivé dans ce navigateur.',
    sourceImage: 'image choisie',
    chooseImage: 'choisir une image',
    useExample: 'ou utiliser l’image d’exemple',
    brandName: 'nom de la marque',
    /** In the empty field: the name that stands in for a missing one, said to be an example so that the field does not look filled. */
    brandNameExample: (name: string) => `ex.\u00a0: ${name}`,
    printSheet: 'enregistrer en pdf',
    tokenExport: 'télécharger les valeurs en css',
    logoExport: 'télécharger le logo en svg',
    notice:
      'cette charte graphique est une première intention, générée automatiquement. faites appel à un graphiste pour capter l’essence de votre projet.',
    removeImage: 'retirer l’image',
    /** How assistive technology names the column of steps. */
    stepsLabel: 'étapes',
    /** Above the title of a step: where it stands among the steps. */
    stepCount: (step: number, steps: number) => `étape ${step} sur ${steps}`,
    /**
     * Each step: its name in the column, the title and the sentence that explain it, and the
     * link that validates it. The reading's sentence gives the sizes of the two parts of what its link downloads: the model, and the engine that executes it.
     */
    steps: {
      name: {
        label: 'nom',
        title: 'le nom de votre marque',
        explained:
          'écrivez le nom de votre marque. il compose le logo et sert d’exemple dans toute la charte. laissé vide, un nom d’exemple tient sa place\u00a0: vous pourrez y revenir à tout moment.',
        validate: 'valider le nom',
      },
      image: {
        label: 'image',
        title: 'une image qui porte votre intention',
        explained:
          'choisissez l’image qui inspirera votre charte\u00a0: une photo, une œuvre, une matière. ses couleurs font la palette, et l’intention qu’on y lit oriente les lettres et la marque. l’image reste dans votre navigateur\u00a0: elle n’est envoyée nulle part.',
        validate: 'valider l’image',
      },
      reading: {
        label: 'lecture',
        title: 'le modèle lit l’image',
        explained: (model: string, engine: string) =>
          `lancez la lecture. le modèle situe votre image entre calme et énergique, classique et moderne, structurée et libre, organique et géométrique. il tourne dans ce navigateur\u00a0: le modèle (${model}\u00a0Mo) et le moteur qui l’exécute (${engine}\u00a0Mo) sont téléchargés une fois, puis gardés pour les prochaines visites.`,
        /** The consent to the model's download: the sentence above gives its size. */
        validate: 'lire l’image',
        /** The step for the example image, whose intent ships with the tool (ADR 0007): never presented as read on the visitor's device. */
        titleReadInAdvance: 'le modèle a déjà lu l’image',
        explainedReadInAdvance:
          'regardez ce que le même modèle y a lu d’avance, sans rien télécharger. cette lecture guide les palettes, les typographies et les marques qui vous seront proposées. votre propre image sera lue ici, sans quitter ce navigateur.',
        /** The step once the model has read the visitor's image, above the figure of what it read. */
        titleRead: 'le modèle a lu l’image',
        explainedRead:
          'regardez ce que le modèle y a lu. cette lecture guide les palettes, les typographies et les marques qui vous seront proposées. c’est une lecture, pas un verdict\u00a0: à chaque étape, c’est vous qui choisissez.',
      },
      palette: {
        label: 'palette',
        title: 'la palette',
        explained:
          'choisissez la palette qui vous parle. elle donne à chaque couleur de l’image un rôle\u00a0: fond, texte, principale, secondaire, accent. chaque couple de couleurs est vérifié pour rester lisible. quand elle est proposée, la dernière, singulière, prend pour accent une couleur rare de l’image.',
        validate: 'valider la palette',
      },
      typography: {
        label: 'typographie',
        title: 'la typographie',
        explained:
          'choisissez une typographie. elle fixe les familles de lettres des titres et du texte. ce sont les familles les plus proches de votre image, toutes libres d’usage, essayées sur votre nom.',
        validate: 'valider la typographie',
      },
      mark: {
        label: 'marque',
        title: 'la marque',
        explained:
          'choisissez une marque. elle compose le logo, avec votre nom. chacune est dessinée à partir de votre nom, puis classée par le modèle selon sa proximité avec votre image.',
        /** The example image under another name than the example's: the model ranked the example name's marks, not these (#66). */
        explainedByFamily:
          'choisissez une marque. elle compose le logo, avec votre nom. ce sont les types de marques que le modèle a préférés pour cette image sous le nom d’exemple, dessinés à partir de votre nom.',
        validate: 'valider la marque',
      },
      /** The last step; on a narrow screen only, the sentence that sends the visitor to the PDF to read the brand guide. */
      export: {
        label: 'charte',
        title: 'votre charte',
        explained:
          'enregistrez votre charte\u00a0: en pdf pour la partager, ses valeurs en css et son logo en svg pour l’appliquer.',
        readThePdf: 'sur un écran si étroit, la charte est trop petite pour être lue\u00a0: lisez-la en pdf.',
      },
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
    chosenProposal: 'choisie',
    /** The line of running text under the brand name, in each typography proposal: a pangram, every letter shown (with accents in French). */
    typographySample: 'Voix ambiguë d’un cœur qui, au zéphyr, préfère les jattes de kiwis.',
    legends: { palette: 'palette', typography: 'typographie', mark: 'marque' },
    paletteKinds: {
      light: 'claire',
      dark: 'sombre',
      dominant: 'dominante',
      vivid: 'vive',
      other: 'autre',
      soft: 'douce',
      singular: 'singulière',
    },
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
      'out-of-frame': 'hors du cadre',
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
   * written in the language's numbers by the dashboard itself.
   */
  dashboard: {
    /** How assistive technology names the dashboard. */
    label: 'tableau de bord du modèle',
    /** What it does now: the steps say themselves, followed by an ellipsis. */
    doing: {
      loading: 'téléchargement du modèle…',
      loadingFromCache: 'chargement du modèle depuis le cache…',
      rest: 'modèle chargé',
    },
    steps: { decoding: 'décodage de l’image', reading: 'lecture de l’image', ranking: 'préparation des marques' },
    origins: { network: 'depuis le réseau', cache: 'depuis le cache du navigateur' },
    /** The library reports the files of the model alone, the model's size the reading step names beside that of the engine that executes it. */
    received: 'modèle reçu',
    megabytesOf: (received: string, total: string) => `${received} / ${total}\u00a0Mo`,
    engineValue: 'webassembly, dans ce navigateur',
    milliseconds: (value: string) => `${value}\u00a0ms`,
    lastReading: 'dernière lecture',
    lastRanking: 'dernier classement',
    requests: 'requêtes de la page pendant la lecture',
    requestCount: (count: number) => `${count} ${count > 1 ? 'requêtes' : 'requête'}`,
    /** What no request during the reading proves, the sentence of a count of nought. */
    nothingSent: 'aucune requête pendant la lecture\u00a0: votre image n’a pas quitté ce navigateur',
  },
  /** The names and the comments of the files the visitor downloads; their code keeps the names of CSS and SVG. */
  exports: {
    /** The name of the PDF: the browser's print dialog takes it from the page's title, which the page holds while it prints. */
    pdfName: 'charte graphique — arbona',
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
    weight: (use: string, weight: number, tracking: string) =>
      `${use}\u00a0: graisse ${weight}, interlettrage ${tracking}\u00a0em`,
    sample:
      'Voix ambiguë d’un cœur qui, au zéphyr, préfère les jattes de kiwis. «\u00a0Affiche officielle\u00a0»\u00a0: déjà\u00a0? Où ça\u00a0!',
    obtain: { before: 'à obtenir sur ', after: (licence: string) => `, sous licence ${licence}` },
    ratio: (ratio: string) => `rapport entre deux tailles voisines de l’échelle complète\u00a0: ${ratio}`,
    sizes: {
      caption: { name: 'légende' },
      body: { name: 'texte courant' },
      subheading: { name: 'intertitre' },
      heading: { name: 'titre de section' },
      title: { name: 'titre' },
      display: { name: 'grand titre' },
    },
    spacingScale: 'échelle d’espacement',
    logo: 'logo',
    markOf: (brandName: string) => `marque dessinée pour ${brandName}`,
    /** The sheet page of the type scale, the spacing shown applied between its sizes (#49, #51). */
    typeAndSpacing: 'typographie et espacement',
    /** The text set at the sizes of the type scale: the brand name, a title where the brand name takes the display size, one section with its two titles, a paragraph and a caption. */
    typeAndSpacingText: {
      title: 'Carnet de printemps',
      sectionTitles: ['Une nouvelle collection', 'L’atelier'],
      paragraph: 'Voix ambiguë d’un cœur qui, au zéphyr, préfère les jattes de kiwis.',
      caption: 'Photographie de l’atelier, printemps.',
    },
    /** How much larger than their true sizes the text and its spaces are drawn, the notes beside them keeping the true values (#67). */
    sampleEnlarged: (factor: string) =>
      `dessiné ${factor}\u00a0fois plus grand\u00a0; les valeurs notées sont les vraies`,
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

const en: Messages = {
  languageName: 'english',
  address: '/en/tools/brand-guide/',
  page: {
    title: 'brand guidelines from an image, free — arbona',
    toolName: 'brand guide',
    description:
      'a free tool, with no sign-up, that makes a brand guide from an image and your brand name: palette, typography, mark and logo, exported as pdf, css and svg. the AI model runs in your browser; your image never leaves it.',
    noScript: 'this tool needs javascript, which this browser keeps turned off.',
    sourceImage: 'chosen image',
    chooseImage: 'choose an image',
    useExample: 'or use the example image',
    brandName: 'brand name',
    brandNameExample: (name) => `e.g. ${name}`,
    printSheet: 'save as pdf',
    tokenExport: 'download the values as css',
    logoExport: 'download the logo as svg',
    notice:
      'this brand guide is a first draft, generated automatically. work with a graphic designer to capture the essence of your project.',
    removeImage: 'remove the image',
    stepsLabel: 'steps',
    stepCount: (step: number, steps: number) => `step ${step} of ${steps}`,
    steps: {
      name: {
        label: 'name',
        title: 'the name of your brand',
        explained:
          'write the name of your brand. it makes up the logo and serves as the example throughout the brand guide. left empty, an example name stands in: you can come back to it at any time.',
        validate: 'confirm the name',
      },
      image: {
        label: 'image',
        title: 'an image that carries your intent',
        explained:
          'choose the image that will inspire your brand guide: a photo, a work of art, a material. its colours make the palette, and the intent read in it guides the letters and the mark. the image stays in your browser: it is sent nowhere.',
        validate: 'confirm the image',
      },
      reading: {
        label: 'reading',
        title: 'the model reads the image',
        explained: (model: string, engine: string) =>
          `start the reading. the model places your image between calm and energetic, classic and modern, structured and loose, organic and geometric. it runs in this browser: the model (${model}\u00a0MB) and the engine that executes it (${engine}\u00a0MB) are downloaded once, then kept for your next visits.`,
        validate: 'read the image',
        titleReadInAdvance: 'the model has already read the image',
        explainedReadInAdvance:
          'look at what the same model read in it in advance, with nothing to download. this reading guides the palettes, typefaces and marks you will be offered. your own image will be read here, without leaving this browser.',
        titleRead: 'the model has read the image',
        explainedRead:
          'look at what the model read in it. this reading guides the palettes, typefaces and marks you will be offered. it is a reading, not a verdict: at every step, you choose.',
      },
      palette: {
        label: 'palette',
        title: 'the palette',
        explained:
          'choose the palette that speaks to you. it gives each colour of the image a role: background, text, primary, secondary, accent. every pair of colours is checked to stay legible. when it is offered, the last one, singular, takes a rare colour of the image as its accent.',
        validate: 'confirm the palette',
      },
      typography: {
        label: 'typography',
        title: 'the typography',
        explained:
          'choose a typography. it sets the families of the headings and of the text. they are the families nearest to your image, all free to use, tried on your name.',
        validate: 'confirm the typography',
      },
      mark: {
        label: 'mark',
        title: 'the mark',
        explained:
          'choose a mark. it makes up the logo, with your name. each is drawn from your name, then ranked by the model by how close it is to your image.',
        explainedByFamily:
          'choose a mark. it makes up the logo, with your name. these are the types of mark the model preferred for this image under the example name, drawn from your name.',
        validate: 'confirm the mark',
      },
      export: {
        label: 'brand guide',
        title: 'your brand guide',
        explained: 'save your brand guide: as pdf to share it, its values as css and its logo as svg to apply it.',
        readThePdf: 'on a screen this narrow, the brand guide is too small to be read: read it as a pdf.',
      },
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
    chosenProposal: 'chosen',
    typographySample: 'The quick brown fox jumps over the lazy dog.',
    legends: { palette: 'palette', typography: 'typography', mark: 'mark' },
    paletteKinds: {
      light: 'light',
      dark: 'dark',
      dominant: 'dominant',
      vivid: 'vivid',
      other: 'other',
      soft: 'soft',
      singular: 'singular',
    },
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
      'out-of-frame': 'out of frame',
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
    doing: {
      loading: 'downloading the model…',
      loadingFromCache: 'loading the model from the cache…',
      rest: 'model loaded',
    },
    steps: { decoding: 'decoding the image', reading: 'reading the image', ranking: 'preparing the marks' },
    origins: { network: 'from the network', cache: 'from the browser’s cache' },
    received: 'model received',
    megabytesOf: (received: string, total: string) => `${received} / ${total}\u00a0MB`,
    engineValue: 'webassembly, in this browser',
    milliseconds: (value: string) => `${value}\u00a0ms`,
    lastReading: 'last reading',
    lastRanking: 'last ranking',
    requests: 'requests of the page during the reading',
    requestCount: (count: number) => `${count} ${count === 1 ? 'request' : 'requests'}`,
    nothingSent: 'no request during the reading: your image has not left this browser',
  },
  exports: {
    pdfName: 'brand guide — arbona',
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
    weight: (use: string, weight: number, tracking: string) =>
      `${use}: weight ${weight}, letter spacing ${tracking}\u00a0em`,
    sample: 'Sphinx of black quartz, judge my vow. “Official offices”: déjà vu, façade, naïve, cœur?',
    obtain: { before: 'available from ', after: (licence: string) => `, under the ${licence}` },
    ratio: (ratio: string) => `ratio between two neighbouring sizes of the full scale: ${ratio}`,
    sizes: {
      caption: { name: 'caption' },
      body: { name: 'body' },
      subheading: { name: 'subheading' },
      heading: { name: 'heading' },
      title: { name: 'title' },
      display: { name: 'display' },
    },
    spacingScale: 'spacing scale',
    logo: 'logo',
    markOf: (brandName: string) => `mark drawn for ${brandName}`,
    typeAndSpacing: 'type and spacing',
    typeAndSpacingText: {
      title: 'Spring notebook',
      sectionTitles: ['A new collection', 'The workshop'],
      paragraph: 'The quick brown fox jumps over the lazy dog, then judges my vow.',
      caption: 'Photograph of the workshop, spring.',
    },
    sampleEnlarged: (factor: string) => `drawn ${factor} times larger; the values noted are the true ones`,
    spacingAndCorners: 'spacing and corners',
    corners: 'corners',
    enlarged: (factor: string) => `drawing enlarged ×${factor}`,
    steps: { xs: 'extra small', s: 'small', m: 'medium', l: 'large', xl: 'extra large' },
  },
};

export const CATALOGUE: Record<Language, Messages> = { fr, en };
