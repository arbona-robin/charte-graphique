# Brand guide generator

A browser tool that turns a source image and a brand name into a complete, exportable brand guide. Everything runs locally in the visitor's browser.

## Language

### Inputs

**Source image**:
The image the visitor provides, from which the palette is drawn. It belongs to the inputs: the brand guide object never holds it, and the sheet does not show it.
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
The share of a surface that the accent colour holds.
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
The document the tool produces: palette, typography, type scale, spacing scale, corner radius and logo. It is fully determined by its inputs: the same source image, brand name, intent, order of the marks and kept proposals always give the same brand guide.
_Avoid_: Charter, charte, style guide, brand book, design system

**Logo**:
The brand's signature in the brand guide: a mark together with the brand name set in the heading typeface. A mark that already holds the brand name is the logo on its own.

**Mark**:
The drawn part of the logo, built by one family of marks from the letters and digits of the brand name, the intent and the palette. It ranges from a readable monogram or name to a shape with no letter. A brand name with no letter or digit it can draw has only the families that need none.
_Avoid_: Icon, symbol, pictogram

**Family of marks**:
A way of building a mark by code from the brand name, the intent and the palette: initials interlaced, a name in a band, a rotation with n arms, a counter-form, an initial in pixels, and so on. There are sixteen. A family may draw several variants, each a candidate of its own. A family that cannot draw a brand name, too short or too long for it, is left out of the ranking; a name is never cut. The axes tune a family, never choose it, and classic–modern does not act on a mark at all. Decided in ADR 0009; they replaced the treatments and the repetition (#37).
_Avoid_: Treatment, repetition, style, template

**Ranking by the model**:
The order in which TinyCLIP's image encoder puts the marks drawn for a brand guide, nearest to the source image first. The first four of different families are the mark proposals. The marks are ranked once, as drawn in the first palette proposal; keeping another palette recolours them in the same order, and only a new brand name ranks them again. Decided in ADR 0009.
_Avoid_: Scoring, model choice, AI selection

**Proposal**:
One of a few ranked alternatives the tool offers for the palette, the typography or the mark. The first is kept by default; the visitor may keep another. Choosing among proposals is the visitor's only way to change the brand guide.
_Avoid_: Variant, option, random seed, suggestion

**Corner radius**:
How round the corners of a surface are, in whole CSS pixels, from the roundest for an organic intent to square corners towards geometric. The one value kept of the composition principle the brand guide used to state (ADR 0013).
_Avoid_: Form, rounding, composition principle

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
The one image of the reference set offered to a visitor who has no source image at hand: Lyubov Popova's "Painterly Architectonic" (1916), under the example brand name "Arbona Robin" (#68). Its intent and the order of its marks under that name are the ones the model read in advance; under another name, its marks are of the families that order prefers (ADR 0009).
_Avoid_: Demo image, default image

### Presentation

**Arbona brand**:
The visual identity of arbona.app, which dresses the tool itself. It is taken from the portfolio and never generated.
_Avoid_: Charter, charte, theme, house style

**Explainer**:
The text under the tool on its page, at the name step only, reached by scrolling or by the link at the foot of the first screen: what a brand guide holds, how it is made, why a small model rather than a large language model, three examples, the proof that the image stays in the browser, the limits, a few questions, and who made the tool. It is in the page before any script, and leaves once the name is validated (ADR 0021). In French, *présentation*. It is not the notice, the one sentence that sends the visitor to a graphic designer.
_Avoid_: Notice, landing page, documentation, about

**Article**:
The making-of text on how the tool was made and why it holds no LLM, one static page per language under the tool's page of that language (ADR 0022). It leads to the tool, and the explainer ends with a link to it.
_Avoid_: Blog post, case study, documentation

**Step**:
One of the seven moments of the page, shown one at a time: name, image, reading, palette, typography, mark, export. A step done can be shown again from the column of steps; a step ahead cannot be reached until what it needs is given (ADR 0011).
_Avoid_: Screen, stage, wizard page

**Dashboard**:
The band, shared by every arbona.app tool, that shows in measured values what the model is doing in the visitor's browser.
_Avoid_: Widget, status bar, monitor, HUD

**Work in progress**:
Whatever loading a page would lose, since nothing is stored: a brand name typed, a source image chosen, a proposal kept. With work in progress, the language link switches the language in place and puts the other page's address in the address bar; with none, it opens the other page (ADR 0019).
_Avoid_: Session, state, draft

**Token export**:
The CSS file the visitor downloads: the values of the brand guide (the colour of each role, the typography, the type scale and the spacing scale) written as custom properties, ready to apply to a site. "Token" names this file only, apart from Cloudflare's API token, always written in full; a palette colour holds a role.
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
One page of the brand guide as the sheet shows it and as it is printed: A4 in landscape, a surface in the colours of the brand guide, complete in itself. A cover comes first, then one subject a page, six in all; the cover and the typography page are fields, the others stand on the background; on a vivid palette, whose background is its most colourful colour, the typography page and the spacing and corners page are fields and the cover stands on the background (ADR 0018). Which sheet page holds what is presentation: the brand guide knows nothing of it. Plain "page" stays the page of the tool.
_Avoid_: Slide, screen, section, spread

**Field**:
A sheet page laid edge to edge in one colour of the palette, the primary or the secondary, everything on it, the accent's rules, bars and bands included, in the colour the palette pairs with that role (ADR 0018).
_Avoid_: Band, block, aplat, background (the background is a role)

### Publication

**Going online**:
The moment the tool answers at its addresses on arbona.app, open to visitors and to search engines. In French, *mise en ligne*.
_Avoid_: Launch, release, deployment (a deployment is any later publication of a new version)

**Launch**:
The moment the tool is announced. It comes after going online, once the making-of article is out. In French, *lancement*.
_Avoid_: Going online, release
