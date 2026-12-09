/**
 * A group of choices among ranked proposals, in the Arbona brand: each proposal is a
 * small patch of sand in its colours followed by its name, and the kept one is underlined.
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

  const name = document.createElement('span');
  name.className = 'proposal-name';
  name.textContent = proposal.label;

  const label = document.createElement('label');
  label.className = 'statement proposal';
  label.htmlFor = id;
  label.append(sandPatch(proposal.colours), name);

  const choice = document.createElement('div');
  choice.append(input, label);
  return choice;
}

/* The grain of the brand: dashes of 7 by 2 pixels on rows 4 pixels apart. */
const GRAIN_WIDTH = 7;
const GRAIN_HEIGHT = 2;
const ROW_HEIGHT = 4;
const GRAIN_PITCH = 10;
const GRAINS_PER_ROW = 4;
const ROWS_PER_COLOUR = 2;
const STAGGER = 5;

/**
 * A patch of sand: the only form colour takes outside the sheet. Each colour holds a
 * band of rows, top to bottom in the order given, and the bands mix grain by grain
 * where they meet, as in the sand of the brand. Nothing is left to chance.
 */
function sandPatch(colours: string[]): SVGElement {
  const SVG = 'http://www.w3.org/2000/svg';
  const rows = colours.length * ROWS_PER_COLOUR;
  const width = GRAINS_PER_ROW * GRAIN_PITCH - (GRAIN_PITCH - GRAIN_WIDTH) + STAGGER;
  const height = rows * ROW_HEIGHT - (ROW_HEIGHT - GRAIN_HEIGHT);

  const patch = document.createElementNS(SVG, 'svg');
  patch.setAttribute('class', 'sand-patch');
  patch.setAttribute('width', String(width));
  patch.setAttribute('height', String(height));
  patch.setAttribute('viewBox', `0 0 ${width} ${height}`);
  patch.setAttribute('aria-hidden', 'true');

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < GRAINS_PER_ROW; column++) {
      // One grain in five strays into the band above, one in five into the band below.
      const stray = [-1, 0, 0, 0, 1][(row * 3 + column * 7) % 5]!;
      const band = Math.min(colours.length - 1, Math.max(0, Math.floor((row + stray) / ROWS_PER_COLOUR)));

      const grain = document.createElementNS(SVG, 'rect');
      grain.setAttribute('x', String(column * GRAIN_PITCH + (row % 2) * STAGGER));
      grain.setAttribute('y', String(row * ROW_HEIGHT));
      grain.setAttribute('width', String(GRAIN_WIDTH));
      grain.setAttribute('height', String(GRAIN_HEIGHT));
      grain.setAttribute('fill', colours[band]!);
      patch.append(grain);
    }
  }
  return patch;
}
