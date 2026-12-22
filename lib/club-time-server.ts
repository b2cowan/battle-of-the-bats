import 'server-only';
/**
 * club-time-server.ts — THE ONE READ behind "whose time is it" (Scheduling simplicity pass, Session A; the rule is
 * `clubTimeAnswer` in `lib/club-time.ts`). Every live check and every save that may refuse asks here, so the answer before
 * the save and at it are the same one.
 *
 *   readClubTime         — per asked booking, the answer, named, with `refused` worked out from the club's switch and
 *                          whether the person booking is the club's owner or an admin. THROWS on a failed read.
 *   readClubTimeQuietly  — the same, saying nothing (an empty map) when the read fails: every live line.
 *   coachClubTimeRefusal — for a coach's save route: the refusal sentence, or null. Reads nothing more than the switch
 *                          while it is on (the default), so a club that never turns it off pays one small read per save.
 *   readClubTimeMarks    — the club calendar's "Not 15U AAA’s time", each booking with its own booker.
 *
 * Multi-tenant: every query is scoped by the club's `org_id`. Permits ride the Venue library's plans, as `checkClubPermits`.
 */
import { supabaseAdmin } from './supabase-admin';
import { effectiveOrgFactsForId } from './entitlement-grants';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { hasOrgVenueLibrary } from './plan-features';
import { addCalendarDays, orgDayKey, wallClockStringToUtc, zonedWallClockToUtc } from './timezone';
import { repEventBooking } from './venue-clash';
import { readPermitTimes } from './permit-lookup';
import { HOUSE_LEAGUE } from './club-schedule-holders';
import { clubTimeAnswer, refusesSave, type ClubTime, type ClubTimeAsk, type ClubTimeBooker, type GivenSlot } from './club-time';
import { clubTimeRefusalWords, coachNoun } from './club-time-words';
import type { VenueFacilities } from './permit-time';
import { getAcceptedMember } from './api-auth';
import { fieldsMemberOf } from './club-fields-server';
import { isScheduleBuilder } from './club-schedule-gate';
import { canReadVenueLibrary } from './venue-library';
import { writeOrgAuditFirst } from './org-audit';
import type { EntitlementOrg } from './module-entitlements';

/**
 * THE PERSON BOOKING, as this rule reads them: `exempt` — the club's owner or an admin, never refused (a coach's routes know
 * only the coaching seat, so this reads the club role itself); `readsPermits` — may open Permits (`canReadVenueLibrary`, the
 * one gate the Permits page and its API use), so their line carries the door to the permit (ask 3).
 */
export async function clubTimeSeat(org: EntitlementOrg & { id: string }, userId: string): Promise<{ exempt: boolean; readsPermits: boolean }> {
  const member = await getAcceptedMember(org.id, userId);
  if (!member) return { exempt: false, readsPermits: false };
  // ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): the Fields and permits holder is a schedule builder, so is exempt
  // from the club-time limit as owner and admin are. The stored row is read here, so the holder's level limit is read too.
  const seat = await fieldsMemberOf(org.id, userId, { role: member.role as string, capabilities: (member.capabilities as Record<string, boolean> | null) ?? null });
  return { exempt: isScheduleBuilder(seat), readsPermits: canReadVenueLibrary(seat, org) };
}

/** The longest a slot runs (the table's CHECK: within 24 hours of its start). */
const SLOT_MAX_MS = 86_400_000;

type SlotRow = {
  id: string; org_venue_id: string; facility_id: string | null; starts_at: string; ends_at: string;
  club_schedules: { state: string; league_season_id: string | null } | null;
  club_schedule_slot_teams: { team_id: string }[] | null;
  club_schedule_slot_programs: { program: string } | { program: string }[] | null;
};

