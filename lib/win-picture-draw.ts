/**
 * lib/win-picture-draw.ts — the win picture, drawn (Club Website Stage 9, Session 9D; drawing tab 5; words lib/win-picture.ts).
 *
 * Portrait 1080 × 1350 in the frame the share kit's picture wears (lib/share-kit-picture.ts: the ground and the bar, the
 * logo and the club's name at the top, the address and the plain credit at the foot). The body stands on the foot:
 *   · a win: the "Final" chip, the sentence, the score large, then where and when (no score typed: the sentence is large);
 *   · a trophy: a trophy mark, the finish chip, the team large, then the event and the year.
 * Made in the admin's own browser; nothing is stored. Never a photo, never a name (lib/share-picture-look.ts).
 */
import { contrastRatio, INK_DARK, INK_WHITE } from './color-contrast';
import { roundRect } from './share-card';
import { PICTURE_SANS as SANS, canvasToPng, inkAt, normalizeHexColor, type PictureLook } from './share-picture-look';
import { KIT_BAR, KIT_FOOT_RULE, KIT_PAD as PAD, KIT_TEXT_W as TEXT_W, drawKitFoot, drawKitHeader, fitLines, kitCanvas } from './share-kit-picture';
import type { WinPictureWords } from './win-picture';

/** The trophy mark (the drawing's own, a 48-unit square), stroked in the club's second colour. */
const TROPHY_PATH = 'M14 6h20v12a10 10 0 0 1-20 0z M14 10H7a6 6 0 0 0 7 8 M34 10h7a6 6 0 0 1-7 8 M24 28v8 M16 42h16 M18 36h12';
const TROPHY_SIZE = 144;
const CHIP_FONT = `800 40px ${SANS}`;
const CHIP_H = 68;

type Fit = { px: number; lines: string[] };

/** A fit that had to cut the text ends its last line in "…" (fitLines keeps the 9C picture's own behaviour unchanged). */
function marked(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, fit: Fit): Fit {
  const words = text.split(/\s+/).filter(Boolean).length;
  const shown = fit.lines.join(' ').split(/\s+/).filter(Boolean).length;
  if (shown >= words || fit.lines.length === 0) return fit;
  ctx.font = font(fit.px);
  let last = `${fit.lines.at(-1)}…`;
  while (ctx.measureText(last).width > TEXT_W && last.includes(' ')) last = `${last.slice(0, last.lastIndexOf(' '))}…`;
  return { px: fit.px, lines: [...fit.lines.slice(0, -1), last] };
}

/** One line at the largest size from `start` down to `oneMin` when the whole text fits there; else wrapped as `fitLines` does. A
 *  short name ("U13 Ospreys") stays on one line rather than wrapping at the largest size. */
function fitPreferOne(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, start: number, oneMin: number,
  min: number, max: number): Fit {
  const one = fitLines(ctx, text, font, start, oneMin, TEXT_W, 1);
  ctx.font = font(one.px);
  if (one.lines[0] === text && ctx.measureText(text).width <= TEXT_W) return one;
  return marked(ctx, text, font, fitLines(ctx, text, font, start, min, TEXT_W, max));
}

/** The small line ("where · when"): one line when it fits; else it breaks only between its parts, never inside the day. */
function fitSmall(ctx: CanvasRenderingContext2D, text: string): Fit {
  const font = (px: number) => `500 ${px}px ${SANS}`;
  const one = fitPreferOne(ctx, text, font, 50, 38, 38, 1);
  if (one.lines[0] === text) return one;
  // dot-join-ok: finds the one dot the words put in the picture's small line (lib/win-picture.ts), to break there
  const cut = text.lastIndexOf(' · ');
  if (cut < 0) return fitLines(ctx, text, font, 50, 34, TEXT_W, 2);
  const head = marked(ctx, text.slice(0, cut), font, fitLines(ctx, text.slice(0, cut), font, 44, 34, TEXT_W, 2));
  return { px: head.px, lines: [...head.lines, text.slice(cut + 3)] };
}

