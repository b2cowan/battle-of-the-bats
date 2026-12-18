/**
 * lib/share-kit-poster.ts — the fence poster (Club Website Stage 9, Session 9C; drawing tab 2): US letter, portrait.
 *
 *   the band      the club's colour, its logo on a white tile, its name; a bar in its second colour under it
 *   the body      the kicker, the state headline, the page's own facts (label, then the value in bold)
 *   the code      ~3 in, to the exact page, with the "Scan to…" line, "Or go to" and the club's address beside it
 *   the foot      the season's sponsors (first three, same-size tiles; none → no foot band), then the plain credit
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
type Rgb = [number, number, number];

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

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- jsPDF's class, passed in so node and a test share one builder
export function buildSharePosterDoc(jsPDFClass: any, words: ShareKitWords, assets: PosterAssets): any {
  const doc = new jsPDFClass({ orientation: 'portrait', unit: 'in', format: 'letter' });
  const p = printableText;
  const W_ = POSTER_SIZE.width, H = POSTER_SIZE.height;
  const M = 0.52;
  const colW = W_ - 2 * M;
  const band = rgb(words.colour, [30, 58, 138]);
  const bar = rgb(words.accent, [201, 162, 39]);
  const bandHex = hexOf(band);
  const bandInk: Rgb = contrastRatio(bandHex, INK_WHITE) >= contrastRatio(bandHex, INK_DARK) ? [255, 255, 255] : INK;
  // The club's colour as text on white only where it reads; a pale colour prints in ink.
  const onWhite: Rgb = contrastRatio(bandHex, '#ffffff') >= 3 ? band : INK;

  // ── The band ──
  const bandH = 1.48;
  doc.setFillColor(...band);
  doc.rect(0, 0, W_, bandH, 'F');
  doc.setFillColor(...bar);
  doc.rect(0, bandH, W_, 0.12, 'F');
  const tile = 0.9;
  const tileX = 0.44, tileY = (bandH - tile) / 2;
  let textX = M;
  if (assets.logoDataUrl) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(tileX, tileY, tile, tile, 0.14, 0.14, 'F');
    // A logo that will not draw leaves its white tile: the name keeps its place either way.
    containImage(doc, assets.logoDataUrl, tileX + 0.08, tileY + 0.08, tile - 0.16, tile - 0.16);
    textX = tileX + tile + 0.26;
  }
  doc.setTextColor(...bandInk);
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
  doc.text(nameLines, textX, bandH / 2 - ((nameLines.length - 1) * nameStep) / 2, { baseline: 'middle' });

  // ── The foot, from the bottom up ──
  const creditY = H - 0.4;
  const sponsors = words.sponsors.slice(0, 3); // three same-size tiles, whatever the caller hands in
  const hasSponsors = sponsors.length > 0;
  const footTop = hasSponsors ? H - 1.85 : H - 0.75;
  if (hasSponsors) {
    doc.setFillColor(...FOOT_GROUND);
    doc.rect(0, footTop, W_, H - footTop, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...SOFT);
    doc.text(p(W.sponsorsHead), W_ / 2, footTop + 0.32, { align: 'center' });
    // Three same-size tiles (q5): the columns are always thirds, a shorter list centred.
    const gap = 0.16;
    const tileW = (colW - 2 * gap) / 3;
    const tileH = 0.76;
    const n = sponsors.length;
    const startX = M + ((3 - n) * (tileW + gap)) / 2;
    const tilesY = footTop + 0.48;
    sponsors.forEach((s, i) => {
      const x = startX + i * (tileW + gap);
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(225, 221, 212);
      doc.setLineWidth(0.01);
      doc.roundedRect(x, tilesY, tileW, tileH, 0.06, 0.06, 'FD');
      const logo = assets.sponsorLogos[i];
      if (!logo || !containImage(doc, logo, x + 0.1, tilesY + 0.08, tileW - 0.2, tileH - 0.16)) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(...INK);
        const lines = doc.splitTextToSize(p(s.name), tileW - 0.2).slice(0, 2);
        doc.text(lines, x + tileW / 2, tilesY + tileH / 2 - ((lines.length - 1) * 0.09), { align: 'center', baseline: 'middle' });
      }
    });
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(...QUIET);
  doc.text(SHARE_KIT_CREDIT, W_ / 2, creditY, { align: 'center' });

  // ── The code block, sitting on the foot ──
  const qr = 3;
  const qrBottom = footTop - 0.3;
  const qrTop = qrBottom - qr;
  const ruleY = qrTop - 0.3;
  doc.setDrawColor(220, 216, 208);
  doc.setLineWidth(0.015);
  doc.line(M, ruleY, W_ - M, ruleY);
  if (assets.qrDataUrl) {
    try { doc.addImage(assets.qrDataUrl, 'PNG', M, qrTop, qr, qr); } catch { /* the address is printed beside it */ }
  }
  const sideX = M + qr + 0.4;
  const sideW = W_ - M - sideX;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(32);
  const scan = doc.splitTextToSize(p(words.scanLine), sideW).slice(0, 4) as string[];
  doc.setFontSize(18);
  const addr = addressLines(doc, p(words.address), sideW).slice(0, 4);
  const sideH = scan.length * 32 * PT * 1.12 + 0.25 + 15 * PT * 1.3 + addr.length * 18 * PT * 1.25;
  let y = qrTop + Math.max(0, (qr - sideH) / 2) + 32 * PT * 0.8;
  doc.setTextColor(...INK);
  doc.setFontSize(32);
  for (const line of scan) { doc.text(line, sideX, y); y += 32 * PT * 1.12; }
  y += 0.25;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(15);
  doc.setTextColor(...SOFT);
  doc.text(p(W.orGoTo), sideX, y);
  y += 15 * PT * 1.3 + 0.04;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...onWhite);
  for (const line of addr) { doc.text(line, sideX, y); y += 18 * PT * 1.25; }

  // ── The body: shrinks together until it clears the rule above the code. ONE layout places every baseline, so the
  //    measure and the drawing cannot disagree (the first build measured short and the last fact sat on the rule). ──
  const bodyTop = bandH + 0.12 + 0.5;
  const floor = ruleY - 0.25;
  const labelW = 2.3;
  const KICK = 18;
  type Line = { text: string; x: number; y: number; size: number; bold: boolean; color: Rgb };
  const layout = (scale: number, valueLines = 3): { lines: Line[]; bottom: number } => {
    const headSize = Math.round(68 * scale);
    const factSize = Math.round(25 * Math.max(scale, 0.8));
    const factStep = factSize * PT * 1.25;
    const lines: Line[] = [];
    const split = (text: string, size: number, bold: boolean, width: number, max: number): string[] => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      return (doc.splitTextToSize(p(text), width) as string[]).slice(0, max);
    };
    // A line's baseline sits 0.8 of its size below its top; its descenders reach 0.22 of its size below the baseline.
    let bottom = bodyTop;
    split(words.kicker, KICK, true, colW, 2).forEach((t, i) => {
      const y = bodyTop + KICK * PT * (0.8 + i * 1.25);
      lines.push({ text: t, x: M, y, size: KICK, bold: true, color: onWhite });
      bottom = y + KICK * PT * 0.22;
    });
    const headTop = bottom + 0.12;
    split(words.headline, headSize, true, colW, 3).forEach((t, i) => {
      const y = headTop + headSize * PT * (0.78 + i * 1.05);
      lines.push({ text: t, x: M, y, size: headSize, bold: true, color: INK });
      bottom = y + headSize * PT * 0.22;
    });
    let baseline = bottom + 0.3 + factSize * PT * 0.8;
    for (const f of words.facts) {
      const label = split(f.label, factSize, false, labelW - 0.15, 2);
      let value = split(f.value, factSize, true, colW - labelW, valueLines);
      // Cut short (never over the code): the last line that fits says so.
      if (value.length === valueLines && (doc.splitTextToSize(p(f.value), colW - labelW) as string[]).length > valueLines) {
        value = [...value.slice(0, -1), `${value[value.length - 1].replace(/\s*\S{0,3}$/, '')}...`];
      }
      label.forEach((t, i) => lines.push({ text: t, x: M, y: baseline + i * factStep, size: factSize, bold: false, color: SOFT }));
      value.forEach((t, i) => lines.push({ text: t, x: M + labelW, y: baseline + i * factStep, size: factSize, bold: true, color: INK }));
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
  for (const l of body.lines) {
    doc.setFont('helvetica', l.bold ? 'bold' : 'normal');
    doc.setFontSize(l.size);
    doc.setTextColor(...l.color);
    doc.text(l.text, l.x, l.y);
  }

  return doc;
}
