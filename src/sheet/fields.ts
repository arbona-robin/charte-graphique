/**
 * The fields of the sheet (#64, docs/adr/0018): the brand guide wears its own primary and secondary as two
 * sheet pages made each of one colour, the cover and the typography page; on a vivid palette, whose background is
 * already its most colourful colour, the typography page and the spacing and corners page, the cover standing on
 * the background (#68). Everything set on a field takes the colour the palette pairs with that role, legible as the
 * palette guarantees.
 */
import type { Palette, PaletteKind } from '../core/brand-guide.ts';
import { labFromRgb, rgbFromHex } from '../core/oklab.ts';

/** The roles a field is made of. */
export type FieldRole = 'primary' | 'secondary';

/** A colour's place in OKLab, from its hexadecimal value. */
function labOf(hex: string) {
  return labFromRgb(...rgbFromHex(hex));
}

/** Which role fields which sheet page; a sheet page left out stands on the background. */
export interface PageFields {
  cover?: FieldRole;
  typography: FieldRole;
  spacingAndCorners?: FieldRole;
}

/**
 * Which role fields which sheet page, given the palette and its kind (undefined for a palette no proposal holds):
 * the cover takes whichever of the primary and the secondary stands farther from the background (OKLab distance),
 * the typography page the other. The rule the author's picks gave for the recto of the business card (19 of the 26
 * reference images, docs/adr/0017), kept for the cover. On a vivid palette the cover stands on the background, more
 * colourful than either, and the spacing and corners page takes the role the cover would have taken, so that every
 * colour of the palette is worn (#68).
 */
export function pageFields(palette: Palette, kind: PaletteKind | undefined): PageFields {
  const background = labOf(palette.background.colour);
  const distance = (role: FieldRole) => {
    const [l, a, b] = labOf(palette[role].colour);
    return Math.hypot(l - background[0], a - background[1], b - background[2]);
  };
  const [farther, other]: [FieldRole, FieldRole] =
    distance('primary') >= distance('secondary') ? ['primary', 'secondary'] : ['secondary', 'primary'];
  return kind === 'vivid' ? { typography: other, spacingAndCorners: farther } : { cover: farther, typography: other };
}

/**
 * The colours of a field: the role's own, and the colour the palette pairs with it for every text and rule set on it.
 * The accent is not used there: it is guaranteed on the background and the text only (docs/adr/0014).
 */
export function fieldColours(palette: Palette, role: FieldRole): { field: string; on: string } {
  return { field: palette[role].colour, on: palette[palette[role].pairedWith].colour };
}

/** Whether the faint mark on a field is drawn in one colour: only where one of its own colours is the field's, where it would vanish. */
export function motifInOneColour(svg: string, field: string): boolean {
  const colours = [...svg.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]{6})"/g)].map(([, hex]) => hex!.toLowerCase());
  return colours.includes(field.toLowerCase());
}
