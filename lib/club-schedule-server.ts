import 'server-only';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from './supabase-admin';
import { OWN_TIME_WORDS } from './league-own-time';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { getAuthContextWithRole, unauthorized, type AuthContextWithRole } from './api-auth';
import { canMoveClubMoney, canOpenModule } from './member-access';
import { hasModuleEntitlement } from './module-entitlements';
import { clubSchedulerOn, isScheduleBuilder } from './club-schedule-gate';
import { holdsFieldsByGrant } from './club-switches';
import { resolvePersonNamer } from './db';
import { liveSeasonOf } from './season-live';
import { isUuid } from './utils';
import { addCalendarDays, isCalendarDate, tournamentToday, utcToZonedInputs } from './timezone';
import { readClubPlaces, readPermitTimes, type ClubPlaces } from './permit-lookup';
import { facilityListWords } from './permit-words';
import { readClubBookings } from './venue-clash-lookup';
import { readAmount } from './club-bill-split';
import { byFirstHeld, clock, fieldPrices, overlappingBlocks, shareOf, type DateOff, type PlaceUnit } from './permit-time';
import { permitPlaces, rowOffItsPermit, savedPermitPlaces } from './club-schedule-permit-rows';
import {
  clubTeamAge, cutSlots, draftsOn, gameDaysOf, heldSlots, measuredTargets, slotPlaceStart, seatCounts, seatSlots, shareTargets, slotKeyOf, slotWeight, teamResults, teamSlotSizes, teamTwice,
  type DraftHold, type EngineInput, type EngineTeam, type PoolBooking, type ScheduleBlock, type ScheduleTime, type Slot, type TeamBooking, type TeamResult,
  type WeightOf,
} from './club-schedule-engine';
import { readScheduleSettings, defaultSettings, isClock, ruleMembers, sharingPools, slotRoom, type ScheduleSettings, type SettingsRefusal } from './club-schedule-settings';
import {
  closingRow, DEFAULT_PRICE_MODE, hourOfScale, paymentPeriods, PRICE_MODES, priceTheBill, pricedMinutes, pricedMinutesByPermit, teamInstallments,
  type BillSlot, type ClosingRow, type Installment, type PaymentPeriod, type KeptRates, type PaymentPlan, type PriceMode, type PricedBill,
} from './club-schedule-bill';
import { PART_WORDS, SCHEDULE_REFUSALS as R, SCHEDULE_SCREEN_WORDS, houseLeagueUse } from './club-schedule-words';
import { familyClashes, partLabelFor, type FamilyMember, type FamilySlot, type PartRead } from './club-schedule-family';
import { partIsGone } from './club-schedule-family-send';
import { clubDay, keptHandBacks, waitingAsksOfSchedule, type KeptHandBack } from './club-hand-back-reads';
import { scheduleMoney, type ScheduleMoney } from './club-money-reads';
import { HOLDER_EMBEDS, HOUSE_LEAGUE, eventHolder, eventIdOf, holdersOf, isEventHolder, isProgramHolder, keptAsStored, storedHolders, teamsOnly, type EventEmbed, type ProgramEmbed } from './club-schedule-holders';
import { readEventNames, readGivableEvents } from './club-events-server';
import { eventTime } from './club-events';
import { opensEvents } from './club-events-place';
import { sameTimeRefusal } from './club-schedule-same-time';
import { readScheduleSlotsIn } from './club-schedule-others-server';
import { engineSlotOf, leagueKeptSlots, outsideKeys, pinnedSlots, slotsWithPinned, timeKeeping, type KeepChange, type Keeping } from './club-schedule-keep';
import { isLegalMask, maskOf, maskProp, partsOverlap, sortMasks, STORABLE_MASKS, WHOLE, type FieldSections } from './field-parts';
import { readTeamPlacesByIds } from './team-order-server';
import type { TeamPlace } from './team-order';
import type { AgeOrg } from './team-age-group-server';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE CLUB SCHEDULER, SERVER SIDE (Club Tier Stage 11a, part A — plan CLUB_PERMITS_AND_SCHEDULER_PLAN.md §5.3–§5.9; mig
 * 326). The gate every scheduler route asks, the reads (a schedule whole, the list, New schedule's inputs), the engine's
 * inputs from the database, the page's view, and the two writers that save a schedule (`club_schedule_save`,
 * `club_schedule_edit_slots`). The sends, Finalize, Send the changes and the coach's side are their own modules
 * (`lib/club-schedule-send.ts`, `lib/club-schedule-coach.ts`).
 *
 * ⚖ WHO (Stage 11 Ask 3): the club's OWNER or an ADMIN builds, adjusts, bills and sends — for any team (an admin is never
 * limited to groups: `GROUP_UNSCOPED_ROLES`). A head coach reads only their own team's slots, bill and replies, through
 * the coach's routes. A bill is money: adding one, and finalizing a schedule that carries one, also asks the club's one
 * money rule (`canMoveClubMoney`).
 * ⚖ HOUSE LEAGUE (Stage 11b, 9d2·15): the owner or an admin gives time to House league AS A WHOLE — one holder beside the
 * teams (`HOUSE_LEAGUE`, lib/club-schedule-holders.ts), never a division, never billed (11b·A), never sharing a slot
 * (11b·B). It is offered when the club has house league (its plan or a section), whether or not this member opens it: an
 * admin builds for any program (Ask 3). The league admin divides it from the house-league season (lib/league-time-server.ts).
 * ⚖ THE PLAN (Stage 11 Ask 6): `club_scheduler` — League Plus and both Club bands, checked HERE on the server.
 * ⚖ NOTHING TO SCHEDULE: a club with no running rep team and no house league has nothing to hand time to. The list
 * answers `nothingToSchedule` (the screens hide the door); every write refuses in words. Since 11b a League Plus club
 * schedules house league.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const MAX_SLOTS = 6000;

export function refusal(status: number, code: string, error: string, extra: object = {}): Response {
  return NextResponse.json({ error, code, ...extra }, { status });
}

/** A check's refusal in words (`{ ok: false, code, error }`) — the settings reader's shape, used by every reader here. */
export type Refused = SettingsRefusal;
const no = (code: string, error: string): Refused => ({ ok: false, code, error });

export interface SchedulerCtx {
  ctx: AuthContextWithRole;
  /** Holds the club's Accounting: may add a bill and finalize one that carries it. */
  canMoney: boolean;
  /** Something to hand time to: rep teams this member can open, or house league (Stage 11b). */
  canSchedule: boolean;
  /** The club runs house league (its plan or a section, and a season not finished): House league is offered
   *  as a holder (Stage 11b). */
  houseLeague: boolean;
  /** The club's plan carries house league (running or not): the nothing-to-schedule sentence names it (S1·5, W18), and the
   *  Schedules list says what a schedule is for the club it reads to. */
  leaguePlan: boolean;
  /** This member opens Rep Teams: the rep teams are offered, and a schedule that hands them time is theirs to change
   *  (/review 2026-10-27 — house league opening the door must not open the rep teams to a member the owner kept out). */
  repTeams: boolean;
  /** This member opens Events (Board Ready Stage 5 Part 2, ruling 4): Give it to offers the club's events on a slot's day at
   *  its venue, and an event's slot names it with a door into Events. Held with Events (lib/events-open.ts). */
  events: boolean;
}

/** A house-league season that isn't finished: something of house league's to hand time to (the rep teams' "running
 *  season", Ask 15). One read. */
export async function houseLeagueRuns(orgId: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin.from('league_seasons').select('id', { count: 'exact', head: true })
    .eq('org_id', orgId).not('status', 'in', '("completed","archived")');
  if (error) throw error;
  return (count ?? 0) > 0;
}

/** A schedule that hands time to rep teams (its ticked teams or its slots), refused to a member who can't open Rep Teams
 *  (the plan dropped them, or the owner kept this member out) — in words, never a 500. Null when theirs to change. */
export function repTeamsRefusal(s: SchedulerCtx, loaded: LoadedSchedule): Response | null {
  if (s.repTeams) return null;
  return touchesRepTeams(loaded) ? refusal(403, 'rep_teams_closed', R.repTeamsClosed) : null;
}

/** A house league season a schedule is the own time of (S6·10): its id and name, for the mark and the door. */
export interface OwnSeason { id: string; name: string }

/** The seasons these schedules are the own time of, by id. A failed read throws (never a mark silently dropped). */
export async function ownSeasons(orgId: string, seasonIds: readonly string[]): Promise<Map<string, OwnSeason>> {
  if (!seasonIds.length) return new Map();
  const rows = await fetchAllIn<OwnSeason>([...new Set(seasonIds)], (c, a, b) => supabaseAdmin
    .from('league_seasons').select('id, name').eq('org_id', orgId).in('id', c).order('id').range(a, b));
  return new Map(rows.map(x => [x.id, { id: x.id, name: x.name }]));
}

/**
 * S6·10 (owner 2026-11-30): a house league season's own time is read in the club's Schedules and changed ONLY in that
 * season's House league's time — so S6·3 always holds (the club's Send the changes would postpone a published game and
 * delete a draft one). Every club-side write refuses it, in words. Never put this in `sendSchedule`: House league's time
 * adds and changes own time through it (lib/league-own-time-server.ts).
 */
export async function seasonOwnRefusal(orgId: string, loaded: LoadedSchedule): Promise<Response | null> {
  const seasonId = loaded.row.league_season_id;
  if (!seasonId) return null;
  const season = (await ownSeasons(orgId, [seasonId])).get(seasonId);
  return refusal(409, 'season_own', OWN_TIME_WORDS.schedulesReadOnly(season?.name ?? 'a house league season'));
}

/** The same door for what covers a schedule AND its added time at once (Coach trades, Session 4D /review): each part holds
 *  its own teams, so each is asked — one taken off too, whose trades are still listed. `partIds`: the family without the
 *  schedule itself. A member who opens Rep Teams reads nothing. */
export async function familyRepTeamsRefusal(s: SchedulerCtx, parent: LoadedSchedule, partIds: readonly string[]): Promise<Response | null> {
  if (s.repTeams) return null;
  const parts = await Promise.all(partIds.map(id => loadSchedule(s.ctx.org.id, id)));
  for (const x of [parent, ...parts]) {
    const closed = x ? repTeamsRefusal(s, x) : null;
    if (closed) return closed;
  }
  return null;
}

/** Whether a schedule hands time to rep teams (its ticked teams or its slots) — an added part is its own schedule with its own
 *  teams, so the family's reads and sends ask it of each part, not only of the schedule they started from. */
export const touchesRepTeams = (loaded: LoadedSchedule) =>
  teamsOnly(loaded.settings.teamIds).length > 0 || loaded.slots.some(x => teamsOnly(x.teamIds).length > 0);

/** THE GATE: signed in, the plan carries the scheduler, an owner or an admin. `write` also needs something to hand time
 *  to: rep teams, or house league. */
export async function resolveScheduler(req: Request, opts: { write?: boolean } = {}): Promise<{ error: Response } | SchedulerCtx> {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() };
  // The one rule (lib/club-schedule-gate.ts), each half refused in its own words.
  if (!clubSchedulerOn(ctx.org.planId)) return { error: refusal(403, 'plan_lacks_scheduler', R.plan) };
  // ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): the builder is the owner, an admin or the Fields and permits holder. This is
  // `getAuthContextWithRole`'s context, so a limited member's capabilities already read the switch Off (inert).
  if (!isScheduleBuilder(ctx)) return { error: refusal(403, 'not_a_builder', R.who) };
  // The holder BY GRANT opens every program the plan carries (as in the Calendar), so a schedule of rep teams is theirs without a
  // Rep teams key of their own — else their Schedules row would open onto `rep_teams_closed`.
  const repTeams = hasModuleEntitlement(ctx.org, 'module_rep_teams')
    && (canOpenModule(ctx, ctx.org, 'module_rep_teams') || holdsFieldsByGrant(ctx));
  const leaguePlan = hasModuleEntitlement(ctx.org, 'module_house_league');
  const houseLeague = leaguePlan && await houseLeagueRuns(ctx.org.id);
  const canSchedule = repTeams || houseLeague;
  if (opts.write && !canSchedule) {
    return { error: refusal(409, 'nothing_to_schedule', leaguePlan ? R.nothingToScheduleLeague : R.nothingToSchedule) };
  }
  return { ctx, canMoney: canMoveClubMoney(ctx, ctx.org), canSchedule, houseLeague, leaguePlan, repTeams, events: opensEvents(ctx, ctx.org) };
}

/** A database refusal (the floor: mig 326's raises) said in words, never a 500. Null when it isn't one of ours. */
export function floorRefusal(e: unknown): Response | null {
  const msg = (e as { message?: string } | null)?.message ?? '';
  const twice = /\bteam_twice: (.+?) holds two slots at once/.exec(msg);
  if (twice) return refusal(409, 'team_twice', R.teamTwice(twice[1]));
  const full = /\bslot_full: a slot holds (\d+)/.exec(msg);
  if (full) return refusal(409, 'slot_full', R.slotFull(Number(full[1])));
  if (/\bslot_place\b|\bblock_venue\b|\bblock_facility\b/.test(msg)) return refusal(409, 'place_gone', R.placeGone);
  if (/\bslot_team\b/.test(msg)) return refusal(409, 'team_gone', R.teamGone);
  if (/\bslot_both\b/.test(msg)) return refusal(409, 'slot_both', R.slotBoth);
  // Give it to › Club events (mig 562): the event isn't at this slot's place on its day, is cancelled, or the slot is gone.
  if (/\bevent_fit\b|\bevent_cancelled\b|\bevent_owner\b|\bslot_removed\b/.test(msg)) return refusal(409, 'event_not_here', R.eventNotHere);
  if (/\bchanged:/.test(msg)) return refusal(409, 'changed', R.changed);
  // A field's part its split doesn't offer, a part on a permit's block, or one ground named twice in a row (mig 541).
  if (/\bpart_illegal\b|\bpart_on_permit\b|\bpart_overlap\b/.test(msg)) return refusal(409, 'part_gone', R.partGone);
  const code = (e as { code?: string } | null)?.code;
  // Two saves racing on one family (mig 491's part-label unique): the same part label the same day. Someone else's save
  // got there first — the schedule "changed since you opened it" (a reload shows it), never a 500.
  if (code === '23505' && /club_schedules_part_label_once/.test(msg)) return refusal(409, 'changed', R.changed);
  // The place floor (mig 541, an EXCLUSION constraint since the equal-start unique went): two live slots of one family
  // on overlapping ground at overlapping times. It raises 23P01, never 23505; the same "changed" answer.
  if (code === '23P01' && /club_schedule_slots_family_place_overlap/.test(msg)) return refusal(409, 'changed', R.changed);
  if (code === '23514' || code === '22003' || code === '22P02' || code === '23502') return refusal(400, 'schedule_value', R.scheduleValue);
  return null;
}

/** A step's coded answer (`{ ok: false, code }`) said in words. A code this doesn't know is a server fault, never "it
 *  changed" (a reload wouldn't help). */
export function stepRefusal(r: { code?: string; teamId?: string; left?: number; version?: number }, teamName: (id: string) => string): Response {
  switch (r.code) {
    case 'not_found': return refusal(404, 'not_found', R.notFound);
    case 'changed': return refusal(409, 'changed', R.changed, { version: r.version });
    case 'already_final': return refusal(409, 'already_final', R.alreadyFinal);
    case 'not_final': return refusal(409, 'not_final', R.notFinal);
    case 'just_sent': return refusal(409, 'just_sent', R.justSent);
    // A final schedule's first bill, made later (mig 481): what its one step refuses.
    case 'already_billed': return refusal(409, 'already_billed', R.billAlready);
    case 'changes_waiting': return refusal(409, 'changes_waiting', R.billChangesWaiting);
    case 'asks_waiting': return refusal(409, 'asks_waiting', R.billAsksWaiting);
    case 'season_closed': return refusal(409, 'season_closed', R.seasonClosed(r.teamId ? teamName(r.teamId) : 'A team'), { teamId: r.teamId });
    case 'year_closed': return refusal(409, 'year_closed', R.billYearClosed);
    case 'over_line': return refusal(409, 'over_line', R.overLine(Number(r.left ?? 0)), { left: r.left });
    case 'line_not_found': return refusal(409, 'line_not_found', R.lineGone);
    case 'not_a_cost_line': return refusal(409, 'not_a_cost_line', R.notACostLine);
    case 'slot_not_found': return refusal(409, 'changed', R.changed);
    default:
      console.error('[club-schedule] a step answered a code nothing says:', r.code);
      return refusal(500, r.code ?? 'refused', R.notSaved);
  }
}

// ── The club's teams, as the scheduler reads them ────────────────────────────────────────────────

