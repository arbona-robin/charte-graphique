/**
 * PROTOTYPE, throwaway (ticket #34): the page that shows the families of families.ts.
 */
import { generateBrandGuide } from '../../src/core/brand-guide.ts';
import { readSourceImage } from '../../src/page/read-source-image.ts';
import { FAMILIES, REWORKED_IDS, SHRINKING_VARIANTS, IMAGES, INTENTS, chosenFamilies, svg, type Context } from './families.ts';

// ───────────────────────────── the page ─────────────────────────────

const VIEWS = ['all', 'shrinking-variants', 'reworked', 'today', ...FAMILIES.map((f) => f.id), 'rule', 'compare'];
(globalThis as any).VIEWS_FOR_SCREENSHOTS = ['all', 'today', ...FAMILIES.map((f) => f.id), 'rule'];
const view = new URLSearchParams(location.search).get('family') ?? 'all';
if (view !== 'all') document.body.classList.add('one');

document.querySelector('#about')!.textContent =
  'Prototype jetable. Chaque famille est dessinée par le code, sans modèle, sur trois images de référence (lignes) à quatre intentions contrastées (colonnes), ' +
  'dans la palette proposée en premier pour chaque cas. « Aujourd’hui » montre les quatre traitements actuels. « Règle provisoire » montre ce que les axes choisiraient ' +
  'si chaque famille était placée sur les quatre axes et que l’on gardait les quatre plus proches, une par groupe. Rien n’est mesuré.';

const contexts: Context[][] = [];
for (const { file, name } of IMAGES) {
  const address = `/reference-set/${file}`;
  const pixels = await readSourceImage(await fetch(address).then((response) => response.blob()));
  contexts.push(
    INTENTS.map(({ intent }) => {
      const guide = generateBrandGuide({ pixels, brandName: name, intent });
      const palette = guide.palette;
      const role = (['primary', 'secondary', 'accent'] as const).find((r) => palette[r].pairedWith === 'background' && palette[r].contrast >= 3) ?? 'text';
      return {
        name,
        intent,
        palette,
        pixels,
        main: palette[role].colour,
        detail: palette[role === 'accent' ? 'secondary' : 'accent'].colour,
        background: palette.background.colour,
        today: guide.markProposals,
      };
    }),
  );
}

const samples = document.querySelector('#samples')!;
IMAGES.forEach(({ file, name }) => {
  const figure = document.createElement('figure');
  figure.innerHTML = `<img src="/reference-set/${file}" alt=""><figcaption><strong>${name}</strong><br><code>${file}</code></figcaption>`;
  samples.append(figure);
});

const main = document.querySelector('#families')!;

/** The choices offered under a section, for the author's verdict; none under the reference. */
const FAMILY_CHOICES = ['garder', 'jeter', 'à retravailler'];
const RULE_CHOICES = ['d’accord', 'pas d’accord', 'à retravailler'];

function verdict(id: string, choices: string[]): string {
  return `<fieldset class="verdict" data-id="${id}"><legend>Verdict</legend>${choices
    .map((choice) => `<label><input type="radio" name="verdict-${id}" value="${choice}"> ${choice}</label>`)
    .join('')}<input type="text" class="why" placeholder="pourquoi, ce qui cloche (facultatif)"></fieldset>`;
}

function section(title: string, group: string, note: string, fillCell: (cell: HTMLElement, context: Context) => void, className = '', choices = '') {
  const element = document.createElement('section');
  element.className = className;
  element.innerHTML = `<div class="group">${group}</div><h2>${title}</h2><p>${note}</p>${choices}`;
  const grid = document.createElement('div');
  grid.className = 'grid';
  grid.append(document.createElement('div'));
  for (const { label } of INTENTS) {
    const head = document.createElement('div');
    head.className = 'head';
    head.textContent = label;
    grid.append(head);
  }
  contexts.forEach((row, r) => {
    const rowhead = document.createElement('div');
    rowhead.className = 'rowhead';
    rowhead.innerHTML = `<img src="/reference-set/${IMAGES[r]!.file}" alt="">`;
    grid.append(rowhead);
    for (const context of row) {
      const element = document.createElement('div');
      element.className = 'cell';
      element.style.background = context.background;
      fillCell(element, context);
      grid.append(element);
    }
  });
  element.append(grid);
  main.append(element);
}

