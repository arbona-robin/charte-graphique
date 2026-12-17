/**
 * The dashboard, `<arbona-dashboard>` (#32, #53): at the foot of the left column, what the model does
 * in the visitor's browser, in two short lines. It hears the model worker's normalized events, whose
 * step names it knows (model-events.ts), and is given its texts; it knows nothing else of the tool,
 * so that it can move into the shared core of the arbona.app tools.
 *
 * The first line says what it does now: downloading the model (from the network or the browser's
 * cache), each step of a reading by name, and "model loaded" at rest. The second holds a heap of
 * sand dashes and one value: what is received of the model while loading, the last duration
 * measured while computing, and at rest the page's requests during the reading, none said as what
 * it proves, that the image has not left the browser. Each value carries its full sentence as a
 * tooltip. A value the browser does not give is never estimated. The engine is no measure but a fact
 * of the worker's configuration, WebAssembly in the browser (ADR 0008). The requests are the page's
 * only: the browser does not show the page those of the worker.
 *
 * Each phase shows at least a second, so that it can be read: phases that come faster wait their
 * turn, and none is skipped. What it hears is kept at once; only what it shows waits.
 *
 * The heap is cool sand while loading and at rest, filled from its bottom row with the bytes
 * received; warm while computing, a wave running up it, which `prefers-reduced-motion` stills.
 */
import { STEPS, type ModelEvent } from '../model/model-events.ts';
import './arbona-dashboard.css';

/** The texts of the dashboard, in one language: the tool gives them from its message catalogue. */
export interface DashboardMessages {
  label: string;
  /** What it does now, beside the steps, which say themselves. */
  doing: { loading: string; loadingFromCache: string; rest: string };
  steps: { decoding: string; reading: string; ranking: string };
  origins: { network: string; cache: string };
  received: string;
  megabytesOf: (received: string, total: string) => string;
  engineValue: string;
  milliseconds: (value: string) => string;
  lastReading: string;
  lastRanking: string;
  requests: string;
  requestCount: (count: number) => string;
  nothingSent: string;
}

type DashboardState = 'loading' | 'computing' | 'rest';

/** The dashes of the heap, four across and three high. */
const HEAP_DASHES = 12;
/** The order the heap fills in, from its bottom row up, as sand settles. */
const FILL_ORDER = [8, 9, 10, 11, 4, 5, 6, 7, 0, 1, 2, 3];
/** The least time a phase shows, so that it can be read. A working value. */
const MIN_PHASE_MS = 1000;
/** The steps of a reading, in order, by the names the worker gives them. */
const READING_STEPS = [STEPS.decoding, STEPS.reading] as const;
/** The steps the dashboard names, by the names the worker gives them: those of a reading, and the ranking of images that may follow it. */
const STEP_KEYS = { [STEPS.decoding]: 'decoding', [STEPS.reading]: 'reading', [STEPS.ranking]: 'ranking' } as const;
type StepName = keyof typeof STEP_KEYS;
const isNamed = (name: string): name is StepName => name in STEP_KEYS;
/** Sand, as the Arbona brand gives it: cool tones for loading and rest, warm for computing. */
const COOL = ['--sand-3', '--sand-4', '--sand-5', '--sand-6'];
const WARM = ['--sand-1', '--sand-2'];

/** What the dashboard shows of a phase: its words, its heap, and its value with its sentence. */
interface View {
  doing: string;
  sand: 'cool' | 'warm';
  /** How many dashes of the heap are filled; while computing, the wave runs instead. */
  filled: number;
  moving: boolean;
  value: string;
  sentence: string;
}

export class ArbonaDashboard extends HTMLElement {
  private text?: DashboardMessages;
  private number: (value: number) => string = String;
  private state: DashboardState | 'empty' = 'empty';
  /** Bytes received and expected of each file of the model, by its name, and where they came from. */
  private files = new Map<string, { received: number; total: number; origin: 'network' | 'cache' }>();
  private modelInMemory = false;
  /** The steps of the reading under way that are done, with their measured duration. */
  private stepsDone = new Map<string, number>();
  /** The step under way since its start, and how many of its items are done, out of how many, when it says. */
  private underWay?: { name: StepName; done?: number; total?: number };
  private lastReading?: { durationMs: number; requests?: number };
  /** The duration of the last ranking of images, which the rest shows beside the last reading. */
  private lastRanking?: number;
  /** Whether the result the tool shows was read by the model here: when not, no reading is shown. */
  private shownReading = true;
  /** The page's resources of the last minute, as the browser reports them: none when it cannot measure them. */
  private resources?: { startTime: number }[];
  /** The phase announced to assistive technology, which hears a change of phase, never every byte. */
  private announced = document.createElement('span');
  /** The phase shown, the phases waiting their turn, and the timer of the shown one's least time. */
  private shown?: View;
  private waiting: View[] = [];
  private turn?: ReturnType<typeof setTimeout>;

