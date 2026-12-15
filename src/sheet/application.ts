/**
 * The rules of the application page (#61, docs/adr/0016): how the values of a brand guide fill its fixed
 * composition, the top of a website. Each was drawn from the author's verdicts on the 26 reference images,
 * and none adds anything the brand guide does not hold.
 */
import type { Palette, TypeScale, TypeSize } from '../core/brand-guide.ts';
import type { Hierarchy } from '../core/typography.ts';
import { sizesUpTheScale } from './cover-title.ts';

/**
 * A filled button: the primary when the palette pairs it with the background, its label in the background
 * colour, as legible as the pair; a primary paired with the text is too pale to stand on the background,
 * and the text colour fills the button instead.
 */
export function filledButton(palette: Palette): { fill: string; label: string } {
  const fill = palette.primary.pairedWith === 'background' ? palette.primary.colour : palette.text.colour;
  return { fill, label: palette.background.colour };
}

/** An outlined button, outline and label of one colour: the secondary when it is paired with the background, the text colour otherwise. */
export function outlinedButton(palette: Palette): string {
  return palette.secondary.pairedWith === 'background' ? palette.secondary.colour : palette.text.colour;
}

/** The size of the title of the page: the largest size up the type scale, by its own ratio, within a bound. */
export function titleSizeInUse(scale: TypeScale, bound: number): number {
  const largest = scale.sizes.at(-1)!.size;
  return sizesUpTheScale(largest, scale.ratio, Math.max(bound, largest)).at(-1)!;
}

/**
 * The size of the title of the card: the first size of the scale between running text and the title. A scale
 * that holds none, running text and the title alone, leaves the card's title at the size of running text: set
 * in the headings' own case, tracking and weight, it stands apart by them, never at the size of the page's title.
 */
export function cardTitleSize(scale: TypeScale): TypeSize {
  const body = scale.sizes.find((size) => size.name === 'body')!;
  const between = scale.sizes.find((size) => size.size > body.size && !['caption', 'title', 'display'].includes(size.name));
  return between ?? body;
}

/** Labels, in the setting of the headings at the size of captions, only where the brand guide sets its levels apart by case and tracking. */
export function withLabels(hierarchy: Hierarchy): boolean {
  return hierarchy === 'case-and-tracking';
}
