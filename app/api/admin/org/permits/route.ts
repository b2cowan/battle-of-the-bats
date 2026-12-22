import { NextResponse } from 'next/server';
import { getAuthContextWithRole, getAuthContextWithScope, unauthorized, forbidden, GROUP_UNSCOPED_ROLES, type AuthContextWithRole } from '@/lib/api-auth';
import { teamIdsInScope } from '@/lib/club-team-route';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability, captureAndJson } from '@/lib/observability';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { canMoveClubMoney } from '@/lib/member-access';
import { canChangePermits, canOpenPermitDocument, canSaveVenueLibrary, canReadVenueLibrary } from '@/lib/venue-library';
import { addCalendarMonths, isCalendarDate, tournamentToday } from '@/lib/timezone';
import { isUuid } from '@/lib/utils';
import { teamPicks, PLACE_TEAM_COLUMNS, placeTeamOf } from '@/lib/team-order-server';
import { fiscalYearOf, readFiscalYearParam } from '@/lib/club-fiscal-year';
import { isClosedYearError, loadFiscalSetting, refuseIfClosed } from '@/lib/club-fiscal-year-server';
import { moveRefused } from '@/lib/club-money-route';
import { clubSchedulerOn, isScheduleBuilder } from '@/lib/club-schedule-gate';
import { fieldsMember } from '@/lib/club-fields-server';
import { firstPermitPointer } from '@/lib/club-time-server';
import { readClubTeams, resolveScheduler } from '@/lib/club-schedule-server';
import { readClubPlaces, readPermitTimes } from '@/lib/permit-lookup';
import { readLinePermits, readPermitWindow, readPermitsYear, schedulesHandingOut } from '@/lib/permit-server';
import { permitChangeOutsideGroups, permitFileOutsideGroups, PERMIT_OUTSIDE_GROUPS_WORDS } from '@/lib/permit-group-scope';
import { blockFilled, permitPayload, readBlockDrafts, readPermitBody, toBlock, type PermitDraft } from '@/lib/permit-form';
import { describeDatesOffTaken, readDatesOffTaken, readDayTaken, takenTotals } from '@/lib/permit-dates-off';
import { clubTaken, takenOnce } from '@/lib/permit-dates-off-view';
import { PERMIT_WORDS as W, renewedName } from '@/lib/permit-words';

// ---------------------------------------------------------------------------
// The club's PERMITS — the time it holds at its venues (Club Tier Stage 10a; Asks 1, 2, 3, 4, 8a, 21 — hub
// K4MPu4ni53Ct7yrDcmWJd9 → Mockups → Stages 10 + 11, specimens 1, 2, 12, 14 step 1).
//
// GET  ?orgSlug=&year=<key>        — the Venue library's Permits view: the permits that START in that fiscal year.
// GET  ?orgSlug=&id=<permit>       — one permit's window: the permit, its time, its cost band, its use.
// GET  ?orgSlug=&line=<line>       — a budget line's "Pays for" (Accounting only).
// GET  ?orgSlug=&lines=<day>       — the cost lines of the fiscal year that day falls in: Add permit's Budget line.
// GET  ?orgSlug=&teams=1           — the club's teams, for "For: One team".
// GET  ?orgSlug=&taken=<permit>    — what that permit's dates off took, as the reader's Calendar names it (13c).
// GET  ?orgSlug=&outside=1         — the club's "Outside the permit · N", each booking once (13c Session B; owner, admin).
// POST ?orgSlug=  { action, … }    — add-permit · update-permit (the whole record, autosaved) · renew-permit ·
//                                    delete-permit · booked-that-day (the form's count under a date off; writes nothing).
//
// ⚖ WHO (owner 2026-10-11, plan §6 Ask 1): a permit's TIME reads to everyone who opens the Venue library (a coach never
// does: refused here, as the library is); its MONEY (cost, an hour held, the budget line) reads and writes only for those
// who hold the club's Accounting (`canMoveClubMoney`) — stripped from every read for anyone else, and a save from them
// keeps what is stored. The Venue library's savers write the rest (`canSaveVenueLibrary`).
// ⚖ THE PLAN (Ask 4, BUSINESS_DECISIONS 2026-10-11): permits ride the Venue library's gate — League Plus and both Club
// bands (`hasOrgVenueLibrary`), checked HERE on the server, never only by the page.
// ⚖ A CLOSED FISCAL YEAR LOCKS A PERMIT'S MONEY, NEVER ITS TIME: a change to the cost or the budget line of a permit that
// starts in the club's closed stretch is refused with the money windows' locked words (`refuseIfClosed`); the database
// is the floor (mig 322's `org_permits_check`).
// ---------------------------------------------------------------------------

