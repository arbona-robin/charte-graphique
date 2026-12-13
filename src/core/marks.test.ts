/** The mark proposals, tested on hand-made candidates, several variants of one family among them. */
import { expect, it } from 'vitest';
import { proposeMarks, type Mark, type MarkFamily } from './marks.ts';

const candidate = (family: MarkFamily, variant: string | null = null): Mark => ({
  family,
  variant,
  svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"></svg>',
  mainColour: '#000000',
  character: 'R',
  holdsName: false,
});

it('proposes the first four candidates of the order that come from four different families', () => {
  const ordered = [
    candidate('containers', 'shield'),
    candidate('containers', 'arch'),
    candidate('mirror'),
    candidate('containers', 'circle'),
    candidate('tiling'),
    candidate('initial-in-pixels'),
  ];

  expect(proposeMarks(ordered)).toEqual([ordered[0], ordered[2], ordered[4], ordered[5]]);
});

it('proposes fewer than four marks when fewer families can draw the brand name', () => {
  const ordered = [candidate('containers', 'shield'), candidate('mirror'), candidate('containers', 'arch')];

  expect(proposeMarks(ordered)).toEqual([ordered[0], ordered[1]]);
});