// Comparison: the draft rule "one role per axis" against TinyCLIP's two rankings (rank-marks.mjs).
if (view === 'compare') {
  interface Candidate { id: string; label: string; svg: string; imageSimilarity: number; intentDistance: number }
  interface Case { file: string; name: string; label: string; intent: unknown; background: string; candidates: Candidate[]; rule: string[]; byImage: string[]; byIntent: string[] }
  const ranking: { model: string; dtype: string; msPerMark: number; cases: Case[] } = await fetch('./tinyclip-ranking.json').then((r) => r.json());
  const METHODS = [
    { key: 'rule', name: 'Règle par axes : classique–moderne choisit ce qu’on dessine, structuré–libre la composition' },
    { key: 'byImage', name: 'TinyCLIP · les marques qui ressemblent le plus à l’image' },
    { key: 'byIntent', name: 'TinyCLIP · les marques qu’il lit le plus près de l’intention de l’image' },
  ] as const;
  const CHOICES = ['règle', 'TinyCLIP image', 'TinyCLIP intention', 'aucune'];

  document.querySelector('#about')!.textContent =
    `Comme dans l’outil : TinyCLIP lit l’intention de chaque image (une seule, affichée sous son nom). Les 15 familles gardées (dont 4 retravaillées, marquées v2) sont dessinées avec cette intention ; chaque méthode en propose 4. ` +
    `${ranking.model}, ${ranking.dtype}, lu dans Node (${ranking.msPerMark} ms par marque, rendu compris). Sous TinyCLIP · image, la ressemblance de la marque à l’image (plus haut = plus proche). ` +
    'Coche, pour chaque image, la méthode dont les quatre propositions te semblent les plus justes, puis copie en bas.';

  const cards = document.createElement('div');
  cards.className = 'cards';
  ranking.cases.forEach((c, i) => {
    const card = document.createElement('section');
    card.className = 'card';
    let html = `<img class="source" src="/reference-set/${c.file}" alt=""><h2>${c.name}</h2><p class="read">Intention lue par TinyCLIP :<br>${c.label}</p>`;
    for (const method of METHODS) {
      const marks = c[method.key].slice(0, 4).map((id) => {
        const candidate = c.candidates.find((x) => x.id === id)!;
        const score = method.key === 'byImage' ? `<br>${candidate.imageSimilarity.toFixed(3)}` : '';
        return `<div>${candidate.svg}<span>${candidate.label}${score}</span></div>`;
      });
      html += `<div class="method"><strong>${method.name}</strong></div><div class="four" style="background:${c.background}">${marks.join('')}</div>`;
    }
    html += `<fieldset class="pick" data-case="${c.name}">${CHOICES.map((choice) => `<label><input type="radio" name="pick-${i}" value="${choice}"> ${choice}</label>`).join('')}</fieldset>`;
    html += `<input type="text" class="why" data-name="${c.name}" placeholder="remarque (facultatif)">`;
    card.innerHTML = html;
    cards.append(card);
  });
  main.append(cards);

  const panel = document.createElement('section');
  panel.className = 'answers';
  panel.innerHTML =
    '<h2>Ton verdict</h2><p>Rien n’est enregistré : ne recharge pas la page avant d’avoir copié.</p>' +
    '<label>Remarques générales<br><textarea id="general" rows="4"></textarea></label>' +
    '<p><button type="button" id="copy">Copier le verdict</button> <span id="copied"></span></p><pre id="preview"></pre>';
  main.append(panel);
  const summary = () => {
    const lines: string[] = [];
    const count = new Map<string, number>();
    for (const fieldset of document.querySelectorAll<HTMLFieldSetElement>('fieldset.pick')) {
      const choice = fieldset.querySelector<HTMLInputElement>('input:checked')?.value ?? 'non jugé';
      count.set(choice, (count.get(choice) ?? 0) + 1);
      lines.push(`- ${fieldset.dataset.case} : ${choice}`);
    }
    const totals = [...CHOICES, 'non jugé'].filter((c) => count.has(c)).map((c) => `${c} ${count.get(c)}`).join(', ');
    const notes = [...document.querySelectorAll<HTMLInputElement>('input.why')].filter((i) => i.value.trim()).map((i) => `- ${i.dataset.name} : ${i.value.trim()}`);
    const general = document.querySelector<HTMLTextAreaElement>('#general')!.value.trim();
    return ['la plus juste, par cas :', ...lines, '', `total : ${totals}`, ...(notes.length ? ['', 'remarques par image :', ...notes] : []), ...(general ? ['', `remarques : ${general}`] : [])].join('\n');
  };
  const refresh = () => (document.querySelector('#preview')!.textContent = summary());
  main.addEventListener('input', refresh);
  main.addEventListener('change', refresh);
  refresh();
  document.querySelector('#copy')!.addEventListener('click', async () => {
    await navigator.clipboard.writeText(summary()).catch(() => {
      const area = document.createElement('textarea');
      area.value = summary();
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    });
    document.querySelector('#copied')!.textContent = 'copié';
  });
}

