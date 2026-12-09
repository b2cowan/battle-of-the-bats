/**
 * lib/award-share-picture.ts
 * The one-award share picture (Coach Awards and Goals Stage 4, R1–R2; drawing "Award Share Picture", tabs 1 and 4).
 *
 * Meets the rule for every picture that names a child — see the header of `lib/share-picture-look.ts`, its single
 * home. In short: made in the coach's own browser from what they can already open, sent by them, a first name and
 * number only, nothing stored or sent by FieldLogicHQ, and the note off until ticked and shown in full.
 *
 * ⚠ SHARE-SAFE BY THE DATA SHAPE (legal must 1). `AwardPictureData` is the WHOLE of what the picture may know: there is
 * no surname, photo, date of birth, venue, time or link field to fill. `awardPictureData()` copies the allow-list
 * and nothing else, so a caller handing in a bigger object cannot widen it; `tests/unit/award-share-picture.test.ts`
 * fails the build if a field is added. The saved file's name carries the first name and the day, never a surname.
 */
import { formatShortWeekdayDate } from './timezone';
import {
  canvasToPng, drawCredit, drawLogoTile, inkAt, paintGround, type PictureLook,
} from './share-picture-look';

export interface AwardPictureData {
  /** First name only. */
  firstName: string;
  jerseyNumber: string | null;
  teamName: string;
  seasonName: string;
  awardName: string;
  awardEmoji: string | null;
  /** What it was for ("vs Kelso Ridge Raptors", a tournament's name), or null for a general recognition. */
  occasion: string | null;
  /** The award's day, as "Sat, Sep 12". */
  dateText: string;
  /** The coach's note, word for word — present ONLY when the coach ticked "Include your note". */
  note: string | null;
}

/** The team's side of the picture, as the awards list hands it to the windows (names and addresses, no picture). */
export interface AwardShareLook {
  teamName: string;
  seasonName: string;
  /** `rep_teams.color`, free text — `pictureLook` decides whether it is a colour. */
  teamColour: string | null;
  /** The club's theme colour, the fallback. */
  clubColour: string | null;
  /** The crest's own address, the club's logo, or null (`pictureLogoSource`). */
  logoSrc: string | null;
}

/** A player as the share door needs them: the first name alone, and the L4 mark. */
export interface AwardSharePlayer {
  id: string;
  firstName: string;
  number: string | null;
  leftOutOfPictures: boolean;
}

/** Every field the picture may carry. The guard test pins this list. */
export const AWARD_PICTURE_FIELDS = [
  'firstName', 'jerseyNumber', 'teamName', 'seasonName', 'awardName', 'awardEmoji', 'occasion', 'dateText', 'note',
] as const satisfies readonly (keyof AwardPictureData)[];

/** The window's words (legal musts 2 and the in-window lines; drawing tab 3). One home, for the window and the guard. */
export const AWARD_SHARE_WORDS = {
  title: 'Share this award',
  door: 'Share as a picture',
  includeNote: 'Include your note',
  noteLine: 'Your note goes on the picture word for word. Leave it off if it names another player or says anything private.',
  canShareLine: 'You send this picture yourself. It shows a first name and number, never a surname.',
  saveLine: 'Saves the picture to this device. You send it yourself.',
  share: 'Share',
  save: 'Save picture',
  making: 'Making the picture…',
  failed: 'The picture could not be made on this device.',
  leftOut: (firstName: string) => `${firstName} is left out of share pictures.`,
  // With a change typed (the Edit award window): the picture shows the SAVED award, as Print certificate prints it.
  unsavedTitle: 'Share the saved award?',
  unsavedBody: 'The picture shows this award as it was last saved, not the change you’re typing. Your change stays here.',
  unsavedKeep: 'Keep editing',
  unsavedGo: 'Share the saved award',
} as const;

/** The player page's "Leave out of share pictures" mark (L4; drawing tab 7). */
export const SHARE_PICTURES_WORDS = {
  label: 'Share pictures',
  tick: 'Leave out of share pictures',
  help: 'Their name stays off award pictures and the Season Wrapped picture. The family’s own keepsake card is the family’s choice.',
  leftOut: 'Left out',
  included: 'Included',
} as const;

/** What a caller knows about one award; anything beyond the allow-list is dropped here. */
export interface AwardPictureSource {
  firstName: string;
  jerseyNumber: string | null;
  teamName: string;
  seasonName: string;
  awardName: string;
  awardEmoji: string | null;
  /** The award's own linked event, if any, and its occasion words. */
  eventId: string | null;
  occasionLabel: string | null | undefined;
  tournamentLabel: string | null;
  /** YYYY-MM-DD */
  awardedAt: string;
  note: string | null;
}

/**
 * Narrow to the allow-list. The note goes only when `includeNote` is true (R2: off unless ticked), and then exactly as
 * written (trimmed). An award with no event and no typed occasion is a general recognition: no occasion line, the date
 * alone (drawing tab 4) — never the word "General".
 */
