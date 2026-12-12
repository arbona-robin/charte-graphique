import { describe, expect, it } from 'vitest';
import { goTo, startFlow, STEPS, stepState, withoutImage, type Flow, type Given } from './step-flow.ts';

const NOTHING: Given = { image: false, intent: false };
const IMAGE: Given = { image: true, intent: false };
const READ: Given = { image: true, intent: true };

/** The state of every step, in order. */
const states = (flow: Flow, given: Given) => STEPS.map((step) => stepState(flow, step, given));

describe('the step-by-step flow', () => {
  it('starts at the name, every other step ahead', () => {
    expect(states(startFlow(), NOTHING)).toEqual(['current', 'ahead', 'ahead', 'ahead', 'ahead', 'ahead', 'ahead']);
  });

  it('marks a step done once the visitor has moved past it', () => {
    const flow = goTo(startFlow(), 'image', NOTHING);

    expect(states(flow, NOTHING)).toEqual(['done', 'current', 'ahead', 'ahead', 'ahead', 'ahead', 'ahead']);
  });

  it('reaches the reading only with an image, and the steps after it only once the image is read', () => {
    const atImage = goTo(startFlow(), 'image', NOTHING);

    expect(goTo(atImage, 'reading', NOTHING)).toEqual(atImage);
    expect(goTo(atImage, 'palette', IMAGE)).toEqual(atImage);
    expect(goTo(atImage, 'reading', IMAGE).current).toBe('reading');
    expect(goTo(atImage, 'palette', READ).current).toBe('palette');
  });

  it('keeps the steps reached when the visitor goes back, as steps done', () => {
    let flow = startFlow();
    for (const step of ['image', 'reading', 'palette', 'typography'] as const) flow = goTo(flow, step, READ);

    flow = goTo(flow, 'name', READ);

    expect(states(flow, READ)).toEqual(['current', 'done', 'done', 'done', 'done', 'ahead', 'ahead']);
  });

  it('puts the steps after the image out of reach once the image is removed, and brings the visitor back to it', () => {
    let flow = startFlow();
    for (const step of ['image', 'reading', 'palette', 'typography'] as const) flow = goTo(flow, step, READ);

    flow = withoutImage(flow);

    expect(states(flow, NOTHING)).toEqual(['done', 'current', 'ahead', 'ahead', 'ahead', 'ahead', 'ahead']);
  });

  it('leaves a visitor who is before the image where they are, the image the furthest step reached', () => {
    expect(withoutImage(startFlow())).toEqual(startFlow());

    let flow = startFlow();
    for (const step of ['image', 'reading', 'palette', 'name'] as const) flow = goTo(flow, step, READ);

    expect(withoutImage(flow)).toEqual({ current: 'name', furthest: 'image' });
  });
});
