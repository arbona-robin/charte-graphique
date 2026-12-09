/**
 * Development instrument: sets the intent by hand, one control per axis, until a model
 * reads it from the source image (docs/adr/0002). Unstyled and untranslated on purpose.
 * It is loaded only behind `import.meta.env.DEV`, so no production build contains it.
 */
import { AXES, type Axis, type Intent } from '../core/brand-guide.ts';

const POLES: Record<Axis, [from: string, to: string]> = {
  calmEnergetic: ['calm', 'energetic'],
  classicModern: ['classic', 'modern'],
  structuredLoose: ['structured', 'loose'],
  organicGeometric: ['organic', 'geometric'],
};

/** Shows the controls in a corner of the page, set to `intent`, and reports every change. */
export function mountIntentControls(intent: Intent, onChange: (intent: Intent) => void): void {
  const current = { ...intent };

  const legend = document.createElement('legend');
  legend.textContent = 'intent (development only)';

  const group = document.createElement('fieldset');
  // Placement only: the controls sit beside the tool without moving it, in four columns
  // (pole, control, pole, position) so that the controls line up and can be compared.
  group.style.cssText =
    'position: fixed; right: 8px; bottom: 8px; margin: 0; background: Canvas; color: CanvasText;' +
    'display: grid; grid-template-columns: auto 160px auto 4ch; gap: 4px 8px; align-items: center;';
  group.append(legend, ...AXES.map((axis) => axisControl(axis, current, onChange)));
  document.body.append(group);
}

function axisControl(axis: Axis, current: Intent, onChange: (intent: Intent) => void): HTMLElement {
  const [from, to] = POLES[axis];

  const range = document.createElement('input');
  range.type = 'range';
  range.min = '0';
  range.max = '1';
  range.step = '0.01';
  range.value = String(current[axis]);

  const value = document.createElement('output');
  value.textContent = range.value;

  range.addEventListener('input', () => {
    current[axis] = range.valueAsNumber;
    value.textContent = range.value;
    onChange({ ...current });
  });

  const start = document.createElement('span');
  start.textContent = from;
  start.style.textAlign = 'right';
  const end = document.createElement('span');
  end.textContent = to;
  range.style.margin = '0';

  // The label lends its children to the grid of the group, one per column.
  const label = document.createElement('label');
  label.style.display = 'contents';
  label.append(start, range, end, value);
  return label;
}