export interface ClubTeam extends EngineTeam {
  groupName: string | null;
  /** The team's colour (`rep_teams.color`) — its edge on the grid and its swatch in a list (R4). Null: the page's own. */
  color: string | null;
  groupOrder: number;
  /** The team's RUNNING season (Ask 15: a slot lands there; a team without one can't take one). House league's is its own
   *  id: it always runs (its league admins put the time on a season). */
  season: { id: string; name: string } | null;
  /** House league as a whole (Stage 11b) — a program, not a team. */
  program?: typeof HOUSE_LEAGUE;
}

/** House league as the scheduler reads it (Stage 11b): one holder, after every team. */
export const HOUSE_LEAGUE_HOLDER: ClubTeam = {
  id: HOUSE_LEAGUE, name: 'House league', groupId: null, groupName: null, color: null, groupOrder: Number.MAX_SAFE_INTEGER,
  age: null, many: true, season: { id: HOUSE_LEAGUE, name: 'House league' }, program: HOUSE_LEAGUE,
};

/** Every unarchived rep team of the club with its group and its running season — in the club's group order, then "Not in
 *  a group", each by name; then House league when `houseLeague` (Stage 11b). One read of each table. */
export async function readClubTeams(orgId: string, opts: { houseLeague?: boolean; repTeams?: boolean } = {}): Promise<ClubTeam[]> {
  // A member who can't open Rep Teams is offered none (/review 2026-10-27); house league alone, when it runs.
  if (opts.repTeams === false) return opts.houseLeague ? [{ ...HOUSE_LEAGUE_HOLDER }] : [];
  const [teams, groups, seasons] = await Promise.all([
    fetchAll<{ id: string; name: string; group_id: string | null; color: string | null }>((a, b) => supabaseAdmin.from('rep_teams')
      .select('id, name, group_id, color').eq('org_id', orgId).eq('is_archived', false).order('id').range(a, b)),
    fetchAll<{ id: string; name: string; display_order: number | null }>((a, b) => supabaseAdmin.from('rep_team_groups')
      .select('id, name, display_order').eq('org_id', orgId).order('id').range(a, b)),
    // The live season's birth years order the teams by age (Team Structure Stage 1): never the team's name.
    fetchAll<{ id: string; team_id: string; name: string; status: string; created_at: string; born_from_year: number | null; born_to_year: number | null }>((a, b) => supabaseAdmin.from('rep_program_years')
      .select('id, team_id, name, status, created_at, born_from_year, born_to_year').eq('org_id', orgId).in('status', ['draft', 'active']).order('id').range(a, b)),
  ]);
  const group = new Map(groups.map(g => [g.id, g]));
  const thisYear = new Date().getFullYear();
  const out = teams.map((t): ClubTeam => {
    const live = liveSeasonOf(seasons.filter(s => s.team_id === t.id).map(s => ({ ...s, createdAt: s.created_at })));
    const g = t.group_id ? group.get(t.group_id) : undefined;
    return {
      id: t.id, name: t.name, groupId: g ? g.id : null, groupName: g?.name ?? null, color: t.color ?? null,
      groupOrder: g ? g.display_order ?? 0 : Number.MAX_SAFE_INTEGER, age: live ? clubTeamAge({ from: live.born_from_year, to: live.born_to_year }, thisYear) : null,
      season: live ? { id: live.id, name: live.name } : null,
    };
  });
  out.sort((a, b) => a.groupOrder - b.groupOrder || (a.groupName ?? '').localeCompare(b.groupName ?? '')
    || a.name.localeCompare(b.name, 'en-CA', { numeric: true }));
  return opts.houseLeague ? [...out, { ...HOUSE_LEAGUE_HOLDER }] : out;
}

// ── A schedule, read whole ───────────────────────────────────────────────────────────────────────

export interface ScheduleRow {
  id: string; org_id: string; name: string; state: 'draft' | 'in_review' | 'final'; starts_on: string; ends_on: string;
  settings: unknown; version: number; started_from_permit_id: string | null; started_from_schedule_id: string | null;
  reply_by: string | null; sent_at: string | null; sent_by: string | null; finalized_at: string | null; finalized_by: string | null;
  changed_since_sent: boolean; bill_line_id: string | null; bill_permit_id: string | null; bill_amount: number | string | null;
  bill_plan: PaymentPlan | null; bill_first_due: string | null; bill_dates: string[] | null; bill_scale: number | string | null;
  /** How the bill prices time on more than one price (mig 489). */
  bill_price_mode: PriceMode;
  allocation_id: string | null; created_by: string | null; updated_by: string | null; created_at: string; updated_at: string;
  /** Set = an added PART of that schedule (mig 491, Phase 8): its own time, teams and bill, shown on the parent's page. */
  part_of_schedule_id: string | null;
  /** A part's name on the page, "Time added Nov 16" (the row's `name` is "{parent} · {label}", kept by trigger). */
  part_label: string | null;
  /** A part sent without a bill that the club marked "It's free" (mig 496): Needs attention's row stops showing for it. */
  bill_dismissed_at: string | null;
  /** Set = that house league season's OWN time (mig 575, Scheduling end to end Stage 6, S6·2): no permit, no bill, never in
   *  review; its final send rings no bell and clears no ask (S6·6). Null = the club's time. */
  league_season_id: string | null;
}
const SCHEDULE_COLUMNS = 'id, org_id, name, state, starts_on, ends_on, settings, version, started_from_permit_id, started_from_schedule_id, reply_by, sent_at, sent_by, finalized_at, finalized_by, changed_since_sent, bill_line_id, bill_permit_id, bill_amount, bill_plan, bill_first_due, bill_dates, bill_scale, bill_price_mode, allocation_id, created_by, updated_by, created_at, updated_at, part_of_schedule_id, part_label, bill_dismissed_at, league_season_id';

export interface StoredSlot {
  id: string;
  key: string;
  venueId: string;
  facilityId: string | null;
  /** The field's part it stands on (Club schedules Stage 2, mig 541; 0 = the whole field). */
  sectionMask: number;
  blockId: string | null;
  /** Its row's permit (`org_time_blocks.from_permit_id`, mig 487) — what prices it; null for a typed row. */
  permitId: string | null;
  startsAt: string;
  endsAt: string;
  teamIds: string[];
  locked: boolean;
  movedByHand: boolean;
  handedBack: { at: string; by: string | null; teamId: string | null } | null;
  removed: boolean;
  /** The club event that last let this slot go (mig 562, ruling 7): "Open · was held by Opening day". */
  letGoBy?: string | null;
}

export interface LoadedSchedule {
  row: ScheduleRow;
  settings: ScheduleSettings;
  time: ScheduleTime & { blocks: readonly ScheduleBlock[]; blockIds: string[] };
  slots: StoredSlot[];
}

/** The schedule's own blocks (the one model of time), in its order, with their facilities. */
async function readScheduleTime(orgId: string, scheduleId: string, row: Pick<ScheduleRow, 'starts_on' | 'ends_on'>): Promise<LoadedSchedule['time']> {
  const [blocks, offs] = await Promise.all([
    fetchAll<{ id: string; org_venue_id: string; from_permit_id: string | null; weekdays: number[]; start_time: string; end_time: string; from_date: string | null; until_date: string | null; sort_order: number; org_time_block_facilities: BlockFacilityRow[] | null }>((a, b) => supabaseAdmin
      .from('org_time_blocks').select('id, org_venue_id, from_permit_id, weekdays, start_time, end_time, from_date, until_date, sort_order, org_time_block_facilities(facility_id, section_mask)')
      .eq('org_id', orgId).eq('schedule_id', scheduleId).order('sort_order').order('id').range(a, b)),
    // Each date off's parks (mig 488): none = All venues.
    fetchAll<{ day: string; note: string | null; org_time_date_off_venues: { org_venue_id: string }[] | null }>((a, b) => supabaseAdmin.from('org_time_dates_off')
      .select('day, note, org_time_date_off_venues(org_venue_id)').eq('org_id', orgId).eq('schedule_id', scheduleId).order('day').range(a, b)),
  ]);
  return {
    startsOn: row.starts_on, endsOn: row.ends_on,
    blocks: blocks.map((b): ScheduleBlock => ({
      id: b.id, venueId: b.org_venue_id, permitId: b.from_permit_id, ...blockPlaces(b.org_time_block_facilities),
      weekdays: [...(b.weekdays ?? [])].map(Number).sort((x, y) => x - y), startTime: clock(b.start_time), endTime: clock(b.end_time),
      fromDate: b.from_date, untilDate: b.until_date,
    })),
    blockIds: blocks.map(b => b.id),
    datesOff: offs.map((o): DateOff => ({ day: o.day, note: o.note, venueIds: (o.org_time_date_off_venues ?? []).map(v => v.org_venue_id).sort() })),
  };
}

/** A row of time's facility rows as stored (mig 541: one per field and part — primary key (block, facility, mask)). */
type BlockFacilityRow = { facility_id: string; section_mask?: number | null };

/**
 * A ROW OF TIME'S PLACES, read once for every reader (Club schedules Stage 2): each field ONCE in `facilityIds` — a row
 * that names Field 1's two sides holds two rows for Field 1, and a reader that listed them would count Field 1 twice —
 * and, for a field named in parts, which (`parts`). A row naming only whole fields reads exactly as it always did.
 */
export function blockPlaces(rows: readonly BlockFacilityRow[] | null | undefined): { facilityIds: string[]; parts?: Record<string, number[]> } {
  const facilityIds: string[] = [];
  const parts: Record<string, number[]> = {};
  for (const r of rows ?? []) {
    if (!facilityIds.includes(r.facility_id)) facilityIds.push(r.facility_id);
    const m = maskOf(r.section_mask);
    if (m !== WHOLE) (parts[r.facility_id] ??= []).push(m);
  }
  for (const k of Object.keys(parts)) parts[k] = sortMasks(parts[k]);
  return Object.keys(parts).length ? { facilityIds, parts } : { facilityIds };
}

export async function loadSchedule(orgId: string, scheduleId: string): Promise<LoadedSchedule | null> {
  if (!isUuid(scheduleId)) return null;
  const { data, error } = await supabaseAdmin.from('club_schedules').select(SCHEDULE_COLUMNS).eq('id', scheduleId).eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as ScheduleRow;
  const [time, slotRows] = await Promise.all([
    readScheduleTime(orgId, scheduleId, row),
    fetchAll<{ id: string; org_venue_id: string; facility_id: string | null; section_mask: number | null; block_id: string | null; starts_at: string; ends_at: string; locked: boolean; moved_by_hand: boolean; handed_back_at: string | null; handed_back_by: string | null; handed_back_team_id: string | null; removed_at: string | null; club_schedule_slot_teams: { team_id: string }[] | null; club_schedule_slot_programs: ProgramEmbed; club_schedule_slot_events: EventEmbed; let_go_by_event: string | null }>((a, b) => supabaseAdmin
      .from('club_schedule_slots').select(`id, org_venue_id, facility_id, section_mask, block_id, starts_at, ends_at, locked, moved_by_hand, handed_back_at, handed_back_by, handed_back_team_id, removed_at, let_go_by_event, ${HOLDER_EMBEDS}`)
      .eq('org_id', orgId).eq('schedule_id', scheduleId).order('starts_at').order('id').range(a, b)),
  ]);
  const read = readScheduleSettings(row.settings);
  const permitOfBlock = new Map(time.blocks.map(b => [b.id, b.permitId ?? null]));
  return {
    row,
    settings: read.ok ? read.value : defaultSettings(),
    time,
    slots: slotRows.map((s): StoredSlot => ({
      id: s.id, key: slotKeyOf(s.org_venue_id, s.facility_id, Date.parse(s.starts_at), s.section_mask), venueId: s.org_venue_id, facilityId: s.facility_id,
      sectionMask: maskOf(s.section_mask),
      blockId: s.block_id, permitId: s.block_id ? permitOfBlock.get(s.block_id) ?? null : null,
      startsAt: s.starts_at, endsAt: s.ends_at, teamIds: holdersOf(s),
      locked: s.locked, movedByHand: s.moved_by_hand,
      handedBack: s.handed_back_at ? { at: s.handed_back_at, by: s.handed_back_by, teamId: s.handed_back_team_id } : null,
      removed: !!s.removed_at,
      letGoBy: s.let_go_by_event ?? null,
    })),
  };
}

/** The schedule a page is for: an added part's address (a practice's "From …", a bell) opens the family's page, the
 *  schedule it was added to (Phase 8). */
export async function loadFamilyRoot(orgId: string, asked: string): Promise<LoadedSchedule | null> {
  const first = await loadSchedule(orgId, asked);
  return first?.row.part_of_schedule_id ? loadSchedule(orgId, first.row.part_of_schedule_id) : first;
}

/** The prices of a schedule's time: each facility's share and an hour of a full field (null without one).
 *  `found`: the PRICE permit asked for is still the club's (false when none was asked for). */
export interface Prices {
  found: boolean;
  /** A facility's share on its ROW's permit (a schedule on several permits, mig 487) — the price permit's for a row with
   *  none; 1 with neither. */
  weightOf: WeightOf;
  fullHour: number | null; permitCost: number | null; permitName: string | null;
  /** The permit's own budget line — what Bill the teams bills from by default (money readers only, through `pricing`). */
  lineId: string | null;
  /** Every permit read that is still the club's (the price permit and the rows'): its name, by id. */
  names: ReadonlyMap<string, string>;
  /** THE PERMIT THAT PRICES A ROW (Session C): the row's own, else the price permit (else the first permit behind the
   *  rows) — exactly the permit `weightOf` weighs it by, so a slot's weight and its price never come from two permits. */
  priceKeyOf: (rowPermit: string | null) => string | null;
  /** A permit's full field's hour (dollars), null without a price or for a permit that is gone. */
  hourOf: (permitId: string) => number | null;
  /** The permits that price the schedule's rows, in the rows' order: each one's hour, cost and budget line (money readers
   *  only, through `pricing`). */
  permits: readonly PricePermit[];
  /** The places each permit read holds, by venue (`permitPlaces`) — what a permit row may name (pick-fields, Stage 1). */
  held: ReadonlyMap<string, ReadonlyMap<string, readonly PlaceUnit[]>>;
  /** The club's facilities by venue, as the permits were read against. */
  venueFacilities: ReadonlyMap<string, readonly string[]>;
}

export interface PricePermit { id: string; name: string; fullHour: number | null; cost: number | null; lineId: string | null }

const NO_PRICES: Prices = {
  found: false, weightOf: () => 1, fullHour: null, permitCost: null, permitName: null, lineId: null, names: new Map(),
  priceKeyOf: () => null, hourOf: () => null, permits: [], held: new Map(), venueFacilities: new Map(),
};

/**
 * THE PRICES (Ask 23; a schedule on several permits, Session A). `permitId` is the PRICE permit — `pricePermitOf`, the
 * bill's else the one the schedule started from: it gives the hour, the cost, the name and the line (one rate until
 * Session C prices each permit's time at its own). `rowPermits` are the schedule's rows' permits: each slot's WEIGHT is
 * its own row's permit's share of its facility (the drawing's P4 A: "the row's own permit prices it", never a lookup),
 * the price permit's for a row with none. ⚠ A price permit NONE of the rows came from (a schedule billed from another
 * permit, before mig 487) still weighs every row, so no figure a sent schedule already shows moves.
 */
export async function readPrices(orgId: string, permitId: string | null, rowPermits: readonly (string | null | undefined)[] = []): Promise<Prices> {
  const rows = [...new Set(rowPermits.filter((x): x is string => !!x))];
  const ids = [...new Set([...(permitId ? [permitId] : []), ...rows])];
  if (!ids.length) return NO_PRICES;
  const times = await readPermitTimes(orgId, { ids });
  const shares = new Map(times.permits.map(x => [x.id, new Map(Object.entries(x.shares))]));
  const names = new Map(times.permits.map(x => [x.id, x.name]));
  const byRow = !permitId || !rows.length || rows.includes(permitId);
  const fallback = permitId ?? rows[0] ?? null;
  const priceKeyOf = (row: string | null): string | null => {
    const key = byRow && row ? row : fallback;
    return key && shares.has(key) ? key : null;
  };
  const weightOf: WeightOf = (f, row) => {
    const own = byRow && row ? shares.get(row) : undefined;
    const set = own ?? (permitId ? shares.get(permitId) : undefined);
    return set ? shareOf(set, f) : 1;
  };
  const hours = new Map(times.permits.map(x => [x.id, fieldPrices(x, times.venueFacilities, shares.get(x.id)!, x.cost).fullHour]));
  const hourOf = (id: string) => hours.get(id) ?? null;
  const keys = [...new Set((rowPermits.length ? rowPermits : [null]).map(r => priceKeyOf(r ?? null)).filter((x): x is string => !!x))];
  const permits: PricePermit[] = keys.map(id => {
    const x = times.permits.find(y => y.id === id)!;
    return { id, name: x.name, fullHour: hourOf(id), cost: x.cost, lineId: x.budgetLineId };
  });
  const held = permitPlaces(times.permits, times.venueFacilities);
  const venueFacilities = times.venueFacilities;
  const p = permitId ? times.permits.find(x => x.id === permitId) : undefined;
  if (!p) return { ...NO_PRICES, weightOf, names, priceKeyOf, hourOf, permits, held, venueFacilities };
  return { found: true, weightOf, fullHour: hourOf(p.id), permitCost: p.cost, permitName: p.name, lineId: p.budgetLineId, names, priceKeyOf, hourOf, permits, held, venueFacilities };
}

