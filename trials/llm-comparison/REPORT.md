# The same brand guide asked of an LLM

Trial of 2026-12-26, for the making-of article (#75). It shows, on one image, what an LLM returns for the work the tool does, and how far two runs of each differ. One image and two runs on each side: an example, not a study.

## What was run

- **Image and name:** `reference-set/popova-painterly-architectonic.jpg` under "Arbona Robin", the tool's own example.
- **The LLM:** Claude Fable (`claude-fable-5-2`), as a subagent of Claude Code, twice, each in a new conversation, with the prompt in `PROMPT.md`. Each run's folder held the image and nothing else; the prompt forbids reading anything else, the web and commands. The LLM was never shown a brand guide made by the tool: it knows the six pages from the prompt's words only.
- **The tool:** the brand guide of the same image and name, drawn twice by the real renderer through `render.html` here (a copy of `scripts/explainer-pictures/`, plus the palette proposal kept) on Vite's development server, with the intent of `src/model/calibration.json` and the order of the marks read in advance. The second palette proposal, the light one, is kept (`?palette=1`): the author chose it as the closest to the LLM's palettes, so that the guides compare. `outputs/tool-first-palette.pdf` is the same guide with the first proposal, the dark one.
- **PDFs:** every page printed by headless Google Chrome (`--print-to-pdf`, no header or footer). The LLM's HTML loads its typefaces from Google Fonts at print time.

## What was measured

| | tool | LLM, run 1 | LLM, run 2 |
|---|---|---|---|
| pages | 6 | 6 | 6 |
| background | `#fee2cf` | `#E9E5DC` | `#EDE8DC` |
| text | `#361a20` | `#14111A` | `#15131A` |
| primary | `#bf2f00` | `#C4250A` | `#C42A0C` |
| secondary | `#4f5f72` | `#1A1FB5` | `#1A2BB5` |
| accent | `#0c009e` | `#1C6E42` | `#1B6E42` |
| contrast of text, primary, secondary, accent with their pair, recomputed | not recomputed | 14.85, 4.62, 8.76, 4.97 | 15.07, 4.66, 8.35, 5.12 |
| contrasts as the guide states them | 12.82, 4.69, 5.29, 11.25 | 14.9, 4.6, 8.8, 5.0 | 15.1, 4.7, 8.4, 5.1 |
| typefaces | Space Grotesk | Archivo, IBM Plex Sans | Archivo, IBM Plex Sans |
| title, section title, body (px) | 53, 35, 16 | 36, 24, 16 | 36, 24, 16 |
| spacing scale (px) | 4, 8, 12, 24, 48 | 4, 8, 16, 32, 64 | 4, 8, 16, 32, 64 |
| corner radius | 0 | 0 | 0 |
| mark | stacked "A" | "AR", black A | "AR", red A |
| tokens, as the harness reports them for the subagent | none | 61,412 | 59,695 |
| tokens written by the model, summed from the run's log | none | 14,271 | 12,536 |
| tokens read, same source: new, cache writes, cache reads | none | 4, 34,134, 52,288 | 4, 34,152, 52,306 |
| duration, same source | not measured | 129 s | 114 s |

- **The tool's two runs:** the two PDFs differ by their creation date only; their six pages, rendered at 60 dpi, are identical pixel for pixel.
- **The LLM's two runs:** same typefaces, sizes, spacing scale and roles; none of the five colour codes is the same; the mark, the cover and where each colour is used differ.
- **Contrast:** recomputed here with the WCAG relative-luminance formula. Both runs say they read the colours by eye and computed the contrasts by hand; both darkened their red and their green to pass 4.5.

## Two earlier prompts, same day and before

- **2026-12-25, free format** ("une charte graphique complète" in one HTML page): two long pages with a written intent and usage rules, different palettes, typefaces and monograms; about 58,000 tokens and a little under two minutes each. Outputs not kept in the repository.
- **2026-12-26, six pages, without the paragraph on the palette in use:** two guides of six pages with different typefaces (Jost and Inter; Archivo and Work Sans), secondary colours (a blue; a brown) and marks ("AR"; "A"). One run darkened its red to 4.54; the other kept a red at 3.75 and said so. 58,114 and 55,512 tokens, 104 s and 85 s. Outputs not kept in the repository.

Each constraint added to the prompt brought the two runs closer. With two runs per prompt, the trial cannot tell cause from chance.

## Limits

- The tool's PDF is printed from the repository's render page, not exported by hand from the site.
- Token counts come from the harness: what the model read includes Claude Code's own instructions, which a product calling the API would not send. Only the tokens written are used for a price: at the public price of Claude Fable 5.2 read on 2026-12-26 (https://platform.claude.com/docs/en/about-claude/pricing: 40 USD per million output tokens, 8 USD per million input tokens), 12,536 to 14,271 tokens written cost 0.50 to 0.57 USD a guide.
- The costs of building in the article, 1,000 to 2,000 euros for the tool and 500 to 1,000 euros to integrate an LLM (interface, connection), are the author's estimates, not measures. The article gives the LLM's price in euros, one euro for one dollar, as an order of magnitude.
- No energy figure: none can be measured from here.
