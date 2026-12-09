/**
 * Grain simulation: each grain takes a random step whose length grows with
 * the plate amplitude under it, so grains drift until they rest on nodal lines.
 * Grains are stored as a flat Float32Array [u0, w0, u1, w1, …] in [0, 1]².
 */

/** @param {number} count  @param {() => number} [random] */
export function createGrains(count, random = Math.random) {
  const grains = new Float32Array(count * 2);
  for (let i = 0; i < grains.length; i++) grains[i] = random();
  return grains;
}

/**
 * Advances every grain by one step.
 * @param {Float32Array} grains
 * @param {(u: number, w: number) => number} amplitudeAt
 * @param {Object} state
 * @param {number} state.shake   0 (at rest) to 1 (fully shaken).
 * @param {number} state.aspect  Width / height of the surface.
 * @param {Object} params        See `sand` in the site config.
 * @param {() => number} [random]
 */
export function stepGrains(grains, amplitudeAt, { shake, aspect }, params, random = Math.random) {
  const reach = params.baseStep + params.shakeStep * shake;
  const drift = params.restDrift + params.shakeDrift * shake;
  for (let i = 0; i < grains.length; i += 2) {
    const amplitude = Math.abs(amplitudeAt(grains[i], grains[i + 1]));
    const angle = random() * Math.PI * 2;
    // Squared amplitude: grains far from a line travel, grains on a line barely move.
    const distance = reach * (2 * amplitude * amplitude + drift);
    let u = grains[i] + (Math.cos(angle) * distance) / aspect;
    let w = grains[i + 1] + Math.sin(angle) * distance;
    if (u < 0 || u > 1) u = random();
    if (w < 0 || w > 1) w = random();
    grains[i] = u;
    grains[i + 1] = w;
  }
}

/** Small seeded generator (mulberry32), for figures that must be reproducible. */
export function seededRandom(seed) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