/** Draw the win or championship picture and return it as a PNG. `logo` is already loaded, or null for none. */
export async function generateWinPictureBlob(words: WinPictureWords, look: PictureLook, logo: HTMLImageElement | null): Promise<Blob> {
  const { canvas, ctx } = kitCanvas(look, words.accent);
  drawKitHeader(ctx, words.clubName, look, logo);

  // The chip and the trophy mark wear the club's second colour, unless it would vanish into the ground (a club whose two
  // colours are the same, or near it): then the picture's own accent, which is picked to read on the ground (3:1, as a mark).
  const own = normalizeHexColor(words.accent);
  const second = own && contrastRatio(own, look.colour) >= 3 ? own : look.accent;
  // …and so does the bottom bar (the shared canvas paints the raw colour, which the 9C picture keeps unchanged).
  if (second !== own) {
    ctx.fillStyle = second;
    ctx.fillRect(0, canvas.height - KIT_BAR, canvas.width, KIT_BAR);
  }
  const chipInk = contrastRatio(second, INK_WHITE) >= contrastRatio(second, INK_DARK) ? INK_WHITE : INK_DARK;
  const chip = words.chip.toUpperCase();
  ctx.font = CHIP_FONT;
  const chipW = Math.min(ctx.measureText(chip).width + 48, TEXT_W);

  // The sentence over the score: up to three lines, and never cut silently (a very long team and opponent end in "…"); the
  // score always shows.
  const leadFont = (px: number) => `700 ${px}px ${SANS}`;
  const lead = words.lead ? marked(ctx, words.lead, leadFont, fitLines(ctx, words.lead, leadFont, 72, 44, TEXT_W, 3)) : null;
  // The large line: a score is one line; a team's name or a whole sentence wraps.
  const big = lead
    ? fitLines(ctx, words.big, px => `800 ${px}px ${SANS}`, 280, 160, TEXT_W, 1)
    : fitPreferOne(ctx, words.big, px => `800 ${px}px ${SANS}`, 156, 112, 88, words.kind === 'win' ? 4 : 3);
  const small = fitSmall(ctx, words.small);
  const leadStep = lead ? lead.px * 1.15 : 0, bigStep = big.px * 1.02, smallStep = small.px * 1.25;
  const markH = words.kind === 'trophy' ? TROPHY_SIZE + 28 : 0;
  const bodyH = markH + CHIP_H + 32 + (lead ? lead.lines.length * leadStep + 12 : 0) + big.lines.length * bigStep + 24
    + small.lines.length * smallStep;
  let y = KIT_FOOT_RULE - 72 - bodyH;

  if (words.kind === 'trophy') {
    ctx.save();
    // The mark's own drawing starts 7 of 48 units in and 6 down: line its cup up with the chip's edge.
    ctx.translate(PAD - (7 * TROPHY_SIZE) / 48, y - (6 * TROPHY_SIZE) / 48);
    ctx.scale(TROPHY_SIZE / 48, TROPHY_SIZE / 48);
    ctx.strokeStyle = second;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(TROPHY_PATH));
    ctx.restore();
    y += markH;
  }

  roundRect(ctx, PAD, y, chipW, CHIP_H, 10);
  ctx.fillStyle = second;
  ctx.fill();
  ctx.font = CHIP_FONT;
  ctx.fillStyle = chipInk;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(chip, PAD + 24, y + CHIP_H / 2 + 2, TEXT_W - 48);
  ctx.textBaseline = 'alphabetic';
  y += CHIP_H + 32;

  ctx.fillStyle = look.ink;
  if (lead) {
    ctx.font = `700 ${lead.px}px ${SANS}`;
    for (const line of lead.lines) { y += leadStep; ctx.fillText(line, PAD, y - lead.px * 0.22); }
    y += 12;
  }
  ctx.font = `800 ${big.px}px ${SANS}`;
  for (const line of big.lines) { y += bigStep; ctx.fillText(line, PAD, y - big.px * 0.18); }
  y += 24;
  ctx.font = `500 ${small.px}px ${SANS}`;
  ctx.fillStyle = inkAt(look, 0.85);
  for (const line of small.lines) { y += smallStep; ctx.fillText(line, PAD, y - small.px * 0.3); }

  drawKitFoot(ctx, words.address, look);
  return canvasToPng(canvas);
}
