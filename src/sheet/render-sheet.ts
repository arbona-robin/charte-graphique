import type { BrandGuide } from '../core/brand-guide.ts';
import './sheet.css';

/** Draws a brand guide into the sheet. It displays the object and decides nothing. */
export function renderSheet(sheet: HTMLElement, guide: BrandGuide): void {
  const colours = document.createElement('ul');
  colours.className = 'sheet-colours';
  colours.append(...guide.extractedColours.map(colourItem));

  sheet.replaceChildren(colours);
  sheet.hidden = false;
}

/** One colour: a chip of it, and its value in a form the visitor can copy. */
function colourItem(colour: string): HTMLElement {
  const chip = document.createElement('div');
  chip.className = 'sheet-colour-chip';
  chip.style.backgroundColor = colour;

  const value = document.createElement('code');
  value.className = 'sheet-colour-value';
  value.textContent = colour;

  const item = document.createElement('li');
  item.append(chip, value);
  return item;
}
