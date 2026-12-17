/**
 * A mark as an element of the page. A mark is an SVG document of its own, the one the logo export holds: it is read
 * as such, never as markup of the page. Some marks are cut by a frame they name by an id, which every copy of the same
 * mark shares, where an id is the page's: printed, with the steps hidden, a copy named the frame of another that was
 * not drawn, and lost its cut (#68). Each copy so takes ids of its own.
 */

/** How many marks have been drawn in the page. */
let drawings = 0;

/** The element of a mark's SVG, its ids and what names them its own. */
export function markElement(svg: string): SVGSVGElement {
  const mark = document.importNode(
    new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement,
    true,
  ) as unknown as SVGSVGElement;
  const copy = `-${++drawings}`;
  for (const cut of mark.querySelectorAll('[clip-path]'))
    cut.setAttribute('clip-path', cut.getAttribute('clip-path')!.replace(/^url\(#(.+)\)$/, `url(#$1${copy})`));
  for (const named of mark.querySelectorAll('[id]')) named.id += copy;
  return mark;
}