export function awardPictureData(src: AwardPictureSource, includeNote: boolean): AwardPictureData {
  const occasion = src.eventId ? (src.occasionLabel?.trim() || null) : (src.tournamentLabel?.trim() || null);
  const note = includeNote ? (src.note?.trim() || null) : null;
  return {
    firstName: src.firstName.trim(),
    jerseyNumber: src.jerseyNumber?.trim() || null,
    teamName: src.teamName.trim(),
    seasonName: src.seasonName.trim(),
    awardName: src.awardName.trim(),
    awardEmoji: src.awardEmoji?.trim() || null,
    occasion,
    dateText: formatShortWeekdayDate(src.awardedAt),
    note,
  };
}

/** "Ava #7", or "Ava" with no number. */
export function awardPictureName(d: Pick<AwardPictureData, 'firstName' | 'jerseyNumber'>): string {
  return d.jerseyNumber ? `${d.firstName} #${d.jerseyNumber}` : d.firstName;
}

/** `award-ava-2026-09-12.png` — the first name and the day, never a surname. */
export function awardPictureFileName(firstName: string, awardedAt: string): string {
  const name = firstName
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'player';
  const day = /^\d{4}-\d{2}-\d{2}/.test(awardedAt) ? awardedAt.slice(0, 10) : 'award';
  return `award-${name}-${day}.png`;
}

// ── Drawing ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const SIZE = 1080;
const PAD = 84;
const TEXT_W = SIZE - PAD * 2; // 912
const BOTTOM = 950;            // the credit's rule
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MONO = 'ui-monospace, "SFMono-Regular", Menlo, monospace';

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string };

