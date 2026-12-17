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
/** The state the dashboard heard last, at once, whatever it shows yet. */
const state = () => dashboard.dataset.state;
/** What the dashboard says it does now, on its first line. */
const doing = () => dashboard.querySelector('.dashboard-doing')!.textContent;
/** Its one value, and the full sentence it carries as a tooltip. */
const value = () => dashboard.querySelector('.dashboard-value')!.textContent;
const sentence = () => dashboard.querySelector('.dashboard-value')!.getAttribute('title') ?? '';
/** The dashes of the heap: how many there are, and how many are filled. */
const heap = () => {
  const all = [...dashboard.querySelectorAll<HTMLElement>('.dashboard-dash')];
  return { count: all.length, filled: all.filter((dash) => dash.classList.contains('is-filled')).length };
};
/** Lets every phase waiting its turn show, each for its least time. */
const settle = () => vi.advanceTimersByTime(10_000);

const progress = (
  received: number,
  total: number,
  origin: 'network' | 'cache' = 'network',
  file = 'onnx/vision_model_quantized.onnx',
): ModelEvent => ({
  type: 'download-progress',
  file,
  received,
  total,
  origin,
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  resources.entries = [];
  vi.stubGlobal('PerformanceObserver', FakePerformanceObserver);
  mount();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('the dashboard', () => {
  it('shows nothing before the model does anything', () => {
    expect(state()).toBe('empty');
  });

  it('says it downloads the model, with what is received of the total, where it comes from and where it runs', () => {
    hear(progress(12_400_000, 23_700_000), progress(4_000, 4_000, 'network', 'config.json'));

    expect(state()).toBe('loading');
    expect(doing()).toBe('téléchargement du modèle…');
    expect(value()).toBe('12,4 / 23,7 Mo');
    expect(sentence()).toContain('réseau');
    expect(sentence()).toContain('webassembly');
    // About half the heap is filled, as half the bytes are received.
    const { count, filled } = heap();
    expect(count).toBe(12);
    expect(filled).toBe(6);
  });

  it('says the model comes from the browser’s cache when every file does', () => {
    hear(progress(23_700_000, 23_700_000, 'cache'), progress(4_000, 4_000, 'cache', 'config.json'));

    expect(doing()).toBe('chargement du modèle depuis le cache…');
  });

  it('gives no figure of what is received when the total is unknown, never estimating it', () => {
    hear(progress(12_400_000, 0));

    expect(value()).toBe('—');
  });

  it('names the step under way, then gives the measured duration of the step done', () => {
    hear(progress(23_700_000, 23_700_000), { type: 'step', name: STEPS.loading, durationMs: 900 }, { type: 'ready' });
    settle();

    expect(state()).toBe('computing');
    expect(doing()).toBe('décodage de l’image…');
    expect(value()).toBe('…');

    hear({ type: 'step', name: STEPS.decoding, durationMs: 31.6 });
    settle();

    expect(doing()).toBe('lecture de l’image…');
    expect(value()).toBe('32 ms');
    expect(sentence()).toBe('décodage de l’image 32 ms');
  });

  it('says the model is loaded once read, with the count of the page’s requests during the reading, claiming nothing of one', () => {
    vi.spyOn(performance, 'now').mockReturnValue(10_000);
    resources.entries = [
      { name: 'https://example.test/before', startTime: 9_000 },
      { name: 'https://example.test/during', startTime: 9_950 },
    ];
    // The browser reports the page's resources to a dashboard that is in the page.
    mount();
    hear(
      { type: 'ready' },
      { type: 'step', name: STEPS.decoding, durationMs: 30 },
      { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 },
    );
    settle();

    expect(state()).toBe('rest');
    expect(doing()).toBe('modèle chargé');
    expect(value()).toBe('1 requête');
    expect(sentence()).toBe('requêtes de la page pendant la lecture : 1 · dernière lecture 141 ms');
    expect(heap().filled).toBe(12);
  });

  it('says what no request during the reading proves: the image has not left the browser', () => {
    vi.spyOn(performance, 'now').mockReturnValue(10_000);
    resources.entries = [{ name: 'https://example.test/before', startTime: 9_000 }];
    mount();
    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });
    settle();

    expect(value()).toBe('0 requête');
    expect(sentence()).toBe(
      'aucune requête pendant la lecture : votre image n’a pas quitté ce navigateur · dernière lecture 141 ms',
    );
  });

  it('gives the reading’s duration in a browser that cannot count the requests', () => {
    vi.stubGlobal('PerformanceObserver', undefined);
    mount();

    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });
    settle();

    expect(value()).toBe('141 ms');
    expect(sentence()).toBe('dernière lecture 141 ms');
  });

  it('goes back to rest after a failed reading once the model is in memory, and to nothing before', () => {
    hear(progress(1, 2), { type: 'error', reading: 1, kind: 'download', detail: 'network' });
    expect(state()).toBe('empty');

    hear(
      { type: 'ready' },
      { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 },
      { type: 'step', name: STEPS.decoding, durationMs: 30 },
    );
    hear({ type: 'error', reading: 2, kind: 'reading', detail: 'fabricated' });
    expect(state()).toBe('rest');
  });

  it('names a step from its start, not only once it is done', () => {
    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });
    settle();

    hear({ type: 'started', name: STEPS.decoding });
    settle();

    expect(state()).toBe('computing');
    expect(doing()).toBe('décodage de l’image…');
  });

  it('counts the items of a step that counts them, at its own pace', () => {
    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });
    hear({ type: 'started', name: STEPS.ranking }, { type: 'progress', name: STEPS.ranking, done: 5, total: 21 });
    settle();

    expect(doing()).toBe('préparation des marques…');
    expect(value()).toBe('5 / 21');
  });

  it('keeps the ranking’s duration with the reading’s, to be read at rest', () => {
    vi.stubGlobal('PerformanceObserver', undefined);
    mount();
    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });
    hear(
      { type: 'started', name: STEPS.ranking },
      { type: 'step', name: STEPS.ranking, durationMs: 2412.4 },
      { type: 'ranked', ranking: 1, order: [0], durationMs: 2412.4 },
    );
    settle();

    expect(state()).toBe('rest');
    expect(sentence()).toBe('dernière lecture 141 ms · dernier classement 2 412 ms');
  });

  it('shows each phase at least a second, then the next, skipping none', () => {
    const shown: string[] = [];
    new MutationObserver(() => shown.at(-1) !== doing() && shown.push(doing()!)).observe(dashboard, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    hear({ type: 'ready' });
    hear({ type: 'step', name: STEPS.decoding, durationMs: 20 });
    hear({ type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 60 });

    expect(doing()).toBe('décodage de l’image…');
    vi.advanceTimersByTime(999);
    expect(doing()).toBe('décodage de l’image…');
    vi.advanceTimersByTime(1);
    expect(doing()).toBe('lecture de l’image…');
    vi.advanceTimersByTime(1000);
    expect(doing()).toBe('modèle chargé');
  });

  it('speaks English, and changes language in place', () => {
    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });
    settle();

    dashboard.speak(CATALOGUE.en.dashboard, formatsFor('en').tenths);

    expect(doing()).toBe('model loaded');
    expect(dashboard.getAttribute('aria-label')).toBe('the model’s dashboard');
  });

  it('draws its heap in sand alone, the dashes not yet filled too', () => {
    hear(progress(12_400_000, 23_700_000));

    const colours = [...dashboard.querySelectorAll<HTMLElement>('.dashboard-dash')].map(
      (dash) => dash.style.backgroundColor,
    );
    expect(colours.every((colour) => colour.startsWith('var(--sand-'))).toBe(true);
  });

  it('announces each phase to assistive technology, in words, and nothing more', () => {
    const announced = () => dashboard.querySelector('[aria-live="polite"]')!.textContent;
    hear(progress(1_000_000, 23_700_000));
    expect(announced()).toBe('téléchargement du modèle…');

    hear(progress(2_000_000, 23_700_000), { type: 'ready' });
    settle();
    expect(announced()).toBe('décodage de l’image…');
  });

  it('gives no reading when the tool says the result in use was read by no model here, the model staying loaded', () => {
    hear({ type: 'ready' }, { type: 'done', reading: 1, vector: new Float32Array(1), durationMs: 141 });
    settle();

    dashboard.readingShown = false;

    expect(doing()).toBe('modèle chargé');
    expect(value()).toBe('');
  });

  it('forgets what a broken download had received: a retry counts from nothing', () => {
    hear(progress(5_000_000, 23_700_000, 'network'), {
      type: 'error',
      reading: 1,
      kind: 'download',
      detail: 'network',
    });

    hear(progress(1_000_000, 23_700_000, 'cache'));
    settle();

    expect(doing()).toBe('chargement du modèle depuis le cache…');
    expect(value()).toBe('1 / 23,7 Mo');
  });

  it('keeps its heap from assistive technology, which hears the phases', () => {
    hear(progress(12_400_000, 23_700_000));

    expect(dashboard.querySelector('.dashboard-heap')!.getAttribute('aria-hidden')).toBe('true');
    expect(dashboard.getAttribute('role')).toBe('region');
  });
});
