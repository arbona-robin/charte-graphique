/**
 * Each step the visitor moves to is an entry of the browser's history (#63), so that its Back and
 * Forward buttons go from step to step, and Back from the first step leaves the tool. An entry holds
 * the step alone, under this load of the page: moving to a step leaves the address as it is, and
 * nothing is stored, so that a reload starts again. An entry made before a switch of language in
 * place holds the address of the language before: landed on again, shown or passed over, it is
 * given the address of the language in use, so that a reload opens the language the visitor reads.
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

/** Where the visitor is: the step shown, the number of the source image in use, what they have given, and the address of the page's language. */
interface HistoryPlace {
  step: Step;
  image: number;
  given: Given;
  address: string;
}

/**
 * Makes the entry the page opens on, and answers Back and Forward by having `show` show the step
 * of an entry. Returns how to add an entry for the step shown, or rewrite the one shown to it.
 */
export function createStepHistory(present: () => HistoryPlace, show: (step: Step) => void) {
  const visit = crypto.randomUUID();
  /** The place of the entry shown among this visit's entries. */
  let entryIndex = 0;
  /** The entry of the step shown at the entry shown, for the source image in use. */
  const entryFor = (): StepEntry => {
    const { step, image } = present();
    return { visit, step, index: entryIndex, image };
  };
  history.replaceState(entryFor(), '');

  const isStepEntry = (state: unknown): state is StepEntry => (state as StepEntry | null)?.visit === visit;

  /** Whether an entry's step can be shown now: the name and the image for any image; a later step only for the image it was reached with, and once in reach. */
  const entryHolds = (entry: StepEntry): boolean =>
    STEPS.indexOf(entry.step) <= STEPS.indexOf('image') ||
    (entry.image === present().image && canReach(entry.step, present().given));

  /*
   * Back and Forward show the step of the entry, with the inputs and choices as they are now, and push no entry. An
   * entry that no longer holds, or whose step is the one shown, is passed over in the same direction; past the last
   * that holds, Forward does nothing. An entry of an earlier load is passed over backwards: a reload starts again at
   * the name, so Back from it leaves the tool, and Forward into an earlier load comes back to this visit's first entry.
   */
  window.addEventListener('popstate', ({ state }) => {
    if (!isStepEntry(state)) {
      history.go(-1);
      return;
    }
    // Every entry of this visit landed on takes the address of the language in use, even one passed over: where
    // there is nowhere further to go, the browser stays on it.
    if (location.pathname !== present().address) history.replaceState(state, '', present().address);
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