/** Is the club's switch on? (`organizations.is_club_time_open`, mig 613: on = told, the default.) A failed read THROWS. */
export async function clubTimeOpen(orgId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('organizations').select('is_club_time_open').eq('id', orgId).maybeSingle();
  if (error) throw error;
  return (data as { is_club_time_open?: boolean } | null)?.is_club_time_open !== false;
}

/** Does the club hold a permit? (Permits & venues › Setup shows only then: Club seats Stage 2C, ruling 9.) A failed read THROWS. */
export async function clubHoldsPermit(orgId: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin.from('org_permits').select('id', { count: 'exact', head: true }).eq('org_id', orgId);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/** The audit line that says the club has been told about its switch (stage 2's one-time pointer). */
const POINTER_ACTION = 'club_time_pointer_shown';

/**
 * THE ONE-TIME POINTER on a permit add (stage 2; hub tab 6: "it shows once per club and never again"). True only when the
 * person adding can change the switch (the owner or an admin; owner 2026-12-07: the pointer is spent only on someone who can
 * act on it, so a first permit added by anyone else leaves it for the next owner's or admin's add), the switch is on (the
 * sentence says coaches are told, which is only true then), and the club has never been told before: a permit deleted and
 * added again does not say it twice. Telling is an audit line of its own (`club_time_pointer_shown`), written here, so no
 * column is spent on a notice. Never throws: a failed read just says nothing.
 */
export async function firstPermitPointer(orgId: string, userId: string, role: string | null | undefined, permitId: string): Promise<boolean> {
  // ⚖ Club seats Stage 3, ruling 13: the switch is a club setting, so only the owner or an admin can act on the pointer (the
  // Fields and permits holder, a schedule builder, is not told: it is spent only on someone who can change the switch).
  if (role !== 'owner' && role !== 'admin') return false;
  try {
    const told = await supabaseAdmin.from('org_audit_log').select('id').eq('org_id', orgId).eq('action', POINTER_ACTION).limit(1);
    if (told.error || told.data?.length) return false;
    if (!(await clubTimeOpen(orgId))) return false;
    return await writeOrgAuditFirst(orgId, userId, permitId, POINTER_ACTION, {});
  } catch {
    return false;
  }
}

/** [fromMs, toMs) widened to midnight of the club day each end falls on (the next midnight at the far end). */
function wholeClubDays(fromMs: number, toMs: number): [number, number] {
  const firstDay = orgDayKey(new Date(fromMs).toISOString());
  const lastDay = orgDayKey(new Date(Math.max(fromMs, toMs - 1)).toISOString());
  const from = Date.parse(zonedWallClockToUtc(firstDay, '00:00') ?? '');
  const to = Date.parse(zonedWallClockToUtc(addCalendarDays(lastDay, 1), '00:00') ?? '');
  return [Number.isFinite(from) ? Math.min(from, fromMs) : fromMs, Number.isFinite(to) ? Math.max(to, toMs) : toMs];
}

/** The live slots of final schedules at these venues meeting [fromMs, toMs), with their holders. Also Add Game's own-time read
 *  (`readOwnTime`, Scheduling simplicity pass Session B): one statement of "the time the club gave". */
export async function readGivenSlots(orgId: string, venueIds: readonly string[], fromMs: number, toMs: number): Promise<GivenSlot[]> {
  const rows = await fetchAll<SlotRow>((a, b) => supabaseAdmin.from('club_schedule_slots')
    .select('id, org_venue_id, facility_id, starts_at, ends_at, club_schedules!inner(state, league_season_id), club_schedule_slot_teams(team_id), club_schedule_slot_programs(program)')
    .eq('org_id', orgId).is('removed_at', null).eq('club_schedules.state', 'final').in('org_venue_id', [...venueIds])
    .gt('starts_at', new Date(fromMs - SLOT_MAX_MS).toISOString())
    .lt('starts_at', new Date(toMs).toISOString()).gt('ends_at', new Date(fromMs).toISOString())
    .order('id').range(a, b));
  const leagueIds = rows.filter(r => {
    const p = r.club_schedule_slot_programs;
    return (Array.isArray(p) ? p[0]?.program : p?.program) === HOUSE_LEAGUE;
  }).map(r => r.id);
  const uses = leagueIds.length
    ? await fetchAllIn<{ slot_id: string; season_id: string }>(leagueIds, (c, a, b) => supabaseAdmin.from('league_slot_uses')
      .select('slot_id, season_id').eq('org_id', orgId).in('slot_id', c).order('slot_id').range(a, b))
    : [];
  const usedBy = new Map(uses.map(u => [u.slot_id, u.season_id]));
  const league = new Set(leagueIds);
  return rows.filter(r => r.club_schedules).map(r => ({
    id: r.id, venueId: r.org_venue_id, facilityId: r.facility_id,
    startMs: Date.parse(r.starts_at), endMs: Date.parse(r.ends_at),
    teamIds: (r.club_schedule_slot_teams ?? []).map(t => t.team_id),
    houseLeague: league.has(r.id),
    seasonId: r.club_schedules!.league_season_id,
    usedBySeasonId: usedBy.get(r.id) ?? null,
  }));
}

/**
 * What every read here starts from: the asks that are placed, their venues and span, and the club's permit times there —
 * null when there is nothing to answer (no placed ask, no Venue library on the plan, no permit at those venues). The plan
 * is checked here so no reader can miss it (as `checkClubPermits`).
 */
async function permitContext<A extends ClubTimeAsk>(orgId: string, asks: readonly A[]) {
  const placed = asks.filter(a => a.venueId && Number.isFinite(a.startMs) && Number.isFinite(a.endMs) && a.endMs > a.startMs);
  if (!placed.length) return null;
  const venueIds = [...new Set(placed.map(a => a.venueId!))];
  const fromMs = Math.min(...placed.map(a => a.startMs));
  const toMs = Math.max(...placed.map(a => a.endMs));
  const [plan, times] = await Promise.all([
    effectiveOrgFactsForId(orgId),
    readPermitTimes(orgId, {
      venueIds,
      fromDay: addCalendarDays(orgDayKey(new Date(fromMs).toISOString()), -1),
      toDay: addCalendarDays(orgDayKey(new Date(toMs).toISOString()), 1),
    }),
  ]);
  if (!hasOrgVenueLibrary(plan?.planId ?? null) || !times.permits.length) return null;
  return { placed, venueIds, fromMs, toMs, times };
}

/**
 * THE ANSWER for each asked booking, named, keyed by `ask.key`. Only bookings with something to say are in the map (`none` is
 * absent). `exempt`: the person booking is the club's owner or an admin (never refused). `open`: the switch, when the caller
 * has already read it. THROWS on a failed read.
 */
export async function readClubTime(
  orgId: string,
  booker: ClubTimeBooker,
  asks: readonly ClubTimeAsk[],
  opts: { exempt: boolean; open?: boolean },
): Promise<Map<string, ClubTime>> {
  const out = new Map<string, ClubTime>();
  const ctx = await permitContext(orgId, asks);
  if (!ctx) return out;
  const { placed, venueIds, fromMs, toMs, times } = ctx;
  // The slots and the switch only matter where some booking sits inside the club's hours, which only a booker can ask.
  const [slots, open] = booker
    ? await Promise.all([
        // The whole club day(s) of the asks, not just their hours: the refusal offers the booker's own time THAT DAY (A3),
        // and a 9:30 stretch is never read for an 8:00–9:30 ask otherwise (/design 2026-12-07 found no offer at 8:00).
        readGivenSlots(orgId, venueIds, ...wholeClubDays(fromMs, toMs)),
        opts.exempt ? Promise.resolve(true) : opts.open !== undefined ? Promise.resolve(opts.open) : clubTimeOpen(orgId),
      ])
    : [[] as GivenSlot[], true];
  const answers = placed.map(a => ({ a, t: clubTimeAnswer(a, times.permits, times.venueFacilities as VenueFacilities, slots, booker) }));
  const teamIds = [...new Set(answers.flatMap(({ t }) => t.kind === 'not_given' ? t.givenTo.flatMap(g => g.kind === 'team' ? [g.teamId] : []) : []))];
  const teamName = new Map<string, string>();
  if (teamIds.length) {
    const teams = await fetchAllIn<{ id: string; name: string }>(teamIds, (c, a, b) => supabaseAdmin.from('rep_teams')
      .select('id, name').eq('org_id', orgId).in('id', c).order('id').range(a, b));
    for (const t of teams) teamName.set(t.id, t.name);
  }
  for (const { a, t } of answers) {
    if (t.kind === 'none') continue;
    const named = {
      placeName: (a.facilityId && times.facilityName.get(a.facilityId)) || times.venueName.get(a.venueId!) || '',
      onField: !!(a.facilityId && times.facilityName.get(a.facilityId)),
    };
    out.set(a.key, t.kind === 'not_given'
      ? {
          ...t, ...named,
          refused: !open && !opts.exempt,
          givenToNames: t.givenTo.flatMap(g => g.kind === 'team' ? [teamName.get(g.teamId) ?? ''] : ['House league']).filter(Boolean),
        }
      : { ...t, ...named });
  }
  return out;
}

/**
 * THE CLUB CALENDAR'S MARK (Scheduling simplicity pass, Session A, ruling 11; ask 9's second choice): which of these
 * bookings sit on the club's time that was NOT given to the one who booked it — each with its own booker (a team, or house
 * league's season). One read of the permits and the given slots for them all. The answer is the permit the time is under
 * (its door), by the booking's key. Only `not_given` is returned: a date off is stage 5's mark.
 * Never throws: a calendar is never failed over a mark.
 */
export async function readClubTimeMarks(
  orgId: string,
  items: readonly (ClubTimeAsk & { booker: NonNullable<ClubTimeBooker> })[],
): Promise<Map<string, { permitId: string | null }>> {
  const out = new Map<string, { permitId: string | null }>();
  try {
    const ctx = await permitContext(orgId, items);
    if (!ctx) return out;
    const { placed, venueIds, fromMs, toMs, times } = ctx;
    const slots = await readGivenSlots(orgId, venueIds, fromMs, toMs);
    for (const a of placed) {
      const t = clubTimeAnswer(a, times.permits, times.venueFacilities as VenueFacilities, slots, a.booker);
      if (t.kind === 'not_given') out.set(a.key, { permitId: t.permitId });
    }
  } catch (e) {
    console.error('[club-time] the calendar marks could not be read (none shown):', e);
    out.clear();
  }
  return out;
}

/** The same answer where a failed read must say NOTHING (every live line): the failure is logged. */
export async function readClubTimeQuietly(
  orgId: string, booker: ClubTimeBooker, asks: readonly ClubTimeAsk[], opts: { exempt: boolean },
): Promise<Map<string, ClubTime>> {
  try {
    return await readClubTime(orgId, booker, asks, opts);
  } catch (e) {
    console.error('[club-time] the read failed (said nothing):', e);
    return new Map();
  }
}

/**
 * ⚖ A COACH'S SAVE ON THE CLUB'S TIME (Scheduling simplicity pass, Session A, rulings 3 and 5; rep asks 3, 4 and 8): the
 * games, practices and tryout days a coach writes. Before the write, the refusal sentence when the club's switch is off and
 * a date is the club's time not given to this team; null otherwise (and always null for the club's owner or an admin, a
 * place that isn't the club's, or no start). Each date is built by the clash rule's own constructor, so a missing end is
 * the same booking length here as in the live line. The save route answers 409 `club_time` with it.
 */
export async function coachClubTimeRefusal(p: {
  org: EntitlementOrg & { id: string };
  userId: string;
  team: { id: string; name: string; sport: string | null | undefined };
  eventType: string;
  venueId: string | null | undefined;
  facilityId: string | null | undefined;
  /** UTC instants or the club's wall clocks ("2026-11-03T18:00"). */
  occurrences: readonly { startsAt: string | null | undefined; endsAt?: string | null }[];
  mode: 'add' | 'save';
  /** What a caller asking many times (the import) has already read: the switch, and the seat. */
  known?: { open?: boolean; seat?: { exempt: boolean } };
}): Promise<string | null> {
  if (!p.venueId || !p.occurrences.length) return null;
  // The switch first: on (the default), nothing more is read.
  if (p.known?.open ?? await clubTimeOpen(p.org.id)) return null;
  const asks = p.occurrences.flatMap((o, i) => {
    const row = {
      id: `saving-${i}`, team_id: p.team.id, status: 'scheduled',
      starts_at: wallClockStringToUtc(o.startsAt ?? null), ends_at: o.endsAt ? wallClockStringToUtc(o.endsAt) : null,
      org_venue_id: p.venueId, org_venue_facility_id: p.facilityId ?? null,
    };
    const b = repEventBooking({ ...row, event_type: p.eventType }, { team: p.team.name })
      ?? repEventBooking({ ...row, event_type: 'practice' }, { team: p.team.name });
    return b ? [b] : [];
  });
  if (!asks.length) return null;
  const seat = p.known?.seat ?? await clubTimeSeat(p.org, p.userId);
  if (seat.exempt) return null;
  const noun = coachNoun(p.eventType);
  const answers = await readClubTime(p.org.id, { kind: 'team', teamId: p.team.id }, asks, { exempt: false, open: false });
  const refused = asks.map(a => answers.get(a.key)).filter((t): t is ClubTime => refusesSave(t));
  return refused.length
    ? clubTimeRefusalWords(refused, asks.length, { sport: p.team.sport, booker: p.team.name, noun, nounPlural: `${noun}s`, mode: p.mode })
    : null;
}

/**
 * The dates a coach's series edit reaches, with the times it would give them — read BEFORE the write, the same rows and the
 * same arithmetic as `updateRepTeamEventSeries` (each date keeps its own club day; a new clock applies to it), so the
 * refusal is asked of what the save would write. Only dates still to come and not cancelled are returned: a past or
 * cancelled date books nothing, so it never refuses an edit (/review 2026-12-07). Read within the team.
 */
export async function seriesEditDates(p: {
  teamId: string; anchorId: string; scope: 'all' | 'remaining'; fromStartsAt: string | null; startTime: string | null; endTime: string | null;
}): Promise<{ startsAt: string; endsAt: string | null; moved: boolean }[]> {
  let q = supabaseAdmin.from('rep_team_events').select('id, starts_at, ends_at, status')
    .eq('team_id', p.teamId)
    .or(`id.eq.${p.anchorId},recurrence_parent_id.eq.${p.anchorId}`);
  if (p.scope === 'remaining' && p.fromStartsAt) q = q.gte('starts_at', p.fromStartsAt);
  const { data, error } = await q;
  if (error) throw error;
  const now = Date.now();
  return ((data ?? []) as { starts_at: string; ends_at: string | null; status: string | null }[])
    .filter(r => r.status !== 'cancelled' && Date.parse(r.starts_at) >= now)
    .map(r => {
    const day = orgDayKey(r.starts_at);
    const startsAt = (p.startTime && zonedWallClockToUtc(day, p.startTime)) || r.starts_at;
    const endsAt = (p.endTime && zonedWallClockToUtc(day, p.endTime)) || r.ends_at;
    const at = (v: string | null) => (v ? Date.parse(v) : null);
    return { startsAt, endsAt, moved: at(startsAt) !== at(r.starts_at) || at(endsAt) !== at(r.ends_at) };
  });
}
