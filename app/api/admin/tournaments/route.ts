import { createClient } from '@supabase/supabase-js';
import {
  getAuthContextWithScope,
  unauthorized,
  forbidden,
  scopeGuard,
} from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import type { TournamentStatus } from '@/lib/types';
import { TOURNAMENT_FORMAT_VALUES } from '@/lib/tournament-phase';
import { adminTournamentListView, readAdminTournamentRows, type AdminTournamentRow } from '@/lib/admin-tournament-list';
import { canOpenModule } from '@/lib/member-access';
import { supabaseAdmin, getOrgOwnerEmail } from '@/lib/supabase-admin';
import { resolveTournamentContactEmail } from '@/lib/db';
import { hasPlanFeature } from '@/lib/plan-features';
import { SITE_URL, tournamentResultsFinalizedHtml, resolveCoachRecipient, coachEmailsPaused } from '@/lib/email';
import { sendTransactionalEmail } from '@/lib/platform-email-templates';
import { tournamentMailFaceFor } from '@/lib/club-email-context';
import { writePlatformEvent } from '@/lib/platform-events';
import { ROSTER_WAIVER_TEXT_MAX_LENGTH } from '@/lib/roster-requirements';
import { isProvinceCode } from '@/lib/canadian-provinces';
import { withObservability } from '@/lib/observability';
import { playedCounts } from '@/lib/event-recap';
import { fetchAllIn } from '@/lib/supabase-paging';
import { RECORD_WORDS, slotsInUseRefusal } from '@/lib/tournament-status-words';
import { hasFiniteSlots, needsFreeSlot, readSlotHolders, visibleHolder } from '@/lib/tournament-slot';
import { activationMissing } from '@/lib/tournament-activation';
import { notifyTeamCoaches } from '@/lib/team-coach-notices';
import { TEAM_COACH_WORDS } from '@/lib/team-coach-notice-plan';
import { tournamentLengthOrderRefusal } from '@/lib/tournament-overlap-guard';
import { isClubSectionWord } from '@/lib/consumer-routes';
import { SECTION_WORD_REFUSAL } from '@/lib/tournament-name';
import { teamsWithMoney } from '@/lib/team-money-guard';
import { feeFieldsMoved, owedChanged } from '@/lib/online-pay-pages';
import { TEAM_RECORD_WORDS } from '@/lib/registration-words';
import { switchSealedRecord } from '@/lib/sealed-record-site';

