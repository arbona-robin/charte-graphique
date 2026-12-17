# One address per language, which decides the language of the page

The tool goes online as two pages, each built whole in its language, body and head: `/outils/charte-graphique/` in French and `/en/tools/brand-guide/` in English. The address alone decides the language: the browser's preference no longer does, and nothing redirects from one page to the other. With a single address whose script follows the browser, the English version could not be indexed and the French one risked being indexed in English, since a search engine indexes the page once rendered.

The link to the other language is a real link to the other address. When the visitor has work in progress, the click switches the language in place and puts the other address in the address bar, because nothing is stored and loading the other page would lose the source image and the kept proposals. This replaces ADR 0006 and keeps what it protected.

## Consequences

- A service worker only reaches the pages under its own address, so one alone cannot keep both pages offline (ADR 0012): each page must work offline, including the one reached by a switch in place.
- The model, the runtime and the scripts are served from one place for both pages, so that changing language never downloads the model again.
