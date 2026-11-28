import { getAuthContextWithScope, unauthorized, forbidden, scopeGuard, requireTournamentInOrg } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { supabaseAdmin, getOrgOwnerEmail } from '@/lib/supabase-admin';
import { resolveTournamentContactEmail } from '@/lib/db';
import { schedulePublishedHtml, gameDayReminderHtml, resolveCoachRecipient, coachPortalUrl, coachEmailEnabled, SITE_URL } from '@/lib/email';
import { sendTransactionalEmail } from '@/lib/platform-email-templates';
import { tournamentMailFaceFor } from '@/lib/club-email-context';
import { sendMarketingEmail, cancelScheduledEmailForRecipient, COACH_GAME_DAY_REMINDER_EMAIL_KEY } from '@/lib/email-sender';
import { hasPlanFeature } from '@/lib/plan-features';
import type { OrgPlan } from '@/lib/types';
import { withObservability, captureError } from '@/lib/observability';
import { LOCKED_RESULTS } from '@/lib/tournament-status-words';
import { announcePlayoffsSetIfReady } from '@/lib/playoffs-set';
import { announceChampionsForTournament } from '@/lib/champions-notify';
import { tournamentTracksPayments } from '@/lib/tournament-payments-tracked';
import { notifyTeamCoaches } from '@/lib/team-coach-notices';
import { TEAM_COACH_WORDS, teamCoachRecordLink } from '@/lib/team-coach-notice-plan';

// Empty-slot sentinel some games use instead of NULL for an unassigned team.
const NIL_UUID = '00000000-0000-0000-0000-000000000000';

