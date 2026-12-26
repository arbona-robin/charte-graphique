# The article is two static pages, made from Markdown at build time

The launch comes with an article on how the tool was made, "faut-il intégrer un LLM à votre outil ?" / "should you integrate an LLM into your tool?" (#75). The author writes it in Markdown and it is long prose with a table, links and three figures. It needs an address of its own, that a search engine and a reader can be sent to.

**What we chose.** One page per language, each under the tool's page of that language (ADR 0019): `/outils/charte-graphique/faut-il-integrer-un-llm/` and `/en/tools/brand-guide/should-you-integrate-an-llm/`. The routes and the response headers of the tool cover them as they are (ADR 0020). The Markdown, `src/article/fr.md` and `en.md`, is the one source of the text. The build converts it with `marked`, pinned at 18.4.4 as a development dependency: no dependency of its own, MIT, tables on by default, a synchronous call (its documentation at marked.js.org, read on 2026-12-26). Nothing of it is served.

- **No script.** The pages are markup and one style sheet. They carry no tracker, load nothing from another origin and need no change to the content security policy.
- **What the conversion adds** (`src/article/markdown.ts`): a line `[image : …]` becomes the figure it names; a link to one of the trial's PDFs leads where the site serves it; the table scrolls sideways in a block the keyboard reaches; the credits are set as notes; French punctuation keeps to the word it follows. A figure line, a PDF or a credits heading it cannot place stops the build.
- **The plot of the reference images** is computed at build time from `src/model/calibration.json`, each image at its rank, so that it follows the calibration.
- **The pictures** are made in advance by `scripts/article-pictures/make.ts` and served among the versioned files. The three PDFs of the trial are copied from `trials/llm-comparison/outputs/` beside the French article, for both languages.
- **The look** is the author's choice in a preview: one column 700 pixels wide. It is built on the brand's own style sheets, so where the preview had other sizes, slanted titles and framed pictures, the brand's two sizes, no italics and no frame hold.
- **Links both ways.** The article leads to the tool at its top and in its text; the explainer ends with a sentence that leads to the article of its language.

## Offline

The articles are under the tool's addresses, so the service workers of ADR 0012 reach them, with no change to the policy. For a visitor whose browser has a worker, because they used the tool, an article and a PDF come from the network and are kept as they are opened, and their pictures and style are kept as loaded. Nothing of the article is fetched in advance. The articles register no worker, having no script: a visitor who only ever read the article has nothing kept. A copy of an article does not hold back an older version's cache, and goes with it: after a new version, an article must be opened online again before it opens offline.

**Tried** on 2026-12-26 in headless Chrome on the author's Mac, one run, on `wrangler dev` of the build: the tool's PDF opened under the site's policy; then, the tool opened and the French article and that PDF after it, the server was stopped, and the article with its 46 pictures, the PDF and the tool opened again. Safari and Firefox were not tried.

## Consequences

- A picture of the article is a file of the build, so changing one makes a new version of the tool's cache.
- The article's words around the text (captions, labels, description) stand in `src/article/words.ts`, not in the message catalogue, which every visitor of the tool downloads.
- The pictures must be made again if the reference set or the trial's PDFs change.

## Considered Options

- **HTML written by hand.** Rejected: the author writes and corrects in Markdown, and two sources of one text drift apart.
- **markdown-it.** Rejected: it brings six dependencies for nothing the article needs more.
- **A converter of our own.** Rejected: lists, tables and inline marks are where such code goes wrong, and a library that is never served costs the visitor nothing.