function setFont(ctx: Ctx, font: string, spacingPx = 0): void {
  ctx.font = font;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacingPx}px`;
}

/** Greedy word wrap to `maxLines`; the last line ends in "…" when the text does not fit. A word wider than the line is
 *  cut. Measures at the context's current font. */
export function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  let i = 0;
  for (; i < words.length; i++) {
    const tryLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(tryLine).width <= maxWidth) { line = tryLine; continue; }
    if (line) { lines.push(line); line = words[i]; } else { line = words[i]; }
    if (lines.length === maxLines) break;
  }
  if (lines.length < maxLines && line) { lines.push(line); line = ''; i = words.length; }
  const cut = i < words.length || line !== '' || lines.some(l => ctx.measureText(l).width > maxWidth);
  if (cut && lines.length) {
    let last = lines[lines.length - 1];
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1).trimEnd();
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

interface Block { lines: string[]; font: string; spacing: number; lineH: number; gapAbove: number; fill: string }

/** Shrink a font from `start` to `min` (step 2) until `fits`; returns the size it settled on. */
function fitSize(ctx: Ctx, start: number, min: number, make: (px: number) => string, spacing: (px: number) => number,
  fits: () => boolean): number {
  let px = start;
  for (;;) {
    setFont(ctx, make(px), spacing(px));
    if (fits() || px <= min) return px;
    px -= 2;
  }
}

function header(ctx: Ctx, d: AwardPictureData, look: PictureLook, k: number): Block[] {
  // Team: shrinks, then wraps to two lines (drawing tab 4, "Long team name").
  const team = d.teamName.toUpperCase();
  const teamPx = fitSize(ctx, Math.round(34 * k), 24, px => `800 ${px}px ${MONO}`, px => px * 0.06,
    () => ctx.measureText(team).width <= TEXT_W);
  setFont(ctx, `800 ${teamPx}px ${MONO}`, teamPx * 0.06);
  const teamLines = wrapLines(ctx, team, TEXT_W, 2);
  setFont(ctx, `600 ${Math.round(30 * k)}px ${MONO}`, 30 * k * 0.06);
  const season = wrapLines(ctx, d.seasonName.toUpperCase(), TEXT_W, 1);
  return [
    { lines: teamLines, font: `800 ${teamPx}px ${MONO}`, spacing: teamPx * 0.06, lineH: teamPx * 1.2, gapAbove: 0, fill: look.accent },
    { lines: season, font: `600 ${Math.round(30 * k)}px ${MONO}`, spacing: 30 * k * 0.06, lineH: 30 * k * 1.2, gapAbove: 6, fill: inkAt(look, 0.75) },
  ];
}

function middle(ctx: Ctx, d: AwardPictureData, look: PictureLook, k: number): Block[] {
  const withNote = !!d.note;
  const out: Block[] = [];
  // The award: up to three lines (two with a note), shrinking before it is cut.
  const award = `${d.awardEmoji ? `${d.awardEmoji} ` : ''}${d.awardName.toUpperCase()}`;
  const awardMaxLines = withNote ? 2 : 3;
  let awardLines: string[] = [];
  const awardPx = fitSize(ctx, Math.round(54 * k), 34, px => `800 ${px}px ${SANS}`, px => px * 0.03,
    () => !(awardLines = wrapLines(ctx, award, TEXT_W, awardMaxLines)).some(l => l.endsWith('…')));
  setFont(ctx, `800 ${awardPx}px ${SANS}`, awardPx * 0.03);
  awardLines = wrapLines(ctx, award, TEXT_W, awardMaxLines);
  out.push({ lines: awardLines, font: `800 ${awardPx}px ${SANS}`, spacing: awardPx * 0.03, lineH: awardPx * 1.1, gapAbove: 0, fill: look.accent });

  // "Ava #7": one line, shrinking to fit.
  const who = awardPictureName(d);
  const whoPx = fitSize(ctx, Math.round((withNote ? 124 : 150) * k), 90, px => `800 ${px}px ${SANS}`, px => -px * 0.02,
    () => ctx.measureText(who).width <= TEXT_W);
  setFont(ctx, `800 ${whoPx}px ${SANS}`, -whoPx * 0.02);
  out.push({ lines: wrapLines(ctx, who, TEXT_W, 1), font: `800 ${whoPx}px ${SANS}`, spacing: -whoPx * 0.02, lineH: whoPx * 1.02, gapAbove: 18, fill: look.ink });

  if (d.occasion) {
    const px = Math.round(44 * k);
    setFont(ctx, `600 ${px}px ${SANS}`);
    out.push({ lines: wrapLines(ctx, d.occasion, TEXT_W, 2), font: `600 ${px}px ${SANS}`, spacing: 0, lineH: px * 1.2, gapAbove: 22, fill: inkAt(look, 0.9) });
  }
  const datePx = Math.round(40 * k);
  out.push({ lines: [d.dateText], font: `600 ${datePx}px ${SANS}`, spacing: 0, lineH: datePx * 1.2, gapAbove: d.occasion ? 6 : 22, fill: inkAt(look, 0.8) });

  if (d.note) {
    // "Word for word" (the line under the tick): the note shrinks before it is ever cut, so the longest note the form
    // takes (200 characters) goes on whole (/legal build re-check 2026-12-08, should 2).
    const quoted = `“${d.note}”`;
    let noteLines: string[] = [];
    const px = fitSize(ctx, Math.round(40 * k), 24, p => `italic 500 ${p}px ${SANS}`, () => 0,
      () => !(noteLines = wrapLines(ctx, quoted, 860, 5)).some(l => l.endsWith('…')));
    setFont(ctx, `italic 500 ${px}px ${SANS}`);
    noteLines = wrapLines(ctx, quoted, 860, 5);
    out.push({ lines: noteLines, font: `italic 500 ${px}px ${SANS}`, spacing: 0, lineH: px * 1.3, gapAbove: 30, fill: look.ink });
  }
  return out;
}

const height = (blocks: Block[]) => blocks.reduce((h, b) => h + b.gapAbove + b.lines.length * b.lineH, 0);

function drawBlocks(ctx: Ctx, blocks: Block[], top: number): number {
  let y = top;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const b of blocks) {
    y += b.gapAbove;
    setFont(ctx, b.font, b.spacing);
    ctx.fillStyle = b.fill;
    for (const line of b.lines) {
      ctx.fillText(line, SIZE / 2, y + b.lineH / 2);
      y += b.lineH;
    }
  }
  return y;
}

/**
 * Draw the picture (1080 × 1080) and return it as a PNG. `logo` is already loaded (`loadPictureLogo`), or null for none:
 * then the team and season move into the centred block (drawing tab 1, "No logo"). Everything shrinks together, never
 * past the credit's rule, so a long award, a long name and a three-line note still fit.
 */
export async function generateAwardPictureBlob(
  data: AwardPictureData, look: PictureLook, logo: HTMLImageElement | null,
): Promise<Blob> {
  const d = { ...data };
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('Canvas unavailable');

  paintGround(ctx, SIZE, look);

  for (let k = 1; ; k -= 0.05) {
    const tile = logo ? Math.round(200 * Math.max(k, 0.7)) : 0;
    const head = header(ctx, d, look, Math.max(k, 0.75));
    const mid = middle(ctx, d, look, k);
    const headTop = PAD;
    const headBottom = logo ? headTop + tile + 34 + height(head) : headTop;
    const midBlocks = logo ? mid : [...head, { ...mid[0], gapAbove: 56 }, ...mid.slice(1)];
    const space = BOTTOM - 24 - headBottom;
    const need = height(midBlocks);
    if (need <= space || k <= 0.6) {
      if (logo) {
        drawLogoTile(ctx, logo, SIZE / 2, headTop, tile, TEXT_W, look);
        drawBlocks(ctx, head, headTop + tile + 34);
      }
      drawBlocks(ctx, midBlocks, headBottom + Math.max(0, (space - need) / 2));
      break;
    }
  }

  drawCredit(ctx, SIZE, PAD, look, BOTTOM);
  return canvasToPng(canvas);
}
