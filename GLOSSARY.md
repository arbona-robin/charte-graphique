# Brand guide generator

A browser tool that turns a source image and a brand name into a complete, exportable brand guide. Everything runs locally in the visitor's browser.

## Language

### Inputs

**Source image**:
The image the visitor provides, from which the palette is drawn. It belongs to the inputs: in the sheet it is shown in one place only, the figure of the specimen, and the brand guide object never holds it.
_Avoid_: Photo, upload, picture

**Brand name**:
The name of the visitor's brand, used to build the logo. Optional; an example name stands in when it is missing.
_Avoid_: Title, company name

**Intent**:
What the model reads in the source image, expressed as one position on each axis. The visitor never sets it; they act on the brand guide through proposals. In French, *intention*.
_Avoid_: Mood, style, settings, vibe, character and *caractère* (in a type tool they also name a letter, as a mark's character does)

**Axis**:
One dimension of the intent, running continuously between two named poles. An axis is kept only if it can be read from an image. The list is closed at four axes.
_Avoid_: Slider, cursor, dimension, parameter

**Model**:
The image–text model that reads the intent from the source image, inside the visitor's browser. No brand guide exists without it.
_Avoid_: AI, classifier, engine, network

**Calibration**:
What the tool reads the intent with besides the model, computed offline and shipped with it: the model's vector of each pole phrasing, and each reference image's score on each axis. It records the model, its revision, its precision and the phrasings, and is computed again whenever one of them changes (ADR 0005, ADR 0010).
_Avoid_: Thresholds, weights, settings

### The four axes

**Calm–energetic**:
The axis of intensity: how much colour, contrast, weight and density the brand guide carries.
_Avoid_: Sober–expressive, minimal–rich, light–heavy

**Classic–modern**:
The axis of era: which typographic tradition the brand guide draws on, from several typefaces and many sizes to a single typeface with few sizes, where case carries the hierarchy. It is read from the source image as the era of its subject and medium.

**Structured–loose**:
The axis of arrangement: where elements are placed, from a strict grid to free placement. It is read from the arrangement of the source image itself.
_Avoid_: Ordered–chaotic

**Organic–geometric**:
The axis of form: the shape of the elements themselves, from curved and irregular to angular and constructed.
_Avoid_: Organic–artificial, natural–synthetic

### Outputs

**Extracted colour**:
A dominant colour drawn from the source image, before any role is given to it. There are at most five.
_Avoid_: Swatch, cluster

**Palette**:
The set of colours of a brand guide. Hues are drawn from the source image; lightness may be corrected for legibility.
_Avoid_: Colour scheme, theme, swatches

**Role**:
The job a palette colour holds in the brand guide. There are five: background, text, primary, secondary and accent.
_Avoid_: Slot, token, usage

**Accent share**:
The share of a composition's surface that the accent colour holds.
_Avoid_: Accent ratio, accent weight

**Typeface selection**:
The closed list of ten families a brand guide may use, held as data: each family's placement on classic–modern and organic–geometric, its generic family, its weight range, what it suits, its licence and where to obtain it. No derivation rule names a family.
_Avoid_: Font list, font catalogue, font library

**Typography**:
The family or families of a brand guide and how headings and running text are set in them: weight, case and tracking. It holds one family or two. The leading belongs to each size of the type scale.
_Avoid_: Fonts, font pairing

**Hierarchy**:
How a brand guide tells a heading from running text: by size and weight, or by case and tracking.

**Type scale**:
The named sizes of text of a brand guide, each with its use and its leading, and the ratio between consecutive sizes of the longest scale. It holds from two sizes to six, each at the value it has in the longest scale: a shorter scale holds sizes further apart. Running text is always 16 pixels. Headings are set on tighter lines as they grow larger.
_Avoid_: Font sizes, typographic hierarchy

**Spacing scale**:
The named steps of space between elements of a brand guide, each about twice the one before, in whole pixels.
_Avoid_: Margins, gaps, grid

**Brand guide**:
The document the tool produces: palette, typography, type scale, spacing scale, composition principle, logo and specimen. It is fully determined by its inputs: the same source image, brand name, intent, order of the marks and kept proposals always give the same brand guide.
_Avoid_: Charter, charte, style guide, brand book, design system

**Logo**:
The brand's signature in the brand guide: a mark together with the brand name set in the heading typeface. A mark that already holds the brand name is the logo on its own.

**Mark**:
The drawn part of the logo, built by one family of marks from the letters and digits of the brand name, the intent and the palette. It ranges from a readable monogram or name to a shape with no letter. A brand name with no letter or digit it can draw has only the families that need none.
_Avoid_: Icon, symbol, pictogram

**Family of marks**:
A way of building a mark by code from the brand name, the intent and the palette: initials interlaced, a name in a band, a rotation with n arms, a counter-form, an initial in pixels, and so on. There are sixteen. A family may draw several variants, each a candidate of its own. A family that cannot draw a brand name, too short or too long for it, is left out of the ranking; a name is never cut. The axes tune a family, never choose it. Decided in ADR 0009; replaces the treatments and the repetition once the mark generator is rewritten.
_Avoid_: Treatment, style, template

**Ranking by the model**:
The order in which TinyCLIP's image encoder puts the marks drawn for a brand guide, nearest to the source image first. The first four of different families are the mark proposals. The marks are ranked once, as drawn in the first palette proposal; keeping another palette recolours them in the same order, and only a new brand name ranks them again. Decided in ADR 0009.
_Avoid_: Scoring, model choice, AI selection

**Treatment**:
The way the drawn character of a mark is rendered. Three remain (plain strokes, inline and cut-out), drawn as provisional families of marks until the families replace them (ADR 0009); the fourth, pixels, became for good the family *initial in pixels*.
_Avoid_: Style, variant, family of shapes

**Repetition**:
The logo-specific setting: how many copies of its character a mark holds. One is a readable monogram; three or four, turned around a centre, are a shape in which the letter is no longer read. There are never two. It is set by classic–modern, never by the visitor. To be replaced by the families of marks (ADR 0009).
_Avoid_: Abstraction, letter presence

**Proposal**:
One of a few ranked alternatives the tool offers for the palette, the typography or the mark. The first is kept by default; the visitor may keep another. Choosing among proposals is the visitor's only way to change the brand guide.
_Avoid_: Variant, option, random seed, suggestion

**Composition principle**:
How the elements of a brand guide are arranged, what form they take and how they are set off: centred on an axis, aligned on an edge or placed freely; in a regular or a varied rhythm; the image held within the margins or given all the room the page allows; curved, softened or angular; with its decoration. The brand guide states it in words and the specimen shows it.
_Avoid_: Layout, layout rules, grid system

**Decoration**:
The part of the composition principle that sets surfaces and titles off: a rule around a surface or a shadow under it, soft or sharp, and a title that is underlined or highlighted.
_Avoid_: Effects, ornaments, styling

**Specimen**:
The single example page inside the brand guide that applies all its elements together and makes the composition principle visible. Its figure shows the source image, cropped to the form of the composition and around its subject when the image has a plain ground: a contained image keeps the proportions of what it shows, within bounds, and only a square figure may be rounded fully.
_Avoid_: Mockup, template, demo

**Derivation rule**:
A rule that turns the palette and the intent into one element of the brand guide.
_Avoid_: Generator, heuristic, mapping

### Quality

**Reference set**:
The fixed collection of source images, chosen for their difficulties, against which every brand guide is checked before publication. Each image is the author's own or in the public domain.
_Avoid_: Test images, fixtures, samples

**Publication threshold**:
What every brand guide generated from the reference set must meet before the tool is published. It has an automated part (generation never fails and every contrast rule holds, at the sixteen extreme intents) and a human part (the author's review of the contact sheet).
_Avoid_: Quality gate, acceptance test

**Contact sheet**:
The page, written by the reference-set check, that shows every brand guide generated from the reference set side by side for the author's review. A development instrument, never published; it is not a sheet.
_Avoid_: Gallery, report, preview

**Example image**:
The one image of the reference set offered to a visitor who has no source image at hand. Its intent is the one the model read in advance.
_Avoid_: Demo image, default image

### Presentation

**Arbona brand**:
The visual identity of arbona.app, which dresses the tool itself. It is taken from the portfolio and never generated.
_Avoid_: Charter, charte, theme, house style

**Step**:
One of the seven moments of the page, shown one at a time: name, image, reading, palette, typography, mark, export. A step done can be shown again from the column of steps; a step ahead cannot be reached until what it needs is given (ADR 0011).
_Avoid_: Screen, stage, wizard page

**Dashboard**:
The band, shared by every arbona.app tool, that shows in measured values what the model is doing in the visitor's browser.
_Avoid_: Widget, status bar, monitor, HUD

**Token export**:
The CSS file the visitor downloads: the values of the brand guide (the colour of each role, the typography, the type scale and the spacing scale) written as custom properties, ready to apply to a site. "Token" names this file only; a palette colour holds a role.
_Avoid_: Design tokens, variables file, theme file

**Logo export**:
The SVG file of the logo the visitor downloads: the kept mark beside the brand name, as the sheet sets them, in the colours of the palette on no background. The brand name is drawn as outlines of the heading typeface, so that the file needs no typeface installed; a name that typeface cannot draw whole is set as text, and the file names the typeface it needs.
_Avoid_: Logo file, SVG export

**Message catalogue**:
Every text the tool shows, the page, the brand guide and the names and comments of the files the visitor downloads alike, in French and in English, with the same entries in both. The interface, the brand guide on display and the exports always speak the same language; the code inside an export keeps the names of CSS and SVG.
_Avoid_: Translations, strings, locale files

**Sheet**:
The bounded area of the page where the brand guide is displayed under its own rules, as the sheet pages of the document the visitor will export. Everything outside it follows the Arbona brand, but for the proposals of the palette, typography and mark steps, shown large in the brand guide's own colours and faces (ADR 0011).
_Avoid_: Preview, canvas, card, frame

**Sheet page**:
One page of the brand guide as the sheet shows it and as it is printed: A4 in landscape, a surface in the colours of the brand guide, complete in itself. A cover comes first, then one subject a page; the specimen takes the last one whole. Which sheet page holds what is presentation: the brand guide knows nothing of it. Plain "page" stays the page of the tool.
_Avoid_: Slide, screen, section, spread
