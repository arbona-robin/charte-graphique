// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { renderProposalChoices } from './proposal-choices.ts';

/** What stands for a proposal, shown large: here a mere box of its colour. */
function view(colour: string): HTMLElement {
  const box = document.createElement('span');
  box.className = 'view';
  box.textContent = colour;
  return box;
}

/** Renders a group of three palette proposals, the second one kept, and returns the group. */
function paletteGroup(): HTMLFieldSetElement {
  const group = document.createElement('fieldset');
  group.hidden = true;
  document.body.replaceChildren(group);
  renderProposalChoices(group, {
    name: 'palette-proposal',
    legend: 'palette',
    arrangement: 'stacked',
    proposals: [
      { label: 'claire', view: view('#ffffff') },
      { label: 'sombre', view: view('#000000') },
      { label: 'contrastée', view: view('#ff0000') },
    ],
    kept: 1,
    chosenWord: 'choisie',
    onKeep: () => {},
  });
  return group;
}

/** The radio buttons of a group, in rank order. */
const radiosOf = (group: HTMLElement) => [...group.querySelectorAll<HTMLInputElement>('input[type=radio]')];

/** The text of a radio button's label as assistive technology reads it: a radio button is named by its label, without what is hidden from it. */
function nameOf(radio: HTMLInputElement): string {
  const label = radio.labels![0]!.cloneNode(true) as HTMLElement;
  for (const hidden of label.querySelectorAll('[aria-hidden=true]')) hidden.remove();
  return label.textContent!.replace(/\s+/g, ' ').trim();
}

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

it('shows each proposal large in its label, hidden from assistive technology, which reads its name', () => {
  const radios = radiosOf(paletteGroup());
  expect(
    radios.map(
      (radio) => radio.labels![0]!.querySelector('[aria-hidden=true] .view, .view[aria-hidden=true]')?.textContent,
    ),
  ).toEqual(['#ffffff', '#000000', '#ff0000']);
});

it('says beside each name that it is the chosen one, shown by the page for the checked proposal alone and kept from assistive technology, which says the checked one itself', () => {
  const group = paletteGroup();

  for (const radio of radiosOf(group)) {
    const chosen = radio.labels![0]!.querySelector('.proposal-chosen')!;
    expect(chosen.textContent).toBe(' — choisie');
    expect(chosen.getAttribute('aria-hidden')).toBe('true');
  }
  expect(radiosOf(group).map(nameOf)).toEqual(['1 claire', '2 sombre', '3 contrastée']);
});
