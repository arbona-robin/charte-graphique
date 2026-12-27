# Brand guide generator

A free tool that turns an image and a brand name into a brand guide of six pages, with no account. A small image model reads the image in the visitor's browser, and the image is sent nowhere.

Use it in English at https://arbona.app/en/tools/brand-guide/ or in French at https://arbona.app/outils/charte-graphique/.

An article tells how it was made and why it holds no LLM. Its text is in `src/article/`, in French and in English.

## What it makes

Any image will do, a photo, a painting or a texture. The visitor does not need a logo to start.

The brand guide holds a cover and five pages, for the logo, the palette, the typography, type and spacing, and spacing and corners. It saves as a PDF. The logo also comes as an SVG file, and the colours and sizes as a CSS file of custom properties.

These three brand guides hold the tool's first proposals, untouched.

| Source image | Logo page | Palette page |
| --- | --- | --- |
| <img src="src/explainer/pictures/popova-source.webp" width="160" alt="Painterly Architectonic, by Lyubov Popova: overlapping red, brown, green, blue and black planes on a light grey ground"> | <img src="src/explainer/pictures/popova-logo-en.webp" width="300" alt="logo: three stacked A's, orange and blue, beside the name in pale capitals, on a near-black brown"> | <img src="src/explainer/pictures/popova-palette-en.webp" width="300" alt="palette: beige, orange, blue-grey and bright blue on a near-black brown, with their values and contrasts"> |
| <img src="src/explainer/pictures/minuit-source.webp" width="160" alt="Midnight Sun, by Herman A. Elsberg: a red fabric strewn with pale circles woven in short strokes"> | <img src="src/explainer/pictures/minuit-logo-en.webp" width="300" alt="logo: a pixel M in a frame of dots, beside the name in red capitals, on a near-white background"> | <img src="src/explainer/pictures/minuit-palette-en.webp" width="300" alt="palette: brick red, salmon, pale pink and orange red on a near-white background, with their values and contrasts"> |
| <img src="src/explainer/pictures/mariner-source.webp" width="160" alt="Spacecraft, Mariner 10, Flight Spare: a silver space probe, its panels and long boom spread out, on black"> | <img src="src/explainer/pictures/mariner-logo-en.webp" width="300" alt="logo: an M made of small tilted cream squares, beside the name in bold, on black"> | <img src="src/explainer/pictures/mariner-palette-en.webp" width="300" alt="palette: cream, dark brown, grey-brown and grey on black, with their values and contrasts"> |

Lyubov Popova, _Painterly Architectonic_, 1916, public domain. Herman A. Elsberg, _Midnight Sun_, 1915, CC0 1.0. Boeing Aerospace Company, _Spacecraft, Mariner 10, Flight Spare_, undated, CC0 1.0.

## How it works

The model is the image encoder of TinyCLIP, by Microsoft. It places images and phrases on one map, where things that are alike end up side by side. The tool measures how close the image lands to phrases written for each end of four axes, calm or energetic, classic or modern, structured or loose, organic or geometric.

Rules written by hand then compose the brand guide. They take the colours from the image and correct their lightness to keep text readable, choose among ten free typefaces, and draw marks from the brand name by code. The model ranks the marks by closeness to the image and keeps the closest. For the palette, the typography and the mark, the visitor chooses among proposals.

The phrases are the same for everyone and placed on the map in advance. Only the image is left to place, and the part of the model that reads text was cut away. The file to download went from 24 to 9 MB. The cut file is also published on its own, with how it was cut out and checked, [on Hugging Face](https://huggingface.co/rub-1/TinyCLIP-ViT-8M-16-image-encoder-ONNX).

A large language model often weighs several gigabytes and usually runs on another company's servers, where the image would have to go. A model that does one thing in the browser keeps the image on the visitor's device and needs no server.

The core, `src/core/`, is a pure function from inputs to a brand guide, with no DOM, no randomness and no clock. The same image and name give the same proposals again, though the model's order of the marks can differ a little between browsers (ADR 0009).

The model runs with Transformers.js on the WebAssembly build of ONNX Runtime, in a web worker. WebGPU was tried in Chrome alone and was slower there for this model (ADR 0008).

Everything is served from the site's own origin, and the `Content-Security-Policy` header allows connections to that origin alone. The model, 9 MB, and the engine that runs it, 14.7 MB, download only after the visitor clicks. The example image's brand guide shows before any download, read in advance by the same model (ADR 0007). Once used, the tool works offline through a service worker (ADR 0012). There is no cookie and no tracker.

The site is a Cloudflare Worker of static files, with no code of its own, which keeps hosting free (ADR 0020). The GitHub workflow runs every check on each push and publishes main once they all pass. Decisions and their reasons are in `docs/adr/`, the vocabulary in `GLOSSARY.md`.

## Running it

The workflow pins Node 22.23.4.

```sh
npm ci
npm run dev
```

Vite prints a local address that leads to the French page. The English one is at `/en/tools/brand-guide/`. The article is at `/outils/charte-graphique/faut-il-integrer-un-llm/` and `/en/tools/brand-guide/should-you-integrate-an-llm/`, two static pages made from Markdown by the build (ADR 0022).

- `npm test` runs the unit tests and the tests of the whole page in a simulated browser.
- `npm run typecheck` and `npm run check:format` check types and formatting.
- `npm run check:reference-set` makes brand guides from every image of `reference-set/`, at sixteen extreme intents too, and checks that none fails and every contrast rule holds. It writes `checks/contact-sheet.html` for a review by eye.
- `npm run build` writes the site to `dist/`, whose folders mirror the public addresses.
- `npm run check:site` serves `dist/` with `wrangler dev`, as Cloudflare will, and checks the pages, the article, headers and redirects against the build. Given an address, it checks the site there instead.

## Licences

The code is Robin Arbona's, under the MIT licence in `LICENSE`.

Everything else keeps its own terms, listed in `THIRD-PARTY.md`. The TinyCLIP model is Microsoft's, under the MIT licence. The typefaces are under the SIL Open Font License 1.1. The packages the site serves are under the Apache License 2.0 or the MIT licence. The images of the reference set are in the public domain or under CC0 1.0.