/** The permit that prices a schedule's hour (until Session C): the bill's, else the one it started from (mig 487 keeps
 *  `started_from_permit_id` for one release as this fallback). */
export const pricePermitOf = (row: Pick<ScheduleRow, 'bill_permit_id' | 'started_from_permit_id'>): string | null =>
  row.bill_permit_id ?? row.started_from_permit_id;

/** A saved schedule's prices: its price permit, and each of its rows' permits. */
export function schedulePrices(orgId: string, loaded: Pick<LoadedSchedule, 'row' | 'time'>): Promise<Prices> {
  return readPrices(orgId, pricePermitOf(loaded.row), loaded.time.blocks.map(b => b.permitId));
}

/**
 * THE SCHEDULE'S PERMITS: the distinct permits behind its rows, in the order their time starts (the top line's order;
 * the drawing, tab 6) — and, for one release (mig 487), the permit it started from when no row names one. Every reader of
 * "a schedule's permit" asks this, never one column (`tests/unit/club-schedule-several-permits-guard.test.ts`).
 */
export function schedulePermitIds(row: Pick<ScheduleRow, 'starts_on' | 'started_from_permit_id'>, blocks: readonly ScheduleBlock[]): string[] {
  const starts = new Map<string, string>();
  for (const b of blocks) {
    if (!b.permitId) continue;
    const from = b.fromDate ?? row.starts_on;
    const was = starts.get(b.permitId);
    if (was === undefined || from < was) starts.set(b.permitId, from);
  }
  const ids = [...starts].sort((a, z) => a[1].localeCompare(z[1])).map(([id]) => id);
  return ids.length ? ids : row.started_from_permit_id ? [row.started_from_permit_id] : [];
}

/** A request's rows naming a permit the club doesn't have (deleted under the form, or another club's): a refusal, or null.
 *  Then a row naming a place its permit holds no time on (pick-fields, Stage 1: the form offers only the permit's fields,
 *  so this is a stale tab or a permit edited under the form) — the row's permit prices it, so it is refused, never billed.
 *  `check`: only the rows the request ASKED are held to it (never rows the keep rule brought back), and any place the
 *  schedule's saved rows already held on that permit stays allowed (/review 2026-11-25). */
export function permitGone(prices: Pick<Prices, 'names' | 'held' | 'venueFacilities'>, blocks: readonly ScheduleBlock[],
  check?: { asked: readonly ScheduleBlock[]; saved: readonly ScheduleBlock[] }): Response | null {
  if (blocks.some(b => b.permitId && !prices.names.has(b.permitId))) return refusal(409, 'permit_gone', R.permitGone);
  const alsoHeld = check ? savedPermitPlaces(check.saved, prices.venueFacilities) : undefined;
  return rowOffItsPermit(check?.asked ?? blocks, prices.held, prices.venueFacilities, alsoHeld) ? refusal(409, 'permit_facility', R.permitFacilityOff) : null;
}

/** A request's prices — the price permit and each sent row's own permit — with the refusal when a row names a permit
 *  that is gone, so a route cannot read the one and forget the other. `check` (a saved schedule's change): the rows the
 *  admin asked, before the keep rule added any, and the schedule's saved rows (`permitGone`). */
export async function readRequestPrices(orgId: string, permitId: string | null, blocks: readonly ScheduleBlock[],
  check?: { asked: readonly ScheduleBlock[]; saved: readonly ScheduleBlock[] }): Promise<{ prices: Prices; gone: Response | null }> {
  const prices = await readPrices(orgId, permitId, blocks.map(b => b.permitId));
  return { prices, gone: permitGone(prices, blocks, check) };
}

// ── The engine's inputs, from the database ───────────────────────────────────────────────────────

/** The team events that are games — "never on a game day" (P11-04c), the drafts' and the per-rule report's. */
const GAME_EVENT_TYPES: readonly string[] = ['league_game', 'tournament_game', 'scrimmage', 'external_tournament'];

/** A team's own booking in the club's days: one with no stored end runs 90 minutes, and it lists every day it covers. */
function teamBookingOf(startIso: string, endIso: string | null, isGame: boolean): TeamBooking {
  const startMs = Date.parse(startIso);
  const endMs = endIso && Date.parse(endIso) > startMs ? Date.parse(endIso) : startMs + 90 * 60_000;
  const last = utcToZonedInputs(new Date(endMs - 1).toISOString()).date;
  const days: string[] = [];
  for (let d = utcToZonedInputs(startIso).date; d <= last && days.length < 40; d = addCalendarDays(d, 1)) days.push(d);
  return { startMs, endMs, isGame, days };
}

/**
 * THE GAME DAYS OF A RULE'S TEAMS (Club schedules Stage 3B — the schedule page's per-rule report: "13U AA has a game day").
 * Games only, three columns, the engine's own window and the engine's own day-reading (`teamBookingOf`, `gameDaysOf`) —
 * the page asks nothing else of a team's bookings.
 */
async function readRuleGameDays(orgId: string, teamIds: readonly string[], fromMs: number, toMs: number): Promise<Map<string, Set<string>>> {
  const rows = await fetchAllIn<{ team_id: string; starts_at: string; ends_at: string | null }>(teamsOnly(teamIds), (c, a, b) => supabaseAdmin
    .from('rep_team_events').select('team_id, starts_at, ends_at')
    .eq('org_id', orgId).in('team_id', c).in('event_type', [...GAME_EVENT_TYPES]).neq('status', 'cancelled')
    .gte('starts_at', new Date(fromMs - 7 * 86_400_000).toISOString()).lte('starts_at', new Date(toMs + 86_400_000).toISOString())
    .order('id').range(a, b));
  const byTeam = new Map<string, TeamBooking[]>();
  for (const r of rows) (byTeam.get(r.team_id) ?? byTeam.set(r.team_id, []).get(r.team_id)!).push(teamBookingOf(r.starts_at, r.ends_at, true));
  return new Map([...byTeam].map(([id, list]) => [id, gameDaysOf(list)]));
}

/**
 * Everything the engine reads besides the time and the settings: the club's places, the bookings already on the books (the
 * clash pool, never this schedule's own practices), each ticked team's own bookings in the window (its WHOLE schedule —
 * away games on typed places included, P11-04c), and the permit's prices. A caller that already read the places or the
 * prices passes them in.
 */
export async function engineContext(orgId: string, p: {
  slotIds: readonly string[];
  /** The asking schedule's own stored slots: the house-league games and practices on them are its own (`heldSlots`). A
   *  family member's slot is not among the slots read, so a game on it stays an ordinary booking. */
  ownSlots?: readonly Pick<StoredSlot, 'id' | 'venueId' | 'facilityId' | 'sectionMask' | 'startsAt'>[];
  teamIds: readonly string[];
  fromMs: number;
  toMs: number;
  permitId: string | null;
  /** The rows' permits: each slot is weighed by its own (a schedule on several permits). */
  rowPermits?: readonly (string | null | undefined)[];
  places?: ClubPlaces;
  prices?: Prices;
  /** The rest of the schedule's family (Phase 8, `familyOthers`): each of their slots is the team's own booking, so a team
   *  is never given two practices at once across a schedule and its added parts — sent or not. */
  family?: readonly FamilyMember[];
  /** A page that only marks what is held reads other schedules' FINAL slots at these venues: no drafts, nowhere else. */
  finalSlotsAt?: readonly string[];
}): Promise<{ places: ClubPlaces; pool: PoolBooking[]; mineSince: (s: Slot) => number | null; drafts: DraftHold[]; teamBookings: Map<string, TeamBooking[]>; prices: Prices }> {
  const own = new Set(p.slotIds);
  // House league has no team bookings of its own here: its league admins' games and practices are in the pool.
  p = { ...p, teamIds: teamsOnly(p.teamIds) };
  const [places, pool, scheduled, events, tryouts, prices] = await Promise.all([
    p.places ?? readClubPlaces(orgId),
    readClubBookings(orgId, p.fromMs, p.toMs),
    readScheduleSlotsIn(orgId, p.fromMs, p.toMs, p.finalSlotsAt ? { finalOnly: true, venueIds: p.finalSlotsAt } : {}),
    p.teamIds.length ? fetchAllIn<{ id: string; team_id: string; event_type: string; starts_at: string; ends_at: string | null; status: string; club_schedule_slot_id: string | null }>(p.teamIds, (c, a, b) => supabaseAdmin
      .from('rep_team_events').select('id, team_id, event_type, starts_at, ends_at, status, club_schedule_slot_id')
      .eq('org_id', orgId).in('team_id', c).neq('status', 'cancelled')
      .gte('starts_at', new Date(p.fromMs - 7 * 86_400_000).toISOString()).lte('starts_at', new Date(p.toMs + 86_400_000).toISOString())
      .order('id').range(a, b)) : Promise.resolve([]),
    p.teamIds.length ? fetchAllIn<{ team_id: string; starts_at: string; ends_at: string | null; status: string | null }>(p.teamIds, (c, a, b) => supabaseAdmin
      .from('rep_tryout_sessions').select('team_id, starts_at, ends_at, status').eq('org_id', orgId).in('team_id', c)
      .gte('starts_at', new Date(p.fromMs - 86_400_000).toISOString()).lte('starts_at', new Date(p.toMs + 86_400_000).toISOString())
      .order('id').range(a, b)) : Promise.resolve([]),
    p.prices ?? readPrices(orgId, p.permitId, p.rowPermits),
  ]);
  const ownEvent = (slot: string | null | undefined) => !!slot && own.has(slot);
  const homes = new Map((p.ownSlots ?? []).map(s => [s.id, slotPlaceStart({ ...s, startMs: Date.parse(s.startsAt) })]));
  /** The own slot a house-league game or practice sits on, as `heldSlots` asks it; undefined for anything else. */
  const homeOf = (b: { program: string; gameSlotOf?: string | null; clubSlotOf?: string | null }) =>
    (b.program === 'league' ? homes.get(b.gameSlotOf ?? b.clubSlotOf ?? '') : undefined);
  const poolBookings: PoolBooking[] = pool.bookings.flatMap(b => {
    const home = homeOf(b);
    // This schedule's own team practices (and its family's) are never a booking on the books. Its own house-league games
    // and practices are, off their own slot; one with no stored end runs to its slot's end, as Send the changes reads it.
    if (home === undefined ? ownEvent(b.clubSlotOf) : b.endAssumed) return [];
    return [{ key: b.key, venueId: b.venueId, facilityId: b.facilityId, sectionMask: b.sectionMask ?? WHOLE, startMs: b.startMs, endMs: b.endMs, ownerName: b.ownerName, kind: b.kind,
      ...(home === undefined ? {} : { home }) }];
  });
  // OTHER SCHEDULES (Stage 2, Session 2D — the owed item). This schedule and its family never count: they are its own (the
  // family is cut apart by `familyClashes`). Another schedule's FINAL slot joins the pool with since when it has held the
  // time (`heldSlots` decides who takes it), named by the schedule — pushed AFTER the bookings, so where a team's sent
  // practice or a league's game stands on it, that booking is the name said (the earliest in the list wins); the rest of
  // the slot is still the schedule's. A DRAFT's slot is only warned on (`draftsOn`).
  const mine = new Set([...scheduled.filter(s => own.has(s.id)).map(s => s.scheduleId), ...(p.family ?? []).map(m => m.id)]);
  const drafts: DraftHold[] = [];
  // Two final schedules on the same ground: the one that held it first is listed first, so it is the name said (as the
  // permit's Used line credits it).
  for (const s of [...scheduled].sort(byFirstHeld)) {
    if (mine.has(s.scheduleId)) continue;
    if (s.state === 'final') {
      poolBookings.push({
        key: `club_schedule_slot:${s.id}`, venueId: s.venueId, facilityId: s.facilityId, sectionMask: s.sectionMask,
        startMs: s.startMs, endMs: s.endMs, ownerName: s.by, kind: null, heldSince: s.heldSince,
      });
    } else drafts.push(s);
  }
  // What the asking schedule already holds as a final one, by place and start (a slot's identity to the save).
  const ownSince = new Map(scheduled.filter(s => own.has(s.id)).map(s => [slotPlaceStart(s), s.heldSince]));
  const mineSince = (s: Slot) => ownSince.get(slotPlaceStart(s)) ?? null;
  const teamBookings = new Map<string, TeamBooking[]>();
  const add = (teamId: string, startIso: string, endIso: string | null, isGame: boolean) =>
    (teamBookings.get(teamId) ?? teamBookings.set(teamId, []).get(teamId)!).push(teamBookingOf(startIso, endIso, isGame));
  for (const e of events) {
    if (ownEvent(e.club_schedule_slot_id)) continue;
    add(e.team_id, e.starts_at, e.ends_at, GAME_EVENT_TYPES.includes(e.event_type));
  }
  for (const t of tryouts) if (t.status !== 'cancelled') add(t.team_id, t.starts_at, t.ends_at, false);
  const asked = new Set(p.teamIds);
  for (const m of p.family ?? []) {
    for (const s of m.slots) for (const t of s.teamIds) if (asked.has(t)) add(t, new Date(s.startMs).toISOString(), new Date(s.endMs).toISOString(), false);
  }
  return { places, pool: poolBookings, mineSince, drafts, teamBookings, prices };
}

/** The time and the settings, checked the way the save checks them (a refusal in words, or the slots it holds). */
export function checkTime(time: ScheduleTime, settings: ScheduleSettings, places: ClubPlaces, weightOf: WeightOf): { ok: true; slots: Slot[] } | Refused {
  if (!time.blocks.length) return no('no_time', R.noTime);
  for (const b of time.blocks) {
    if (!places.venueName.has(b.venueId)) return no('place_gone', 'A venue in this schedule isn’t on the Venues tab any more.');
    if (b.facilityIds.some(f => !(places.byVenue.get(b.venueId) ?? []).includes(f))) return no('place_gone', 'A facility in this schedule isn’t at its venue any more.');
    // A part the field's split no longer offers (the split changed under the form — Stage 2): said before the database's
    // own refusal (`part_illegal`), in the same words.
    for (const [f, masks] of Object.entries(b.parts ?? {})) {
      if (!masks.every(m => isLegalMask(m, places.sectionsOf.get(f) ?? 1))) return no('part_gone', R.partGone);
    }
  }
  if (overlappingBlocks({ blocks: time.blocks }, places.byVenue)) return no('overlapping_blocks', R.overlappingBlocks);
  const slots = cutSlots(time, { slotMinutes: settings.slotMinutes, changeoverMinutes: settings.changeoverMinutes, prime: settings.prime, venueFacilities: places.byVenue, weightOf });
  if (slots.length > MAX_SLOTS) return no('too_many_slots', R.tooManySlots(MAX_SLOTS));
  if (!slots.length) return no('no_time', R.noTime);
  return { ok: true, slots };
}

/** What a change keeps exactly as it is, with the stored slots behind it (their teams and flags go to the save). */
export type ServerKeeping = Keeping & { stored: readonly StoredSlot[] };

/** The time cut into slots, with what the change keeps put in exactly as it is (`slotsWithPinned`), and — Phase 8 — none
 *  of the places the rest of its family already holds at that time (a part's practice is never cut over its parent's, nor
 *  the parent's over a part's). The draft and the save cut the same way, so their slot keys always agree. */
function cutKeeping(time: ScheduleTime, settings: ScheduleSettings, places: ClubPlaces, weightOf: WeightOf, keep: Keeping | null, family: readonly FamilyMember[] = []): { ok: true; slots: Slot[] } | Refused {
  const checked = checkTime(time, settings, places, weightOf);
  if (!checked.ok) return checked;
  const slots = keep
    ? slotsWithPinned(checked.slots, { ...keep, pinned: keep.pinned.map(s => ({ ...s, weight: slotWeight(weightOf, s.facilityId, s.sectionMask, s.permitId) })) }, places.byVenue)
    : checked.slots;
  if (!family.length) return { ok: true, slots };
  const pinned = new Set(keep?.pinned.map(s => s.key) ?? []);
  const held = familyClashes(slots.map(s => ({ id: s.key, venueId: s.venueId, facilityId: s.facilityId, sectionMask: s.sectionMask, startMs: s.startMs, endMs: s.endMs, teamIds: [] })), family);
  const free = slots.filter(s => pinned.has(s.key) || !held.get(s.key)?.placeWith);
  // The time was given; the family holds all of it. Say that, not "give the schedule its time first".
  return free.length ? { ok: true, slots: free } : no('part_time_all_held', R.partTimeAllHeld);
}

