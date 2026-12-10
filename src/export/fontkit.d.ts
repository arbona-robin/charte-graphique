/**
 * The part of fontkit 3.0.0 the logo export uses, as its README describes it: the package
 * ships no types of its own.
 */
declare module 'fontkit/core' {
  export interface Path {
    toSVG(): string;
  }

  export interface BBox {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  }

  export interface Glyph {
    path: Path;
    /** The box of the outline, in font units; empty for a glyph that draws nothing. */
    bbox: BBox;
  }

  export interface GlyphPosition {
    xAdvance: number;
    yAdvance: number;
    xOffset: number;
    yOffset: number;
  }

  export interface GlyphRun {
    glyphs: Glyph[];
    positions: GlyphPosition[];
    advanceWidth: number;
  }

  export interface Font {
    unitsPerEm: number;
    ascent: number;
    descent: number;
    hasGlyphForCodePoint(codePoint: number): boolean;
    getVariation(settings: Record<string, number>): Font;
    layout(text: string): GlyphRun;
  }

  export function create(buffer: Uint8Array): Font;
  export function registerFormat(format: unknown): void;
}

declare module 'fontkit/formats/WOFF2Font' {
  export const WOFF2Font: unknown;
}
