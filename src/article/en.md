# should you integrate an LLM into your tool?

I am sometimes asked to integrate an LLM, a large language model, into a business tool. The request makes sense. LLMs bring natural language within reach of the machine, they improve quickly and they can do more or less anything they are asked. Is it the right solution? I cannot say until I know the need. I always start there.

In this article, I walk through that approach on a fictional case, treated as a real request. The tool that comes out of it is real: it is a [brand guide generator](https://arbona.app/en/tools/brand-guide/) that I built. You give it an image and the name of your brand, and it returns a complete brand guide. I start from the need, I break it down into functions and I pick a solution for each one. In the end, the tool contains AI, in the form of a 9 MB model that runs in your browser, and it contains no LLM. I then show what the same work looks like when it is given to an LLM.

## the need

A company sells custom packaging online, boxes, labels and pouches, to small brands that are starting out. It wants more visitors on its website. Its idea is to put a free tool there that generates a brand guide, and it asks me to build it on an LLM.

The request already contains the solution. I go back to the need, and there are two.

The first is the company's. It wants to attract people who are starting a brand, because one day they will order packaging. The tool has to be useful to them and ask nothing in return, neither a sign-up nor a payment.

The second is the visitor's. They have a name, an image they like, and no brand guide yet. They want to see what that image would look like once it has become colours, typefaces and a logo, before they spend a graphic designer's time on it.

A tool that is open on a website receives visitors the company does not know. They come when they want, as many times as they want. The requirements come from that, and there are four of them.

1. **Cost.** The visitor does not pay. The company pays for every brand guide. That cost must not grow with the traffic the company is looking for.
2. **Repeatability.** The visitor has sent their brand guide to a business partner, or copied its colours into their website. If they come back with the same image, they must get the same brand guide.
3. **Verification.** Nobody reviews the brand guide before it reaches the visitor. The tool must have checked what it returns by itself.
4. **Data.** The image belongs to a brand that is not yet launched, and it should not travel.

## the functions

I then break this need down into functions, the things the tool must be able to do. There are five.

1. Grasp the intent of the brand.
2. Take colours from the image.
3. Choose typefaces, sizes and spacings.
4. Draw a logo.
5. Lay everything out.

For each function, I look for the solution that answers it. I start with the solution the company is asking for, the LLM.

## what an LLM costs a tool

An LLM connected to a tool usually runs on the servers of its vendor, the company that sells it, and the tool sends it every request. It can fulfil almost all of these functions. The whole tool could come down to a prompt, the text that tells the LLM what to do. This choice has five trade-offs, which are slower to show than its advantages.

- **Dependency.** The LLM belongs to another company. That company sets its price and changes its model, and your tool follows.
- **Value.** If the LLM does everything, the value of your tool is in the LLM. A competitor who connects the same one gets the same tool.
- **Repeatability.** The same request, made twice, can receive two different answers.
- **Cost.** Every use is paid for, in money and in energy.
- **Data.** What your users give the tool goes to that company's servers.

None of these trade-offs rules out the LLM, and I weigh each one against the need. For a brand guide produced only once, which I would review before handing it over, they weigh little and the LLM is the better fit.

For the company's tool, three of these trade-offs go against the requirements. Every brand guide would cost it money. The same image could give two different brand guides. The visitor's image would go to the LLM's vendor.

The other two affect the company directly. If the LLM's vendor raises its price, the company has to accept it. A competitor can also write the same prompt and get the same tool.

For each function, I look for a solution that avoids these problems.

## four functions out of five are rules

A brand guide is a set of rules that keep a brand's communication consistent, from one page to the next and from one medium to the next. Part of that work is artistic. The rest applies the rules of the graphic designer's trade. A text must stay readable on its background, text sizes follow one another by a ratio, spacings come from a scale.

The last four functions in the list fall under these rules, and rules can be written in code, with no AI at all. Code is a series of instructions that the machine follows to the letter. It [extracts the colours from the pixels](https://github.com/arbona-robin/charte-graphique/blob/main/src/core/extract-colours.ts) of the image, [gives them a role](https://github.com/arbona-robin/charte-graphique/blob/main/src/core/palette.ts), then adjusts their lightness until every pair, a text and its background, stays readable. It chooses the typefaces from ten freely licensed families. It computes the sizes and the spacings. It draws logos from the name of the brand, following [sixteen ways of building a logo](https://github.com/arbona-robin/charte-graphique/blob/main/src/core/marks.ts). It lays out the brand guide.

This code follows its instructions to the letter. With the same image and the same name, it always returns the same brand guide. It also checks every pair of colours, and corrects it if it is not readable enough. Two of the requirements are met, repeatability and verification.

This code is missing one thing. To choose between two typefaces, or between square corners and rounded corners, it needs to know the intent of the brand.

## the function that reads an image

To grasp the intent of the brand, the first function in the list, I could ask the visitor a series of questions. Do they want an identity that is calm or energetic, classic or modern, a layout that is structured or free, shapes that are organic or geometric? Four answers would be enough for the code, and the tool would work with no AI at all.

I chose to ask as little of the visitor as possible. They have already given an image, from which the code takes the palette. A photograph, an artwork or a material also says what a brand wants to be, and I look for the intent in this data they have already provided, without asking them for anything more. The image then has to be read and placed on these four axes. Ordinary code cannot do that, because I know of no rule I could write that says an image is calm. This is the function I give to AI.

AI is wider than LLMs, and it existed long before them. Recommendation algorithms, which suggest the next series for you to watch, are one example. An AI model is a program that has learned its task from examples instead of following written rules. An LLM is a general-purpose model. There are also specialised models, which can do only one thing.

I could have given this one function to an LLM. It would read the image and return four numbers, and the code would do the rest, for far less than a whole brand guide. Two trade-offs would remain in full. The image would still go to the LLM's vendor, and nothing would guarantee the same four numbers on the next run. The company could also host an open LLM itself. The image would stay with the company, but it would have a server to pay for and maintain.

The specialised model I picked is called TinyCLIP and comes from Microsoft. It places images and sentences on the same map, where things that are alike end up side by side. Developers call this map an embedding space.

On this map, I placed sentences that oppose each other, such as "a calm, quiet image" and "an energetic, intense image". Two opposite sentences draw an axis, and an image leans towards the sentence it is closest to.

This closeness says which way the image leans, and does not say by how much. To measure that, I gathered [27 reference images](https://github.com/arbona-robin/charte-graphique/tree/main/reference-set). They are free of rights or drawn for the purpose, and [their sources](https://github.com/arbona-robin/charte-graphique/blob/main/reference-set/manifest.json) are published. The model ranked them on each axis, and the position of the visitor's image is its rank among them.

[image: the 27 reference images placed by the model on two axes]

Once the image is placed on the four axes, the code takes over. An energetic image gets vivid colours and a heavy typeface. A geometric image gets square corners. A modern image gets a single typeface and few sizes. The model is used a second time for the logos. The code draws them, the model places them on the map, and the tool offers the ones closest to the image.

This reading of the image carries two biases. The first comes from the images Microsoft trained the model on. The second comes from me. I chose the 27 images. I wrote the sentences. I labelled fifteen images by hand, and I discarded the sentences that ranked them badly. I picked TinyCLIP because its rankings seemed more accurate to me than those of the other model I tried. Another person would have drawn other axes. These choices are written in the tool, where the company can read them and change them.

The first bias cannot be corrected, and an LLM would have it too. Every model has learned its task from examples and judges by them. Taking an LLM would have changed the examples without removing the bias.

## a specialised model, cut down to the part that is used

Placing an image on four axes is a narrow need, and a specialised model is enough for it. All TinyCLIP can do is hold its map, and it is light enough to fit in one file. The company's website serves it to the visitor as it serves an image, and the model then runs in the visitor's browser, on their own device. The image it reads stays on that device, and one more brand guide costs the company nothing. The last two requirements are met, cost and data. The model's licence, called MIT, allows anyone to use it and modify it freely.

The visitor has to download this file before using it, and I tried to send them as little as possible. The original file weighs 24.3 MB and contains two parts, which developers call encoders. One places images on the map, the other places sentences on it. On the visitor's side, only the image changes. The sentences are mine and they never change. I placed them once, in advance, on my computer, and [their positions are shipped with the tool](https://github.com/arbona-robin/charte-graphique/blob/main/scripts/model/calibrate.mjs).

The part that reads sentences has nothing left to do on the visitor's side. [A script](https://github.com/arbona-robin/charte-graphique/blob/main/scripts/model/cut-image-encoder.py), a small program, removes it without changing anything in the other part. That leaves 9.0 MB, which the visitor downloads once. A second script checks that the cut file reads every reference image exactly as the full file does.

Reading an image takes about 30 milliseconds. I took this measurement only once, on my Mac, in Chrome, and it should be read as an order of magnitude.

This cut is possible only because the need is bounded. If the visitor wrote their own sentences, I would have to send them both parts.

## the same work given to an LLM

I had ruled out the LLM by weighing its trade-offs, without having tried it. I wanted to see what it returns. I took the tool as it is online, and an LLM. I gave them the same image, *Painterly Architectonic* by Lyubov Popova (1916), and the same name, my own, "Arbona Robin". The LLM is Claude Fable, the assistant I develop with. It received the same prompt in two fresh conversations, with no access to the project or to the tool's brand guide. [The prompt](https://github.com/arbona-robin/charte-graphique/blob/main/trials/llm-comparison/PROMPT.md) asks it for the same format as the tool, that is, six pages on the same subjects, with no written copy, laid out in the colours of the brand guide. I ran the tool twice as well. A single image and two runs on each side do not make a study, and I give what follows as an example.

[image: the painting given to the tool and to the LLM]

The two runs of the tool returned the same brand guide. That leaves three brand guides to compare, the tool's and the LLM's two. The LLM's are well made, complete and in the requested format. All three read the image the same way, as a geometric and energetic composition, and all have square corners. The tool offers the visitor several palettes. I kept the light one, the closest to the LLM's, so that the brand guides can be compared.

[image: the tool's brand guide and the LLM's two brand guides, page by page]

The three brand guides open as PDFs: [the tool's](charte-outil.pdf), [the LLM's first](charte-llm-1.pdf) and [its second](charte-llm-2.pdf). They are in French, because the trial was run in French.

Quality is a matter of taste. The LLM's brand guides follow the painting more closely, with its flat areas of colour on the cover and its light background. I prefer the tool's, which is bolder. I compare them on what can be measured, the four requirements.

**Repeatability.** The two runs of the tool returned six pages that are identical to the pixel. The LLM's two brand guides look very much alike. They have the same typefaces, Archivo and IBM Plex Sans, the same sizes, the same spacing scale and the same colours in the same roles. The rest differs. The logo is an "AR" monogram in both, with a black A in the first and a red A in the second. The cover is not composed the same way, and the headings are black in one, red in the other. Each colour in a brand guide is written as a code, and none of the five codes is the same from one brand guide to the other. The red is `#C4250A` in one and `#C42A0C` in the other, the background `#E9E5DC` and `#EDE8DC`. This gap does no harm for a brand guide made once. It matters for a tool that must return tomorrow what it returned yesterday.

**Verification.** This is about contrast, the number that measures whether a text stands out enough from its background to be read. The higher it is, the more readable the text, and the web accessibility rules ask for at least 4.5 for body text. In the tool's brand guide, the text on the background is at 12.82 and the main colour, on that same background, at 4.69. The LLM read its colours by eye and worked out its contrasts by hand. I recalculated them, and they are correct in both brand guides. It also darkened its red and its green, both times, to get past 4.5. On this image, the trial does not separate the tool from the LLM. One difference remains. The tool always corrects, because that is written in its code. The LLM did it both times, and nothing obliges it to do so the next time.

**Cost.** For each brand guide, the LLM wrote about 13,000 tokens, the unit it is billed in, in about two minutes. At the public price of its API, about 40 euros per million tokens written, that comes to roughly 50 cents per brand guide, not counting what it reads. A thousand brand guides cost about 500 euros, and ten thousand cost ten times more. Building the tool represents between 1,000 and 2,000 euros of work. After that, one more brand guide costs nothing. The version built on an LLM takes 500 to 1,000 euros of integration, for the interface and the connection, and is then paid for by use. I have no energy figure to give, because I cannot measure from my side what a request to an LLM consumes.

**Data.** The tool sends nothing. The LLM receives the image on its vendor's servers.

I summarise the trial below.

|                     | the tool                                       | the LLM                                                  |
| ------------------- | ---------------------------------------------- | -------------------------------------------------------- |
| what it returns     | a six-page brand guide                         | a six-page brand guide, in the imposed format            |
| two runs            | two identical brand guides                     | two very close brand guides, no colour code in common    |
| the contrasts       | corrected up to the threshold, by construction | corrected up to the threshold in this trial              |
| what is sent        | nothing                                        | the image, to the LLM's vendor                           |
| the cost per brand guide | nothing, after 9.0 MB downloaded once     | about 50 cents and about two minutes                     |
| the cost to build   | between 1,000 and 2,000 euros, once            | 500 to 1,000 euros of integration                        |

The LLM can do this work. Its two brand guides look alike without being the same, and the repeatability that the requirements ask for is missing.

## what I tell the company

I propose the tool without an LLM, and I go back over the five trade-offs with the company.

- **Dependency.** The model is a file under the MIT licence that the company's website serves itself. Nobody can change its price or replace it on the company's behalf.
- **Value.** I chose to publish the code of my tool, and a competitor can copy it. The value is in the settings, that is, the axes, the reference images and the rules. The company adapts them to its customers.
- **Repeatability.** The same image and the same name return the same brand guide.
- **Cost.** The company pays for the build once. One more brand guide costs it nothing, and it can let the traffic it is looking for come without watching a bill.
- **Data.** The visitor's image does not leave their browser.

The company gives up the one thing an LLM can do in addition, which is to write. If it wants a statement of intent or usage rules written into the brand guide, I will weigh an LLM for that one function.

I also tell the company what the brand guide returned by the tool is worth. It serves the visitor at the start of a project, to understand which direction to take before they spend a graphic designer's time on it. I treat it as a base to work from.

This case is that of a public, free tool. For an internal business tool, the weighing changes. Its users are known and they review what they receive. Every use costs money, but it saves them time. You still have to look at what data they give the tool, and which vendor it depends on. The approach is the same, and its conclusion may be the LLM.

The [brand guide generator](https://arbona.app/en/tools/brand-guide/) is online, free and with no sign-up. If you are asking yourself the question for your own tool, [let's talk](https://arbona.app/#contact).

## credits

- **The model.** TinyCLIP ViT-8M/16 Text-3M YFCC-15M, by Kan Wu, Houwen Peng, Zhenghong Zhou, Bin Xiao, Mengchen Liu, Lu Yuan, Hong Xuan, Michael Valenzuela, Xi (Stephen) Chen, Xinggang Wang, Hongyang Chao and Han Hu (Microsoft), under the MIT licence. Its authors describe it in *TinyCLIP: CLIP Distillation via Affinity Mimicking and Weight Inheritance* (ICCV 2023) and [publish it with its code](https://github.com/wkcn/TinyCLIP).
- **The model file.** The [export in ONNX format](https://huggingface.co/onnx-community/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX) published by `onnx-community` on Hugging Face.
- **The cut.** The `extract_model` function of the `onnx` library, called by [the cutting script](https://github.com/arbona-robin/charte-graphique/blob/main/scripts/model/cut-image-encoder.py).
- **The engine.** Transformers.js, by Hugging Face, runs the model in the browser.
- **The reference images.** 27 images, of which 4 are in the public domain and 23 are under the CC0 licence. They come from the Metropolitan Museum of Art, the museums of the Smithsonian Institution, Wikimedia Commons and Flickr, and five were drawn for the tool. [Each image has its source and its licence](https://github.com/arbona-robin/charte-graphique/blob/main/reference-set/manifest.json).
- **The image of the trial.** *Painterly Architectonic*, Lyubov Popova, 1916, public domain, [on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Painterly_Architectonic_-_Lyubov_Popova.jpg).
- **The typefaces.** Ten families under the SIL Open Font License 1.1, served from Fontsource. They are Atkinson Hyperlegible Next, Bricolage Grotesque, EB Garamond, Fraunces, Inter, Jost, Libre Franklin, Literata, Nunito and Space Grotesk.

The [full list](https://github.com/arbona-robin/charte-graphique/blob/main/THIRD-PARTY.md) is in the tool's repository.