function refusal(status: number, code: string, error: string) {
  return NextResponse.json({ error, code }, { status });
}

/** The database's floor answered (mig 322's triggers) — said in words, never a 500. */
function floorRefusal(e: unknown): Response | null {
  const msg = (e as { message?: string } | null)?.message ?? '';
  if (/\bpermit_line_year\b/.test(msg)) return refusal(409, 'permit_line_year', 'That budget line is another fiscal year’s. Pick a line of the year the permit starts in.');
  if (/\bblock_venue\b|\bblock_facility\b/.test(msg)) return refusal(409, 'block_place', 'A block names a venue or facility that isn’t on the Venues tab any more. Reload and pick it again.');
  if (/\bpermit_issuer\b/.test(msg)) return refusal(409, 'permit_issuer', 'That payee isn’t one of the club’s any more. Pick the issuer again.');
  if (/\bpermit_team\b/.test(msg)) return refusal(409, 'permit_team', 'That team isn’t one of the club’s. Choose the team again.');
  if (/\bpermit_share\b/.test(msg)) return refusal(409, 'permit_share', 'A field’s price names a facility that isn’t at the permit’s venues any more. Reload and set it again.');
  if (/\bpermit_not_found\b/.test(msg)) return refusal(404, 'permit_not_found', W.permitGone);
  // A figure past what the record holds (a CHECK or a numeric overflow the form missed): said, never a 500 (/review 10a).
  const code = (e as { code?: string } | null)?.code;
  if (code === '23514' || code === '22003') return refusal(400, 'permit_value', 'A figure in this permit is out of range. Check the cost and each field’s share.');
  return null;
}

/**
 * Whether the club has nothing to hand a permit's time to — the Schedules list's own answer (`app/api/admin/schedules/route.ts`):
 * no rep team with a season running and no house-league season running. One gate (`resolveScheduler`), one team read.
 * Undefined when the gate refuses this reader (the door is theirs alone and the page already gates it).
 */
async function nothingToScheduleFor(req: Request, orgId: string): Promise<boolean | undefined> {
  const r = await resolveScheduler(req);
  if ('error' in r) return undefined;
  if (!r.canSchedule) return true;
  const teams = await readClubTeams(orgId, { houseLeague: r.houseLeague, repTeams: r.repTeams });
  return !teams.some(t => t.season);
}

