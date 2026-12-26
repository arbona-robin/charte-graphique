# Third-party material

What this repository holds or the site serves that is not the author's, each under its own terms. Everything else is the author's, under the MIT licence in `LICENSE`. The built site carries the licence texts of what it serves in `licences.txt`, at its root, written by the build (`src/build/licences.ts`).

Facts below were read on 2026-12-17 in `node_modules` as installed by `package-lock.json`, or at the source named. What comes from a manifest of this repository is said to.

## The model

`public/models/tinyclip-vision/`: the image encoder of TinyCLIP ViT-8M/16 Text-3M YFCC-15M, by Microsoft, under the MIT licence, "Copyright (c) Microsoft Corporation." Its `LICENSE` and `ATTRIBUTION.md`, in that folder and served beside it, say where it comes from and how it was cut out of the published file.

## The typefaces

The ten families of the typeface selection are served from the npm packages `@fontsource-variable/<family>` 5.3.1, under the SIL Open Font License 1.1, whose text is each package's `LICENSE`. Their copyright lines, from those files:

| Package | Copyright |
|---|---|
| `@fontsource-variable/atkinson-hyperlegible-next` | Copyright 2020-2024 The Atkinson Hyperlegible Next Project Authors (https://github.com/googlefonts/atkinson-hyperlegible-next) |
| `@fontsource-variable/bricolage-grotesque` | Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage) |
| `@fontsource-variable/eb-garamond` | Copyright 2017 The EB Garamond Project Authors (https://github.com/octaviopardo/EBGaramond12) |
| `@fontsource-variable/fraunces` | Copyright 2020 The Fraunces Project Authors (github.com/undercasetype/Fraunces) |
| `@fontsource-variable/inter` | Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) |
| `@fontsource-variable/jost` | Copyright 2020 The Jost Project Authors (https://github.com/indestructible-type/Jost) |
| `@fontsource-variable/libre-franklin` | Copyright 2020 The Libre Franklin Project Authors (https://github.com/googlefonts/Libre-Franklin) |
| `@fontsource-variable/literata` | Copyright 2017 The Literata Project Authors (https://github.com/googlefonts/literata) |
| `@fontsource-variable/nunito` | Copyright 2014 The Nunito Project Authors (https://github.com/googlefonts/nunito) |
| `@fontsource-variable/space-grotesk` | Copyright 2020 The Space Grotesk Project Authors (https://github.com/floriankarsten/space-grotesk) |

## The code the site serves

npm packages, not held in the repository, whose code the build puts in the site. The list is the one the build derives for `licences.txt`; the tools that only build or check the site (Vite, TypeScript, Vitest, Prettier, sharp, happy-dom, marked) are not served and not listed.

| Package | Version | Licence | Copyright, from its licence text |
|---|---|---|---|
| `@huggingface/transformers` | 4.3.2 | Apache-2.0 | none in its `LICENSE` |
| `@huggingface/tokenizers`, inlined in the published file of `@huggingface/transformers` | 0.2.0 | Apache-2.0 | none in its `LICENSE` |
| `@huggingface/jinja`, inlined likewise | 0.5.10 | MIT | Copyright (c) 2023 Hugging Face (read in 0.5.13, as installed) |
| `onnxruntime-web`, the runtime | 1.31.0-dev.20260914-8d85527a0 | MIT | Copyright (c) Microsoft Corporation |
| `onnxruntime-common` | 1.30.0 | MIT | Copyright (c) Microsoft Corporation |
| `fontkit` | 3.0.0 | MIT | Copyright (c) 2014-present Devon Govett |
| `restructure`, used by fontkit | 3.0.2 | MIT | Copyright (c) 2015-present Devon Govett |
| `unicode-properties`, used by fontkit | 2.0.2 | MIT | Copyright 2018 (no holder named) |
| `unicode-trie`, used by fontkit | 3.0.0 | MIT | Copyright 2018 (no holder named) |
| `fflate`, used by fontkit | 0.8.4 | MIT | Copyright (c) 2026 Arjun Barrett |
| `brotli`, used by fontkit | 2.2.0 | MIT, as its `package.json` names it | none: it publishes no licence text. Its decoder, the part served, is "Copyright 2013 Google Inc.", under the Apache License 2.0 |

The `onnxruntime` packages publish no licence text: `third-party-licences/onnxruntime.LICENSE` is the one of github.com/microsoft/onnxruntime at the commit the runtime was built from. Its WebAssembly file holds code of other projects, whose notices are in that repository's `ThirdPartyNotices.txt` at commit `8d85527a010e294a26b274749f74294b2a32cec5`, linked from `licences.txt` and not copied. `third-party-licences/README.md` says where each kept text comes from.

## The reference set

`reference-set/`: the images every brand guide is checked against. From `reference-set/manifest.json`, which says, in its `rights` field, where each licence was read and on what date. One of them, `popova-painterly-architectonic.jpg`, is served by the site as its example image.

The site also serves pictures of three of them in its explainer (#72), in `src/explainer/pictures/`, made by `scripts/explainer-pictures/make.ts`: a reduced copy of `popova-painterly-architectonic.jpg` (public domain), `elsberg-midnight-sun.jpg` and `mariner-10-spacecraft.jpg` (CC0 1.0), and pictures of the brand guides made from them, the link previews among them. The explainer credits each image to its maker, as the table below gives it.

The article (#75) shows all 27: the site serves a square thumbnail of each, `reference-*.webp` in `src/article/pictures/`, made by `scripts/article-pictures/make.ts`, with its title and maker as its alternative text, and the reduced copy of `popova-painterly-architectonic.jpg` of the explainer, credited in its caption.

| File | Title | Maker | Date | Licence | Source |
|---|---|---|---|---|---|
| `medici-ewer.jpg` | Ewer (Brocca) | Medici Porcelain Manufactory | ca. 1575-87 | Public domain | https://www.metmuseum.org/art/collection/search/194432 |
| `saint-gaudens-victory.jpg` | Victory | Augustus Saint-Gaudens | 1892-1903, cast 1914 or after | Public domain | https://www.metmuseum.org/art/collection/search/12019 |
| `chase-at-the-seaside.jpg` | At the Seaside | William Merritt Chase | ca. 1892 | Public domain | https://www.metmuseum.org/art/collection/search/10464 |
| `winnipeg-tower.jpg` | 360 Main tower in Winnipeg, Manitoba | Wikimedia Commons user Ccyyrree | 2012 | CC0 1.0 | https://commons.wikimedia.org/wiki/File:360_Main_tower_in_Winnipeg,_Manitoba_with_Artis_branding.jpg |
| `kathmandu-street.jpg` | Blue glass and steel tower, downtown Kathmandu, Nepal | Flickr user wonderlane | not given | CC0 1.0 | https://www.flickr.com/photos/wonderlane/5500899513 |
| `kathmandu-street-greyscale.jpg` | Blue glass and steel tower, downtown Kathmandu, Nepal, in greyscale | Derived here from kathmandu-street.jpg | 2026 | CC0 1.0 | https://www.flickr.com/photos/wonderlane/5500899513 |
| `wikimedia-misprint-effect.png` | Wikimedia Brand Guidelines - Misprint effect | Wikimedia Foundation, after Jasmina El Bouamraoui and Karabo Poppy Moletsane | 2025 | CC0 1.0 | https://commons.wikimedia.org/wiki/File:Wikimedia_Brand_Guidelines_%E2%80%94_Misprint_effect.svg |
| `croquet-caddy.jpg` | Kourt King croquet game set caddy from Rock Rest Tourist Home | Indiana Handle Company | mid 20th century | CC0 1.0 | https://nmaahc.si.edu/object/nmaahc_2011.12.32.1 |
| `myers-italians-in-jefferson-park.jpg` | Italians in Jefferson Park | Jerome Myers | 1934 | CC0 1.0 | https://americanart.si.edu/artwork/italians-jefferson-park-18152 |
| `phenakistoscope-disc.jpg` | Phenakistoscope Disc with Geometric Shapes | Josef Bermann | ca. 1840 | CC0 1.0 | https://collection.cooperhewitt.org/view/objects/asitem/id/97520 |
| `blackstone-figure-toy.jpg` | Figure Toy | Harriet Blackstone | 1922 | CC0 1.0 | https://collection.cooperhewitt.org/view/objects/asitem/id/141062 |
| `flag-one-hundred-years.jpg` | The Flag That Waved One Hundred Years | E.P. & L. Restein; D. C. Fabronius; National Chromo Company | 1876 | CC0 1.0 | https://n2t.net/ark:/65665/ng49ca746a2-dcc6-704b-e053-15f76fa0b4fa |
| `cox-classical-statue-sketch.jpg` | Sketchbook Page: Classical Statue | Kenyon Cox | 1883 | CC0 1.0 | https://collection.cooperhewitt.org/view/objects/asitem/id/181957 |
| `church-cotopaxi.jpg` | Cotopaxi | Frederic Edwin Church | 1855 | CC0 1.0 | https://americanart.si.edu/collections/search/artwork/?id=4807 |
| `mariner-10-spacecraft.jpg` | Spacecraft, Mariner 10, Flight Spare | Boeing Aerospace Company | not given | CC0 1.0 | http://n2t.net/ark:/65665/nv9ed15a631-e765-48d2-8456-b21bb3ea9fc5 |
| `maurer-two-women.jpg` | Two Women | Alfred H. Maurer | ca. 1926 | CC0 1.0 | https://americanart.si.edu/collections/search/artwork/?id=16510 |
| `duncanson-romantic-landscape.jpg` | Romantic Landscape | Robert S. Duncanson | 1871 | CC0 1.0 | https://americanart.si.edu/collections/search/artwork/?id=7610 |
| `platt-cornish-landscape.jpg` | Cornish Landscape | Charles A. Platt | 1919 | CC0 1.0 | https://americanart.si.edu/collections/search/artwork/?id=114208 |
| `dougherty-sun-and-storm.jpg` | Sun and Storm | Paul Dougherty | ca. 1907 | CC0 1.0 | https://americanart.si.edu/collections/search/artwork/?id=6977 |
| `elsberg-midnight-sun.jpg` | Midnight Sun | Herman A. Elsberg | 1915 | CC0 1.0 | https://collection.cooperhewitt.org/view/objects/asitem/id/60679 |
| `dove-sun.jpg` | Sun | Arthur Dove | 1943 | CC0 1.0 | https://americanart.si.edu/collections/search/artwork/?id=31978 |
| `popova-painterly-architectonic.jpg` | Painterly Architectonic | Lyubov Popova | 1916 | Public domain | https://commons.wikimedia.org/wiki/File:Painterly_Architectonic_-_Lyubov_Popova.jpg |
| `synthetic-flat-mark-transparent.png` | Flat mark on a transparent ground | This repository | 2026 | CC0 1.0 | `scripts/make-synthetic-references.mjs` |
| `synthetic-nearly-white.png` | Nearly white page | This repository | 2026 | CC0 1.0 | `scripts/make-synthetic-references.mjs` |
| `synthetic-vivid-bands.png` | Vivid bands | This repository | 2026 | CC0 1.0 | `scripts/make-synthetic-references.mjs` |
| `synthetic-smooth-gradient.png` | Smooth gradient | This repository | 2026 | CC0 1.0 | `scripts/make-synthetic-references.mjs` |
| `synthetic-two-hues-one-lightness.png` | Two hues of one lightness | This repository | 2026 | CC0 1.0 | `scripts/make-synthetic-references.mjs` |

The synthetic images were drawn for this repository by `scripts/make-synthetic-references.mjs`; the manifest releases them under CC0 1.0.

## The palette case

`synthetic-yellow-corridor-red-end.png`, in `checks/palette-cases/`: the author's, drawn by `scripts/make-palette-cases.mjs`, under the repository's licence (MIT), as `checks/palette-cases/manifest.json` says.

## The images of the axis trial

`trials/axis-trial/extra-images/`: images added to the second trial of the structured–loose axis. From `trials/axis-trial/extra-images/manifest.json`, which says the museum images come from the Cleveland Museum of Art Open Access API. The synthetic ones are the author's, drawn by `trials/axis-trial/make-extra-images.mjs`, under the repository's licence (MIT).

| File | Title | Maker | Date | Licence | Source |
|---|---|---|---|---|---|
| `quilt-1880.jpg` | Quilt | not given | c. 1880 (?) | CC0 | https://openaccess-cdn.clevelandart.org/1975.1016/1975.1016_web.jpg |
| `wakker-sampler.jpg` | Sampler | Anna Wakker | 1882 | CC0 | https://openaccess-cdn.clevelandart.org/1943.98/1943.98_web.jpg |
| `long-sampler-1780.jpg` | Long Sampler | not given | 1780 | CC0 | https://openaccess-cdn.clevelandart.org/1942.500/1942.500_web.jpg |
| `prayer-niche.jpg` | Prayer Niche (Mihrab) | not given | c. 1500s or mid-1900s | CC0 | https://openaccess-cdn.clevelandart.org/1962.23/1962.23_web.jpg |
| `synthetic-grid-of-squares.png` | Grid of squares | The author | not given | MIT (the repository's licence) | `trials/axis-trial/make-extra-images.mjs` |
| `synthetic-aligned-bars.png` | Bars aligned on a margin | The author | not given | MIT (the repository's licence) | `trials/axis-trial/make-extra-images.mjs` |
| `synthetic-symmetric-rows.png` | Symmetric rows of discs | The author | not given | MIT (the repository's licence) | `trials/axis-trial/make-extra-images.mjs` |
| `degas-sheet-of-studies.jpg` | Sheet of Studies and Sketches | Edgar Degas | 1858 | CC0 | https://openaccess-cdn.clevelandart.org/1951.430/1951.430_web.jpg |
| `gericault-sheet-of-sketches.jpg` | Sheet of Sketches (recto and verso) | Théodore Géricault | 1819 | CC0 | https://openaccess-cdn.clevelandart.org/1964.28/1964.28_web.jpg |
| `schwitters-little-dance.jpg` | Little Dance | Kurt Schwitters | 1920 | CC0 | https://openaccess-cdn.clevelandart.org/1963.1/1963.1_web.jpg |
| `sesshu-splashed-ink.jpg` | Haboku, Splashed Ink Landscape | Sesshū Tōyō | 1400s–early 1500s | CC0 | https://openaccess-cdn.clevelandart.org/1955.43/1955.43_web.jpg |
| `joiner-crazy-quilt.jpg` | Crazy Quilt | Louisa Joiner | c. 1887–1900 | CC0 | https://openaccess-cdn.clevelandart.org/2000.63/2000.63_web.jpg |
| `synthetic-scattered-shapes.png` | Scattered shapes | The author | not given | MIT (the repository's licence) | `trials/axis-trial/make-extra-images.mjs` |
| `synthetic-tumbled-squares.png` | Tumbled squares | The author | not given | MIT (the repository's licence) | `trials/axis-trial/make-extra-images.mjs` |
| `synthetic-off-centre-cluster.png` | Off-centre cluster | The author | not given | MIT (the repository's licence) | `trials/axis-trial/make-extra-images.mjs` |

## The LLM comparison trial

`trials/llm-comparison/outputs/`: the brand guides of the trial of 2026-12-26 (`trials/llm-comparison/REPORT.md`). `llm-run-1.html` and `llm-run-2.html` are the output of Claude Fable 5.2 as it wrote them, and their PDFs are those pages printed. The PDFs embed subsets of the typefaces their pages use: Space Grotesk in the tool's (see "The typefaces"), and Archivo and IBM Plex Sans in the LLM's, loaded from Google Fonts when the pages were printed. The LLM's pages say both are under the SIL Open Font License; that was not checked against the font files.

The site serves three of these PDFs beside the French article (#75), under other names: `tool.pdf` as `charte-outil.pdf`, `llm-run-1.pdf` as `charte-llm-1.pdf` and `llm-run-2.pdf` as `charte-llm-2.pdf`. It also serves pictures of their eighteen pages, `tool-*.webp`, `llm-run-1-*.webp` and `llm-run-2-*.webp` in `src/article/pictures/`, made by `scripts/article-pictures/make.ts`.

## Agent instructions

`docs/agents/domain.md`, `docs/agents/issue-tracker.md` and `docs/agents/triage-labels.md` are copies of the templates of the `setup-matt-pocock-skills` skill, in the plugin `mattpocock-skills` 1.3.1, from https://github.com/mattpocock/skills, under this licence:

```
MIT License

Copyright (c) 2026 Matt Pocock

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Brand files

`src/brand/` is copied from the author's portfolio (`src/brand/SOURCE.json` names the commit): the author's, not a third party's.
