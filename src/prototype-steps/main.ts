/** PROTOTYPE, throwaway: the step-by-step page, three variants switched by ?variant= and a bar at the foot. */
import '../brand/tokens.css';
import '../brand/base.css';
import '../page/page.css';
import './prototype.css';
import { onChange } from './shared.ts';
import { variantA, variantB, variantC, variantD } from './variants.ts';

const VARIANTS = { A: ['colonne d’étapes', variantA], B: ['une question à la fois', variantB], C: ['la feuille d’abord', variantC], D: ['B au centre, étapes à gauche', variantD] } as const;
type Key = keyof typeof VARIANTS;
const keys = Object.keys(VARIANTS) as Key[];
const current = (): Key => {
  const asked = new URLSearchParams(location.search).get('variant') as Key;
  return keys.includes(asked) ? asked : 'A';
};

const root = document.createElement('div');
document.body.append(root);
const bar = document.createElement('div');
bar.className = 'proto-switcher';
document.body.append(bar);

function draw(): void {
  const key = current();
  VARIANTS[key][1](root);
  bar.replaceChildren();
  const arrow = (text: string, step: number) => {
    const a = Object.assign(document.createElement('a'), { href: '#', textContent: text });
    a.addEventListener('click', (event) => {
      event.preventDefault();
      cycle(step);
    });
    return a;
  };
  bar.append(arrow('←', -1), Object.assign(document.createElement('span'), { textContent: `${key} (${VARIANTS[key][0]})` }), arrow('→', 1));
}

function cycle(step: number): void {
  const next = keys[(keys.indexOf(current()) + step + keys.length) % keys.length]!;
  const aligned = new URLSearchParams(location.search).has('aligned') ? '&aligned' : '';
  history.replaceState(null, '', `?variant=${next}${aligned}`);
  draw();
}

document.addEventListener('keydown', (event) => {
  if (event.target instanceof Element && event.target.closest('input, textarea, [contenteditable]')) return;
  if (event.key === 'ArrowLeft') cycle(-1);
  if (event.key === 'ArrowRight') cycle(1);
});
onChange(draw);
draw();
