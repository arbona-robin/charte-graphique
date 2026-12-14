// @vitest-environment happy-dom
/**
 * The dashboard (#32), driven by fabricated sequences of the model worker's normalized events:
 * its three states, the indicators it hides when the browser cannot measure them, and both
 * languages. It is given nothing else from the tool but its texts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CATALOGUE } from '../messages/catalogue.ts';
import { formatsFor } from '../messages/formats.ts';
import { STEPS, type ModelEvent } from '../model/model-events.ts';
import { ArbonaDashboard } from './arbona-dashboard.ts';

/** The resources the fake observer has seen, as the browser would report them. */
const resources = vi.hoisted(() => ({ entries: [] as { name: string; startTime: number }[] }));

/** A browser that measures the page's requests: every resource it loads is reported at once. */
class FakePerformanceObserver {
  static supportedEntryTypes = ['resource'];
  constructor(private readonly report: (list: { getEntries(): { name: string; startTime: number }[] }) => void) {}
  observe() {
    this.report({ getEntries: () => resources.entries });
  }
  disconnect() {}
}

let dashboard: ArbonaDashboard;

/** A new dashboard in the page, in a language. */
function mount(language: 'fr' | 'en' = 'fr'): void {
  dashboard = document.createElement('arbona-dashboard') as ArbonaDashboard;
  dashboard.speak(CATALOGUE[language].dashboard, formatsFor(language).tenths);
  document.body.replaceChildren(dashboard);
}

const hear = (...events: ModelEvent[]) => events.forEach((event) => dashboard.hear(event));
const state = () => dashboard.dataset.state;
/** What an indicator says, its label and value as they are read, or undefined when it is hidden. */
const indicator = (name: string) => {
  const shown = dashboard.querySelector<HTMLElement>(`[data-indicator="${name}"]`);
  // Only ordinary spaces are folded: the no-break spaces of a value are part of it.
  return shown && !shown.hidden ? shown.textContent!.replace(/[ \n\t]+/g, ' ').trim() : undefined;
};
/** The dashes of the band: how many there are, and how many are filled. */
const dashes = () => {
  const all = [...dashboard.querySelectorAll<HTMLElement>('.dashboard-dash')];
  return { count: all.length, filled: all.filter((dash) => dash.classList.contains('is-filled')).length };
};

const progress = (received: number, total: number, origin: 'network' | 'cache' = 'network', file = 'onnx/vision_model_quantized.onnx'): ModelEvent => ({
  type: 'download-progress',
  file,
  received,
  total,
  origin,
});

beforeEach(() => {
  resources.entries = [];
  vi.stubGlobal('PerformanceObserver', FakePerformanceObserver);
  mount();
});

afterEach(() => vi.unstubAllGlobals());

