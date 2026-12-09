/**
 * lib/keepsake-card.ts
 * Client-side keepsake image for a player's season recap (Chunk D slice 3, item 3.3).
 *
 * Rides the SHIPPED share-card rail (lib/share-card.ts score cards, lib/wrapped-share-card.ts
 * Season Wrapped): draw a 1080×1080 PNG on a canvas in the browser and hand it to the OS share
 * sheet. There is no server image route, no stored asset and NO PUBLIC URL — the image exists
 * on the family's own device and the human decides where it goes.
 *
 * ⚖ THE RULE FOR EVERY PICTURE THAT NAMES A CHILD lives in lib/share-picture-look.ts (owner ruling L1,
 * 2026-12-08). It replaced this header's old "do not add a second surface that names a child": three
 * pictures now name one (this card, Season Wrapped, the award share picture), and each meets the five
 * parts written there. `KeepsakeCardData` has a `firstName` field and no surname field, and the recap
 * payload it is built from is first-name-only, for that rule's part 3. The printed certificate stays the
 * paper exception (§8.2, owner-approved).
 *
 * The family's own: a coach's "Leave out of share pictures" mark (L4) does NOT reach this card. Look
 * (colour, ink, logo tile) is the shared one (D2).
 */
import { roundRect, fitText } from '@/lib/share-card';
import {
  canvasToPng, drawCredit, drawLogoTile, inkAt, loadPictureLogo, paintGround, pictureLook,
} from '@/lib/share-picture-look';

export interface KeepsakeCardData {
  /** First name only — see the header. */
  firstName: string;
  jerseyNumber: string | null;
  teamName: string;
  seasonName: string;
  teamColor: string | null;
  /** Award names, in the order the recap shows them. Empty is fine — the card just has fewer
   *  lines, exactly like the recap has fewer blocks. */
  awardNames: string[];
  /** Whole-percent attendance, or null when the coach never recorded any. */
  attendancePct: number | null;
}

const SIZE = 1080;
const PAD = 84;
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MONO = 'ui-monospace, "SFMono-Regular", Menlo, monospace';

/**
 * "🏆 MVP · Hustle ×2" — awards collapsed to name + count, longest-standing first.
 * Returns null when there is nothing to say; the caller omits the line rather than drawing
 * an empty one.
 */
export function awardSummaryLine(awardNames: string[]): string | null {
  if (awardNames.length === 0) return null;
  const counts = new Map<string, number>();
  for (const name of awardNames) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, n]) => (n > 1 ? `${name} ×${n}` : name))
    .join(' · ');
}

export async function generateKeepsakeCardBlob(
  data: KeepsakeCardData,
  opts: { logoSrc?: string | null } = {},
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // ── Ground: the team's true colour, ink picked to read on it (D1/D2, lib/share-picture-look.ts). The
  //    payload's colour already fell back to the club's when the team has none. ──
  const look = pictureLook(data.teamColor);
  paintGround(ctx, SIZE, look);
  const logo = await loadPictureLogo(opts.logoSrc);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // ── The logo on its white tile (D3), above the eyebrow; without one the eyebrow keeps its old place. ──
  if (logo) drawLogoTile(ctx, logo, SIZE / 2, 70, 150, 420, look);

  // ── Eyebrow: team · season ──
  ctx.fillStyle = look.accent;
  ctx.font = `800 30px ${MONO}`;
  ctx.fillText(
    fitText(ctx, `${data.teamName.toUpperCase()} · ${data.seasonName.toUpperCase()}`, SIZE - PAD * 2),
    SIZE / 2, logo ? 290 : 150,
  );

  // ── The name. First name + jersey, the whole point of the card. ──
  const label = data.jerseyNumber ? `${data.firstName} #${data.jerseyNumber}` : data.firstName;
  ctx.fillStyle = look.ink;
  ctx.font = `800 150px ${SANS}`;
  ctx.fillText(fitText(ctx, label, SIZE - PAD * 2), SIZE / 2, 470);

  // ── The lines the season earned. A card with none is a name on a team colour, which is
  //    still a keepsake — it is never padded with invented ones. ──
  const lines: string[] = [];
  const awards = awardSummaryLine(data.awardNames);
  if (awards) lines.push(`🏆 ${awards}`);
  if (data.attendancePct !== null) lines.push(`${data.attendancePct}% attendance`);

  const boxTop = 580;
  const lineH = 96;
  lines.forEach((line, i) => {
    const y = boxTop + i * (lineH + 20);
    roundRect(ctx, PAD, y, SIZE - PAD * 2, lineH, 24);
    ctx.fillStyle = inkAt(look, 0.08);
    ctx.fill();
    roundRect(ctx, PAD, y, SIZE - PAD * 2, lineH, 24);
    ctx.strokeStyle = inkAt(look, 0.16);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = look.ink;
    ctx.font = `700 42px ${SANS}`;
    ctx.fillText(fitText(ctx, line, SIZE - PAD * 2 - 56), SIZE / 2, y + 62);
  });

  // ── Footer: the plain credit, never a link ──
  drawCredit(ctx, SIZE, PAD, look);

  return canvasToPng(canvas);
}
