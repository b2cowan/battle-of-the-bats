import { NextResponse } from 'next/server';
import { getEarlierSeasonOwedBills } from '@/lib/coach-club-bills';
import { teamBillsMadeOn } from '@/lib/club-event-team-bill-server';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { isUuid } from '@/lib/utils';
import { getRepAllocationSplitsForTeam } from '@/lib/db';
import { creditsBySplit } from '@/lib/club-money-reads';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { resolveCoachTeamRead } from '@/lib/coach-team-read';
import { resolveLiveCoachTeamContext } from '@/lib/coach-route-context';
import { resolveBudgetItem } from '@/lib/coach-budget-items';
import { withObservability, captureAndJson } from '@/lib/observability';
import { canViewMoney, canWriteMoney, denyUnless } from '@/lib/coach-capabilities';

/**
 * What the club has billed THIS team, in the season on screen.
 *
 * ⚠⚠ `resolveCoachTeamRead`, NOT the old hand-rolled active-year lookup (money redesign P4,
 * 2026-08-17). Two things changed with it, and both were owner rulings:
 *
 *  1. **Season-scoped.** The read underneath was team-LIFETIME while every other club-money reader —
 *     Cash on hand, the register, the season close-out pot — had been season-scoped by P3. Owner
 *     ruling: *"our default for all data is it is independent on each season."*
 *  2. **A FINISHED season still answers.** The old resolver 404'd the moment a season closed, which
 *     is why the tab vanished between seasons instead of rendering as a record. Allocations are a
 *     record of money that moved; nothing here recomputes. The read serves them, the write below
 *     refuses, and `isReadOnly` tells the screen which it is holding.
 *
 * ⚖ AND AN UNPAID BILL FROM AN EARLIER SEASON STAYS (Club Tier Stage 3c, Ask 8b — owner 2026-10-07; S3C-05).
 * A bill made on a season that then rolled over left this tab while it was still owed. `earlierSplits`: the
 * team's bills made on an EARLIER season that still have an installment the team hasn't paid, each with its
 * `season` ({ id, name } — the band names it), until it is paid. NO year or season parameter: the read is
 * "still owed", the same question the Overview's `upcoming-payables` lane asks (`coach-history-endpoint-guard`
 * stays green). A paid or settled old bill leaves the tab and lives with its season. "We've sent it" works on one
 * unchanged (the installment route checks the bill's team and club, not its season); the payment then counts in
 * THIS season — the one running when it is recorded (S3C-11, call 1). Only the working season reads them (a
 * finished season is a record).
 */
