/**
 * The dashboard, `<arbona-dashboard>` (#32): a thin band at the foot of the page that shows, in
 * measured values only, what the model does in the visitor's browser. It hears the model worker's
 * normalized events, whose step names it knows (model-events.ts), and is given its texts; it knows
 * nothing else of the tool, so that it can move into the shared core of the arbona.app tools.
 *
 * Three states: loading (where the model's files come from, what is received of them, where it
 * runs), computing (the step under way, the duration of each step done) and at rest (the model in
 * memory, the duration of the last reading, and the page's requests during it: none said as what
 * it proves, that the image has not left the browser). Before any event it shows nothing. A value the browser does not
 * give is hidden, never estimated. The engine is no measure but a fact of the worker's
 * configuration, WebAssembly in the browser (ADR 0008). The requests are the page's only: the
 * browser does not show the page those of the worker, which the airplane mode checks instead.
 *
 * Drawn in sand dashes: cool while loading and at rest, warm while computing. The dashes fill
 * with the measured progress, at its own pace, and never move on their own: there is no motion
 * for `prefers-reduced-motion` to stop.
 */
import { STEPS, type ModelEvent } from '../model/model-events.ts';
import './arbona-dashboard.css';

/** The texts of the dashboard, in one language: the tool gives them from its message catalogue. */
export interface DashboardMessages {
  label: string;
  states: Record<DashboardState, string>;
  origin: string;
  origins: { network: string; cache: string };
  received: string;
  megabytesOf: (received: string, total: string) => string;
  engine: string;
  engineValue: string;
  step: string;
  steps: { decoding: string; reading: string; ranking: string };
  milliseconds: (value: string) => string;
  model: string;
  inMemory: string;
  lastReading: string;
  lastRanking: string;
  requests: string;
  nothingSent: string;
}

type DashboardState = 'loading' | 'computing' | 'rest';

