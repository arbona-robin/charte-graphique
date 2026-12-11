# No brand guide without the model; the example image shows an intent read in advance

The palette can be drawn from the source image without any model, so the tool could show a brand guide at once, at a neutral intent, and let the model refine it. We decided instead that the model is part of every brand guide: for the visitor's own source image, the tool shows a brand guide only once the model has read its intent. Reading the image's character is what the tool is for; a brand guide at a neutral intent would present as the tool's result something no model read, and would hand the visitor a version that skips the very step the tool exists to show.

The visitor first provides the source image; the tool then shows the model's size and waits for a click before downloading it (the consent the arbona.app tools owe their visitors). A model the browser already keeps is used without asking again, since the consent was to the download. A device that cannot load or run the model gets a plain message and no brand guide.

The example image is the exception: its intent was read in advance by the same model, at the same revision and precision, since its scores ship with the tool as part of the reference set (ADR 0005). Its brand guide shows before any download, so a visitor sees what the tool makes before agreeing to fetch the model. The page says that this intent was read in advance; it is never presented as computed on the visitor's device.

## Considered Options

- **A brand guide at once at a neutral intent, refined by the model on request.** Rejected: the tool's result would exist without its reading, and a neutral intent is an intent nobody read.
- **The example image read by the model like any other image.** Rejected: the visitor would have to download the model before seeing a single result.
