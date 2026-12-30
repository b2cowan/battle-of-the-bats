import { NextResponse } from 'next/server';
import { loadRegistrationDebits } from '@/lib/league-pay-facts';
import { owedChanged } from '@/lib/online-pay-pages';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { houseLeagueRefusal } from '@/lib/house-league-gate';
import {
  deleteDraftLeagueSeason,
  getLeagueSeasonAttachments,
  getLeagueSeasonById,
  getLeagueSeasons,
  getDivisionsForSeason,
  getRegistrationsForSeason,
  getTeamsForSeason,
  updateLeagueSeason,
} from '@/lib/db';
import type { LeagueSeason, LeagueSeasonStatus, Organization } from '@/lib/types';
import { withObservability } from '@/lib/observability';
import { cutoffFor } from '@/lib/born-years';
import { newerSeasons, openRegistrationRefusal } from '@/lib/house-league-season';
import { isFinishedLeagueSeason } from '@/lib/house-league-access';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { registrationOwes, seasonCharges } from '@/lib/league-price';
import { isCalendarDate, orgTimeZone } from '@/lib/timezone';
import { clubWallClock, registrationJustOpened, registrationState } from '@/lib/league-registration-state';
import { loadSeasonMoneyLines } from '@/lib/league-money-read';
import { seasonMoney } from '@/lib/league-money';
import { clearingCentsByReg } from '@/lib/league-debits';
import { seedLeagueSeasonBudget } from '@/lib/house-league-budget';
import { clubSchedulerOn } from '@/lib/club-schedule-gate';
import { seasonTimeFacts } from '@/lib/league-time-server';
import { readTimeAsk } from '@/lib/league-time-handoff-server';
import { removeSeasonFormFiles, seasonFormFacts } from '@/lib/club-form-server';
import { readTellFamilies } from '@/lib/league-tell-families-server';
import { seasonScheduleSummary } from '@/lib/league-schedule-summary-server';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { endOwnTimeForFinish, ownTimeFinishing } from '@/lib/league-own-time-server';

// Completing a season ends its own time first (S6·12): a give-back, a save and a send per own schedule, in one request.
export const maxDuration = 120;

// Two steps go back (Club Tier Stage 9a; owner 2026-10-24): Reopen registration only while registration is closed and play
// has not started, and Reopen a finished season (completed or archived) back to running. A finished season is locked
// through the one gate (Q16), so without the way back that lock would be permanent.
// ⚰ Archive is retired (9f·4): nothing moves INTO archived. A season archived before then keeps its way back to running.
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft:                ['registration_open'],
  // An opened season whose close date has passed may start straight away (9b-1 Part 4: the dates closed it; checked below).
  registration_open:    ['registration_closed', 'active'],
  registration_closed:  ['active', 'registration_open'],
  active:               ['completed'],
  completed:            ['active'],
  archived:             ['active'],
};

/**
 * What the Reopen window needs to know (9f·7), for a finished season only: the club's seasons newer than this one. A
 * failed read takes nothing down: the newer list reads empty. (No plan limits how many seasons run at once: the free
 * League's one-live-season cap went with it, owner 2026-11-19.)
 */
async function reopenFacts(season: LeagueSeason, org: Pick<Organization, 'id'>) {
  const all = await getLeagueSeasons(org.id).catch(() => [] as LeagueSeason[]);
  return { newer: newerSeasons(season, all).map(s => s.name) };
}

