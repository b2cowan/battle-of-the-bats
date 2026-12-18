/**
 * lib/share-kit-poster.ts — the fence poster (Club Website Stage 9, Session 9C; drawing tab 2): US letter, portrait.
 *
 *   the band      the club's colour, its logo on a white tile, its name; a bar in its second colour under it
 *   the body      the kicker, the state headline, the page's own facts (label, then the value in bold)
 *   the code      ~3 in, to the exact page, with the "Scan to…" line, "Or go to" and the club's address beside it
 *   the foot      the season's sponsors (first three, same-size tiles; none → no foot band), then the plain credit
 *
 * ⚠ ONE LAYOUT, TWO DRAWINGS (owner ruling 2026-12-18, poster choices ask 1 = A): `layoutPoster` decides where every mark
 * goes and how the body shrinks; the PDF draws that plan (`buildSharePosterDoc`), and the window's preview draws the SAME
 * plan as a picture (`planSharePoster`, sent with the words; components/shared/ShareKitWindow.tsx). The window used to draw
 * its own sketch with its own type sizes, and showed a headline at 44 pt and a two-inch hole that the printed file (68 pt,
 * two lines) does not have. Never give the preview its own layout again.
 *
 * ⚠ Departure from the drawing, said at build time: the drawing sets the poster in the condensed display face; jsPDF has
 * Helvetica only (as every PDF this product prints), so the poster is bold Helvetica. Every string passes `printableText`
 * (one character outside Helvetica's set garbles the whole string — lib/export/rules-pdf.ts).
 *
 * Pure (no browser globals, no server-only): the route builds it with jsPDF in node, and a test can too. The logo, the
 * code and the sponsor logos come in as data URLs; any that fails to draw is left off, never a failed poster.
 */
import { printableText } from './export/rules-pdf';
import { contrastRatio, INK_DARK, INK_WHITE } from './color-contrast';
import { SHARE_KIT_CREDIT, SHARE_KIT_WORDS as W, type ShareKitWords } from './share-kit';

type PosterAssets = {
  logoDataUrl: string | null;
  qrDataUrl: string | null;
  /** One per sponsor in `words.sponsors`, same order; null = its name in the tile. */
  sponsorLogos: (string | null)[];
};

/** Letter, portrait, in inches. */
export const POSTER_SIZE = { width: 8.5, height: 11 } as const;

const PT = 1 / 72;
const INK: Rgb = [22, 24, 29];
const SOFT: Rgb = [93, 85, 74];   // the drawing's #5d554a: labels
// The credit. The drawing's #8a8275 reads 3.45:1 on the sponsor foot (#f6f4ef), under 4.5:1; #6b6458 is ~5.3:1.
const QUIET: Rgb = [107, 100, 88];
const FOOT_GROUND: Rgb = [246, 244, 239];
const TILE_LINE: Rgb = [225, 221, 212];
const RULE: Rgb = [220, 216, 208];
const WHITE: Rgb = [255, 255, 255];
export type Rgb = [number, number, number];

/** One text call, as the PDF makes it: a line, or lines jsPDF stacks itself (`lineStep` apart, its 1.15 line height). */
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
/** Everything the poster draws, in inches, in the order it is drawn. Plain data: it travels to the window as JSON. */
export type PosterMark =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; fill: Rgb; radius?: number; stroke?: Rgb; strokeWidth?: number }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; stroke: Rgb; width: number }
  | PosterText
  /** A picture contained in its box (the logo, a sponsor's logo) or filling it (the code). A sponsor's falls back to its name. */
  | { kind: 'image'; role: 'logo' | 'qr' | 'sponsor'; index?: number; x: number; y: number; w: number; h: number; fallback?: PosterText };
export interface SharePosterPlan { width: number; height: number; marks: PosterMark[] }

/** jsPDF stacks a string[] with lines this far apart (its default line height, 1.15 × the size). */
export const JSPDF_LINE_HEIGHT = 1.15;

