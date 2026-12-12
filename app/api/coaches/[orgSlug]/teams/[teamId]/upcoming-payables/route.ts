import { refuseWithoutLiveSeat } from '@/lib/coach-season-refusal';
import { NextResponse } from 'next/server';
import { getAuthContext, unauthorized, forbidden } from '@/lib/api-auth';
import {
  getCoachingAssignmentsForUser,
  getRepTeam,
  getActiveRepProgramYear,
  getRepDuesCreditsByProgramYear,
  getRepDuesPayoutsByProgramYear,
  getCommitmentStandings,
} from '@/lib/db';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { canViewMoney, denyUnless } from '@/lib/coach-capabilities';
import { tournamentToday, addCalendarDays, daysBetweenDateStrings } from '@/lib/timezone';
import { duesRemainingByInstallment } from '@/lib/coach-dues-remaining';
import { installmentLabel } from '@/lib/payable-standing';
import { clubInstallmentState, clubInstallmentDue, installmentFactsOf, type ClubInstallmentFacts } from '@/lib/club-money-figures';
import { teamBillsDueBy } from '@/lib/club-event-team-bill-server';
import { TEAM_BILL_WORDS } from '@/lib/club-event-team-bill-words';

async function resolveCoachContext(orgSlug: string, teamId: string) {
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() };
  if (ctx.org.slug !== orgSlug) return { error: forbidden() };

  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx.org.id) {
    return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  }

  const assignments = await getCoachingAssignmentsForUser(ctx.org.id, ctx.user.id);
  const assignment = assignments.find(a => a.teamId === teamId);
  if (!assignment) return { error: await refuseWithoutLiveSeat(ctx.org, ctx.user.id, teamId) };

  const programYear = await getActiveRepProgramYear(teamId);
  if (!programYear) {
    return { error: NextResponse.json({ error: 'No active program year for this team' }, { status: 404 }) };
  }

  return { ctx, team, assignment, programYear };
}

// Calendar days in the ORG timezone. Deriving "today" from the runtime (UTC in production)
// made dues read a day sooner from ~8 PM Toronto — flagged overdue the evening before.
function daysUntil(dueDateStr: string): number {
  return daysBetweenDateStrings(tournamentToday(), dueDateStr);
}