// POST /api/admin/schedule-publish
// Body: { tournamentId, divisionIds: string[], visibility: 'published', notify: boolean }
// Two-state schedule (mig 129): publishing always uses REAL team names. The old
// placeholder/anonymized publish mode ('published_generic') was removed.
export const POST = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'create_tournaments')) return forbidden();

  try {
    const { tournamentId, divisionIds, visibility, notify } = await req.json() as {
      tournamentId: string;
      divisionIds: string[];
      visibility: 'published';
      notify: boolean;
    };

    if (!tournamentId || !divisionIds?.length || !visibility) {
      return Response.json({ error: 'tournamentId, divisionIds, and visibility are required' }, { status: 400 });
    }

    // Two-state only (mig 129): the sole publishable value is 'published' (real names).
    if (visibility !== 'published') {
      return Response.json({ error: 'visibility must be "published"' }, { status: 400 });
    }

    const denied = scopeGuard(ctx, tournamentId);
    if (denied) return denied;

    const wrongOrg = await requireTournamentInOrg(ctx, tournamentId);
    if (wrongOrg) return wrongOrg;

    // A completed tournament's results are locked (the divisions route's own rule — the Publish window used to meet it
    // through its separate close-registration request, which is gone: this route closes registration itself).
    const { data: lockRow } = await supabaseAdmin.from('tournaments').select('status').eq('id', tournamentId).single();
    if (lockRow?.status === 'completed') return Response.json({ error: LOCKED_RESULTS }, { status: 409 });

    // Which divisions go live NOW — a free coach's bell hears a schedule once, never on a re-publish (Free coach
    // header parity, 2026-10-13). Asked by the write itself: only a row still unpublished flips, so two publishes
    // racing each other bell once between them, and a failed write here bells no one (the publish below still runs).
    const { data: flippedRows, error: flipError } = await supabaseAdmin
      .from('divisions')
      .update({ schedule_visibility: visibility, is_closed: true })
      .in('id', divisionIds)
      .eq('tournament_id', tournamentId)
      .neq('schedule_visibility', 'published')
      .select('id');
    if (flipError) console.error('[schedule-publish] which divisions went live is unknown; no schedule notice:', flipError.message);
    const newlyLive = flipError ? [] : (flippedRows ?? []).map(row => row.id as string);

    // Publish = real names live AND registration closed, written atomically so the two
    // can never disagree (mig 129). This write is the whole publish: the Publish window sends nothing
    // before it (Stage 3, S8). Mirrors the reopen→unpublish coupling in /api/admin/divisions (set-closed).
    const { data: publishedRows, error: updateError } = await supabaseAdmin
      .from('divisions')
      .update({ schedule_visibility: visibility, is_closed: true })
      .in('id', divisionIds)
      .eq('tournament_id', tournamentId)
      .select('id');

    if (updateError) throw updateError;

    // A published division whose playoff teams are all known: "Playoffs are set" is now true (A69 / P4 — a playoffs-only
    // event's seeds are set by hand, so publishing is its moment). Once per division, never on a later publish.
    // Only the divisions this write published (this tournament's own), never an id the request merely named.
    await Promise.all((publishedRows ?? []).map(row => announcePlayoffsSetIfReady(row.id as string, ctx.user.id)));
    // "Champions crowned" waits while any division is held back (Stage 0 · D1), so a publish asks again.
    if ((publishedRows ?? []).length > 0) await announceChampionsForTournament(tournamentId, ctx.user.id);

    // A free coach's bell (Free coach header parity, 2026-10-13): every accepted team in a division going live
    // hears it, whether or not the organizer ticked the email — that box and the event's email switches govern
    // email (A6). On every plan (owner, 2026-10-14): the bell records what happened, while the EMAIL stays Tournament Plus.
    await bellTheNewSchedules(newlyLive);

    if (!notify) {
      return Response.json({ success: true, notified: 0 });
    }

    // From here the divisions ARE published: the email is a follow-up, so a failure in it is reported to us and never
    // to the organizer as "not published" (they would publish again and email every team twice).
    try {
      return Response.json({ success: true, notified: await emailTheTeams() });
    } catch (emailErr) {
      console.error('[schedule-publish] published, but the schedule-is-live email failed:', emailErr);
      await captureError(emailErr, { route: '/api/admin/schedule-publish', method: 'POST', statusCode: 200, ctx });
      return Response.json({ success: true, notified: 0, notifyFailed: true });
    }

    async function bellTheNewSchedules(newlyLive: string[]): Promise<void> {
      if (newlyLive.length === 0) return;
      const [{ data: liveTeams }, { data: liveDivisions }] = await Promise.all([
        supabaseAdmin.from('teams').select('id, division_id').eq('tournament_id', tournamentId)
          .in('division_id', newlyLive).eq('status', 'accepted'),
        supabaseAdmin.from('divisions').select('id, name').in('id', newlyLive),
      ]);
      const divisionName = new Map((liveDivisions ?? []).map(d => [d.id as string, (d.name as string | null) ?? null]));
      const divisionOf = new Map((liveTeams ?? []).map(t => [t.id as string, divisionName.get(t.division_id as string) ?? null]));
      await notifyTeamCoaches({
        registrationIds: [...divisionOf.keys()],
        eventType: 'team_coach_schedule_published',
        compose: c => ({
          ...TEAM_COACH_WORDS.schedulePublished(c, divisionOf.get(c.registrationId) ?? null),
          link: `${teamCoachRecordLink(c.registrationId)}#schedule`,
        }),
        excludeUserIds: [ctx!.user.id],
      });
    }

    async function emailTheTeams(): Promise<number> {
      // A hoisted declaration hides the null check above from the type checker; ctx is set by the time this runs.
      const org = ctx!.org;

      // Plan gate: require tournament_plus for notifications.
      if (!hasPlanFeature(org.planId as OrgPlan, 'schedule_notification')) return 0;

      // Fetch tournament details for the email.
      const { data: tournament } = await supabaseAdmin
        .from('tournaments')
        .select('name, slug, settings')
        .eq('id', tournamentId)
        .single();

      if (!tournament) throw new Error('Tournament not found');

      // Fetch the published division names for the email body.
      const { data: divisionRows } = await supabaseAdmin
        .from('divisions')
        .select('id, name')
        .in('id', divisionIds);

      const divisionNameMap = Object.fromEntries((divisionRows ?? []).map(ag => [ag.id, ag.name]));

      // Fetch accepted teams in the published divisions.
      const { data: teams } = await supabaseAdmin
        .from('teams')
        .select('id, name, coach, email, coach_email, division_id')
        .eq('tournament_id', tournamentId)
        .in('division_id', divisionIds)
        .eq('status', 'accepted');

      const scheduleUrl = `${SITE_URL}/${org.slug}/${tournament.slug}/schedule`;
      // Coach-facing schedule-published email respects the "Communication with coaches" toggle and
      // resolves the selected contact member. Off → no contact shown.
      const [coachContact, face] = await Promise.all([
        getOrgOwnerEmail(org.id)
          .then(owner => resolveTournamentContactEmail(tournamentId, owner ?? org.contactEmail ?? null, 'coach'))
          .then(c => c ?? undefined),
        // Once for both sends below, and none when both are switched off.
        coachEmailEnabled(tournament.settings, 'schedule') || coachEmailEnabled(tournament.settings, 'game_day')
          ? tournamentMailFaceFor(tournamentId, org) : null,
      ]);
      // The body names the address a reply reaches, when the face has one (owner 2026-11-28: the two must agree).
      const contactEmail = face?.contact ?? coachContact;

      let notified = 0;
      // 5n: the organizer can disable the schedule-published email (or pause all automatic coach
      // emails) in Event Settings → Notifications & Contact. Default = on (absent key = enabled).
      if (coachEmailEnabled(tournament.settings, 'schedule')) {
        for (const team of teams ?? []) {
          // Recipient prefers the assigned coach (teams.coach_email), falls back to teams.email; skip
          // only when neither exists. The footer keeps teams.email (the claim key, never overwritten).
          const recipient = resolveCoachRecipient(team);
          if (!recipient) continue;
          const divisions = [divisionNameMap[team.division_id] ?? team.division_id];
          const html = schedulePublishedHtml({
            tournamentName: tournament.name,
            coachName: team.coach || team.name,
            divisions,
            scheduleUrl,
            contactEmail,
            registrationId: team.id,
            coachEmail: team.email ?? undefined,
          }, face?.club);
          await sendTransactionalEmail({
            key: 'schedule_published',
            to: recipient,
            vars: { coachName: team.coach || team.name, tournamentName: tournament.name, scheduleUrl },
            defaultSubject: `Schedule Published — ${tournament.name}`,
            defaultHtml: html,
            tournament: face,
            orgId: org.id,
            askedBy: ctx!.user.id,
          });
          notified++;
        }
      }

      // ── Game-day reminders (Phase 5m) ───────────────────────────────────────────
      // Schedule a TRANSACTIONAL reminder for each accepted team's FIRST game, the evening before,
      // via Resend `scheduled_at`. Best-effort + fully isolated so it can NEVER break publishing.
      // Cancel-then-schedule per team makes a re-publish idempotent (refreshes, never duplicates).
      try {
        const acceptedTeams = teams ?? [];
        if (acceptedTeams.length > 0) {
          const teamNameById = new Map(acceptedTeams.map(t => [t.id, t.name] as const));
          const teamIds = new Set(acceptedTeams.map(t => t.id));

          type ScheduledGameRow = {
            id: string;
            game_date: string | null;
            game_time: string | null;
            location: string | null;
            home_team_id: string | null;
            away_team_id: string | null;
          };
          const { data: games } = await supabaseAdmin
            .from('games')
            .select('id, game_date, game_time, location, home_team_id, away_team_id')
            .eq('tournament_id', tournamentId)
            .eq('status', 'scheduled')
            .not('game_date', 'is', null)
            .order('game_date', { ascending: true })
            .order('game_time', { ascending: true });

          // First scheduled game per team (games are date/time-ordered → first match wins).
          const firstGameByTeam = new Map<string, ScheduledGameRow>();
          for (const g of (games ?? []) as ScheduledGameRow[]) {
            for (const side of [g.home_team_id, g.away_team_id]) {
              if (side && teamIds.has(side) && !firstGameByTeam.has(side)) firstGameByTeam.set(side, g);
            }
          }

          // 5n: the organizer can disable the game-day reminder (or pause all automatic coach emails).
          // The per-team cancel below still runs unconditionally, so turning this off and re-publishing
          // clears any reminders already scheduled — disabling actually removes pending sends.
          const gameDayEnabled = coachEmailEnabled(tournament.settings, 'game_day');

          const now = Date.now();
          for (const team of acceptedTeams) {
            const recipient = resolveCoachRecipient(team);
            if (!recipient) continue;
            const g = firstGameByTeam.get(team.id);
            if (!g?.game_date) continue;

            // Evening before = 1h before game-day UTC midnight (~6-7pm Eastern). Skip if already past
            // (schedule published late — the schedule-published email above already notified them).
            const reminderAtMs = new Date(`${g.game_date}T00:00:00Z`).getTime() - 60 * 60 * 1000;

            // Re-publish safety: drop any prior reminder for this recipient before (re)scheduling.
            await cancelScheduledEmailForRecipient(org.id, COACH_GAME_DAY_REMINDER_EMAIL_KEY, recipient);
            // Reminders disabled (or all coach emails paused) → cancelled above, schedule none.
            if (!gameDayEnabled) continue;
            if (Number.isNaN(reminderAtMs) || reminderAtMs <= now) continue;

            const dateLabel = new Date(`${g.game_date}T00:00:00`).toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' });
            const timeLabel = g.game_time
              ? new Date(`1970-01-01T${g.game_time}`).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' })
              : null;
            const firstGameLabel = timeLabel ? `${dateLabel} · ${timeLabel}` : dateLabel;

            // Name the opponent only when it's a real assigned team (not a bye / unseeded
            // slot). Otherwise omit it — the email simply doesn't mention an opponent.
            const opponentId = g.home_team_id === team.id ? g.away_team_id : g.home_team_id;
            const realOpponentId = opponentId && opponentId !== NIL_UUID ? opponentId : null;
            const opponentName = realOpponentId ? teamNameById.get(realOpponentId) ?? null : null;

            await sendMarketingEmail({
              emailKey: COACH_GAME_DAY_REMINDER_EMAIL_KEY,
              orgId: org.id,
              toEmail: recipient,
              toName: team.coach || team.name,
              subject: `${team.name}: your first game at ${tournament.name}`,
              html: gameDayReminderHtml({
                teamName: team.name,
                coachName: team.coach || team.name,
                tournamentName: tournament.name,
                firstGameLabel,
                location: g.location,
                opponentName,
                portalUrl: coachPortalUrl({ registrationId: team.id }),
                contactEmail,
                paymentsTracked: tournamentTracksPayments(tournament.settings),
              }, face?.club),
              scheduledAt: new Date(reminderAtMs).toISOString(),
              skipOptOutCheck: true, // transactional — the organizer's marketing opt-out can't suppress it
              // The organizer's From and Reply-To (Ask 12, step 3): a reply reaches the organizer, not FieldLogicHQ.
              ...face?.sendOpts,
            });
          }
        }
      } catch (reminderErr) {
        // Non-fatal: a reminder-scheduling failure must never fail schedule publishing.
        console.error('[schedule-publish] game-day reminder scheduling failed (non-fatal):', reminderErr);
      }

      return notified;
    }

  } catch (err: unknown) {
    console.error('[schedule-publish] Error:', err);
    // Report with rich attribution (real error + org/user) so this failure is visible in
    // observability and can alert — a Supabase PostgrestError is not an Error instance, so the
    // generic message below is all the client ever sees (this is what surfaced as the bogus
    // "Unknown error" prod 500 when mig 129 lagged the code).
    await captureError(err, {
      route: '/api/admin/schedule-publish',
      method: 'POST',
      statusCode: 500,
      ctx,
    });
    const message = err instanceof Error ? err.message : 'Unknown error';
    return Response.json({ error: message }, { status: 500 });
  }
}, { route: '/api/admin/schedule-publish' });