/** How many dashes the progress of the download takes; the computing takes one per step. */
const LOADING_DASHES = 24;
/** The steps of a reading, in order, by the names the worker gives them. */
const READING_STEPS = [STEPS.decoding, STEPS.reading] as const;
/** The steps the dashboard names, by the names the worker gives them: those of a reading, and the ranking of images that may follow it. */
const STEP_KEYS = { [STEPS.decoding]: 'decoding', [STEPS.reading]: 'reading', [STEPS.ranking]: 'ranking' } as const;
type StepName = keyof typeof STEP_KEYS;
const isNamed = (name: string): name is StepName => name in STEP_KEYS;
/** Sand, as the Arbona brand gives it: cool tones for loading and rest, warm for computing. */
const COOL = ['--sand-3', '--sand-4', '--sand-5', '--sand-6'];
const WARM = ['--sand-1', '--sand-2'];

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
  /** The state last announced to assistive technology, which hears a change of state, never every byte. */
  private announced = document.createElement('span');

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
    // The page leaves the band room at its foot, whatever its height: it grows on a phone.
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => document.documentElement.style.setProperty('--arbona-dashboard-height', `${this.offsetHeight}px`)).observe(this);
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
    this.render();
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
        if (this.underWay?.name === event.name) this.underWay = { name: event.name, done: event.done, total: event.total };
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

  private render(): void {
    this.dataset.state = this.state;
    const text = this.text;
    if (!text || this.state === 'empty') {
      this.replaceChildren(this.announced);
      return;
    }
    this.setAttribute('aria-label', text.label);
    if (this.announced.textContent !== text.states[this.state]) this.announced.textContent = text.states[this.state];

    const stateName = Object.assign(document.createElement('span'), { className: 'dashboard-state', textContent: text.states[this.state] });
    // Assistive technology reads the state once, from the announcement.
    stateName.setAttribute('aria-hidden', 'true');
    const left = document.createElement('div');
    left.className = 'dashboard-left';
    left.append(stateName, this.dashes());

    const values = document.createElement('div');
    values.className = 'dashboard-values';
    values.append(...this.indicators(text));

    this.replaceChildren(this.announced, left, values);
  }

  /** The indicators of the state shown, each a label and its value; one the browser cannot measure is hidden. */
  private indicators(text: DashboardMessages): HTMLElement[] {
    const ms = (value: number) => text.milliseconds(this.number(Math.round(value)));
    if (this.state === 'loading') {
      const { received, total, knownTotal } = this.loaded();
      const fromCache = [...this.files.values()].every(({ origin }) => origin === 'cache');
      return [
        indicator('origin', text.origin, text.origins[fromCache ? 'cache' : 'network']),
        indicator('received', text.received, text.megabytesOf(this.number(received / 1e6), this.number(total / 1e6)), knownTotal),
        indicator('engine', text.engine, text.engineValue),
      ];
    }
    if (this.state === 'computing') {
      // The step heard starting; without one, a ranking that has just finished, or the first step of a reading not yet done.
      const underWay: StepName =
        this.underWay?.name ?? (this.stepsDone.has(STEPS.ranking) ? STEPS.ranking : (READING_STEPS.find((step) => !this.stepsDone.has(step)) ?? STEPS.reading));
      return [
        indicator('step', text.step, text.steps[STEP_KEYS[underWay]]),
        ...[...this.stepsDone].map(([step, durationMs]) => indicator(STEP_KEYS[step as StepName], text.steps[STEP_KEYS[step as StepName]], ms(durationMs))),
      ];
    }
    const reading = this.shownReading ? this.lastReading : undefined;
    return [
      indicator('model', text.model, text.inMemory),
      indicator('last-reading', text.lastReading, reading ? ms(reading.durationMs) : '', reading !== undefined),
      indicator('last-ranking', text.lastRanking, this.lastRanking !== undefined ? ms(this.lastRanking) : '', this.lastRanking !== undefined && this.shownReading),
      // No request says what it proves, in the ink of a value; any other count is given as it is, with nothing claimed of it.
      reading?.requests === 0
        ? indicator('requests', '', text.nothingSent)
        : indicator('requests', text.requests, String(reading?.requests ?? ''), reading?.requests !== undefined),
    ];
  }

  /** The row of dashes: the bytes received while loading, the steps done while computing, full at rest. */
  private dashes(): HTMLElement {
    let count = LOADING_DASHES;
    let filled = count;
    if (this.state === 'loading') {
      const { received, total } = this.loaded();
      filled = total > 0 ? Math.round((received / total) * count) : 0;
    } else if (this.state === 'computing') {
      // A step that counts its items fills a dash for each one done; a reading, a dash for each of its steps.
      const counted = this.underWay?.total !== undefined;
      count = counted ? this.underWay!.total! : READING_STEPS.length;
      filled = counted ? this.underWay!.done! : this.stepsDone.size;
    }
    const ramp = this.state === 'computing' ? WARM : COOL;
    const row = document.createElement('span');
    row.className = 'dashboard-dashes';
    row.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < count; index++) {
      const dash = document.createElement('span');
      dash.className = 'dashboard-dash';
      // Sand alone: a dash not yet filled is the same sand, faint.
      dash.style.backgroundColor = `var(${ramp[index % ramp.length]})`;
      if (index < filled) dash.classList.add('is-filled');
      row.append(dash);
    }
    return row;
  }
}

/** One indicator: its label, lighter, and its value; hidden when the browser could not measure it. */
function indicator(name: string, label: string, value: string, measured = true): HTMLElement {
  const pair = document.createElement('span');
  pair.className = 'dashboard-indicator';
  pair.dataset.indicator = name;
  pair.hidden = !measured;
  pair.append(Object.assign(document.createElement('span'), { className: 'dashboard-label', textContent: label }), ' ', Object.assign(document.createElement('span'), { className: 'dashboard-value', textContent: value }));
  return pair;
}

if (!customElements.get('arbona-dashboard')) customElements.define('arbona-dashboard', ArbonaDashboard);
