/**
 * PROTOTYPE, throwaway: three layouts of the step-by-step page.
 * A. A column of steps beside the sheet: each step a line, the current one open.
 * B. One question at a time, alone in the page; from the palette on, the sheet takes the page
 *    and the step sits in a band above it.
 * C. The sheet takes the page from the start; the steps live in a strip at its foot.
 */
import { chosen, controls, drawSheet, go, guide, reachable, state, STEPS } from './shared.ts';

const el = <Tag extends keyof HTMLElementTagNameMap>(tag: Tag, className = '', text = '') =>
  Object.assign(document.createElement(tag), { className, textContent: text });

/** A step's name as a link when it can be reached, plain text otherwise. */
function stepName(rank: number, large: boolean): HTMLElement {
  const text = `${rank + 1} ${STEPS[rank]}`;
  const size = large ? 'statement' : 'detail';
  if (rank === state.step || !reachable(rank)) {
    const span = el('span', size, text);
    if (!reachable(rank)) span.style.opacity = '0.45';
    return span;
  }
  const link = Object.assign(el('a', `${size} link`, text), { href: '#' });
  link.addEventListener('click', (event) => {
    event.preventDefault();
    go(rank);
  });
  return link;
}

function sheetOrWaiting(): HTMLElement {
  const shown = guide();
  const sheet = el('main', 'sheet');
  if (shown) drawSheet(sheet, shown);
  else {
    sheet.hidden = false;
    sheet.append(el('p', 'detail proto-waiting', state.image ? 'la charte apparaît une fois l’image lue par le modèle.' : 'la charte apparaît ici, une fois votre image lue.'));
  }
  return sheet;
}

export function variantA(root: HTMLElement): void {
  const shown = guide();
  const page = el('div', 'page');
  const column = el('div', 'proto-column');
  column.append(el('a', 'wordmark', 'arbona'));
  const list = el('ol', 'proto-steps');
  STEPS.forEach((step, rank) => {
    const item = el('li');
    item.append(stepName(rank, rank === state.step));
    if (rank < state.step && chosen(step, shown)) item.append(el('span', 'detail proto-chosen', ` — ${chosen(step, shown)}`));
    if (rank === state.step) item.append(controls(step, shown));
    list.append(item);
  });
  column.append(list);
  page.append(column, sheetOrWaiting());
  root.replaceChildren(page);
}

export function variantB(root: HTMLElement): void {
  const shown = guide();
  const trail = el('nav', 'proto-trail');
  STEPS.forEach((_, rank) => trail.append(stepName(rank, false), el('span', 'detail', rank < STEPS.length - 1 ? ' · ' : '')));
  const step = STEPS[state.step]!;
  if (state.step < 3 || !shown) {
    // The first steps alone in the page: one question, large, in the middle.
    const alone = el('div', 'proto-alone');
    alone.append(el('a', 'wordmark', 'arbona'), trail, el('p', 'detail', `étape ${state.step + 1} sur ${STEPS.length}`), controls(step, shown));
    root.replaceChildren(alone);
    return;
  }
  // From the palette on: the step in a band above the sheet, which takes the width.
  const band = el('div', 'proto-band');
  band.append(el('a', 'wordmark', 'arbona'), trail, controls(step, shown));
  const sheet = sheetOrWaiting();
  sheet.classList.add('proto-wide');
  root.replaceChildren(band, sheet);
}

export function variantC(root: HTMLElement): void {
  const shown = guide();
  const step = STEPS[state.step]!;
  const stage = el('div', 'proto-stage');
  if (shown) stage.append(sheetOrWaiting());
  else {
    // Before the reading the page is the step itself, in the middle.
    const intro = el('div', 'proto-intro');
    intro.append(el('a', 'wordmark', 'arbona'), el('p', 'statement', state.step === 0 ? 'une charte graphique à partir d’une image.' : ''), controls(step, shown));
    stage.append(intro);
  }
  const strip = el('footer', 'proto-strip');
  const trail = el('div', 'proto-strip-trail');
  STEPS.forEach((_, rank) => trail.append(stepName(rank, false), el('span', 'detail', ' ')));
  strip.append(trail);
  if (shown) strip.append(controls(step, shown));
  root.replaceChildren(stage, strip);
}
