import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { getAuthContextWithScope } from '@/lib/api-auth';
import { canOpenModule } from '@/lib/member-access';
import { isUuid } from '@/lib/utils';
import { canHouseLeague } from '@/lib/house-league-access';
import { opensEvents } from '@/lib/club-events-place';
import { opensSponsorships } from '@/lib/club-sponsorships-place';
import { eventNoticeHref } from '@/lib/money-notice-people';
import { paymentsPostToBook } from '@/lib/team-payments-server';
import { readDisputes } from '@/lib/online-dispute-read';
import { resolveOnlinePayments } from '@/lib/online-payments-route';
import { readOnlinePayment, readPaymentBookLines } from '@/lib/online-payments-list';
import type { AuthContextWithRole } from '@/lib/api-auth';
import type { PaymentRecord } from '@/lib/online-payment-names';
import type { BooksEmpty } from '@/lib/online-payments-list-shape';
import { ledgerLineHref } from '@/lib/club-ledger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** The record's door, only for someone who may open that record (drawing tab 3: "Open the team" only for those who can). */
async function doorFor(ctx: AuthContextWithRole, rec: PaymentRecord | null): Promise<{ href: string; word: 'team' | 'registration' | 'firstRegistration' | 'signup' | 'deal' } | null> {
  if (!rec) return null;
  const member = { role: ctx.role, capabilities: ctx.capabilities };
  const slug = ctx.org.slug;
  if (rec.kind === 'team') {
    // The team page's own gate (the tournaments area), so the door never leads to a refusal.
    if (!canOpenModule(ctx, ctx.org, 'module_tournaments')) return null;
    // A member assigned to some tournaments opens only theirs (`scopeGuard`'s rule). A failed read gives no door, never more.
    const scoped = await getAuthContextWithScope({ orgSlug: slug, requireOrgSlug: true }).catch(() => null);
    if (!scoped || (scoped.assignedTournamentIds !== null && !scoped.assignedTournamentIds.includes(rec.tournamentId))) return null;
    // The team's record, as `overHref` (lib/online-payment-landing.ts) builds it without its refund window.
    const q = new URLSearchParams({ tournamentId: rec.tournamentId, ...(rec.teamId ? { team: rec.teamId } : {}) });
    return { href: `/${slug}/admin/tournaments/registrations?${q.toString()}`, word: 'team' };
  }
  if (rec.kind === 'registration') {
    if (!canHouseLeague(member, ctx.org, 'read')) return null;
    const base = `/${slug}/admin/house-league/seasons/${rec.seasonId}/registrations`;
    return { href: rec.registrationId ? `${base}?reg=${rec.registrationId}` : base, word: rec.children > 1 ? 'firstRegistration' : 'registration' };
  }
  if (rec.kind === 'signup') return opensEvents(member, ctx.org) ? { href: eventNoticeHref(slug, rec.eventId, rec.signupId), word: 'signup' } : null;
  // A camp's payment opens the camp's Sign-ups tab on that sign-up (Board Ready Stage 7 Session 4), behind Events' own gate; once the
  // clean-up took the sign-up it opens the camp.
  if (rec.kind === 'camp') {
    if (!opensEvents(member, ctx.org)) return null;
    return { href: rec.signupId ? `/${slug}/admin/events/sign-ups?camp=${rec.eventId}&signup=${rec.signupId}` : `/${slug}/admin/events/${rec.eventId}`, word: 'signup' };
  }
  return opensSponsorships({ ...member, limited: !!ctx.repGroupIds }, ctx.org) ? { href: `/${slug}/admin/sponsorships/${rec.dealId}`, word: 'deal' } : null;
}

/**
 * GET /api/admin/accounting/online-payments/[paymentId]?orgSlug= — the payment window (Online payments Stage 4 Session B,
 * B4; drawing tab 3): its facts, its refunds with who made them, its dispute (read only: the treasurer never answers or
 * refunds here; Answer in Stripe stays the person's who set up payouts, `youAnswer`), the door to its record for someone who
 * may open it, and every line it wrote in the club's books. Its payouts are their own read (`./payouts`), so Stripe not
 * answering never hides the rest. Read only.
 */
export const GET = withObservability(async (req: Request, { params }: { params: Promise<{ paymentId: string }> }) => {
  const gate = await resolveOnlinePayments(req);
  if ('error' in gate) return gate.error;
  const { ctx } = gate;
  const { paymentId } = await params;
  if (!isUuid(paymentId)) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  const read = await readOnlinePayment(ctx.org.id, paymentId);
  if (!read) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  const { row, names, flow, tournamentId } = read;

  const [lines, disputes, door] = await Promise.all([
    row.state === 'clearing' ? Promise.resolve([]) : readPaymentBookLines(ctx.org.id, paymentId),
    readDisputes({ orgId: ctx.org.id, onlinePaymentIds: [paymentId], viewer: { userId: ctx.user.id, canCopy: false } }),
    doorFor(ctx, names.record),
  ]);
  let empty: BooksEmpty | null = null;
  if (!lines.length) {
    if (row.state === 'clearing') empty = 'clearing';
    else if (row.status === 'not_recorded') empty = 'notRecorded';
    else if (flow === 'tournament_team' && tournamentId && !(await paymentsPostToBook(tournamentId).catch(() => true))) empty = 'noTournamentBook';
    else empty = 'noLines';
  }
  const accounting = `/${ctx.org.slug}/admin/accounting`;
  return NextResponse.json({
    row,
    paidAt: read.paidAt,
    clearingAt: read.clearingAt,
    refunds: read.refunds.filter(r => r.status !== 'canceled').map(r => ({
      // A late payment's refund (FieldLogicHQ's) can carry the whole charge, its fee too: never more than the payment here.
      amount: Math.min(r.base, row.amount), at: r.at, name: r.name, status: r.status, bank: (r.rail ?? row.rail) === 'bank_debit', auto: r.auto,
    })),
    door,
    // Read only, and never more about a person than the Payouts list shows (/legal): the answerer's copy (the payer's contact
    // details) stays on the program's own screen, even for the person who answers in Stripe.
    dispute: (() => { const d = disputes.get(paymentId); return d ? { ...d, canCopy: false, factsList: '', factsText: '', wordsNotKept: false } : null; })(),
    disputeTeam: flow === 'tournament_team',
    books: {
      lines: lines.map(l => ({ ...l, href: ledgerLineHref(accounting, l.bookId, l.date, l.id) })),
      empty,
    },
  });
}, { route: '/api/admin/accounting/online-payments/[paymentId]' });