/**
 * THE REST OF THE FAMILY (Phase 8, mig 491): every other member's live slots — for a schedule, its added parts; for a
 * part, the schedule it was added to and its other parts — each named as the page names it (the schedule's name, a part's
 * label). One read, by the slots' family. A schedule with no parts reads nothing more than that one empty answer.
 */
export async function familyOthers(orgId: string, row: Pick<ScheduleRow, 'id' | 'part_of_schedule_id'>): Promise<FamilyMember[]> {
  return familyMembers(orgId, row.part_of_schedule_id ?? row.id, row.id);
}

/** The WHOLE family of a schedule — it and every part of it: what a part being made (Add time, Session 2) treats as taken. */
export const wholeFamily = (orgId: string, rootId: string): Promise<FamilyMember[]> => familyMembers(orgId, rootId, null);

async function familyMembers(orgId: string, root: string, except: string | null): Promise<FamilyMember[]> {
  // A slot taken off but not yet sent (`removed_at` set) still holds its PLACE until Send the changes lands, so the cut must
  // not offer it. (Mig 541's overlap floor ignores removed rows, so this is stricter than the database, deliberately: a
  // taken-off slot comes back if the change is undone.) It holds no TEAM (its teams go with it).
  const slots = await fetchAll<{ id: string; schedule_id: string; org_venue_id: string; facility_id: string | null; section_mask: number | null; starts_at: string; ends_at: string; removed_at: string | null; club_schedule_slot_teams: { team_id: string }[] | null; club_schedule_slot_programs: ProgramEmbed; club_schedule_slot_events: EventEmbed; club_schedules: { name: string; part_label: string | null } | null }>((a, b) => {
    const read = supabaseAdmin
      .from('club_schedule_slots')
      .select(`id, schedule_id, org_venue_id, facility_id, section_mask, starts_at, ends_at, removed_at, ${HOLDER_EMBEDS}, club_schedules(name, part_label)`)
      .eq('org_id', orgId).eq('family_id', root);
    return (except ? read.neq('schedule_id', except) : read).order('id').range(a, b);
  });
  const members = new Map<string, FamilyMember & { slots: FamilySlot[] }>();
  for (const s of slots) {
    const m = members.get(s.schedule_id) ?? members.set(s.schedule_id, { id: s.schedule_id, name: s.club_schedules?.part_label ?? s.club_schedules?.name ?? '', slots: [] }).get(s.schedule_id)!;
    m.slots.push({ id: s.id, venueId: s.org_venue_id, facilityId: s.facility_id, sectionMask: maskOf(s.section_mask), startMs: Date.parse(s.starts_at), endMs: Date.parse(s.ends_at), teamIds: s.removed_at ? [] : holdersOf(s) });
  }
  return [...members.values()];
}

/** A team the rest of the family already gives that time to, among the slots and the teams a change asks for: its words
 *  ("14U AA already has a practice then, in Time added Nov 16."), or null. */
export function familyTeamTwice(slots: readonly Pick<Slot, 'key' | 'venueId' | 'facilityId' | 'sectionMask' | 'startMs' | 'endMs'>[], teamsOf: (key: string) => readonly string[], family: readonly FamilyMember[], nameOf: (teamId: string) => string): string | null {
  if (!family.length) return null;
  const clash = familyClashes(slots.map(s => ({ id: s.key, venueId: s.venueId, facilityId: s.facilityId, sectionMask: s.sectionMask, startMs: s.startMs, endMs: s.endMs, teamIds: teamsOf(s.key) })), family);
  for (const c of clash.values()) if (c.teams.length) return PART_WORDS.teamTwiceInFamily(nameOf(c.teams[0].teamId), c.teams[0].with);
  return null;
}

/**
 * WHAT A CHANGE TO A SCHEDULE THAT EXISTS KEEPS (Session E; `club-schedule-keep.ts` holds the rule). Null when it keeps
 * nothing by this rule (a regenerate of a draft or a schedule in review: exactly as before). `asked` is the time the
 * change asks for.
 */
export function keepingFor(loaded: LoadedSchedule, asked: ScheduleTime & { blockIds: (string | null)[] }, change: KeepChange, places: ClubPlaces, today = tournamentToday()): ServerKeeping | null {
  const final = loaded.row.state === 'final';
  if (change.kind === 'regenerate' && !final) return null;
  const pastFrom = final ? today : null;
  const stored = pinnedSlots(loaded.slots, change, { final, today });
  const k = timeKeeping(asked, loaded.time, stored, {
    settings: loaded.settings, weightOf: () => 1, venueFacilities: places.byVenue, pastFrom,
    freshBlocks: change.kind === 'take_off' ? 'none' : 'all',
  });
  return { ...k, stored };
}

/**
 * ADD TIME MAKES A PART (Phase 8, Session 2; owner rulings 1, 2 and 6–7): the schedule the time is added to, checked —
 * this club's, FINAL (a draft is simply edited in Settings…), not itself a part (one level) — and its whole family, which
 * the part's drafts and its save treat as taken (the same place at the same time, the same team at the same time). The
 * part is a schedule of its own, built from New schedule's request; nothing on the schedule it is added to is read into
 * it or written. The database refuses all three again (mig 491's trigger); this says them in words first.
 */
export async function partParent(orgId: string, s: SchedulerCtx, parentId: unknown): Promise<{ ok: true; parent: LoadedSchedule; family: FamilyMember[] } | { ok: false; response: Response }> {
  if (!isUuid(parentId)) return { ok: false, response: refusal(404, 'not_found', R.notFound) };
  // Two independent reads, one round trip: the schedule, and the family it heads (read by its own id).
  const [parent, family] = await Promise.all([loadSchedule(orgId, parentId), wholeFamily(orgId, parentId)]);
  if (!parent) return { ok: false, response: refusal(404, 'not_found', R.notFound) };
  const closed = repTeamsRefusal(s, parent);
  if (closed) return { ok: false, response: closed };
  const own = await seasonOwnRefusal(orgId, parent);
  if (own) return { ok: false, response: own };
  if (parent.row.part_of_schedule_id) return { ok: false, response: refusal(409, 'part_of_part', PART_WORDS.addToPart) };
  if (parent.row.state !== 'final') return { ok: false, response: refusal(409, 'not_final', PART_WORDS.addToDraft) };
  return { ok: true, parent, family };
}

/** Does a request body name a schedule to add time to? (Add time makes a part; the preview and the save read it alike.) */
export const hasPartOf = (body: Record<string, unknown>): boolean => body.partOf != null && body.partOf !== '';

/** A part's time starts no earlier than today: the schedule it is added to has been sent (the shipped Add time's guard,
 *  P10 A, for a part's own From). */
export function partTimeRefusal(parent: LoadedSchedule, time: Pick<ScheduleTime, 'startsOn'>, today = tournamentToday()): Response | null {
  return time.startsOn < today ? refusal(400, 'bad_time', PART_WORDS.fromBeforeToday(parent.row.name)) : null;
}

/** The new part's label — "Time added Nov 17", or "… (2)" for a second the same day (owner ruling 1). Every part's label
 *  counts, a part taken off too: its row stays (11-17 ruling), and the label is unique per schedule (mig 491). */
export async function nextPartLabel(orgId: string, parentId: string, today = tournamentToday()): Promise<string> {
  // parts-ok: by the schedule it was added to — the labels its parts already use.
  const { data, error } = await supabaseAdmin.from('club_schedules').select('part_label').eq('org_id', orgId).eq('part_of_schedule_id', parentId);
  if (error) throw error;
  return partLabelFor(today, (data ?? []).map(x => x.part_label as string | null).filter((x): x is string => !!x));
}

/** TAKE A PERMIT OFF's request (P11 A): the schedule's time without that permit's rows (the rest by id, untouched), its
 *  settings as stored. Null when no row of the schedule is on that permit. */
export function timeWithoutPermit(loaded: LoadedSchedule, permitId: string): (ScheduleTime & { blockIds: (string | null)[] }) | null {
  const keep = loaded.time.blocks.map((b, i) => ({ b, id: loaded.time.blockIds[i] })).filter(x => x.b.permitId !== permitId);
  if (keep.length === loaded.time.blocks.length) return null;
  return { startsOn: loaded.row.starts_on, endsOn: loaded.row.ends_on, datesOff: loaded.time.datesOff, blocks: keep.map(x => x.b), blockIds: keep.map(x => x.id) };
}

/**
 * A request made from what is STORED (Take a permit off): the settings are the schedule's own — never the
 * body's — with only the teams whose season is running ticked (as Settings… opens them), the club's teams and places
 * read as every request reads them.
 */
export async function requestOnStored(orgId: string, loaded: LoadedSchedule, time: ScheduleTime & { blockIds: (string | null)[] }, opts: { houseLeague?: boolean; repTeams?: boolean; leaguePlan?: boolean } = {}): Promise<{ ok: true; value: ScheduleRequest } | { ok: false; response: Response }> {
  const [teams, places] = await Promise.all([readClubTeams(orgId, opts), readClubPlaces(orgId)]);
  const running = teams.filter(x => x.season);
  if (!running.length) return { ok: false, response: refusal(409, 'nothing_to_schedule', opts.leaguePlan ? R.nothingToScheduleLeague : R.nothingToSchedule) };
  const live = new Set(running.map(x => x.id));
  const settings: ScheduleSettings = { ...loaded.settings, teamIds: loaded.settings.teamIds.filter(t => live.has(t)) };
  if (time.blocks.length > 40) return { ok: false, response: refusal(400, 'no_time', 'A schedule holds at most 40 rows of time.') };
  if (time.datesOff.some(d => d.venueIds?.some(v => !places.venueName.has(v)))) return { ok: false, response: refusal(400, 'bad_time', 'Pick the date off’s parks again.') };
  return { ok: true, value: { time, teams, running, places, settings } };
}

/** The engine's whole input for a schedule's time and settings. `storedSlots`: a regenerate's, whose locked and moved
 *  slots it keeps. */
export async function buildEngineInput(orgId: string, p: {
  time: ScheduleTime;
  settings: ScheduleSettings;
  teams: readonly ClubTeam[];
  storedSlots: readonly StoredSlot[];
  permitId: string | null;
  places?: ClubPlaces;
  prices?: Prices;
  /** What the change keeps exactly as it is (`keepingFor`): `time` is then `keep.time`. */
  keep?: Keeping | null;
  /** The rest of the schedule's family (Phase 8, `familyOthers`): its places at that time are not cut, its teams then are taken. */
  family?: readonly FamilyMember[];
}): Promise<{ ok: true; input: EngineInput; prices: Prices; places: ClubPlaces; pool: PoolBooking[]; draftsOn: Map<string, string[]>;
  /** The slots kept ONLY because house league has a game or practice saved on them (`savedForHouseLeague`). */
  leagueSaved: Set<string> } | Refused> {
  const ticked = p.settings.teamIds.map(id => p.teams.find(t => t.id === id)).filter((t): t is ClubTeam => !!t);
  const fromMs = Date.parse(`${p.time.startsOn}T00:00:00Z`) - 86_400_000, toMs = Date.parse(`${p.time.endsOn}T23:59:59Z`) + 86_400_000;
  const [ctx, saved] = await Promise.all([
    engineContext(orgId, {
      slotIds: p.storedSlots.map(s => s.id), ownSlots: p.storedSlots, teamIds: ticked.map(t => t.id), fromMs, toMs, permitId: p.permitId, places: p.places,
      rowPermits: p.time.blocks.map(b => b.permitId), prices: p.prices, family: p.family,
    }),
    savedForHouseLeague(orgId, p.storedSlots),
  ]);
  const checked = cutKeeping(p.time, p.settings, ctx.places, ctx.prices.weightOf, p.keep ?? null, p.family);
  if (!checked.ok) return checked;
  // A regenerate keeps every slot locked or moved by hand (Ask 19) — by place and start, so a slot whose time the new
  // settings no longer cut is not kept (its team is said, never silently dropped: `notKept`). What the change keeps
  // EXACTLY (a sent schedule's past, P10 A) is always in the cut, so always kept.
  const fixed = new Map<string, string[]>();
  const pinnedKeys = new Set(p.keep?.pinned.map(s => s.key) ?? []);
  const leagueSaved = new Set<string>();
  const leagueKept = new Set<string>();
  const leagueTicked = p.settings.teamIds.some(isProgramHolder);
  for (const s of p.storedSlots) {
    // A club event's slot is kept as a locked one is (Board Ready Stage 5 Part 2, F8): the engine never assigns it.
    const byHand = pinnedKeys.has(s.key) || keptAsStored(s);
    // House league's saved games and practices keep their slot too (a dropped, unsent one whose time is back included).
    const forLeague = !byHand && saved.get(s.key)?.id === s.id;
    if (forLeague) leagueSaved.add(s.key);
    if (byHand || forLeague) fixed.set(s.key, s.teamIds.filter(t => ticked.some(x => x.id === t)));
    // Every kept slot house league holds: with it unticked, none of them is a team's seat (a hand-locked one or a sent
    // schedule's past one too, not only a slot with a saved game — Stage 6 /review).
    if ((byHand || forLeague) && s.teamIds.some(isProgramHolder)) leagueKept.add(s.key);
  }
  const input: EngineInput = {
    slots: checked.slots, teams: ticked, settings: p.settings, held: heldSlots(checked.slots, ctx.pool, ctx.mineSince),
    teamBookings: ctx.teamBookings, fixed,
    // House league unticked (owner 2026-12-02): the slots it keeps stay with it as a club event's do — no team's seat (the
    // save re-sends their stored holder, `draftToSave`).
    outside: outsideKeys(p.storedSlots, leagueTicked, leagueKept),
  };
  // Another schedule's draft on a slot's ground: the drafts step's warning (Session 2D), by slot key.
  return { ok: true, input, prices: ctx.prices, places: ctx.places, pool: ctx.pool, draftsOn: draftsOn(checked.slots, ctx.drafts), leagueSaved };
}

// ── The page (specimens 6–10, 14) ────────────────────────────────────────────────────────────────

export interface SchedulePricing {
  permitId: string; permitName: string | null; fullHour: number | null; permitCost: number | null; lineId: string | null;
  mode: PriceMode;
  permits: readonly PricePermit[];
  lineFrom: string | null;
}

/** THE PRICING A MONEY READER SEES (Session C): the permits that price the rows, their cost together, and "Bill from"'s
 *  default — the line of the permit with the most priced time (N6 A). Null without a permit that prices any of it. */
export function schedulePricing(row: Pick<ScheduleRow, 'bill_price_mode'>, prices: Prices, billSlots: readonly BillSlot[], permitId: string | null): SchedulePricing | null {
  if (!prices.permits.length) return null;
  const minutes = new Map<string, number>();
  for (const by of pricedMinutesByPermit(billSlots).values()) for (const [k, m] of by) if (k) minutes.set(k, (minutes.get(k) ?? 0) + m);
  const most = [...prices.permits].sort((a, b) => (minutes.get(b.id) ?? 0) - (minutes.get(a.id) ?? 0))[0];
  const lines = new Set(prices.permits.map(x => x.lineId));
  const one = prices.permits.length === 1 && prices.found ? prices : null;
  return {
    permitId: permitId && prices.found ? permitId : prices.permits[0].id,
    permitName: one ? prices.permitName : null,
    fullHour: one ? prices.fullHour : prices.permits.length === 1 ? prices.permits[0].fullHour : null,
    permitCost: prices.permits.some(x => x.cost == null) ? null : prices.permits.reduce((n, x) => n + Number(x.cost), 0),
    lineId: most.lineId,
    mode: row.bill_price_mode ?? DEFAULT_PRICE_MODE,
    permits: prices.permits,
    lineFrom: lines.size > 1 ? most.name : null,
  };
}

/** A traded slot: the team it was, and when the trade was accepted. */
/** `given` (Club schedules Stage 5, Session 5D): the team it was gave it, rather than trading for another practice. */
export interface TradedMark { fromTeamId: string; at: string; given?: boolean }

