import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveClubMoney } from '@/lib/club-money-route';
import { teamIdsInScope } from '@/lib/club-team-route';
import { comingDue, loadClubLoop } from '@/lib/club-money-reads';
import { loadHeadCoaches } from '@/lib/club-team-board';
import { resolvePersonNamer } from '@/lib/db';
import { COMING_DUE_DAYS, sumMoney } from '@/lib/club-money-figures';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { readTeamBills, teamBillParts } from '@/lib/club-event-team-bill-server';
import { TEAM_BILL_WORDS } from '@/lib/club-event-team-bill-words';
import { tournamentToday } from '@/lib/timezone';

/**
 * GET /api/admin/accounting/coming-due?orgSlug= — Allocations › Coming due (specimen 2): who owes
 * what, when, team by team, in three bands — overdue · sent, waiting for you to confirm · due in the
 * next 14 days (the Overview brief's own window). It replaces the Rep Teams board's Upcoming bills
 * read (`/api/admin/rep-teams/upcoming-payables`, on session 2's retire list).
 */
export const GET = withObservability(async (req: Request) => {
  const r = await resolveClubMoney(req, { scope: 'loop', write: false });
  if ('error' in r) return r.error;
  const { ctx } = r;
  const today = tournamentToday();
  const scope = await teamIdsInScope(ctx);
  // A team's bill for event tickets (Board Ready Stage 5 Part 5, part 2a; ask 68), read beside the club's bills. Only while paid
  // events are open; a member limited to some team groups reads only their teams' (a bill whose team is gone, only a member
  // with every team).
  const [loop, owedBills] = await Promise.all([
    loadClubLoop(ctx.org.id, scope),
    paidEventsOpen() ? readTeamBills(ctx.org.id, { owed: true }) : Promise.resolve([]),
  ]);
  const bills = owedBills.filter(b => (b.teamId ? !scope || scope.has(b.teamId) : !scope));
  const due = comingDue(loop, today);
  // The row's second line: who the club chases (the head coach, or "no head coach yet"), and for a
  // sent payment who said so — names, never ids.
  const all = [...Object.values(due.bands), due.later].flatMap(b => b.groups.flatMap(g => g.teams));
  const [heads, nameOf] = await Promise.all([
    loadHeadCoaches(ctx.org.id, [...new Set([...all.map(t => t.teamId), ...bills.flatMap(b => (b.teamId ? [b.teamId] : []))])]),
    resolvePersonNamer(ctx.org.id, all.map(t => t.sentBy)),
  ]);
  const headName = (teamId: string | null) =>
    (teamId ? heads.get(teamId)?.people ?? [] : []).map(p => p.name ?? p.email).filter((n): n is string => !!n)[0] ?? null;
  const named = (b: typeof due.later) => ({
    ...b,
    groups: b.groups.map(g => ({
      ...g,
      teams: g.teams.map(t => ({
        ...t,
        sentBy: nameOf(t.sentBy),
        headCoach: headName(t.teamId),
      })),
    })),
  });
  // Each team bill is its own row in the same bands, by the club bills' own band rule, never merged into a shared row.
  const bands = { overdue: named(due.bands.overdue), sent: named(due.bands.sent), due_soon: named(due.bands.due_soon) };
  const later = named(due.later);
  if (bills.length > 0) {
    for (const b of bills) {
      // What the bill still asks, as its bands read it (part 3, ask 76; walk 668 call 8): each part is its own row, so a bill with
      // an unsent part AND a part waiting for the club shows both (the unsent part in its due band, the waiting part in Sent),
      // never the whole total (a part-paid or credited bill would overstate the band).
      for (const { band, amount, daysLate } of teamBillParts(b, today)) {
        const group = {
          band, allocationId: '', allocationDescription: TEAM_BILL_WORDS.club.what(b.eventName),
          installmentNumber: 1, installmentCount: 1, dueDate: b.dueOn, daysLate, amount,
          eventBill: { id: b.id },
          teams: [{
            teamId: b.teamId ?? '', teamName: b.teamName, splitId: '', installmentId: b.id, amount,
            sentOn: b.sent?.on ?? null, sentHow: b.sent?.how ?? null, sentBy: b.sent?.byName ?? null,
            headCoach: headName(b.teamId),
          }],
        };
        const into = band === 'later' ? later : bands[band];
        into.groups.push(group);
      }
    }
    for (const b of [...Object.values(bands), later]) {
      b.groups.sort((x, y) => x.dueDate.localeCompare(y.dueDate) || x.allocationDescription.localeCompare(y.allocationDescription));
      b.count = b.groups.reduce((n, g) => n + g.teams.length, 0);
      b.amount = sumMoney(b.groups);
    }
  }
  return NextResponse.json({
    asOf: today,
    windowDays: COMING_DUE_DAYS,
    bands,
    later,
    activeTeams: [...loop.teams.values()].filter(t => !t.isArchived).length,
  });
}, { route: '/api/admin/accounting/coming-due' });
