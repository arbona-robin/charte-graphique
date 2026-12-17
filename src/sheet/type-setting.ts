/**
 * Setting text as a typography of the brand guide sets one of its uses, wherever the page shows it: in the sheet and
 * in the proposals of the typography step.
 */
import type { TypeSetting } from '../core/brand-guide.ts';

/** Sets an element's text in a type setting: family, weight, case and tracking. */
export function setType<Target extends HTMLElement>(
  target: Target,
  { family, generic, weight, uppercase, tracking }: TypeSetting,
): Target {
  // The generic family only shows while the file of the family is on its way.
  target.style.fontFamily = `'${family}', ${generic}`;
  target.style.fontWeight = String(weight);
  target.style.textTransform = uppercase ? 'uppercase' : 'none';
  target.style.letterSpacing = `${tracking}em`;
  return target;
}