export interface SlotView {
  id: string; key: string; venueId: string; facilityId: string | null;
  /** The field's part it stands on (Club schedules Stage 2; 0 or absent = the whole field). Its words come from the field's split. */
  sectionMask?: number;
  startsAt: string; endsAt: string;
  day: string; weekday: number; week: string; startClock: string; endClock: string; prime: boolean; weight: number;
  teamIds: string[]; locked: boolean; movedByHand: boolean;
  /** The permit that prices it (its row's, else the price permit; Session C) — the bill's key, never a price. */
  pricePermitId: string | null;
  /** The permit its ROW came from (null: a typed row) — what "Take {permit} off" counts (P11 A). Never a price. */
  rowPermitId?: string | null;
  handedBack: { at: string; teamId: string | null } | null;
  /** A booking already on the books holds it: drawn as that booking ("Tryout day · 13U AAA"). */
  /** `startMs`/`endMs`: the holding booking's own time, for the one clash sentence (stage 5, hub cs5). */
  heldBy: { ownerName: string; kind: string | null; startMs?: number; endMs?: number } | null;
  /** Given to a team while a booking holds it — the amber flag (6a's rule). */
  clash: boolean;
  /** A slot House league holds (Stage 11b): how its league admins used it ("U12 games", "U12 practice time" — null: Not
   *  given yet), and the teams with a practice on it still to come (k5 names them before the club takes it back). `games`:
   *  the division's games on it still to come and on (House League 9d-2b Part 5; k5's games half) — null when none. */
  houseLeague?: HouseLeagueSlot | null;
  /** Open, and a club event let it go (mig 562, ruling 7): "Open · was held by {name}". Null otherwise. */
  letGoBy?: string | null;
  /** On the family's page (Phase 8, `familyShown`): the added part it belongs to (null: the schedule itself), and whether
   *  that part is still to be sent (the grid's soft olive). Never set on a schedule's own view. */
  partId?: string | null;
  unsent?: boolean;
  /** Club schedules Stage 4, Session 4D: two coaches traded this slot and the team it went to still holds it — the grid's
   *  two-arrow mark, its label and the slot window's line ("Traded with 11U AA on Nov 28; it was 11U AA's."). Absent: not
   *  traded. */
  traded?: TradedMark | null;
}

/** A club event Give it to may offer (Board Ready Stage 5 Part 2). */
export interface GivableEvent { id: string; name: string; startsOn: string; endsOn: string; venueId: string; when: string }

export interface BillView {
  lineId: string | null; permitId: string | null; amount: number | null; plan: PaymentPlan; firstDue: string | null; dates: string[] | null;
  /** The permit's price: a full field's hour, and the permit's cost (null without a permit). */
  fullHour: number | null; permitCost: number | null;
  totalCents: number; timePriceCents: number | null; closing: ClosingRow;
  teams: { teamId: string; cents: number; pricedHours: number; installments: Installment[] }[];
  dues: string[];
  /** After Finalize: the bill it became. */
  allocationId: string | null;
  /** How it prices time on more than one price (Session C). */
  mode: PriceMode;
  /** Once made: the rate each permit was billed at (a full field's hour, dollars), in the order kept — `later` for a
   *  permit added after the bill, billed at its own price (P9 B). Empty before the bill is made. */
  kept: KeptPermitRate[];
}

export interface KeptPermitRate { permitId: string | null; permitName: string; fullHour: number; later: boolean }

/** A made bill's kept rates (`club_schedule_bill_rates`, mig 489), in the order kept. Money readers only. */
export async function readKeptRates(orgId: string, scheduleId: string): Promise<KeptPermitRate[]> {
  const { data, error } = await supabaseAdmin.from('club_schedule_bill_rates')
    .select('permit_id, permit_name, scale, first_billed_send_id, created_at').eq('org_id', orgId).eq('schedule_id', scheduleId)
    .order('created_at').order('permit_name');
  if (error) throw error;
  return (data ?? []).map(r => ({ permitId: r.permit_id, permitName: r.permit_name, fullHour: hourOfScale(Number(r.scale)), later: !!r.first_billed_send_id }));
}

/** A made bill's terms as the corrections read them: its rate and each permit's kept rate (cents per full-field minute). */
export async function readBillTerms(orgId: string, row: Pick<ScheduleRow, 'id' | 'bill_scale'>): Promise<KeptRates | null> {
  if (row.bill_scale == null) return null;
  const { data, error } = await supabaseAdmin.from('club_schedule_bill_rates').select('permit_id, scale').eq('org_id', orgId).eq('schedule_id', row.id);
  if (error) throw error;
  return { scale: Number(row.bill_scale), byPermit: new Map((data ?? []).filter(r => r.permit_id).map(r => [r.permit_id as string, Number(r.scale)])) };
}

/** A schedule's slots as the bill reads them: each slot's time, its field's price share, its teams, and the permit that
 *  prices it (`Prices.priceKeyOf` — its row's, else the price permit; Session C). */
export function billSlotsOf(slots: readonly Slot[], assignments: ReadonlyMap<string, readonly string[]>, priceKeyOf: Prices['priceKeyOf']): BillSlot[] {
  return slots.map(s => ({ day: s.day, startMs: s.startMs, endMs: s.endMs, weight: s.weight, teamIds: assignments.get(s.key) ?? [], permitId: priceKeyOf(s.permitId ?? null) }));
}

export interface BillNow { billSlots: BillSlot[]; priced: Map<string, number>; shares: PricedBill | null; periods: PaymentPeriod[] }

/**
 * THE BILL NOW (Ask 23), worked out in this one place so the schedule's page, the send and a coach's review card agree
 * to the cent: the split's rounding follows `teamOrder`, which every caller gives as the club's team order
 * (`readClubTeams`). Null when no bill rides with the schedule.
 */
export function computeBill(
  row: Pick<ScheduleRow, 'bill_plan' | 'bill_amount' | 'bill_first_due' | 'bill_dates' | 'ends_on' | 'bill_price_mode'>,
  billSlots: BillSlot[], hourOf: Prices['hourOf'], teamOrder: readonly string[],
): BillNow | null {
  if (!row.bill_plan) return null;
  const priced = pricedMinutes(billSlots);
  return {
    billSlots, priced,
    // Each slot at its own permit's price, or one rate for all (Session C); one price behind the time bills as before.
    shares: priceTheBill(billSlots, { hourOf, mode: row.bill_price_mode ?? DEFAULT_PRICE_MODE, amount: row.bill_amount == null ? null : Number(row.bill_amount), teamOrder }),
    periods: paymentPeriods(row.bill_plan, { firstDue: row.bill_first_due, dates: row.bill_dates, lastDay: row.ends_on }),
  };
}

/** What the teams would be billed now (Ask 23), as the page reads it — null when no bill rides with the schedule. Once
 *  `made`, it is the bill Finalize made: each team's share and payments read from the bill itself, never worked out
 *  again from the slots as they stand — a hand-back, with money or without, leaves it as it was (Stage 11d Ask 6; 3d Ask
 *  7b), and a club change is billed or credited on its own. Hours stay the time each team holds now, as Fair shares
 *  counts it. */
export function billViewOf(row: ScheduleRow, bill: BillNow | null, pricing: SchedulePricing | null, made: ScheduleMoney['made'] | null = null, kept: KeptPermitRate[] = []): BillView | null {
  if (!bill || !row.bill_plan) return null;
  const { shares, priced, periods, billSlots } = bill;
  const hours = (teamId: string) => Math.round(((priced.get(teamId) ?? 0) / 60) * 100) / 100;
  const rank = new Map([...(shares?.shares.keys() ?? [])].map((t, i) => [t, i]));
  const teams = made
    ? [...made].sort((a, b) => (rank.get(a.teamId) ?? 1e9) - (rank.get(b.teamId) ?? 1e9)).map(m => ({ ...m, pricedHours: hours(m.teamId) }))
    : shares ? [...shares.shares].map(([teamId, cents]) => ({ teamId, cents, pricedHours: hours(teamId), installments: teamInstallments(teamId, cents, billSlots, periods, shares.paymentWeight) })) : [];
  const total = made ? teams.reduce((n, t) => n + t.cents, 0) : shares?.totalCents ?? 0;
  return {
    lineId: row.bill_line_id, permitId: row.bill_permit_id, amount: row.bill_amount == null ? null : Number(row.bill_amount),
    plan: row.bill_plan, firstDue: row.bill_first_due, dates: row.bill_dates,
    fullHour: pricing?.fullHour ?? null, permitCost: pricing?.permitCost ?? null,
    totalCents: total, timePriceCents: shares?.timePriceCents ?? null, closing: closingRow(total, pricing?.permitCost ?? null),
    teams,
    dues: made ? [...new Set(teams.flatMap(t => t.installments.map(i => i.dueDate)))].sort() : periods.map(p => p.due),
    allocationId: row.allocation_id,
    mode: row.bill_price_mode ?? DEFAULT_PRICE_MODE,
    kept,
  };
}

/** The live slots as the engine and the bill read them. */
export function liveSlots(loaded: LoadedSchedule, weightOf: WeightOf): { slots: Slot[]; assignments: Map<string, string[]>; stored: StoredSlot[] } {
  const blockIndex = new Map(loaded.time.blockIds.map((id, i) => [id, i]));
  const stored = loaded.slots.filter(s => !s.removed);
  return {
    stored,
    slots: stored.map(s => engineSlotOf(s, s.blockId ? blockIndex.get(s.blockId) ?? 0 : 0, loaded.settings, weightOf)),
    assignments: new Map(stored.map(s => [s.key, s.teamIds])),
  };
}

export interface ScheduleView {
  schedule: {
    id: string; name: string; state: ScheduleRow['state']; startsOn: string; endsOn: string; version: number;
    settings: ScheduleSettings; startedFromPermitId: string | null; startedFromScheduleId: string | null;
    replyBy: string | null; changedSinceSent: boolean;
    sent: { at: string; by: string | null } | null; finalized: { at: string; by: string | null } | null;
    /** S6·10: a house league season's own time (mig 575) — Schedules reads it, marked, and changes it only in House league's
     *  time. Null = the club's time. */
    leagueSeason: OwnSeason | null;
  };
  /** Each block with the permit it came from (`permitId`), so Settings… keeps every row's permit through a regenerate. */
  time: { blocks: ScheduleBlock[]; datesOff: DateOff[] };
  /** Names of the parks a date off names that no row uses (not in `places`), so a printed note can still say them. */
  offParkNames: Record<string, string>;
  /** Each facility with how it splits (Club schedules Stage 2: 1 not split, 2 two sides, 4 four quarters). */
  places: { venueId: string; venueName: string; facilities: { id: string; name: string; sections?: FieldSections }[] }[];
  teams: { id: string; name: string; groupId: string | null; groupName: string | null; color: string | null; season: ClubTeam['season'] }[];
  slots: SlotView[];
  fairness: {
    totals: { slots: number; seats: number; handedOut: number; open: number; held: number; short: number; clashes: number;
      /** Given's "of": the seats, and the slots given to a team that a booking holds (left out of the seats while the rules
       *  avoid bookings) — so the tile never reads "15 of 0" (stage 5, small defect 1). Equal to `seats` when nothing clashes. */
      givenOf?: number };
    teams: TeamResult[];
  };
  bill: BillView | null;
  /**
   * What the schedule's permit prices the time at (Ask 23 — Fair shares counts the bill beside the slots once a permit
   * stands behind it, and Bill the teams opens filled in from it): an hour of a full field, the permit's cost, its name
   * and its budget line. MONEY: null unless `canMoney` (as `bill` is), and null without a permit.
   * A schedule on several permits (Session C): `permits` are the permits that price its rows, each with its own hour;
   * `permitCost` is what they cost together (null when one has no cost); `lineId` is the line of the permit with the
   * most priced time (N6 A), named by `lineFrom` when the permits sit on more than one line.
   */
  pricing: SchedulePricing | null;
  /** The permits behind the schedule's rows, still the club's, in the order their time starts — the top line's doors (13c
   *  C4; a schedule on several permits, the drawing's tab 6: "From the permits A › and B ›"). Names only, never money;
   *  empty for a schedule with no permit. */
  fromPermits: { id: string; name: string }[];
  /** The club's team order — the order every bill shares its rounding cents in (`computeBill`, the send); a screen that
   *  works a bill out passes it, so its table and what Finalize bills agree to the cent. */
  teamOrder: string[];
  /** Each rep team's place in the club's one order (Team Structure Stage 3b): the lists a person reads order and band by it
   *  (`bandTeams`), never by `teamOrder`. Absent when the view was read without the club, or the read failed. */
  teamPlaces?: Record<string, TeamPlace>;
  /** The order's age and label steps ran (the club has checked its age groups). */
  teamsOrdered?: boolean;
  /** The club has levels: the lists band by level. */
  teamsHaveLevels?: boolean;
  /** Club schedules Stage 3: team id → the days it has a game, for the teams of a sharing or same-time rule only, while
   *  "never on a game day" is on — a reason the per-rule report gives ("13U AA has a game day"). Absent otherwise. */
  gameDays?: Record<string, string[]>;
  canMoney: boolean;
  /** The club has house league: a slot's Give it to offers House league under Programs (Stage 11b, h3). */
  houseLeague: boolean;
  /** Board Ready Stage 5 Part 2: each club event holding a slot here, by its holder id (`event:{id}`), with its name — the
   *  grid's holder line and the slot window's "Held by". */
  eventNames: Record<string, string>;
  /** The club's events Give it to may offer here (ruling 4), for a reader who opens Events: not cancelled, at one of the
   *  schedule's venues, on one of its days. The window lists a slot only its own day's events at its venue. Empty otherwise. */
  events: GivableEvent[];
  /** The reader opens Events: an event's slot carries a door into it. */
  opensEvents: boolean;
  /** The asks waiting on this schedule, oldest first (Stage 11d part B — the callout, the ringed Sundays, the slot window). */
  asks: ScheduleAsk[];
  /** MONEY — null unless `canMoney` and the schedule has made its bill: what each team pays for its time, in cents (its
   *  bills from the schedule less their credits, less the money given back on it — `scheduleTeamPays`), so Fair shares'
   *  Bill reads what Money › Club reads (Stage 11d, Not drawn: Fair shares). */
  pays: Record<string, number> | null;
  /** MONEY — empty unless `pays` is read: the Sundays each team handed back with no money settled (Fair shares' note, D4),
   *  and whether money already came off the team's bill some other way (its note can't say "its bill stays" then). */
  kept: (KeptHandBack & { billMoved: boolean })[];
}

/** A waiting ask on the schedule (Stage 11d part B, specimen 3 — Asks 3, 4; part C's late ask). */
export interface ScheduleAsk {
  id: string; teamId: string; teamName: string;
  /** A LATE ask (part C, Ask 12): money for Sundays the team already handed back — their time is open, so none is ringed. */
  late: boolean;
  /** Club days: when it was asked; for a late ask, when the team handed the Sundays back. */
  askedOn: string; handedBackOn: string | null;
  askedBy: string | null;
  /** MONEY: the figure, null for a reader without the club's Accounting (part A's bell leaves it out the same way). */
  cents: number | null;
  count: number; weekday: number | null;
  /** The Sundays it counts, as they stand (a waiting ask: those still to come the team still holds — Ask 7), in order. */
  sundays: { slotId: string | null; startsAt: string; venueId: string | null; facilityId: string | null; sectionMask?: number }[];
}

/** A slot house league holds, as the club's schedule reads it. */
export interface HouseLeagueSlot {
  use: string | null; division: string | null; practiceTeams: string[];
  games: { count: number; published: boolean } | null;
}

/**
 * The slots a regenerate keeps for house league (`leagueKeptSlots`): those with a game on them (not cancelled or
 * postponed) or a practice (not cancelled). A failed read throws: it never reads as nothing saved.
 */
export async function savedForHouseLeague(orgId: string, stored: readonly StoredSlot[]): Promise<Map<string, StoredSlot>> {
  const ids = stored.filter(s => s.teamIds.some(isProgramHolder)).map(s => s.id);
  if (!ids.length) return new Map();
  const [games, practices] = await Promise.all([
    fetchAllIn<{ slot_use_id: string }>(ids, (c, a, b) => supabaseAdmin
      .from('league_games').select('slot_use_id').eq('org_id', orgId).in('slot_use_id', c)
      .neq('status', 'cancelled').neq('status', 'postponed').order('id').range(a, b)),
    fetchAllIn<{ club_schedule_slot_id: string }>(ids, (c, a, b) => supabaseAdmin
      .from('league_practices').select('club_schedule_slot_id').eq('org_id', orgId).in('club_schedule_slot_id', c)
      .neq('status', 'cancelled').order('id').range(a, b)),
  ]);
  return leagueKeptSlots(stored, new Set([...games.map(g => g.slot_use_id), ...practices.map(x => x.club_schedule_slot_id)]));
}

/** House league's slots as the club's schedule reads them (Stage 11b): each one's use ("U12 games"), and the teams with a
 *  live practice on it still to come — and, 9d-2b Part 5, the games on it still to come and on (a slot is one division's
 *  game time, so they are all published or all draft). The club never divides house league's time; it only reads how. */