export const GET = withObservability(async (_req: Request,
  { params }: { params: Promise<{ seasonId: string }> },) => {
  const orgSlug = new URL(_req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = houseLeagueRefusal(ctx, 'read');
  if (err) return err;

  const { seasonId } = await params;
  const season = await getLeagueSeasonById(seasonId, ctx!.org.id);
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });

  const schedulerOn = clubSchedulerOn(ctx!.org.planId);
  const [divisions, regs, teams, moneyLines, { data: coachLinks }, timeUses] = await Promise.all([
    getDivisionsForSeason(seasonId),
    getRegistrationsForSeason(seasonId),
    getTeamsForSeason(seasonId),
    loadSeasonMoneyLines(ctx!.org.id, seasonId),
    supabaseAdmin.from('league_team_coaches').select('team_id').eq('season_id', seasonId).is('removed_at', null),
    // The club's time for this season (Stage 13 fix-now 4, F-O3-7): has the club GIVEN house league time in the season
    // (the program's own time, a head count of what the time window reads), and has the league admin DIVIDED any of it
    // (a slot use)? Asked only where the club's schedule exists, and not of a finished season. A failed count is null.
    // Stage 13d (A3): and when did the season last ask for time ("Asked Nov 13"; a failed read is no ask, never a wrong one).
    // Scheduling end to end Stage 6 (S6·9): the owner's "Give this season time" opens the season's own form, so the read no
    // longer carries where the club's Schedules would give time (the door the 2026-11-27 read decided).
    schedulerOn && !isFinishedLeagueSeason(season)
      ? Promise.all([seasonTimeFacts(ctx!.org.id, season), readTimeAsk(ctx!.org.id, seasonId)])
        .then(([facts, askedAt]) => ({ ...facts, askedAt }), () => null)
      : Promise.resolve(null),
  ]);

  const teamsByDivision = new Map<string, number>();
  for (const t of teams) {
    teamsByDivision.set(t.divisionId, (teamsByDivision.get(t.divisionId) ?? 0) + 1);
  }
  // Each division's coaches (Start next season's "Coaches · 31", 9f-2). A failed count reads as none: a convenience, never
  // the reason the season page fails to load.
  const divisionOfTeam = new Map(teams.map(t => [t.id, t.divisionId]));
  const coachesByDivision = new Map<string, number>();
  for (const c of coachLinks ?? []) {
    const d = divisionOfTeam.get(c.team_id);
    if (d) coachesByDivision.set(d, (coachesByDivision.get(d) ?? 0) + 1);
  }

  const activeByDivision = new Map<string, number>();
  const heldByDivision = new Map<string, number>();
  const waitlistByDivision = new Map<string, number>();
  const bump = (m: Map<string, number>, id: string) => m.set(id, (m.get(id) ?? 0) + 1);
  for (const r of regs) {
    if (!r.divisionId) continue;
    if (r.status === 'active') bump(activeByDivision, r.divisionId);
    // A spot is held by an accepted or a received child (mig 362): the Players column counts both.
    if (r.status === 'active' || r.status === 'pending_review') bump(heldByDivision, r.divisionId);
    else if (r.status === 'waitlisted') bump(waitlistByDivision, r.divisionId);
  }

  const divisionsWithStats = divisions.map(d => ({
    ...d,
    activeCount:   activeByDivision.get(d.id)   ?? 0,
    heldCount:     heldByDivision.get(d.id)     ?? 0,
    waitlistCount: waitlistByDivision.get(d.id) ?? 0,
    teamCount:     teamsByDivision.get(d.id)    ?? 0,
    coachCount:    coachesByDivision.get(d.id)  ?? 0,
  }));

  // Delete is offered only to a shell: not yet open, with no families, teams, games or sent email. The page leaves the door out
  // otherwise; DELETE below enforces the same rule.
  // A failed count must never take the whole season page down for a convenience, so it reads as "not deletable".
  const deletable = season.status === 'draft'
    && await getLeagueSeasonAttachments(seasonId, ctx!.org.id).then(a => !a.any, () => false);

  // 12c Part 6: each accepted child's fee on a bank debit on its way.
  const seasonDebits = await loadRegistrationDebits(ctx!.org.id, regs.filter(r => r.status === 'active').map(r => r.id));
  const clearingCents = clearingCentsByReg(seasonDebits);
  // Board Ready Stage 4: what the season's sign-up form holds (the Registration block's line, the checklist's form step,
  // Start next season's line). Made on first need, with the waiver moved in. A failed read is null: the block says "…".
  // Scheduling end to end Stage 2 (ruling 9): the Overview's Schedules table — each division's games, practices a week,
  // game time and publishing line, summed here so the Overview never reads the whole schedule. Only when asked
  // (`schedules=1`, the Overview: every season tab reads this route) and not while the season is getting ready (the
  // section is hidden then); a failed read is null and the section says it couldn't load.
  const wantsSchedules = new URL(_req.url).searchParams.get('schedules') === '1';
  const [form, schedules, ownTimeEnds, tellFamilies] = await Promise.all([
    seasonFormFacts(season.id).catch(() => null),
    !wantsSchedules || season.status === 'draft' ? Promise.resolve(null)
      : seasonScheduleSummary(ctx!.org.id, season, divisions.map(d => d.id), teams.map(t => ({ id: t.id, divisionId: t.divisionId })),
        schedulerOn && !isFinishedLeagueSeason(season))
        .catch(e => { console.error('[league-season] the schedules summary failed:', e); return null; }),
    // Scheduling end to end Stage 6 (S6·12): the Complete window says what finishing ends — the season's own time with
    // anything after today. The Overview only, a running season, someone who can complete it. A failed read is no line.
    wantsSchedules && season.status === 'active' && !houseLeagueRefusal(ctx, 'changeStatus')
      ? ownTimeFinishing(ctx!, season).catch(e => { console.error('[league-season] own time at the finish could not be read:', e); return null; })
      : Promise.resolve(null),
    // Club seats Session 4C (ruling 10): "Tell families it's open", the Overview only and only while registration is open. A failed
    // read is no card, and the header keeps its own two buttons.
    wantsSchedules
      ? readTellFamilies(ctx!, season).catch(e => { console.error('[league-season] the tell-families card could not be read:', e); return null; })
      : Promise.resolve(null),
  ]);
  return NextResponse.json({
    season,
    deletable,
    form,
    // The Reopen window's facts (9f-1), on a finished season only.
    ...(isFinishedLeagueSeason(season) ? { reopen: await reopenFacts(season, ctx!.org) } : {}),
    // The club's cut-off for this season's sport — what the division windows' birth years count from (Stage 4c-2).
    birthdayCutoff: cutoffFor(ctx!.org.birthdayCutoffs, season.sport),
    divisions: divisionsWithStats,
    summary: {
      activeRegistrationCount: regs.filter(r => r.status === 'active').length,
      waitlistCount:           regs.filter(r => r.status === 'waitlisted').length,
      pendingReviewCount:      regs.filter(r => r.status === 'pending_review').length,
      // The league roles' "This morning" (Stage 13b, A3): the day the longest-waiting registration came in ("oldest Oct 25").
      oldestPendingAt:         regs.filter(r => r.status === 'pending_review').map(r => r.registeredAt).sort()[0] ?? null,
      // Stage 9a: the Teams figure's hint, and the status windows' "still owe fees" loose end (0 on a free season).
      unplacedCount:           regs.filter(r => r.status === 'active' && !r.teamId).length,
      unpaidFeeCount:          regs.filter(r => r.status === 'active' && !r.registrationFeePaid && (registrationOwes(r, season) ?? 0) > 0).length,
    },
    // The Overview's Owed · Still owing tiles (9b-2): the same band the Money page reads, from the frozen prices and the book —
    // what is clearing too (12c Part 6), so Still owing matches the Money page while a bank debit is on its way.
    money: seasonMoney(regs, season, moneyLines, clearingCents),
    // The Overview's time line (9f-2, copy §11 mk.noTime; Stage 13 fix-now 4): none given → "The club hasn't given this
    // season any time yet."; given but not divided → a door to House league's time; divided → no line. Null where the
    // club's schedule does not exist (nothing to give) or a count failed (a note is never shown on a guess). Who reads
    // which second sentence is the page's, from the one gate's answer (an owner or an admin gives the time).
    clubTime: timeUses,
    schedules,
    ...(ownTimeEnds?.length ? { ownTimeEnds } : {}),
    ...(tellFamilies ? { tellFamilies } : {}),
  });
}, { route: '/api/admin/house-league/seasons/[seasonId]' });

