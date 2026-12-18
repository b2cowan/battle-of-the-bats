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
import { hexOf, PT, type PosterGave, type PosterMark, type PosterText, type Rgb, type SharePosterPlan } from './share-kit-plan';

export type { PosterGave, PosterMark, PosterText, Rgb, SharePosterPlan } from './share-kit-plan';

/** The logos as the PDF will draw them (data URLs, fetched once by the server for the preview and the file alike). */
export type PosterLogos = {
  logoDataUrl: string | null;
  /** One per sponsor in `words.sponsors`, same order; null = its name in the tile. */
  sponsorLogos: (string | null)[];
};
type PosterAssets = PosterLogos & { qrDataUrl: string | null };

/** Letter, portrait, in inches. */
export const POSTER_SIZE = { width: 8.5, height: 11 } as const;

const INK: Rgb = [22, 24, 29];
const SOFT: Rgb = [93, 85, 74];   // the drawing's #5d554a: labels
// The credit. The drawing's #8a8275 reads 3.45:1 on the sponsor foot (#f6f4ef), under 4.5:1; #6b6458 is ~5.3:1.
const QUIET: Rgb = [107, 100, 88];
const FOOT_GROUND: Rgb = [246, 244, 239];
const TILE_LINE: Rgb = [225, 221, 212];
const RULE: Rgb = [220, 216, 208];
const WHITE: Rgb = [255, 255, 255];