async function houseLeagueSlots(orgId: string, slotIds: readonly string[]): Promise<Map<string, HouseLeagueSlot>> {
  const out = new Map<string, HouseLeagueSlot>();
  if (!slotIds.length) return out;
  const now = new Date().toISOString();
  const [uses, practices, games] = await Promise.all([
    fetchAllIn<{ slot_id: string; kind: 'games' | 'practices'; league_divisions: { name: string } | null }>(slotIds, (c, a, b) => supabaseAdmin
      .from('league_slot_uses').select('slot_id, kind, league_divisions ( name )').eq('org_id', orgId).in('slot_id', c).order('slot_id').range(a, b)),
    fetchAllIn<{ club_schedule_slot_id: string; league_teams: { name: string } | null }>(slotIds, (c, a, b) => supabaseAdmin
      .from('league_practices').select('club_schedule_slot_id, league_teams ( name )').eq('org_id', orgId).in('club_schedule_slot_id', c)
      .eq('status', 'scheduled').gt('scheduled_at', now).order('id').range(a, b)),
    fetchAllIn<{ slot_use_id: string; league_divisions: { schedule_published_at: string | null } | null }>(slotIds, (c, a, b) => supabaseAdmin
      .from('league_games').select('slot_use_id, league_divisions ( schedule_published_at )').eq('org_id', orgId).in('slot_use_id', c)
      .eq('status', 'scheduled').gt('scheduled_at', now).order('id').range(a, b)),
  ]);
  for (const id of slotIds) out.set(id, { use: null, division: null, practiceTeams: [], games: null });
  for (const g of games) {
    const slot = out.get(g.slot_use_id)!;
    slot.games = { count: (slot.games?.count ?? 0) + 1, published: !!g.league_divisions?.schedule_published_at };
  }
  for (const u of uses) {
    const slot = out.get(u.slot_id)!;
    slot.use = u.league_divisions ? houseLeagueUse(u.league_divisions.name, u.kind) : null;
    slot.division = u.league_divisions?.name ?? null;
  }
  for (const p of practices) if (p.league_teams) out.get(p.club_schedule_slot_id)!.practiceTeams.push(p.league_teams.name);
  for (const v of out.values()) v.practiceTeams = [...new Set(v.practiceTeams)].sort((x, y) => x.localeCompare(y, 'en-CA', { numeric: true }));
  return out;
}

/**
 * THE TRADED SLOTS (Club schedules Stage 4, Session 4D; drawing tab 5 A, note 1): each slot an accepted coach trade gave to a
 * team that still holds it, with the team it was and when. A slot the club has since given to someone else is no longer the
 * trade's, so it carries no mark. The latest trade wins. A failed read costs the marks, never the page.
 */
async function tradedSlots(orgId: string, scheduleId: string, stored: readonly Pick<StoredSlot, 'id' | 'teamIds'>[]): Promise<Map<string, TradedMark>> {
  const out = new Map<string, TradedMark>();
  if (!stored.length) return out;
  type Row = { slot_id: string | null; side: 'offered' | 'asked'; team_id: string; club_schedule_trades: { offering_team_id: string; asked_team_id: string; closed_at: string | null; kind: string | null } | null };
  const rows = await fetchAll<Row>((a, b) => supabaseAdmin.from('club_schedule_trade_slots')
    .select('slot_id, side, team_id, club_schedule_trades!inner ( offering_team_id, asked_team_id, closed_at, state, schedule_id, kind )')
    .eq('org_id', orgId).eq('club_schedule_trades.schedule_id', scheduleId).eq('club_schedule_trades.state', 'accepted').order('id').range(a, b))
    .catch(e => { console.error('[club-schedule-server] the traded slots could not be read for the schedule page:', e); return [] as Row[]; });
  const holders = new Map(stored.map(s => [s.id, s.teamIds]));
  for (const r of rows) {
    const t = r.club_schedule_trades;
    if (!r.slot_id || !t?.closed_at) continue;
    // The row is the giving team's practice on the slot; the slot went to the trade's other team.
    const to = r.side === 'offered' ? t.asked_team_id : t.offering_team_id;
    if (!holders.get(r.slot_id)?.includes(to)) continue;
    const had = out.get(r.slot_id);
    // Stage 5, Session 5D: a give's one side is the giver's practice; the slot window says "Given by", not "Traded with".
    if (!had || t.closed_at > had.at) out.set(r.slot_id, { fromTeamId: r.team_id, at: t.closed_at, ...(t.kind === 'give' ? { given: true } : {}) });
  }
  return out;
}

/** Each rule member's game days (Stage 3, `ScheduleView.gameDays`): the ticked teams a sharing or same-time rule names
 *  (a group's rule read every ticked team's games, `readRuleGameDays`; only its members' are kept). */
function ruleGameDays(rules: readonly { teamIds: readonly string[]; groupIds: readonly string[] }[], ticked: readonly ClubTeam[], games: ReadonlyMap<string, ReadonlySet<string>>): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const id of new Set(rules.flatMap(r => ruleMembers(r, ticked).map(t => t.id)))) {
    const days = games.get(id);
    if (days?.size) out[id] = [...days].sort();
  }
  return out;
}

/** THE SCHEDULE'S PAGE: the schedule, its time, every slot (held and clashing marked), fairness, the bill. */
export async function scheduleView(orgId: string, loaded: LoadedSchedule, canMoney: boolean, opts: {
  houseLeague?: boolean; familySlotIds?: readonly string[]; events?: boolean;
  /** The club (its age list and cutoffs): the screens' lists of teams take the one order (`teamPlaces`). Absent: no places. */
  org?: AgeOrg;
} = {}): Promise<ScheduleView> {
  const row = loaded.row;
  const permitId = pricePermitOf(row);
  const live = loaded.slots.filter(s => !s.removed);
  const fromMs = Math.min(...live.map(s => Date.parse(s.startsAt)), Date.parse(`${row.starts_on}T00:00:00Z`));
  const toMs = Math.max(...live.map(s => Date.parse(s.endsAt)), Date.parse(`${row.ends_on}T23:59:59Z`));
  // Once the schedule made its bill, a money reader reads the money side — what each team pays and the bill as Finalize
  // made it, in one read — and the plain hand-backs that leave a bill as it was (Stage 11d part B — S11D-05's two numbers).
  const billed = canMoney && row.state === 'final' && !!row.allocation_id;
  // The permits behind its rows (the top line's doors): the prices read their names.
  const fromIds = schedulePermitIds(row, loaded.time.blocks);
  // Stage 3: the teams a sharing or same-time rule names — their game days are a reason the per-rule report gives. Read
  // only for them, and only while "never on a game day" is on (it is the rule that kept them apart); a schedule with no
  // such rule reads no team's bookings here, as before — and then games only (`readRuleGameDays`). A rule naming a group
  // follows the group, whose teams aren't known until `teams` is read alongside, so such a rule reads every ticked team's
  // games and the view keeps its members' (below).
  const ruleRules = loaded.settings.rules;
  const ruleList = ruleRules.avoidGameDays ? [...ruleRules.sharing, ...ruleRules.sameTime] : [];
  const ruleTeamIds = !ruleList.length ? []
    : ruleList.some(r => r.groupIds.length) ? loaded.settings.teamIds
      : loaded.settings.teamIds.filter(id => ruleList.some(r => r.teamIds.includes(id)));
  const [teams, ctx, nameOf, waiting, money, plainBacks, keptRates, ruleGames] = await Promise.all([
    // House league is always named when a slot holds it, whether or not the club still has house league.
    readClubTeams(orgId, { houseLeague: true }),
    // The family's practices are never "a booking already on the books" here: `familyShown` names them by part (Phase 8).
    // 6-4 ruling 1: the ticked teams' own bookings are read only while a rule reads them (never on a game day, never over a
    // booking), so a team's share is measured against what those rules let it hold, as the drafts measured it.
    engineContext(orgId, { slotIds: [...loaded.slots.map(s => s.id), ...(opts.familySlotIds ?? [])], ownSlots: loaded.slots, teamIds: ruleRules.avoidGameDays || ruleRules.avoidBookings ? loaded.settings.teamIds : [], fromMs, toMs, permitId, rowPermits: loaded.time.blocks.map(b => b.permitId), finalSlotsAt: [...new Set(loaded.slots.map(s => s.venueId))] }),
    resolvePersonNamer(orgId, [row.sent_by, row.finalized_by]),
    row.state === 'final' ? waitingAsksOfSchedule(orgId, row.id) : Promise.resolve([]),
    billed ? scheduleMoney(orgId, row.id, row.allocation_id!) : Promise.resolve(null),
    billed ? keptHandBacks(orgId, row.id, new Map(live.map(s => [s.id, s.teamIds]))) : Promise.resolve([]),
    billed ? readKeptRates(orgId, row.id) : Promise.resolve([]),
    // A reason line's read never fails the page (/review 2026-11-27): without it the report gives the other reasons.
    ruleTeamIds.length ? readRuleGameDays(orgId, ruleTeamIds, fromMs, toMs)
      .catch(e => { console.error('[club-schedule-server] the rule teams’ game days could not be read for the schedule page:', e); return null; }) : Promise.resolve(null),
  ]);
  // A permit only the fallback names (no row came from it, and it doesn't price the time): its name, read alone.
  const unread = fromIds.filter(id => !ctx.prices.names.has(id));
  const names = unread.length ? new Map([...ctx.prices.names, ...(await readPrices(orgId, null, unread)).names]) : ctx.prices.names;
  const { slots, assignments, stored } = liveSlots(loaded, ctx.prices.weightOf);
  const billSlots = billSlotsOf(slots, assignments, ctx.prices.priceKeyOf);
  const pricing = canMoney ? schedulePricing(row, ctx.prices, billSlots, permitId) : null;
  const held = heldSlots(slots, ctx.pool, ctx.mineSince);
  const placeIdsHere = [...new Set([...loaded.time.blocks.map(b => b.venueId), ...stored.map(s => s.venueId)])];
  const [houseLeagueOf, eventNameOf, givable, tradedOf] = await Promise.all([
    houseLeagueSlots(orgId, stored.filter(s => s.teamIds.some(isProgramHolder)).map(s => s.id)),
    // Board Ready Stage 5 Part 2: the events holding slots here are named whoever reads (the slot is theirs either way);
    // Give it to's events only for a reader who opens Events.
    readEventNames(orgId, stored.flatMap(s => s.teamIds.filter(isEventHolder).map(h => eventIdOf(h)!))),
    opts.events ? readGivableEvents(orgId, placeIdsHere, row.starts_on, row.ends_on) : Promise.resolve([]),
    // Stage 4, Session 4D: a trade is made only on a final schedule (the locked step), so only one reads its marks.
    tradedSlots(orgId, row.id, row.state === 'final' ? stored : []),
  ]);
  const teamById = new Map(teams.map(t => [t.id, t]));
  const ticked = loaded.settings.teamIds.map(id => teamById.get(id)).filter((t): t is ClubTeam => !!t);
  const tickedIds = new Set(ticked.map(t => t.id));
  const inSlots = [...new Set(stored.flatMap(s => s.teamIds))].filter(id => !tickedIds.has(id)).map(id => teamById.get(id)).filter((t): t is ClubTeam => !!t);
  const allTeams = [...ticked, ...inSlots];
  // Where each rep team sits in the club's ONE order (Team Structure Stage 3b, tab 5): the lists a person reads (Fair shares,
  // the bill, By team, the export) band and order by it. The engine and the bill's rounding keep `teamOrder` (readClubTeams'
  // own order), so a stored schedule reads back exactly as it was built. A failed read costs the order, never the view.
  const placedP = opts.org
    ? readTeamPlacesByIds(opts.org, allTeams.filter(t => !t.program).map(t => t.id))
      .catch(e => { console.error('[club-schedule] the team order could not be read:', e); return null; })
    : Promise.resolve(null);
  const avoid = loaded.settings.rules.avoidBookings;
  // A slot locked or moved by hand is kept whatever holds it: it counts as a seat, never as left out.
  const kept = new Set(stored.filter(keptAsStored).map(s => s.key));
  // A club event's slot, and house league's while it is unticked, are no team's seat as they stand: the shares leave them out.
  const eventKeys = outsideKeys(stored, loaded.settings.teamIds.some(isProgramHolder), new Set(stored.filter(s => s.teamIds.some(isProgramHolder)).map(s => s.key)));
  const seatable = seatSlots(slots, eventKeys);
  const counts = seatCounts(seatable, loaded.settings, held, kept);
  const seats = counts.capacity;
  const sizeOf = teamSlotSizes(seatable, ticked, loaded.settings.rules);
  // ⚖ 6-4 ruling 1 (owner 2026-12-13): each team is measured against its share held to what the club's rules let it hold
  // (`measuredTargets`, the drafts' own measure) — the Teams short of time tile, the page line, Gaps and the coach's trades
  // read it. Only the measure: the slots a team holds, and the bill priced from them, are read as stored.
  const measureInput: EngineInput = {
    slots, teams: ticked, settings: loaded.settings, held, teamBookings: ctx.teamBookings,
    fixed: new Map(stored.filter(keptAsStored).map(s => [s.key, s.teamIds.filter(id => tickedIds.has(id))])), outside: eventKeys,
  };
  const targets = measuredTargets(measureInput, shareTargets(ticked, loaded.settings, counts, { sizeOf }), sizeOf);
  const results = teamResults(slots, assignments, allTeams, targets);
  // Slots given to a team — a shared slot once (Stage 11c: "Handed out 250 of 300").
  const handedOut = stored.filter(s => s.teamIds.length > 0 && !eventKeys.has(s.key)).length;
  const clashes = slots.filter(s => held.has(s.key) && (assignments.get(s.key) ?? []).length).length;
  // Given's total counts what the seats leave out but a team was given anyway (a clash): never fewer than it gives.
  const givenHeld = avoid ? stored.filter(s => s.teamIds.length > 0 && !eventKeys.has(s.key) && held.has(s.key) && !kept.has(s.key)).length : 0;
  const placeIds = [...new Set(loaded.time.blocks.map(b => b.venueId))];
  const leagueSeason = row.league_season_id ? (await ownSeasons(orgId, [row.league_season_id])).get(row.league_season_id) ?? null : null;
  return {
    schedule: {
      leagueSeason,
      id: row.id, name: row.name, state: row.state, startsOn: row.starts_on, endsOn: row.ends_on, version: row.version,
      settings: loaded.settings, startedFromPermitId: row.started_from_permit_id, startedFromScheduleId: row.started_from_schedule_id,
      replyBy: row.reply_by, changedSinceSent: row.changed_since_sent,
      sent: row.sent_at ? { at: row.sent_at, by: nameOf(row.sent_by) } : null,
      finalized: row.finalized_at ? { at: row.finalized_at, by: nameOf(row.finalized_by) } : null,
    },
    time: { blocks: [...loaded.time.blocks], datesOff: [...loaded.time.datesOff] },
    offParkNames: Object.fromEntries([...new Set(loaded.time.datesOff.flatMap(d => d.venueIds ?? []))]
      .filter(v => !placeIds.includes(v) && ctx.places.venueName.has(v)).map(v => [v, ctx.places.venueName.get(v)!])),
    places: placeIds.map(v => ({
      venueId: v, venueName: ctx.places.venueName.get(v) ?? '',
      facilities: (ctx.places.byVenue.get(v) ?? []).map(f => ({ id: f, name: ctx.places.facilityName.get(f) ?? '', sections: ctx.places.sectionsOf.get(f) ?? 1 })),
    })),
    teams: allTeams.map(t => ({ id: t.id, name: t.name, groupId: t.groupId, groupName: t.groupName, color: t.color, season: t.season })),
    teamOrder: teams.map(t => t.id),
    ...await placedP.then(placed => (placed ? {
      teamPlaces: Object.fromEntries(placed.places),
      teamsOrdered: placed.ordered,
      teamsHaveLevels: placed.levels.length > 0,
    } : {})),
    ...(ruleGames ? { gameDays: ruleGameDays(ruleList, ticked, ruleGames) } : {}),
    slots: stored.map((s, i) => {
      const e = slots[i];
      const h = held.get(s.key);
      return {
        id: s.id, key: s.key, venueId: s.venueId, facilityId: s.facilityId, sectionMask: s.sectionMask, startsAt: s.startsAt, endsAt: s.endsAt,
        day: e.day, weekday: e.weekday, week: e.week, startClock: e.startClock, endClock: e.endClock, prime: e.prime, weight: e.weight,
        teamIds: s.teamIds, locked: s.locked, movedByHand: s.movedByHand, pricePermitId: billSlots[i].permitId ?? null, rowPermitId: s.permitId,
        handedBack: s.handedBack ? { at: s.handedBack.at, teamId: s.handedBack.teamId } : null,
        heldBy: h ? { ownerName: h.ownerName, kind: h.kind ?? null, startMs: h.startMs, endMs: h.endMs } : null,
        clash: !!h && s.teamIds.length > 0,
        houseLeague: s.teamIds.some(isProgramHolder) ? houseLeagueOf.get(s.id) ?? { use: null, division: null, practiceTeams: [], games: null } : null,
        letGoBy: s.teamIds.length ? null : s.letGoBy ?? null,
        traded: tradedOf.get(s.id) ?? null,
      };
    }),
    fairness: {
      totals: {
        slots: slots.length, seats, handedOut, open: Math.max(0, seats - (handedOut - givenHeld)), held: avoid ? slots.filter(s => held.has(s.key) && !kept.has(s.key)).length : 0,
        short: results.reduce((n, r) => n + r.short, 0), clashes, givenOf: seats + givenHeld,
      },
      teams: results,
    },
    // The bill and its money read only to a money reader (stripped on the server, as a permit's money is); once made, the
    // bill Finalize made.
    // A bill whose rows can't be read (none came back) falls back to the time priced now, never an empty bill (/review).
    bill: canMoney ? billViewOf(row, computeBill(row, billSlots, ctx.prices.hourOf, teams.map(t => t.id)), pricing, money?.made.length ? money.made : null, keptRates) : null,
    pricing,
    fromPermits: fromIds.filter(id => names.has(id)).map(id => ({ id, name: names.get(id)! })),
    canMoney,
    houseLeague: !!opts.houseLeague,
    opensEvents: !!opts.events,
    // Named only to a reader who opens Events (/review 2026-11-28, the /legal rule for clash lines): else "A club event".
    eventNames: Object.fromEntries([...eventNameOf].map(([id, e]) => [eventHolder(id), opts.events ? e.name : SCHEDULE_SCREEN_WORDS.aClubEvent])),
    events: givable.map(e => ({ id: e.id, name: e.name, startsOn: e.startsOn, endsOn: e.endsOn, venueId: e.venueId, when: eventTime({ allDay: e.allDay, startTime: e.startTime, endTime: e.endTime }) })),
    // An ask with no Sunday left to count (every one started, or came back to the team) lapses at the next sweep, and
    // Accept refuses it: a callout whose Answer can only refuse is a dead end, so it isn't shown (Payment requests keeps it).
    asks: waiting.filter(a => a.count > 0).map(a => ({
      id: a.id, teamId: a.teamId, teamName: a.teamName, late: !!a.lateFor,
      askedOn: clubDay(a.askedAt), handedBackOn: a.handedBackAt ? clubDay(a.handedBackAt) : null, askedBy: a.askedByName,
      cents: canMoney ? a.cents : null, count: a.count, weekday: a.weekday,
      sundays: a.sundays.map(s => ({ slotId: s.slotId, startsAt: s.startsAt, venueId: s.venueId, facilityId: s.facilityId, ...maskProp(s.sectionMask) })),
    })),
    pays: money ? Object.fromEntries([...money.teams].map(([t, p]) => [t, p.pays])) : null,
    kept: plainBacks.map(k => {
      const p = money?.teams.get(k.teamId);
      return { ...k, billMoved: !!p && p.pays !== p.billed };
    }),
  };
}

