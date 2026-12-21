import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { withObservability, captureAndJson } from '@/lib/observability';
import { gstHstShows } from '@/lib/money-setup';
import { readClubGstHst, saveClubGstHst, type ClubGstHst } from '@/lib/club-money-settings-server';
import { isGstNumber, normalizeGstNumber } from '@/lib/club-sponsorships';
import { SPONSORSHIPS_WORDS as SW } from '@/lib/club-sponsorships-words';
import { tournamentToday } from '@/lib/timezone';
import { writeOrgAudit } from '@/lib/org-audit';
import { GST_HST_AUDIT_ACTION } from '@/lib/member-audit';

/**
 * GST/HST — "Registered for GST/HST", its number and the day it took effect (Board Ready Stage 5 Part 4, ruling 10, 2026-11-30).
 * ⚖ ASKED ONCE (Club seats Stage 2, ruling 6, 2026-12-19): set here alone — Accounting › Setup, or Settings › Money on a plan
 * without Accounting. Sponsorships' Invoice details reads it and no longer writes it. Stored on `club_sponsorship_settings`
 * (mig 578 adds the day).
 *
 *   - The owner, admins and the treasurer read and change it — the seats of Invoice details (`INVOICE_DETAILS_EDITORS`), but
 *     NOT through Sponsorships access: a club without Sponsorships has this card too. Every other seat is refused here.
 *   - PATCH `{ registered: boolean, number?: string, from?: 'YYYY-MM-DD' }`. Registered needs a valid number and a day that
 *     is not in the future; a number or day not sent keeps the stored one (a registration keeps the day it took effect).
 *     Not registered clears both.
 *   - A change is one line on the club's record, `{ change: 'registered' | 'changed' | 'unregistered' }` — never the number.
 *   - Answers 404 where nothing the club sells can carry it (`gstHstShows`: Sponsorships on the plan, or paid events open).
 */
export const dynamic = 'force-dynamic';

const closed = () => NextResponse.json({ error: 'Not found' }, { status: 404 });
const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

async function seat(req: Request) {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { ctx: null, refused: unauthorized() };
  // The seats of Invoice details (INVOICE_DETAILS_EDITORS), spelled out so the admin-read guard reads the gate.
  if (!['owner', 'admin', 'treasurer'].includes(ctx.role)) return { ctx: null, refused: forbidden() };
  if (!gstHstShows(ctx.org)) return { ctx: null, refused: closed() };
  return { ctx, refused: null };
}

const isRealDay = (s: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

export const GET = withObservability(async (req: Request) => {
  const s = await seat(req);
  if (s.refused) return s.refused;
  try {
    return NextResponse.json({ gstHst: await readClubGstHst(s.ctx.org.id) });
  } catch (err) {
    return captureAndJson(err, { error: 'We couldn’t read the GST/HST setting.' }, 500);
  }
}, { route: '/api/admin/org-settings/gst-hst' });

export const PATCH = withObservability(async (req: Request) => {
  const s = await seat(req);
  if (s.refused) return s.refused;
  const { ctx } = s;

  const body = await req.json().catch(() => null) as { registered?: unknown; number?: unknown; from?: unknown } | null;
  if (!body || typeof body !== 'object' || typeof body.registered !== 'boolean') return bad('Nothing to update');

  let before: ClubGstHst;
  try { before = await readClubGstHst(ctx.org.id); } catch (err) { return captureAndJson(err, { error: 'We couldn’t read the GST/HST setting.' }, 500); }

  let next: ClubGstHst;
  if (!body.registered) {
    next = { registered: false, number: null, from: null };
  } else {
    // A number or day not sent keeps what is stored.
    const rawNumber = 'number' in body ? (typeof body.number === 'string' ? body.number : '') : (before.number ?? '');
    if (!rawNumber.trim()) return bad(SW.invoice.errNumberNeeded);
    if (!isGstNumber(rawNumber)) return bad(SW.invoice.errNumber);
    const rawDay = 'from' in body ? (typeof body.from === 'string' ? body.from.trim() : '') : (before.from ?? '');
    // (not drawn)
    if (!rawDay || !isRealDay(rawDay)) return bad('Choose the day your registration took effect.');
    if (rawDay > tournamentToday()) return bad('That day hasn’t come yet. Choose today or an earlier day.');
    next = { registered: true, number: normalizeGstNumber(rawNumber), from: rawDay };
  }

  // Already as asked (a double press, or two tabs): nothing is written or logged.
  if (next.registered === before.registered && next.number === before.number && next.from === before.from) {
    return NextResponse.json({ gstHst: before });
  }

  let saved: ClubGstHst;
  try { saved = await saveClubGstHst(ctx.org.id, ctx.user.id, next); } catch (err) { return captureAndJson(err, { error: 'We couldn’t save that. Try again.' }, 500); }

  const change = !next.registered ? 'unregistered' : before.registered ? 'changed' : 'registered';
  await writeOrgAudit(ctx.org.id, ctx.user.id, null, GST_HST_AUDIT_ACTION, { change });
  return NextResponse.json({ gstHst: saved });
}, { route: '/api/admin/org-settings/gst-hst' });
