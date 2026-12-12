/**
 * The step-by-step flow of the page (#46): the seven steps in order, the one shown, and how
 * far the visitor has come. A step is done once the visitor has reached past it and can still
 * reach it; the current one is the one shown; the others are ahead and cannot be reached.
 */

export const STEPS = ['name', 'image', 'reading', 'palette', 'typography', 'mark', 'export'] as const;

export type Step = (typeof STEPS)[number];

/** Where the visitor is: the step shown, and the furthest step reached. */
export interface Flow {
  current: Step;
  furthest: Step;
}

/** What the visitor has given so far, on which the steps after the image depend. */
export interface Given {
  /** A source image is in place. */
  image: boolean;
  /** An intent is read in it: the brand guide exists. */
  intent: boolean;
}

/** Each step as the page shows it in its column. */
export type StepState = 'done' | 'current' | 'ahead';

const rank = (step: Step) => STEPS.indexOf(step);

export function startFlow(): Flow {
  return { current: 'name', furthest: 'name' };
}

/** Whether a step can be shown: the reading needs an image, the steps after it the intent read in it. */
export function canReach(step: Step, given: Given): boolean {
  if (rank(step) <= rank('image')) return true;
  if (step === 'reading') return given.image;
  return given.intent;
}

export function stepState(flow: Flow, step: Step, given: Given): StepState {
  if (step === flow.current) return 'current';
  return rank(step) <= rank(flow.furthest) && canReach(step, given) ? 'done' : 'ahead';
}

/** Shows a step, if it can be reached; the flow stays as it is otherwise. */
export function goTo(flow: Flow, step: Step, given: Given): Flow {
  if (!canReach(step, given)) return flow;
  return { current: step, furthest: rank(step) > rank(flow.furthest) ? step : flow.furthest };
}

/**
 * The flow once the source image is removed or replaced: the visitor is brought back to the
 * image if they were past it, and nothing after the image counts as reached.
 */
export function withoutImage(flow: Flow): Flow {
  const notPastImage = (step: Step): Step => (rank(step) > rank('image') ? 'image' : step);
  return { current: notPastImage(flow.current), furthest: notPastImage(flow.furthest) };
}
