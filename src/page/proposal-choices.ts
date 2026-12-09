/**
 * A group of choices among ranked proposals, in the Arbona brand: each proposal is a
 * number, a few sand grains in its colours and its name; the kept one is underlined.
 * The grains only hint that the proposals differ: the sheet is where one is judged.
 * Built on native radio buttons, so the arrow keys move from one proposal to the next.
 */
export interface ProposalChoices {
  /** Ties the radio buttons of the group together; unique in the page. */
  name: string;
  /** Names the group, on screen and for assistive technology. */
  legend: string;
  /** The proposals in rank order: what each is called, and the colours that stand for it. */
  proposals: { label: string; colours: string[] }[];
  kept: number;
  onKeep: (kept: number) => void;
}

export function renderProposalChoices(group: HTMLElement, choices: ProposalChoices): void {
  const legend = document.createElement('legend');
  legend.className = 'detail';
  legend.textContent = choices.legend;

  const list = document.createElement('div');
  list.className = 'proposals';
  list.append(...choices.proposals.map((proposal, rank) => proposalChoice(choices, proposal, rank)));

  group.replaceChildren(legend, list);
  group.hidden = false;
}

function proposalChoice(choices: ProposalChoices, proposal: { label: string; colours: string[] }, rank: number): HTMLElement {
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
  grains.append(...proposal.colours.map(grain));

  const name = document.createElement('span');
  name.className = 'proposal-name';
  name.textContent = proposal.label;

  const label = document.createElement('label');
  label.className = 'proposal';
  label.htmlFor = id;
  label.append(number, grains, name);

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