describe('the dashboard', () => {
  it('shows nothing before the model does anything', () => {
    expect(state()).toBe('empty');
  });

  it('shows the loading: where the model comes from, what is received of the total, and where it runs', () => {
    hear(progress(12_400_000, 23_700_000), progress(4_000, 4_000, 'network', 'config.json'));

    expect(state()).toBe('loading');
    expect(dashboard.querySelector('.dashboard-state')!.textContent).toBe('chargement');
    expect(indicator('origin')).toBe('origine réseau');
    expect(indicator('received')).toBe('modèle reçu 12,4 sur 23,7 Mo');
    expect(indicator('engine')).toBe('moteur webassembly, dans ce navigateur');
    // About half the dashes are filled, as half the bytes are received.
    const { count, filled } = dashes();
    expect(filled / count).toBeCloseTo(0.52, 1);
  });

  it('says the model comes from the browser’s cache when every file does', () => {
    hear(progress(23_700_000, 23_700_000, 'cache'), progress(4_000, 4_000, 'cache', 'config.json'));

    expect(indicator('origin')).toBe('origine cache du navigateur');
  });

  it('hides what is received of the total when the total is unknown, never estimating it', () => {
    hear(progress(12_400_000, 0));

    expect(indicator('received')).toBeUndefined();
    expect(indicator('origin')).toBe('origine réseau');
  });

  it('shows the computing: the step under way, then the measured duration of each step done', () => {
    hear(progress(23_700_000, 23_700_000), { type: 'step', name: STEPS.loading, durationMs: 900 }, { type: 'ready' });

    expect(state()).toBe('computing');
    expect(indicator('step')).toBe('étape décodage de l’image');
    expect(dashes().filled).toBe(0);

    hear({ type: 'step', name: STEPS.decoding, durationMs: 31.6 });

    expect(indicator('step')).toBe('étape lecture de l’image');
    expect(indicator('decoding')).toBe('décodage de l’image 32 ms');
    expect(dashes()).toEqual({ count: 2, filled: 1 });
  });

  it('shows the rest once read: the model in memory, the reading’s duration, and the page’s requests during it', () => {
    vi.spyOn(performance, 'now').mockReturnValue(10_000);
    resources.entries = [
      { name: 'https://example.test/before', startTime: 9_000 },
      { name: 'https://example.test/during', startTime: 9_950 },
    ];
    // The browser reports the page's resources to a dashboard that is in the page.
    mount();
    hear({ type: 'ready' }, { type: 'step', name: STEPS.decoding, durationMs: 30 }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });

    expect(state()).toBe('rest');
    expect(dashboard.querySelector('.dashboard-state')!.textContent).toBe('au repos');
    expect(indicator('model')).toBe('modèle en mémoire');
    expect(indicator('last-reading')).toBe('dernière lecture 141 ms');
    // A request during the reading is counted, and nothing is claimed of it.
    expect(indicator('requests')).toBe('requêtes de la page pendant la lecture 1');
    expect(dashboard.querySelector('.dashboard-invitation')).toBeNull();
  });

  it('says what no request during the reading proves: the image has not left the browser', () => {
    vi.spyOn(performance, 'now').mockReturnValue(10_000);
    resources.entries = [{ name: 'https://example.test/before', startTime: 9_000 }];
    mount();
    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });

    expect(indicator('requests')).toBe('aucune requête pendant la lecture\u00a0: votre image n’a pas quitté ce navigateur');
  });

  it('hides the count of requests in a browser that cannot measure them', () => {
    vi.stubGlobal('PerformanceObserver', undefined);
    mount();

    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });

    expect(indicator('requests')).toBeUndefined();
    expect(indicator('last-reading')).toBe('dernière lecture 141 ms');
  });

  it('goes back to rest after a failed reading once the model is in memory, and to nothing before', () => {
    hear(progress(1, 2), { type: 'error', reading: 1, kind: 'download', detail: 'network' });
    expect(state()).toBe('empty');

    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 }, { type: 'step', name: STEPS.decoding, durationMs: 30 });
    hear({ type: 'error', reading: 2, kind: 'reading', detail: 'fabricated' });
    expect(state()).toBe('rest');
  });

  it('shows the computing from the start of a step, not only once it is done', () => {
    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });

    hear({ type: 'started', name: STEPS.decoding });

    expect(state()).toBe('computing');
    expect(indicator('step')).toBe('étape décodage de l’image');
  });

  it('fills its dashes with the progress of a step, one item at a time, at its own pace', () => {
    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });

    hear({ type: 'started', name: STEPS.ranking }, { type: 'progress', name: STEPS.ranking, done: 5, total: 21 });

    expect(indicator('step')).toBe('étape classement des marques');
    expect(dashes()).toEqual({ count: 21, filled: 5 });
  });

  it('shows the ranking’s measured duration once done, then the rest once the order has come', () => {
    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });
    hear({ type: 'started', name: STEPS.ranking }, { type: 'progress', name: STEPS.ranking, done: 21, total: 21 }, { type: 'step', name: STEPS.ranking, durationMs: 2412.4 });

    expect(indicator('ranking')).toBe('classement des marques 2\u00a0412\u00a0ms');
    // Between the end of the ranking and its order, no reading is said to be under way.
    expect(indicator('step')).toBe('étape classement des marques');

    hear({ type: 'ranked', ranking: 1, order: [0], durationMs: 2412.4 });
    expect(state()).toBe('rest');
    expect(indicator('last-reading')).toBe('dernière lecture 141\u00a0ms');
    // The ranking's duration stays to be read at rest.
    expect(indicator('last-ranking')).toBe('dernier classement 2\u00a0412\u00a0ms');
  });

  it('speaks English, and changes language in place', () => {
    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });

    dashboard.speak(CATALOGUE.en.dashboard, formatsFor('en').tenths);

    expect(dashboard.querySelector('.dashboard-state')!.textContent).toBe('at rest');
    expect(indicator('model')).toBe('model in memory');
    expect(dashboard.getAttribute('aria-label')).toBe('the model’s dashboard');
  });

  it('draws its dashes in sand alone, those not yet filled too', () => {
    hear(progress(12_400_000, 23_700_000));

    const colours = [...dashboard.querySelectorAll<HTMLElement>('.dashboard-dash')].map((dash) => dash.style.backgroundColor);
    expect(colours.every((colour) => colour.startsWith('var(--sand-'))).toBe(true);
  });

  it('announces each change of its state to assistive technology, and nothing more', () => {
    const announced = () => dashboard.querySelector('[aria-live="polite"]')!.textContent;
    hear(progress(1_000_000, 23_700_000));
    expect(announced()).toBe('chargement');

    hear(progress(2_000_000, 23_700_000), { type: 'ready' });
    expect(announced()).toBe('calcul');
  });

  it('shows no reading when the tool says the result in use was read by no model here, the model staying in memory', () => {
    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });

    dashboard.readingShown = false;

    expect(indicator('model')).toBe('modèle en mémoire');
    expect(indicator('last-reading')).toBeUndefined();
    expect(indicator('requests')).toBeUndefined();
  });

  it('forgets what a broken download had received: a retry counts from nothing', () => {
    hear(progress(5_000_000, 23_700_000, 'network'), { type: 'error', reading: 1, kind: 'download', detail: 'network' });

    hear(progress(1_000_000, 23_700_000, 'cache'));

    expect(indicator('origin')).toBe('origine cache du navigateur');
    expect(indicator('received')).toBe('modèle reçu 1 sur 23,7\u00a0Mo');
  });

  it('keeps its dashes from assistive technology, which reads the values', () => {
    hear(progress(12_400_000, 23_700_000));

    expect(dashboard.querySelector('.dashboard-dashes')!.getAttribute('aria-hidden')).toBe('true');
    expect(dashboard.getAttribute('role')).toBe('region');
  });
});
