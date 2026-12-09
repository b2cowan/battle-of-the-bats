/**
 * lib/wrapped-share-card.ts
 * Client-side Season Wrapped image generator (Coach Portal Batch 3, wow #7 / D3).
 * Same pattern as lib/share-card.ts (score cards): draw a 1080×1080 PNG on a canvas and
 * hand it to the OS share sheet — no server image infra, no public route, the coach
 * decides where it goes. Share-safe by construction: the payload's award line already
 * carries first name + jersey only, and no money data exists in the payload at all.
 *
 * ⚖ Meets the rule for every picture that names a child — its single home is the header of
 * lib/share-picture-look.ts (owner ruling L1, 2026-12-08). Its Most awarded tile is the line that names one;
 * a player marked "Leave out of share pictures" takes that tile off (L4, in `wrappedShareCardData`).
 * ⚖ D1/D2: the team's TRUE colour with text picked for it, and the team's logo on a white tile, from the same
 * rule as the award picture. Without a logo the layout is exactly the pre-Stage-4 one; with one, the stack
 * moves down under the tile.
 */
import { wrappedShareCardData, type WrappedShareCardData } from '@/lib/season-wrapped';
import { roundRect, fitText } from '@/lib/share-card';
import { canvasToPng, drawCredit, drawLogoTile, inkAt, loadPictureLogo, pictureLook } from '@/lib/share-picture-look';
// ⚠ THE SHARED FORMATTER. This file DRAWS the record onto the downloadable PNG - the one
// artifact of Season Wrapped that leaves the app. It hand-rolled its own spelling, so the
// on-screen card and the image a coach shares disagreed about the same season.
import { formatRecord } from '@/lib/coach-season-record';

/**
 * What the card may know. An ALIAS of the allow-listed shape in `lib/season-wrapped.ts`, not a
 * second definition — the narrowing function and the type it produces must not be able to
 * drift apart, or the allow-list stops being a guarantee.
 */
export type WrappedCardData = WrappedShareCardData;

const SIZE = 1080;
const PAD = 84;
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MONO = 'ui-monospace, "SFMono-Regular", Menlo, monospace';
function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
}

/**
 * ⚠ Accepts a SUPERSET and narrows it here, rather than trusting callers to pre-narrow.
 *
 * The allow-list only guarantees anything if it cannot be skipped. `SeasonWrappedPayload` is a
 * structural superset of the share-safe shape, and TypeScript does not excess-property-check a
 * non-literal argument — so `generateWrappedCardBlob(wrapped)` would have compiled cleanly and
 * silently returned to "safe because the drawing code happens not to read it", the exact state
 * Game-Day P2 found and fixed. Narrowing at the door means every caller is safe by default.
 */
