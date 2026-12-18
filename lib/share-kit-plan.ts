/**
 * lib/share-kit-plan.ts — the poster's plan: what the fence poster draws, in inches, in order. Plain data with no imports, so
 * the window (components/shared/ShareKitWindow.tsx) can draw it without loading the PDF code that makes it
 * (lib/share-kit-poster.ts, which pulls in lib/export/*). One plan feeds the PDF and the preview (owner ruling 2026-12-18,
 * poster choices ask 1).
 */

export type Rgb = [number, number, number];

/** Points to inches. The plan places everything in inches and sizes its type in points, as the PDF does. */
export const PT = 1 / 72;

/** jsPDF stacks a string[] with lines this far apart (its default line height, 1.15 × the size). */
export const JSPDF_LINE_HEIGHT = 1.15;

/** jsPDF's `baseline: 'middle'` puts the baseline this far (× the size) below the y it is given: half the size, less
 *  the line height's extra (1.15 − 1). node_modules/jspdf, `case "middle"`. */
export const JSPDF_MIDDLE_DROP = 0.5 - (JSPDF_LINE_HEIGHT - 1);

/** One text call, as the PDF makes it: a line, or lines jsPDF stacks itself (`JSPDF_LINE_HEIGHT` × the size apart). */
export interface PosterText {
  kind: 'text';
  text: string | string[];
  x: number;
  /** The baseline; with `middle`, the vertical middle of the first line (jsPDF's `baseline: 'middle'`). */
  y: number;
  size: number;
  bold: boolean;
  color: Rgb;
  align?: 'center';
  middle?: boolean;
}

type Box = { x: number; y: number; w: number; h: number };

/** Everything the poster draws, in inches, in the order it is drawn. Plain data: it travels to the window as JSON. */
export type PosterMark =
  | ({ kind: 'rect'; fill: Rgb; radius?: number; outline?: { color: Rgb; width: number } } & Box)
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; stroke: Rgb; width: number }
  | PosterText
  /** The club's logo contained in its box, or the code filling it. */
  | ({ kind: 'image'; role: 'logo' | 'qr' } & Box)
  /** A sponsor's logo (`words.sponsors[index]`) contained in its box when `logo` (it will draw), else its name. */
  | ({ kind: 'image'; role: 'sponsor'; index: number; logo: boolean; fallback: PosterText } & Box);

/** What gave way to fit a season's poster choices (poster choices ask 2, variant A), in the order it gives way. */
export interface PosterGave {
  /** The code's width, in inches: 3, then 2¾, then 2½. */
  code: number;
  /** The gaps under the band and before the facts tightened. */
  tight: boolean;
  /** The words shrank (never below the floors until `belowFloor`). */
  shrank: boolean;
  /** The divisions share one summary line. */
  folded: boolean;
  /** The description is cut to one line. */
  descOneLine: boolean;
  /** Something prints below a readable floor: the window warns. */
  belowFloor: boolean;
}

/** `gave`: a season's poster says what gave way to fit (the window says it under the preview); a tryout poster has none. */
export interface SharePosterPlan { width: number; height: number; marks: PosterMark[]; gave?: PosterGave }

export const hexOf = ([r, g, b]: Rgb) => `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