/**
 * A SCHEDULE'S ADDED PARTS, read for its page (Phase 8): each part's row facts and its own view — read beside the
 * schedule's, with the family's slot ids, so neither reads the other's practices as bookings. The page lays them in with
 * `familyShown`. Oldest part first. A part's bill reads as the schedule's does — to a money reader only (`canMoney`): its Bill
 * the teams window ("Bill it…" / "Change…", Session 3) opens on it. A sent part TAKEN OFF (no practices left, nothing waiting
 * to send — `partIsGone`) leaves the page; its row, bill and send record stay (11-17 ruling). `changesOf`: a sent part's own
 * changes waiting for Send the changes, as Needs attention lists them.
 */
export async function readParts(orgId: string, parent: LoadedSchedule, opts: {
  houseLeague?: boolean; canMoney?: boolean; events?: boolean;
  /** The club: each part's lists take the one order (`scheduleView`'s `org`). */
  org?: AgeOrg;
  /** False: a reader who can't open Rep Teams is not shown a part that holds rep teams (the parent's own gate, for each part). */
  repTeams?: boolean;
  changesOf?: (part: LoadedSchedule) => Promise<{ teams: PartRead['changes'] }>;
} = {}): Promise<{ parts: PartRead[]; familySlotIds: string[] }> {
  const ids = await fetchAll<{ id: string }>((a, b) => supabaseAdmin.from('club_schedules').select('id')
    .eq('org_id', orgId).eq('part_of_schedule_id', parent.row.id).order('created_at').order('id').range(a, b));
  if (!ids.length) return { parts: [], familySlotIds: [] };
  const loaded = (await Promise.all(ids.map(x => loadSchedule(orgId, x.id)))).filter((x): x is LoadedSchedule => !!x)
    .filter(l => opts.repTeams !== false || !touchesRepTeams(l))
    .filter(l => !partIsGone({ state: l.row.state, changedSinceSent: l.row.changed_since_sent, liveSlots: l.slots.filter(s => !s.removed).length }));
  if (!loaded.length) return { parts: [], familySlotIds: [] };
  const familySlotIds = [parent, ...loaded].flatMap(l => l.slots.map(s => s.id));
  const [views, changes] = await Promise.all([
    Promise.all(loaded.map(l => scheduleView(orgId, l, !!opts.canMoney, { houseLeague: opts.houseLeague, familySlotIds, events: opts.events, org: opts.org }))),
    Promise.all(loaded.map(l => (opts.changesOf && l.row.state === 'final' && l.row.changed_since_sent ? opts.changesOf(l) : Promise.resolve(null)))),
  ]);
  return {
    familySlotIds,
    parts: loaded.map((l, i) => ({
      id: l.row.id, label: l.row.part_label ?? l.row.name, state: l.row.state, version: l.row.version,
      startsOn: l.row.starts_on, endsOn: l.row.ends_on, sent: l.row.sent_at ? { at: l.row.sent_at } : null,
      billed: !!l.row.bill_plan || !!l.row.allocation_id, billDismissed: !!l.row.bill_dismissed_at, changedSinceSent: l.row.changed_since_sent,
      changes: changes[i]?.teams ?? [], view: views[i],
    })),
  };
}

// ── The list (specimen 4) ────────────────────────────────────────────────────────────────────────

export interface ScheduleListRow {
  id: string; name: string; state: ScheduleRow['state']; changedSinceSent: boolean; startsOn: string; endsOn: string;
  band: 'in_use' | 'coming_up' | 'ended';
  places: string[]; teams: number; handedOut: number; open: number;
  /** Each `places` entry's venue (same order), so the list can link the venue's name to its page (Club seats Stage 1C, ruling 4). */
  placeVenues: { venueId: string; venue: string }[];
  /** It hands time to rep teams (its ticks or its slots) — a member who can't open Rep Teams isn't shown it (11b review). */
  repTeams: boolean;
  /** S6·10: a house league season's own time, marked "House league's own · {season}". Null = the club's time. */
  leagueSeason: OwnSeason | null;
  lastSent: { at: string; by: string | null } | null;
}

/**
 * THE SCHEDULES LIST. An added part (Phase 8) is never a row of its own: it is read here only to be ROLLED INTO the schedule
 * it was added to — its slots in the counts, its places and teams with the schedule's, its dates widening the band, and
 * "Changed since sent" while it waits to be sent.
 */
export async function scheduleList(orgId: string): Promise<ScheduleListRow[]> {
  // parts-ok: every row is read, and a part is folded into its parent below — never listed.
  const all = await fetchAll<Pick<ScheduleRow, 'id' | 'name' | 'state' | 'starts_on' | 'ends_on' | 'settings' | 'changed_since_sent' | 'sent_at' | 'sent_by' | 'part_of_schedule_id' | 'league_season_id'>>((a, b) => supabaseAdmin
    .from('club_schedules').select('id, name, state, starts_on, ends_on, settings, changed_since_sent, sent_at, sent_by, part_of_schedule_id, league_season_id').eq('org_id', orgId).order('id').range(a, b));
  const rows = all.filter(r => !r.part_of_schedule_id);
  if (!rows.length) return [];
  const partsOf = new Map<string, typeof all>();
  for (const x of all) if (x.part_of_schedule_id) (partsOf.get(x.part_of_schedule_id) ?? partsOf.set(x.part_of_schedule_id, []).get(x.part_of_schedule_id)!).push(x);
  const ids = all.map(r => r.id);
  const [blocks, slots, places, seasons] = await Promise.all([
    fetchAllIn<{ schedule_id: string; org_venue_id: string; org_time_block_facilities: BlockFacilityRow[] | null }>(ids, (c, a, b) => supabaseAdmin
      .from('org_time_blocks').select('schedule_id, org_venue_id, org_time_block_facilities(facility_id)').eq('org_id', orgId).in('schedule_id', c).order('id').range(a, b)),
    fetchAllIn<{ schedule_id: string; club_schedule_slot_teams: { team_id: string }[] | null; club_schedule_slot_programs: ProgramEmbed; club_schedule_slot_events: EventEmbed }>(ids, (c, a, b) => supabaseAdmin
      .from('club_schedule_slots').select(`schedule_id, ${HOLDER_EMBEDS}`).eq('org_id', orgId).in('schedule_id', c).is('removed_at', null).order('id').range(a, b)),
    readClubPlaces(orgId),
    ownSeasons(orgId, rows.map(r => r.league_season_id).filter((x): x is string => !!x)),
  ]);
  const nameOf = await resolvePersonNamer(orgId, rows.map(r => r.sent_by));
  const today = tournamentToday();
  return rows.map(r => {
    const parts = partsOf.get(r.id) ?? [];
    const family = new Set([r.id, ...parts.map(x => x.id)]);
    const teamIds = [...new Set([r, ...parts].flatMap(x => { const s = readScheduleSettings(x.settings); return s.ok ? s.value.teamIds : []; }))];
    const startsOn = [r, ...parts].reduce((d, x) => (x.starts_on < d ? x.starts_on : d), r.starts_on);
    const endsOn = [r, ...parts].reduce((d, x) => (x.ends_on > d ? x.ends_on : d), r.ends_on);
    const mine = slots.filter(s => family.has(s.schedule_id));
    // A slot handed out is one a team has, however many share it (Stage 11c); an open one has nobody.
    const handedOut = mine.filter(s => holdersOf(s).length > 0).length;
    const placeWords = blocks.filter(b => family.has(b.schedule_id)).map(b => {
      const venue = places.venueName.get(b.org_venue_id) ?? '';
      // In the venue's order and said as the page says it: "Lakeshore Dome · Fields 1–6" (/design, 2026-10-11).
      // Each field once: a row in parts holds a facility row per part (mig 541).
      const facilities = blockPlaces(b.org_time_block_facilities).facilityIds.map(id => places.facilityName.get(id)).filter((x): x is string => !!x)
        .sort((x, y) => x.localeCompare(y, 'en-CA', { numeric: true }));
      // dot-join-ok: one place: the venue, then its fields (two items)
      return { words: facilities.length ? `${venue} · ${facilities.length >= 3 ? facilityListWords(facilities) : facilities.join(', ')}` : venue, venueId: b.org_venue_id as string, venue };
    });
    const placeList = [...new Map(placeWords.map(w => [w.words, w])).values()];
    return {
      id: r.id, name: r.name, state: r.state, changedSinceSent: r.changed_since_sent || parts.some(x => x.state !== 'final' || x.changed_since_sent), startsOn, endsOn,
      band: endsOn < today ? 'ended' as const : startsOn > today ? 'coming_up' as const : 'in_use' as const,
      places: placeList.map(w => w.words), placeVenues: placeList.map(w => ({ venueId: w.venueId, venue: w.venue })), teams: teamIds.length,
      handedOut, open: Math.max(0, mine.length - handedOut),
      repTeams: teamsOnly(teamIds).length > 0 || mine.some(s => (s.club_schedule_slot_teams ?? []).length > 0),
      lastSent: r.sent_at ? { at: r.sent_at, by: nameOf(r.sent_by) } : null,
      leagueSeason: r.league_season_id ? seasons.get(r.league_season_id) ?? null : null,
    };
  }).sort((a, b) => a.startsOn.localeCompare(b.startsOn) || a.name.localeCompare(b.name));
}

// ── The writers ──────────────────────────────────────────────────────────────────────────────────

/** A schedule's time as `club_schedule_save` takes it. */
export function timePayload(time: ScheduleTime & { blockIds?: (string | null)[] }) {
  return {
    startsOn: time.startsOn, endsOn: time.endsOn,
    blocks: time.blocks.map((b, i) => ({
      id: time.blockIds?.[i] ?? null, venueId: b.venueId, facilityIds: b.facilityIds, weekdays: b.weekdays,
      // A field named in parts (Stage 2, mig 544's save): one block-facility row per part; absent, the field whole.
      ...(b.parts && Object.keys(b.parts).length ? { parts: b.parts } : {}),
      startTime: clock(b.startTime), endTime: clock(b.endTime), fromDate: b.fromDate, untilDate: b.untilDate,
      // Absent (a request that never said) keeps the row's permit in the save; null (a typed row) clears it.
      ...(b.permitId === undefined ? {} : { permitId: b.permitId }),
    })),
    // Absent parks (a request that never said: a tab from before mig 488) keeps what the day names in the save; a list is
    // its parks, and an empty one All venues.
    datesOff: time.datesOff.map(d => ({ day: d.day, note: d.note, ...(d.venueIds === undefined ? {} : { venueIds: [...d.venueIds] }) })),
  };
}

/** Every slot of the time, with the teams a draft (or a kept slot) gives it — what `club_schedule_save` stores. */
export function slotsPayload(slots: readonly Slot[], assignments: ReadonlyMap<string, readonly string[]>, kept: ReadonlyMap<string, StoredSlot>) {
  return slots.map(s => {
    const k = kept.get(s.key);
    // House league goes as the slot's program, never as a team (Stage 11b; the floor refuses both, `slot_both`). A club
    // event's slot keeps its event (F8): the save never writes the event table, so the hold stays as long as the slot does.
    const held = storedHolders(k && keptAsStored(k) ? k.teamIds : [...(assignments.get(s.key) ?? [])]);
    return {
      venueId: s.venueId, facilityId: s.facilityId, sectionMask: maskOf(s.sectionMask), startsAt: new Date(s.startMs).toISOString(), endsAt: new Date(s.endMs).toISOString(),
      blockIndex: s.blockIndex,
      teamIds: held.teamIds, program: held.program,
      locked: k?.locked ?? false, movedByHand: k?.movedByHand ?? false,
    };
  });
}

/** A writer's answer: the step's own, or a refusal in words (the floor's raise, or the step's code). */
async function runStep<T extends { ok: boolean; code?: string }>(call: PromiseLike<{ data: unknown; error: unknown }>): Promise<{ ok: true; out: T } | { ok: false; response: Response }> {
  const { data, error } = await call;
  if (error) {
    const said = floorRefusal(error);
    if (said) return { ok: false, response: said };
    throw error;
  }
  const r = data as T;
  return r.ok ? { ok: true, out: r } : { ok: false, response: stepRefusal(r, () => 'A team') };
}

/** One save through the one step. Answers the new version, or a refusal in words. */
export async function saveScheduleStep(orgId: string, scheduleId: string | null, actor: string, version: number, data: Record<string, unknown>): Promise<{ ok: true; id: string; version: number } | { ok: false; response: Response }> {
  const r = await runStep<{ ok: boolean; id: string; version: number }>(
    supabaseAdmin.rpc('club_schedule_save', { p_org: orgId, p_schedule: scheduleId, p_actor: actor, p_version: version, p_data: data }));
  return r.ok ? { ok: true, id: r.out.id, version: r.out.version } : r;
}

/** Hand edits on the grid through the one step (Ask 13). */
export async function editSlotsStep(orgId: string, scheduleId: string, actor: string, version: number, edits: { slotId: string; teamIds?: string[]; locked?: boolean; movedByHand?: boolean }[]): Promise<{ ok: true; version: number } | { ok: false; response: Response }> {
  // An edit that names the slot's holders names them whole: its teams, and House league as its program (Stage 11b).
  const stored = edits.map(e => (e.teamIds ? { ...e, ...storedHolders(e.teamIds) } : e));
  const r = await runStep<{ ok: boolean; version: number }>(
    supabaseAdmin.rpc('club_schedule_edit_slots', { p_org: orgId, p_schedule: scheduleId, p_actor: actor, p_version: version, p_edits: stored }));
  return r.ok ? { ok: true, version: r.out.version } : r;
}

/** The club's teams by id, for words. */
export const teamNamer = (teams: readonly { id: string; name: string }[]) => (id: string) => teams.find(t => t.id === id)?.name ?? 'A team';

export { refusal as schedulerRefusal };

// ── A schedule's time, off a request ─────────────────────────────────────────────────────────────

/**
 * A row's parts off a request (Stage 2): absent or empty → undefined (every field whole); a shape the row can't hold →
 * false. Whether the field's split offers each part is `checkTime`'s (it has the places).
 */
