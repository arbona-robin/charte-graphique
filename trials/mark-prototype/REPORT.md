# Mark prototype

Ticket #4. Run on 2026-12-09. Throwaway code: this folder can be deleted once the logo tickets (#16, #17, #19) are done. Nothing here is to be reused as it is.

## Question

How should a mark be constructed in code as SVG from a brand name, an intent and a palette, and what is the logo-specific setting that runs from a readable monogram to a shape with no letter?

## Method

`index.html` is a single page with no build: open it in a browser. It draws marks for five brand names on five palettes taken from the reference set, without randomness. Eight constructions were tried over three rounds:

- A drawn letter, B tiles on a grid, C radial figure;
- then four that start from the drawn letter: D cut-out, E inline, F letter in pieces, G repeated letter;
- then H, a synthesis of what the author kept.

**Judgement**: the author looked at the marks. Nothing was measured.

## Outcome

The output is judged acceptable. The author's decisions:

- **Construction method**: the mark is always the initial of the brand name, drawn stroke by stroke from a skeleton (one per capital, on a grid 4 wide and 6 high). No font file is involved, so the logo can be exported as a standalone SVG.
- **What the intent drives**: organic–geometric rounds the corners and the ends of the strokes; structured–loose makes each stroke lean and drift; calm–energetic sets the stroke width.
- **Families of shapes**: four treatments of that letter, which are the four mark proposals, by index: plain strokes, inline (three nested lines), cut-out (a filled container cut by a letter larger than its frame) and pixels (the cells of a grid 5 wide and 7 high that the skeleton passes through).
- **Logo-specific setting**: named **repetition**. It counts the copies of the letter, from one (a monogram) to four turned around a centre (a shape in which the letter is no longer read).

Set aside: the tile pattern and the radial figure as shapes with no letter, the letter in pieces, and the enlarged fragment as a way to "no letter" (it left an empty mark for a Q).

## Known weaknesses, left to the logo tickets

- Two copies read as an accident (the letter set head to foot); three and four are convincing.
- The pixel treatment ignores the intent: no rounding, no drift, no weight.
- The cut-out treatment was kept from one variant the author liked on the greyscale palette; its repetition is the least clean of the four.
- A name with no Latin letter falls back on an O; what it should do is not decided.
- Legibility at small sizes (16 pixels) and contrast of each treatment against the background were shown but not judged.
- Who sets the repetition, and to what by default, is not decided.
