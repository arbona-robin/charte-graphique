# The explainer stands under the first step of the tool, and leaves with it

The tool fills the first screen, where about sixty words say nothing of what it makes, from what, or for whom; a visitor and a search engine need a page that says it (#69). The explainer is that text: what a brand guide holds, how it is made, why a small model rather than a large language model, three examples, how to check that the image stays in the browser, the limits and a graphic designer to go further, a few questions and who made the tool (#72).

It stands under the tool at the name step only, where the visitor has not started yet. The page leaves the site with it written in, visible before any script and with none. Validating the name hides it; coming back to the name step, from the column of steps or by the browser's Back button, shows it again. It is never printed. A link at the foot of the first screen, in the column of the steps' text, announces it, "ce que fait l'outil" / "what this tool does", at the name step only. It is a real fragment link, so that it works with no script; with the script, the page goes to the explainer in place, since a fragment navigation would add an entry of the history with no step, which the step history passes over by going back (#63). It scrolls there smoothly, the author's choice, so that the visitor sees they are still on the same page, and at once when the visitor asks for less motion; the keyboard focus goes to the explainer's first heading without scrolling, which would cut the smooth scroll short. Tried on 2026-12-17 on the production build with Playwright's Chromium 159, Firefox 162 and WebKit 27.2 on the author's Mac, one run each: in all three the page reached the explainer, smoothly or at once as asked, its first heading in focus.

Its layout, "en regard", was chosen by the author on 2026-12-17 among three shown in a throwaway mock-up: each section's title in the left quarter, its text in the right three quarters, held to 34em; each example's source image, name, description and credit on the left, its cover, logo, palette and typography pages two by two on the right. The author then asked for the whole brand guide: each example shows its six sheet pages, two by two in three rows, on a computer and on a phone. The dashboard, which was fixed at the foot of the window over the left quarter, is laid in the tool's own grid, sticky at the window's foot while the tool is in view: it covers nothing of the explainer and leaves with the tool.

The examples, chosen by the author: the example image under the example name, which a visitor can make again at once, then "Minuit" and "Mariner 10", two images of the reference set under CC0. Their pages are pictures made in advance by `scripts/explainer-pictures/make.ts`, from the brand guides made by the visitor's path with the first proposals, drawn by the real renderer in each language; the same script makes each language's link preview from the example image's pages.

**Amended (#75): a link to the article.** The explainer ends with one sentence, under the links of its last section, that leads to the article on how the tool was made, in the page's language (ADR 0022).

## Consequences

- The page sends some eight hundred more words in each language (836 in French, 858 in English, counted on the explainer's text in the page before any script, alternative texts aside, on 2026-12-17), and twenty-one pictures fetched only as they near the window (458 kB in French, 449 kB in English), by the browser's own lazy loading: how near is near is the browser's choice.
- The pictures must be made again whenever a rule, the renderer or the sheet's words change, or they no longer show what the tool makes.
- Past the name step, the page is the tool alone, as before.

## Considered Options

- **The explainer under every step.** Rejected: once the visitor has started, it is in the way of a long step such as the sheet, and the dashboard would have to share the foot of the window with it.
- **A landing page before the tool.** Rejected: the tool would lose the first screen, and a visitor who knows what it does would have one more page to go through.
- **Two separate pages, the tool and its explanation.** Rejected: a search engine would find the words on one page and the tool on another, and the visitor would have to follow a link to know what the tool does.
