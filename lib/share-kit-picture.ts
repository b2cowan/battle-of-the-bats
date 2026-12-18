/**
 * lib/share-kit-picture.ts — the share kit's portrait picture (Club Website Stage 9, Session 9C; q1 portrait 1080 × 1350;
 * drawing tab 3). The poster's words with no code and no sponsors: the club's logo and name, the state headline, the season
 * or team, one small line, and at the foot the club's address with the plain credit.
 *
 * Made in the admin's or coach's own browser and handed to the device's share sheet, or saved where there is none (the
 * shipped path, lib/share-card.ts). Nothing is stored and nothing has an address; it names no child, no player and holds no
 * photo (the rule for every picture: lib/share-picture-look.ts).
 */
import {
  CREDIT_FONT, CREDIT_RULE_FILL, PICTURE_SANS as SANS, canvasToPng, drawLogoTile, inkAt, logoTileWidth, normalizeHexColor,
  paintGround, type PictureLook,
} from './share-picture-look';
import { SHARE_KIT_CREDIT, type ShareKitWords } from './share-kit';

export const KIT_PICTURE = { width: 1080, height: 1350 } as const;

const PAD = 72;
const TEXT_W = KIT_PICTURE.width - PAD * 2;
const BAR = 24;                                   // the bar in the club's second colour along the bottom edge
const FOOT_RULE = KIT_PICTURE.height - BAR - 128; // the thin rule above the address and the credit

/** Greedy wrap at the context's font. A word wider than the line stands alone on its own (over-wide) line. */
function greedy(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (!line || ctx.measureText(next).width <= width) { line = next; continue; }
    lines.push(line);
    line = word;
  }
  if (line) lines.push(line);
  return lines;
}

/** The largest size from `start` down to `min` (step 4) at which the text wraps into `max` lines that all fit; at `min` it is cut. */
function fitLines(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, start: number, min: number,
  width: number, max: number): { px: number; lines: string[] } {
  for (let px = start; px >= min; px -= 4) {
    ctx.font = font(px);
    const lines = greedy(ctx, text, width);
    if (lines.length <= max && lines.every(l => ctx.measureText(l).width <= width)) return { px, lines };
  }
  ctx.font = font(min);
  return { px: min, lines: greedy(ctx, text, width).slice(0, max) };
}

/** Draw the portrait picture and return it as a PNG. `logo` is already loaded (`loadPictureLogo`), or null for none. */
export async function generateKitPictureBlob(words: ShareKitWords, look: PictureLook, logo: HTMLImageElement | null): Promise<Blob> {
  const { width: Wd, height: Ht } = KIT_PICTURE;
  const canvas = document.createElement('canvas');
  canvas.width = Wd;
  canvas.height = Ht;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  paintGround(ctx, Wd, look, Ht);
  ctx.fillStyle = normalizeHexColor(words.accent) ?? look.accent;
  ctx.fillRect(0, Ht - BAR, Wd, BAR);

  // ── The header: the logo on its white tile at the left, the club's name beside it ──
  const tileH = 128;
  let nameX = PAD;
  if (logo) {
    const tw = logoTileWidth(logo, tileH, 420);
    drawLogoTile(ctx, logo, PAD + tw / 2, PAD, tileH, 420, look);
    nameX = PAD + tw + 32;
  }
  const name = fitLines(ctx, words.clubName, px => `800 ${px}px ${SANS}`, 56, 36, Wd - PAD - nameX, 2);
  ctx.font = `800 ${name.px}px ${SANS}`;
  ctx.fillStyle = look.ink;
  ctx.textAlign = 'left';
  const nameStep = name.px * 1.12;
  let ny = PAD + tileH / 2 - ((name.lines.length - 1) * nameStep) / 2 + name.px * 0.35;
  if (!logo) ny = PAD + name.px;
  for (const line of name.lines) { ctx.fillText(line, nameX, ny); ny += nameStep; }

  // ── The body, standing on the foot: the headline, the season or team, the small line ──
  const big = fitLines(ctx, words.headline, px => `800 ${px}px ${SANS}`, 156, 88, TEXT_W, 3);
  const mid = fitLines(ctx, words.identity, px => `700 ${px}px ${SANS}`, 66, 44, TEXT_W, 2);
  const small = fitLines(ctx, words.pictureLine, px => `500 ${px}px ${SANS}`, 46, 34, TEXT_W, 2);
  const bigStep = big.px * 1.02, midStep = mid.px * 1.15, smallStep = small.px * 1.25;
  const bodyH = big.lines.length * bigStep + 36 + mid.lines.length * midStep + 18 + small.lines.length * smallStep;
  let y = FOOT_RULE - 72 - bodyH;
  ctx.fillStyle = look.ink;
  ctx.font = `800 ${big.px}px ${SANS}`;
  for (const line of big.lines) { y += bigStep; ctx.fillText(line, PAD, y - big.px * 0.18); }
  y += 36;
  ctx.font = `700 ${mid.px}px ${SANS}`;
  ctx.fillStyle = look.accent;
  for (const line of mid.lines) { y += midStep; ctx.fillText(line, PAD, y - mid.px * 0.22); }
  y += 18;
  ctx.font = `500 ${small.px}px ${SANS}`;
  ctx.fillStyle = inkAt(look, 0.85);
  for (const line of small.lines) { y += smallStep; ctx.fillText(line, PAD, y - small.px * 0.3); }

  // ── The foot: a thin rule, the club's address (words: it can't be tapped on Instagram) and the plain credit ──
  ctx.fillStyle = CREDIT_RULE_FILL;
  ctx.fillRect(PAD, FOOT_RULE, TEXT_W, 2);
  const footY = FOOT_RULE + 70;
  ctx.font = CREDIT_FONT;
  const creditW = ctx.measureText(SHARE_KIT_CREDIT).width;
  const address = fitLines(ctx, words.address, px => `700 ${px}px ${SANS}`, 34, 22, TEXT_W - creditW - 40, 1);
  ctx.textAlign = 'left';
  ctx.font = `700 ${address.px}px ${SANS}`;
  ctx.fillStyle = look.ink;
  ctx.fillText(address.lines[0] ?? '', PAD, footY);
  ctx.textAlign = 'right';
  ctx.font = CREDIT_FONT;
  ctx.fillStyle = inkAt(look, 0.75);
  ctx.fillText(SHARE_KIT_CREDIT, Wd - PAD, footY);

  return canvasToPng(canvas);
}
