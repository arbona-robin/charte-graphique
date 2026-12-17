/**
 * The figure of what the model read in the source image (#48): a semantic differential in
 * hairlines, one row per axis between its two poles, a short stroke at the position read. It is
 * part of the page, in the Arbona brand: ink only, no colour, drawn with the current colour so that
 * it follows the light and dark themes. Screen readers get the reading in words, not the drawing.
 */
import { AXES, type Axis, type Intent } from '../core/brand-guide.ts';
import type { PageMessages } from '../messages/catalogue.ts';
import { SVG_NAMESPACE } from '../markup.ts';

type FigureMessages = PageMessages['readingFigure'];

/**
 * Up to where from a pole a position is said to be very near it, then rather near it; the rest of
 * the axis, around the middle, is said to be between the two. Working values.
 */
const VERY = 0.15;
const RATHER = 0.35;

/** The ticks of a rule, in tenths, its ends included. */
const TICKS = Array.from({ length: 11 }, (_, tenth) => tenth / 10);

/** A position on an axis, from 0 at its first pole to 1 at its second, said in words. */
export function positionInWords(axis: Axis, position: number, words: FigureMessages): string {
  const [first, second] = words.poles[axis];
  if (position < VERY) return words.very(first!);
  if (position < RATHER) return words.rather(first!);
  if (position <= 1 - RATHER) return words.between(first!, second!);
  if (position <= 1 - VERY) return words.rather(second!);
  return words.very(second!);
}

/**
 * The strongest trait of a reading, in words: the axis read farthest from its middle, as the column
 * of steps says what was read. Nothing when every axis is read between its poles.
 */
export function strongestTrait(intent: Intent, words: FigureMessages): string | undefined {
  const strongest = AXES.reduce((best, axis) =>
    Math.abs(intent[axis] - 0.5) > Math.abs(intent[best] - 0.5) ? axis : best,
  );
  const position = intent[strongest];
  return position < RATHER || position > 1 - RATHER ? positionInWords(strongest, position, words) : undefined;
}

/** The figure of an intent: each axis as a row, its first pole, its rule with the stroke at the position read, its second pole. */
export function readingFigure(intent: Intent, words: FigureMessages): HTMLElement {
  const figure = document.createElement('div');
  figure.className = 'reading-differential';
  figure.setAttribute('role', 'group');
  figure.setAttribute('aria-label', words.label);

  const said = document.createElement('ul');
  said.className = 'visually-hidden';
  said.append(
    ...AXES.map((axis) =>
      Object.assign(document.createElement('li'), { textContent: positionInWords(axis, intent[axis], words) }),
    ),
  );

  figure.append(said, ...AXES.map((axis, rank) => axisRow(axis, intent[axis], words, rank)));
  return figure;
}

/** One axis: its two poles and, between them, its rule drawn. */
function axisRow(axis: Axis, position: number, words: FigureMessages, rank: number): HTMLElement {
  const [first, second] = words.poles[axis];
  const pole = (text: string, side: 'first' | 'second') => {
    const span = document.createElement('span');
    span.className = `detail reading-pole reading-pole--${side}`;
    span.setAttribute('aria-hidden', 'true');
    span.textContent = text;
    return span;
  };
  const row = document.createElement('div');
  row.className = 'reading-axis';
  row.append(pole(first!, 'first'), rule(position, rank), pole(second!, 'second'));
  return row;
}

/**
 * The rule of an axis: a light hairline across, graduated in tenths, and the stroke at the position read.
 * The ticks grow from the middle, almost a point, to the ends, which close the rule: the nearer a pole, the taller.
 * The stroke is told how far it stands from the middle and its axis's rank, for it to come in from there (page.css).
 */
function rule(position: number, rank: number): SVGSVGElement {
  const drawing = document.createElementNS(SVG_NAMESPACE, 'svg');
  drawing.setAttribute('class', 'reading-rule');
  drawing.setAttribute('aria-hidden', 'true');
  const line = (className: string, x1: string, x2: string, y1: string, y2: string) => {
    const drawn = document.createElementNS(SVG_NAMESPACE, 'line');
    drawn.setAttribute('class', className);
    for (const [name, value] of Object.entries({ x1, x2, y1, y2 })) drawn.setAttribute(name, value);
    return drawn;
  };
  const at = `${Math.round(position * 100)}%`;
  drawing.append(
    line('reading-hairline', '0%', '100%', '50%', '50%'),
    ...TICKS.map((at) => {
      const half = 2 + 12 * Math.abs(at - 0.5) * 2;
      return line('reading-tick', `${at * 100}%`, `${at * 100}%`, `${50 - half}%`, `${50 + half}%`);
    }),
    line('reading-stroke', at, at, '15%', '85%'),
  );
  const stroke = drawing.lastElementChild as SVGLineElement;
  stroke.style.setProperty('--from', `${Math.round((0.5 - position) * 100)}%`);
  stroke.style.setProperty('--rank', String(rank));
  return drawing;
}
