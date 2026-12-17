/**
 * Each step the visitor moves to is an entry of the browser's history (#63), so that its Back and
 * Forward buttons go from step to step, and Back from the first step leaves the tool. An entry holds
 * the step alone, under this load of the page: the address does not change, and nothing is stored,
 * so that a reload starts again.
 */
import { canReach, STEPS, type Given, type Step } from './step-flow.ts';

interface StepEntry {
  /** The load of the page that made the entry: one left by an earlier load, before a reload, is not this visit's. */
  visit: string;
  step: Step;
  /** Its place among this visit's entries, from 0 for the one the page opened on: it tells Back from Forward. */
  index: number;
  /**
   * The source image in use when the entry was made, by the number of its selection, 0 for none.
   * A step past the image belongs to that image: its entry is passed over once another is in use.
   */
  image: number;
}

/** Where the visitor is: the step shown, the number of the source image in use, and what they have given. */
export interface HistoryPlace {
  step: Step;
  image: number;
  given: Given;
}

/**
 * Makes the entry the page opens on, and answers Back and Forward by having `show` show the step
 * of an entry. Returns how to add an entry for the step shown, or rewrite the one shown to it.
 */
export function createStepHistory(present: () => HistoryPlace, show: (step: Step) => void) {
  const VISIT = crypto.randomUUID();
  /** The place of the entry shown among this visit's entries. */
  let entryIndex = 0;
  /** The entry of the step shown at the entry shown, for the source image in use. */
  const entryFor = (): StepEntry => {
    const { step, image } = present();
    return { visit: VISIT, step, index: entryIndex, image };
  };
  history.replaceState(entryFor(), '');

  const isStepEntry = (state: unknown): state is StepEntry => (state as StepEntry | null)?.visit === VISIT;

  /** Whether an entry's step can be shown now: the name and the image for any image; a later step only for the image it was reached with, and once in reach. */
  const entryHolds = (entry: StepEntry): boolean =>
    STEPS.indexOf(entry.step) <= STEPS.indexOf('image') ||
    (entry.image === present().image && canReach(entry.step, present().given));

  /*
   * Back and Forward show the step of the entry, with the inputs and choices as they are now, and push
   * no entry. An entry that no longer holds (a step past the image, reached with an image since removed
   * or replaced, or out of reach until the image in use is read), or whose step is the one shown, is
   * passed over in the same direction. A press past the last entry that holds, going forward, still
   * does nothing: the browser has no later entry to go on to. This visit's first entry is the name,
   * which always holds. The entries of an earlier load, before a reload, are passed over backwards: a
   * reload starts again, so Back from the name leaves the tool, and Forward into what was left of an
   * earlier load comes back to this visit's first entry.
   */
  window.addEventListener('popstate', ({ state }) => {
    if (!isStepEntry(state)) {
      history.go(-1);
      return;
    }
    const direction = Math.sign(state.index - entryIndex);
    entryIndex = state.index;
    if (direction !== 0 && (state.step === present().step || !entryHolds(state))) {
      history.go(direction);
      return;
    }
    show(state.step);
  });

  return {
    /** Adds an entry for the step shown, after the one shown. */
    add(): void {
      entryIndex++;
      history.pushState(entryFor(), '');
    },
    /**
     * Rewrites the entry shown once an image is given or removed: to the step the visitor is brought
     * back to, and for the image now in use, so that Back from there does not lead to the step the
     * entry held for the image before.
     */
    rewrite(): void {
      history.replaceState(entryFor(), '');
    },
  };
}
