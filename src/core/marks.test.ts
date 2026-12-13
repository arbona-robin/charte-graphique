/**
 * The mark proposals, tested on hand-made candidates: no family draws several variants yet,
 * so the brand guide cannot show that two variants of one family are never both proposed.
 * Once one does (#40, #41), this moves to the tests of the brand guide.
 */
import { expect, it } from 'vitest';
import { proposeMarks, type Mark, type MarkFamily } from './marks.ts';

const candidate = (family: MarkFamily, variant: string | null = null): Mark => ({
  family,
  variant,
  svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"></svg>',
  mainColour: '#000000',
  character: 'R',
  holdsName: false,
  repetition: 1,
});

it('proposes the first four candidates of the order that come from four different families', () => {
  const ordered = [
    candidate('cut-out', 'shield'),
    candidate('cut-out', 'arch'),
    candidate('strokes'),
    candidate('cut-out', 'circle'),
    candidate('inline'),
    candidate('initial-in-pixels'),
  ];

  expect(proposeMarks(ordered)).toEqual([ordered[0], ordered[2], ordered[4], ordered[5]]);
});

it('proposes fewer than four marks when fewer families can draw the brand name', () => {
  const ordered = [candidate('cut-out', 'shield'), candidate('strokes'), candidate('cut-out', 'arch')];

  expect(proposeMarks(ordered)).toEqual([ordered[0], ordered[1]]);
});
