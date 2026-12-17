import { expect, it } from 'vitest';
import thirdParty from '../THIRD-PARTY.md?raw';

/** The images held in the repository that are not code: the reference set, the palette cases and the trial's. */
const images = Object.keys(
  import.meta.glob([
    '../reference-set/*.{jpg,png}',
    '../checks/palette-cases/*.{jpg,png}',
    '../trials/axis-trial/extra-images/*.{jpg,png}',
  ]),
).map((path) => path.split('/').at(-1)!);

it('names, in THIRD-PARTY.md, every image of the reference set, of the palette cases and of the axis trial', () => {
  // A pattern that no longer finds its folder must not pass for an empty one: there are 43 images on 2026-12-17.
  expect(images.length).toBeGreaterThan(40);
  for (const image of images) expect(thirdParty, image).toContain(`\`${image}\``);
});