export const PATCH = withObservability(async (req: Request,
  { params }: { params: Promise<{ seasonId: string }> },) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = houseLeagueRefusal(ctx, 'changeStatus');
  if (err) return err;

  const { seasonId } = await params;
  const season = await getLeagueSeasonById(seasonId, ctx!.org.id);
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
  }
  const patch: Parameters<typeof updateLeagueSeason>[2] = {};

  // Field updates
  if (typeof body.name         === 'string') patch.name         = body.name.trim() || undefined;
  if (typeof body.slug         === 'string') patch.slug         = body.slug.trim().toLowerCase() || undefined;
  if (typeof body.sport        === 'string') patch.sport        = body.sport;
  if ('description'            in body)      patch.description  = body.description ?? null;
  if ('registrationFee'        in body) {
    const fee = body.registrationFee;
    if (fee != null && (typeof fee !== 'number' || !Number.isFinite(fee) || fee < 0)) {
      return NextResponse.json({ error: 'The registration fee is a number of dollars, 0 or more.' }, { status: 400 });
    }
    patch.registrationFee = fee ?? null;
  }
  // ⚰ autoGenerateFees is no longer written (Club Tier Stage 9a, S1·b): read by nothing; a body carrying it is ignored.
  if ('autoApproveUnderCapacity' in body)    patch.autoApproveUnderCapacity = Boolean(body.autoApproveUnderCapacity);
  if ('autoPromoteWaitlist'    in body)      patch.autoPromoteWaitlist = Boolean(body.autoPromoteWaitlist);
  if ('registrationOpenAt'     in body)      patch.registrationOpenAt  = body.registrationOpenAt  ?? null;
  if ('registrationCloseAt'    in body)      patch.registrationCloseAt = body.registrationCloseAt ?? null;
  if ('seasonStartDate'        in body)      patch.seasonStartDate = body.seasonStartDate ?? null;
  if ('seasonEndDate'          in body)      patch.seasonEndDate   = body.seasonEndDate   ?? null;
  // The waiver is a document on the season's form now (Board Ready Stage 4): `waiverText` is no longer taken here.
  // The season's one early-bird day (9b·2), the club's day as a plain date.
  if ('earlyBirdUntil' in body) {
    const v = body.earlyBirdUntil;
    if (v != null && v !== '' && (typeof v !== 'string' || !isCalendarDate(v))) {
      return NextResponse.json({ error: 'Pick the early-bird date from the calendar.' }, { status: 400 });
    }
    patch.earlyBirdUntil = v ? v : null;
  }
  // "Owing" turns amber after this many days from acceptance (9b·8, 9b-2 copy reg.owing).
  if ('owingAmberDays' in body) {
    const n = body.owingAmberDays;
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 365) {
      return NextResponse.json({ error: 'Enter a whole number of days, from 1 to 365.' }, { status: 400 });
    }
    patch.owingAmberDays = n;
  }
  // The club's own words on how to pay (9b·9).
  if ('howToPay' in body) {
    const v = typeof body.howToPay === 'string' ? body.howToPay.trim() : '';
    if (v.length > 1000) return NextResponse.json({ error: 'How to pay is 1,000 characters or fewer.' }, { status: 400 });
    patch.howToPay = v || null;
  }
  // Board Ready Stage 1 (ruling A8): friends a family can name per child, None · 1 · 2, on a plan with friend requests.
  if ('friendRequestsMax' in body) {
    if (!hasOrgVenueLibrary(ctx!.org.planId)) {
      return NextResponse.json({ error: 'Friend requests are included with League Plus and Club.' }, { status: 403 });
    }
    const n = body.friendRequestsMax;
    if (n !== 0 && n !== 1 && n !== 2) return NextResponse.json({ error: 'Choose None, 1 or 2.' }, { status: 400 });
    patch.friendRequestsMax = n;
  }

  // A date range runs forward (owner, 2026-10-25): judged on the values the season would hold after this save, so moving
  // only one end of an existing range is checked against the other end it already has. ⚠ Judged ONLY when this save touches
  // one of the range's two dates: a season saved backward before this rule must still be able to open registration, start,
  // or change its description, rather than be locked out of every other change until a date is fixed.
  const after = <K extends keyof typeof patch>(key: K, current: string | null | undefined) =>
    (key in patch ? patch[key] : current) as string | null | undefined;
  if ('seasonStartDate' in patch || 'seasonEndDate' in patch) {
    const from = after('seasonStartDate', season.seasonStartDate), to = after('seasonEndDate', season.seasonEndDate);
    if (from && to && to < from) {
      return NextResponse.json({ error: 'The season can’t end before it starts.' }, { status: 400 });
    }
  }
  if ('registrationOpenAt' in patch || 'registrationCloseAt' in patch) {
    const opens = after('registrationOpenAt', season.registrationOpenAt), closes = after('registrationCloseAt', season.registrationCloseAt);
    if (opens && closes && Date.parse(closes) < Date.parse(opens)) {
      return NextResponse.json({ error: 'Registration can’t close before it opens.' }, { status: 400 });
    }
  }

  // A status move is its own permission (it stays open on a finished season, to reopen it); a field edit is a
  // season edit, refused once the season is finished (Q16). Decided on the fields this route writes, not the body's keys.
  if (Object.keys(patch).length > 0) {
    const refused = houseLeagueRefusal(ctx, 'run', season);
    if (refused) return refused;
  }

  // Lifecycle transition
  if (typeof body.status === 'string') {
    const newStatus = body.status as LeagueSeasonStatus;
    const allowed = ALLOWED_TRANSITIONS[season.status] ?? [];

    if (!allowed.includes(newStatus)) {
      return NextResponse.json(
        { error: `Cannot transition from '${season.status}' to '${newStatus}'` },
        { status: 422 },
      );
    }

    if (season.status === 'registration_open' && newStatus === 'active' && registrationState(season) !== 'closedByDate') {
      return NextResponse.json({ error: 'Close registration before you start the season.' }, { status: 422 });
    }
    // The convenor closing it is remembered (the page says "You closed registration on Oct 3"); reopening forgets it, and
    // must leave the form a close date that has not passed (Reopen until…).
    if (newStatus === 'registration_closed') patch.registrationClosedAt = new Date().toISOString();
    if (season.status === 'registration_closed' && newStatus === 'registration_open') {
      patch.registrationClosedAt = null;
      const closes = 'registrationCloseAt' in patch ? patch.registrationCloseAt : season.registrationCloseAt;
      if (closes && String(closes).slice(0, 16) < clubWallClock()) {
        return NextResponse.json({ error: 'Pick the day the form should close.' }, { status: 422 });
      }
      // Reopening opens the form again, so it meets the same checklist as opening it (how to pay, when a price is set).
      const refusal = openRegistrationRefusal({ ...season, ...patch }, await getDivisionsForSeason(seasonId));
      if (refusal) return NextResponse.json({ error: refusal }, { status: 422 });
    }
    // Open registration only once the checklist is done (9b·1): enforced HERE, on the values this save leaves, with the
    // same function the page reads, so the page can never offer what this refuses.
    if (season.status === 'draft' && newStatus === 'registration_open') {
      const divisions = await getDivisionsForSeason(seasonId);
      const refusal = openRegistrationRefusal({ ...season, ...patch }, divisions);
      if (refusal) return NextResponse.json({ error: refusal }, { status: 422 });
    }

    patch.status = newStatus;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
  }

  if ('howToPay' in patch && !patch.howToPay && (patch.status ?? season.status) === 'registration_open') {
    const divisions = await getDivisionsForSeason(seasonId);
    if (seasonCharges(divisions, { registrationFee: patch.registrationFee !== undefined ? patch.registrationFee : season.registrationFee })) {
      return NextResponse.json({ error: 'Registration is open and a division has a price, so how to pay can’t be empty.' }, { status: 400 });
    }
  }

  // Club seats Session 4C (mig 682): the moment registration opened, which "Tell families it's open" counts an email from.
  if (registrationJustOpened(season, { ...season, ...patch }, clubWallClock(undefined, orgTimeZone(ctx!.org)))) {
    patch.registrationOpenedAt = new Date().toISOString();
  }

  // Scheduling end to end Stage 6 (S6·12): completing the season ends its own time from tomorrow, the way Remove does —
  // BEFORE the status moves (a finished season's give-back is refused). It never blocks the finish: what it could not end is
  // logged and named in the answer (`ownTimeNotEnded`), and the Complete window says it.
  const ownTimeNotEnded = season.status === 'active' && patch.status === 'completed'
    ? await endOwnTimeForFinish(ctx!, season) : [];
  await updateLeagueSeason(seasonId, ctx!.org.id, patch);
  // Online payments Stage 0, B3 (owner ruling A7): what is owed changed, so open pay pages close.
  // Only when the fee or the early-bird day really moved (the form re-sends both on every save).
  const feeMoved = ('registrationFee' in patch && (patch.registrationFee ?? null) !== (season.registrationFee ?? null))
    || ('earlyBirdUntil' in patch && (patch.earlyBirdUntil ?? null) !== (season.earlyBirdUntil ?? null));
  if (feeMoved) await owedChanged({ seasonId }, 'a season fee change');
  // Registration opened: the season's starting budget on the club's plan (Club Tier 9b-2, 9b·11 — each division's size ×
  // its price, in the fiscal year sign-ups open; mig 371). Once, never over the treasurer's own line; a closed year or a
  // season with no sized division plans nothing. Never fails the open itself.
  if (patch.status === 'registration_open' && season.status === 'draft') {
    await seedLeagueSeasonBudget(seasonId);
  }
  const updated = await getLeagueSeasonById(seasonId, ctx!.org.id);
  return NextResponse.json(ownTimeNotEnded.length ? { ...updated, ownTimeNotEnded } : updated);
}, { route: '/api/admin/house-league/seasons/[seasonId]' });

