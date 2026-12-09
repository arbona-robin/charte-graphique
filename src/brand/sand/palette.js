/**
 * Sand colours. The ramp lives in tokens.css (--sand-1 … --sand-6);
 * these helpers read it and decide which band a grain belongs to.
 */

export const RAMP_SIZE = 6;

/**
 * Resolves a CSS custom property to an "rgb(…)" string in the context of `host`.
 * A probe element is needed because custom properties holding light-dark()
 * are not resolved by getComputedStyle().getPropertyValue().
 */
export function readColor(host, property) {
  const probe = document.createElement('span');
  probe.style.cssText = `display:none;color:var(${property})`;
  host.appendChild(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

/** @returns {string[]} The six sand colours, centre first. */
export function readSandRamp(host) {
  return Array.from({ length: RAMP_SIZE }, (_, i) => readColor(host, `--sand-${i + 1}`));
}

/** True when an "rgb(r, g, b)" colour is dark enough to be a night background. */
export function isDark(rgb) {
  const [r, g, b] = rgb.match(/[\d.]+/g).map(Number);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
}

/** Everything the sand needs from CSS: plain data, so it can be sent to a worker. */
export function readSandTheme(host) {
  return { ramp: readSandRamp(host), dark: isDark(readColor(host, '--bg')) };
}

/**
 * Band of the ramp for a grain: warm at mid-height, cold towards top and bottom.
 * A per-grain jitter blends neighbouring bands so no edge is visible.
 * @param {number} w           Vertical position of the grain, 0 to 1.
 * @param {number} grainIndex  Stable index of the grain (drives the jitter).
 * @param {number} jitter      Blend width, as a fraction of the ramp.
 */
export function bandIndex(w, grainIndex, jitter, bands = RAMP_SIZE) {
  const noise = ((grainIndex * 40503) % 1000) / 1000 - 0.5;
  const position = Math.abs(w - 0.5) * 2 + noise * jitter;
  return Math.min(bands - 1, Math.max(0, Math.floor(position * bands)));
}
