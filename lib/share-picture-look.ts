/**
 * lib/share-picture-look.ts
 * The ONE look every picture that leaves the app wears (Coach Awards and Goals Stage 4, owner rulings D1–D3,
 * 2026-12-08): the award share picture, Season Wrapped and the family keepsake card.
 *
 * ⚖⚖ THE RULE FOR EVERY PICTURE THAT NAMES A CHILD (owner ruling L1, 2026-12-08 — replaces the keepsake card's
 * "do not add a second surface that names a child", which Season Wrapped's Most awarded tile had already broken; legal
 * review docs/agents/legal/COACH_AWARD_SHARE_PICTURE_REVIEW.md, Recommendation 3). A picture that names a child leaves
 * the app only when:
 *   1. it is made by someone who may already open that child's record;
 *   2. it is made on their own device and sent by them;
 *   3. it carries a first name and number only — never a surname, photo, date of birth, health fact, place or link;
 *   4. there is no stored copy, no public address, and nothing sent by FieldLogicHQ;
 *   5. any free text stays off until the person ticks it, and is shown in full before it goes.
 * The printed certificate stays the paper exception. A NEW picture meets all five or it is not built; the three
 * picture files point here rather than restating it. "Made with FieldLogicHQ" stays a plain credit: never a link, a
 * web address, a QR code or an offer (the Data Terms' "never used to advertise").
 *
 * THE COLOUR (D1, "true colour, text picked"; drawing "Award Share Picture" tab 2): the team's OWN colour, never
 * darkened. Text is white or near-black, whichever reads better against it (the worst case, a colour exactly halfway,
 * still reads at better than 4.5:1). The accent (eyebrow, award name) is lime where lime reads on the colour, else
 * white; on a pale colour it is the colour deepened, so a gold card keeps three levels of text rather than all
 * near-black. A team with no colour, or a colour that is not a colour (`rep_teams.color` is free text), takes the
 * club's colour, else the platform blue.
 *
 * THE LOGO (D3): on a white rounded tile — team crests are drawn for white paper and vanish on a dark colour. The tile
 * widens for a wide logo (contained, never cropped) and takes a fine edge on a pale colour.
 */
import { contrastRatio, INK_DARK, INK_WHITE } from './color-contrast';
import { roundRect } from './share-card';
import { resolveTheme } from './themes';

/** The club's colour for a picture's fallback: its theme's primary (a preset's, or its own custom one). A club with no
 *  theme resolves to the platform preset, which is the platform blue. */
export function clubPictureColour(org: { themePreset?: string | null; themePrimary?: string | null; themeAccent?: string | null }): string {
  return resolveTheme(org.themePreset, org.themePrimary, org.themeAccent).primary;
}

/** The platform primary (`--platform-primary`): the card for a team and club with no colour at all reads as
 *  deliberate FieldLogicHQ branding (owner call, Season Wrapped Batch 3 QA). A literal: canvas cannot read CSS. */
export const PLATFORM_BLUE = '#1E3A8A';
const LIME = '#D9F99D';

/** `#abc` / `#aabbcc` (any case, spaces trimmed) as `#aabbcc`; anything else null. */
export function normalizeHexColor(value: string | null | undefined): string | null {
  const v = (value ?? '').trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(v)) return `#${[...v.slice(1)].map(c => c + c).join('')}`.toLowerCase();
  return null;
}

/** Mix a `#rrggbb` toward black by `amount` (0..1). */
export function deepen(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) => Math.round(((n >> shift) & 0xff) * (1 - amount));
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

export interface PictureLook {
  /** The team's colour as drawn: the top of the ground. */
  colour: string;
  /** The ground's other end: the colour a touch deeper, so the ground is not flat. */
  colourDeep: string;
  /** White or near-black, whichever reads better on `colour`. */
  ink: string;
  /** The eyebrow and award: lime, white, or the colour deepened (see the header). */
  accent: string;
  /** True when the ink is near-black: a pale colour. The logo tile takes an edge. */
  pale: boolean;
}

/** The look for a team colour, falling back to the club's colour, then the platform blue. */
export function pictureLook(teamColour: string | null | undefined, clubColour?: string | null): PictureLook {
  const colour = normalizeHexColor(teamColour) ?? normalizeHexColor(clubColour) ?? PLATFORM_BLUE.toLowerCase();
  const ink = contrastRatio(colour, INK_WHITE) >= contrastRatio(colour, INK_DARK) ? INK_WHITE : INK_DARK;
  const deep = deepen(colour, 0.62);
  const accent = ink === INK_WHITE
    ? (contrastRatio(colour, LIME) >= 3 ? LIME : INK_WHITE)
    : (contrastRatio(colour, deep) >= 3 ? deep : ink);
  return { colour, colourDeep: deepen(colour, 0.14), ink, accent, pale: ink === INK_DARK };
}

/** The ink at an opacity, for the quieter lines (season, date, footer). */
export function inkAt(look: PictureLook, alpha: number): string {
  const n = parseInt(look.ink.slice(1), 16);
  return `rgba(${(n >> 16) & 0xff},${(n >> 8) & 0xff},${n & 0xff},${alpha})`;
}

/**
 * Paint the whole canvas in the team's colour: the drawing's 155° gradient from the colour to a touch deeper.
 * `height` (Club Website Stage 9, q1: the portrait 1080 × 1350 pictures) defaults to the width, so the four square
 * pictures (score, award, Season Wrapped, keepsake) draw exactly what they drew before — a guard pins that call.
 */
export function paintGround(ctx: CanvasRenderingContext2D, size: number, look: PictureLook, height: number = size): void {
  const g = ctx.createLinearGradient(0, 0, size * 0.4, height);
  g.addColorStop(0, look.colour);
  g.addColorStop(1, look.colourDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, height);
}

