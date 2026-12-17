/**
 * The drawing of the corner radius on the spacing and corners page (#68): the top-right corner of a surface, a band of
 * the accent whose outer edge is the true arc, enlarged by a whole factor so that the whole circle of the radius holds
 * in the drawing. The construction stands in front of the band: the circle set slightly inside its outer edge, its
 * centre, one radius on the diagonal and the radius noted. A square corner has a right-angle mark and "90°" in place of
 * the circle.
 */

/** The namespace of the drawing. */
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** The side of the square the drawing holds, in CSS pixels: the whole circle of the radius, enlarged, holds in it. */
const SIDE = 380;
/** How thick the band of the accent is, in CSS pixels. Working value, the prototype's the author chose (#68). */
const BAND = 36;
/** How far inside the band's outer edge the circle is drawn, beyond its own half line, in CSS pixels: so that it does not lie on the edge. Working value (#68). */
const INSET = 6;
/** How thick the circle, and the radius or the right-angle mark, are drawn, in CSS pixels. Working values (#68). */
const CIRCLE_LINE = 2;
const RADIUS_LINE = 3;
/** How long each side of the right-angle mark of a square corner is, from the drawing's edges, in CSS pixels. Working value (#68). */
const RIGHT_ANGLE = 100;
/** The radius of the dot at the centre of the circle, in CSS pixels. Working value (#68). */
const CENTRE_DOT = 6;
/** Where the note stands from the centre, or from the right-angle mark's angle: its end to the left, its baseline below, in CSS pixels. */
const NOTE_OFFSET = { x: 14, y: 26 };

/** How many corners have been drawn: each band's clip takes an id of its own, as the sheet may be drawn more than once in a page. */
let drawings = 0;

/** The drawing of a corner, hidden from assistive technology (its caption says its value), and how much it is enlarged. */
export interface CornerDrawing {
  svg: SVGSVGElement;
  enlargement: number;
}

/** Draws the corner of the given radius, in whole CSS pixels; 0 for a square corner. */
export function cornerDrawing(radius: number): CornerDrawing {
  // The circle's diameter, 2 × radius × enlargement, holds in the side.
  const enlargement = radius > 0 ? Math.max(1, Math.floor(SIDE / 2 / radius)) : 1;
  const drawn = radius * enlargement;
  const centre = { x: SIDE - drawn, y: drawn };

  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('class', 'sheet-corner');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', `0 0 ${SIDE} ${SIDE}`);
  svg.setAttribute('width', String(SIDE));
  svg.setAttribute('height', String(SIDE));

  // The band: along the top, round the corner on the true arc, down the right edge, and back inside it.
  const inner = drawn - BAND;
  const band =
    drawn > 0
      ? `M0 0 H${centre.x} A${drawn} ${drawn} 0 0 1 ${SIDE} ${drawn} V${SIDE} H${SIDE - BAND} V${drawn} A${inner} ${inner} 0 0 0 ${centre.x} ${BAND} H0 Z`
      : `M0 0 H${SIDE} V${SIDE} H${SIDE - BAND} V${BAND} H0 Z`;
  svg.append(shape('path', { class: 'sheet-corner-band', d: band, style: 'fill: var(--guide-accent)' }));

  // The construction: the circle and one radius, or a right-angle mark; the note stands from the centre or from the mark's angle.
  const construction = shape('g', {
    class: 'sheet-corner-construction',
    style: 'fill: none; stroke: var(--guide-text)',
  });
  let noted: { x: number; y: number };
  if (drawn > 0) {
    const circle = drawn - 1 - INSET;
    const reach = circle * Math.SQRT1_2;
    construction.append(
      shape('circle', { cx: centre.x, cy: centre.y, r: circle, 'stroke-width': CIRCLE_LINE }),
      shape('line', {
        x1: centre.x,
        y1: centre.y,
        x2: centre.x + reach,
        y2: centre.y - reach,
        'stroke-width': RADIUS_LINE,
      }),
    );
    noted = centre;
  } else {
    noted = { x: SIDE - RIGHT_ANGLE, y: RIGHT_ANGLE };
    construction.append(
      shape('path', { d: `M${noted.x} ${INSET} V${noted.y} H${SIDE - INSET}`, 'stroke-width': RADIUS_LINE }),
    );
  }

  // The text's colour is guaranteed on the background, the background's on the accent (ADR 0014): where the construction
  // crosses the band, a copy of it in the background's colour, cut to the band, covers it.
  const clip = shape('clipPath', { id: `sheet-corner-band-${++drawings}` });
  clip.append(shape('path', { d: band }));
  const onBand = construction.cloneNode(true) as SVGElement;
  onBand.setAttribute('style', 'fill: none; stroke: var(--guide-background)');
  onBand.setAttribute('clip-path', `url(#${clip.id})`);
  svg.append(clip, construction, onBand);

  // The centre and the note stand off the band, on the background.
  if (drawn > 0)
    svg.append(
      shape('circle', {
        class: 'sheet-corner-centre',
        cx: centre.x,
        cy: centre.y,
        r: CENTRE_DOT,
        style: 'fill: var(--guide-text)',
      }),
    );
  svg.append(
    shape(
      'text',
      {
        class: 'sheet-corner-label',
        x: noted.x - NOTE_OFFSET.x,
        y: noted.y + NOTE_OFFSET.y,
        'text-anchor': 'end',
        style: 'fill: var(--guide-text)',
      },
      drawn > 0 ? `r ${radius}px` : '90°',
    ),
  );
  return { svg, enlargement };
}

/** One shape of the drawing, its attributes set and its text, if it has one. */
function shape(tag: string, attributes: Record<string, string | number>, text?: string): SVGElement {
  const made = document.createElementNS(SVG_NAMESPACE, tag);
  for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, String(value));
  if (text) made.textContent = text;
  return made;
}
