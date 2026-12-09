import { expect, it } from 'vitest';
import manifest from '../../reference-set/manifest.json';
import { EXAMPLE_IMAGE } from './example-image.ts';

it('offers as example image the one image the reference set marks as such', () => {
  const marked = manifest.images.filter((image) => 'example' in image && image.example).map(({ file }) => file);

  expect(marked).toEqual([EXAMPLE_IMAGE.file]);
  expect(EXAMPLE_IMAGE.address).toContain(EXAMPLE_IMAGE.file.replace('.jpg', ''));
});