export async function generateWrappedCardBlob(
  payload: WrappedCardData,
  opts: { logoSrc?: string | null } = {},
): Promise<Blob> {
  const data = wrappedShareCardData(payload);
  const logo = await loadPictureLogo(opts.logoSrc);
  const look = pictureLook(data.teamColor);
  // With a logo the whole stack moves down under its tile (120 tall from y 64); without one, nothing moves.
  const dy = logo ? 104 : 0;
  const tight = logo ? 1 : 0;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // ── Ground: the team's own colour (D1), the club's when it has none, else the platform blue ──
  const g = ctx.createLinearGradient(0, 0, SIZE * 0.4, SIZE);
  g.addColorStop(0, look.colour);
  g.addColorStop(1, look.colourDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE, SIZE);

  if (logo) drawLogoTile(ctx, logo, SIZE / 2, 64, 120, SIZE - PAD * 2, look);

  // ── Eyebrow + identity ──
  ctx.fillStyle = look.accent;
  ctx.font = `800 34px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('SEASON WRAPPED', SIZE / 2, 128 + dy);

  ctx.fillStyle = inkAt(look, 0.85);
  ctx.font = `700 44px ${SANS}`;
  ctx.fillText(fitText(ctx, data.teamName, SIZE - PAD * 2), SIZE / 2, 196 + dy - 14 * tight);
  ctx.fillStyle = inkAt(look, 0.6);
  ctx.font = `600 30px ${SANS}`;
  ctx.fillText(fitText(ctx, data.seasonName, SIZE - PAD * 2), SIZE / 2, 244 + dy - 22 * tight);

  // ── Record ──
  const rec = data.record;
  const recText = rec.games > 0
    ? formatRecord({ w: rec.wins, l: rec.losses, t: rec.ties })
    : 'That’s a wrap';
  ctx.fillStyle = look.ink;
  ctx.font = `800 ${rec.games > 0 ? 176 : 96}px ${MONO}`;
  ctx.fillText(recText, SIZE / 2, (rec.games > 0 ? 430 : 400) + dy - 44 * tight);
  if (rec.games > 0) {
    ctx.fillStyle = inkAt(look, 0.6);
    ctx.font = `600 30px ${SANS}`;
    // dot-join-ok: the record's quiet caption, two items (unchanged words; Stage 4 only moved the line)
    ctx.fillText(`${rec.games} game${rec.games === 1 ? '' : 's'} · league & tournament play`, SIZE / 2, 486 + dy - 52 * tight);
  }

  // ── Stat tiles (only the earned ones; up to 4, two per row) ──
  const tiles: { label: string; value: string; sub: string }[] = [];
  if (data.longestStreak) {
    tiles.push({
      label: 'LONGEST STREAK',
      value: `${data.longestStreak.length} wins`,
      sub: `${fmtDate(data.longestStreak.startsAt)} – ${fmtDate(data.longestStreak.endsAt)}`,
    });
  }
  if (data.closestGame) {
    const cg = data.closestGame;
    tiles.push({
      label: 'CLOSEST GAME',
      value: `${cg.teamScore}–${cg.opponentScore} ${cg.result === 'win' ? 'W' : 'L'}`,
      sub: cg.opponent ? `${cg.homeAway === 'away' ? '@' : 'vs'} ${cg.opponent} · ${fmtDate(cg.startsAt)}` : fmtDate(cg.startsAt),
    });
  }
  if (data.attendanceRate) {
    tiles.push({ label: 'ATTENDANCE', value: `${data.attendanceRate.pct}%`, sub: 'game days' });
  }
  if (data.topAward) {
    const extra = data.topAward.tiedWith.length > 0 ? ` & ${data.topAward.tiedWith.join(' & ')}` : '';
    tiles.push({
      label: 'MOST AWARDED',
      value: fitTileValue(data.topAward.playerLabel + extra),
      sub: `${data.topAward.count} award${data.topAward.count === 1 ? '' : 's'}${data.topAward.topTypeName ? ` · ${data.topAward.topTypeName}` : ''}`,
    });
  }
  if (tiles.length < 4 && data.lineupFact) {
    const lf = data.lineupFact;
    tiles.push({
      label: 'LINEUP FACT',
      value: formatRecord({ w: lf.wins, l: lf.losses, t: lf.ties }),
      sub: `reused ${lf.uses}× · never beaten`,
    });
  }
  if (tiles.length === 0) {
    tiles.push({ label: 'ROSTER', value: `${data.rosterCount} players`, sub: 'a season together' });
  }

  function fitTileValue(v: string): string {
    return v.length > 18 ? `${v.slice(0, 17)}…` : v;
  }

  const shown = tiles.slice(0, 4);
  const cols = shown.length === 1 ? 1 : 2;
  const rows = Math.ceil(shown.length / cols);
  const tileW = cols === 1 ? SIZE - PAD * 2 : (SIZE - PAD * 2 - 24) / 2;
  const tileH = 150;
  const gridTop = 560 + dy - 86 * tight;
  shown.forEach((t, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    // Center a lone last tile in its row.
    const inLastRow = row === rows - 1;
    const lastRowCount = shown.length - (rows - 1) * cols;
    const offsetX = inLastRow && lastRowCount === 1 && cols === 2 ? (tileW + 24) / 2 : 0;
    const x = PAD + offsetX + col * (tileW + 24);
    const y = gridTop + row * (tileH + 24);
    roundRect(ctx, x, y, tileW, tileH, 20);
    ctx.fillStyle = inkAt(look, 0.08);
    ctx.fill();
    roundRect(ctx, x, y, tileW, tileH, 20);
    ctx.strokeStyle = inkAt(look, 0.14);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = inkAt(look, 0.6);
    ctx.font = `700 22px ${MONO}`;
    ctx.fillText(t.label, x + 28, y + 46);
    ctx.fillStyle = look.ink;
    ctx.font = `800 44px ${SANS}`;
    ctx.fillText(fitText(ctx, t.value, tileW - 56), x + 28, y + 96);
    ctx.fillStyle = inkAt(look, 0.7);
    ctx.font = `500 24px ${SANS}`;
    ctx.fillText(fitText(ctx, t.sub, tileW - 56), x + 28, y + 130);
  });

  // ── Footer brand: a plain credit, never a link ──
  drawCredit(ctx, SIZE, PAD, look);

  return canvasToPng(canvas);
}
