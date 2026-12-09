/**
 * Static sand figure, for supports that do not move (charter, documents, cards).
 * The canvas is painted once, opaque, on the background of its context,
 * so it prints and exports reliably.
 */
import { createWave, plateAmplitude } from './field.js';
import { createGrains, seededRandom, stepGrains } from './grains.js';
import { paintGrains } from './painter.js';
import { isDark, readColor, readSandRamp } from './palette.js';

const DEFAULTS = {
  seed: 358,
  density: 42,          // one grain per this many square pixels
  maxGrains: 11000,
  settleSteps: 420,
  fieldScale: 0.8,
  mix: 0.8,
  rowHeight: 4,
  jitter: 0.22,
  shakeDecay: 0.985,
  step: { baseStep: 0.006, shakeStep: 0.03, restDrift: 0.02, shakeDrift: 0 },
};

/** How the figure fades into the background, as gradient stops per direction. */
const FADES = {
  none: null,
  // Sand kept to the right, clear of a text block on the left.
  right: { horizontal: [[0, 0], [0.25, 0], [0.49, 0.3], [0.67, 1]], vertical: [[0, 1], [0.72, 1], [1, 0.14]] },
  // Cover: sand confined to the upper right corner.
  corner: { horizontal: [[0, 0], [0.44, 0], [0.62, 0.3], [0.75, 1]], vertical: [[0, 0], [0.13, 0], [0.28, 1], [0.56, 1], [0.76, 0], [1, 0]] },
  // Small specimen: round vignette.
  tile: { radial: [[0, 1], [0.6, 1], [1, 0]] },
};

/**
 * @param {HTMLCanvasElement} canvas
 * @param {Object} figure
 * @param {number} figure.m
 * @param {number} figure.n
 * @param {keyof FADES} [figure.fade]
 * @param {number} [figure.density]  Multiplier on the grain count (small canvases need more).
 * @param {number} [figure.strength] Multiplier on the grain opacity.
 */
export function drawStaticFigure(canvas, { m, n, fade = 'none', density = 1, strength = 1 }) {
  const box = canvas.getBoundingClientRect();
  const width = Math.max(40, box.width);
  const height = Math.max(40, box.height);
  const scale = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const random = seededRandom(DEFAULTS.seed + m * 31 + n);
  const count = Math.round(Math.min(DEFAULTS.maxGrains, (width * height) / DEFAULTS.density) * density);
  const grains = createGrains(count, random);
  const wave = createWave(m, n);
  const aspect = width / height;
  const amplitudeAt = (u, w) => plateAmplitude(u * aspect * DEFAULTS.fieldScale, w, wave, DEFAULTS.mix);
  let shake = 1;
  for (let i = 0; i < DEFAULTS.settleSteps; i++) {
    stepGrains(grains, amplitudeAt, { shake, aspect }, DEFAULTS.step, random);
    shake *= DEFAULTS.shakeDecay;
  }

  const host = canvas.parentElement;
  const background = readColor(host, '--bg');
  const dark = isDark(background);
  paintGrains(ctx, grains, {
    width, height,
    ramp: readSandRamp(host),
    grain: [Math.max(3, Math.min(7, width / 70)), 2],
    rowHeight: DEFAULTS.rowHeight,
    alpha: (dark ? 0.8 : 0.62) * strength,
    jitter: DEFAULTS.jitter,
  });
  applyFade(ctx, FADES[fade], width, height);

  // Paint the background behind the grains: an opaque canvas exports cleanly to PDF.
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'source-over';
}

function applyFade(ctx, fade, width, height) {
  if (!fade) return;
  ctx.globalCompositeOperation = 'destination-in';
  const fill = (gradient, stops) => {
    for (const [offset, alpha] of stops) gradient.addColorStop(offset, `rgba(0,0,0,${alpha})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  };
  if (fade.horizontal) fill(ctx.createLinearGradient(0, 0, width, 0), fade.horizontal);
  if (fade.vertical) fill(ctx.createLinearGradient(0, 0, 0, height), fade.vertical);
  if (fade.radial) {
    const radius = Math.max(width, height) * 0.55;
    fill(ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, radius), fade.radial);
  }
  ctx.globalCompositeOperation = 'source-over';
}