/** The type stacks and the credit's rule and face every share picture draws with (the portrait kit reads them here). */
export const PICTURE_SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const PICTURE_MONO = 'ui-monospace, "SFMono-Regular", Menlo, monospace';
export const CREDIT_RULE_FILL = 'rgba(127,127,127,0.35)';
export const CREDIT_FONT = `700 28px ${PICTURE_MONO}`;

/** The thin rule above "Made with FieldLogicHQ" and the credit itself — a plain line, never a link. */
export function drawCredit(ctx: CanvasRenderingContext2D, size: number, pad: number, look: PictureLook, ruleY = 950): void {
  ctx.fillStyle = CREDIT_RULE_FILL;
  ctx.fillRect(pad, ruleY, size - pad * 2, 2);
  ctx.fillStyle = look.ink;
  ctx.font = CREDIT_FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Made with FieldLogicHQ', size / 2, ruleY + 56);
}

/**
 * Load a logo for drawing. A club logo is on another address (public storage, which allows any site to draw it —
 * checked 2026-12-08 on dev and production: `Access-Control-Allow-Origin: *` with or without an Origin), so it is
 * asked for with `crossOrigin` and the picture can still be saved. A crest is on our own address or a data URL.
 * A logo that will not load is simply left off: the picture is never held up for it.
 */
export function loadPictureLogo(src: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise(resolve => {
    const img = new Image();
    if (/^https?:/i.test(src)) img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 8000);
    img.onload = () => { window.clearTimeout(timer); resolve(img.naturalWidth > 0 || img.width > 0 ? img : null); };
    img.onerror = () => { window.clearTimeout(timer); resolve(null); };
    img.src = src;
  });
}

/**
 * The width `drawLogoTile` gives a logo's tile at `height` (for a header that sits on the left edge and needs to know where
 * the tile ends). ⚠ The same rule as `drawLogoTile` below: change one, change the other.
 */
export function logoTileWidth(img: HTMLImageElement, height: number, maxWidth: number): number {
  const aspect = (img.naturalWidth || img.width || 1) / (img.naturalHeight || img.height || 1);
  if (aspect <= 1.15) return height;
  return Math.min(height * 0.75 * aspect, maxWidth - height * 0.28) + height * 0.28;
}

/**
 * The white logo tile, centred on `cx` with its top at `top`, `height` tall. A logo up to 1.15 times as wide as tall
 * sits in a square tile; a wider one gets a tile that widens to it (up to `maxWidth`). Returns the tile's bottom.
 */
export function drawLogoTile(
  ctx: CanvasRenderingContext2D, img: HTMLImageElement, cx: number, top: number, height: number, maxWidth: number,
  look: PictureLook,
): number {
  const w0 = img.naturalWidth || img.width || 1;
  const h0 = img.naturalHeight || img.height || 1;
  const aspect = w0 / h0;
  const wide = aspect > 1.15;
  const radius = Math.round(height * 0.16);
  let tileW: number; let drawW: number; let drawH: number;
  if (wide) {
    // The drawing: a wide logo 150 of 200 tall, 28 each side.
    const padX = height * 0.14;
    drawH = height * 0.75;
    drawW = drawH * aspect;
    if (drawW + padX * 2 > maxWidth) { drawW = maxWidth - padX * 2; drawH = drawW / aspect; }
    tileW = drawW + padX * 2;
  } else {
    // A square tile; the logo contained in its middle 80%.
    tileW = height;
    const box = height * 0.8;
    if (aspect >= 1) { drawW = box; drawH = box / aspect; } else { drawH = box; drawW = box * aspect; }
  }
  const x = cx - tileW / 2;
  roundRect(ctx, x, top, tileW, height, radius);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  if (look.pale) {
    roundRect(ctx, x + 1.5, top + 1.5, tileW - 3, height - 3, radius - 1.5);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.drawImage(img, cx - drawW / 2, top + (height - drawH) / 2, drawW, drawH);
  return top + height;
}

/** The canvas as a PNG — the one export every picture uses. */
export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Export failed'))), 'image/png', 0.95);
  });
}

/**
 * Where the picture's logo comes from — team paper's order (team crest, else the club's logo, else none). The crest
 * only on a plan that can set one (`pdf_template_settings`, the inherited gate, plan §5); the club's logo on every plan
 * (the Stage 4 prompt: "others get the club logo or nothing" — team paper itself shows no logo at all below those
 * plans, a difference put to the owner on 2026-12-08).
 */
export function pictureLogoSource(opts: {
  crestSrc: string | null;
  canUseCrest: boolean;
  clubLogoUrl: string | null | undefined;
}): string | null {
  if (opts.canUseCrest && opts.crestSrc) return opts.crestSrc;
  return opts.clubLogoUrl?.trim() || null;
}

/**
 * ⚖ L4 across seasons (Coach Awards and Goals Stage 4 review, 2026-12-09): which of a season's roster entries are left out
 * of share pictures. The mark is stored on one season's entry, and a closed season's entries can no longer be edited, so
 * reading only the closed season's own entry meant a mark set AFTER the close, or on next season's entry after a roll,
 * never reached that season's Wrapped picture. A child is left out when ANY of their entries on this team carries the
 * mark (`markedChildIds`, one read of the team's marked entries). The unsafe direction is the one a quiet lapse would
 * take, so this only ever adds: un-ticking a child later changes next season's pictures, never an earlier season's.
 */
export function entriesLeftOutOfPictures(
  roster: ReadonlyArray<{ id: string; childId: string; leaveOutOfSharePictures: boolean }>,
  markedChildIds: ReadonlySet<string>,
): Set<string> {
  return new Set(roster.filter(p => p.leaveOutOfSharePictures || markedChildIds.has(p.childId)).map(p => p.id));
}
