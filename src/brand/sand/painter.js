/**
 * Draws grains as short horizontal dashes snapped to rows.
 * One path per colour band keeps the draw calls to a handful per frame.
 */
import { bandIndex } from './palette.js';

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Float32Array} grains
 * @param {Object} options
 * @param {number} options.width       Surface size in CSS pixels.
 * @param {number} options.height
 * @param {string[]} options.ramp      Sand colours, centre first.
 * @param {number[]} options.grain     [width, height] of a dash.
 * @param {number} options.rowHeight   Vertical pitch of the rows.
 * @param {number} [options.rowOffset] Shifts the rows (keeps them attached to a moving map).
 * @param {number} options.alpha
 * @param {number} options.jitter      Blend between colour bands.
 * @param {{pad: number[], size: number[], alpha: number}} [options.stain]
 *        Soft halo drawn under each grain (ink-on-paper look, light mode).
 */
export function paintGrains(ctx, grains, options) {
  const { width, height, ramp, grain, rowHeight, rowOffset = 0, alpha, jitter, stain } = options;
  // One pass over the grains, one path per colour band.
  const dashes = ramp.map(() => new Path2D());
  const stains = stain ? ramp.map(() => new Path2D()) : null;
  for (let i = 0; i < grains.length; i += 2) {
    const w = grains[i + 1];
    const band = bandIndex(w, i, jitter, ramp.length);
    const x = grains[i] * width;
    const y = Math.round((w * height + rowOffset) / rowHeight) * rowHeight - rowOffset;
    dashes[band].rect(x, y, grain[0], grain[1]);
    if (stains) stains[band].rect(x - stain.pad[0], y - stain.pad[1], stain.size[0], stain.size[1]);
  }
  for (let band = 0; band < ramp.length; band++) {
    ctx.fillStyle = ramp[band];
    ctx.globalAlpha = alpha;
    ctx.fill(dashes[band]);
    if (stains) {
      ctx.globalAlpha = stain.alpha;
      ctx.fill(stains[band]);
    }
  }
  ctx.globalAlpha = 1;
}