  constructor() {
    super();
    this.announced.className = 'dashboard-announced';
    this.announced.setAttribute('aria-live', 'polite');
    if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('resource')) {
      let seen: { startTime: number }[] = [];
      this.resources = seen;
      new PerformanceObserver((list) => {
        const minuteAgo = performance.now() - 60_000;
        seen = [...seen.filter(({ startTime }) => startTime >= minuteAgo), ...list.getEntries()];
        this.resources = seen;
      }).observe({ type: 'resource', buffered: true });
    }
  }

  connectedCallback(): void {
    this.setAttribute('role', 'region');
    this.render();
  }

  /** Whether the result the tool shows was read by the model here. The example of a tool, read in advance, was not: no reading is shown for it. */
  set readingShown(shown: boolean) {
    this.shownReading = shown;
    this.render();
  }

  /** Gives the dashboard its texts, and the way numbers are written to the tenth, in one language. */
  speak(text: DashboardMessages, tenths: (value: number) => string): void {
    this.text = text;
    this.number = tenths;
    // A new language says the state heard at once: the phases waiting, in the old words, give way to it.
    if (this.shown && this.state !== 'empty') {
      this.setAttribute('aria-label', text.label);
      this.waiting = [];
      this.show(this.view(text), true);
    } else this.render();
  }

  /** Hears one event of the model worker. */
  hear(event: ModelEvent): void {
    switch (event.type) {
      case 'download-progress':
        this.files.set(event.file, { received: event.received, total: event.total, origin: event.origin });
        this.state = 'loading';
        break;
      case 'ready':
        this.modelInMemory = true;
        this.startReading();
        break;
      case 'started':
        // The loading of the model is a step of its own, which the loading state shows.
        if (!isNamed(event.name)) break;
        // A step that starts while nothing is computed starts a task of its own: a reading, or a ranking.
        if (this.state !== 'computing') this.startReading();
        this.underWay = { name: event.name };
        break;
      case 'progress':
        if (this.underWay?.name === event.name)
          this.underWay = { name: event.name, done: event.done, total: event.total };
        break;
      case 'step':
        if (!isNamed(event.name)) break;
        // A step of a new task, its start not heard, starts that task.
        if (this.state !== 'computing') this.startReading();
        this.stepsDone.set(event.name, event.durationMs);
        if (this.underWay?.name === event.name) this.underWay = undefined;
        break;
      case 'ranked':
        this.lastRanking = event.durationMs;
        this.state = 'rest';
        break;
      case 'done':
        this.lastReading = { durationMs: event.durationMs, requests: this.requestsInTheLast(event.durationMs) };
        this.state = 'rest';
        break;
      case 'error':
        // What a broken download had received is no part of the next one.
        if (event.kind === 'download') this.files.clear();
        this.state = this.modelInMemory ? 'rest' : 'empty';
        break;
    }
    this.render();
  }

  private startReading(): void {
    this.state = 'computing';
    this.stepsDone.clear();
    this.underWay = undefined;
  }

  /** The requests of the page that started in the last milliseconds of a reading, as the browser counted them. */
  private requestsInTheLast(durationMs: number): number | undefined {
    if (!this.resources) return undefined;
    const since = performance.now() - durationMs;
    return this.resources.filter(({ startTime }) => startTime >= since).length;
  }

  /** What is received of the files of the model that have reported, and their total: 0 while it is unknown. */
  private loaded(): { received: number; total: number; knownTotal: boolean } {
    const files = [...this.files.values()];
    return {
      received: files.reduce((sum, { received }) => sum + received, 0),
      total: files.reduce((sum, { total }) => sum + total, 0),
      knownTotal: files.every(({ total }) => total > 0),
    };
  }

  /** Takes in what was heard: the state at once, the phase shown in its turn. */
  private render(): void {
    this.dataset.state = this.state;
    const text = this.text;
    if (!text || this.state === 'empty') {
      this.waiting = [];
      this.shown = undefined;
      clearTimeout(this.turn);
      this.turn = undefined;
      this.replaceChildren(this.announced);
      return;
    }
    this.setAttribute('aria-label', text.label);
    const view = this.view(text);
    // The same phase, its figures moved on: it is updated where it stands, shown or waiting.
    const last = this.waiting.at(-1) ?? this.shown;
    if (last && last.doing === view.doing) {
      if (this.waiting.length > 0) this.waiting[this.waiting.length - 1] = view;
      else this.show(view, false);
      return;
    }
    this.waiting.push(view);
    if (!this.turn) this.next();
  }

  /** Shows the next phase waiting, and holds it its least time. */
  private next(): void {
    const view = this.waiting.shift();
    if (!view) {
      this.turn = undefined;
      return;
    }
    this.show(view, true);
    this.turn = setTimeout(() => this.next(), MIN_PHASE_MS);
  }

  /** Draws a phase: its words, its heap, and its value with its sentence; a new phase is announced. */
  private show(view: View, newPhase: boolean): void {
    this.shown = view;
    if (newPhase && this.announced.textContent !== view.doing) this.announced.textContent = view.doing;
    const doing = Object.assign(document.createElement('span'), {
      className: 'dashboard-doing',
      textContent: view.doing,
    });
    // Assistive technology hears the phase once, from the announcement.
    doing.setAttribute('aria-hidden', 'true');
    const value = Object.assign(document.createElement('span'), {
      className: 'dashboard-value',
      textContent: view.value,
    });
    if (view.sentence) value.title = view.sentence;
    const line = document.createElement('span');
    line.className = 'dashboard-line';
    line.append(this.heap(view), value);
    this.replaceChildren(this.announced, doing, line);
  }

  /** What the state heard last shows. */
  private view(text: DashboardMessages): View {
    const ms = (value: number) => text.milliseconds(this.number(Math.round(value)));
    if (this.state === 'loading') {
      const { received, total, knownTotal } = this.loaded();
      const fromCache = [...this.files.values()].every(({ origin }) => origin === 'cache');
      const megabytes = knownTotal
        ? text.megabytesOf(this.number(received / 1e6), this.number(total / 1e6))
        : undefined;
      return {
        doing: fromCache ? text.doing.loadingFromCache : text.doing.loading,
        sand: 'cool',
        filled: knownTotal && total > 0 ? Math.round((received / total) * HEAP_DASHES) : 0,
        moving: false,
        value: megabytes ?? '—',
        sentence: [
          megabytes && `${text.received} ${megabytes}`,
          text.origins[fromCache ? 'cache' : 'network'],
          text.engineValue,
        ]
          .filter(Boolean)
          .join(' · '),
      };
    }
    if (this.state === 'computing') {
      // The step heard starting; without one, a ranking that has just finished, or the first step of a reading not yet done.
      const underWay: StepName =
        this.underWay?.name ??
        (this.stepsDone.has(STEPS.ranking)
          ? STEPS.ranking
          : (READING_STEPS.find((step) => !this.stepsDone.has(step)) ?? STEPS.reading));
      const done = [...this.stepsDone];
      const counted =
        this.underWay?.total !== undefined ? `${this.underWay.done ?? 0} / ${this.underWay.total}` : undefined;
      return {
        doing: `${text.steps[STEP_KEYS[underWay]]}…`,
        sand: 'warm',
        filled: 0,
        moving: true,
        value: counted ?? (done.length > 0 ? ms(done.at(-1)![1]) : '…'),
        sentence: done
          .map(([step, durationMs]) => `${text.steps[STEP_KEYS[step as StepName]]} ${ms(durationMs)}`)
          .join(' · '),
      };
    }
    const reading = this.shownReading ? this.lastReading : undefined;
    const durations = reading
      ? [
          `${text.lastReading} ${ms(reading.durationMs)}`,
          ...(this.lastRanking !== undefined ? [`${text.lastRanking} ${ms(this.lastRanking)}`] : []),
        ]
      : [];
    const requests = reading?.requests;
    return {
      doing: text.doing.rest,
      sand: 'cool',
      filled: HEAP_DASHES,
      moving: false,
      value: !reading ? '' : requests === undefined ? ms(reading.durationMs) : text.requestCount(requests),
      // No request says what it proves; any other count is given as it is, with nothing claimed of it.
      sentence: [
        ...(requests === undefined ? [] : [requests === 0 ? text.nothingSent : `${text.requests}\u00a0: ${requests}`]),
        ...durations,
      ].join(' · '),
    };
  }

  /** The heap of sand dashes, four across and three high, filled from its bottom row, or moving with a wave. */
  private heap(view: View): HTMLElement {
    const ramp = view.sand === 'warm' ? WARM : COOL;
    const heap = document.createElement('span');
    heap.className = `dashboard-heap${view.moving ? ' is-moving' : ''}`;
    heap.setAttribute('aria-hidden', 'true');
    const filled = new Set(FILL_ORDER.slice(0, view.filled));
    for (let index = 0; index < HEAP_DASHES; index++) {
      const dash = document.createElement('span');
      dash.className = 'dashboard-dash';
      // Sand alone: a dash not yet filled is the same sand, faint.
      dash.style.backgroundColor = `var(${ramp[index % ramp.length]})`;
      // The wave rises from the bottom row, along each row.
      dash.style.setProperty('--wave', String((2 - Math.floor(index / 4)) * 3 + (index % 4)));
      if (filled.has(index)) dash.classList.add('is-filled');
      heap.append(dash);
    }
    return heap;
  }
}

if (!customElements.get('arbona-dashboard')) customElements.define('arbona-dashboard', ArbonaDashboard);
