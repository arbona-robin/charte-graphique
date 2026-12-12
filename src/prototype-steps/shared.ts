/**
 * PROTOTYPE, throwaway: what the three variants of the step-by-step page share. The model's
 * reading is faked: the example image takes the intent read in advance, any other the middle.
 */
import { completeIntent, generateBrandGuide, ROLES, type BrandGuide, type Intent, type MarkIdentity, type PaletteKind, type SourcePixels } from '../core/brand-guide.ts';
import { intentOfScores } from '../core/reading.ts';
import { CATALOGUE } from '../messages/catalogue.ts';
import { CALIBRATION } from '../model/calibration.ts';
import { EXAMPLE_IMAGE } from '../page/example-image.ts';
import { renderProposalChoices } from '../page/proposal-choices.ts';
import { readSourceImage } from '../page/read-source-image.ts';
import { renderSheet } from '../sheet/render-sheet.ts';

export const STEPS = ['nom', 'image', 'lecture', 'palette', 'typographie', 'marque', 'export'] as const;
export type Step = (typeof STEPS)[number];

export interface State {
  step: number;
  /** The furthest step reached: the steps up to it are done, and links to go back to. */
  furthest: number;
  name: string;
  image?: { address: string; pixels: SourcePixels; example: boolean };
  intent?: Intent;
  reading: boolean;
  palette?: PaletteKind;
  typography?: string;
  mark?: MarkIdentity;
}

export const state: State = { step: 0, furthest: 0, name: '', reading: false };
const listeners: (() => void)[] = [];
export const onChange = (listener: () => void) => listeners.push(listener);
export const changed = () => listeners.forEach((listener) => listener());
export const go = (step: number) => {
  state.step = Math.max(0, Math.min(STEPS.length - 1, step));
  state.furthest = Math.max(state.furthest, state.step);
  changed();
};

/** How far the visitor may go: the steps after the image need its reading. */
export const reachable = (step: number) => step <= 1 || (step === 2 ? !!state.image : !!state.intent);

export const messages = CATALOGUE.fr;
const MEGABYTES = (__MODEL_DOWNLOAD_BYTES__ / 1e6).toFixed(1).replace('.', ',');
export const consentText = `lire l’image avec le modèle (${MEGABYTES} Mo à télécharger)`;

export async function useImage(file: Blob, example: boolean): Promise<void> {
  const pixels = await readSourceImage(file);
  state.image = { address: URL.createObjectURL(file), pixels, example };
  state.intent = undefined;
  changed();
}
export const useExample = async () => useImage(await (await fetch(EXAMPLE_IMAGE.address)).blob(), true);
export function removeImage(): void {
  state.image = undefined;
  state.intent = undefined;
  state.step = Math.min(state.step, 1);
  state.furthest = state.step;
  changed();
}

/** The faked reading: a short wait, then the intent. */
export function read(): void {
  state.reading = true;
  changed();
  setTimeout(() => {
    state.reading = false;
    state.intent = state.image?.example ? intentOfScores(CALIBRATION.references[EXAMPLE_IMAGE.file]!, CALIBRATION) : completeIntent();
    state.step = Math.max(state.step, 3);
    state.furthest = Math.max(state.furthest, state.step);
    changed();
  }, 900);
}

export function guide(): BrandGuide | undefined {
  if (!state.image || !state.intent) return undefined;
  const inputs = { pixels: state.image.pixels, brandName: state.name || undefined, intent: state.intent };
  const offered = generateBrandGuide(inputs);
  const palette = offered.paletteProposals.findIndex(({ kind }) => kind === state.palette);
  const typography = offered.typographyProposals.findIndex(({ settings }) => settings.headings.family === state.typography);
  return generateBrandGuide({ ...inputs, keptProposals: { palette, typography, mark: state.mark } });
}

export function drawSheet(sheet: HTMLElement, shown: BrandGuide): void {
  renderSheet(sheet, shown, 'fr', state.image?.address);
}

