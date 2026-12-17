---
status: superseded by ADR-0019
---

# The language is chosen in the page until an address names it

The tool speaks French and English. The roadmap gives each language its own address once the tools go online (`/outils/` and `/en/tools/`, phase 1b), but no routing exists yet. Until then the language is the first of the browser's preferred languages the tool speaks, English for a visitor whose browser prefers neither, and a link on the line of the wordmark switches to the other language in place: the source image, the kept proposals and the keyboard focus stay, and nothing is stored. We chose this over two pages now, which would lose the visitor's work on every switch since nothing is stored, and over rewriting the address in place, which would anticipate a routing not yet designed. When the addresses exist, the language they name comes before the browser's preference, through the same choice of language.
