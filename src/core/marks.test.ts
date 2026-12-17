/** The mark proposals, tested on hand-made candidates, several variants of one family among them. */
import { expect, it } from 'vitest';
import { inFamilyOrder, proposeMarks, type Mark, type MarkFamily } from './marks.ts';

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

it('ranks the candidates of one name by the families of an order read for another name, its variants first within a family (#66)', () => {
  // The other name's order: tiling, then containers (arch), mirror, containers (shield), out of frame.
  const order = [
    { family: 'tiling', variant: null },
    { family: 'containers', variant: 'arch' },
    { family: 'mirror', variant: null },
    { family: 'containers', variant: 'shield' },
    { family: 'out-of-frame', variant: null },
  ] as const;
  // This name draws no tiling, a containers (circle) the other did not, and a hatching the order does not name.
  const drawn = [
    candidate('hatching'),
    candidate('containers', 'circle'),
    candidate('containers', 'shield'),
    candidate('mirror'),
    candidate('out-of-frame'),
  ];

  const ordered = inFamilyOrder(drawn, order);

  expect(ordered).toEqual([drawn[2], drawn[1], drawn[3], drawn[4], drawn[0]]);
  // The proposals: the first four families, the one the name does not give passed over for the next.
  expect(proposeMarks(ordered).map(({ family }) => family)).toEqual([
    'containers',
    'mirror',
    'out-of-frame',
    'hatching',
  ]);
});