/** The value chosen at a step, in words, for a step already passed. */
export function chosen(step: Step, shown?: BrandGuide): string {
  switch (step) {
    case 'nom': return state.name || 'Atelier Brume (exemple)';
    case 'image': return state.image ? (state.image.example ? 'image d’exemple' : 'votre image') : '';
    case 'lecture': return state.intent ? 'lue' : '';
    case 'palette': return shown ? messages.page.paletteKinds[shown.palette === shown.paletteProposals[0]!.palette ? shown.paletteProposals[0]!.kind : shown.paletteProposals.find(({ palette }) => palette === shown.palette)!.kind] : '';
    case 'typographie': return shown ? shown.typography.families.map(({ name }) => name).join(' + ') : '';
    case 'marque': return shown ? messages.page.markFamilies[shown.logo.mark.family] : '';
    case 'export': return '';
  }
}

/**
 * The proposals of a choice step shown large, as what is chosen: palettes as wide bands of their
 * colours, typographies set in their own faces, marks drawn large. Each is a radio button; the
 * kept one has its number underlined, as in the page.
 */
export function largeChoices(step: 'palette' | 'typographie' | 'marque', shown: BrandGuide): HTMLElement {
  const box = document.createElement('div');
  box.className = `proto-large proto-large--${step}`;
  const option = (rank: number, label: string, visual: HTMLElement, kept: boolean, keep: () => void) => {
    const id = `proto-${step}-${rank}`;
    const input = Object.assign(document.createElement('input'), { type: 'radio', name: `proto-${step}`, id, checked: kept, className: 'visually-hidden' });
    input.addEventListener('change', keep);
    const tag = Object.assign(document.createElement('label'), { htmlFor: id, className: 'proto-large-option' });
    const caption = document.createElement('span');
    caption.className = 'detail';
    const number = Object.assign(document.createElement('span'), { textContent: String(rank + 1), className: kept ? 'link' : '' });
    caption.append(number, ` ${label}`);
    tag.append(visual, caption);
    box.append(input, tag);
  };
  if (step === 'palette')
    shown.paletteProposals.forEach(({ kind, palette }, rank) => {
      const band = document.createElement('span');
      band.className = 'proto-band-colours';
      for (const role of ROLES) band.append(Object.assign(document.createElement('span'), { style: `background:${palette[role].colour}` }));
      option(rank, messages.page.paletteKinds[kind], band, palette === shown.palette, () => { state.palette = kind; changed(); });
    });
  if (step === 'typographie')
    shown.typographyProposals.forEach((typography, rank) => {
      const sample = document.createElement('span');
      sample.className = 'proto-type-sample';
      const heading = Object.assign(document.createElement('span'), { textContent: state.name || 'Atelier Brume' });
      heading.style.fontFamily = `'${typography.settings.headings.family}', var(--font)`;
      heading.style.fontWeight = String(typography.settings.headings.weight);
      if (typography.settings.headings.uppercase) heading.style.textTransform = 'uppercase';
      const body = Object.assign(document.createElement('span'), { textContent: 'La forme suit l’intention : un texte courant, pour juger la lecture.' });
      body.style.fontFamily = `'${typography.settings.body.family}', var(--font)`;
      sample.append(heading, body);
      option(rank, typography.families.map(({ name }) => name).join(' + '), sample, typography === shown.typography, () => { state.typography = typography.settings.headings.family; changed(); });
    });
  if (step === 'marque')
    shown.markProposals.forEach((mark, rank) => {
      const drawing = document.createElement('span');
      drawing.className = 'proto-mark-drawing';
      drawing.style.background = shown.palette.background.colour;
      drawing.innerHTML = mark.svg;
      option(rank, messages.page.markFamilies[mark.family], drawing, mark === shown.logo.mark, () => { state.mark = { family: mark.family, variant: mark.variant }; changed(); });
    });
  return box;
}

