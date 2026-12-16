# An application page drawn once, filled with the brand guide's values alone

**Replaced** by ADR 0018 (#64). The application page was removed: the brand guide now wears its primary and secondary as fields on its cover and its typography page.

Since the specimen was removed (ADR 0013), the primary and the secondary colour were shown nowhere in use: the primary drew the mark, the secondary was a bar on the palette page. The author asked whether a page in use would fare better than the specimen, and had one tried on every reference image (#61).

The difference is where the layout comes from. The specimen's was generated: the intent shifted and turned blocks, chose pills and highlights, set the room of the image, so that each brand guide had a composition nobody drew. The application page has one composition, the top of a website, drawn once and judged by the author: a title, a paragraph and two buttons, and a card in the secondary colour (first with a bar and a rule of its own, see the amendment below). Only the brand guide's values fill it: its colours, its families and their settings, its type scale, its spacing, its corner radius, its logo. Nothing of the layout follows from the intent.

The author judged it on the 26 reference images, at the intent the model reads: 17 good, 8 average, none bad. His remarks became rules (`src/sheet/application.ts`), each general and none adding anything the brand guide does not hold:

- the text in the card and the buttons is trimmed to its letters (`text-box-trim`), so the space is even above and below whatever the face (9 remarks on the card's padding, 2 on the buttons' centring);
- a filled button takes the primary only where the palette pairs it with the background; a primary paired with the text, pale on a pale background, leaves the fill to the text colour (2 remarks on the call to action; a contrast threshold of 3:1 matched his verdicts worse);
- the outlined button takes the secondary on the same terms;
- the card's title is the first size above running text, never running text, and is the date ("emphasé la date est ce qu'il faut faire");
- labels, set in the headings' own setting at the caption size, only where the brand guide sets its levels apart by case and tracking: the author picked them on 15 of the 15 such brand guides and left them out on 11 of the 13 others;
- the title takes the largest size up the type scale within 72 pixels, as the cover's does (#57).

## Consequences

- The brand guide has seven sheet pages; the application page comes last, after the spacing and corners.
- The page shows the weakness of a pale palette, which the palette page hid: dull buttons and cards on some reference images. That is the palette's, not the page's.
- `text-box-trim` is not in every browser yet: where it is missing, the space in the card and the buttons is the line box's, as before the author's remarks.

## Considered Options

- **Back to a generated specimen.** Rejected for the reasons of ADR 0013.
- **Several applications** (a card, a poster, a page). Left for later: one page is one subject, and this one was enough to put every colour in use.

**Amended.** On the page as first integrated, the heading of the sheet page and its accent rule read as part of the website, which had a rule of its own just under them, and the author found the page too loaded. He had the website's bar (the logo, the navigation, the call to action) and its rule taken out, the heading of the sheet page kept, after trying each element on and off on the 26 reference images. The page now holds the opening of a website at its foot: a label where there is one, the title, the paragraph, the two buttons, and the card. The accent shows in use as the heading's rule, as on every sheet page.

**Amended again.** The sample texts told of an architects' practice, which the author found unfit for a brand guide of any trade. Each text now says what it is ("Le titre principal de la page", "Action principale", "Titre court"…), at the length of the texts the composition was drawn for, so that the page also shows which element takes which role. On a type scale of running text and the title alone, the card's title had taken the title's size and broken on two lines: it now takes the first size between running text and the title, or running text in the headings' setting where there is none, and the card holds a label only where the label is smaller than its title.