// A season is deleted only while it is a shell (owner, 2026-10-25): it has not opened registration, and no family, team, game
// or sent email is attached. After that it is official, and it ends by being completed, never deleted. Same people as editing it.
export const DELETE = withObservability(async (req: Request,
  { params }: { params: Promise<{ seasonId: string }> },) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const { seasonId } = await params;
  // The season is read first so a finished season is refused through the one gate (423), like every other write.
  const season = ctx ? await getLeagueSeasonById(seasonId, ctx.org.id) : null;
  const err = houseLeagueRefusal(ctx, 'run', season);
  if (err) return err;
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });

  if (season.status !== 'draft') {
    return NextResponse.json({ error: 'Only a season that has not opened registration can be deleted.' }, { status: 409 });
  }
  if ((await getLeagueSeasonAttachments(seasonId, ctx!.org.id)).any) {
    return NextResponse.json({ error: 'This season already has families, teams, games, email or money entries attached, so it can’t be deleted.' }, { status: 409 });
  }
  // Board Ready Stage 4: the form's stored PDFs first (the trigger that deletes the form's rows can't reach storage).
  await removeSeasonFormFiles(seasonId).catch(() => undefined);
  if (!(await deleteDraftLeagueSeason(seasonId, ctx!.org.id))) {
    return NextResponse.json({ error: 'This season just changed, so it can’t be deleted. Reload the page.' }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/house-league/seasons/[seasonId]' });