function rgb(hex: string, fallback: Rgb): Rgb {
  const m = /^#([0-9a-f]{6})$/i.exec((hex ?? '').trim());
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const hexOf = ([r, g, b]: Rgb) => `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;

function imageKind(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' {
  return dataUrl.startsWith('data:image/jpeg') ? 'JPEG' : dataUrl.startsWith('data:image/webp') ? 'WEBP' : 'PNG';
}

/** Draw an image contained in a box, centred. False when it would not draw. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- jsPDF's doc
function containImage(doc: any, dataUrl: string, x: number, y: number, w: number, h: number): boolean {
  try {
    const props = doc.getImageProperties(dataUrl);
    const scale = Math.min(w / props.width, h / props.height);
    const iw = props.width * scale, ih = props.height * scale;
    doc.addImage(dataUrl, imageKind(dataUrl), x + (w - iw) / 2, y + (h - ih) / 2, iw, ih, undefined, 'FAST');
    return true;
  } catch {
    return false;
  }
}

/** A web address broken where it reads (after "/", "." and "-"), never past the column (splitTextToSize breaks at spaces). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- jsPDF's doc
function addressLines(doc: any, address: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const piece of address.split(/(?<=[/.-])/)) {
    if (line && doc.getTextWidth(line + piece) > width) { lines.push(line); line = ''; }
    if (doc.getTextWidth(piece) <= width) { line += piece; continue; }
    // One unbroken word wider than the column (a long domain name): break it by letters so it never runs off the page.
    for (const ch of piece) {
      if (line && doc.getTextWidth(line + ch) > width) { lines.push(line); line = ''; }
      line += ch;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Where everything goes. `doc` is a jsPDF page used only to measure (Helvetica's widths); nothing is drawn on it here.
 * `hasLogo`: the band keeps a white tile for the logo and moves the name over.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- jsPDF's doc
function layoutPoster(doc: any, words: ShareKitWords, hasLogo: boolean): SharePosterPlan {
  const p = printableText;
  const marks: PosterMark[] = [];
  const text = (t: Omit<PosterText, 'kind'>) => marks.push({ kind: 'text', ...t });
  const W_ = POSTER_SIZE.width, H = POSTER_SIZE.height;
  const M = 0.52;
  const colW = W_ - 2 * M;
  const band = rgb(words.colour, [30, 58, 138]);
  const bar = rgb(words.accent, [201, 162, 39]);
  const bandHex = hexOf(band);
  const bandInk: Rgb = contrastRatio(bandHex, INK_WHITE) >= contrastRatio(bandHex, INK_DARK) ? WHITE : INK;
  // The club's colour as text on white only where it reads; a pale colour prints in ink.
  const onWhite: Rgb = contrastRatio(bandHex, '#ffffff') >= 3 ? band : INK;

  // ── The band ──
  const bandH = 1.48;
  marks.push({ kind: 'rect', x: 0, y: 0, w: W_, h: bandH, fill: band });
  marks.push({ kind: 'rect', x: 0, y: bandH, w: W_, h: 0.12, fill: bar });
  const tile = 0.9;
  const tileX = 0.44, tileY = (bandH - tile) / 2;
  let textX = M;
  if (hasLogo) {
    marks.push({ kind: 'rect', x: tileX, y: tileY, w: tile, h: tile, fill: WHITE, radius: 0.14 });
    // A logo that will not draw leaves its white tile: the name keeps its place either way.
    marks.push({ kind: 'image', role: 'logo', x: tileX + 0.08, y: tileY + 0.08, w: tile - 0.16, h: tile - 0.16 });
    textX = tileX + tile + 0.26;
  }
  doc.setFont('helvetica', 'bold');
  let nameSize = 30;
  let nameLines: string[];
  for (;;) {
    doc.setFontSize(nameSize);
    nameLines = doc.splitTextToSize(p(words.clubName), W_ - M - textX);
    if (nameLines.length <= 2 || nameSize <= 18) break;
    nameSize -= 2;
  }
  nameLines = nameLines.slice(0, 2);
  const nameStep = nameSize * PT * 1.12;
  text({ text: nameLines, x: textX, y: bandH / 2 - ((nameLines.length - 1) * nameStep) / 2, size: nameSize, bold: true, color: bandInk, middle: true });

  // ── The foot, from the bottom up ──
  const creditY = H - 0.4;
  const sponsors = words.sponsors.slice(0, 3); // three same-size tiles, whatever the caller hands in
  const hasSponsors = sponsors.length > 0;
  const footTop = hasSponsors ? H - 1.85 : H - 0.75;
  if (hasSponsors) {
    marks.push({ kind: 'rect', x: 0, y: footTop, w: W_, h: H - footTop, fill: FOOT_GROUND });
    text({ text: p(W.sponsorsHead), x: W_ / 2, y: footTop + 0.32, size: 13, bold: true, color: SOFT, align: 'center' });
    // Three same-size tiles (q5): the columns are always thirds, a shorter list centred.
    const gap = 0.16;
    const tileW = (colW - 2 * gap) / 3;
    const tileH = 0.76;
    const n = sponsors.length;
    const startX = M + ((3 - n) * (tileW + gap)) / 2;
    const tilesY = footTop + 0.48;
    sponsors.forEach((s, i) => {
      const x = startX + i * (tileW + gap);
      marks.push({ kind: 'rect', x, y: tilesY, w: tileW, h: tileH, fill: WHITE, radius: 0.06, stroke: TILE_LINE, strokeWidth: 0.01 });
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      const lines = (doc.splitTextToSize(p(s.name), tileW - 0.2) as string[]).slice(0, 2);
      const fallback: PosterText = { kind: 'text', text: lines, x: x + tileW / 2, y: tilesY + tileH / 2 - ((lines.length - 1) * 0.09),
        size: 12, bold: true, color: INK, align: 'center', middle: true };
      marks.push({ kind: 'image', role: 'sponsor', index: i, x: x + 0.1, y: tilesY + 0.08, w: tileW - 0.2, h: tileH - 0.16, fallback });
    });
  }
  text({ text: SHARE_KIT_CREDIT, x: W_ / 2, y: creditY, size: 11, bold: false, color: QUIET, align: 'center' });

  // ── The code block, sitting on the foot ──
  const qr = 3;
  const qrBottom = footTop - 0.3;
  const qrTop = qrBottom - qr;
  const ruleY = qrTop - 0.3;
  marks.push({ kind: 'line', x1: M, y1: ruleY, x2: W_ - M, y2: ruleY, stroke: RULE, width: 0.015 });
  marks.push({ kind: 'image', role: 'qr', x: M, y: qrTop, w: qr, h: qr });
  const sideX = M + qr + 0.4;
  const sideW = W_ - M - sideX;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(32);
  const scan = doc.splitTextToSize(p(words.scanLine), sideW).slice(0, 4) as string[];
  doc.setFontSize(18);
  const addr = addressLines(doc, p(words.address), sideW).slice(0, 4);
  const sideH = scan.length * 32 * PT * 1.12 + 0.25 + 15 * PT * 1.3 + addr.length * 18 * PT * 1.25;
  let y = qrTop + Math.max(0, (qr - sideH) / 2) + 32 * PT * 0.8;
  for (const line of scan) { text({ text: line, x: sideX, y, size: 32, bold: true, color: INK }); y += 32 * PT * 1.12; }
  y += 0.25;
  text({ text: p(W.orGoTo), x: sideX, y, size: 15, bold: false, color: SOFT });
  y += 15 * PT * 1.3 + 0.04;
  for (const line of addr) { text({ text: line, x: sideX, y, size: 18, bold: true, color: onWhite }); y += 18 * PT * 1.25; }

  // ── The body: shrinks together until it clears the rule above the code. ONE layout places every baseline, so the
  //    measure and the drawing cannot disagree (the first build measured short and the last fact sat on the rule). ──
  const bodyTop = bandH + 0.12 + 0.5;
  const floor = ruleY - 0.25;
  const labelW = 2.3;
  const KICK = 18;
  const layout = (scale: number, valueLines = 3): { lines: PosterText[]; bottom: number } => {
    const headSize = Math.round(68 * scale);
    const factSize = Math.round(25 * Math.max(scale, 0.8));
    const factStep = factSize * PT * 1.25;
    const lines: PosterText[] = [];
    const line = (t: string, x: number, ly: number, size: number, bold: boolean, color: Rgb) =>
      lines.push({ kind: 'text', text: t, x, y: ly, size, bold, color });
    const split = (t: string, size: number, bold: boolean, width: number, max: number): string[] => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      return (doc.splitTextToSize(p(t), width) as string[]).slice(0, max);
    };
    // A line's baseline sits 0.8 of its size below its top; its descenders reach 0.22 of its size below the baseline.
    let bottom = bodyTop;
    split(words.kicker, KICK, true, colW, 2).forEach((t, i) => {
      const ly = bodyTop + KICK * PT * (0.8 + i * 1.25);
      line(t, M, ly, KICK, true, onWhite);
      bottom = ly + KICK * PT * 0.22;
    });
    const headTop = bottom + 0.12;
    split(words.headline, headSize, true, colW, 3).forEach((t, i) => {
      const ly = headTop + headSize * PT * (0.78 + i * 1.05);
      line(t, M, ly, headSize, true, INK);
      bottom = ly + headSize * PT * 0.22;
    });
    let baseline = bottom + 0.3 + factSize * PT * 0.8;
    for (const f of words.facts) {
      const label = split(f.label, factSize, false, labelW - 0.15, 2);
      let value = split(f.value, factSize, true, colW - labelW, valueLines);
      // Cut short (never over the code): the last line that fits says so.
      if (value.length === valueLines && (doc.splitTextToSize(p(f.value), colW - labelW) as string[]).length > valueLines) {
        value = [...value.slice(0, -1), `${value[value.length - 1].replace(/\s*\S{0,3}$/, '')}...`];
      }
      label.forEach((t, i) => line(t, M, baseline + i * factStep, factSize, false, SOFT));
      value.forEach((t, i) => line(t, M + labelW, baseline + i * factStep, factSize, true, INK));
      const rows = Math.max(label.length, value.length);
      bottom = baseline + (rows - 1) * factStep + factSize * PT * 0.25;
      baseline += rows * factStep + 0.14;
    }
    return { lines, bottom };
  };
  let k = 1;
  let body = layout(k);
  while (body.bottom > floor && k > 0.55) { k -= 0.05; body = layout(k); }
  // Long words of the club's own, still too tall at the smallest size: each fact keeps one line rather than print over the code.
  if (body.bottom > floor) body = layout(k, 1);
  marks.push(...body.lines);

  return { width: W_, height: H, marks };
}

/** The poster's plan alone, for the window's preview (the server sends it with the words). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- jsPDF's class, passed in so node and a test share one builder
export function planSharePoster(jsPDFClass: any, words: ShareKitWords, hasLogo = !!words.logoUrl): SharePosterPlan {
  return layoutPoster(new jsPDFClass({ orientation: 'portrait', unit: 'in', format: 'letter' }), words, hasLogo);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- jsPDF's doc
function drawText(doc: any, t: PosterText) {
  doc.setFont('helvetica', t.bold ? 'bold' : 'normal');
  doc.setFontSize(t.size);
  doc.setTextColor(...t.color);
  const opts = t.align || t.middle
    ? { ...(t.align ? { align: t.align } : {}), ...(t.middle ? { baseline: 'middle' } : {}) }
    : undefined;
  if (opts) doc.text(t.text, t.x, t.y, opts); else doc.text(t.text, t.x, t.y);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- jsPDF's class, passed in so node and a test share one builder
export function buildSharePosterDoc(jsPDFClass: any, words: ShareKitWords, assets: PosterAssets): any {
  const doc = new jsPDFClass({ orientation: 'portrait', unit: 'in', format: 'letter' });
  const plan = layoutPoster(doc, words, !!assets.logoDataUrl);
  for (const m of plan.marks) {
    if (m.kind === 'rect') {
      doc.setFillColor(...m.fill);
      if (m.stroke) { doc.setDrawColor(...m.stroke); doc.setLineWidth(m.strokeWidth ?? 0.01); }
      if (m.radius) doc.roundedRect(m.x, m.y, m.w, m.h, m.radius, m.radius, m.stroke ? 'FD' : 'F');
      else doc.rect(m.x, m.y, m.w, m.h, 'F');
    } else if (m.kind === 'line') {
      doc.setDrawColor(...m.stroke);
      doc.setLineWidth(m.width);
      doc.line(m.x1, m.y1, m.x2, m.y2);
    } else if (m.kind === 'text') {
      drawText(doc, m);
    } else if (m.role === 'logo') {
      if (assets.logoDataUrl) containImage(doc, assets.logoDataUrl, m.x, m.y, m.w, m.h);
    } else if (m.role === 'qr') {
      if (assets.qrDataUrl) {
        try { doc.addImage(assets.qrDataUrl, 'PNG', m.x, m.y, m.w, m.h); } catch { /* the address is printed beside it */ }
      }
    } else {
      const logo = assets.sponsorLogos[m.index ?? 0];
      if ((!logo || !containImage(doc, logo, m.x, m.y, m.w, m.h)) && m.fallback) drawText(doc, m.fallback);
    }
  }
  return doc;
}