export function readPartsBody(raw: unknown, facilityIds: readonly string[]): Record<string, number[]> | undefined | false {
  if (raw == null) return undefined;
  if (typeof raw !== 'object' || Array.isArray(raw)) return false;
  const out: Record<string, number[]> = {};
  for (const [f, list] of Object.entries(raw as Record<string, unknown>)) {
    if (!facilityIds.includes(f) || !Array.isArray(list)) return false;
    if (!list.length) continue;
    const masks = [...new Set(list)];
    if (!masks.every(m => Number.isInteger(m) && m !== WHOLE && STORABLE_MASKS.includes(m as number))) return false;
    for (let i = 0; i < masks.length; i++) for (let j = i + 1; j < masks.length; j++) if (partsOverlap(masks[i] as number, masks[j] as number)) return false;
    out[f] = sortMasks(masks as number[]);
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * The time New schedule (or Settings…) sends: its dates, its rows of days and hours (blocks), its dates off. Every field
 * checked and every refusal a sentence. The facilities are checked against the club's places by `checkTime`.
 */
export function readTimeBody(body: Record<string, unknown>): { ok: true; time: ScheduleTime & { blockIds: (string | null)[] } } | Refused {
  const bad = (error: string) => no('bad_time', error);
  const startsOn = body.startsOn, endsOn = body.endsOn;
  if (typeof startsOn !== 'string' || !isCalendarDate(startsOn) || typeof endsOn !== 'string' || !isCalendarDate(endsOn)) return bad('Give the schedule its first and last day.');
  if (endsOn < startsOn) return bad('The last day is before the first.');
  if ((Date.parse(endsOn) - Date.parse(startsOn)) / 86_400_000 > 400) return bad('A schedule runs at most 400 days.');
  if (!Array.isArray(body.blocks) || !body.blocks.length || body.blocks.length > 40) return no('no_time', R.noTime);
  const blocks: ScheduleBlock[] = [], blockIds: (string | null)[] = [];
  for (const raw of body.blocks as Record<string, unknown>[]) {
    const venueId = raw?.venueId, facilityIds = raw?.facilityIds, weekdays = raw?.weekdays;
    if (!isUuid(venueId)) return bad('Each row of hours needs its venue.');
    if (!Array.isArray(facilityIds) || !facilityIds.every(isUuid)) return bad('Pick the facilities again.');
    if (!Array.isArray(weekdays) || !weekdays.length || !weekdays.every(d => Number.isInteger(d) && d >= 1 && d <= 7)) return bad('Each row of hours needs its days.');
    if (!isClock(raw.startTime) || !isClock(raw.endTime) || raw.endTime <= raw.startTime) return bad('Each row of hours needs a start and a later end.');
    const fromDate = typeof raw.fromDate === 'string' && isCalendarDate(raw.fromDate) ? raw.fromDate : null;
    const untilDate = typeof raw.untilDate === 'string' && isCalendarDate(raw.untilDate) ? raw.untilDate : null;
    const id = isUuid(raw.id) ? raw.id : null;
    // A field named in PARTS (Stage 2): `{ facilityId: [masks] }`, each a field of the row, each mask one a field can hold,
    // never the whole field beside its part, never two parts over one piece of ground (mig 541's trigger refuses both too).
    const parts = readPartsBody(raw.parts, facilityIds as string[]);
    if (parts === false) return bad('Pick the facilities again.');
    // The permit the row came from (mig 487): none for a typed row; the route checks it is still the club's (`permitGone`).
    if (raw.permitId != null && raw.permitId !== '' && !isUuid(raw.permitId)) return bad('Pick the permits again.');
    // A request that leaves `permitId` out (a browser tab from before mig 487) stays undefined, so the save keeps what is stored.
    const permitId = raw.permitId === undefined ? undefined : isUuid(raw.permitId) ? raw.permitId : null;
    blocks.push({ id: id ?? `new-${blocks.length}`, venueId, permitId, facilityIds: [...new Set(facilityIds as string[])], ...(parts ? { parts } : {}), weekdays: [...new Set(weekdays as number[])].sort((a, b) => a - b), startTime: raw.startTime, endTime: raw.endTime, fromDate, untilDate });
    blockIds.push(id);
  }
  const datesOff: DateOff[] = [];
  if (body.datesOff !== undefined) {
    if (!Array.isArray(body.datesOff) || body.datesOff.length > 200) return bad('Pick the dates off again.');
    for (const d of body.datesOff as Record<string, unknown>[]) {
      if (typeof d?.day !== 'string' || !isCalendarDate(d.day)) return bad('A date off needs its date.');
      // The parks it closes (mig 488): a list of the club's venues, [] = All venues. Left out (or null) stays undefined, so
      // the save keeps what the day names today — a stale tab can't widen a named date off to All.
      const raw = d.venueIds;
      if (raw != null && (!Array.isArray(raw) || raw.length > 40 || !raw.every(isUuid))) return bad('Pick the date off’s parks again.');
      const venueIds = raw == null ? undefined : [...new Set(raw as string[])];
      datesOff.push({ day: d.day, note: typeof d.note === 'string' ? d.note.trim().slice(0, 120) || null : null, ...(venueIds ? { venueIds } : {}) });
    }
  }
  return { ok: true, time: { startsOn, endsOn, blocks, datesOff, blockIds } };
}

/** The names a schedule is given, checked: 1–120 characters. */
export function readName(raw: unknown): string | null {
  const name = typeof raw === 'string' ? raw.trim() : '';
  return name.length >= 1 && name.length <= 120 ? name : null;
}

/** A draft's assignments `[{ slotKey, teamIds }]` — each key one of the time's slots, each team one with a running
 *  season, and each slot holding only the teams it has room for (`room` — a sharing rule's teams up to its number, one
 *  team otherwise, Stage 11c). `room` answers the refusal's words, or null when the slot holds them. */
export function readAssignments(raw: unknown, slots: readonly Slot[], teams: ReadonlySet<string>, room: (teamIds: string[], slot: Slot) => string | null):
  { ok: true; value: Map<string, string[]> } | Refused {
  const out = new Map<string, string[]>();
  if (raw === undefined || raw === null) return { ok: true, value: out };
  if (!Array.isArray(raw)) return no('bad_draft', 'Pick a draft again.');
  const byKey = new Map(slots.map(s => [s.key, s]));
  for (const a of raw as Record<string, unknown>[]) {
    const slot = typeof a?.slotKey === 'string' ? byKey.get(a.slotKey) : undefined;
    if (!slot) return no('bad_draft', 'The draft names a slot the time doesn’t hold. Generate the drafts again.');
    const ids = Array.isArray(a.teamIds) ? [...new Set(a.teamIds.filter((x): x is string => typeof x === 'string'))] : [];
    if (ids.some(x => !teams.has(x))) return no('team_not_running', 'The draft names a team with no season running. Generate the drafts again.');
    const full = room(ids, slot);
    if (full) return no('slot_full', full);
    out.set(slot.key, ids);
  }
  return { ok: true, value: out };
}

/**
 * A SLOT'S ROOM, as the routes ask it before the database's floor (Stage 11c): the teams a slot may hold together, by the
 * schedule's sharing rules — one team, or one rule's teams up to its number, never two on a half facility. Answers the
 * refusal in words ("A slot holds 2 teams at once: …"), or null.
 */
export function roomChecker(settings: Pick<ScheduleSettings, 'rules'>, teams: readonly Pick<ClubTeam, 'id' | 'groupId' | 'name'>[]) {
  const pools = sharingPools(settings.rules.sharing, teams);
  return (teamIds: readonly string[], weight: number): string | null => {
    const room = slotRoom(teamIds, weight, pools);
    return teamIds.length <= room ? null : R.slotFull(room);
  };
}

export interface ScheduleRequest {
  time: ScheduleTime & { blockIds: (string | null)[] };
  teams: ClubTeam[];
  running: ClubTeam[];
  places: ClubPlaces;
  settings: ScheduleSettings;
}

/** A schedule's time and settings off a request, checked against the club's teams, places and groups — what Generate,
 *  Save as a draft and a regenerate all read first. */
export async function readScheduleRequest(orgId: string, body: Record<string, unknown>, opts: { houseLeague?: boolean; repTeams?: boolean; leaguePlan?: boolean } = {}): Promise<{ ok: true; value: ScheduleRequest } | { ok: false; response: Response }> {
  const t = readTimeBody(body);
  if (!t.ok) return { ok: false, response: refusal(400, t.code, t.error) };
  const [teams, places] = await Promise.all([readClubTeams(orgId, opts), readClubPlaces(orgId)]);
  const running = teams.filter(x => x.season);
  if (!running.length) return { ok: false, response: refusal(409, 'nothing_to_schedule', opts.leaguePlan ? R.nothingToScheduleLeague : R.nothingToSchedule) };
  const settings = readScheduleSettings(body.settings, {
    teamIds: new Set(running.map(x => x.id)),
    facilityIds: new Set(t.time.blocks.flatMap(b => places.byVenue.get(b.venueId) ?? [])),
    groupIds: new Set(teams.map(x => x.groupId).filter((g): g is string => !!g)),
    // Each running team's group: a sharing rule is checked through its groups ("a team in two sharing rules").
    groupOf: new Map(running.map(x => [x.id, x.groupId])),
  });
  if (!settings.ok) return { ok: false, response: refusal(400, settings.code, settings.error) };
  // A date off names the club's own parks (the save's trigger would refuse another's as a 500).
  if (t.time.datesOff.some(d => d.venueIds?.some(v => !places.venueName.has(v)))) return { ok: false, response: refusal(400, 'bad_time', 'Pick the date off’s parks again.') };
  // No team rule reaches house league (Stage 11b): its league admins divide its time, and it shares a slot with nobody.
  const r = settings.value.rules;
  if ([...r.windows.flatMap(w => w.teamIds), ...r.daysOff.map(d => d.teamId), ...r.fieldsBy.flatMap(f => f.teamIds), ...r.sharing.flatMap(s => s.teamIds), ...r.sameTime.flatMap(s => s.teamIds)].some(isProgramHolder)) {
    return { ok: false, response: refusal(400, 'bad_rule', R.ruleNamesHouseLeague) };
  }
  // Teams at the same time (Stage 3): a team in a sharing rule too (Ask 11 A), a team in two at-the-same-time rules, two
  // teams together and apart, and a group that can never line up (R6) — the window's own check on the same time it cut,
  // asked again. Only when the rules are SENT (Generate, Save, a regenerate): an edit on the stored schedule (take a
  // permit off) never reads a body's settings, so a rule saved earlier never blocks it. R6's cut is the time's own
  // (`checkTime`), and only when an at-the-same-time rule needs it; a time `checkTime` refuses is refused later in its own
  // words, so R6 then waits.
  const cut = settings.value.rules.sameTime.some(x => x.when === 'same') ? checkTime(t.time, settings.value, places, () => 1) : null;
  const sameTime = sameTimeRefusal(settings.value, running, cut?.ok ? cut.slots : null);
  if (sameTime) return { ok: false, response: refusal(400, 'bad_rule', sameTime) };
  return { ok: true, value: { time: t.time, teams, running, places, settings: settings.value } };
}

/**
 * The draft the club keeps (Save as a draft, a regenerate): the slots cut again from the time — never a slot the time
 * doesn't hold — the chosen draft's assignments on them, the slots a regenerate keeps exactly as they are (`kept`, Ask
 * 19: whatever the draft says of them), and the schedule's one refusal asked: a team twice at once.
 */
export function draftToSave(req: ScheduleRequest, prices: Prices, rawAssignments: unknown, kept: ReadonlyMap<string, StoredSlot> = new Map(), keep: ServerKeeping | null = null, family: readonly FamilyMember[] = []):
  { ok: true; slots: ReturnType<typeof slotsPayload> } | { ok: false; response: Response } {
  const checked = cutKeeping(req.time, req.settings, req.places, prices.weightOf, keep, family);
  if (!checked.ok) return { ok: false, response: refusal(400, checked.code, checked.error) };
  const room = roomChecker(req.settings, req.teams);
  // A kept slot is the stored one, whatever the draft says of it: its teams are never asked again (a team whose season has
  // since ended stays on a practice it already played).
  const pinned = new Set(keep?.pinned.map(s => s.key) ?? []);
  const asked = pinned.size && Array.isArray(rawAssignments)
    ? rawAssignments.filter(x => !pinned.has((x as { slotKey?: unknown })?.slotKey as string)) : rawAssignments;
  const a = readAssignments(asked, checked.slots, new Set(req.running.map(x => x.id)), (ids, slot) => room(ids, slot.weight));
  if (!a.ok) return { ok: false, response: refusal(400, a.code, a.error) };
  const keptAll = new Map<string, StoredSlot>([...kept, ...(keep?.stored ?? []).map(s => [s.key, s] as const)]);
  for (const [key, s] of keptAll) a.value.set(key, s.teamIds);
  // House league holds many slots at once (its league admins divide them): the one refusal is a TEAM's.
  const twice = teamTwice(checked.slots, new Map([...a.value].map(([k, ids]) => [k, teamsOnly(ids)])));
  if (twice) return { ok: false, response: refusal(409, 'team_twice', R.teamTwice(teamNamer(req.teams)(twice.teamId))) };
  // Across the family (Phase 8): a team the schedule it was added to, or another part, already has then.
  const elsewhere = familyTeamTwice(checked.slots, key => teamsOnly(a.value.get(key) ?? []), family, teamNamer(req.teams));
  if (elsewhere) return { ok: false, response: refusal(409, 'team_twice', elsewhere) };
  return { ok: true, slots: slotsPayload(checked.slots, a.value, keptAll) };
}

export interface BillTerms { lineId: string | null; permitId: string | null; amount: number | null; plan: PaymentPlan; firstDue: string | null; dates: string[] | null; mode: PriceMode }


const PLANS: readonly PaymentPlan[] = ['one', 'monthly', 'two_months', 'dates'];

/** Bill the teams (Ask 23): the line (a COST line of the club's, or none — an off-plan bill), the permit that prices the
 *  time (or none — then the amount is required), the part the teams pay (or the whole time's price), the payments. */
export async function readBill(orgId: string, raw: unknown): Promise<{ ok: true; value: BillTerms | null } | Refused> {
  if (raw === null) return { ok: true, value: null };
  if (!raw || typeof raw !== 'object') return no('bad_bill', R.billAgain);
  const b = raw as Record<string, unknown>;
  const plan = b.plan as PaymentPlan;
  if (!PLANS.includes(plan)) return no('bad_plan', 'Choose how the teams pay.');
  let firstDue: string | null = null, dates: string[] | null = null;
  if (plan === 'dates') {
    if (!Array.isArray(b.dates) || !b.dates.length || b.dates.length > 24 || !b.dates.every(d => typeof d === 'string' && isCalendarDate(d))) {
      return no('bad_dates', 'Pick the payment dates.');
    }
    dates = [...new Set(b.dates as string[])].sort();
  } else {
    if (typeof b.firstDue !== 'string' || !isCalendarDate(b.firstDue)) return no('bad_first_due', 'Pick the first payment’s date.');
    firstDue = b.firstDue;
  }
  const given = b.amount !== null && b.amount !== undefined && b.amount !== '';
  const amount = given ? readAmount(b.amount) : null;
  if (given && amount === null) return no('bad_amount', 'The amount must be above zero.');
  const lineId = isUuid(b.lineId) ? b.lineId : null;
  const permitId = isUuid(b.permitId) ? b.permitId : null;
  if ((b.lineId && !lineId) || (b.permitId && !permitId)) return no('bad_bill', R.billAgain);
  const [line, permit] = await Promise.all([
    lineId ? supabaseAdmin.from('org_budget_lines').select('id, budget_items ( direction )').eq('id', lineId).eq('org_id', orgId).maybeSingle() : null,
    permitId ? readPermitTimes(orgId, { ids: [permitId] }) : null,
  ]);
  if (line) {
    if (line.error) throw line.error;
    if (!line.data) return no('line_not_found', R.lineGone);
    if ((line.data.budget_items as { direction?: string } | null)?.direction === 'in') return no('not_a_cost_line', R.notACostLine);
  }
  if (permit && !permit.permits.length) return no('permit_gone', R.permitGone);
  if (!permitId && amount === null) return no('bill_no_price', R.billNoPrice);
  // How time on more than one price is priced (Session C, P2 A): Each permit's price unless the window says One rate.
  if (b.mode !== undefined && !(PRICE_MODES as readonly string[]).includes(b.mode as string)) return no('bad_bill', R.billAgain);
  const mode = (b.mode as PriceMode | undefined) ?? DEFAULT_PRICE_MODE;
  return { ok: true, value: { lineId, permitId, amount, plan, firstDue, dates, mode } };
}
