import type { BrandGuide } from '../core/brand-guide.ts';
import './sheet.css';

/** Draws a brand guide into the sheet. It displays the object and decides nothing. */
export function renderSheet(sheet: HTMLElement, guide: BrandGuide): void {
  const swatch = document.createElement('div');
  swatch.className = 'sheet-swatch';
  swatch.style.backgroundColor = guide.averageColour;

  const value = document.createElement('p');
  value.className = 'sheet-value';
  value.textContent = guide.averageColour;

  sheet.replaceChildren(swatch, value);
  sheet.hidden = false;
}
