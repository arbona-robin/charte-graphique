/**
 * Development instrument: sets the intent by hand, one control per axis, until a model
 * reads it from the source image (docs/adr/0002). It also opens any image of the reference
 * set at the intent the model reads in it, from the calibration, so that the author reviews
 * the read intents on the sheet itself. Unstyled and untranslated on purpose.
 * It is loaded only behind `import.meta.env.DEV`, so no production build contains it.
 */
import { AXES, completeIntent, POLES, type Axis, type Intent } from '../core/brand-guide.ts';
import { intentOfScores } from '../core/reading.ts';
import { CALIBRATION } from '../model/calibration.ts';

/** The address of every image of the reference set, by its file name. */
const REFERENCE_IMAGES = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../../reference-set/*.{jpg,png}', { query: '?url', import: 'default', eager: true }),
  ).map(([path, address]) => [path.split('/').at(-1)!, address]),
);

/**
 * Shows the controls in a corner of the page, folded to their legend so that they hide nothing of
 * the tool until opened, and reports every change: an intent set by hand
 * overrides the one the model reads until the controls are reset. A reference image chosen is
 * fetched and handed over with the intent read in it, so that it shows without the model.
 * The page has the controls show the intent in use, so that a hand-set one starts from it.
 */
export function mountIntentControls(
  onChange: (intent: Intent) => void,
  onReferenceImage: (image: Blob, intent: Intent) => void,
  onReset: () => void,
): { show(intent: Intent): void } {
  const current = completeIntent();

  // The controls are folded by default: open, they cover the tool's own controls.
  const body = document.createElement('div');
  const fold = (open: boolean) => {
    body.style.display = open ? 'contents' : 'none';
    toggle.setAttribute('aria-expanded', String(open));
  };
  const toggle = Object.assign(document.createElement('a'), { href: '#', textContent: 'intent (development only)' });
  toggle.addEventListener('click', (event) => {
    event.preventDefault();
    fold(body.style.display === 'none');
  });
  const legend = document.createElement('legend');
  legend.append(toggle);

  const group = document.createElement('fieldset');
  // Placement only: the controls sit beside the tool without moving it, above the dashboard, in four columns
  // (pole, control, pole, position) so that the controls line up and can be compared.
  group.style.cssText =
    'position: fixed; right: 8px; bottom: calc(var(--arbona-dashboard-height, 0px) + 16px); margin: 0; background: Canvas; color: CanvasText;' +
    'display: grid; grid-template-columns: auto 160px auto 4ch; gap: 4px 8px; align-items: center;';
  const controls = AXES.map((axis) => axisControl(axis, current, onChange));
  const reset = Object.assign(document.createElement('a'), { href: '#', textContent: 'back to the read intent' });
  reset.style.gridColumn = '1 / -1';
  reset.addEventListener('click', (event) => {
    event.preventDefault();
    onReset();
  });
  body.append(referenceChoice(current, controls, onReferenceImage), ...controls.map(({ label }) => label), reset);
  fold(false);
  group.append(legend, body);
  document.body.append(group);
  // A development instrument is no part of the printed sheet.
  window.addEventListener('beforeprint', () => (group.style.display = 'none'));
  window.addEventListener('afterprint', () => (group.style.display = 'grid'));
  return {
    show(intent) {
      Object.assign(current, intent);
      for (const { show } of controls) show();
    },
  };
}

/** A list of the reference images: the one chosen is opened at its read intent, which the controls then show. */
function referenceChoice(
  current: Intent,
  controls: AxisControl[],
  onReferenceImage: (image: Blob, intent: Intent) => void,
): HTMLElement {
  const select = document.createElement('select');
  select.style.gridColumn = '1 / -1';
  const option = (text: string, value: string) => Object.assign(document.createElement('option'), { text, value });
  select.append(option('reference image at its read intent…', ''));
  for (const file of Object.keys(CALIBRATION.references).sort()) select.append(option(file, file));
  select.addEventListener('change', async () => {
    const file = select.value;
    if (!file) return;
    const read = intentOfScores(CALIBRATION.references[file]!, CALIBRATION);
    onReferenceImage(await (await fetch(REFERENCE_IMAGES[file]!)).blob(), { ...read });
  });
  return select;
}

/** The control of one axis, and how to show a position set from outside it. */
interface AxisControl {
  label: HTMLElement;
  show: () => void;
}

function axisControl(axis: Axis, current: Intent, onChange: (intent: Intent) => void): AxisControl {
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
  const show = () => {
    range.value = String(current[axis]);
    value.textContent = current[axis].toFixed(2);
  };
  return { label, show };
}