export const GET = withObservability(async (_req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveCoachTeamRead(orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const { capabilities, programYear, isReadOnly } = resolved;
  const denied = denyUnless(canViewMoney(capabilities), 'You do not have access to team finances. Ask the head coach to grant it.');
  if (denied) return denied;

  /* ⚠ THE NAMES COME WITH THE ROWS. This route used to collect the filing ids and fire its own
     `budget_items` + `budget_categories` lookup — one of three hand-rolled copies of that block
     (`/simplify`, 2026-08-17). The reader joins them now, so there is one way to turn an item id
     into a word. */
  /* ⚖ A TEAM'S BILL FOR EVENT TICKETS is a row of this list too (Board Ready Stage 5 Part 5, part 2b; ruling 55): one bill of one
     payment, its `eventBill` the kind marker the room reads. Made on this season → `splits`; an earlier season's still owed →
     `earlierSplits` (through `getEarlierSeasonOwedBills`). */
  const [allocationSplits, eventBills, earlierSplits] = await Promise.all([
    getRepAllocationSplitsForTeam(teamId, programYear.id),
    teamBillsMadeOn(teamId, programYear.id),
    isReadOnly ? Promise.resolve([]) : getEarlierSeasonOwedBills(teamId, programYear.id),
  ]);
  const splits = [...allocationSplits, ...eventBills];
  // Club Tier Stage 11d: each bill's credits, with the part each payment took — the bill room's fifth figure and its
  // "Credit Oct 14: 4 Sundays handed back" note (the payments already carry what came off them).
  const credits = await creditsBySplit(resolved.ctx.org.id, { splitIds: [...splits, ...earlierSplits].map(s => s.id) });
  const withCredits = <T extends { id: string }>(s: T) => ({
    ...s, credits: (credits.get(s.id) ?? []).map(c => ({ id: c.id, on: c.on, reason: c.description, source: c.source, parts: c.parts ?? [] })),
  });

  return NextResponse.json({ splits: splits.map(withCredits), earlierSplits: earlierSplits.map(withCredits), isReadOnly, programYearName: programYear.name });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/allocations' });

/**
 * File the club's bill under one of the TEAM's own budget words (mig 250).
 *
 * ⚠⚠ WHY THE COACH FILES THIS AND NOT THE CLUB. The parent `rep_cost_allocations` row spans every
 * team the cost was divided across, and the club does not know any one team's vocabulary — two teams
 * may legitimately file one shared diamond bill under different words. So the filing lives on the
 * SPLIT, and this is the only door that writes it.
 *
 * ⚠ ONE FILING PER SPLIT, NOT PER INSTALMENT. The instalments are a payment schedule for a single
 * thing; asking the same question four times invites four answers, and the report would then have to
 * decide which of them the allocation "is".
 *
 * ⚠ THE ITEM COMES FROM THE MONEY-OUT SIDE OF THE LIBRARY. A club bill is a cost; there is no
 * direction question to ask here (unlike a request, where the money can arrive and the filing is
 * still a cost — see the note on the requests route).
 *
 * ⚠ NOTHING ELSE ON THE SPLIT IS WRITABLE. The amount, the split method, the schedule and the notes
 * are the CLUB's, and a coach who could edit them could quietly restate what they had been billed.
 * This handler names its two columns explicitly rather than spreading a body.
 */
export const PATCH = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  // A write addresses a LIVE season — a finished one is a record.
  const resolved = await resolveLiveCoachTeamContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const { ctx, team, assignment, programYear } = resolved;
  const denied = denyUnless(canWriteMoney(assignment.capabilities), 'You do not have access to team finances. Ask the head coach to grant it.');
  if (denied) return denied;

  const body = await req.json().catch(() => ({}));
  const splitId = typeof body?.splitId === 'string' ? body.splitId : '';
  const eventBillId = typeof body?.eventBillId === 'string' ? body.eventBillId : '';
  if (!splitId && !eventBillId) return NextResponse.json({ error: 'splitId is required' }, { status: 400 });
  // A team's bill files only while paid events are open (the bill's own door asks the same), by an id of the right shape.
  if (eventBillId && (!paidEventsOpen() || !isUuid(eventBillId))) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const item = await resolveBudgetItem(body?.budgetItemId, ctx.org.id, teamId, team.sport);
  if (!item.ok) return NextResponse.json({ error: item.error }, { status: 400 });
  const filed = {
    budgetItemId: item.item?.id ?? null,
    budgetCategoryId: item.item?.categoryId ?? null,
    budgetItemName: item.item?.name ?? null,
    budgetCategoryName: item.item?.categoryName ?? null,
  };

  /* ⚖ A TEAM'S BILL FOR EVENT TICKETS files through this same door (part 2b, mig 633; ask 70): the bill and, once the club has
     confirmed it, its standing line in the team's book, in one step (`club_event_team_bill_file`). Its own season only, as a
     club bill's; the team and the club are re-asserted there, never read from the browser. */
  if (eventBillId) {
    const { data, error } = await supabaseAdmin.rpc('club_event_team_bill_file', {
      p_org: ctx.org.id, p_payment: eventBillId, p_team: teamId, p_season: programYear.id,
      p_category: filed.budgetCategoryId, p_item: filed.budgetItemId,
    });
    if (error) return captureAndJson(error, { error: 'Failed to file this bill.' }, 500);
    if (!(data as { ok?: boolean } | null)?.ok) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ split: { id: eventBillId, ...filed } });
  }

  /* ⚠⚠ THE SEASON AND THE TEAM ARE RE-ASSERTED IN THE WHERE CLAUSE, not merely read beforehand.
     `splitId` arrives from the browser, and a split id belonging to another team — or to this team
     in a season that is no longer the working one — must not be writable through this door. The
     update simply matches nothing, and the 404 below says so without confirming the id exists. */
  const { data, error } = await supabaseAdmin
    .from('rep_allocation_splits')
    .update({
      budget_item_id:     item.item?.id ?? null,
      budget_category_id: item.item?.categoryId ?? null,
    })
    .eq('id', splitId)
    .eq('team_id', teamId)
    .eq('program_year_id', programYear.id)
    .select('id')
    .maybeSingle();

  if (error) return captureAndJson(error, { error: error.message }, 500);
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json({ split: { id: splitId, ...filed } });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/allocations' });
