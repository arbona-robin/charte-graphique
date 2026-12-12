/**
 * The proposals of the palette, typography and mark steps, drawn large as what the visitor
 * chooses (#46). They are the visitor's brand guide, not the Arbona brand: like the sheet,
 * they carry its colours and faces (docs/adr/0001, docs/adr/0011).
 */
import type { Mark, TypeSetting } from '../core/brand-guide.ts';

/** A palette as one wide band of its colours, in the order of the roles: the background, first, the widest. */
export function paletteBand(colours: string[]): HTMLElement {
  const band = document.createElement('span');
  band.className = 'palette-band';
  for (const colour of colours) {
    const part = document.createElement('span');
    part.style.backgroundColor = colour;
    band.append(part);
  }
  return band;
}

/** A typography: the brand name set as a heading in its faces, a line of running text under it. */
export function typeSample(headings: TypeSetting, body: TypeSetting, brandName: string, text: string): HTMLElement {
  const sample = document.createElement('span');
  sample.className = 'type-sample';
  sample.append(setIn(headings, brandName, 'type-sample-heading'), setIn(body, text, 'type-sample-body'));
  return sample;
}

/** A text set as a typography sets one of its uses. The typeface of the page stands in while the file of the family is on its way. */
function setIn(setting: TypeSetting, text: string, className: string): HTMLElement {
  const line = document.createElement('span');
  line.className = className;
  line.textContent = text;
  line.style.fontFamily = `'${setting.family}', ${setting.generic}`;
  line.style.fontWeight = String(setting.weight);
  line.style.letterSpacing = `${setting.tracking}em`;
  line.style.textTransform = setting.uppercase ? 'uppercase' : 'none';
  return line;
}

/** A mark drawn large, on the background of the kept palette, which it is drawn to sit on. */
export function markDrawing(mark: Mark, background: string): HTMLElement {
  const drawing = document.createElement('span');
  drawing.className = 'mark-drawing';
  drawing.style.backgroundColor = background;
  drawing.append(document.importNode(new DOMParser().parseFromString(mark.svg, 'image/svg+xml').documentElement, true));
  return drawing;
}
