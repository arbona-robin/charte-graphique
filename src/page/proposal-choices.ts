/**
 * A group of choices among ranked proposals, in the Arbona brand: each proposal is a
 * number and its name, with a few sand grains in its colours or the name set in its
 * typeface; the number of the kept one is underlined. Grains and typeface only hint that the proposals
 * differ: the sheet is where one is judged.
 * Built on native radio buttons, so the arrow keys move from one proposal to the next.
 */

/** One proposal of a group: what it is called, and what stands for it. */
export interface ProposalChoice {
  label: string;
  /** The colours that stand for the proposal, as sand grains. */
  colours?: string[];
  /** The family the name is set in, at the one weight of the page: the only file of a family that a proposal fetches before it is kept. */
  typeface?: string;
}

export interface ProposalChoices {
  /** Ties the radio buttons of the group together; unique in the page. */
  name: string;
  /** Names the group, on screen and for assistive technology. */
  legend: string;
  /** The proposals in rank order. */
  proposals: ProposalChoice[];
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

function proposalChoice(choices: ProposalChoices, proposal: ProposalChoice, rank: number): HTMLElement {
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

  const name = document.createElement('span');
  name.className = 'proposal-name';
  name.textContent = proposal.label;
  if (proposal.typeface) {
    // The typeface of the page stands in while the file of the family is on its way.
    name.style.fontFamily = `'${proposal.typeface}', var(--font)`;
  }

  const label = document.createElement('label');
  label.className = 'proposal';
  label.htmlFor = id;
  // A space parts the number from the name, so that assistive technology reads two words, not one ("1 claire", not "1claire").
  // The label lays them out as flex items, which draw no space of white alone: on screen nothing moves.
  label.append(number, ' ', ...(proposal.colours ? [grains(proposal.colours)] : []), name);

  const choice = document.createElement('span');
  choice.append(input, label);
  return choice;
}

/** The colours of a proposal, one grain each. They say nothing a reader of the name misses. */
function grains(colours: string[]): HTMLElement {
  const column = document.createElement('span');
  column.className = 'proposal-grains';
  column.setAttribute('aria-hidden', 'true');
  column.append(...colours.map(grain));
  return column;
}

/** A sand grain: the only form colour takes outside the sheet. */
function grain(colour: string): HTMLElement {
  const dash = document.createElement('span');
  dash.className = 'grain';
  dash.style.backgroundColor = colour;
  return dash;
}