if (view === 'all' || view === 'today') {
  section('Aujourd’hui', 'Référence', 'Les quatre traitements actuels : traits, filet intérieur, découpe, pixels.', (element, context) => {
    element.classList.add('multi');
    element.innerHTML = context.today.map((mark) => mark.svg).join('');
  });
}
for (const family of view === 'shrinking-variants' ? SHRINKING_VARIANTS : FAMILIES) {
  if (view !== 'shrinking-variants' && view !== 'all' && view !== family.id && !(view === 'reworked' && REWORKED_IDS.includes(family.id))) continue;
  section(
    family.label,
    family.group,
    family.note,
    (element, context) => {
      element.innerHTML = svg(family.draw(context));
    },
    '',
    verdict(family.id, FAMILY_CHOICES),
  );
}
if (view === 'all' || view === 'rule') {
  section(
    'Règle provisoire : les axes choisissent la famille',
    'Proposition',
    'Chaque famille a une place sur les quatre axes ; on garde les quatre plus proches de l’intention, une par groupe. Ces places sont des valeurs de travail, à discuter.',
    (element, context) => {
      element.innerHTML = `<div class="four">${chosenFamilies(context.intent)
        .map((family) => `<div>${svg(family.draw(context))}<span>${family.label}</span></div>`)
        .join('')}</div>`;
    },
    'rule',
    verdict('rule', RULE_CHOICES),
  );
}

// The verdict: every answer gathered into a short text, to copy and paste in the conversation.
if (view === 'all' || view === 'reworked' || view === 'shrinking-variants') {
  const panel = document.createElement('section');
  panel.className = 'answers';
  panel.innerHTML =
    '<h2>Ton verdict</h2><p>Coche sous chaque famille, puis copie. Rien n’est enregistré : ne recharge pas la page avant d’avoir copié.</p>' +
    '<label>Remarques générales (ce que l’axe devrait choisir, une idée…)<br><textarea id="general" rows="4"></textarea></label>' +
    '<p><button type="button" id="copy">Copier le verdict</button> <span id="copied"></span></p><pre id="preview"></pre>';
  main.append(panel);

  const summary = (): string => {
    const label = (id: string) => (id === 'rule' ? 'règle provisoire' : [...FAMILIES, ...SHRINKING_VARIANTS].find((f) => f.id === id)!.label);
    const lines: string[] = [];
    const byChoice = new Map<string, string[]>();
    let rule = '';
    for (const fieldset of document.querySelectorAll<HTMLFieldSetElement>('fieldset.verdict')) {
      const id = fieldset.dataset.id!;
      const choice = fieldset.querySelector<HTMLInputElement>('input[type=radio]:checked')?.value ?? 'non jugé';
      const why = fieldset.querySelector<HTMLInputElement>('.why')!.value.trim();
      const entry = `${label(id)} (${id})${why ? ` : ${why}` : ''}`;
      if (id === 'rule') rule = `règle provisoire : ${choice}${why ? `, ${why}` : ''}`;
      else byChoice.set(choice, [...(byChoice.get(choice) ?? []), entry]);
    }
    for (const choice of [...FAMILY_CHOICES, 'non jugé']) {
      const entries = byChoice.get(choice);
      if (entries) lines.push(`${choice} :`, ...entries.map((e) => `- ${e}`), '');
    }
    lines.push(rule);
    const general = document.querySelector<HTMLTextAreaElement>('#general')!.value.trim();
    if (general) lines.push('', `remarques : ${general}`);
    return lines.join('\n');
  };
  const refresh = () => (document.querySelector('#preview')!.textContent = summary());
  main.addEventListener('input', refresh);
  main.addEventListener('change', refresh);
  refresh();
  document.querySelector('#copy')!.addEventListener('click', async () => {
    const text = summary();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    document.querySelector('#copied')!.textContent = 'copié';
  });
}

// Floating switcher: ← → step through the views; the view stays in the address.
const switcher = document.querySelector('#switch')!;
const index = Math.max(0, VIEWS.indexOf(view));
const go = (step: number) => {
  const next = VIEWS[(index + step + VIEWS.length) % VIEWS.length]!;
  location.search = next === 'all' ? '' : `?family=${next}`;
};
switcher.innerHTML = `<a href="#" data-step="-1">←</a><span>${view} (${index + 1}/${VIEWS.length})</span><a href="#" data-step="1">→</a>`;
switcher.addEventListener('click', (event) => {
  const step = (event.target as HTMLElement).dataset.step;
  if (step) {
    event.preventDefault();
    go(Number(step));
  }
});
addEventListener('keydown', (event) => {
  // Never leave the page while the author is typing or choosing: nothing would be kept.
  if ((event.target as HTMLElement).closest('input, textarea, fieldset')) return;
  if (event.key === 'ArrowLeft') go(-1);
  if (event.key === 'ArrowRight') go(1);
});
document.body.dataset.ready = 'true';
