/**
 * A group of choices among ranked proposals, in the Arbona brand: each proposal is shown
 * large, as what is chosen (a palette as a band of its colours, a typography set in its
 * faces, a mark drawn), under its number and its name, in its true colours; the page marks
 * the kept one by a rule of ink and its name in full ink, and says it is chosen beside its
 * name (page.css). Built on native radio buttons, so the arrow keys move from one proposal to the next.
 */

/** One proposal of a group: what it is called, and what shows it large. */
export interface ProposalChoice {
  label: string;
  /** The proposal itself, drawn large. It says nothing a reader of the name misses: assistive technology skips it. */
  view: HTMLElement;
}

export interface ProposalChoices {
  /** Ties the radio buttons of the group together; unique in the page. */
  name: string;
  /** Names the group for assistive technology: the title of the step names it on screen. */
  legend: string;
  /** One proposal per line, or side by side. */
  arrangement: 'stacked' | 'side-by-side';
  /** The proposals in rank order. */
  proposals: ProposalChoice[];
  kept: number;
  /** The word said beside the name of the kept proposal: 'choisie', 'chosen'. */
  chosenWord: string;
  onKeep: (kept: number) => void;
}

export function renderProposalChoices(group: HTMLElement, choices: ProposalChoices): void {
  const legend = document.createElement('legend');
  legend.className = 'visually-hidden';
  legend.textContent = choices.legend;

  const list = document.createElement('div');
  list.className = `proposals proposals--${choices.arrangement}`;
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

  // A space parts the number from the name, so that assistive technology reads two words, not one ("1 claire", not "1claire").
  const caption = document.createElement('span');
  caption.className = 'detail proposal-caption';
  // Shown by the page beside the checked proposal alone; assistive technology says which is checked itself.
  const chosen = document.createElement('span');
  chosen.className = 'proposal-chosen';
  chosen.setAttribute('aria-hidden', 'true');
  chosen.textContent = ` — ${choices.chosenWord}`;
  caption.append(number, ' ', name, chosen);

  const label = document.createElement('label');
  label.className = 'proposal';
  label.htmlFor = id;
  proposal.view.setAttribute('aria-hidden', 'true');
  label.append(caption, proposal.view);

  const choice = document.createElement('div');
  choice.className = 'proposal-choice';
  choice.append(input, label);
  return choice;
}