function isDateValue(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function normalizeTournamentName(name: string) {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

type CompletionNotificationTournament = {
  id: string;
  name: string;
  slug: string | null;
  status: TournamentStatus | null;
  contact_email: string | null;
  notify_teams_on_complete: boolean | null;
  results_notified_at: string | null;
  settings: Record<string, unknown> | null;
};

type ResultsNotificationTeam = {
  id: string;
  name: string;
  coach: string | null;
  email: string | null;
  coach_email: string | null;
};

function normalizeEmail(value: unknown) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

async function trackResultsNotificationEvent(input: {
  orgId: string;
  userId: string;
  userEmail?: string | null;
  planId: string;
  tournamentId: string;
  status: 'attempted' | 'blocked' | 'completed' | 'skipped';
  notified?: number;
  reason?: string;
}) {
  await writePlatformEvent({
    eventType: 'tournament_plus_feature_used',
    source: 'app',
    orgId: input.orgId,
    actorUserId: input.userId,
    actorEmail: input.userEmail,
    planId: input.planId,
    metadata: {
      feature: 'post_tournament_summary',
      action: 'send_post_event_results_notification',
      tournamentId: input.tournamentId,
      status: input.status,
      notified: input.notified,
      reason: input.reason,
    },
  });
}

async function sendCompletionResultsNotification(input: {
  ctx: NonNullable<Awaited<ReturnType<typeof getAuthContextWithScope>>>;
  tournament: CompletionNotificationTournament;
}) {
  const { ctx, tournament } = input;

  await trackResultsNotificationEvent({
    orgId: ctx.org.id,
    userId: ctx.user.id,
    userEmail: ctx.user.email,
    planId: ctx.org.planId,
    tournamentId: tournament.id,
    status: 'attempted',
  });

  if (!tournament.notify_teams_on_complete) {
    await trackResultsNotificationEvent({
      orgId: ctx.org.id,
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      planId: ctx.org.planId,
      tournamentId: tournament.id,
      status: 'skipped',
      reason: 'disabled',
    });
    return;
  }

  // Phase 5n master switch: the organizer paused all automatic coach emails → suppress the
  // post-event results email too. ("Post-Event Results" above is the per-event control; this
  // is the org-wide override layered on top.)
  if (coachEmailsPaused(tournament.settings)) {
    await trackResultsNotificationEvent({
      orgId: ctx.org.id,
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      planId: ctx.org.planId,
      tournamentId: tournament.id,
      status: 'skipped',
      reason: 'paused',
    });
    return;
  }

  if (tournament.results_notified_at) {
    await trackResultsNotificationEvent({
      orgId: ctx.org.id,
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      planId: ctx.org.planId,
      tournamentId: tournament.id,
      status: 'skipped',
      reason: 'already_notified',
    });
    return;
  }

  if (!hasPlanFeature(ctx.org.planId, 'post_tournament_summary')) {
    await trackResultsNotificationEvent({
      orgId: ctx.org.id,
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      planId: ctx.org.planId,
      tournamentId: tournament.id,
      status: 'blocked',
      reason: 'plan_gate',
    });
    return;
  }

  if (!tournament.slug) {
    await trackResultsNotificationEvent({
      orgId: ctx.org.id,
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      planId: ctx.org.planId,
      tournamentId: tournament.id,
      status: 'skipped',
      reason: 'missing_slug',
    });
    return;
  }

  const notifiedAt = new Date().toISOString();
  const { data: lockRows, error: lockError } = await supabaseAdmin
    .from('tournaments')
    .update({ results_notified_at: notifiedAt })
    .eq('id', tournament.id)
    .eq('org_id', ctx.org.id)
    .is('results_notified_at', null)
    .select('id');

  if (lockError) throw lockError;
  if (!lockRows?.length) {
    await trackResultsNotificationEvent({
      orgId: ctx.org.id,
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      planId: ctx.org.planId,
      tournamentId: tournament.id,
      status: 'skipped',
      reason: 'already_notified',
    });
    return;
  }

  const { data: teams, error: teamsError } = await supabaseAdmin
    .from('teams')
    .select('id, name, coach, email, coach_email')
    .eq('tournament_id', tournament.id)
    .eq('status', 'accepted');

  if (teamsError) throw teamsError;

  const recipients = new Map<string, ResultsNotificationTeam>();
  for (const team of (teams ?? []) as ResultsNotificationTeam[]) {
    const email = normalizeEmail(team.email);
    if (email && !recipients.has(email)) recipients.set(email, { ...team, email });
  }

  const resultsUrl = `${SITE_URL}/${ctx.org.slug}/${tournament.slug}/standings`;
  const scheduleUrl = `${SITE_URL}/${ctx.org.slug}/${tournament.slug}/schedule`;
  const teamsUrl = `${SITE_URL}/${ctx.org.slug}/${tournament.slug}/teams`;
  // Coach-facing results email respects the "Communication with coaches" toggle and resolves
  // the selected contact member. Off → no contact shown.
  const [contactEmail, face] = await Promise.all([
    getOrgOwnerEmail(ctx.org.id)
      .then(owner => resolveTournamentContactEmail(tournament.id, owner ?? ctx.org.contactEmail ?? null, 'coach'))
      .then(c => c ?? undefined),
    recipients.size > 0 ? tournamentMailFaceFor(tournament.id, ctx.org) : null,
  ]);
  let sent = 0;

  for (const recipient of recipients.values()) {
    // Dedup key stays teams.email (the claim key — keeps the footer's claim link correct); the
    // actual recipient prefers the assigned coach (teams.coach_email) — the 6th coach-facing send
    // now matches the other 5 (Phase 5m, folds the 5l carry-forward).
    await sendTransactionalEmail({
      key: 'tournament_results_finalized',
      to: resolveCoachRecipient(recipient),
      vars: { coachName: recipient.coach || recipient.name, tournamentName: tournament.name, resultsUrl },
      defaultSubject: `Final Results Posted - ${tournament.name}`,
      defaultHtml: tournamentResultsFinalizedHtml({
        tournamentName: tournament.name,
        coachName: recipient.coach || recipient.name,
        resultsUrl,
        scheduleUrl,
        teamsUrl,
        contactEmail,
        registrationId: recipient.id,
        coachEmail: recipient.email ?? undefined,
      }, face?.club),
      tournament: face,
      orgId: ctx.org.id,
      askedBy: ctx.user.id,
    });
    sent++;
  }

  const { error: updateError } = await supabaseAdmin
    .from('tournaments')
    .update({ results_notification_sent_count: sent })
    .eq('id', tournament.id)
    .eq('org_id', ctx.org.id);

  if (updateError) throw updateError;

  await trackResultsNotificationEvent({
    orgId: ctx.org.id,
    userId: ctx.user.id,
    userEmail: ctx.user.email,
    planId: ctx.org.planId,
    tournamentId: tournament.id,
    status: 'completed',
    notified: sent,
  });
}

/**
 * GET /api/admin/tournaments
 * Returns tournaments for the calling user's org, filtered by their assignment scope.
 * Owners and unscoped users (no assignment rows) receive all tournaments.
 */
export const GET = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  const view = adminTournamentListView(ctx);
  if (!view) return forbidden();

  // ONE read with the admin layout's first paint (Navigation Phase 0): the org filter, the assignment scope and the
  // game-day rule's "first game started" half all live in `readAdminTournamentRows`.
  let rows: AdminTournamentRow[];
  try {
    rows = await readAdminTournamentRows(ctx.org.id, ctx.assignedTournamentIds);
  } catch (failed) {
    return Response.json({ error: failed instanceof Error ? failed.message : 'Couldn’t read the tournaments.' }, { status: 500 });
  }
  if (view === 'names') {
    return Response.json(rows.map(r => ({ id: r.id, name: r.name ?? null, year: r.year ?? null, status: r.status ?? null })));
  }

  // ?counts=1 — the Tournaments list and Past tournaments (Tournament admin redesign Stage 4): each event's
  // accepted teams and divisions, and its teams that played / games played by the recap's one rule
  // (lib/event-recap `playedCounts`). Asked for by those two pages only; the tournament context's read,
  // on every admin page, never pays for it.
  if (new URL(req.url).searchParams.get('counts') === '1' && rows.length > 0) {
    const ids = rows.map(r => r.id);
    // Every row, page by page: a club's history passes a select's silent 1,000-row stop (lib/supabase-paging).
    type GameRow = { tournament_id: string; status: string | null; home_team_id: string | null; away_team_id: string | null };
    let teamRows: Array<{ tournament_id: string }>;
    let gameRows: GameRow[];
    let divisionRows: Array<{ tournament_id: string }>;
    try {
      [teamRows, gameRows, divisionRows] = await Promise.all([
        fetchAllIn<{ tournament_id: string }>(ids, (chunk, from, to) =>
          supabaseAdmin.from('teams').select('tournament_id').in('tournament_id', chunk).eq('status', 'accepted').order('id').range(from, to)),
        fetchAllIn<GameRow>(ids, (chunk, from, to) =>
          supabaseAdmin.from('games').select('tournament_id, status, home_team_id, away_team_id').in('tournament_id', chunk).in('status', ['completed', 'forfeit']).order('id').range(from, to)),
        fetchAllIn<{ tournament_id: string }>(ids, (chunk, from, to) =>
          supabaseAdmin.from('divisions').select('tournament_id').in('tournament_id', chunk).order('id').range(from, to)),
      ]);
    } catch (failed) {
      return Response.json({ error: failed instanceof Error ? failed.message : 'Couldn’t read the counts.' }, { status: 500 });
    }
    const tally = (list: Array<{ tournament_id: string }>) => {
      const m = new Map<string, number>();
      for (const r of list) m.set(r.tournament_id, (m.get(r.tournament_id) ?? 0) + 1);
      return m;
    };
    const accepted = tally(teamRows);
    const divisionCounts = tally(divisionRows);
    const gamesBy = new Map<string, Array<{ status: string | null; homeTeamId: string | null; awayTeamId: string | null }>>();
    for (const g of gameRows) {
      const list = gamesBy.get(g.tournament_id) ?? [];
      list.push({ status: g.status, homeTeamId: g.home_team_id, awayTeamId: g.away_team_id });
      gamesBy.set(g.tournament_id, list);
    }
    return Response.json(rows.map(r => {
      const played = playedCounts(gamesBy.get(r.id) ?? []);
      return {
        ...r,
        accepted_teams: accepted.get(r.id) ?? 0,
        division_count: divisionCounts.get(r.id) ?? 0,
        teams_played: played.teamsPlayed,
        games_played: played.gamesPlayed,
      };
    }));
  }

  return Response.json(rows);
}, { route: '/api/admin/tournaments' });

