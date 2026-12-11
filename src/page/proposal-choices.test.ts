// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { renderProposalChoices } from './proposal-choices.ts';

/** Renders a group of three palette proposals, the second one kept, and returns the group. */
function paletteGroup(): HTMLFieldSetElement {
  const group = document.createElement('fieldset');
  group.hidden = true;
  document.body.replaceChildren(group);
  renderProposalChoices(group, {
    name: 'palette-proposal',
    legend: 'palette',
    proposals: [
      { label: 'claire', colours: ['#ffffff', '#000000'] },
      { label: 'sombre', colours: ['#000000', '#ffffff'] },
      { label: 'contrastée', colours: ['#ff0000', '#ffffff'] },
    ],
    kept: 1,
    onKeep: () => {},
  });
  return group;
}

/** The radio buttons of a group, in rank order. */
const radiosOf = (group: HTMLElement) => [...group.querySelectorAll<HTMLInputElement>('input[type=radio]')];

/** The text of a radio button's label, its spaces as they would be read: a radio button is named by its label. */
const nameOf = (radio: HTMLInputElement) => radio.labels![0]!.textContent!.replace(/\s+/g, ' ').trim();

it('gives the group its legend, and shows it', () => {
  const group = paletteGroup();
  expect(group.hidden).toBe(false);
  expect(group.querySelector('legend')?.textContent).toBe('palette');
});

it('keeps the kept proposal checked, and it alone', () => {
  const radios = radiosOf(paletteGroup());
  expect(radios.map((radio) => radio.checked)).toEqual([false, true, false]);
});

it('names each proposal by its number and its name, as two words', () => {
  const radios = radiosOf(paletteGroup());
  expect(radios.map(nameOf)).toEqual(['1 claire', '2 sombre', '3 contrastée']);
});
