/**
 * PROTOTYPE, throwaway: three layouts of the step-by-step page.
 * A. A column of steps beside the sheet: each step a line, the current one open.
 * B. One question at a time, alone in the page; from the palette on, the sheet takes the page
 *    and the step sits in a band above it.
 * C. The sheet takes the page from the start; the steps live in a strip at its foot.
 * D. B's one step at a time, with A's column of steps on the left: in the middle, each step
 *    explains itself and offers one link that validates it; the sheet follows below.
 */
import { chosen, controls, drawSheet, go, guide, largeChoices, read, reachable, state, STEPS, type Step } from './shared.ts';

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

/** What each step says in the middle: a title, a sentence, and the link that validates it. */
const EXPLAINED: Record<Step, { title: string; sentence: string }> = {
  nom: { title: 'le nom de votre marque', sentence: 'il compose le logo. sans nom, un nom d’exemple tient sa place.' },
  image: { title: 'une image qui porte votre intention', sentence: 'une photo, une œuvre, une matière : ses couleurs deviennent la palette, et le modèle y lit un caractère.' },
  lecture: { title: 'le modèle lit l’image', sentence: `il y lit un caractère : calme ou énergique, classique ou moderne, structuré ou libre, organique ou géométrique. il tourne dans ce navigateur, l’image ne le quitte jamais. il se télécharge une fois (${(__MODEL_DOWNLOAD_BYTES__ / 1e6).toFixed(1).replace('.', ',')}\u00a0Mo), puis reste dans le cache du navigateur.` },
  palette: { title: 'la palette', sentence: 'les couleurs de l’image, réparties en rôles lisibles. gardez celle qui vous parle.' },
  typographie: { title: 'la typographie', sentence: 'les familles les plus proches du caractère lu dans l’image.' },
  marque: { title: 'la marque', sentence: 'des marques dessinées à partir de votre nom. gardez-en une : elle compose le logo.' },
  export: { title: 'votre charte', sentence: 'enregistrez-la en pdf, et emportez ses valeurs et son logo.' },
};

/** The link that validates each step, where it is not the step's own action. */
const VALIDATE: Partial<Record<Step, string>> = { nom: 'valider le nom', image: 'valider l’image', palette: 'valider la palette', typographie: 'valider la typographie', marque: 'valider la marque' };

/** In D, a step is a link only when it is done, to go back to it; the current one is plain, the ones ahead are greyed. */
function stepLineD(rank: number): HTMLElement {
  const text = `${rank + 1} ${STEPS[rank]}`;
  if (rank === state.step) return el('span', 'detail proto-d-current', text);
  if (rank > state.furthest || !reachable(rank)) {
    const span = el('span', 'detail', text);
    span.style.opacity = '0.45';
    return span;
  }
  const link = Object.assign(el('a', 'detail link', text), { href: '#' });
  link.addEventListener('click', (event) => {
    event.preventDefault();
    go(rank);
  });
  return link;
}

export function variantD(root: HTMLElement): void {
  const shown = guide();
  const page = el('div', 'proto-d');
  const column = el('div', 'proto-d-column');
  column.append(el('a', 'wordmark', 'arbona'));
  const list = el('ol', 'proto-steps');
  STEPS.forEach((step, rank) => {
    const item = el('li');
    item.append(stepLineD(rank));
    if (rank !== state.step && rank <= state.furthest && chosen(step, shown)) item.append(el('span', 'detail proto-chosen', ` — ${chosen(step, shown)}`));
    list.append(item);
  });
  column.append(list);

  const step = STEPS[state.step]!;
  const middle = el('div', 'proto-d-middle');
  const centre = el('section', 'proto-d-centre');
  centre.append(el('p', 'detail', `étape ${state.step + 1} sur ${STEPS.length}`), el('h1', 'statement', EXPLAINED[step].title), el('p', 'detail proto-d-sentence', EXPLAINED[step].sentence));
  const choice = shown && (step === 'palette' || step === 'typographie' || step === 'marque') ? step : undefined;
  const stepControls = controls(step, shown);
  // A choice step shows its proposals large, in place of the small ones.
  if (choice) stepControls.querySelector('fieldset')?.replaceWith(largeChoices(choice, shown!));
  // Reading: the explanation says it all; the action only confirms.
  if (step === 'lecture' && !state.intent && !state.reading) {
    stepControls.replaceChildren();
    const confirm = Object.assign(el('a', 'statement link', 'lire l’image'), { href: '#' });
    confirm.addEventListener('click', (event) => {
      event.preventDefault();
      read();
    });
    const line = el('p', 'proto-d-validate');
    line.append(confirm);
    stepControls.append(line);
  }
  // The step's own "suivant" becomes the one link that validates it, in the large size.
  for (const link of stepControls.querySelectorAll<HTMLAnchorElement>('a')) {
    if (link.textContent === 'suivant') {
      link.textContent = VALIDATE[step] ?? 'continuer';
      link.className = 'statement link';
      // The validation stands apart: lower down, on the right of the block.
      link.parentElement!.className = 'proto-d-validate';
    }
  }
  // The sentence that says the image stays in the browser is the step's own explanation here.
  for (const span of stepControls.querySelectorAll('span')) if (span.textContent?.startsWith('le modèle tourne')) span.parentElement?.remove();
  centre.append(stepControls);
  middle.append(centre);
  // The sheet shows at the end only, with the exports.
  if (shown && step === 'export') middle.append(sheetOrWaiting());
  page.append(column, middle);
  root.replaceChildren(page);
  // ?aligned: the block's top on the line of the first step.
  if (new URLSearchParams(location.search).has('aligned')) {
    page.classList.add('proto-aligned');
    const offset = list.getBoundingClientRect().top - column.getBoundingClientRect().top;
    page.style.setProperty('--steps-top', `${offset}px`);
  }
}
