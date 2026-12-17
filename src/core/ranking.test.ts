/**
 * The ranking of the marks (#42): the candidates by closeness to the source image, as the model's
 * image encoder sees both, tested on hand-written vectors.
 */
import { expect, it } from 'vitest';
import { rankByCloseness } from './ranking.ts';

it('puts the candidates by decreasing cosine to the image, whatever the length of their vectors', () => {
  const image = [1, 0, 0];
  const candidates = [
    [0, 1, 0], // cosine 0
    [10, 10, 0], // cosine 0.707
    [2, 0, 0], // cosine 1
    [-1, 0, 0], // cosine -1
  ];

  expect(rankByCloseness(image, candidates)).toEqual([2, 1, 0, 3]);
});

it('breaks ties by the order the candidates are given in, their declaration order', () => {
  const image = [1, 1];
  const candidates = [
    [0, 1],
    [1, 0],
    [3, 3],
    [1, 0],
  ];

  expect(rankByCloseness(image, candidates)).toEqual([2, 0, 1, 3]);
});

it('keeps every candidate, once each', () => {
  const candidates = Array.from({ length: 21 }, (_, rank) => [Math.cos(rank), Math.sin(rank), rank % 3]);

  const order = rankByCloseness([0.3, 0.2, 0.9], candidates);

  expect([...order].sort((a, b) => a - b)).toEqual(candidates.map((_, rank) => rank));
});

it('takes the vectors as the model gives them, typed arrays', () => {
  expect(rankByCloseness(new Float32Array([0, 1]), [new Float32Array([1, 0]), new Float32Array([0, 2])])).toEqual([
    1, 0,
  ]);
});