// GET /api/coaches/[orgSlug]/teams/[teamId]/upcoming-payables?days=90
export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveCoachContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error!;
  const { team, assignment, programYear } = resolved;
  const denied = denyUnless(canViewMoney(assignment.capabilities), 'You do not have access to team finances. Ask the head coach to grant it.');
  if (denied) return denied;

  const url = new URL(req.url);
  // days=0 means "no window" — the full payment-schedule tab (chunk H) needs every commitment,
  // not the hub panel's 90-day preview. includePaid=1 additionally keeps settled rows, so the
  // schedule can offer Unpaid / Paid / All rather than only what is still owed.
  const daysParam = parseInt(url.searchParams.get('days') ?? '90', 10);
  const unbounded = daysParam === 0;
  const days = unbounded ? 0 : Math.min(Math.max(isNaN(daysParam) ? 90 : daysParam, 1), 365);
  const includePaid = url.searchParams.get('includePaid') === '1';
  /**
   * ⚠⚠ WHICH LANES THE CALLER ACTUALLY WANTS (`/simplify`, altitude lens, 2026-08-20).
   *
   * This route was shaped for ONE caller — the Money Overview's three-lane panel — and every lane
   * is expensive: lane 1 walks dues schedules, instalments, payments, credits and payouts and then
   * runs `duesRemainingByInstallment`; lane 2 calls `getCommitmentStandings` for the whole season.
   *
   * The rebuilt Payables list needs the CLUB lane and nothing else — it builds the team's own bills
   * from standings it already holds, so lane 2 is the same computation done twice and lane 1 is
   * never even read. That was survivable while the old Schedule sub-tab was one of two views; P3
   * made the Payables face fetch this on every visit AND after every write, so the waste became
   * recurring. Narrowing at the SOURCE is the fix — a caller discarding two thirds of a response is
   * a workaround wearing the shape of an API call.
   *
   * ⚠ ABSENT MEANS ALL, so the hub panel and every existing caller are untouched.
   */
  const lanesParam = url.searchParams.get('lanes');
  const wanted = lanesParam ? new Set(lanesParam.split(',').map(s => s.trim())) : null;
  const wants = (lane: string) => !wanted || wanted.has(lane);

  const todayStr = tournamentToday();
  // A date string that sorts after every real due date — simpler and safer than branching every
  // comparison, and it keeps the window logic in exactly one shape.
  const cutoffStr = unbounded ? '9999-12-31' : addCalendarDays(todayStr, days);

  // ── Lane 1: player dues installments ────────────────────────────────────
  // The heaviest lane in the route — five tables plus per-player coverage arithmetic. Skipped
  // entirely when the caller did not ask for it.
  const { data: schedules } = wants('collections_due')
    ? await supabaseAdmin
      .from('rep_player_dues_schedules')
      .select('id, player_id')
      .eq('program_year_id', programYear.id)
    : { data: null };

  const scheduleIds = (schedules ?? []).map((s: any) => s.id);
  const schedulePlayerMap = new Map<string, string>(
    (schedules ?? []).map((s: any) => [s.id, s.player_id]),
  );

  let duesItems: any[] = [];
  if (scheduleIds.length > 0) {
    // ALL installments, not just the window: coverage (mig 232) is derived per player across the
    // whole schedule, so a windowed subset can't be allocated correctly. Window-filter after.
    const [{ data: installments }, { data: payRows }, seasonCredits, seasonPayouts] = await Promise.all([
      supabaseAdmin
        .from('rep_player_dues_installments')
        .select('id, schedule_id, player_id, installment_number, amount, due_date, paid_at')
        .in('schedule_id', scheduleIds)
        .order('due_date', { ascending: true }),
      supabaseAdmin
        .from('rep_dues_payments')
        .select('id, player_id, amount, received_date, created_at')
        .eq('program_year_id', programYear.id),
      getRepDuesCreditsByProgramYear(programYear.id),
      getRepDuesPayoutsByProgramYear(programYear.id),
    ]);
    /**
     * How much of each unpaid installment is already covered — by cash AND by credits (owner model
     * 2026-08-14): a bill fundraising covered is not coming due for anyone, and a partly-earned one
     * quotes only what is left to send.
     *
     * ⚠⚠ THE SHARED DERIVATION, NOT A SECOND COPY OF IT (money redesign P3, 2026-08-17). This was
     * ~28 lines of per-player grouping and `deriveDuesPosition` calls written out here, and the
     * register's scheduled overlay needed the identical answer. `lib/coach-dues-remaining.ts` was
     * extracted for both — and its own header warns that a second hand-written copy is "exactly how
     * the 'quote the face value' defect got shipped the first time." This route was that copy until
     * it was wired up. **The dues lane on the payment schedule and the dues rows on the register now
     * quote a family the same figure by construction, not by two authors agreeing.**
     */
    const remainingById = duesRemainingByInstallment({
      installments: (installments ?? []).map((i: any) => ({
        id: i.id,
        playerId: i.player_id ?? schedulePlayerMap.get(i.schedule_id) ?? '',
        installmentNumber: i.installment_number,
        amount: Number(i.amount),
        dueDate: i.due_date ?? null,
        paidAt: i.paid_at ?? null,
      })),
      payments: (payRows ?? []).map((p: any) => ({
        id: p.id, playerId: p.player_id, amount: Number(p.amount),
        receivedDate: p.received_date, createdAt: p.created_at,
      })),
      credits: seasonCredits,
      payouts: seasonPayouts,
      mode: programYear.creditApplication,
    });

    const windowed = (installments ?? []).filter((i: any) =>
      (i.due_date ?? '') <= cutoffStr && (includePaid || !i.paid_at));

    const playerIds = [...new Set(windowed.map((i: any) => i.player_id).filter(Boolean))];
    const nameMap = new Map<string, string>();

    if (playerIds.length > 0) {
      const { data: players } = await supabaseAdmin
        .from('rep_roster_players')
        .select('id, player_first_name, player_last_name')
        .in('id', playerIds);
      for (const p of players ?? []) {
        nameMap.set(p.id, [p.player_first_name, p.player_last_name].filter(Boolean).join(' '));
      }
    }

    duesItems = windowed.map((i: any) => {
      const pid = i.player_id ?? schedulePlayerMap.get(i.schedule_id);
      const d = daysUntil(i.due_date);
      // An open installment owes its REMAINDER, not its face value — a family $200 into a $300
      // installment has $100 coming due, and quoting $300 here was inventory row 12. A paid row
      // (includePaid) keeps its face value: that money was collected.
      const remaining = i.paid_at
        ? Number(i.amount)
        : (remainingById.get(i.id) ?? Number(i.amount));
      // ⚠ description/dueDate/amount double as a MERGE KEY: the Money Overview
      // ledger (MoneyNextThirtyDays) collapses dues rows that share all three
      // into one "Installment #N — X players" line. Personalizing description
      // per player (a discount note, a partial-payment marker) silently turns
      // that grouping into one-row-per-player again. A PART-PAID row leaving the
      // group via its smaller amount is deliberate — it genuinely differs, and it
      // keeps the player's name so the coach sees whose remainder it is.
      return {
        id:          i.id,
        description: `Installment #${i.installment_number}`,
        amount:      remaining,
        dueDate:     i.due_date,
        daysUntilDue: d,
        overdue:     !i.paid_at && d < 0,
        paid:        !!i.paid_at,
        label:       pid ? (nameMap.get(pid) ?? null) : null,
      };
    }).filter((i: any) => i.paid || i.amount > 0.005);
  }

  // ── Lane 2: team commitments (their installments) ────────────────────────
  //
  // ⚠⚠ REWRITTEN FOR THE PAYABLES REBUILD (P1, mig 255). This lane used to read the deposit and
  // balance columns directly and build two rows out of them. Three things were wrong with that and
  // all three are why the rebuild exists:
  //
  //   · A commitment could only ever have TWO dated pieces. A monthly dome block had nowhere to go.
  //   · `paid` was a boolean per half, so a half-settled piece read as fully UNPAID — and the
  //     schedule quoted its FULL amount as still due, overstating what the team owed.
  //   · `if (!h.due …) continue` silently DROPPED a commitment with no due date recorded. That is
  //     the old "No schedule" state: a real obligation, absent from this list, absent from the
  //     Overview's next-30, with no way to mark it paid. R1 means it cannot exist any more, so
  //     nothing here has to skip a row to protect itself.
  //
  // The amount shown is now what is STILL OWED on the piece, not its face value — `commitmentStanding`
  // owns that arithmetic (`memory/coach-money-one-arithmetic.md`: one home per question).
  // ⚠ SKIPPED FOR A CALLER THAT DOES NOT WANT IT — `getCommitmentStandings` walks the whole
  // season's plans and payments, and the rebuilt Payables list already holds that answer.
  const wantsTeamLane = wants('team_payables');
  const { data: expenses } = wantsTeamLane
    ? await supabaseAdmin
      .from('rep_team_expenses')
      .select('id, description, category')
      .eq('team_id', teamId)
      .eq('program_year_id', programYear.id)
    : { data: null };

  const standings = wantsTeamLane ? await getCommitmentStandings(programYear.id) : {};

  const expenseItems: any[] = [];
  for (const e of expenses ?? []) {
    const standing = standings[e.id];
    if (!standing) continue;
    for (const inst of standing.installments) {
      const settled = inst.state === 'settled';
      if (settled && !includePaid) continue;
      if (inst.dueDate > cutoffStr) continue;
      const d = daysUntil(inst.dueDate);
      expenseItems.push({
        id:          inst.id,
        expenseId:   e.id,
        /* ⚖ THE `half` FIELD RETIRED WITH THE MARK-PAID DOOR (P2). The Record-a-payment door aims
           at a PIECE, and this is its id — there is no deposit/balance vocabulary left to keep. */
        installmentId: inst.id,
        installmentNumber: inst.installmentNumber,
        installmentCount: standing.installments.length,
        /* ⚠ THE SHARED RULE, not a fourth spelling of it. The register, Budget vs. Actual's
           Scheduled drill-in and its Actuals drill-in name the same piece of the same commitment,
           and until P1 the product had three different words for it — a coach reconciling a bank
           statement across three screens had to work out they were one payment. */
        description: installmentLabel(e.description, inst.installmentNumber, standing.installments.length),
        category:    e.category ?? null,
        /* What is STILL OWED, not the face value. A $450 piece with $200 against it is $250 due —
           the old shape could only say "$450, unpaid", which is the figure a coach would have
           budgeted around. */
        amount:      settled ? inst.amount : inst.remaining,
        appliedSoFar: inst.applied,
        dueDate:     inst.dueDate,
        daysUntilDue: d,
        overdue:     !settled && d < 0,
        paid:        settled,
        /* ⚠ R4 — partly paid counts as UNPAID here too. It is surfaced as its own flag rather than
           folded into `paid`, so a caller that only knows the old two-state world still behaves
           correctly (it reads "not paid", which is true) while the schedule can say "$200 of $450". */
        partlyPaid:  inst.state === 'partly_paid',
        label:       null,
      });
    }
  }
  expenseItems.sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));

  // ── Lane 3: org allocation installments ────────────────────────────────
  // The one lane the rebuilt Payables list actually asks for — what the club has billed this team,
  // which is not a `rep_team_expenses` record and so has no standing to read locally.
  // A team's bill for event tickets is read alongside (part 2b): it needs nothing the split reads return.
  const eventBills = wants('org_payables') ? teamBillsDueBy(teamId, cutoffStr, includePaid) : Promise.resolve([]);
  /** One club-bill payment as a lane item, by the club's one state rule — an allocation's installment or an event bill's one. */
  const clubBillItem = (p: { id: string; splitId: string; description: string; facts: ClubInstallmentFacts; label: string }) => {
    const state = clubInstallmentState(p.facts, todayStr);
    return {
      id: p.id, splitId: p.splitId, description: p.description,
      // What is left to pay on it: its amount less any credit.
      amount: clubInstallmentDue(p.facts),
      dueDate: p.facts.dueDate,
      daysUntilDue: daysUntil(p.facts.dueDate),
      // The club's one overdue rule: a sent payment is never overdue.
      overdue: state === 'overdue',
      // Settled from the TEAM's side once the money left — sent or received (the register's rule).
      paid: state === 'received' || state === 'sent' || state === 'credited',
      waitingOnClub: state === 'sent',
      label: p.label,
    };
  };
  const { data: splits } = wants('org_payables')
    ? await supabaseAdmin
      .from('rep_allocation_splits')
      .select(`
        id,
        rep_cost_allocations ( description )
      `)
      .eq('team_id', teamId)
      .eq('org_id', team.orgId)
    : { data: null };

  const splitIds = (splits ?? []).map((s: any) => s.id);
  const splitDescMap = new Map<string, string>(
    (splits ?? []).map((s: any) => [s.id, (s.rep_cost_allocations as any)?.description ?? 'Org allocation']),
  );

  let allocItems: any[] = [];
  if (splitIds.length > 0) {
    let allocQuery = supabaseAdmin
      .from('rep_allocation_installments')
      .select('id, split_id, installment_number, amount, credited_amount, due_date, paid_at, sent_at')
      .in('split_id', splitIds)
      .lte('due_date', cutoffStr)
      .order('due_date', { ascending: true });
    /* ⚖ "Still to pay" excludes what the coach has SENT (Club Tier Stage 3a, question 1): the team's
       money has left; it waits on the club's confirmation, not on the team. */
    if (!includePaid) allocQuery = allocQuery.is('paid_at', null).is('sent_at', null);
    const { data: allocInst } = await allocQuery;

    // A payment a credit covers whole (Club Tier Stage 11d) is owed by nobody: it leaves the lane.
    allocItems = (allocInst ?? []).filter((i: any) => includePaid || clubInstallmentDue(installmentFactsOf(i)) > 0).map((i: any) => clubBillItem({
      id: i.id,
      /* ⚠ THE BILL THIS PIECE BELONGS TO, not just the piece (2026-09-06). Without it the Ledger
         knew a club bill's instalments but had no way to name the BILL those instalments are on,
         so its "open on the Club tab" link could only land on the TOP of that tab — a list that
         reads as a repeat of the one the coach just left, with the same row to find and click a
         third time. The Club tab has been addressable by `?clubBill=<splitId>` since List · Room ·
         Question; this is the id that fills it. `expenseId` on the team lane beside it is the
         exact same idea for the other kind of bill. */
      splitId: i.split_id,
      description: splitDescMap.get(i.split_id) ?? 'Org allocation',
      facts: installmentFactsOf(i),
      label: `Installment #${i.installment_number}`,
    }));
  }
  /* A TEAM'S BILL FOR EVENT TICKETS is a club bill on this lane too (Board Ready Stage 5 Part 5, part 2b): its bill's id the Club
     tab's `?clubBill=` key, by the same state rule. Since part 3 (mig 638, ruling 76) a bill may be paid in more than one press:
     every pay line and the line still to send is a payment here, kept by the allocations' own rule above (unsettled: neither
     received nor sent, something left to pay). */
  for (const b of await eventBills) {
    for (const i of b.installments) {
      if (!includePaid && (i.paidAt || i.sentAt || clubInstallmentDue(i) <= 0)) continue;
      allocItems.push(clubBillItem({ id: i.id, splitId: b.id, description: b.allocationDescription, facts: i, label: TEAM_BILL_WORDS.coach.kind }));
    }
  }
  allocItems.sort((a, b) => String(a.dueDate ?? '').localeCompare(String(b.dueDate ?? '')));

  return NextResponse.json({
    lanes: [
      { id: 'collections_due', title: 'Dues Coming Due',     emptyMessage: 'No player dues due in this window.',      items: duesItems },
      { id: 'team_payables',   title: 'Team Bills',          emptyMessage: 'No bill payments due in this window.',    items: expenseItems },
      /* ⚠ "Club", not "Org" (owner ruling 2026-08-17, money redesign P4). This lane title survived
         the merge as the last coach-facing string still calling the relationship by the schema's
         word, on the Money Overview — one tab away from a tab now called Club. The lane `id` is
         DELIBERATELY unchanged: it is a wire value the Overview panel keys its rows on, and
         renaming it would be a silent behaviour change dressed as copy. */
      { id: 'org_payables',    title: 'Club Bills Due',      emptyMessage: 'Nothing owed to your club in this window.', items: allocItems },
    ],
  });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/upcoming-payables' });