export const POST = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      return new Response(JSON.stringify({ error: 'Environment variables missing on server.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(url, key);
    const { action, id, data, takeOffSite } = await req.json();

    // Mutating actions require create_tournaments capability; the slug check (the event settings' address field) the
    // tournaments area — it answered any member before, a coach row included (/review 2026-11-10).
    if (action === 'check-slug'
      ? !canOpenModule(ctx, ctx.org, 'module_tournaments')
      : !hasCapability(ctx.role, ctx.capabilities, 'create_tournaments')) {
      return forbidden();
    }

    // ── set-status ────────────────────────────────────────────────────────────
    if (action === 'set-status' && id && data?.status) {
      const denied = scopeGuard(ctx, id);
      if (denied) return denied;

      const newStatus: TournamentStatus = data.status;
      let completionNotificationTournament: CompletionNotificationTournament | null = null;

      const { data: current, error: currentError } = await supabase
        .from('tournaments')
        .select('status, slug')
        .eq('id', id)
        .eq('org_id', ctx.org.id)
        .maybeSingle<{ status: TournamentStatus | null; slug: string | null }>();
      if (currentError) throw currentError;
      if (!current) return Response.json({ error: 'Tournament not found.' }, { status: 404 });

      // One at a time (A23): only Draft and Active hold a slot. So a change needs a free one only when it moves the
      // event INTO them from outside — Reopen and Move back to draft of a finished event, or an archived event
      // straight back to Active or Draft. Bring back (Archived → Completed) and Mark complete need none, and a
      // change between Draft and Active keeps the slot the event already holds.
      const limit: number = ctx.org.tournamentLimit;
      if (hasFiniteSlots(limit) && needsFreeSlot(current.status, newStatus)) {
        const holders = await readSlotHolders(supabase, ctx.org.id, id);
        if (holders.length >= limit) {
          const named = visibleHolder(holders, ctx.assignedTournamentIds);
          const error = current.status === 'completed' && limit === 1
            ? RECORD_WORDS.needsSlot(newStatus === 'active' ? 'reopen' : 'draft', named?.name ?? 'another tournament')
            : slotsInUseRefusal(limit, named);
          return Response.json({ error }, { status: 403 });
        }
      }

      // Bringing an archived event back: another live event may have taken its public link while it was
      // away (the database allows one non-archived link per club — tournaments_org_slug_live_unique — and
      // would refuse with its own error). Said in words, with the way out (Stage 4, the event's record).
      if (current.status === 'archived' && newStatus !== 'archived' && current.slug) {
        const { data: holder, error: holderError } = await supabase
          .from('tournaments')
          .select('name')
          .eq('org_id', ctx.org.id)
          .eq('slug', current.slug)
          .neq('status', 'archived')
          .neq('id', id)
          .limit(1)
          .maybeSingle<{ name: string }>();
        if (holderError) throw holderError;
        if (holder) {
          return Response.json({ error: `Its public link is now used by ${holder.name}. Change this event’s public link in Details before you bring it back.` }, { status: 409 });
        }
      }

      // A sealed event's results were sealed as final: it never goes back to Active or Draft, from any
      // status (Stage 4 — the old list froze a sealed event's status menu; this keeps the rule wherever the
      // change is asked from, and on every route there: completed → draft → active, archived → active).
      // Archive and Bring back (completed ⇄ archived) leave its results as sealed, so they stay open.
      if (newStatus === 'active' || newStatus === 'draft') {
        const { count: sealedCount, error: sealedError } = await supabase
          .from('tournament_archives')
          .select('id', { count: 'exact', head: true })
          .eq('tournament_id', id);
        if (sealedError) throw sealedError;
        if ((sealedCount ?? 0) > 0) {
          return Response.json({ error: 'Its results are sealed, so it can’t be reopened.' }, { status: 409 });
        }
      }

      if (newStatus === 'active') {
        const { data: tournamentRow, error: tournamentError } = await supabase
          .from('tournaments')
          .select('start_date, end_date')
          .eq('id', id)
          .eq('org_id', ctx.org.id)
          .single();
        if (tournamentError) throw tournamentError;

        const { count: divisionCount, error: divisionsError } = await supabase
          .from('divisions')
          .select('id', { count: 'exact', head: true })
          .eq('tournament_id', id);
        if (divisionsError) throw divisionsError;

        // The one rule (lib/tournament-activation — the board's Ready to activate and the record read it too), and
        // the record's own sentence when it refuses ("To activate it, first add its dates and a division.").
        const missing = activationMissing({
          startDate: tournamentRow?.start_date,
          endDate: tournamentRow?.end_date,
          divisionCount: divisionCount ?? 0,
        });
        if (missing.length > 0) {
          return Response.json(
            { error: RECORD_WORDS.blocked(current.status === 'draft' ? 'activate' : 'reopen', missing) },
            { status: 400 }
          );
        }

      }

      if (newStatus === 'completed') {
        const { data: tournamentRow, error: tournamentError } = await supabase
          .from('tournaments')
          .select('id, name, slug, status, contact_email, notify_teams_on_complete, results_notified_at, settings')
          .eq('id', id)
          .eq('org_id', ctx.org.id)
          .single();
        if (tournamentError) throw tournamentError;
        completionNotificationTournament = tournamentRow as CompletionNotificationTournament;
      }

      const { error } = await supabase
        .from('tournaments')
        .update({ status: newStatus, is_active: newStatus === 'active' })
        .eq('id', id)
        .eq('org_id', ctx.org.id);

      // Its link taken in the instant after the check above (tournaments_org_slug_live_unique).
      if (error?.code === '23505') {
        return Response.json({ error: 'Another tournament already uses this public link. Change this event’s public link in Details before you bring it back.' }, { status: 409 });
      }
      if (error) throw error;

      if (
        newStatus === 'completed' &&
        completionNotificationTournament &&
        completionNotificationTournament.status !== 'completed'
      ) {
        try {
          await sendCompletionResultsNotification({ ctx, tournament: completionNotificationTournament });
        } catch (notificationError) {
          console.error('[tournaments] post-event results notification failed:', notificationError);
        }
        // A free coach's bell (Free coach header parity, 2026-10-13): final results posted, for every accepted
        // team — outside the event's results-email switch and the email pause (A6), and on every plan (owner,
        // 2026-10-14: the bell records what happened; the results EMAIL stays a Tournament Plus summary).
        // Awaited; it never throws.
        const { data: finalTeams } = await supabaseAdmin
          .from('teams').select('id').eq('tournament_id', id).eq('status', 'accepted');
        await notifyTeamCoaches({
          registrationIds: (finalTeams ?? []).map(t => t.id as string),
          eventType: 'team_coach_results_posted',
          compose: TEAM_COACH_WORDS.resultsPosted,
          excludeUserIds: [ctx.user.id],
        });
      }
    }

    // ── check-slug ────────────────────────────────────────────────────────────
    else if (action === 'check-slug' && data?.slug) {
      // A section of the club's site is never free (Board Ready Stage 5 Part 3 ruling 2).
      if (isClubSectionWord(String(data.slug))) {
        return new Response(JSON.stringify({ available: false }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      let slugQuery = supabase
        .from('tournaments')
        .select('*', { count: 'exact', head: true })
        .eq('org_id', ctx.org.id)
        .eq('slug', data.slug)
        .neq('status', 'archived');

      if (data.excludeId) {
        slugQuery = slugQuery.neq('id', data.excludeId);
      }

      const { count } = await slugQuery;
      return new Response(JSON.stringify({ available: (count ?? 0) === 0 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ── update ────────────────────────────────────────────────────────────────
    else if (action === 'update' && id) {
      const denied = scopeGuard(ctx, id);
      if (denied) return denied;

      const updates: Record<string, unknown> = {};
      if (data.year      !== undefined) updates.year       = data.year;
      if (data.name      !== undefined) {
        const name = String(data.name).trim().replace(/\s+/g, ' ');
        if (!name) {
          return Response.json({ error: 'Tournament name is required.' }, { status: 400 });
        }

        const { data: existingNames, error: nameError } = await supabase
          .from('tournaments')
          .select('name')
          .eq('org_id', ctx.org.id)
          .neq('status', 'archived')
          .neq('id', id);
        if (nameError) throw nameError;
        if ((existingNames ?? []).some(row => normalizeTournamentName(row.name ?? '') === normalizeTournamentName(name))) {
          return Response.json({ error: `A tournament named "${name}" already exists. Choose a different name.` }, { status: 409 });
        }

        updates.name = name;
      }
      if (data.slug      !== undefined) {
        const slug = String(data.slug).trim().toLowerCase();
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
          return Response.json({ error: 'Tournament URL must contain lowercase letters, numbers, and hyphens.' }, { status: 400 });
        }
        // A changed address only: the settings page re-sends the stored one on every save, and a tournament made before the
        // rule keeps saving (none existed when it was added, 2026-11-29, on either database).
        if (isClubSectionWord(slug)) {
          const { data: stored } = await supabase.from('tournaments').select('slug').eq('id', id).eq('org_id', ctx.org.id).maybeSingle();
          if (stored?.slug !== slug) return Response.json({ error: SECTION_WORD_REFUSAL }, { status: 409 });
        }
        const { count } = await supabase
          .from('tournaments')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', ctx.org.id)
          .eq('slug', slug)
          .neq('status', 'archived')
          .neq('id', id);
        if ((count ?? 0) > 0) {
          return Response.json({ error: 'A tournament with this URL already exists.' }, { status: 409 });
        }
        updates.slug = slug;
      }
      if (data.startDate !== undefined) updates.start_date = data.startDate;
      if (data.endDate   !== undefined) updates.end_date   = data.endDate;
      // Fees are written only on a plan with payment tracking (the free tournament tier, B2): an invite-only event's
      // Fees card is absent, so its stored fee set-up stays as it is — R2's records read, never rewritten.
      const writesFees = hasPlanFeature(ctx.org.planId, 'payment_tracking');
      if (writesFees && data.feeScheduleMode !== undefined) updates.fee_schedule_mode = data.feeScheduleMode;
      if (writesFees && data.depositAmount   !== undefined) updates.deposit_amount    = data.depositAmount ?? null;
      if (writesFees && data.depositDueDate  !== undefined) updates.deposit_due_date  = data.depositDueDate ?? null;
      if (writesFees && data.totalFeeAmount  !== undefined) updates.total_fee_amount  = data.totalFeeAmount ?? null;
      if (writesFees && data.totalFeeDueDate !== undefined) updates.total_fee_due_date = data.totalFeeDueDate ?? null;
      if (data.notifyTeamsOnComplete !== undefined) {
        const wantsNotification = Boolean(data.notifyTeamsOnComplete);
        if (wantsNotification && !hasPlanFeature(ctx.org.planId, 'post_tournament_summary')) {
          return Response.json({ error: 'Post-event result notifications are included with Tournament Plus, League Plus, and Club.' }, { status: 403 });
        }
        updates.notify_teams_on_complete = wantsNotification;
      }

      // Contact model refactor fields (migration 088)
      if ('defaultContactMemberId' in data) {
        const memberId = data.defaultContactMemberId;
        if (memberId !== null && memberId !== undefined) {
          // Validate the member belongs to this org
          const { data: member } = await supabase
            .from('organization_members')
            .select('id')
            .eq('id', memberId)
            .eq('organization_id', ctx.org.id)
            .single();
          if (!member) {
            return Response.json({ error: 'Contact member not found in this organization.' }, { status: 400 });
          }
          updates.default_contact_member_id = memberId;
        } else {
          updates.default_contact_member_id = null;
        }
      }
      if (data.notifyMode !== undefined) {
        if (data.notifyMode !== 'all' && data.notifyMode !== 'assigned') {
          return Response.json({ error: "notifyMode must be 'all' or 'assigned'." }, { status: 400 });
        }
        updates.notify_mode = data.notifyMode;
      }

      // Contact visibility toggles (migration 120) — control each audience independently.
      if (data.contactShowToCoaches !== undefined) updates.contact_show_to_coaches = Boolean(data.contactShowToCoaches);
      if (data.contactShowOnPublic !== undefined) updates.contact_show_on_public = Boolean(data.contactShowOnPublic);

      // Public discovery directory (mig 158; default flipped ON / opt-out in mig 197) — available on
      // every plan (no tier gate). Organizers can hide an event by turning this off. Province powers
      // the directory's location filter and is whitelisted to recognized CA codes (else cleared).
      if (data.listInDirectory !== undefined) updates.list_in_directory = Boolean(data.listInDirectory);
      if (data.directoryProvince !== undefined) {
        updates.directory_province = isProvinceCode(data.directoryProvince) ? data.directoryProvince : null;
      }

      if (data.startDate !== undefined || data.endDate !== undefined) {
        const hasStartDateUpdate = data.startDate !== undefined;
        const hasEndDateUpdate = data.endDate !== undefined;
        const nextStartDate = !hasStartDateUpdate
          ? null
          : data.startDate === null || data.startDate === ''
          ? null
          : isDateValue(data.startDate)
            ? data.startDate
            : undefined;
        const nextEndDate = !hasEndDateUpdate
          ? null
          : data.endDate === null || data.endDate === ''
          ? null
          : isDateValue(data.endDate)
            ? data.endDate
            : undefined;

        if ((hasStartDateUpdate && nextStartDate === undefined) || (hasEndDateUpdate && nextEndDate === undefined)) {
          return Response.json({ error: 'Tournament dates must use YYYY-MM-DD format.' }, { status: 400 });
        }
        if (hasStartDateUpdate && hasEndDateUpdate && nextEndDate && !nextStartDate) {
          return Response.json({ error: 'Choose a start date before setting an end date.' }, { status: 400 });
        }
        if (hasStartDateUpdate && hasEndDateUpdate && nextStartDate && nextEndDate && nextEndDate < nextStartDate) {
          return Response.json({ error: 'End date cannot be before the start date.' }, { status: 400 });
        }

        if (data.startDate !== undefined) updates.start_date = nextStartDate;
        if (data.endDate !== undefined) updates.end_date = nextEndDate;
      }

      const feeFields = ['fee_schedule_mode', 'deposit_amount', 'deposit_due_date', 'total_fee_amount', 'total_fee_due_date'];
      const { data: feesBefore } = feeFields.some(f => f in updates)
        ? await supabase.from('tournaments').select(feeFields.join(', ')).eq('id', id).eq('org_id', ctx.org.id).maybeSingle()
        : { data: null };
      const { data: changed, error } = await supabase
        .from('tournaments')
        .update(updates)
        .eq('id', id)
        .eq('org_id', ctx.org.id)
        .select('id');

      if (error) throw error;
      // Online payments Stage 0, B3 (owner ruling A7): what is owed changed, so open pay pages close — only on a tournament
      // this club's update actually changed (/review: another club's id matched nothing and must close nothing), and only when a fee
      // really moved (a re-save of the same fees closes nothing).
      if ((changed ?? []).length && feeFieldsMoved(feesBefore as Record<string, unknown> | null, updates, feeFields)) {
        await owedChanged({ tournamentId: id }, 'a tournament fee change');
      }
    }

    // ── patch-settings ────────────────────────────────────────────────────────
    else if (action === 'patch-settings' && id && data?.settings !== undefined) {
      const denied = scopeGuard(ctx, id);
      if (denied) return denied;

      // The settings that belong to the Fees & payments card (absent on an invite-only event): kept as stored on a plan
      // without payment tracking (B2), like the fee columns in `update`.
      const writesFees = hasPlanFeature(ctx.org.planId, 'payment_tracking');
      const FEE_SETTINGS_KEYS = new Set(['fee_scope', 'show_fees_on_register', 'payment_instructions', 'payment_instructions_on_form', 'coach_email_payment']);
      // Whitelist known settings keys so arbitrary data can't be injected.
      const ALLOWED_SETTINGS_KEYS = new Set([
        'format',
        // (`rulesLayout` / `resourcesLayout` are retired: the public Rules page never read them, and their menus went in
        // Public tournament pages Stage 8 Part 4a. Stored values stay; a write of either is now dropped here.)
        'game_duration_minutes',
        'buffer_minutes',
        'schedule_travel_venue_buffer_minutes',
        'schedule_travel_facility_buffer_minutes',
        // Organizer-defined Schedule Health thresholds (edited from the Schedule Health panel)
        'schedule_health_rules',
        // Scope controls (Phase 2 — Divisions UX Rework)
        'game_timing_scope',
        'tie_breakers',
        'tie_breaker_scope',
        'max_run_diff_per_game',
        'fee_scope',
        // Public registration payment display
        'show_fees_on_register',
        'payment_instructions',
        'payment_instructions_on_form',
        // Automatic coach-email on/off switches
        'coach_email_confirmation',
        'coach_email_acceptance',
        'coach_email_rejection',
        'coach_email_payment',
        'coach_email_schedule',
        'coach_email_game_day',
        'coach_email_pause_all',
        // Roster requirements (Phase 5f) — what coaches must provide on the event roster
        'roster_require',
        'roster_require_dob',
        'roster_require_jersey',
        'roster_require_waiver',
        'roster_waiver_text',
        'roster_min_players',
        'roster_max_players',
      ]);
      const FORMAT_VALUES           = new Set<string>(TOURNAMENT_FORMAT_VALUES);
      const GAME_TIMING_SCOPE_VALUES  = new Set(['tournament', 'allow_override', 'per_division']);
      const TIE_BREAKER_SCOPE_VALUES  = new Set(['tournament', 'allow_override', 'per_division']);
      const FEE_SCOPE_VALUES          = new Set(['tournament', 'allow_override', 'per_division', 'free']);
      const TIE_BREAKER_VALID_VALUES  = new Set(['h2h', 'rf', 'ra', 'rd', 'coin']);

      const sanitized: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(data.settings as Record<string, unknown>)) {
        if (!ALLOWED_SETTINGS_KEYS.has(k)) continue;
        if (k === 'format'          && !FORMAT_VALUES.has(String(v))) continue;
        if (k === 'game_duration_minutes') {
          const n = Number(v);
          if (!Number.isInteger(n) || n < 1 || n > 600) continue;
          sanitized[k] = n;
          continue;
        }
        if (k === 'buffer_minutes') {
          const n = Number(v);
          if (!Number.isInteger(n) || n < 0 || n > 120) continue;
          sanitized[k] = n;
          continue;
        }
        if (k === 'schedule_travel_venue_buffer_minutes' || k === 'schedule_travel_facility_buffer_minutes') {
          const n = Number(v);
          if (!Number.isInteger(n) || n < 0 || n > 240) continue;
          sanitized[k] = n;
          continue;
        }
        if (k === 'game_timing_scope') {
          if (v !== null && !GAME_TIMING_SCOPE_VALUES.has(String(v))) continue;
          sanitized[k] = v ?? null;
          continue;
        }
        if (k === 'tie_breaker_scope') {
          if (v !== null && !TIE_BREAKER_SCOPE_VALUES.has(String(v))) continue;
          sanitized[k] = v ?? null;
          continue;
        }
        // The fee set-up keys are kept as stored on a plan without payment tracking (B2, above).
        if (!writesFees && FEE_SETTINGS_KEYS.has(k)) continue;
        if (k === 'fee_scope') {
          if (v !== null && !FEE_SCOPE_VALUES.has(String(v))) continue;
          sanitized[k] = v ?? null;
          continue;
        }
        if (k === 'tie_breakers') {
          if (!Array.isArray(v)) continue;
          // De-dupe + keep only valid breakers, preserving order. Subset allowed.
          const seen = new Set<string>();
          const validated = (v as unknown[])
            .map(String)
            .filter(b => TIE_BREAKER_VALID_VALUES.has(b) && !seen.has(b) && seen.add(b));
          if (validated.length === 0) continue;
          sanitized[k] = validated;
          continue;
        }
        if (k === 'max_run_diff_per_game') {
          // null/'' clears the cap; otherwise a positive integer (1–99) = max per-game run diff.
          if (v === null || v === '') { sanitized[k] = null; continue; }
          const n = Number(v);
          if (!Number.isInteger(n) || n < 1 || n > 99) continue;
          sanitized[k] = n;
          continue;
        }
        if (
          k === 'show_fees_on_register' || k === 'payment_instructions_on_form' ||
          k === 'coach_email_confirmation' || k === 'coach_email_acceptance' ||
          k === 'coach_email_rejection' || k === 'coach_email_payment' ||
          k === 'coach_email_schedule' || k === 'coach_email_game_day' ||
          k === 'coach_email_pause_all' ||
          k === 'roster_require' || k === 'roster_require_dob' ||
          k === 'roster_require_jersey' || k === 'roster_require_waiver'
        ) {
          if (typeof v !== 'boolean') continue;
          sanitized[k] = v;
          continue;
        }
        if (k === 'roster_min_players' || k === 'roster_max_players') {
          // null/'' clears the limit; otherwise an integer roster size.
          if (v === null || v === '') { sanitized[k] = null; continue; }
          const n = Number(v);
          if (!Number.isInteger(n) || n < 1 || n > 99) continue;
          sanitized[k] = n;
          continue;
        }
        if (k === 'payment_instructions') {
          if (v === null || v === '') { sanitized[k] = ''; continue; }
          if (typeof v !== 'string') continue;
          sanitized[k] = v.slice(0, 1000);
          continue;
        }
        if (k === 'roster_waiver_text') {
          if (v === null || v === '') { sanitized[k] = ''; continue; }
          if (typeof v !== 'string') continue;
          // Trim so whitespace-only collapses to '' — readers rely on ''/absent = default text.
          sanitized[k] = v.trim().slice(0, ROSTER_WAIVER_TEXT_MAX_LENGTH);
          continue;
        }
        if (k === 'schedule_health_rules') {
          // null clears (revert to engine defaults). Otherwise validate each field;
          // out-of-range/invalid fields are dropped, not rejected wholesale.
          if (v === null) { sanitized[k] = null; continue; }
          if (typeof v !== 'object' || Array.isArray(v)) continue;
          const obj = v as Record<string, unknown>;
          const out: Record<string, unknown> = {};
          const mpd = Number(obj.maxGamesPerDay);
          if (Number.isInteger(mpd) && mpd >= 1 && mpd <= 10) out.maxGamesPerDay = mpd;
          const mrm = Number(obj.minRestMinutes);
          if (Number.isInteger(mrm) && mrm >= 0 && mrm <= 600) out.minRestMinutes = mrm;
          if (obj.targetGamesPerTeam === null || obj.targetGamesPerTeam === '') {
            out.targetGamesPerTeam = null;
          } else if (obj.targetGamesPerTeam !== undefined) {
            const tgt = Number(obj.targetGamesPerTeam);
            if (Number.isInteger(tgt) && tgt >= 1 && tgt <= 99) out.targetGamesPerTeam = tgt;
          }
          sanitized[k] = out;
          continue;
        }
        sanitized[k] = v;
      }

      // Read current settings, merge, write back (atomic enough for low-contention admin prefs).
      const { data: existing, error: readErr } = await supabase
        .from('tournaments')
        .select('settings')
        .eq('id', id)
        .eq('org_id', ctx.org.id)
        .single();
      if (readErr) throw readErr;

      const merged = { ...(existing?.settings ?? {}), ...sanitized };

      // Stage 9, A8: a new default length moves when every game without its own length ENDS, so it is refused, like
      // any door, when it puts a game before one it waits for.
      if ('game_duration_minutes' in sanitized
        && sanitized.game_duration_minutes !== (existing?.settings as Record<string, unknown> | null)?.game_duration_minutes) {
        const refused = await tournamentLengthOrderRefusal(id, { divisionId: null, minutes: sanitized.game_duration_minutes as number });
        if (refused) return Response.json(refused.body, { status: refused.status });
      }

      const { error } = await supabase
        .from('tournaments')
        .update({ settings: merged })
        .eq('id', id)
        .eq('org_id', ctx.org.id);
      if (error) throw error;
      // Online payments Stage 0, B3 (owner ruling A7): the fee scope (per team or per division) changes what is owed.
      if ('fee_scope' in sanitized && sanitized.fee_scope !== (existing?.settings as Record<string, unknown> | null)?.fee_scope) {
        await owedChanged({ tournamentId: id }, 'a tournament fee scope change');
      }
    }

    // ── set-contact-email ─────────────────────────────────────────────────────
    else if (action === 'set-contact-email' && id) {
      const contactEmail = data?.contactEmail ?? null;
      const { error } = await supabase
        .from('tournaments')
        .update({ contact_email: contactEmail })
        .eq('id', id)
        .eq('org_id', ctx.org.id);

      if (error) throw error;
    }

    // ── delete ────────────────────────────────────────────────────────────────
    else if (action === 'delete' && id) {
      const denied = scopeGuard(ctx, id);
      if (denied) return denied;
      // "Also take it off our site" (Phase E, ruling E2): the sealed record's switch is the seal capability's, as on its
      // own route; no plan gate.
      if (takeOffSite === true && !hasCapability(ctx.role, ctx.capabilities, 'seal_tournaments')) return forbidden();

      // Online payments Stage 0, B1 (owner ruling S0-2): the cascade would take every team's payment record with it. Asked
      // for this club's tournament only (the delete below matches the org too); the teams' open pay pages close first.
      const { data: own } = await supabase.from('tournaments').select('id, status').eq('id', id).eq('org_id', ctx.org.id).maybeSingle();
      if (own) {
        const withMoney = await teamsWithMoney({ tournamentId: id }, 'a tournament delete');
        if (withMoney.length) {
          return new Response(JSON.stringify({ error: TEAM_RECORD_WORDS.tournamentHasMoney(withMoney, own.status === 'archived'), code: 'TOURNAMENT_HAS_MONEY' }), { status: 409 });
        }
      }

      // Taken off BEFORE the delete, while the record still names the tournament: a user scoped to assigned tournaments
      // loses sight of it once the tournament is gone. A refused delete puts back exactly what this step took off, so
      // "nothing was changed" stays true.
      const takenOff = takeOffSite === true ? await switchSealedRecord(ctx.org.id, { tournamentId: id }, false, ctx.user.id) : [];
      const { error } = await supabase
        .from('tournaments')
        .delete()
        .eq('id', id)
        .eq('org_id', ctx.org.id);

      if (error) {
        await Promise.all(takenOff.map(archiveId => switchSealedRecord(ctx.org.id, { archiveId }, true, null)))
          .catch(putBack => console.error('[tournaments] a refused delete could not put its record back', putBack));
        throw error;
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    console.error('Admin Tournaments API Error:', err);
    const message = err instanceof Error ? err.message : 'Unknown server error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}, { route: '/api/admin/tournaments' });
