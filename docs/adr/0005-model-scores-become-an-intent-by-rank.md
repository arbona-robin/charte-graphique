# The model's scores become an intent by their rank among the reference set

The model that reads the intent gives, on each axis, a raw score: a small difference of similarities with no natural scale. The end-to-end trial (`trials/end-to-end/`) turned the scores of the 26 reference images into an intent in two ways and showed the brand guides of both side by side. Both gave good brand guides; the author chose the one that spreads them most. An image's position on an axis is its rank among the scores of the reference set, from 0 at the first pole to 1 at the second.

For an image the reference set does not hold, the tool places its score among the reference scores, interpolating between the two it falls between, and clamps it to 0 and 1. The reference scores, one per image and axis, ship with the tool; they are recomputed whenever the model, its revision, its quantisation or the phrasings change. The intent of an image so depends on the reference set and on nothing else: never on other visitors' images.

## Considered Options

- **By bounds: the score between the lowest and the highest of the reference set.** Rejected: the positions crowd in the middle. On structured–loose, 16 of the 26 images fell on the edge arrangement, against 8 by rank.
- **By fixed thresholds chosen by hand on each axis.** Not tried: it would be a third set of working values to tune, where the reference set already holds the distribution.
