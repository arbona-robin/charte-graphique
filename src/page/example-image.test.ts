import { expect, it } from 'vitest';
import manifest from '../../reference-set/manifest.json';
import { EXAMPLE_BRAND_NAME } from '../core/brand-guide.ts';
import { EXAMPLE_IMAGE } from './example-image.ts';

it('offers as example image the one image the reference set marks as such', () => {
  const marked = manifest.images.filter((image) => 'example' in image && image.example).map(({ file }) => file);

  expect(marked).toEqual([EXAMPLE_IMAGE.file]);
  expect(EXAMPLE_IMAGE.address).toContain(EXAMPLE_IMAGE.file.replace('.jpg', ''));
});

it('is Lyubov Popova’s “Painterly Architectonic”, under the example brand name its marks were ranked under in advance (#68)', () => {
  expect(EXAMPLE_IMAGE.file).toBe('popova-painterly-architectonic.jpg');
  expect(EXAMPLE_BRAND_NAME).toBe('Arbona Robin');
  expect(EXAMPLE_IMAGE.markOrderFor(EXAMPLE_BRAND_NAME)).toBeDefined();
});