function rgb(hex: string, fallback: Rgb): Rgb {
  const m = /^#([0-9a-f]{6})$/i.exec((hex ?? '').trim());
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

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
 * With a club logo the band keeps a white tile for it and moves the name over; a sponsor with no logo gets its name.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- jsPDF's doc
function layoutPoster(doc: any, words: ShareKitWords, logos: PosterLogos): SharePosterPlan {
  const hasLogo = !!logos.logoDataUrl;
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
      marks.push({ kind: 'rect', x, y: tilesY, w: tileW, h: tileH, fill: WHITE, radius: 0.06, outline: { color: TILE_LINE, width: 0.01 } });
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      const lines = (doc.splitTextToSize(p(s.name), tileW - 0.2) as string[]).slice(0, 2);
      const fallback: PosterText = { kind: 'text', text: lines, x: x + tileW / 2, y: tilesY + tileH / 2 - ((lines.length - 1) * 0.09),
        size: 12, bold: true, color: INK, align: 'center', middle: true };
      marks.push({ kind: 'image', role: 'sponsor', index: i, logo: !!logos.sponsorLogos[i], x: x + 0.1, y: tilesY + 0.08, w: tileW - 0.2, h: tileH - 0.16, fallback });
    });
  }
  text({ text: SHARE_KIT_CREDIT, x: W_ / 2, y: creditY, size: 11, bold: false, color: QUIET, align: 'center' });

  // ── The code block, sitting on the foot: 3 in, stepping down to 2½ in to make room for a season's choices ──
  const codeBlock = (qr: number): { marks: PosterMark[]; floor: number } => {
    const out: PosterMark[] = [];
    const say = (t: Omit<PosterText, 'kind'>) => out.push({ kind: 'text', ...t });
    const qrBottom = footTop - 0.3;
    const qrTop = qrBottom - qr;
    const ruleY = qrTop - 0.3;
    out.push({ kind: 'line', x1: M, y1: ruleY, x2: W_ - M, y2: ruleY, stroke: RULE, width: 0.015 });
    out.push({ kind: 'image', role: 'qr', x: M, y: qrTop, w: qr, h: qr });
    const sideX = M + qr + 0.4;
    const sideW = W_ - M - sideX;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(32);
    const scan = doc.splitTextToSize(p(words.scanLine), sideW).slice(0, 4) as string[];
    doc.setFontSize(18);
    const addr = addressLines(doc, p(words.address), sideW).slice(0, 4);
    const sideH = scan.length * 32 * PT * 1.12 + 0.25 + 15 * PT * 1.3 + addr.length * 18 * PT * 1.25;
    let y = qrTop + Math.max(0, (qr - sideH) / 2) + 32 * PT * 0.8;
    for (const line of scan) { say({ text: line, x: sideX, y, size: 32, bold: true, color: INK }); y += 32 * PT * 1.12; }
    y += 0.25;
    say({ text: p(W.orGoTo), x: sideX, y, size: 15, bold: false, color: SOFT });
    y += 15 * PT * 1.3 + 0.04;
    for (const line of addr) { say({ text: line, x: sideX, y, size: 18, bold: true, color: onWhite }); y += 18 * PT * 1.25; }
    return { marks: out, floor: ruleY - 0.25 };
  };

  // ── The body: shrinks together until it clears the rule above the code. ONE layout places every baseline, so the
  //    measure and the drawing cannot disagree (the first build measured short and the last fact sat on the rule). ──
  const labelW = 2.3;
  const valueW = colW - labelW;
  const KICK = 18;
  type Mode = {
    /** Step 2: the gap under the band 0.5 → 0.3 in, before the facts 0.3 → 0.2 in. */
    tight: boolean;
    /** Step 4: the divisions share one summary line. */
    folded: boolean;
    /** Step 5: the description's lines (3, then 1). */
    descLines: number;
    /** The facts never shrink below this share of 25 pt: 0.8 (20 pt) on the shipped tryout poster, 0.88 (22 pt) on a
     *  season's (the readable floor, ask 2). */
    factFloor: number;
    /** The description never prints below this (18 pt on a season's poster, ask 2); 0 once step 6 lets everything go. */
    descFloor: number;
  };
  const setFont = (size: number, bold: boolean) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); };
  const split = (t: string, size: number, bold: boolean, width: number, max: number): string[] => {
    setFont(size, bold);
    return (doc.splitTextToSize(p(t), width) as string[]).slice(0, max);
  };
  /** At most `max` lines; cut short, the last line that fits says so (never over the code). */
  const cut = (t: string, size: number, bold: boolean, width: number, max: number): string[] => {
    const lines = split(t, size, bold, width, max);
    if (lines.length === max && (doc.splitTextToSize(p(t), width) as string[]).length > max) {
      return [...lines.slice(0, -1), `${lines[lines.length - 1].replace(/\s*\S{0,3}$/, '')}...`];
    }
    return lines;
  };
  /** One line no wider than `width`: a longer one stops with "..." (a division's name or birth years in its column). */
  const fit = (t: string, size: number, bold: boolean, width: number): string => {
    setFont(size, bold);
    let s = p(t);
    if (doc.getTextWidth(s) <= width) return s;
    while (s.length > 1 && doc.getTextWidth(`${s}...`) > width) s = s.slice(0, -1);
    return `${s.trimEnd()}...`;
  };
  /** A body: its text, how far down it reaches, whether the divisions' birth years would be cut short in their column
   *  (`cramped`: the ladder treats that as not fitting, so the words shrink or the divisions fold rather than print a
   *  cut-off year), and whether the description was cut short (`descCut`). */
  type Body = { lines: PosterText[]; bottom: number; cramped: boolean; descCut: boolean };
  const layout = (scale: number, valueLines: number, mode: Mode): Body => {
    const bodyTop = bandH + 0.12 + (mode.tight ? 0.3 : 0.5);
    const headSize = Math.round(68 * scale);
    const factSize = Math.round(25 * Math.max(scale, mode.factFloor));
    const factStep = factSize * PT * 1.25;
    const lines: PosterText[] = [];
    const line = (t: string, x: number, ly: number, size: number, bold: boolean, color: Rgb) =>
      lines.push({ kind: 'text', text: t, x, y: ly, size, bold, color });
    // A line's baseline sits 0.8 of its size below its top; its descenders reach 0.22 of its size below the baseline.
    let bottom = bodyTop;
    let cramped = false;
    let descCut = false;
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
    let baseline = bottom + (mode.tight ? 0.2 : 0.3) + factSize * PT * 0.8;
    /** A labelled row: the label in its column, then `rows` lines beside it. */
    const row = (label: string, rows: number, draw: (baseline: number) => void) => {
      const labelLines = split(label, factSize, false, labelW - 0.15, 2);
      labelLines.forEach((t, i) => line(t, M, baseline + i * factStep, factSize, false, SOFT));
      draw(baseline);
      const n = Math.max(labelLines.length, rows);
      bottom = baseline + (n - 1) * factStep + factSize * PT * 0.25;
      baseline += n * factStep + 0.14;
    };
    for (const f of words.facts) {
      const value = cut(f.value, factSize, true, valueW, valueLines);
      row(f.label, value.length, b => value.forEach((t, i) => line(t, M + labelW, b + i * factStep, factSize, true, INK)));
    }
    // The divisions (ask 4): one line each, the name and its birth years in two columns; folded, one summary line.
    const div = words.divisions;
    if (div && div.rows.length > 0) {
      if (mode.folded) {
        row('Divisions', 1, b => line(fit(div.summary, factSize, true, valueW), M + labelW, b, factSize, true, INK));
      } else {
        const anyBorn = div.rows.some(d => d.born);
        setFont(factSize, true);
        const widest = Math.max(...div.rows.map(d => doc.getTextWidth(p(d.name)) as number));
        const nameW = anyBorn ? Math.min(widest, valueW * 0.55) : valueW;
        const bornX = M + labelW + nameW + 0.35;
        setFont(factSize, false);
        cramped = div.rows.some(d => !!d.born && (doc.getTextWidth(p(d.born)) as number) > M + colW - bornX);
        row('Divisions', div.rows.length, b => div.rows.forEach((d, i) => {
          line(fit(d.name, factSize, true, nameW), M + labelW, b + i * factStep, factSize, true, INK);
          if (d.born) line(fit(d.born, factSize, false, M + colW - bornX), bornX, b + i * factStep, factSize, false, INK);
        }));
      }
    }
    // The club's own line: printed as typed, in the club's colour, under the facts. Four lines hold 90 characters at the
    // facts' floor, so it is never cut.
    if (words.ownLine) {
      baseline += 0.06;
      split(words.ownLine, factSize, true, colW, 4).forEach((t, i) => {
        line(t, M, baseline + i * factStep, factSize, true, onWhite);
        bottom = baseline + i * factStep + factSize * PT * 0.25;
      });
      baseline = bottom + 0.14 + factSize * PT * 0.8 + 0.02;
    }
    // The description, quieter: never below 18 pt until the last step.
    if (words.description) {
      const ds = Math.max(mode.descFloor, Math.round(factSize * 0.8));
      const dStep = ds * PT * 1.3;
      const text = words.description.replace(/\s+/g, ' ').trim();
      setFont(ds, false);
      descCut = (doc.splitTextToSize(p(text), colW) as string[]).length > mode.descLines;
      cut(text, ds, false, colW, mode.descLines).forEach((t, i) => {
        line(t, M, baseline + i * dStep, ds, false, SOFT);
        bottom = baseline + i * dStep + ds * PT * 0.25;
      });
    }
    return { lines, bottom, cramped, descCut };
  };

  let code = codeBlock(3);
  let body: Body;
  let gave: PosterGave | undefined;
  const over = (b: { bottom: number }) => b.bottom > code.floor;
  if (words.kind !== 'season') {
    // The tryout poster: the shipped rules, exactly (its choices are not decided).
    const mode: Mode = { tight: false, folded: false, descLines: 3, factFloor: 0.8, descFloor: 18 };
    let k = 1;
    body = layout(k, 3, mode);
    while (over(body) && k > 0.55) { k -= 0.05; body = layout(k, 3, mode); }
    // Long words of the club's own, still too tall at the smallest size: each fact keeps one line rather than print over the code.
    if (over(body)) body = layout(k, 1, mode);
  } else {
    // A season's poster makes room in the ruled order (ask 2, variant A), each step only as far as it must. A poster that
    // fits as it is (Sign up by alone) is the shipped poster: no step is taken.
    const mode: Mode = { tight: false, folded: false, descLines: 3, factFloor: 0.88, descFloor: 18 };
    let qr = 3;
    // 1. The code steps down, 3 in to 2½ in (about ten times its width: it still scans from a few metres).
    while (over(layout(1, 3, mode)) && qr > 2.5) { qr -= 0.25; code = codeBlock(qr); }
    // 2. The gaps tighten.
    if (over(layout(1, 3, mode))) mode.tight = true;
    // 3. The words shrink, never below the floor: headline 54 pt (0.8 of 68), facts 22 pt, description 18 pt.
    let k = 1;
    const full = (b: Body) => over(b) || b.cramped;
    const shrink = (lowest: number) => {
      k = 1;
      body = layout(k, 3, mode);
      while (full(body) && k > lowest + 1e-6) { k = Math.round((k - 0.05) * 100) / 100; body = layout(k, 3, mode); }
    };
    shrink(0.8);
    // 4. The divisions fold to one summary line.
    if (full(body!) && ((words.divisions?.rows.length ?? 0) > 1 || body!.cramped)) { mode.folded = true; shrink(0.8); }
    // 5. The description is cut to one line.
    if (over(body!) && words.description) { mode.descLines = 1; shrink(0.8); }
    // 6. Only then does anything print below a floor, and the window warns. The headline goes first (as drawn: the facts
    //    hold 22 pt); still too tall (a 90-character line of the club's own and the description, all ticked), every size
    //    shrinks together, as far as it must, never over the code.
    let belowFloor = false;
    if (over(body!)) { belowFloor = true; shrink(0.55); }
    if (over(body!)) { mode.factFloor = 0; mode.descFloor = 0; shrink(0.3); }
    if (over(body!)) { mode.descLines = 1; body = layout(k, 1, mode); }
    gave = {
      code: qr, tight: mode.tight, shrank: k < 1, folded: mode.folded,
      descOneLine: mode.descLines === 1 && body!.descCut, belowFloor,
    };
  }
  marks.push(...code.marks, ...body!.lines);

  return gave ? { width: W_, height: H, marks, gave } : { width: W_, height: H, marks };
}

/**
 * The poster's plan alone, for the window's preview (the server sends it with the words). `logos` are the ones the PDF
 * gets (fetched, not just addresses), or the preview shows a logo where the printed poster prints a name.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- jsPDF's class, passed in so node and a test share one builder
export function planSharePoster(jsPDFClass: any, words: ShareKitWords, logos: PosterLogos): SharePosterPlan {
  return layoutPoster(new jsPDFClass({ orientation: 'portrait', unit: 'in', format: 'letter' }), words, logos);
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
  const plan = layoutPoster(doc, words, assets);
  for (const m of plan.marks) {
    if (m.kind === 'rect') {
      doc.setFillColor(...m.fill);
      if (m.outline) { doc.setDrawColor(...m.outline.color); doc.setLineWidth(m.outline.width); }
      if (m.radius) doc.roundedRect(m.x, m.y, m.w, m.h, m.radius, m.radius, m.outline ? 'FD' : 'F');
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
    } else if (m.role === 'sponsor') {
      const logo = assets.sponsorLogos[m.index];
      if (!m.logo || !logo || !containImage(doc, logo, m.x, m.y, m.w, m.h)) drawText(doc, m.fallback);
    }
  }
  return doc;
}
