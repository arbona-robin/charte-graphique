/**
 * Chladni-like standing wave on a vibrating plate.
 * Sand gathers where the amplitude is close to zero (the nodal lines).
 */

/**
 * @typedef {Object} Wave
 * @property {number} m  Number of half-waves along one axis.
 * @property {number} n  Number of half-waves along the other axis.
 * @property {number[]} phase  Four phase offsets [xn, ym, xm, yn], in radians.
 */

/** @returns {Wave} */
export function createWave(m, n) {
  return { m, n, phase: [0, 0, 0, 0] };
}

/**
 * Signed amplitude of the plate at (x, y).
 * @param {number} x
 * @param {number} y
 * @param {Wave} wave
 * @param {number} mix  Weight of the second mode (1 gives a symmetric plate).
 */
export function plateAmplitude(x, y, wave, mix) {
  const { m, n, phase } = wave;
  return (
    Math.sin(Math.PI * n * x + phase[0]) * Math.sin(Math.PI * m * y + phase[1]) +
    mix * Math.sin(Math.PI * m * x + phase[2]) * Math.sin(Math.PI * n * y + phase[3])
  );
}

/**
 * Changes the wave numbers while keeping the pattern in place at a focal point:
 * the phases absorb the change so the figure reshapes around that point.
 * @param {Wave} wave  Mutated in place.
 * @param {number} m
 * @param {number} n
 * @param {{x: number, y: number}} focal  In field coordinates.
 */
export function retuneWave(wave, m, n, focal) {
  const dm = m - wave.m;
  const dn = n - wave.n;
  wave.phase[0] -= Math.PI * focal.x * dn;
  wave.phase[1] -= Math.PI * focal.y * dm;
  wave.phase[2] -= Math.PI * focal.x * dm;
  wave.phase[3] -= Math.PI * focal.y * dn;
  wave.m = m;
  wave.n = n;
}

/** Nominal frequency of a figure, used as its label. */
export function frequencyHz(m, n) {
  return Math.round(27.5 * (m * m + n * n));
}