/** The controls of one step, built fresh. */
export function controls(step: Step, shown?: BrandGuide): HTMLElement {
  const box = document.createElement('div');
  box.className = 'proto-controls';
  const link = (text: string, action: () => void, large = false) => {
    const a = Object.assign(document.createElement('a'), { href: '#', textContent: text, className: `${large ? 'statement' : 'detail'} link` });
    a.addEventListener('click', (event) => {
      event.preventDefault();
      action();
    });
    return a;
  };
  const line = (...children: Node[]) => {
    const p = document.createElement('p');
    p.append(...children);
    return p;
  };
  if (step === 'nom') {
    const field = Object.assign(document.createElement('input'), { className: 'statement keep-case field', placeholder: 'Atelier Brume', value: state.name });
    field.addEventListener('input', () => (state.name = field.value));
    field.addEventListener('keydown', (event) => event.key === 'Enter' && go(1));
    box.append(line(Object.assign(document.createElement('label'), { className: 'detail', textContent: 'nom de la marque' })), field, line(link('suivant', () => go(1))));
  } else if (step === 'image') {
    if (state.image) {
      const img = Object.assign(document.createElement('img'), { src: state.image.address, className: 'proto-preview', alt: '' });
      box.append(img, line(link('retirer l’image', removeImage)), line(link('suivant', () => go(2), true)));
    } else {
      const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', className: 'visually-hidden', id: 'proto-file' });
      input.addEventListener('change', () => input.files?.[0] && void useImage(input.files[0], false));
      const label = Object.assign(document.createElement('label'), { htmlFor: 'proto-file', className: 'statement link', textContent: 'choisir une image' });
      box.append(input, label, line(link('ou utiliser l’image d’exemple', () => void useExample())));
    }
  } else if (step === 'lecture') {
    if (state.reading) box.append(line(Object.assign(document.createElement('span'), { className: 'detail', textContent: 'le modèle lit l’image dans ce navigateur' })));
    else if (state.intent) box.append(line(Object.assign(document.createElement('span'), { className: 'detail', textContent: 'l’image est lue' })), line(link('suivant', () => go(3), true)));
    else box.append(line(link(consentText, read, true)), line(Object.assign(document.createElement('span'), { className: 'detail', textContent: 'le modèle tourne dans ce navigateur : l’image ne le quitte pas.' })));
  } else if (shown && (step === 'palette' || step === 'typographie' || step === 'marque')) {
    const group = document.createElement('fieldset');
    group.className = 'proposal-group';
    if (step === 'palette')
      renderProposalChoices(group, {
        name: 'proto-palette', legend: 'palette',
        proposals: shown.paletteProposals.map(({ kind, palette }) => ({ label: messages.page.paletteKinds[kind], colours: ROLES.map((role) => palette[role].colour) })),
        kept: shown.paletteProposals.findIndex(({ palette }) => palette === shown.palette),
        onKeep: (rank) => { state.palette = shown.paletteProposals[rank]!.kind; changed(); },
      });
    if (step === 'typographie')
      renderProposalChoices(group, {
        name: 'proto-typography', legend: 'typographie',
        proposals: shown.typographyProposals.map((typography) => ({ label: typography.families.map(({ name }) => name).join(' + '), typeface: typography.settings.headings.family })),
        kept: shown.typographyProposals.indexOf(shown.typography),
        onKeep: (rank) => { state.typography = shown.typographyProposals[rank]!.settings.headings.family; changed(); },
      });
    if (step === 'marque')
      renderProposalChoices(group, {
        name: 'proto-mark', legend: 'marque',
        proposals: shown.markProposals.map(({ family }) => ({ label: messages.page.markFamilies[family] })),
        kept: shown.markProposals.indexOf(shown.logo.mark),
        onKeep: (rank) => { const { family, variant } = shown.markProposals[rank]!; state.mark = { family, variant }; changed(); },
      });
    box.append(group, line(link('suivant', () => go(state.step + 1))));
  } else if (step === 'export') {
    box.append(line(link('enregistrer en pdf', () => window.print())), line(link('télécharger les valeurs en css', () => {})), line(link('télécharger le logo en svg', () => {})));
  }
  return box;
}
