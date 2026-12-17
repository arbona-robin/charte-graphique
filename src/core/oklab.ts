/**
 * Conversion between sRGB bytes and OKLab, a colour space in which the distance
 * between two colours matches how different they look.
 * Matrices from Björn Ottosson, "A perceptual color space for image processing" (2020).
 */

/** A colour in OKLab: lightness, green–red, blue–yellow. */
export type Lab = readonly [L: number, a: number, b: number];

/** An sRGB byte as linear light, as the sRGB standard and WCAG 2 define it. */
export function linearFromByte(byte: number): number {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function toByte(linear: number): number {
  const c = linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, c)) * 255);
}

export function labFromRgb(r: number, g: number, b: number): Lab {
  const lr = linearFromByte(r);
  const lg = linearFromByte(g);
  const lb = linearFromByte(b);

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** A colour as sRGB bytes. */
export type Rgb = readonly [r: number, g: number, b: number];

function linearRgbFromLab([L, a, b]: Lab): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;

  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** The sRGB bytes of an OKLab colour, clipped to what sRGB can show. */
export function rgbFromLab(lab: Lab): Rgb {
  const [r, g, b] = linearRgbFromLab(lab);
  return [toByte(r), toByte(g), toByte(b)];
}

/** The sRGB bytes of a colour written as '#rrggbb'. */
export function rgbFromHex(hex: string): Rgb {
  const byte = (at: number) => parseInt(hex.slice(at, at + 2), 16);
  return [byte(1), byte(3), byte(5)];
}

export function hexFromRgb(rgb: Rgb): string {
  return '#' + rgb.map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** The "#rrggbb" form of an OKLab colour, clipped to what sRGB can show. */
export function hexFromLab(lab: Lab): string {
  return hexFromRgb(rgbFromLab(lab));
}

/** How colourful an OKLab colour is: its distance from the grey of the same lightness. */
export function chroma([, a, b]: Lab): number {
  return Math.hypot(a, b);
}

function isDisplayable(lab: Lab): boolean {
  return linearRgbFromLab(lab).every((channel) => channel >= -1e-4 && channel <= 1 + 1e-4);
}

/**
 * The same hue at another lightness. Very light and very dark colours cannot be
 * as colourful as mid-tones, so chroma is reduced just enough for sRGB to show the result.
 */
export function withLightness([, a, b]: Lab, lightness: number): Lab {
  const L = Math.min(1, Math.max(0, lightness));
  if (isDisplayable([L, a, b])) return [L, a, b];
  const scale = displayableScale([L, a, b], 0, 1);
  return [L, a * scale, b * scale];
}

/**
 * The same hue and lightness, `factor` times as colourful. A colour is never made
 * more colourful than sRGB can show: past that point its hue would drift.
 */
export function withChroma(lab: Lab, factor: number): Lab {
  const [L, a, b] = lab;
  if (factor <= 1 || isDisplayable([L, a * factor, b * factor])) return [L, a * factor, b * factor];
  if (!isDisplayable(lab)) return lab;
  const scale = displayableScale(lab, 1, factor);
  return [L, a * scale, b * scale];
}

/**
 * The largest scale of a colour's chroma that sRGB can show, between one it can show and one it cannot, found by
 * halving the gap twenty times.
 */
function displayableScale([L, a, b]: Lab, displayable: number, tooColourful: number): number {
  for (let i = 0; i < 20; i++) {
    const scale = (displayable + tooColourful) / 2;
    if (isDisplayable([L, a * scale, b * scale])) displayable = scale;
    else tooColourful = scale;
  }
  return displayable;
}

/** Squared distance between two OKLab colours. */
export function distanceSquared(p: Lab, q: Lab): number {
  return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
}