export const GET = withObservability(async (req: Request) => {
  const params = new URL(req.url).searchParams;
  // The scoped read (role + capabilities + tournament assignments): the window's notice needs the reader's assignments to
  // name bookings as their Calendar does, and nothing here reads a rep-group scope — so one sign-in read serves every branch.
  const ctx = await getAuthContextWithScope({ orgSlug: params.get('orgSlug') ?? undefined, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (!hasOrgVenueLibrary(ctx.org.planId)) return refusal(403, 'plan_lacks_permits', W.planLocked);
  // ⚖ Trust close-out 2 (owner 2026-11-18): permits read only for those who schedule, run tournaments or handle money
  // (`canReadVenueLibrary`; a coaching login never). Staff, a scorekeeper and a registrar are refused every branch.
  // ⚖ Club seats Stage 3, ruling 13: this scope read carries the STORED capabilities, so the member's level limit is read
  // for the one who holds the switch by grant (`fieldsMember`), and a limited member's stored grant reads as inert.
  const me = await fieldsMember(ctx);
  if (!canReadVenueLibrary({ role: ctx.role, capabilities: ctx.capabilities, limited: me.limited }, ctx.org)) return forbidden();
  const orgId = ctx.org.id;
  // ⚖ S6·5: the window's pencil, Add permit, Renew and Delete are an owner's or an admin's; the file opens for the library's
  // savers and the money seats, as before (a league admin reads permits, file included).
  // ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): and the member who holds Fields and permits (`looksAfterFields`).
  const canSave = canChangePermits(me);
  const canMoney = canMoveClubMoney(ctx, ctx.org);
  const canOpenFile = canOpenPermitDocument(canSaveVenueLibrary(ctx.role, ctx.capabilities, me.limited), canMoney);
  const today = tournamentToday();
  /** The reader's team-group limit (the scoped read above carries none): asked only for a role it can narrow; null = the
   *  member read failed. */
  const limitedCtx = async () => GROUP_UNSCOPED_ROLES.includes(ctx.role)
    ? { repGroupIds: null }
    : await getAuthContextWithRole({ orgSlug: params.get('orgSlug') ?? undefined, requireOrgSlug: true });
  /** The use strip names levels only for a reader limited to none (Team Structure Stage 3b, /review): a failed member read
   *  names none. */
  const levelHeadings = async () => { const scoped = await limitedCtx(); return !!scoped && !scoped.repGroupIds; };

  try {
    const lineId = params.get('line');
    if (lineId) {
      if (!canMoney) return forbidden();
      if (!isUuid(lineId)) return NextResponse.json({ permits: [] });
      return NextResponse.json({ permits: (await readLinePermits(orgId, [lineId]))[lineId] ?? [] });
    }
    if (params.get('teams') === '1') {
      // A member limited to some team groups reads only those groups' teams (the rep-teams routes' rule).
      // No answer is a refusal, never "every group" (owner ruling 2026-11-27, fail closed).
      const scoped = await limitedCtx();
      if (!scoped) return forbidden();
      const limit = scoped.repGroupIds;
      let teamsQ = supabaseAdmin.from('rep_teams').select(PLACE_TEAM_COLUMNS).eq('org_id', orgId).eq('is_archived', false);
      if (limit) teamsQ = teamsQ.in('group_id', limit);
      const { data, error } = await teamsQ;
      if (error) throw error;
      // The club's one order with the level as a heading (Team Structure Stage 3b, tab 6): narrowed above, ordered here.
      return NextResponse.json(await teamPicks(ctx.org, (data ?? []).map(placeTeamOf), limit));
    }
    // What this permit's dates off took (Club Tier Stage 13c, C2 = A): the window's notice, named as this reader's Calendar
    // names it, each door only where the reader can go. Its own read, so a failure is the notice's alone.
    const takenId = params.get('taken');
    if (takenId) {
      if (!isUuid(takenId)) return NextResponse.json({ notice: null });
      // Team Structure Stage 2a: the notice names bookings as THIS reader's Calendar does, so a member limited to some
      // levels never sees another level's team named. No answer is a refusal (fail closed). Read beside the taken days.
      const [{ taken, times }, scoped] = await Promise.all([
        readDatesOffTaken(orgId, { from: today, nowMs: Date.now(), permitIds: [takenId] }),
        limitedCtx(),
      ]);
      if (!scoped) return forbidden();
      const repTeamIds = scoped.repGroupIds ? await teamIdsInScope(scoped as AuthContextWithRole) : null;
      const notice = await describeDatesOffTaken(
        { org: ctx.org, member: { role: ctx.role, capabilities: ctx.capabilities, limited: me.limited }, userId: ctx.user.id, assignedTournamentIds: ctx.assignedTournamentIds, repTeamIds },
        taken.get(takenId) ?? [], times,
      );
      return NextResponse.json({ notice });
    }
    // The club's count, "Outside the permit · N" (13c Session B, C3 = A): the Overview's card and the Permits row's pill.
    // ⚖ OWN READ, never inside the brief (owner 2026-11-08, the measured gate): the provider asks for it after the brief has
    // answered. Owner and an UNSCOPED club admin only — a scoped reader never gets a count (Session A review item a).
    if (params.get('outside') === '1') {
      if ((ctx.role !== 'owner' && ctx.role !== 'admin') || ctx.assignedTournamentIds !== null) return forbidden();
      const { taken, times } = await readDatesOffTaken(orgId, { from: today, nowMs: Date.now() });
      return NextResponse.json({ outside: clubTaken(taken, times.venueName) }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const setting = await loadFiscalSetting(orgId);
    const linesDay = params.get('lines');
    if (linesDay) {
      if (!canMoney) return forbidden();
      if (!isCalendarDate(linesDay)) return NextResponse.json({ year: null, lines: [] });
      const year = fiscalYearOf(linesDay, setting);
      if (!year.id) return NextResponse.json({ year: { key: year.key, name: year.name, locked: year.locked }, lines: [] });
      const { data, error } = await supabaseAdmin.from('org_budget_lines')
        .select('id, description, budget_items ( name, direction )').eq('org_id', orgId).eq('fiscal_year_id', year.id).order('sort_order');
      if (error) throw error;
      const lines = ((data ?? []) as unknown as { id: string; description: string; budget_items: { name: string; direction: string } | null }[])
        .filter(l => l.budget_items?.direction !== 'in')
        .map(l => ({ id: l.id, name: l.description, word: l.budget_items?.name ?? null }));
      return NextResponse.json({ year: { key: year.key, name: year.name, locked: year.locked }, lines });
    }
    const id = params.get('id');
    if (id) {
      // A member limited to some team groups opens the file only of their groups' teams' and the whole club's permits
      // (leftover call 2): asked only once a file is there to shut; a failed member read shuts it.
      const fileOutsideGroups = async (teamId: string | null) => {
        const scoped = await limitedCtx();
        return !scoped || await permitFileOutsideGroups(scoped, orgId, teamId);
      };
      const read = isUuid(id) ? await readPermitWindow(orgId, id, { org: ctx.org, levelHeadings: await levelHeadings(), setting, canSave, canMoney, canOpenFile, fileOutsideGroups }) : null;
      if (!read) return refusal(404, 'permit_not_found', W.permitGone);
      // "Hand out this time in a schedule" is a door only where something can take the time (Scheduling end to end Stage 1,
      // W7): asked of those who build schedules alone, by the Schedules list's own test, and its failure draws the door as
      // before — never a failed window.
      const nothingToSchedule = clubSchedulerOn(ctx.org.planId) && isScheduleBuilder(me)
        ? await nothingToScheduleFor(req, orgId).catch(e => { console.error('[permits] the nothing-to-schedule read failed (the door stays):', e); return undefined; })
        : undefined;
      return NextResponse.json(nothingToSchedule === undefined ? read : { ...read, nothingToSchedule });
    }
    const year = readFiscalYearParam(params.get('year'), setting) ?? fiscalYearOf(today, setting);
    // The rows' flag ("2 dates off · 8 bookings on them") — one answer with the notice; a failed read draws no flag, never
    // a failed list.
    const [list, taken] = await Promise.all([
      levelHeadings().then(levels => readPermitsYear(orgId, { org: ctx.org, levelHeadings: levels, year, setting, today, canSave, canMoney })),
      readDatesOffTaken(orgId, { from: today, nowMs: Date.now() }).then(r => r.taken).catch(e => { console.error('[permits] the dates-off read failed (no flags):', e); return null; }),
    ]);
    if (taken) {
      // ⚖ Two permits holding the same hour, both with the day off, each took the booking: each row names it, and says so —
      // 'also on {the other permit}' — so the rows can add up to more than the club's one count (each booking once).
      const nameOf = new Map(list.permits.map(p => [p.id, p.name]));
      const shared = new Map<string, { bookings: number; permits: Set<string> }>();
      for (const { permitIds } of takenOnce(taken).values()) {
        if (permitIds.length < 2) continue;
        for (const pid of permitIds) {
          const s = shared.get(pid) ?? { bookings: 0, permits: new Set<string>() };
          s.bookings += 1;
          for (const other of permitIds) if (other !== pid) s.permits.add(nameOf.get(other) ?? 'another permit');
          shared.set(pid, s);
        }
      }
      list.taken = Object.fromEntries([...taken].map(([pid, days]) => {
        const s = shared.get(pid);
        return [pid, { ...takenTotals(days), ...(s ? { also: { bookings: s.bookings, permits: [...s.permits].sort() } } : {}) }];
      }));
    }
    return NextResponse.json(list);
  } catch (err) {
    return captureAndJson(err, { error: W.loadFailed, code: 'load_failed' }, 500);
  }
}, { route: '/api/admin/org/permits' });

export const POST = withObservability(async (req: Request) => {
  const params = new URL(req.url).searchParams;
  const ctx = await getAuthContextWithRole({ orgSlug: params.get('orgSlug') ?? undefined, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (!hasOrgVenueLibrary(ctx.org.planId)) return refusal(403, 'plan_lacks_permits', W.planLocked);
  // ⚖ S6·5 (owner 2026-11-30): only an owner or an admin changes a permit — every action here, the read-only count included
  // (it serves the permit form, which only they open).
  // ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): the Fields and permits switch's holder changes permits too.
  if (!canChangePermits(ctx)) {
    return refusal(403, 'no_venue_permission', 'Your role can’t change the club’s permits. Ask your club’s owner or an admin.');
  }
  const orgId = ctx.org.id;
  const canMoney = canMoveClubMoney(ctx, ctx.org);

  try {
    const body = await req.json().catch(() => ({})) as { action?: string; id?: string; data?: unknown };
    const action = body.action;

    /** The stored permit, proved this club's (supabaseAdmin bypasses row security: this is the tenant wall). */
    const stored = async (id: unknown) => {
      if (!isUuid(id)) return null;
      const t = await readPermitTimes(orgId, { ids: [id] });
      return t.permits[0] ?? null;
    };

    /** The club's fiscal setting, read once however many steps ask for it. */
    let settingRead: ReturnType<typeof loadFiscalSetting> | null = null;
    const fiscalSetting = () => (settingRead ??= loadFiscalSetting(orgId));

    /** The record's own checks, the money rule, and the closed year — then one step writes it whole. */
    const save = async (permitId: string | null, draftIn: PermitDraft, keep: { cost: number | null; budgetLineId: string | null } | null) => {
      const payload = permitPayload(draftIn);
      // ⚖ Money is Accounting's: a saver without it keeps what is stored (none on a new permit).
      if (!canMoney) { payload.cost = keep?.cost ?? null; payload.budgetLineId = keep?.budgetLineId ?? null; }
      const setting = await fiscalSetting();
      const moneyChanged = keep
        ? (payload.cost ?? null) !== (keep.cost ?? null) || (payload.budgetLineId ?? null) !== (keep.budgetLineId ?? null)
        : payload.cost != null || payload.budgetLineId != null;
      if (moneyChanged) {
        const locked = refuseIfClosed(setting, [draftIn.startsOn], { canMove: canMoney, kind: 'plan' });
        if (locked) return moveRefused(locked);
      }
      if (payload.budgetLineId) {
        const year = fiscalYearOf(draftIn.startsOn, setting);
        const { data: line } = await supabaseAdmin.from('org_budget_lines')
          .select('id, fiscal_year_id, budget_items ( direction )').eq('id', payload.budgetLineId as string).eq('org_id', orgId).maybeSingle();
        const l = line as unknown as { fiscal_year_id: string; budget_items: { direction: string } | null } | null;
        if (!l || !year.id || l.fiscal_year_id !== year.id) {
          return refusal(409, 'permit_line_year', `Pick a line of ${year.name}, the fiscal year the permit starts in.`);
        }
        if (l.budget_items?.direction === 'in') return refusal(409, 'permit_line_in', 'A permit is paid from a cost line, not money coming in.');
      }
      const { data: id, error } = await supabaseAdmin.rpc('org_permit_save', {
        p_org: orgId, p_permit: permitId, p_actor: ctx.user.id, p_data: payload,
      });
      if (error) {
        if (isClosedYearError(error)) {
          const locked = refuseIfClosed(setting, [draftIn.startsOn], { canMove: canMoney, kind: 'plan' });
          if (locked) return moveRefused(locked);
        }
        const worded = floorRefusal(error);
        if (worded) return worded;
        throw error;
      }
      return id as string;
    };

    /** The club's facilities per venue, in its order — what "every facility" and the overlap check read (the lookup's one read). */
    const facilities = async () => (await readClubPlaces(orgId)).byVenue;

    /**
     * ⚖ Board Ready trust close-out 10 (owner 2026-11-18) + leftover call 1 (owner 2026-11-19): a member limited to some team
     * groups changes a permit only when it is held for a team in them. Checked on the team being saved AND, on an edit, a
     * renewal or a delete, the stored permit's; a permit held for the whole club (no team) is OUTSIDE their groups, so a
     * switch to the whole club is refused too. One rule in `lib/permit-group-scope.ts`, which the document route shares.
     */
    const teamOutsideGroups = async (...teamIds: (string | null | undefined)[]): Promise<Response | null> =>
      (await permitChangeOutsideGroups(ctx, orgId, teamIds)) ? refusal(403, 'permit_team_group', PERMIT_OUTSIDE_GROUPS_WORDS) : null;

    // -- add-permit: Add permit (create asks) ---------------------------------
    if (action === 'add-permit') {
      const read = readPermitBody(body.data, await facilities(), canMoney);
      if (!read.ok) return refusal(400, read.code, read.error);
      const outside = await teamOutsideGroups(read.draft.heldForTeamId);
      if (outside) return outside;
      const id = await save(null, read.draft, null);
      if (id instanceof Response) return id;
      // The one-time pointer to the switch in Settings (Scheduling simplicity pass, stage 2), spent only on the owner or an
      // admin (owner 2026-12-07), so it always carries its door.
      const told = await firstPermitPointer(orgId, ctx.user.id, ctx.role, id);
      return NextResponse.json({ success: true, id, clubTimePointer: told ? { canChange: true } : null });
    }

    // -- booked-that-day: the form's count under a date off, as it is picked (Club Tier Stage 13c) -------------
    // The form's own time, saved or not (Add permit has no id yet); the bookings already on the books that this time would
    // hold that day. Warns, never blocks: it writes nothing.
    if (action === 'booked-that-day') {
      const d = (body.data ?? {}) as { day?: unknown; startsOn?: unknown; endsOn?: unknown; blocks?: unknown };
      const day = typeof d.day === 'string' && isCalendarDate(d.day) ? d.day : null;
      if (!day || typeof d.startsOn !== 'string' || !isCalendarDate(d.startsOn) || typeof d.endsOn !== 'string' || !isCalendarDate(d.endsOn)) {
        return NextResponse.json({ bookings: null });
      }
      const places = await readClubPlaces(orgId);
      // The form's blocks as the save reads them; a half-filled block holds no time yet, and only the club's own venues and
      // facilities count (the bookings are the club's alone anyway: `orgId` scopes the pool).
      // A block naming only facilities the club no longer has holds nothing (an emptied list would read as "every facility").
      const blocks = readBlockDrafts(d.blocks).flatMap(b => {
        if (!blockFilled(b) || b.endTime <= b.startTime || !places.venueName.has(b.venueId)) return [];
        const facilityIds = b.facilityIds.filter(f => places.byVenue.get(b.venueId)?.includes(f));
        return b.facilityIds.length && !facilityIds.length ? [] : [toBlock({ ...b, facilityIds })];
      });
      const permitId = isUuid(body.id) ? body.id : null;
      const bookings = await readDayTaken(orgId, {
        today: tournamentToday(), nowMs: Date.now(), day, permitId, places,
        permit: { id: permitId ?? 'draft', startsOn: d.startsOn, endsOn: d.endsOn, blocks, datesOff: [] },
      });
      return NextResponse.json({ bookings });
    }

    const permit = await stored(body.id);
    if (!permit) return refusal(404, 'permit_not_found', W.permitGone);

    // -- update-permit: the whole record, autosaved ---------------------------
    if (action === 'update-permit') {
      const read = readPermitBody(body.data, await facilities(), canMoney);
      if (!read.ok) return refusal(400, read.code, read.error);
      const outside = await teamOutsideGroups(permit.heldForTeamId, read.draft.heldForTeamId);
      if (outside) return outside;
      // The fiscal year's money moves with the start: a new start in a closed year with money on it is refused below.
      const startMoved = read.draft.startsOn !== permit.startsOn && (permit.cost != null || permit.budgetLineId != null);
      if (startMoved) {
        const locked = refuseIfClosed(await fiscalSetting(), [permit.startsOn, read.draft.startsOn], { canMove: canMoney, kind: 'plan' });
        if (locked) return moveRefused(locked);
      }
      const id = await save(permit.id, read.draft, { cost: permit.cost, budgetLineId: permit.budgetLineId });
      if (id instanceof Response) return id;
      return NextResponse.json({ success: true, id });
    }

    // -- renew-permit: a copy a year on (Ask 2) --------------------------------
    if (action === 'renew-permit') {
      const outside = await teamOutsideGroups(permit.heldForTeamId);
      if (outside) return outside;
      // ⚖ The same blocks, facilities, prices and issuer, the dates a year on; NO reference, document, cost, budget line
      // or dates off (a holiday moves — recorded at build, plan §6 Ask 2). Opened for editing by the screen.
      const yearOn = (d: string) => addCalendarMonths(d, 12);
      const draft: PermitDraft = {
        name: renewedName(permit.name),
        issuerPayeeId: permit.issuerPayeeId,
        issuerName: permit.issuerName ?? '',
        reference: '',
        heldFor: permit.heldFor,
        heldForTeamId: permit.heldForTeamId,
        startsOn: yearOn(permit.startsOn),
        endsOn: yearOn(permit.endsOn),
        cost: '',
        budgetLineId: null,
        notes: '',
        blocks: permit.blocks.map((b, i) => ({
          key: `r${i}`, id: null, venueId: b.venueId, facilityIds: [...b.facilityIds], weekdays: [...b.weekdays],
          startTime: b.startTime, endTime: b.endTime,
        })),
        shares: { ...permit.shares },
        datesOff: [],
      };
      const payload = { ...permitPayload(draft), renewedFromId: permit.id };
      const { data: id, error } = await supabaseAdmin.rpc('org_permit_save', { p_org: orgId, p_permit: null, p_actor: ctx.user.id, p_data: payload });
      if (error) {
        const worded = floorRefusal(error);
        if (worded) return worded;
        throw error;
      }
      return NextResponse.json({ success: true, id: id as string, name: draft.name });
    }

    // -- delete-permit ------------------------------------------------------------
    if (action === 'delete-permit') {
      const outside = await teamOutsideGroups(permit.heldForTeamId);
      if (outside) return outside;
      // ⚖ Offered while nothing hands its time out (specimen 2) — a club schedule started from it or billed at its prices
      // (Club Tier Stage 11a) holds it; delete that schedule's link first. Its document goes with it.
      const handing = await schedulesHandingOut(orgId, permit.id);
      if (handing.length) {
        return refusal(409, 'permit_in_schedule', `${handing[0].name} hands out this permit’s time, so the permit can’t be deleted.`);
      }
      // ⚖ A closed year locks a permit's money: one that carries a cost or a budget line in the closed stretch stays —
      // deleting it would take that money out of a closed year (/review 10a). The database is the floor.
      const carriesMoney = permit.cost != null || permit.budgetLineId != null;
      const closed = () => (carriesMoney ? fiscalSetting().then(s => refuseIfClosed(s, [permit.startsOn], { canMove: canMoney, kind: 'plan' })) : null);
      const locked = await closed();
      if (locked) return moveRefused(locked);
      const { data: doc } = await supabaseAdmin.from('org_permits').select('document_path').eq('id', permit.id).eq('org_id', orgId).maybeSingle();
      const { error } = await supabaseAdmin.from('org_permits').delete().eq('id', permit.id).eq('org_id', orgId);
      if (error) {
        const raced = isClosedYearError(error) ? await closed() : null;
        if (raced) return moveRefused(raced);
        throw error;
      }
      if (doc?.document_path) {
        const { error: rmErr } = await supabaseAdmin.storage.from('org-permit-documents').remove([doc.document_path as string]);
        if (rmErr) console.error('[permits] the document stayed behind (the permit is deleted):', rmErr);
      }
      return NextResponse.json({ success: true });
    }

    return refusal(400, 'unsupported', 'Unsupported action.');
  } catch (err) {
    return captureAndJson(err, { error: 'We couldn’t save that just now. Try again.', code: 'save_failed' }, 500);
  }
}, { route: '/api/admin/org/permits' });
