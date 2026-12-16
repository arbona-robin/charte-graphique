/**
 * The fields of the sheet (#64, docs/adr/0018): the brand guide wears its own primary and secondary as two
 * sheet pages made each of one colour, the cover and the typography page. Everything set on a field takes the
 * colour the palette pairs with that role, legible as the palette guarantees.
 */
import type { Palette } from '../core/brand-guide.ts';
import { labFromRgb } from '../core/oklab.ts';

/** The roles a field is made of. */
export type FieldRole = 'primary' | 'secondary';

/** A colour's place in OKLab, from its hexadecimal value. */
function labOf(hex: string) {
  return labFromRgb(...([1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number]));
}

/**
 * Which role fields which sheet page: the cover takes whichever of the primary and the secondary stands farther
 * from the background (OKLab distance), the typography page the other. The rule the author's picks gave for the
 * recto of the business card (19 of the 26 reference images, docs/adr/0017), kept for the cover.
 */
export function pageFields(palette: Palette): { cover: FieldRole; typography: FieldRole } {
  const background = labOf(palette.background.colour);
  const distance = (role: FieldRole) => {
    const [l, a, b] = labOf(palette[role].colour);
    return Math.hypot(l - background[0], a - background[1], b - background[2]);
  };
  return distance('primary') >= distance('secondary') ? { cover: 'primary', typography: 'secondary' } : { cover: 'secondary', typography: 'primary' };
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
