/**
 * A group of choices among ranked proposals, in the Arbona brand: each proposal is a
 * number followed by a few sand grains in its colours, and the kept one is underlined.
 * Built on native radio buttons, so the arrow keys move from one proposal to the next.
 */
export interface ProposalChoices {
  /** Ties the radio buttons of the group together; unique in the page. */
  name: string;
  /** Names the group, on screen and for assistive technology. */
  legend: string;
  /** The colours that stand for each proposal, in rank order. */
  proposals: string[][];
  kept: number;
  onKeep: (kept: number) => void;
}

export function renderProposalChoices(group: HTMLElement, choices: ProposalChoices): void {
  const legend = document.createElement('legend');
  legend.className = 'detail';
  legend.textContent = choices.legend;

  const list = document.createElement('div');
  list.className = 'proposals';
  list.append(...choices.proposals.map((colours, rank) => proposalChoice(choices, colours, rank)));

  group.replaceChildren(legend, list);
  group.hidden = false;
}

function proposalChoice(choices: ProposalChoices, colours: string[], rank: number): HTMLElement {
  const id = `${choices.name}-${rank}`;

  const input = document.createElement('input');
  input.type = 'radio';
  input.className = 'visually-hidden';
  input.name = choices.name;
  input.id = id;
  input.checked = rank === choices.kept;
  input.addEventListener('change', () => choices.onKeep(rank));

  const number = document.createElement('span');
  number.className = 'proposal-number';
  number.textContent = String(rank + 1);

  const grains = document.createElement('span');
  grains.className = 'proposal-grains';
  grains.setAttribute('aria-hidden', 'true');
  grains.append(...colours.map(grain));

  const label = document.createElement('label');
  label.className = 'statement proposal';
  label.htmlFor = id;
  label.append(number, grains);

  const choice = document.createElement('span');
  choice.append(input, label);
  return choice;
}

/** A sand grain: the only form colour takes outside the sheet. */
function grain(colour: string): HTMLElement {
  const dash = document.createElement('span');
  dash.className = 'grain';
  dash.style.backgroundColor = colour;
  return dash;
}
