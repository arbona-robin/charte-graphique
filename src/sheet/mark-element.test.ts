// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { markElement } from './mark-element.ts';

/** A mark cut by a frame it names inside itself, as the hatching draws it. */
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><clipPath id="hatching-ab"><rect x="8" y="8" width="84" height="84"/></clipPath><g clip-path="url(#hatching-ab)"><path d="M0 0 L100 100"/></g></svg>';

const cutOf = (mark: Element) => ({
  id: mark.querySelector('clipPath')!.id,
  named: mark.querySelector('g')!.getAttribute('clip-path'),
});

describe('a mark drawn in the page', () => {
  it('is cut by its own frame, never by that of another copy of the same mark, which may stand in a hidden step', () => {
    const [first, second] = [cutOf(markElement(svg)), cutOf(markElement(svg))];

    expect(first.id).not.toBe(second.id);
    expect(first.named).toBe(`url(#${first.id})`);
    expect(second.named).toBe(`url(#${second.id})`);
  });

  it('is otherwise drawn as its SVG document holds it', () => {
    const mark = markElement(svg);

    expect(mark.getAttribute('viewBox')).toBe('0 0 100 100');
    expect(mark.querySelector('path')!.getAttribute('d')).toBe('M0 0 L100 100');
  });
});
