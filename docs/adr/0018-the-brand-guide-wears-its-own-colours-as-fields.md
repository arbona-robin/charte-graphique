# The brand guide wears its own colours: the cover and the typography page as fields

Replaces ADR 0016 and ADR 0017.

The palette names a primary and a secondary colour that the brand guide hardly used: the primary drew the mark, the secondary was a bar on the palette page. Two pages were added to show them in use, the top of a website (ADR 0016) and a business card (ADR 0017); neither convinced the author. He asked for the brand guide itself to wear its colours rather than pages of sample applications (#64).

Two of its own sheet pages become fields, a field being a whole sheet page in one colour of the palette, edge to edge, printed to the edge of the paper. The cover is a field of whichever of the primary and the secondary stands farther from the background in OKLab, the rule the author's picks gave for the recto of the business card (19 of the 26 reference images); the typography page is a field of the other. Every text on a field, and the rule under its heading, take the colour the palette pairs with that role, so that they are as legible as the palette guarantees. The accent is not used on a field: it is guaranteed on the background and the text only (ADR 0014). The website and business card pages go, with their texts, their styles and every rule only they used.

On the cover the brand name comes first and is said once: as large as the cover lets it be up the type scale, by its own ratio, on two lines where that sets it clearly larger (by 1.3 times, a working value), never cut. The name of the document and the date come plainly second, at the top. The mark stays behind, very large and faint, in its own colours unless one of them is the field's, where it would vanish, then in one colour. The logo no longer signs the cover: it would say the brand name a second time.

The author chose on 2026-12-16 on a comparison page, each option on four reference images, from a throwaway prototype.

**Amended (#68).** On the vivid palette, which takes the image's most colourful colour as its background, the author found the cover weaker than the pages after it: the field of the primary or the secondary was duller than the background the other pages stood on. The author held to the first aim, every colour of the palette worn. On that palette alone the cover stands on the background, in the sheet's own colours with the accent's rule by its heading, its faint mark in its own colours and a little more present (an opacity of 0.28 against 0.12, a working value); the typography page keeps its field; the spacing and corners page becomes the field the cover leaves, its bars and the band of its corner in the colour paired with that role, the corner's construction on the band in the field's colour. The other palettes do not change. Measured on the 27 reference images, generated in Node with their calibrated intents: 20 propose a vivid palette, and in all 20 its background is more colourful (OKLab chroma) than the colour the cover took. The author chose this on 2026-12-17 on a comparison page, four reference images on the real renderer, over today's rule, the cover alone on the background, the colour it left then worn on no page, and the accent as a cover.

## Consequences

- The brand guide has six sheet pages: cover, logo, palette, typography, type and spacing, spacing and corners. The other four stay on the background (on a vivid palette, the cover instead of the spacing and corners page: see the amendment).
- Nothing a brand guide does not hold is added, and no composition follows from the intent (ADR 0013): a field is one of the palette's colours, laid on a page that already exists.
- The contrasts on a field are those of the palette's pairs, which the publication threshold already checks (4.5:1 for the primary and the secondary against the role they are paired with).
- The primary and the secondary are now seen large, but never side by side in use; a pale palette shows as pale fields.

## Considered Options

- **The cover as today**, on the background with the logo as a signature, or **in two colours**, a field of each split across the page. The author chose one colour.
- **The typography page as today**, or **a partial field** behind its heading and the letters of its first family. The author chose the whole page in colour.
- **The palette page as edge-to-edge fields**, the five roles side by side. The author kept the palette page as it is.
- **The website page and the business card** (ADR 0016, 0017). Removed: sample applications that did not convince, where the brand guide's own pages can carry its colours.
