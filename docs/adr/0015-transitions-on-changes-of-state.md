# Transitions on changes of state, in 150 ms; text still shows at once

The Arbona brand has one movement, the sand, and shows text at once ("Un seul mouvement : le sable. Le texte s'affiche d'un coup", `CHARTE-GRAPHIQUE.md` of the portfolio). The tool followed it: nothing but the field of the brand name and the dashboard's sand moved, and the page jumped from one state to the next. The author found the page unfinished for it: effects should help the visitor, never decorate, and transitions finish the interface (#60).

The page now moves on its changes of state, and on those alone, in 150 ms, fading, never bouncing: a step comes in with a fade and a rise of 6 px; the rule of the kept proposal comes in and the name it leaves lightens (#63: the proposals not chosen faded until then, which hid their true colours); a validation that becomes possible lights up; the chosen image fades in; the dashboard's new phase fades in. One move is longer and is there to be understood: the strokes of a reading leave the middle of their axis for the position read, one after the other, in 600 ms, so that the reading is seen to come down on one side. Text itself still shows at once. Nothing moves under `prefers-reduced-motion: reduce`.

The author tried the six on a prototype in the real page, at none, 150 and 250 ms, and kept all six at 150 ms.

## Consequences

- The tool departs from the brand's motion rule. The brand's own document is the author's, in the portfolio repository, and is left as it is until he amends it.
- The image is shown at one size at the image step whatever its reading: it no longer shrinks when the reading comes. At the reading step it is smaller, as a reminder of the image read, so that the figure and the link onwards show without scrolling (#63).
