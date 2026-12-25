import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn, inParallel } from './supabase-paging';
import { resolveCoachUserIdentities, resolvePersonNamer } from './db';
import { listActiveStaffForTeams, resolveMembershipCapabilities } from './coach-membership';
import { canViewMoney, canViewSchedule } from './coach-capabilities';
import { emailForPerson, inSendAudience, teamBells, teamEmails, unreachableWhy } from './club-schedule-money-audience';
import { loadHeadCoaches } from './club-team-board';
import { notify } from './notify';
import { noticeReach, pausedAmong, type NoticeReach } from './notice-email-choice';
import { houseLeagueRunnerUserIds } from './notify-recipients';
import { clearSettled } from './needs-attention';
import { answerTeamTimeAsks } from './team-time-asks-server';
import { isScheduleBuilder } from './club-schedule-gate';
import { fieldsHolderUserIds } from './club-fields-server';
import { holdsFieldsByGrant } from './club-switches';
import type { NoticeFacts } from './notification-facts';
import { hasCapability } from './roles';
import { canMoveClubMoney } from './member-access';
import { effectiveOrgFactsForId } from './entitlement-grants';
import type { OrgRole } from './types';
import { escapeHtml, sendEmail, wrap, SITE_URL } from './email';
import { WARM_EMAIL } from './email-envelope-warm';
import { joinWithAnd } from './utils';
import { addCalendarDays, isCalendarDate, mondayOfDay, timesInZoneSentence, tournamentToday, utcToZonedInputs } from './timezone';
import { fiscalYearOf } from './club-fiscal-year';
import { isClosedYearError, loadFiscalSetting } from './club-fiscal-year-server';
import { lineAllocated, sumMoney } from './club-money-figures';
import { loadLineMoneyBack } from './club-budget-read';
import { previewCredit, schedulePoolInstallments } from './club-money-reads';
import { handBackRoom } from './club-hand-back-reads';
import { HAND_BACK_WORDS, type CreditMove } from './club-hand-back-words';
import { moneySectionHref } from './coach-money-links';
import { toCents } from './coach-register';
import { readClubPlaces, type ClubPlaces } from './permit-lookup';
import { clashesForSavedClubPractices } from './venue-clash-lookup';
import { diffAgainstSent, slotPatterns, type Slot } from './club-schedule-engine';
import {
  billCorrections, correctionInstallments, hourOfScale, keptRateOf, paymentPeriods, pricedMinutes, pricedValues, sharesAtRates, timeSplits, uniformRate,
  valuesAfterChanges,
  type BillSlot, type Installment, type KeptRates, type PaymentPeriod, type TimeSplit,
} from './club-schedule-bill';
import {
  PART_WORDS, SCHEDULE_REFUSALS as R, SCHEDULE_WORDS as W, changeGroups, changeLine, houseLeagueUse, linesAsGroups, patternLine,
  clubFieldWords, clubPlaceWords, unreachableSentence, billNotToldSentence, moneyCents, type ChangeGroup, type EmailWords, type ScheduleUnreachableWhy, type TeamChange,
} from './club-schedule-words';
import {
  billSlotsOf, computeBill, liveSlots, loadSchedule, readBill, readBillTerms, readClubTeams, schedulePrices, stepRefusal, teamNamer, touchesRepTeams,
  type BillTerms, type ClubTeam, type LoadedSchedule, type Prices, type SchedulerCtx,
} from './club-schedule-server';
import type { WeightOf } from './club-schedule-engine';
import { HOUSE_LEAGUE, teamsOnly } from './club-schedule-holders';
import { houseLeagueHeldSince, usesOf } from './league-time-server';
import { heldHouseLeagueSlotIds, tellTimeGiven, timeHandoffFor, type SendTimeHandoff } from './league-time-handoff-server';
import type { LeagueTimeLine } from './league-time-handoff';
import { coachTeamPath } from './house-league-coach-invites';
import { formatVenueLocation } from './venue-label';
import { maskProp } from './field-parts';
import { weekdayOf } from './permit-time';
import { familyRuns, familySummary } from './club-schedule-family-words';
import { familyEmailFace, familySample, noneTold, readRepFamilies, tellRepFamilies, type FamiliesTold, type ToldTeam } from './club-schedule-family-tell';
import type { FamilyEmailFace } from './email-club-identity';
import type { TeamFamilies } from './club-schedule-family-reach';
import {
  isEmptyLeagueStep, leagueFingerprint, leagueRows, planLeagueChanges,
  type LeagueSlot, type LeagueSlotGame, type LeagueStepArg, type PracticeFace,
} from './club-schedule-league-plan';
import {
  LEAGUE_ADMIN_NOTICE, NO_LEAGUE_COUNTS, familyRowLines, leagueCoachEmail, leagueGamesLine, leagueGamesSub, leagueGroupLine,
  leagueRowLine, type FamilyPart, type LeagueNoticeCounts, type LeaguePlace,
} from './club-schedule-league-words';
import { readHouseholds, sendPracticeChangeNotices, type Household } from './club-schedule-league-mail';
import { familyTeamFacts, partBillOf, samePartsSeen, type LostShare, type MemberShare, type PartBill, type PartBillLine } from './club-schedule-family-send';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * SENDING A CLUB SCHEDULE (Club Tier Stage 11a, part A — Asks 7, 9, 14, 23, 24; build questions A and B; the reminders'
 * pattern, `lib/club-money-reminders.ts`). Three sends, one shape (Ask 9 — one send window and one log for every club
 * send):
 *
 *   · REVIEW (Ask 24) — each team's coaches see their slots (and the bill, if they can open Money) and answer Looks good / Ask for a change.
 *     Nothing is booked or billed. The schedule reads In review; edits stay free; a team that never answers holds nothing.
 *   · FINAL — Finalize: every practice on each team's running season AND the bill as one allocation, in ONE database
 *     step (`club_schedule_finalize` — both happen or neither does, P11-05), then the emails and the notices.
 *   · CHANGES (Ask 14) — after it is final, edits wait; Send the changes applies the difference to the teams' schedules
 *     in one step (`club_schedule_apply_changes`: a moved slot's practice moved in place, a lost one cancelled when the
 *     coach worked on it and deleted when not, a gained one written) and tells only the teams it touched. Build question
 *     B: a team that gained time is billed a correction; a team that lost time is told what it is owed back.
 *
 * Each: a GET preview (per team its head coaches and staff with schedule access, its slots as a pattern, its bill; the
 * teams nobody can be told about, with the reminders' reasons; anything that blocks it, in words) and a POST of the confirmed teams that the server RECOMPUTES (it never trusts a list from the browser); a
 * database CLAIM against a double send before a single email goes; reply-to the sender; the sender never a recipient;
 * the send log row completed with what actually went. ⚖ THE CLUB'S COACHES ONLY — never the venue (owner 2026-10-12, walk
 * §300 W7: "this is between clubs and their coaches"; it amends Ask 7). The venue keeps its Bookings contact as a contact,
 * and a club that wants the dome to have the schedule sends it the Export. ⚠ EMAIL ONLY FROM THESE POSTS.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** `bill`: a FINAL schedule's first bill, made later (mig 481) — it bills and tells coaches; nothing on a schedule moves. */
export type SendKind = 'review' | 'final' | 'changes' | 'bill';

/** `money`: can open the team's Money (`canViewMoney` — read counts). Bill terms go only to them (owner 2026-11-13). */
export interface Person { userId: string; name: string | null; email: string; isHeadCoach: boolean; money: boolean }

export interface PreviewTeam {
  teamId: string;
  teamName: string;
  recipients: Person[];
  /** The team's slots (review / final), or its changes (changes). */
  slots: number;
  lines: string[];
  /** changes: the same changes as groups, soonest first — the window's row and the email read these (owner 2026-11-17). */
  groups: ChangeGroup[];
  bill: { cents: number; installments: Installment[] } | null;
  /** Build question B, on Send the changes: a correction billed for time gained, in cents. */
  billedCents: number | null;
  /** Stage 11d, Ask 8: time the club moved off the team — taken off what it owes (latest payment first), the rest owed
   *  back by the club as an accepted request. Settled in the send's own step, under Bill the corrections. On a family's
   *  Send the changes, every member's credit to the team added up (Phase 8). */
  lost: LostShare | null;
  /** Phase 8 (Session 3): each added part's bill of its own that this send makes (its first send), by the part's name —
   *  the coach's second charge. Empty on every other send. MONEY: the route sends it to a money reader only. */
  partBills: PartBill[];
  /** "See 15U AAA's email" — the email this team's coaches get: the money one when any recipient can open Money, else
   *  the plain one (owner 2026-11-13 — `lib/club-schedule-money-audience.ts`). */
  sample: EmailWords;
  /** A MIXED team's email for the recipients who can't open Money — the same words with every money line off. */
  plainSample: EmailWords | null;
  /** Send the changes (Stage 8, S8·2 to S8·4): what this team's families will hear, said as counts — never a name. Null when
   *  no family is told of this send (any other kind, a team whose changes are no rep practice's, or a read that failed). */
  families: { closed: boolean; emailed: number; unconnected: number } | null;
  /** "See a family's email": the email a family reads. Null with no family to email. */
  familySample: EmailWords | null;
}

/** A team's lost time at Send the changes, and how it settles (Ask 8). */
export interface LostTime {
  cents: number;
  creditCents: number;
  payCents: number;
  /** What the credit does to each payment ("its Feb 1 payment drops from $864.00 to $756.00"). */
  moves: CreditMove[];
  /** The request to pay's season and filing (the bill's own word), when the team had paid some of it. */
  request: { programYearId: string; budgetItemId: string | null; budgetCategoryId: string | null };
}

export interface SendPreview {
  kind: SendKind;
  scheduleId: string;
  version: number;
  statement: string;
  teams: PreviewTeam[];
  unreachable: { teamId: string; teamName: string; why: ScheduleUnreachableWhy; sentence: string }[];
  /** Finalize / Send the changes: a team that IS emailed its slots, but whose bill (or correction, or credit) reaches
   *  nobody — no recipient can open Money. Information, never a blocker: the bill still lands on its Money › Club tab. */
  billNotTold: { teamId: string; teamName: string; sentence: string }[];
  /** What stops this send, said in words (a season not running, a closed year, a line without room, no money access). */
  blockers: { code: string; error: string; teamId?: string }[];
  /** On Send the changes: a correction the line can't hold — the send can still go without it (`billCorrections: false`). */
  correctionBlocked: { code: string; error: string } | null;
  /** On Send the changes (P9 B): a permit that was not behind the bill, billed from this send at its own price (a full
   *  field's hour, dollars). MONEY: the route sends it to a money reader only. */
  newPrices: { permitName: string; fullHour: number }[];
  replyBy: string | null;
  lastSent: { at: string; by: string | null; kind: SendKind } | null;
  /** ⚖ Always empty since Stage 11d (Ask 9): a hand-back is never a change waiting for a send — the team already has it,
   *  and its money settles at the answer. Kept for the shape the page and the window read (part B removes their use). */
  handedBack: { teamId: string; teamName: string; lines: string[] }[];
  /** People who'd be emailed. */
  recipientCount: number;
  /** Stage 11b Part 5 (h4): Send the changes' house-league rows — null when nothing house-league changes. `games`: House
   *  League 9d-2b Part 5's division games rows (they email nobody from here). */
  league: { teams: PreviewLeagueTeam[]; games: PreviewLeagueGames[]; seen: string } | null;
  /** Stage 13d (A2): WHO IS TOLD's house league line — the league admins by name (none: owners and admins) and the week's
   *  hours this send gives or takes back. Null when the send gives house league nothing (no season hears a bell). */
  leagueTime: LeagueTimeLine | null;
  /** Phase 8 (Session 3, drawing tab 5): Send the changes on a schedule with added parts sends each part that has something
   *  to send with it — empty on every other send. */
  parts: PartToSend[];
  /** Stage 8 follow-up: what a family's email wears around its words (the club's band, its reply line), for the sample. Null
   *  when no family is emailed by this send. */
  familyFace: FamilyEmailFace | null;
}

/** An added part in its schedule's Send the changes: its first send (with its bill line) or its own changes. */
export interface PartToSend {
  id: string;
  /** "Time added Nov 16". */
  label: string;
  /** "Fall practices · Time added Nov 16" — its bill's name on the coach's Money › Club tab. */
  name: string;
  /** The version the window saw: the POST names it back, and a part changed since is read again. */
  version: number;
  /** Its first send (the part is still a draft): its practices land, and its bill is made with them when one rides with it.
   *  False: a part already sent, whose own changes go (and are corrected or credited on its own bill). */
  first: boolean;
  /** A bill rides with it (Bill the teams has set its terms). Said to a reader without the club's Accounting too. */
  billSet: boolean;
  /** A first send's bill line (drawing tab 5, note 2): its time, and its bill as it would be made — the bill is MONEY, and
   *  the route sends it to a money reader only. Null on a part's own changes. */
  line: PartBillLine | null;
}

/** The whole preview, with what the step and the telling need — the route sends only the `SendPreview` half. */
export type FullPreview = SendPreview & {
  plan?: ChangesPlan; finalRows?: FinalizeRow[]; splits?: TimeSplit[]; rate?: number | null; rates?: KeptRateRow[];
  teamValues?: Record<string, number>; correction?: { gains: Map<string, number>; losses: Map<string, number> };
  lost?: Map<string, LostTime>; half?: LeagueHalf | null; billTerms?: BillTerms | null; timeHandoff?: SendTimeHandoff | null;
  /** An added part's first send: its bill line, as its schedule's Send the changes shows it. */
  partLine?: PartBillLine | null;
  /** Phase 8: the added parts sent with this Send the changes (each its own preview, its own step), and the team rows told
   *  again for the members whose steps landed (a later member refused tells no coach of practices that did not land). */
  family?: { subs: FamilySub[]; teamsFor: (landed: ReadonlySet<string>) => PreviewTeam[] };
  /** Send the changes: each audience team's families as read for this preview (the send tells the same people). */
  familyRead?: { byTeam: Map<string, TeamFamilies>; suppressed: Set<string> } | null;
};

/** One added part, sent with its schedule's changes: its loaded row, the send it makes and that send's own preview. */
export interface FamilySub { loaded: LoadedSchedule; kind: 'final' | 'changes'; label: string; preview: FullPreview }

/** A house-league division's games the send moves or takes off their time, one row per slot (9d-2b Part 5; 9d2·13,
 *  9d2·16): "U9 Rookie games · Sun, Nov 15: Field 2 → Field 4" over "2 games move. A league admin sends them …". */
export interface PreviewLeagueGames {
  key: string;
  seasonId: string;
  divisionId: string;
  divisionName: string;
  /** The day the games now sit on (the day they left, for games taken off) — where the league admins' notice lands. */
  day: string;
  /** "U9 Rookie games" (`houseLeagueUse`). */
  name: string;
  line: string;
  sub: string;
}

/** A house-league team whose practices the send moves or cancels (h4). */
export interface PreviewLeagueTeam {
  teamId: string;
  teamName: string;
  seasonId: string;
  divisionName: string;
  /** "Sundays from Nov 8: Field 1 → Field 3, 11:00 a.m. → 12:30 p.m." */
  lines: string[];
  /** "House league · U9 Rookie · 2 coaches and 11 families". */
  group: string;
  coaches: { userId: string | null; name: string | null; email: string }[];
  families: number;
  /** Its households as opaque keys ("h3"): a family with children on two changed teams is counted once. */
  households: string[];
  /** The house-league coach's email. */
  sample: EmailWords;
}

// ── Who is told ──────────────────────────────────────────────────────────────────────────────────

/**
 * Each team's head coaches and staff with schedule access (`canViewSchedule`; ruled for the send, Ask 7) — never the
 * person sending — each marked whether they can open Money, and why a team with nobody can't be reached.
 * ⚖ A LATE BILL keeps only the people who can open Money (owner 2026-11-13), and keeps them BEFORE the reason is worked
 * out — so a team whose only schedule people are an Assistant and a Helper reads as unreachable, with a true reason.
 * The reasons: `only_you` (the sender is the only one eligible) → `invitation_unanswered` → `head_coach_no_email` (an
 * active head coach with no address on file — it used to fall through to "has no head coach", which was false) →
 * `no_head_coach`.
 */
async function schedulePeople(orgId: string, teamIds: readonly string[], senderId: string, kind: SendKind): Promise<Map<string, { people: Person[]; why: ScheduleUnreachableWhy | null }>> {
  const [staff, heads] = await Promise.all([listActiveStaffForTeams(teamIds), loadHeadCoaches(orgId, teamIds)]);
  const eligible = staff.map(m => ({ m, caps: resolveMembershipCapabilities(m) })).filter(x => inSendAudience(kind, x.caps));
  const ids = await resolveCoachUserIdentities(orgId, [...new Set(eligible.map(x => x.m.userId))]);
  const out = new Map<string, { people: Person[]; why: ScheduleUnreachableWhy | null }>();
  for (const teamId of teamIds) {
    const mine = eligible.filter(x => x.m.teamId === teamId);
    const people = mine
      .filter(({ m }) => m.userId !== senderId && ids.get(m.userId)?.email)
      .map(({ m, caps }) => ({ userId: m.userId, name: ids.get(m.userId)?.displayName ?? null, email: ids.get(m.userId)!.email!, isHeadCoach: m.coachRole === 'head_coach', money: canViewMoney(caps) }));
    const head = heads.get(teamId);
    const why: ScheduleUnreachableWhy | null = people.length ? null : unreachableWhy({
      // The sender is the ONLY eligible person — not merely among them (a head coach with no email beside them is a
      // different reason, and "nobody but you" would be false).
      senderEligible: mine.length > 0 && mine.every(x => x.m.userId === senderId),
      invitationWaiting: (head?.invited ?? []).some(i => !i.expired),
      activeHeadCoaches: head?.people.length ?? 0,
    });
    out.set(teamId, { people, why });
  }
  return out;
}

/** Every staff member of a team who sees the schedule (the notices' audience — a bell needs no email), each marked
 *  whether they can open Money: a bell that names a figure goes only to them (`teamBells`). */
async function scheduleUserIds(teamIds: readonly string[]): Promise<Map<string, { userId: string; money: boolean; isHeadCoach: boolean }[]>> {
  const out = new Map<string, { userId: string; money: boolean; isHeadCoach: boolean }[]>(teamIds.map(t => [t, []]));
  for (const m of await listActiveStaffForTeams(teamIds)) {
    const caps = resolveMembershipCapabilities(m);
    if (canViewSchedule(caps)) out.get(m.teamId)?.push({ userId: m.userId, money: canViewMoney(caps), isHeadCoach: caps.isHeadCoach });
  }
  return out;
}

// ── What the schedule says, team by team ─────────────────────────────────────────────────────────

interface Context {
  orgId: string;
  orgName: string;
  orgSlug: string;
  senderId: string;
  senderEmail: string | null;
  loaded: LoadedSchedule;
  teams: ClubTeam[];
  places: ClubPlaces;
  slots: Slot[];
  assignments: Map<string, string[]>;
  slotIdOf: Map<string, string>;
  weightOf: WeightOf;
  /** The prices of the schedule's time, permit by permit (Session C): what prices each row, each permit's hour. */
  prices: Prices;
  venueAddress: Map<string, string | null>;
}

async function contextFor(sctx: SchedulerCtx, loaded: LoadedSchedule): Promise<Context> {
  const orgId = sctx.ctx.org.id;
  // The price permit, and each row's own permit (a schedule on several permits).
  const [teams, places, prices, venues] = await Promise.all([
    readClubTeams(orgId),
    readClubPlaces(orgId),
    schedulePrices(orgId, loaded),
    fetchAll<{ id: string; address: string | null }>((a, b) => supabaseAdmin.from('org_venues')
      .select('id, address').eq('org_id', orgId).order('id').range(a, b)),
  ]);
  const { slots, assignments, stored } = liveSlots(loaded, prices.weightOf);
  return {
    orgId, orgName: sctx.ctx.org.name, orgSlug: sctx.ctx.org.slug, senderId: sctx.ctx.user.id, senderEmail: sctx.ctx.user.email ?? null,
    loaded, teams, places, slots, assignments,
    slotIdOf: new Map(stored.map(s => [s.key, s.id])), weightOf: prices.weightOf, prices,
    venueAddress: new Map(venues.map(v => [v.id, v.address])),
  };
}

/** A change's place names the park AND the facility ("Prospect Park · Diamond 1"), as an added part's lines always did:
 *  two parks can each have a Diamond 1 (owner 2026-11-17, ask 6 — the Send window said "Diamond 1", the page the park).
 *  The field carries its part (Stage 2): "Prospect Park · Field 1, side A". */
const changePlaceOf = (c: Pick<Context, 'places'>, s: Pick<Slot, 'venueId' | 'facilityId' | 'sectionMask'>) =>
  [c.places.venueName.get(s.venueId) ?? '', clubFieldWords(c.places, s.facilityId, s.sectionMask)].filter(Boolean).join(' · ');

/** A team's slots as the email's pattern lines (specimen 9), each place with its part as the review card says it. */
export function patternsFor(c: Pick<Context, 'slots' | 'assignments' | 'places'>, teamId: string): string[] {
  return slotPatterns(c.slots, teamId, c.assignments).map(p => patternLine(p, clubPlaceWords(c.places, p.venueId, p.facilityId, p.sectionMask)));
}

/** The teams the schedule gives time to, in the club's order. */
function teamsInSlots(c: Context): ClubTeam[] {
  const used = new Set([...c.assignments.values()].flat());
  return c.teams.filter(t => used.has(t.id));
}

/** The bill's own refusals, before anything is written (Ask 23b): money access, a line's year and room, a closed year. */
async function billBlockers(c: Context, canMoney: boolean, totalCents: number, firstDue: string | null): Promise<{ code: string; error: string }[]> {
  const row = c.loaded.row;
  if (!canMoney) return [{ code: 'bill_money', error: R.billMoney }];
  if (totalCents <= 0) return [{ code: 'bill_no_time', error: R.billNoTime }];
  const setting = await loadFiscalSetting(c.orgId);
  if (row.bill_line_id) {
    const { data: line, error } = await supabaseAdmin.from('org_budget_lines')
      .select('id, total_amount, org_fiscal_years ( first_day )').eq('id', row.bill_line_id).eq('org_id', c.orgId).maybeSingle();
    if (error) throw error;
    if (!line) return [{ code: 'line_not_found', error: 'The bill’s budget line isn’t the club’s any more. Pick it again.' }];
    const firstDay = (line.org_fiscal_years as { first_day?: string } | null)?.first_day;
    if (firstDay && fiscalYearOf(firstDay, setting).locked) return [{ code: 'year_closed', error: R.billYearClosed }];
    const allocated = await lineAllocatedCents(c.orgId, row.bill_line_id);
    const left = Math.round(Number(line.total_amount) * 100) - allocated;
    if (totalCents > left + 1) return [{ code: 'over_line', error: R.overLine(Math.max(0, left) / 100) }];
  } else if (firstDue && fiscalYearOf(firstDue, setting).locked) {
    return [{ code: 'year_closed', error: R.billYearClosed }];
  }
  return [];
}

/** What a line has already allocated, in cents — the one definition (`lineAllocated`), over the line's allocations. */
async function lineAllocatedCents(orgId: string, lineId: string): Promise<number> {
  // Billed less credited (Stage 11d) and less what the club owes or has paid back (Stage 5 R5): either hands the
  // time's cost back to the line.
  const [allocs, moneyBack] = await Promise.all([
    fetchAll<{ id: string; rep_allocation_splits: { amount: number | string; rep_allocation_installments: { credited_amount: number | string }[] | null }[] | null }>((a, b) => supabaseAdmin
      .from('rep_cost_allocations').select('id, rep_allocation_splits ( amount, rep_allocation_installments ( credited_amount ) )').eq('org_id', orgId).eq('source_budget_line_id', lineId).order('id').range(a, b)),
    loadLineMoneyBack(orgId, lineId),
  ]);
  return toCents(lineAllocated(lineId, allocs.map(a => ({
    sourceBudgetLineId: lineId,
    splits: (a.rep_allocation_splits ?? []).map(s => ({
      amount: Number(s.amount), credited: sumMoney((s.rep_allocation_installments ?? []).map(i => ({ amount: Number(i.credited_amount) }))),
    })),
  })), moneyBack));
}

// ── Send the changes: the difference between the slots and the practices the teams were sent ──────

interface Practice { id: string; team_id: string; program_year_id: string; club_schedule_slot_id: string; status: string; starts_at: string; ends_at: string | null;
  /** C2: a coach may have made it the team's home game (Session B); families are told a game as a game. */
  event_type: string; opponent: string | null }

export interface ChangesPlan {
  inserts: FinalizeRow[];
  updates: { eventId: string; slotId: string; startsAt: string; endsAt: string; venueId: string; facilityId: string | null; location: string | null; locationAddress: string | null; fieldNumber: string | null }[];
  retire: string[];
  /** Per team, what changes on its schedule. */
  byTeam: Map<string, TeamChange[]>;
  /** Slots a team gained (for its correction's payments). */
  gainedSlots: Map<string, BillSlot[]>;
  /** Teams a change needs a running season for, and doesn't have one. */
  seasonless: string[];
}

export interface FinalizeRow {
  teamId: string; programYearId: string; slotId: string; startsAt: string; endsAt: string; venueId: string; facilityId: string | null;
  location: string | null; locationAddress: string | null; fieldNumber: string | null; name: string;
}

function rowFor(c: Context, slot: Slot, teamId: string, programYearId: string): FinalizeRow {
  return {
    teamId, programYearId, slotId: c.slotIdOf.get(slot.key)!, startsAt: new Date(slot.startMs).toISOString(), endsAt: new Date(slot.endMs).toISOString(),
    venueId: slot.venueId, facilityId: slot.facilityId,
    location: c.places.venueName.get(slot.venueId) ?? null, locationAddress: c.venueAddress.get(slot.venueId) ?? null,
    fieldNumber: slot.facilityId ? c.places.facilityName.get(slot.facilityId) ?? null : null, name: 'Practice',
  };
}

/** The practices the schedule's teams have now (every slot it ever had, removed ones included) — what they were sent. */
async function readPractices(orgId: string, slotIds: readonly string[]): Promise<Practice[]> {
  return fetchAllIn<Practice>(slotIds, (ch, a, b) => supabaseAdmin.from('rep_team_events')
    .select('id, team_id, program_year_id, club_schedule_slot_id, status, starts_at, ends_at, event_type, opponent').eq('org_id', orgId).in('club_schedule_slot_id', ch).order('id').range(a, b));
}

/**
 * THE DIFFERENCE (Ask 14), as rows for the one step: `diffAgainstSent` (pure, unit-tested) says what moved, what was
 * gained and what was lost; this names each change and writes each row — a move updates the practice in place, a gain
 * is written on the team's running season (a team without one is said, never written), a loss is retired.
 */
export function planChanges(c: Context, practices: readonly Practice[]): ChangesPlan {
  const slotByKey = new Map(c.slots.map(s => [s.key, s]));
  const slotById = new Map([...c.slotIdOf].map(([key, id]) => [id, slotByKey.get(key)!]));
  const practiceById = new Map(practices.map(p => [p.id, p]));
  const diff = diffAgainstSent(
    [...c.slotIdOf].map(([key, id]) => ({ id, key, week: slotByKey.get(key)!.week, startMs: slotByKey.get(key)!.startMs })),
    // The rep teams' practices only: house league's are league practices, its own half of the send (Stage 11b).
    new Map([...c.assignments].map(([key, ids]) => [key, teamsOnly(ids)])),
    practices.map(p => ({ id: p.id, teamId: p.team_id, slotId: p.club_schedule_slot_id, cancelled: p.status === 'cancelled', startMs: Date.parse(p.starts_at) })),
    ms => mondayOfDay(utcToZonedInputs(new Date(ms).toISOString()).date),
  );
  const plan: ChangesPlan = { inserts: [], updates: [], retire: [], byTeam: new Map(), gainedSlots: new Map(), seasonless: [] };
  const push = (t: string, ch: TeamChange) => (plan.byTeam.get(t) ?? plan.byTeam.set(t, []).get(t)!).push(ch);
  // The gained slot as the bill reads it, with EVERY team on it (Finding #56): a shared slot's hours are this team's share.
  const gained = (t: string, g: Slot) => (plan.gainedSlots.get(t) ?? plan.gainedSlots.set(t, []).get(t)!)
    .push(...billSlotsOf([g], c.assignments, c.prices.priceKeyOf));
  // C2: a home game on the slot moves or comes off as the game it is (mig 617 cancels it, never deletes it).
  const gameOf = (p: Practice) => (p.event_type === 'league_game' ? { game: { opponent: p.opponent?.trim() || null } } : {});
  const placeOfPractice = (p: Practice) => {
    const from = slotById.get(p.club_schedule_slot_id);
    return from ? changePlaceOf(c, from) : '';
  };
  for (const m of diff.moves) {
    const p = practiceById.get(m.practiceId)!, g = slotByKey.get(m.toKey)!;
    const row = rowFor(c, g, m.teamId, p.program_year_id);
    plan.updates.push({ eventId: p.id, slotId: row.slotId, startsAt: row.startsAt, endsAt: row.endsAt, venueId: row.venueId, facilityId: row.facilityId, location: row.location, locationAddress: row.locationAddress, fieldNumber: row.fieldNumber });
    push(m.teamId, { kind: 'moved', fromStartMs: Date.parse(p.starts_at), fromPlace: placeOfPractice(p), toStartMs: g.startMs, toEndMs: g.endMs, toPlace: changePlaceOf(c, g), ...gameOf(p) });
    gained(m.teamId, g);
  }
  for (const gn of diff.gains) {
    const g = slotByKey.get(gn.key)!;
    const season = c.teams.find(t => t.id === gn.teamId)?.season?.id ?? null;
    if (!season) { if (!plan.seasonless.includes(gn.teamId)) plan.seasonless.push(gn.teamId); continue; }
    plan.inserts.push(rowFor(c, g, gn.teamId, season));
    push(gn.teamId, { kind: 'gains', startMs: g.startMs, endMs: g.endMs, place: changePlaceOf(c, g) });
    gained(gn.teamId, g);
  }
  for (const l of diff.losses) {
    const p = practiceById.get(l.practiceId)!;
    plan.retire.push(p.id);
    push(l.teamId, { kind: 'loses', startMs: Date.parse(p.starts_at), endMs: Date.parse(p.ends_at ?? p.starts_at), place: placeOfPractice(p), ...gameOf(p) });
  }
  return plan;
}

const clockOf = (ms: number) => { const z = utcToZonedInputs(new Date(ms).toISOString()); return { day: z.date, time: z.time }; };

// ── Send the changes: house league's half (Stage 11b Part 5; h4, k5; 9d2·2, 9d2·13, 9d2·16) ─────────

/** The house-league half as the send needs it: the window's rows, the step's `p_league`, and who hears. */
interface LeagueHalf {
  teams: PreviewLeagueTeam[];
  /** The plan's fingerprint (`leagueFingerprint`): the press must find the plan the window showed. */
  seen: string;
  step: LeagueStepArg;
  households: Household[];
  /** A changed team's part of a family's email, or null for a team the send doesn't change. */
  partOf: (teamId: string, child: string) => FamilyPart | null;
  seasons: Map<string, string>;
  /** Per season, its one division when the changed teams are all of one (the history row names it). */
  divisionOf: Map<string, string | null>;
  /** Per season, the practices and games the plan changes (the league admins' notice). */
  counts: Map<string, LeagueNoticeCounts>;
  /** The divisions' games rows (9d-2b Part 5). */
  games: PreviewLeagueGames[];
}

/**
 * Plan house league's half (lib/club-schedule-league-plan.ts) from the schedule as sent — its uses and practices — and
 * as it is now, and name it: each team's rows, its coaches (never the sender) and its households. Null when no use or
 * practice sits on the schedule's time; a half with no teams when only a use follows its time (the step still needs it,
 * or the use would go with its removed slot). Until the send the house-league schedule keeps the old time.
 * `audience: false` (the "Changed since sent" lines) reads no coach and no family.
 */
async function leagueHalf(c: Context, opts: { audience?: boolean } = {}): Promise<LeagueHalf | null> {
  const audience = opts.audience !== false;
  const slotIds = c.loaded.slots.map(s => s.id);
  if (!slotIds.length) return null;
  const [uses, practices, gameRows] = await Promise.all([
    usesOf(c.orgId, slotIds),
    fetchAllIn<{ id: string; team_id: string; season_id: string; division_id: string | null; club_schedule_slot_id: string; scheduled_at: string; ends_at: string | null; status: string }>(slotIds, (ch, a, b) => supabaseAdmin
      .from('league_practices').select('id, team_id, season_id, division_id, club_schedule_slot_id, scheduled_at, ends_at, status')
      .eq('org_id', c.orgId).in('club_schedule_slot_id', ch).order('id').range(a, b)),
    // 9d-2b Part 5: the games on a division's game time (`slot_use_id` is the use's slot).
    fetchAllIn<{ id: string; season_id: string; division_id: string; slot_use_id: string; scheduled_at: string | null; ends_at: string | null; status: LeagueSlotGame['status'] }>(slotIds, (ch, a, b) => supabaseAdmin
      .from('league_games').select('id, season_id, division_id, slot_use_id, scheduled_at, ends_at, status')
      .eq('org_id', c.orgId).in('slot_use_id', ch).order('id').range(a, b)),
  ]);
  if (!uses.size && !practices.length) return null;
  const gameDivisions = await fetchAllIn<{ id: string; name: string; schedule_published_at: string | null }>([...new Set(gameRows.map(g => g.division_id))], (ch, a, b) => supabaseAdmin
    .from('league_divisions').select('id, name, schedule_published_at').in('id', ch).order('id').range(a, b));
  const gameDivision = new Map(gameDivisions.map(d => [d.id, d]));
  // Time house league came to hold since the last send — a slot made since, or given to house league since (a hand drag
  // on the grid swaps holders, it makes no slot) — is the only place a moved use can have gone (/review 2026-10-27).
  const [{ practicesTold: told }, heldSince] = await Promise.all([
    lastSends(c.orgId, c.loaded.row.id),
    houseLeagueHeldSince(c.orgId, slotIds),
  ]);
  const sinceSent = (id: string) => !told || (heldSince.get(id) ?? 0) > Date.parse(told.sent_at);

  const slots: LeagueSlot[] = c.loaded.slots.map(s => ({
    id: s.id, startMs: Date.parse(s.startsAt), endMs: Date.parse(s.endsAt), venueId: s.venueId, facilityId: s.facilityId,
    ...maskProp(s.sectionMask), removed: s.removed, houseLeague: s.teamIds.includes(HOUSE_LEAGUE), isNew: sinceSent(s.id),
  }));
  const slotById = new Map(slots.map(s => [s.id, s]));
  // A face's place in words, its part after the field ("Field 1, side A"): the coach's email, the families' and the row.
  const placeOf = (f: { venueId: string; facilityId: string | null; sectionMask?: number }): LeaguePlace => ({
    venue: c.places.venueName.get(f.venueId) ?? '', facility: clubFieldWords(c.places, f.facilityId, f.sectionMask),
  });
  // The display cache, as Practice time writes it (lib/league-practice-time-server.ts): "venue — facility", a part after a
  // comma ("Field 1, side A").
  const locationOf = (slotId: string) => {
    const p = placeOf(slotById.get(slotId)!);
    return p.venue && p.facility ? formatVenueLocation(p.venue, p.facility) : p.facility ?? p.venue;
  };
  const nowMs = Date.now();
  const sent = practices.filter(p => slotById.has(p.club_schedule_slot_id)).map(p => ({
    id: p.id, teamId: p.team_id, seasonId: p.season_id, divisionId: p.division_id, slotId: p.club_schedule_slot_id,
    startMs: Date.parse(p.scheduled_at), endMs: p.ends_at ? Date.parse(p.ends_at) : null, cancelled: p.status === 'cancelled',
  }));
  const games: LeagueSlotGame[] = gameRows.filter(g => g.scheduled_at && slotById.has(g.slot_use_id)).map(g => ({
    id: g.id, seasonId: g.season_id, divisionId: g.division_id, slotId: g.slot_use_id, startMs: Date.parse(g.scheduled_at!),
    endMs: g.ends_at ? Date.parse(g.ends_at) : null, status: g.status, published: !!gameDivision.get(g.division_id)?.schedule_published_at,
  }));
  const plan = planLeagueChanges({
    slots, practices: sent, games, nowMs, locationOf,
    uses: [...uses.values()].map(u => ({ slotId: u.slot_id, seasonId: u.season_id, divisionId: u.division_id, kind: u.kind })),
    weekOfMs: ms => mondayOfDay(utcToZonedInputs(new Date(ms).toISOString()).date),
  });
  if (isEmptyLeagueStep(plan.step)) return null;

  const iso = (ms: number) => new Date(ms).toISOString();
  const faceOf = (startMs: number, endMs: number, slotId: string): PracticeFace => {
    const s = slotById.get(slotId)!, z = utcToZonedInputs(iso(startMs));
    return {
      day: z.date, weekday: weekdayOf(z.date), startClock: z.time, endClock: utcToZonedInputs(iso(endMs)).time, venueId: s.venueId, facilityId: s.facilityId,
      ...maskProp(s.sectionMask),
    };
  };
  const changed = new Set(plan.changes.map(ch => ch.practiceId));
  const stays = sent.filter(p => !p.cancelled && p.startMs > nowMs && !changed.has(p.id))
    .map(p => ({ teamId: p.teamId, face: faceOf(p.startMs, p.endMs ?? slotById.get(p.slotId)!.endMs, p.slotId) }));
  const rows = leagueRows(plan.changes, faceOf, stays);

  // The changed teams, kept only when their season is this club's — said where they are read, before any coach or family
  // of theirs is (/review 2026-10-27; the practices are already the club's).
  const teamRows = await fetchAllIn<{ id: string; name: string; season_id: string; division_id: string | null }>([...new Set(rows.map(r => r.teamId))], (ch, a, b) => supabaseAdmin
    .from('league_teams').select('id, name, season_id, division_id').in('id', ch).order('id').range(a, b));
  const [seasonRows, divisionRows] = await Promise.all([
    fetchAllIn<{ id: string; name: string; slug: string }>([...new Set([...teamRows.map(t => t.season_id), ...plan.gameChanges.map(g => g.seasonId)])], (ch, a, b) => supabaseAdmin
      .from('league_seasons').select('id, name, slug').eq('org_id', c.orgId).in('id', ch).order('id').range(a, b)),
    fetchAllIn<{ id: string; name: string }>([...new Set(teamRows.map(t => t.division_id).filter((d): d is string => !!d))], (ch, a, b) => supabaseAdmin
      .from('league_divisions').select('id, name').in('id', ch).order('id').range(a, b)),
  ]);
  const seasonOf = new Map(seasonRows.map(s => [s.id, s]));
  const teamOf = new Map(teamRows.filter(t => seasonOf.has(t.season_id)).map(t => [t.id, t]));
  const teamIds = [...teamOf.keys()];
  const seasonIds = [...seasonOf.keys()];
  const divisionName = new Map(divisionRows.map(d => [d.id, d.name]));
  const [coachRows, households] = audience ? await Promise.all([
    fetchAllIn<{ team_id: string; name: string | null; email: string | null; user_id: string | null }>(teamIds, (ch, a, b) => supabaseAdmin
      .from('league_team_coaches').select('team_id, name, email, user_id').in('team_id', ch).is('removed_at', null).order('created_at').order('id').range(a, b)),
    readHouseholds(teamIds),
  ]) : [[], [] as Household[]];
  const sender = (c.senderEmail ?? '').trim().toLowerCase();
  const zone = timesInZoneSentence();

  const linesOf = new Map<string, string[]>(), familyLinesOf = new Map<string, string[]>(), firstDayOf = new Map<string, string>();
  for (const r of rows) {
    (linesOf.get(r.teamId) ?? linesOf.set(r.teamId, []).get(r.teamId)!).push(leagueRowLine(r, placeOf));
    (familyLinesOf.get(r.teamId) ?? familyLinesOf.set(r.teamId, []).get(r.teamId)!).push(...familyRowLines(r, placeOf));
    const first = firstDayOf.get(r.teamId);
    if (!first || r.days[0] < first) firstDayOf.set(r.teamId, r.days[0]);
  }
  const partOf = (teamId: string, child: string): FamilyPart | null => {
    const t = teamOf.get(teamId);
    return t && familyLinesOf.has(teamId) ? { child, team: t.name, lines: familyLinesOf.get(teamId)!, firstDay: firstDayOf.get(teamId)! } : null;
  };

  // Each household as an opaque key ("h3"), so the window counts a family with children on two teams once — and no
  // address leaves the server.
  const householdKey = new Map(households.map((h, i) => [h.key, `h${i}`]));

  const teams: PreviewLeagueTeam[] = [];
  for (const teamId of teamIds) {
    const t = teamOf.get(teamId)!;
    const season = seasonOf.get(t.season_id)!;
    // One row per coach address, never the sender's own (a sender who also coaches the team is told by sending).
    const seen = new Set<string>();
    const coaches = coachRows.filter(x => x.team_id === teamId && x.email?.trim() && x.user_id !== c.senderId).flatMap(x => {
      const email = x.email!.trim().toLowerCase();
      if (email === sender || seen.has(email)) return [];
      seen.add(email);
      return [{ userId: x.user_id, name: x.name, email }];
    });
    const keys = households.filter(h => h.children.some(ch => ch.teamId === teamId)).map(h => householdKey.get(h.key)!);
    const division = t.division_id ? divisionName.get(t.division_id) ?? '' : '';
    const lines = linesOf.get(teamId) ?? [];
    teams.push({
      teamId, teamName: t.name, seasonId: t.season_id, divisionName: division, lines, coaches, families: keys.length, households: keys,
      group: leagueGroupLine(division, coaches.length, keys.length),
      sample: leagueCoachEmail({
        orgName: c.orgName, scheduleName: c.loaded.row.name, teamName: t.name, recipientNames: coaches.map(x => x.name),
        lines, familiesTold: keys.length > 0, link: coachTeamPath(c.orgSlug, season.slug, teamId), zoneSentence: zone,
      }),
    });
  }
  teams.sort((a, b) => a.divisionName.localeCompare(b.divisionName) || a.teamName.localeCompare(b.teamName));

  const divisionOf = new Map<string, string | null>();
  for (const s of seasonIds) {
    const ids = [...new Set([...teamOf.values()].filter(t => t.season_id === s).map(t => t.division_id))];
    divisionOf.set(s, ids.length === 1 ? ids[0] : null);
  }
  const counts = new Map<string, LeagueNoticeCounts>();
  const countsOf = (s: string) => counts.get(s) ?? counts.set(s, { ...NO_LEAGUE_COUNTS }).get(s)!;
  for (const ch of plan.changes) {
    const s = teamOf.get(ch.teamId)?.season_id;
    if (!s) continue;
    const n = countsOf(s);
    if (ch.kind === 'moved') n.moved += 1; else n.cancelled += 1;
  }

  // The divisions' games (9d-2b Part 5): one row per division and slot it sat on. Only a season of this club's is named.
  const gameGroups = new Map<string, { seasonId: string; divisionId: string; published: boolean; fromSlotId: string; toSlotId: string | null; moved: number; needsDate: number; removed: number }>();
  for (const g of plan.gameChanges) {
    if (!seasonOf.has(g.seasonId)) continue;
    const key = `${g.divisionId}:${g.fromSlotId}`;
    const grp = gameGroups.get(key) ?? gameGroups.set(key, { seasonId: g.seasonId, divisionId: g.divisionId, published: g.published, fromSlotId: g.fromSlotId, toSlotId: null, moved: 0, needsDate: 0, removed: 0 }).get(key)!;
    if (g.toSlotId) grp.toSlotId = g.toSlotId;
    if (g.kind === 'moved') grp.moved += 1; else if (g.kind === 'needsDate') grp.needsDate += 1; else grp.removed += 1;
    const n = countsOf(g.seasonId);
    if (g.kind === 'moved') n.gamesMoved += 1; else if (g.kind === 'needsDate') n.gamesNeedDate += 1; else n.gamesRemoved += 1;
    if (g.published && g.kind !== 'removed') n.gamesWaiting += 1;
  }
  const divisionNameOf = (id: string) => gameDivision.get(id)?.name ?? '';
  const gamesOut: PreviewLeagueGames[] = [...gameGroups]
    .sort(([, a], [, b]) => divisionNameOf(a.divisionId).localeCompare(divisionNameOf(b.divisionId), 'en-CA', { numeric: true })
      || slotById.get(a.fromSlotId)!.startMs - slotById.get(b.fromSlotId)!.startMs)
    .map(([key, grp]) => {
      const from = slotById.get(grp.fromSlotId)!, to = grp.toSlotId ? slotById.get(grp.toSlotId)! : null;
      const division = divisionNameOf(grp.divisionId);
      return {
        key, seasonId: grp.seasonId, divisionId: grp.divisionId, divisionName: division, day: faceOf((to ?? from).startMs, (to ?? from).endMs, (to ?? from).id).day,
        name: houseLeagueUse(division, 'games'),
        line: leagueGamesLine(faceOf(from.startMs, from.endMs, from.id), to ? faceOf(to.startMs, to.endMs, to.id) : null, placeOf),
        sub: leagueGamesSub({ division, published: grp.published, moved: grp.moved, needsDate: grp.needsDate, removed: grp.removed }),
      };
    });
  return {
    teams, seen: leagueFingerprint(plan.step), step: plan.step, households, partOf,
    seasons: new Map(seasonRows.map(s => [s.id, s.name])), divisionOf, counts, games: gamesOut,
  };
}

/**
 * SEND THE CHANGES' MONEY (Stage 11d Ask 8; Session C; a schedule on several permits P9 B, Session E's test) — pure, the
 * one place the send works it out. Each slot at the rate the bill kept for its permit; a permit that was NOT behind the
 * bill when it was made (Add time) at ITS OWN price, kept from this send (`fresh`); only the teams the club's changes
 * touch measured again (`valuesAfterChanges`), so a team the change does not reach keeps its value to the cent; each
 * team's gain a NEW correction with its own payments over the slots it gained (`correctionInstallments`) — never a
 * re-spread of what it already owes; a loss credited off what it owes (written by the step).
 */
export function changesMoney(
  c: Pick<Context, 'slots' | 'slotIdOf' | 'assignments' | 'teams' | 'prices'>,
  plan: Pick<ChangesPlan, 'byTeam' | 'gainedSlots'>,
  kept: KeptRates,
  before: Readonly<Record<string, number>>,
  handBacks: readonly HandBackRow[],
  o: { periods: readonly PaymentPeriod[]; today: string },
): { now: Map<string, number>; correction: { gains: Map<string, number>; losses: Map<string, number> }; fresh: Map<string, number>; splits: TimeSplit[] } {
  const { rateOf, fresh } = keptRateOf(kept, c.prices.hourOf);
  const measured = measureWithHandBacks(handBacks, billSlotsOf(c.slots, c.assignments, c.prices.priceKeyOf), c, rateOf, kept.scale);
  const atRate = sharesAtRates(measured, measured.oneRate, c.teams.map(t => t.id));
  const paymentWeight = measured.oneRate === null ? rateOf : undefined;
  const now = valuesAfterChanges(before, atRate, new Set(plan.byTeam.keys()));
  const correction = billCorrections(before, now);
  const splits: TimeSplit[] = [...correction.gains].map(([t, cents]) => {
    const installments = correctionInstallments(cents, t, plan.gainedSlots.get(t) ?? [], o.periods, o.today, paymentWeight);
    const gainedMinutes = pricedMinutes(plan.gainedSlots.get(t) ?? []).get(t) ?? 0;
    return {
      teamId: t, programYearId: c.teams.find(x => x.id === t)?.season?.id ?? '', amount: cents / 100,
      splitValue: Math.max(0.01, Math.round((gainedMinutes / 60) * 100) / 100),
      paymentSchedule: installments.length > 1 ? 'custom' as const : 'standard' as const, notes: null, installments,
    };
  });
  return { now, correction, fresh, splits };
}

/**
 * ⚖ A HAND-BACK IS NEVER THE CLUB TAKING TIME (Stage 11d, Asks 8 and 9; S11D-03's hidden owed-back). A team's measure
 * at Send the changes adds back the priced minutes of every slot it handed back — a plain hand-back's (the team still
 * pays for that time, so it stays in what the team was billed) unless the team holds the slot again, and an accepted
 * ask's always (its money settled at the answer; a slot the club gives back to the team reads as time gained and is
 * billed). Without it, a team the club's changes touch would be measured on what it holds now, and every Sunday it handed
 * back would read as a loss and be credited a second time.
 * Part C (mig 330): a Sunday TAKEN BACK is no longer `handed_back` on its record, so its minutes stop being added back —
 * the team holds it again and is measured on it, exactly as before it was handed back. A LATE ask's rows become
 * `handed_back` only at Accept: its later moment wins the dedupe below, so that Sunday reads as an accepted ask's (added
 * back always; given back by the club, it is time gained and billed). A waiting or declined late ask adds nothing.
 */
async function withHandedBack(orgId: string, scheduleId: string, billSlots: readonly BillSlot[], c: Context, rateOf: (s: BillSlot) => number, scale: number): Promise<TeamMeasure> {
  return measureWithHandBacks(await readHandBacks(orgId, scheduleId), billSlots, c, rateOf, scale);
}

/** A slot handed back, as the measure reads it (`club_schedule_hand_back_slots` with its hand-back). */
export interface HandBackRow { slot_id: string | null; priced_minutes: number | string; club_schedule_hand_backs: { team_id: string; state: string; asked_at: string; closed_at: string | null } | null }

async function readHandBacks(orgId: string, scheduleId: string): Promise<HandBackRow[]> {
  return fetchAll<HandBackRow>((a, b) => supabaseAdmin
    .from('club_schedule_hand_back_slots').select('slot_id, priced_minutes, club_schedule_hand_backs!inner ( team_id, state, schedule_id, asked_at, closed_at )')
    .eq('org_id', orgId).eq('handed_back', true).eq('club_schedule_hand_backs.schedule_id', scheduleId).order('id').range(a, b));
}

/** `withHandedBack`'s measure, once the hand-backs are read (pure). */
function measureWithHandBacks(rows: readonly HandBackRow[], billSlots: readonly BillSlot[], c: Pick<Context, 'slots' | 'slotIdOf' | 'assignments'>, rateOf: (s: BillSlot) => number, scale: number): TeamMeasure {
  const keyOf = new Map([...c.slotIdOf].map(([key, id]) => [id, key]));
  // Session C: each team's VALUE beside its minutes — a slot at its kept rate, a Sunday handed back at its slot's (the
  // bill's rate when the slot is gone) — and whether every one of them bills at one rate (then the minutes path, as before).
  const billSlotOf = new Map(c.slots.map((s, i) => [s.key, billSlots[i]]));
  const minutes = pricedMinutes(billSlots), values = pricedValues(billSlots, rateOf);
  let oneRate = uniformRate(billSlots, rateOf);
  // A Sunday handed back, given back by the club and handed back again counts ONCE — its latest hand-back (/review
  // 2026-10-13): two records of one slot would add its minutes twice and read the team as gaining time.
  const when = (r: (typeof rows)[number]) => r.club_schedule_hand_backs?.closed_at ?? r.club_schedule_hand_backs?.asked_at ?? '';
  const seen = new Set<string>();
  for (const r of [...rows].sort((x, y) => when(y).localeCompare(when(x)))) {
    const hb = r.club_schedule_hand_backs;
    if (!hb || (hb.state !== 'landed' && hb.state !== 'accepted')) continue;
    if (r.slot_id) {
      const once = `${r.slot_id}|${hb.team_id}`;
      if (seen.has(once)) continue;
      seen.add(once);
    }
    const key = r.slot_id ? keyOf.get(r.slot_id) : undefined;
    if (hb.state === 'landed' && key && (c.assignments.get(key) ?? []).includes(hb.team_id)) continue;
    const back = key ? billSlotOf.get(key) : undefined;
    const rate = back ? rateOf(back) : scale;
    if (oneRate !== null && rate !== oneRate) oneRate = null;
    minutes.set(hb.team_id, (minutes.get(hb.team_id) ?? 0) + Number(r.priced_minutes));
    values.set(hb.team_id, (values.get(hb.team_id) ?? 0) + Number(r.priced_minutes) * rate);
  }
  return { minutes, values, oneRate };
}

/** A team's measure at a bill's rates (Session C): its priced minutes and value, hand-backs added back, and the one rate
 *  they all bill at (null at more than one). */
interface TeamMeasure { minutes: Map<string, number>; values: Map<string, number>; oneRate: number | null }

/** A rate the step keeps (`club_schedule_bill_rates`, mig 489): cents per full-field minute. */
interface KeptRateRow { permitId: string; permitName: string; scale: number }

/** Each loss held to what the club can still give that team back on this schedule (`club_hand_back_room`: billed, less
 *  credited, owed back or asked for); a team with nothing left is no money loss at all. Time added while "Bill the
 *  corrections" was off joins the baseline, so a loss can be larger than anything the team was charged. */
async function withinTheBill(orgId: string, scheduleId: string, losses: ReadonlyMap<string, number>): Promise<Map<string, number>> {
  const held = new Map<string, number>();
  await Promise.all([...losses].map(async ([teamId, cents]) => {
    const most = Math.min(cents, await handBackRoom(orgId, scheduleId, teamId, null));
    if (most > 0) held.set(teamId, most);
  }));
  return held;
}

/** How a team's lost time settles (Ask 8): off what it still owes on the schedule's bills, latest payment first; the rest
 *  owed back by the club. The step writes the same application (`club_credit_apply`). */
async function lostTime(orgId: string, scheduleId: string, teamId: string, cents: number, c: Context): Promise<{ lost: LostTime; locked: string | null }> {
  const pool = await schedulePoolInstallments(orgId, scheduleId, teamId);
  // A bill the credit touches that counts in a closed fiscal year refuses it (the step raises; said here first).
  const { creditCents, payCents, moves, lockedYear: locked } = await previewCredit(orgId, pool, cents);
  const first = pool.splits.find(s => s.allocationId === c.loaded.row.allocation_id) ?? pool.splits[0];
  return {
    lost: {
      cents, creditCents, payCents, moves,
      request: {
        programYearId: c.teams.find(t => t.id === teamId)?.season?.id ?? first?.programYearId ?? '',
        budgetItemId: first?.budgetItemId ?? null, budgetCategoryId: first?.budgetCategoryId ?? null,
      },
    },
    locked,
  };
}

/** The last send that the teams were told (final or changes) — the corrections' baseline and "Last sent". Only sends whose
 *  step LANDED: a claim whose step was refused (or never ran) is no send. */
async function lastSends(orgId: string, scheduleId: string) {
  // Stage 5 (mig 574): a coach trade that moved money lands a row of kind 'trade' — the baseline it moved, never a send the
  // teams were told of. It is the corrections' baseline when latest (`told`), and nothing else here reads it.
  const rows = await fetchAll<{ id: string; kind: SendKind | 'trade'; sent_at: string; sent_by: string | null; team_values: Record<string, number>; league_slot_ids: string[] | null }>((a, b) => supabaseAdmin
    .from('club_schedule_sends').select('id, kind, sent_at, sent_by, team_values, league_slot_ids').eq('org_id', orgId).eq('schedule_id', scheduleId)
    .not('landed_at', 'is', null).order('sent_at', { ascending: false }).range(a, b));
  const sends = rows.filter((x): x is typeof x & { kind: SendKind } => x.kind !== 'trade');
  // A late bill's row carries the baseline too (its `team_values`): the next Send the changes measures from what it billed.
  const told = rows.find(s => s.kind === 'final' || s.kind === 'changes' || s.kind === 'bill' || s.kind === 'trade') ?? null;
  // The last send that told the teams their PRACTICES: house league's "new since the last send" cutoff is this, never a late
  // bill's (a league admin's hand-out sets no `changed_since_sent`, so time handed to house league between Finalize and a
  // late bill must still read as new at the next Send the changes).
  const practicesTold = sends.find(s => s.kind === 'final' || s.kind === 'changes') ?? null;
  return { last: sends[0] ?? null, told, practicesTold, review: sends.find(s => s.kind === 'review') ?? null };
}

// ── The preview ──────────────────────────────────────────────────────────────────────────────────

export async function previewSend(sctx: SchedulerCtx, asked: LoadedSchedule, kind: SendKind, opts: {
  replyBy?: string | null; bill?: unknown;
  /** Send the changes' "Bill the corrections" switch (default on). Off: what each team is TOLD drops its correction and
   *  its credit (the emails, the correction bell, the window's line) — the step already skips them itself under the same
   *  switch. ⚠ Only what is told: the plan, the splits, the baseline and the `lost` map the step reads are untouched. */
  corrections?: boolean;
  /** Only the Send window's read asks for this: the club's band and reply line, for the family email's sample. The send, a part's
   *  preview and house league's own-time read never show the sample, so they skip its reads. */
  withFamilyFace?: boolean;
} = {}): Promise<FullPreview> {
  // ⚖ A FINAL SCHEDULE'S FIRST BILL, MADE LATER (mig 481): its terms ride with the REQUEST, not the schedule — nothing is
  // stored until the send lands, so a window closed halfway leaves nothing half-billed. The schedule is read as if it
  // carried them, so the bill is worked out by the one `computeBill` Finalize uses.
  const blockers: SendPreview['blockers'] = [];
  let loaded = asked;
  let billTerms: BillTerms | null = null;
  if (kind === 'bill') {
    if (!sctx.canMoney) blockers.push({ code: 'bill_money', error: R.billMoney });
    else {
      const read = await readBill(sctx.ctx.org.id, opts.bill ?? null);
      if (!read.ok) blockers.push({ code: read.code, error: read.error });
      else if (!read.value) blockers.push({ code: 'bad_bill', error: R.billAgain });
      else {
        billTerms = read.value;
        loaded = { ...asked, row: { ...asked.row, bill_line_id: billTerms.lineId, bill_permit_id: billTerms.permitId, bill_amount: billTerms.amount, bill_plan: billTerms.plan, bill_first_due: billTerms.firstDue, bill_dates: billTerms.dates, bill_price_mode: billTerms.mode } };
      }
    }
  }
  const [c, { last, told, practicesTold }] = await Promise.all([contextFor(sctx, loaded), lastSends(sctx.ctx.org.id, loaded.row.id)]);
  const row = loaded.row;
  if (kind === 'bill') {
    if (asked.row.state !== 'final') blockers.push({ code: 'not_final', error: R.billNotFinal });
    else if (asked.row.allocation_id || asked.row.bill_plan) blockers.push({ code: 'already_billed', error: R.billAlready });
    else {
      if (asked.row.changed_since_sent) blockers.push({ code: 'changes_waiting', error: R.billChangesWaiting });
      const { count, error } = await supabaseAdmin.from('club_schedule_hand_backs').select('id', { count: 'exact', head: true })
        .eq('org_id', c.orgId).eq('schedule_id', row.id).eq('state', 'waiting');
      if (error) throw error;
      if (count) blockers.push({ code: 'asks_waiting', error: R.billAsksWaiting });
    }
  }
  // "Last sent … by …".
  const nameOf = await resolvePersonNamer(c.orgId, [last?.sent_by]);
  const teamName = teamNamer(c.teams);
  const scheduled = teamsInSlots(c);

  if (kind === 'final' && row.state === 'final') blockers.push({ code: 'already_final', error: R.alreadyFinal });
  if (kind === 'review' && row.state === 'final') blockers.push({ code: 'already_final', error: R.alreadyFinal });
  if (kind === 'changes' && row.state !== 'final') blockers.push({ code: 'not_final', error: R.notFinal });

  // The bill now, and the money it settles.
  // A late bill is worked out only from the terms the request carried (a money reader's, validated above): without them the
  // stored row's bill — a draft's staged one — would be priced for a reader who may not see money, and its total said in the
  // statement the GET returns whole.
  const bill = kind === 'changes' || (kind === 'bill' && !billTerms) ? null : computeBill(row, billSlotsOf(c.slots, c.assignments, c.prices.priceKeyOf), c.prices.hourOf, c.teams.map(t => t.id));
  let splits: TimeSplit[] | undefined, rate: number | null = null, teamValues: Record<string, number> | undefined;
  /** The rates the step keeps: every permit behind a first bill, or a permit a Send the changes bills for the first time
   *  (P9 B). */
  let rates: KeptRateRow[] = [];
  const rateRows = (m: ReadonlyMap<string, number>): KeptRateRow[] => [...m].map(([permitId, scale]) => ({ permitId, permitName: c.prices.names.get(permitId) ?? '', scale }));
  if (bill) {
    const total = bill.shares?.totalCents ?? 0;
    // A review books and bills nothing (Ask 24): it asks only who may show the teams their bill. The line's room, its year
    // and a price are Finalize's questions — a review never waits on them (/review 2026-10-11).
    if (kind === 'review') {
      if (!sctx.canMoney) blockers.push({ code: 'bill_money', error: R.billMoney });
    } else {
      blockers.push(...(await billBlockers(c, sctx.canMoney, total, row.bill_first_due ?? row.bill_dates?.[0] ?? null)));
    }
    if (bill.shares) {
      const seasons = new Map(c.teams.filter(t => t.season).map(t => [t.id, t.season!.id]));
      splits = timeSplits({ slots: bill.billSlots, shares: bill.shares, periods: bill.periods, seasons, priced: bill.priced });
      rate = bill.shares.rate;
      rates = rateRows(bill.shares.rates);
      teamValues = Object.fromEntries(bill.shares.shares);
      if (kind === 'bill') {
        // ⚖ THE BASELINE OF A LATE BILL counts the time a team already handed back as part of its measure (as Send the
        // changes measures a team it touches). The bill prices what each team holds now, so a Sunday handed back before it
        // is not billed — and without this, the next Send the changes would read that Sunday as time GAINED and bill it.
        // A team that handed back ALL its time has no share but is measured, so it joins the baseline too
        // (`valuesAfterChanges`, as Send the changes builds the next one): left out, it would be "new to the bill" then.
        const { rateOf } = keptRateOf({ scale: bill.shares.rate, byPermit: bill.shares.rates }, c.prices.hourOf);
        const measured = await withHandedBack(c.orgId, row.id, bill.billSlots, c, rateOf, bill.shares.rate);
        const touched = new Set([...measured.minutes].filter(([teamId, minutes]) => minutes !== (bill.priced.get(teamId) ?? 0)).map(([teamId]) => teamId));
        if (touched.size) teamValues = Object.fromEntries(valuesAfterChanges(teamValues, sharesAtRates(measured, measured.oneRate, c.teams.map(t => t.id)), touched));
      }
    // No bill and no typed amount: no permit prices the time — or some permit behind the teams' time has no price, so the
    // time has no whole price either (/review, Session C): the club types what the teams pay.
    } else if ((kind === 'final' || kind === 'bill') && row.bill_amount == null
      && (!c.prices.permits.some(x => x.fullHour != null) || teamsOnly([...bill.priced.keys()]).some(t => (bill.priced.get(t) ?? 0) > 0))) blockers.push({ code: 'bill_no_price', error: R.billNoPrice });
  }

  // Seasons (Ask 15): a slot lands on the team's running season; a team without one can't take one.
  if (kind === 'final') {
    for (const t of scheduled) if (!t.season) blockers.push({ code: 'season_closed', error: R.seasonClosed(t.name), teamId: t.id });
  } else if (kind === 'bill') {
    // Only a team with a share is billed; its running season carries the bill's payments.
    for (const t of scheduled) if (!t.season && teamValues?.[t.id]) blockers.push({ code: 'season_closed', error: R.seasonClosed(t.name), teamId: t.id });
  }

  // Changes, and the money they settle (build question B, amended by Stage 11d Ask 8).
  let plan: ChangesPlan | undefined;
  let correction: { gains: Map<string, number>; losses: Map<string, number> } | undefined;
  let correctionBlocked: SendPreview['correctionBlocked'] = null;
  // ⚖ Ask 9: a hand-back is never a change waiting for a send — always empty (the shape stays for the window).
  const handedBack: SendPreview['handedBack'] = [];
  const lost = new Map<string, LostTime>();
  if (kind === 'changes') {
    plan = planChanges(c, await readPractices(c.orgId, loaded.slots.map(s => s.id)));
    for (const t of plan.seasonless) blockers.push({ code: 'season_closed', error: R.seasonClosed(teamName(t)), teamId: t });
    const kept = row.allocation_id ? await readBillTerms(c.orgId, row) : null;
    if (kept && kept.scale) {
      // Only the teams the CLUB's changes touch are measured again (`valuesAfterChanges`) — a hand-back is the team's own
      // act — and each is measured with the time it handed back added back (`withHandedBack`), so a Sunday handed back is
      // never read as one the club took (S11D-03).
      const before = told?.team_values ?? {};
      const today = tournamentToday();
      const periods = paymentPeriods(row.bill_plan ?? 'one', { firstDue: row.bill_first_due ?? today, dates: row.bill_dates, lastDay: row.ends_on });
      // Each slot at its kept rate; a permit that was not behind the bill at its own price, kept from this send (P9 B).
      const money = changesMoney(c, plan, kept, before, await readHandBacks(c.orgId, row.id), { periods, today });
      rates = rateRows(money.fresh);
      const now = money.now;
      // ⚖ A loss never gives back more than the schedule billed the team (owner 2026-12-01; the step caps it too, mig 583).
      correction = { gains: money.correction.gains, losses: await withinTheBill(c.orgId, row.id, money.correction.losses) };
      // Ask 8: a team that LOST time is credited off what it owes (the rest owed back) — worded here, written in the step.
      for (const [t, cents] of correction.losses) {
        const settled = await lostTime(c.orgId, row.id, t, cents, c);
        lost.set(t, settled.lost);
        if (settled.locked && !correctionBlocked) correctionBlocked = { code: 'year_closed', error: HAND_BACK_WORDS.refuse.yearClosed(settled.locked) };
        if (settled.lost.payCents > 0 && !settled.lost.request.programYearId && !correctionBlocked) correctionBlocked = { code: 'season_closed', error: R.seasonClosed(teamName(t)) };
      }
      // Crediting a team is money too: a sender without Money can't send changes that take time from one (the gains check
      // below only ever met a bill). They turn "Bill the corrections" off to send the changes without it.
      if (correction.losses.size > 0 && !sctx.canMoney) correctionBlocked = { code: 'bill_money', error: R.creditMoney };
      teamValues = Object.fromEntries(now);
      const gainTotal = [...correction.gains.values()].reduce((a, b) => a + b, 0);
      if (gainTotal > 0) {
        const blocked = await billBlockers(c, sctx.canMoney, gainTotal, today);
        correctionBlocked = correctionBlocked ?? blocked[0] ?? null;
        splits = money.splits;
        for (const s of splits) if (!s.programYearId && !correctionBlocked) correctionBlocked = { code: 'season_closed', error: R.seasonClosed(teamName(s.teamId)) };
      }
    }
  }

  // ⚖ PHASE 8 (Session 3, drawing tab 5; owner rulings 4 and 5): SEND THE CHANGES SENDS THE FAMILY. On a schedule with added
  // parts, every part with something to send goes with it — an unsent part's first send (Finalize's step on the part: its
  // practices, and its bill of its own when one rides with it) and a sent part's own changes. Each is worked out by its own
  // preview here and runs its own step at the send; the teams are told once.
  const subs = kind === 'changes' && !row.part_of_schedule_id ? await partsToSend(sctx, row.id, opts.corrections !== false) : [];
  // The parent's own Rep Teams gate, asked of each part too: a member kept out of Rep Teams never sends a part that holds them.
  if (!sctx.repTeams && subs.some(s => touchesRepTeams(s.loaded))) blockers.push({ code: 'rep_teams_closed', error: R.repTeamsClosed });
  for (const s of subs) for (const b of s.preview.blockers) if (!blockers.some(x => x.code === b.code && x.error === b.error)) blockers.push(b);
  if (!correctionBlocked) correctionBlocked = subs.find(s => s.preview.correctionBlocked)?.preview.correctionBlocked ?? null;
  // An added part's FIRST send: its practices are new to each team, so the team is told them as the gains they are.
  const partFirst = kind === 'final' && !!row.part_of_schedule_id;
  if (partFirst) plan = planChanges(c, []);

  // Who is told.
  const billedSplits = splits ?? [];
  // A late bill tells only the teams it bills — a team in the slots with no share has nothing to hear. A family's Send the
  // changes tells every team any member changes.
  const subAudience = subs.flatMap(s => [...s.preview.teams.map(t => t.teamId), ...s.preview.unreachable.map(u => u.teamId)]);
  const audienceIds = new Set(kind === 'changes' ? [...(plan?.byTeam.keys() ?? []), ...subAudience] : kind === 'bill' ? billedSplits.map(s => s.teamId) : scheduled.map(t => t.id));
  const audience = c.teams.filter(t => audienceIds.has(t.id));
  const [people, familyRead] = await Promise.all([
    schedulePeople(c.orgId, audience.map(t => t.id), c.senderId, kind),
    // ⚖ STAGE 8 (S8·1): only Send the changes tells a rep team's families. The first final hand-out, a review and a late bill
    // tell none. A failed read is no families and a logged line, never a failed preview.
    kind === 'changes'
      ? readRepFamilies(c.orgId, audience.map(t => t.id)).catch(e => { console.error('[club-schedule-send] the families could not be read for the send:', e); return null; })
      : Promise.resolve(null),
  ]);
  const toldCorrections = opts.corrections !== false;
  const replyBy = kind === 'review' ? (opts.replyBy && isCalendarDate(opts.replyBy) ? opts.replyBy : row.reply_by ?? addCalendarDays(tournamentToday(), 7)) : null;
  // A review lands on the Overview's list of the club's proposals (`#club-proposals`, components/coaches/ClubReviewCard.tsx):
  // since 2026-11-14 it is a row list in the Overview's tail, below the fold on a phone, not a card at the top.
  const scheduleLink = (t: string) => (kind === 'review' ? `/${c.orgSlug}/coaches/teams/${t}#club-proposals` : `/${c.orgSlug}/coaches/teams/${t}/schedule`);
  const firstDay = c.slots[0]?.day ?? row.starts_on, lastDay = c.slots[c.slots.length - 1]?.day ?? row.ends_on;
  const venueNames = [...new Set(c.slots.map(s => c.places.venueName.get(s.venueId) ?? ''))].filter(Boolean);
  const slotCount = new Map<string, number>();
  for (const s of c.slots) for (const t of c.assignments.get(s.key) ?? []) slotCount.set(t, (slotCount.get(t) ?? 0) + 1);
  const splitOf = new Map(billedSplits.map(s => [s.teamId, s]));
  // What each member of the family tells a team on Send the changes: the schedule's own lines and money, then each part's
  // (its lines, its own correction or credit, a first send's bill of its own). One member — the schedule — when it has none.
  const sharesOf = (teamId: string): MemberShare[] => [
    {
      memberId: row.id, label: null, lines: (plan?.byTeam.get(teamId) ?? []).map(ch => changeLine(ch, clockOf)),
      groups: changeGroups(plan?.byTeam.get(teamId) ?? [], clockOf),
      billedCents: toldCorrections ? correction?.gains.get(teamId) ?? null : null, lost: toldCorrections ? lost.get(teamId) ?? null : null, bill: null,
    },
    ...subs.flatMap(s => {
      const st = s.preview.teams.find(x => x.teamId === teamId);
      return st ? [{
        memberId: s.loaded.row.id, label: s.label, lines: st.lines, groups: st.groups, billedCents: st.billedCents, lost: st.lost,
        bill: s.kind === 'final' && st.bill ? { name: s.loaded.row.name, ...st.bill } : null,
      }] : [];
    }),
  ];
  /** The rows of WHO IS TOLD and each team's emails — for the members whose steps `landed` (the send's telling, after a later
   *  member was refused), or all of them (the preview). */
  const tell = (landed?: ReadonlySet<string>) => {
    const teams: PreviewTeam[] = [];
    const unreachable: SendPreview['unreachable'] = [];
    const billNotTold: SendPreview['billNotTold'] = [];
    for (const t of audience) {
      const p = people.get(t.id)!;
      const slots = slotCount.get(t.id) ?? 0;
      const split = splitOf.get(t.id);
      const teamBill = kind !== 'changes' && split ? { cents: toCents(split.amount), installments: split.installments } : null;
      const facts = kind === 'changes' ? familyTeamFacts(sharesOf(t.id), landed) : null;
      // A team only an unlanded member reached has nothing to be told.
      if (landed && facts && !facts.lines.length && !facts.partBills.length && !facts.billedCents && !facts.lost) continue;
      const lines = facts ? facts.lines
        : partFirst ? (plan!.byTeam.get(t.id) ?? []).map(ch => changeLine(ch, clockOf))
        : kind === 'bill' ? [] : patternsFor(c, t.id);
      const groups = facts ? facts.groups : partFirst ? changeGroups(plan!.byTeam.get(t.id) ?? [], clockOf) : [];
      const billedCents = facts?.billedCents ?? null;
      const teamLost = facts?.lost ?? null;
      const partBills = facts?.partBills ?? [];
      if (!p.people.length) {
        unreachable.push({ teamId: t.id, teamName: t.name, why: p.why!, sentence: unreachableSentence(t.name, p.why!, slots, kind) });
        continue;
      }
      // ⚖ Money terms go only to people who can open Money (owner 2026-11-13): the money email, and — for a team where some
      // recipients can't — the same words with the money off. A late bill's audience is the teams with a share (and only
      // its Money people), so `teamBill` is always there for it.
      const told = teamEmails({
        kind, orgName: c.orgName, scheduleName: row.name, teamName: t.name, people: p.people, lines, groups,
        venueName: joinWithAnd(venueNames), slotCount: slots, firstDay, lastDay, replyBy,
        bill: teamBill, billedCents, lost: teamLost, partBills,
        link: scheduleLink(t.id), moneyLink: moneySectionHref(`/${c.orgSlug}/coaches/teams/${t.id}`, 'club'),
      });
      if (told.billNotTold) billNotTold.push({ teamId: t.id, teamName: t.name, sentence: billNotToldSentence(t.name, !teamBill && !billedCents && !partBills.length) });
      // Stage 8: the team's families, said as counts, and the email they read — from the SAME groups the coaches' email lists.
      const reach = familyRead?.byTeam.get(t.id);
      const summary = reach ? familySummary(t.name, familyRuns(groups, tournamentToday())) : null;
      const emailed = reach && !reach.closed ? reach.shownEmails : 0;
      teams.push({
        teamId: t.id, teamName: t.name, recipients: p.people, slots, lines, groups, bill: teamBill, billedCents, lost: teamLost, partBills, sample: told.sample, plainSample: told.plainSample,
        families: reach && summary ? { closed: reach.closed, emailed, unconnected: reach.unconnected } : null,
        familySample: reach && summary && emailed ? familySample({ teamName: t.name, summary }) : null,
      });
    }
    return { teams, unreachable, billNotTold };
  };
  const { teams, unreachable, billNotTold } = tell();
  // A part's first send, as its schedule's Send window shows its bill line: its time, and the bill as it would be made.
  const teamSlots = c.slots.filter(s => teamsOnly(c.assignments.get(s.key) ?? []).length);
  const partLine: PartBillLine | null = partFirst ? {
    minutes: teamSlots.reduce((n, s) => n + (s.endMs - s.startMs) / 60_000, 0),
    permitNames: [...new Set(c.slots.map(s => (s.permitId ? c.prices.names.get(s.permitId) ?? '' : '')).filter(Boolean))],
    teamNames: scheduled.filter(t => teamsOnly([t.id]).length).map(t => t.name),
    bill: partBillOf(billedSplits.map(s => ({ teamName: teamName(s.teamId), cents: toCents(s.amount), installments: s.installments }))),
  } : null;

  const finalRows = kind === 'final' ? scheduled.flatMap(t => t.season ? c.slots.filter(s => (c.assignments.get(s.key) ?? []).includes(t.id)).map(s => rowFor(c, s, t.id, t.season!.id)) : []) : undefined;
  // House league's half (Stage 11b Part 5): only a final schedule's changes move its practices.
  // Stage 13d (A1, A2), beside it: the house league time this send gives or takes back, per season — the WHO IS TOLD line and
  // the bells read this one answer. A failed read is no line and no bell, never a failed preview.
  // ⚖ A season's OWN time tells no one (Scheduling end to end Stage 6, S6·6): its send has no handoff, so no
  // `house_league_time_given` bell rings and no open ask is cleared. The club's time from a permit (S6·9) keeps both.
  const [half, timeHandoff, familyFace] = await Promise.all([
    kind === 'changes' && row.state === 'final' ? leagueHalf(c) : Promise.resolve(null),
    row.league_season_id
      ? Promise.resolve({ told: null })
      : timeHandoffFor({ orgId: c.orgId, kind, state: row.state, senderId: c.senderId, slots: c.loaded.slots, places: c.places, lastTold: practicesTold })
        .catch(e => { console.error('[club-schedule-send] house league’s time could not be read for the send:', e); return null; }),
    // Stage 8 follow-up: the family email's band and reply line, read only when some family is emailed by this send.
    opts.withFamilyFace && teams.some(t => t.familySample) ? familyEmailFace(sctx.ctx.org) : Promise.resolve(null),
  ]);
  // House league's half of every member (a part's own changes can move its league practices too): one list in the window,
  // one fingerprint the press must find; each member's step and its families' notices take its own half.
  const halves = [half, ...subs.map(s => s.preview.half ?? null)];
  const leagueTeams = halves.flatMap(h => h?.teams ?? []);
  const leagueGames = halves.flatMap(h => h?.games ?? []);
  const statement = kind === 'review' ? W.reviewStatement(replyBy)
    : kind === 'bill' ? W.lateBillStatement(billedSplits.length, moneyCents(billedSplits.reduce((n, s) => n + toCents(s.amount), 0)))
    : kind === 'final' ? W.finalStatement(teamSlots.length, scheduled.length)
    : W.changesStatement(audienceIds.size, handedBack.map(h => h.teamName), leagueTeams.length, new Set(leagueGames.map(g => g.divisionName)).size);
  return {
    kind, scheduleId: row.id, version: row.version, statement, teams, unreachable, billNotTold, blockers, correctionBlocked, replyBy,
    newPrices: kind === 'changes' ? [...rates, ...subs.flatMap(s => s.preview.rates ?? [])].map(x => ({ permitName: x.permitName, fullHour: hourOfScale(x.scale) })) : [],
    lastSent: last ? { at: last.sent_at, by: nameOf(last.sent_by), kind: last.kind } : null,
    handedBack,
    // People who'd be emailed: the rep teams' coaches, and each house-league team's coaches and households (9d2·2).
    // Stage 8: and each rep team's families who will be emailed (the lime counts the same people).
    recipientCount: teams.reduce((n, t) => n + t.recipients.length + (t.families?.emailed ?? 0), 0) + leagueTeams.reduce((n, t) => n + t.coaches.length, 0)
      + new Set(leagueTeams.flatMap(t => t.households)).size,
    league: halves.some(Boolean) ? { teams: leagueTeams, games: leagueGames, seen: halves.map(h => h?.seen ?? '').join('|') } : null,
    leagueTime: timeHandoff?.told?.line ?? subs.find(s => s.preview.leagueTime)?.preview.leagueTime ?? null,
    parts: subs.map(s => ({
      id: s.loaded.row.id, label: s.label, name: s.loaded.row.name, version: s.loaded.row.version, first: s.kind === 'final',
      billSet: !!s.loaded.row.bill_plan, line: s.preview.partLine ?? null,
    })),
    partLine,
    plan, finalRows, splits, rate, rates, teamValues, correction, lost, half, billTerms, timeHandoff,
    family: subs.length ? { subs, teamsFor: landed => tell(landed).teams } : undefined,
    familyRead,
    familyFace,
  };
}

/**
 * THE ADDED PARTS A SEND THE CHANGES TAKES WITH IT (Phase 8, Session 3): each part still a draft (its first send) and each
 * sent part with changes waiting (its own). Oldest first, as the page lists them. Each is previewed as its own send —
 * Finalize's on a draft part, Send the changes' on a sent one — with the same "Bill the corrections" switch.
 */
async function partsToSend(sctx: SchedulerCtx, parentId: string, corrections: boolean): Promise<FamilySub[]> {
  // parts-ok: by the schedule they were added to — the parts this send takes with it.
  const ids = await fetchAll<{ id: string }>((a, b) => supabaseAdmin.from('club_schedules').select('id')
    .eq('org_id', sctx.ctx.org.id).eq('part_of_schedule_id', parentId).or('state.eq.draft,changed_since_sent.eq.true')
    .order('created_at').order('id').range(a, b));
  const loaded = (await Promise.all(ids.map(x => loadSchedule(sctx.ctx.org.id, x.id)))).filter((x): x is LoadedSchedule => !!x);
  return Promise.all(loaded.map(async l => {
    const kind = l.row.state === 'final' ? 'changes' as const : 'final' as const;
    return { loaded: l, kind, label: l.row.part_label ?? l.row.name, preview: await previewSend(sctx, l, kind, { corrections }) };
  }));
}

// ── The send ─────────────────────────────────────────────────────────────────────────────────────

export type SendResult =
  | { ok: true; teams: number; people: number; failed: number; allocationId: string | null; version: number;
      /** What it wrote, checked as every writer's reply is (6a): practices that clash with another booking, and outside a permit. */
      checks: { clashes: number; outsidePermit: number };
      /** Phase 8: a family's send whose later member was refused after earlier ones landed — the refusal, in words. What
       *  landed was told; the rest still waits in Changed since sent. */
      notAll?: string }
  | { ok: false; response: Response };

const json = (status: number, body: object) => ({ ok: false as const, response: new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }) });

/** One member's step, landed: its claimed log row, what it made and wrote. */
interface Landed {
  loaded: LoadedSchedule; kind: SendKind; preview: FullPreview; sendId: string; allocationId: string | null; version: number;
  written: { slotIds: string[]; teamIds: Set<string> | null };
  leagueDone: { moved: number; cancelled: number; uses: number; gamesMoved?: number; gamesPostponed?: number; gamesRemoved?: number } | null;
}

/**
 * SEND. The server recomputes the preview, refuses on any blocker or a version the sender didn't see, claims the send
 * (a double press is refused before a single email), does the one database step, then emails the confirmed teams'
 * people (reply-to the sender), tells them in the bell, and completes the log with what actually went.
 * ⚖ PHASE 8 (Session 3): Send the changes on a schedule with added parts does each member's step in turn — the schedule's
 * own changes first (when it has any), then each part's (its first send, or its own changes) — each with its own claim and
 * log row. The teams are told ONCE, of what landed.
 */
export async function sendSchedule(sctx: SchedulerCtx, loaded: LoadedSchedule, kind: SendKind, body: {
  version?: unknown; teamIds?: unknown; replyBy?: unknown; billCorrections?: unknown;
  /** A late bill (`kind: 'bill'`): its terms, as Bill the teams reads them. */
  bill?: unknown;
  /** Stage 11b Part 5: the house-league teams to email (absent: every one the preview named), and the plan it showed. */
  leagueTeamIds?: unknown; leagueSeen?: unknown;
  /** Phase 8: the added parts the window showed with their versions — a part added, changed or sent since is read again. */
  parts?: unknown;
}): Promise<SendResult> {
  const row = loaded.row;
  if (Number(body.version) !== row.version) return json(409, { error: R.changed, code: 'changed', version: row.version });
  if (!Array.isArray(body.teamIds) || !body.teamIds.every(x => typeof x === 'string')) return json(400, { error: R.noTeamsMatch, code: 'teams_required' });
  const billCorrectionsOn = body.billCorrections !== false;
  // Q-D (owner 2026-11-13): the switch off, the emails and the correction bell say no correction and no credit.
  const preview = await previewSend(sctx, loaded, kind, { replyBy: typeof body.replyBy === 'string' ? body.replyBy : null, bill: body.bill, corrections: billCorrectionsOn });
  if (preview.blockers.length) return json(409, { error: preview.blockers[0].error, code: preview.blockers[0].code, blockers: preview.blockers });
  const subs = preview.family?.subs ?? [];
  // The parts the window showed, each at the version it read: one added, changed or sent since is never sent unseen.
  if (kind === 'changes' && !samePartsSeen(body.parts, subs.map(s => ({ id: s.loaded.row.id, version: s.loaded.row.version })))) {
    return json(409, { error: R.changed, code: 'changed', version: row.version });
  }
  // ⚖ THE PLAN THE OWNER SAW: a league admin's hand-out moves no schedule version, so the house-league half is compared by
  // its fingerprint — a plan that changed under the window is read again, never sent unseen.
  const half = preview.half ?? null;
  if (kind === 'changes' && (typeof body.leagueSeen === 'string' ? body.leagueSeen : '') !== (preview.league?.seen ?? '')) {
    return json(409, { error: R.changed, code: 'changed', version: row.version });
  }
  const leagueConfirmed = new Set(Array.isArray(body.leagueTeamIds)
    ? body.leagueTeamIds.filter((x): x is string => typeof x === 'string')
    : (preview.league?.teams ?? []).map(t => t.teamId));
  if (kind === 'changes' && billCorrectionsOn && preview.correctionBlocked) {
    return json(409, { error: preview.correctionBlocked.error, code: preview.correctionBlocked.code, correction: true });
  }
  const confirmed = new Set(body.teamIds as string[]);
  const orgId = sctx.ctx.org.id, actor = sctx.ctx.user.id;
  const teamName = teamNamer(preview.teams.map(t => ({ id: t.teamId, name: t.teamName })));

  // The schedule's own step — on a family's Send the changes, only when the schedule itself has something to send.
  const plan = preview.plan;
  const ownWork = kind !== 'changes' || !subs.length || row.changed_since_sent
    || (!!plan && (plan.inserts.length > 0 || plan.updates.length > 0 || plan.retire.length > 0))
    || (!!half && !isEmptyLeagueStep(half.step));
  const landed: Landed[] = [];
  if (ownWork) {
    const own = await stepFor(sctx, loaded, kind, preview, { billCorrectionsOn, half, teamName });
    if (!own.ok) return own;
    landed.push(own.landed);
  }
  // Each part's own step, in turn. A refusal after something landed stops there: what landed is told, the rest waits.
  let notAll: string | null = null;
  for (const s of subs) {
    let r: Awaited<ReturnType<typeof stepFor>>;
    try {
      r = await stepFor(sctx, s.loaded, s.kind, s.preview, { billCorrectionsOn, half: s.preview.half ?? null, teamName });
    } catch (e) {
      // A step that THREW after an earlier member landed is a refusal too: that member's change is committed, so its families
      // must still be told (a bare 500 here left them never told, and the retry read the parent as already sent).
      if (!landed.length) throw e;
      console.error('[club-schedule-send] a part’s step failed after an earlier member landed — telling what landed:', e);
      notAll = PART_WORDS.sentPartWay(R.notSaved);
      break;
    }
    if (!r.ok) {
      if (!landed.length) return r;
      notAll = PART_WORDS.sentPartWay(await r.response.clone().json().then((x: { error?: string }) => x.error ?? R.notSaved, () => R.notSaved));
      break;
    }
    landed.push(r.landed);
  }
  // Needs attention clears itself (owner 2026-10-16): a review still waiting on a team ends with Finalize.
  if (kind === 'final') await clearSettled({ orgIds: [orgId], kinds: ['club_schedule_review'] });
  // A team this send gave time to is no longer asking for some (Club seats Stage 4): any time answers it, a practice moved to a new time
  // or place included. Only what landed.
  await answerTeamTimeAsks(orgId, landed.flatMap(l => (l.kind === 'final' ? (l.preview.finalRows ?? []).map(r => r.teamId)
    : l.kind === 'changes' ? [...(l.preview.plan?.byTeam ?? [])].flatMap(([teamId, list]) => (list.some(c => c.kind === 'gains' || c.kind === 'moved') ? [teamId] : [])) : [])));

  // What it wrote, checked (6a): every writer of a booking's time or place answers with the one clash rule's findings.
  const names = preview.teams.map(t => ({ id: t.teamId, name: t.teamName }));
  const checked = await Promise.all(landed.map(l => checkWritten(orgId, l.written, names)));
  const checks = checked.reduce((a, b) => ({ clashes: a.clashes + b.clashes, outsidePermit: a.outsidePermit + b.outsidePermit }), { clashes: 0, outsidePermit: 0 });

  // Who is told: every member's news when all landed; else only the landed members' (never practices that did not land).
  const toldTeams = notAll && preview.family ? preview.family.teamsFor(new Set(landed.map(l => l.loaded.row.id))) : preview.teams;
  const teams = toldTeams.filter(t => confirmed.has(t.teamId));

  // The emails: one per team's person, colleague mail, reply-to the sender (never a recipient — the preview left them out).
  // ⚖ Each person gets the email for them: the money one only if they can open Money (owner 2026-11-13).
  // ⚖ And only if they still want it (owner 2026-12-24): the email goes while the switch of any notice it carries is on, so
  // the bill inside a schedule's email is never lost to the schedule's switch. Someone who turned it off is told by the bell;
  // someone who paused notifications gets neither, so the club reads them with the ones it couldn't deliver to.
  const reach = await noticeReach(orgId, teams.flatMap(t => t.recipients.map(p => p.userId)));
  const reachOf = (t: typeof teams[number], p: typeof teams[number]['recipients'][number]) => reach(p.userId, ...teamBells({
    kind, orgName: sctx.ctx.org.name, scheduleName: row.name, replyBy: preview.replyBy, team: t, staff: [p],
  }).map(b => b.eventType));
  const teamOfEach = (how: NoticeReach) => teams.flatMap(t => t.recipients.filter(p => reachOf(t, p) === how).map(() => t.teamId));
  const bellOnly = teamOfEach('bell');
  const held = teamOfEach('held');
  const sends = teams.flatMap(t => t.recipients.filter(p => reachOf(t, p) === 'email').map(p => {
    const w = emailForPerson(kind, preview.replyBy, t, p);
    return { teamId: t.teamId, email: p.email, subject: w.subject, html: emailHtml(w) };
  }));
  const results = await inParallel(sends, 5, s => sendEmail(s.email, s.subject, s.html, { kind: 'club_schedule_coach', orgId: sctx.ctx.org.id, replyTo: sctx.ctx.user.email ?? null }));
  const sent = results.filter(r => r.status === 'sent').length;
  const reached = [...new Set([...sends.filter((s, i) => results[i].status === 'sent').map(s => s.teamId), ...bellOnly])];

  // The bells ("Your club"): every staff member who sees the schedule, whether or not they have an email — and a bill
  // notice per bill (a part's bill of its own is its own notice, named as the coach's charge is).
  await tellTeams(sctx, row.name, kind, teams.map(t => t.teamId), { ...preview, teams: toldTeams });

  // ⚖ STAGE 8 (S8·1 to S8·5): the confirmed teams' FAMILIES — after the step committed, only for what landed (`teams` is the
  // landed members' news), in their own try. Only Send the changes; the first final hand-out, a review and a late bill tell none.
  const families = kind === 'changes' ? await tellFamilies(sctx, teams, preview.familyRead ?? null) : noneTold();

  let league = { people: 0, failed: 0, teams: 0 };
  // What house league's half told, per member (its coaches and families, and what failed) — the member's own log row counts it.
  const leagueTold = new Map<string, { people: number; failed: number }>();
  for (const l of landed) {
    const mine = l.preview.half ?? null;
    // House league's half, AFTER its step committed (never inside it): each confirmed team's coaches, its families, and
    // the league admins (Stage 11b Part 5; 9d2·2, 9d2·13).
    if (mine && l.leagueDone) {
      const told = await tellHouseLeague(sctx, l.loaded.row.name, mine, mine.teams.filter(t => leagueConfirmed.has(t.teamId)), l.sendId);
      league = { people: league.people + told.people, failed: league.failed + told.failed, teams: league.teams + told.teams };
      leagueTold.set(l.sendId, told);
    }
    // Stage 13d (A1): the time this send gave or took back — a bell per season to whoever runs house league (never the sender).
    if (l.preview.timeHandoff) {
      await tellTimeGiven({ orgId, orgSlug: sctx.ctx.org.slug, senderId: actor, scheduleName: l.loaded.row.name, sendId: l.sendId, handoff: l.preview.timeHandoff });
    }
  }

  // Each member's log, completed with who was actually told of IT (its money landed with its step).
  for (const l of landed) {
    const mineTeams = new Set(l.kind === 'changes' ? [...(l.preview.plan?.byTeam.keys() ?? [])] : l.preview.teams.map(t => t.teamId));
    const mineSends = sends.map((s, i) => ({ s, ok: results[i].status === 'sent' })).filter(x => mineTeams.has(x.s.teamId));
    const mineLeague = (l.preview.half?.teams ?? []).filter(t => leagueConfirmed.has(t.teamId));
    const changesLog = l.kind === 'changes' ? [
      ...[...(l.preview.plan?.byTeam ?? new Map<string, TeamChange[]>())].map(([teamId, list]) => ({ teamId, changes: list.length })),
      ...mineLeague.map(t => ({ leagueTeamId: t.teamId, teamName: t.teamName, changes: t.lines.length })),
    ] : [];
    // Stage 8: the families emailed for this member's teams count as people, so the log and the lime say the same number.
    const mineFamilies = [...mineTeams].reduce((n, t) => ({ emailed: n.emailed + (families.byTeam.get(t)?.emailed ?? 0), failed: n.failed + (families.byTeam.get(t)?.failed ?? 0) }), { emailed: 0, failed: 0 });
    const { error: logError } = await supabaseAdmin.from('club_schedule_sends').update({
      team_ids: [...new Set([...reached, ...[...families.byTeam].filter(([, f]) => f.emailed > 0).map(([t]) => t)])].filter(t => mineTeams.has(t)),
      people_count: mineSends.filter(x => x.ok).length + bellOnly.filter(t => mineTeams.has(t)).length + (leagueTold.get(l.sendId)?.people ?? 0) + mineFamilies.emailed,
      failed_count: mineSends.filter(x => !x.ok).length + held.filter(t => mineTeams.has(t)).length + (leagueTold.get(l.sendId)?.failed ?? 0) + mineFamilies.failed,
      reply_by: preview.replyBy, changes: changesLog,
      // Stage 13d (mig 486): house league's slots as this send left them — the next Send the changes' "given / taken back".
      // From the schedule itself, never from the bell's read: a failed read costs a bell, never the next send's baseline.
      ...(l.kind === 'final' || l.kind === 'changes' ? { league_slot_ids: heldHouseLeagueSlotIds(l.loaded.slots) } : {}),
    }).eq('id', l.sendId);
    if (logError) console.error('[club-schedule-send] the send log could not be completed (the send went):', logError);
  }

  const own = landed.find(l => l.loaded.row.id === row.id) ?? null;
  // `people` is who was told; a late bill's notice says "Emailed N", so there it is who was emailed. It also says "Billed N
  // teams": every team billed, as its window said, whether or not anyone on it could be reached.
  const teamsSaid = kind === 'bill' ? preview.splits?.length ?? reached.length : reached.length;
  return {
    ok: true, teams: teamsSaid + league.teams, people: sent + (kind === 'bill' ? 0 : bellOnly.length) + league.people + families.emailed, failed: results.length - sent + held.length + league.failed + families.failed,
    allocationId: own?.allocationId ?? null, version: own?.version ?? row.version, checks,
    ...(notAll ? { notAll } : {}),
  };
}

/**
 * ONE MEMBER'S STEP: the claim (before any email — the reminders' lesson, /review 2026-10-01), then the one database step
 * for its kind, the claim released if the step refuses. Each step marks the claimed log row landed and writes its money
 * (the next Send the changes' baseline) itself — never after the emails, where a failure left `{}` and the next send
 * billed every team its whole share again (/review).
 */
async function stepFor(sctx: SchedulerCtx, loaded: LoadedSchedule, kind: SendKind, preview: FullPreview, o: {
  billCorrectionsOn: boolean; half: LeagueHalf | null; teamName: (id: string) => string;
}): Promise<{ ok: true; landed: Landed } | { ok: false; response: Response }> {
  const row = loaded.row;
  const orgId = sctx.ctx.org.id, actor = sctx.ctx.user.id;
  const { billCorrectionsOn, half, teamName } = o;
  const claim = await supabaseAdmin.rpc('club_schedule_send_claim', { p_org: orgId, p_schedule: row.id, p_actor: actor, p_kind: kind, p_reply_by: preview.replyBy });
  if (claim.error) throw claim.error;
  const claimed = claim.data as { ok: boolean; code?: string; sendId?: string };
  if (!claimed.ok || !claimed.sendId) return { ok: false, response: stepRefusal(claimed, teamName) };
  const sendId = claimed.sendId;
  const release = async () => {
    const { error } = await supabaseAdmin.from('club_schedule_sends').delete().eq('id', sendId);
    if (error) console.error('[club-schedule-send] could not release a claim whose step was refused:', error);
  };

  let allocationId: string | null = null;
  let version = row.version;
  let written: Landed['written'] = { slotIds: [], teamIds: null };
  let leagueDone: Landed['leagueDone'] = null;
  if (kind === 'review') {
    const { data, error } = await supabaseAdmin.rpc('club_schedule_send_review', {
      p_org: orgId, p_schedule: row.id, p_actor: actor, p_version: row.version, p_reply_by: preview.replyBy, p_send: sendId,
    });
    if (error) { await release(); throw error; }
    const r = data as { ok: boolean; code?: string; version?: number };
    if (!r.ok) { await release(); return { ok: false, response: stepRefusal(r, teamName) }; }
    version = r.version!;
  } else if (kind === 'final') {
    // An added part's first send is this step on the part: its bill is an allocation of its own, named as the part is
    // ("Fall practices · Time added Nov 16" — the trigger keeps its name).
    const bill = preview.splits?.length ? { description: row.name, lineId: row.bill_line_id, notes: null, splits: preview.splits } : null;
    // ⚖ The _priced step (mig 489): the bill, and the rate each permit behind it is billed at, in one transaction.
    const { data, error } = await supabaseAdmin.rpc('club_schedule_finalize_priced', {
      p_org: orgId, p_schedule: row.id, p_actor: actor, p_version: row.version, p_rows: preview.finalRows ?? [], p_bill: bill, p_scale: bill ? preview.rate : null,
      p_send: sendId, p_log: { teamValues: preview.teamValues ?? {} }, p_rates: bill ? preview.rates ?? [] : [],
    });
    if (error) { await release(); throw error; }
    const r = data as { ok: boolean; code?: string; teamId?: string; left?: number; allocationId?: string | null };
    if (!r.ok) { await release(); return { ok: false, response: stepRefusal(r, teamName) }; }
    allocationId = r.allocationId ?? null;
    version = row.version + 1;
    written = { slotIds: loaded.slots.filter(s => !s.removed).map(s => s.id), teamIds: null };
  } else if (kind === 'bill') {
    // A final schedule's first bill, made later: the allocation, the terms and the next Send the changes' baseline in ONE
    // step; the schedule stays final and no practice moves. The server's own terms (`preview.billTerms`), never the browser's.
    if (!preview.splits?.length || !preview.billTerms) { await release(); return json(409, { error: R.changed, code: 'changed', version: row.version }); }
    const bill = { description: row.name, lineId: preview.billTerms.lineId, notes: null, splits: preview.splits };
    const { data, error } = await supabaseAdmin.rpc('club_schedule_bill_late_priced', {
      p_org: orgId, p_schedule: row.id, p_actor: actor, p_version: row.version, p_terms: preview.billTerms, p_bill: bill,
      p_scale: preview.rate, p_send: sendId, p_log: { teamValues: preview.teamValues ?? {} },
      p_mode: preview.billTerms.mode, p_rates: preview.rates ?? [],
    });
    if (error && isClosedYearError(error)) { await release(); return { ok: false, response: stepRefusal({ code: 'year_closed' }, teamName) }; }
    if (error && /changed:/.test(error.message ?? '')) { await release(); return { ok: false, response: stepRefusal({ code: 'changed' }, teamName) }; }
    if (error) { await release(); throw error; }
    const r = data as { ok: boolean; code?: string; teamId?: string; left?: number; allocationId?: string | null; version?: number };
    if (!r.ok) { await release(); return { ok: false, response: stepRefusal(r, teamName) }; }
    allocationId = r.allocationId ?? null;
    version = r.version ?? row.version + 1;
  } else {
    const plan = preview.plan!;
    const gains = billCorrectionsOn && preview.splits?.length ? preview.splits : [];
    const bill = gains.length ? { description: `${row.name} · changes ${tournamentToday()}`, lineId: row.bill_line_id, notes: null, splits: gains } : null;
    // Ask 8: under the same switch, each team that lost time is credited off what it owes (the rest an accepted request to
    // pay) — in the step, with its baseline. Off: neither the gain is billed nor the loss credited; the baseline moves on.
    // The credit's reason names the practices the team lost (else the ones moved): "Sun, Jan 10, moved by the club".
    const creditDays = (teamId: string) => {
      const changes = plan.byTeam.get(teamId) ?? [];
      const lost = changes.flatMap(ch => ch.kind === 'loses' ? [ch.startMs] : []);
      return (lost.length ? lost : changes.flatMap(ch => ch.kind === 'moved' ? [ch.fromStartMs] : [])).map(ms => clockOf(ms).day);
    };
    const losses = billCorrectionsOn ? [...(preview.lost ?? new Map<string, LostTime>())].map(([teamId, l]) => ({
      teamId, cents: l.cents, reason: HAND_BACK_WORDS.reasonChanges(creditDays(teamId)),
      request: { programYearId: l.request.programYearId, description: HAND_BACK_WORDS.lostRequestName(row.name), budgetItemId: l.request.budgetItemId ?? '', budgetCategoryId: l.request.budgetCategoryId ?? '', budgetLineId: row.bill_line_id ?? '' },
    })) : [];
    const { data, error } = await supabaseAdmin.rpc('club_schedule_apply_changes_priced', {
      p_org: orgId, p_schedule: row.id, p_actor: actor, p_version: row.version,
      p_inserts: plan.inserts, p_updates: plan.updates, p_retire: plan.retire, p_bill: bill,
      p_send: sendId, p_log: {
        teamValues: preview.teamValues ?? {},
        billed: billCorrectionsOn ? Object.fromEntries(preview.correction?.gains ?? []) : {},
        today: tournamentToday(),
      },
      p_losses: losses,
      // House league's half (Stage 11b Part 5): the plan the preview showed; null when nothing house-league changes.
      p_league: half?.step ?? null,
      // A permit billed for the first time keeps its own price from this send (P9 B; mig 489).
      p_rates: preview.rates ?? [],
    });
    if (error && isClosedYearError(error)) { await release(); return json(409, { error: HAND_BACK_WORDS.refuse.yearClosed(null), code: 'year_closed', correction: true }); }
    // The step's own 'changed: …' refusals (a slot gone, a loss's team or season, a team paid since the preview): read the
    // send again — never a raw error (/review 2026-10-13).
    if (error && /changed:/.test(error.message ?? '')) { await release(); return { ok: false, response: stepRefusal({ code: 'changed' }, teamName) }; }
    if (error) { await release(); throw error; }
    const r = data as { ok: boolean; code?: string; teamId?: string; left?: number; allocationId?: string | null; league?: NonNullable<Landed['leagueDone']> };
    if (!r.ok) { await release(); return { ok: false, response: stepRefusal(r, teamName) }; }
    allocationId = r.allocationId ?? null;
    version = row.version + 1;
    written = { slotIds: [...new Set([...plan.inserts.map(x => x.slotId), ...plan.updates.map(x => x.slotId)])], teamIds: new Set(plan.byTeam.keys()) };
    // What house league's half did, as the step counted it (the plan asked; the step may skip a practice deleted since).
    if (half && r.league) leagueDone = r.league;
  }
  return { ok: true, landed: { loaded, kind, preview, sendId, allocationId, version, written, leagueDone } };
}

/**
 * Who hears of house league's half (Stage 11b Part 5), once the step has landed:
 *   · each confirmed team's coaches (`league_team_coaches`, not removed, with an address; never the sender) — the h4 email,
 *     colleague mail, reply-to the sender; one who paused notifications isn't emailed, and counts as not reached;
 *   · its families — one service notice per household per season, with one Automatic row per season on its history;
 *   · whoever runs house league — league admins (9d2·13), owners and admins (owner 2026-10-27) — a bell per season, to
 *     its house-league schedule. Best-effort, as every club notice.
 * Dev sends no email: the counts here, the notice rows and the server log say what would have gone.
 */
async function tellHouseLeague(sctx: SchedulerCtx, scheduleName: string, half: LeagueHalf, teams: readonly PreviewLeagueTeam[], sendId: string): Promise<{ people: number; failed: number; teams: number }> {
  const org = sctx.ctx.org;
  const paused = await pausedAmong(teams.flatMap(t => t.coaches.map(p => p.userId)));
  const isHeld = (p: { userId: string | null }) => !!p.userId && paused.has(p.userId);
  const held = teams.flatMap(t => t.coaches.filter(isHeld)).length;
  const coachSends = teams.flatMap(t => t.coaches.filter(p => !isHeld(p)).map(p => ({ teamId: t.teamId, email: p.email, subject: t.sample.subject, html: emailHtml(t.sample) })));
  const results = await inParallel(coachSends, 5, s => sendEmail(s.email, s.subject, s.html, { kind: 'club_schedule_league_coach', orgId: sctx.ctx.org.id, replyTo: sctx.ctx.user.email ?? null }));
  const coachesSent = results.filter(r => r.status === 'sent').length;
  const told = new Set(coachSends.filter((s, i) => results[i].status === 'sent').map(s => s.teamId));

  const confirmed = new Set(teams.map(t => t.teamId));
  const households = half.households.filter(h => h.children.some(c => confirmed.has(c.teamId)));
  const families = await sendPracticeChangeNotices({
    org,
    seasons: half.seasons, divisionOf: half.divisionOf, households,
    partOf: (teamId, child) => (confirmed.has(teamId) ? half.partOf(teamId, child) : null),
    zoneSentence: timesInZoneSentence(), actorId: sctx.ctx.user.id, sendId,
  });
  if (families.sent) for (const t of teams) if (t.families) told.add(t.teamId);

  try {
    // Everyone who runs house league — owners and admins as well as league admins (owner 2026-10-27: a club whose owner
    // runs house league with no league admin is told too); never the sender (`excludeUserIds`).
    const userIds = await houseLeagueRunnerUserIds(org.id);
    if (userIds.length) {
      for (const [seasonId] of half.seasons) {
        const mine = half.teams.filter(t => t.seasonId === seasonId);
        // 9d2·13: a season whose games moved is told too, even when no practice changed.
        const myGames = half.games.filter(g => g.seasonId === seasonId);
        if (!mine.length && !myGames.length) continue;
        const counts = half.counts.get(seasonId) ?? NO_LEAGUE_COUNTS;
        // Open lands where the change is: the first changed game's division and day, else the season's one changed
        // division (a practice-only change); a season with several still opens on its schedule.
        const first = myGames[0];
        const landing = first ? { division: first.divisionId, day: first.day } : { division: half.divisionOf.get(seasonId) ?? null, day: null };
        const query = new URLSearchParams();
        if (landing.division) query.set('division', landing.division);
        if (landing.day) query.set('day', landing.day);
        const notice = LEAGUE_ADMIN_NOTICE.notice({
          scheduleName,
          divisions: [...new Set([...mine, ...myGames].map(t => t.divisionName).filter(Boolean))],
          gameLines: myGames.map(g => `${g.divisionName} · ${g.line}`), ...counts,
        });
        await notify({
          orgId: org.id, eventType: 'club_schedule_league_changes', userIds, excludeUserIds: [sctx.ctx.user.id],
          title: LEAGUE_ADMIN_NOTICE.title(scheduleName, counts),
          body: notice.body,
          link: `/${org.slug}/admin/house-league/seasons/${seasonId}/schedule${query.toString() ? `?${query}` : ''}`,
          metadata: { seasonId, sendId, facts: notice.facts },
        });
      }
    }
  } catch (e) {
    console.error('[club-schedule-send] the league admins\' notice failed (the send went):', e);
  }
  return {
    people: coachesSent + families.sent,
    failed: (results.length - coachesSent) + held + families.failed,
    teams: told.size,
  };
}


/**
 * ⚖ A REP TEAM'S FAMILIES, told of what the club changed (Scheduling end to end Stage 8, S8·1 to S8·5): one bell and one email
 * per person, the team's tick deciding coaches and families together. `teams` are the confirmed teams of the members that
 * LANDED — the news a coach was told — so a family is never told of a practice that did not land. Best-effort and never
 * throwing: a failed notice must not turn a landed send into an error (the house-league half's rule). A coach who is also a
 * linked parent is told as a coach and gets no second bell; the person sending is never told.
 */
async function tellFamilies(sctx: SchedulerCtx, teams: readonly PreviewTeam[], read: FullPreview['familyRead']): Promise<FamiliesTold> {
  if (!read || !teams.length) return noneTold();
  try {
    const staff = await scheduleUserIds(teams.map(t => t.teamId));
    const told: ToldTeam[] = teams.flatMap(t => {
      const families = read.byTeam.get(t.teamId);
      return families ? [{
        teamId: t.teamId, teamName: t.teamName, runs: familyRuns(t.groups, tournamentToday()), families,
        skipBellUserIds: [sctx.ctx.user.id, ...(staff.get(t.teamId) ?? []).map(s => s.userId)],
      }] : [];
    });
    return await tellRepFamilies({ org: sctx.ctx.org, teams: told, suppressed: read.suppressed });
  } catch (e) {
    console.error('[club-schedule-send] the families’ notice failed (the send went):', e);
    return noneTold();
  }
}

/** The practices a send wrote, checked by the one clash rule (and the permit's answer) in one read — never fatal. */
async function checkWritten(orgId: string, written: { slotIds: string[]; teamIds: Set<string> | null }, names: { id: string; name: string }[]): Promise<{ clashes: number; outsidePermit: number }> {
  if (!written.slotIds.length) return { clashes: 0, outsidePermit: 0 };
  try {
    // The part rides with each practice (mig 546), so side A and side B of one field at one time are two places, not a clash.
    const rows = await fetchAllIn<{ id: string; team_id: string; starts_at: string; ends_at: string | null; org_venue_id: string | null; org_venue_facility_id: string | null; section_mask: number | null; location: string | null; field_number: string | null; club_schedule_slot_id: string | null }>(written.slotIds, (ch, a, b) => supabaseAdmin
      .from('rep_team_events').select('id, team_id, starts_at, ends_at, org_venue_id, org_venue_facility_id, section_mask, location, field_number, club_schedule_slot_id')
      .eq('org_id', orgId).in('club_schedule_slot_id', ch).eq('status', 'scheduled').order('id').range(a, b));
    const teamName = teamNamer(names);
    const saved = rows.filter(r => !written.teamIds || written.teamIds.has(r.team_id)).map(r => ({ ...r, teamName: teamName(r.team_id) }));
    const found = await clashesForSavedClubPractices(orgId, saved);
    return { clashes: Object.keys(found.clashes).length, outsidePermit: Object.keys(found.permits).length };
  } catch (e) {
    console.error('[club-schedule-send] the written practices could not be checked (the send went):', e);
    return { clashes: 0, outsidePermit: 0 };
  }
}

/** The email, in the warm envelope (`wrap`): every word escaped. */
export function emailHtml(w: EmailWords): string {
  const para = (html: string) => `<p style="margin:0 0 0.75rem;">${html}</p>`;
  const p = (t: string) => para(escapeHtml(t));
  const blocks = (w.blocks ?? []).map(b => para([...(b.title ? [`<strong>${escapeHtml(b.title)}</strong>`] : []), ...b.lines.map(escapeHtml)].join('<br>'))).join('');
  const lists = w.lists.map(l => `${l.title ? `<p style="margin:0 0 0.35rem;font-weight:700;">${escapeHtml(l.title)}</p>` : ''}<ul style="margin:0 0 0.75rem;padding-left:1.25rem;">${l.items.map(i => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`).join('');
  const link = w.link ? `<p style="margin:1rem 0;"><a href="${escapeHtml(`${SITE_URL}${w.link.path}`)}" style="color:${WARM_EMAIL.olive};font-weight:700;">${escapeHtml(w.link.label)}</a></p>` : '';
  const also = w.alsoLink ? `<p style="margin:0 0 1rem;"><a href="${escapeHtml(`${SITE_URL}${w.alsoLink.path}`)}" style="color:${WARM_EMAIL.secondary};">${escapeHtml(w.alsoLink.label)}</a></p>` : '';
  const foot = w.foot ? `<p style="margin:1rem 0 0;font-size:0.85rem;color:${WARM_EMAIL.secondary};">${escapeHtml(w.foot)}</p>` : '';
  return wrap(`${p(w.greeting)}${w.paragraphs.map(p).join('')}${blocks}${lists}${link}${also}${w.outro ? p(w.outro) : ''}${foot}`);
}

/**
 * The notices: a review, the final schedule (and its bill), the changes, a late bill — to each team's people who see the
 * schedule. ⚖ A bell that names a figure goes only to the people who can open Money (owner 2026-11-13): `teamBells`
 * splits each audience, one `notify` per bell — its title and body fan out to push and the opt-in email copy as written.
 */
async function tellTeams(sctx: SchedulerCtx, scheduleName: string, kind: SendKind, teamIds: readonly string[], preview: SendPreview): Promise<void> {
  try {
    const audience = await scheduleUserIds(teamIds);
    const org = sctx.ctx.org;
    for (const t of preview.teams.filter(x => teamIds.includes(x.teamId))) {
      const staff = audience.get(t.teamId) ?? [];
      if (!staff.length) continue;
      const link = `/${org.slug}/coaches/teams/${t.teamId}${kind === 'review' ? '#club-proposals' : '/schedule'}`;
      const moneyLink = moneySectionHref(`/${org.slug}/coaches/teams/${t.teamId}`, 'club');
      for (const b of teamBells({ kind, orgName: org.name, scheduleName, replyBy: preview.replyBy, team: t, staff })) {
        await notify({
          orgId: org.id, userIds: b.userIds, excludeUserIds: [sctx.ctx.user.id],
          metadata: { teamId: t.teamId, scheduleId: preview.scheduleId, ...(b.facts ? { facts: b.facts } : {}) },
          eventType: b.eventType, title: b.title, body: b.body, link: b.toMoney ? moneyLink : link,
        });
      }
    }
  } catch (e) {
    // Best-effort, as every club notice: the send has landed; a failed bell must not turn it into an error.
    console.error('[club-schedule-send] a notice failed (the send went):', e);
  }
}

/** Tell the people who built the schedule (its maker and its last sender) — a reply, a hand-back or a coach trade.
 *  `everyAdminIfNone` (Club schedules Stage 4, Session 4D — Ask 12 A, for a trade only): when none of them still builds the
 *  club's schedules, every active owner and admin is told instead of nobody. `facts`: the opened notice's rows. */
export async function tellBuilders(p: {
  orgId: string; orgSlug: string; scheduleId: string; actorUserId: string | null;
  eventType: 'club_schedule_reply' | 'club_schedule_handed_back' | 'club_schedule_taken_back' | 'club_schedule_traded'; title: string; body: string;
  facts?: NoticeFacts; everyAdminIfNone?: boolean;
  /** Only someone who can open Rep Teams (/ux, Session 4D): the notice names teams and coaches, and the schedule's page
   *  refuses a member the owner kept out of Rep Teams (`repTeamsRefusal`) — a bell they can't open is a dead end. */
  opensRepTeams?: boolean;
  /** The same notice WITH the club's money rows, for a builder who can move the club's money (Club schedules Stage 5,
   *  Session 5D: a give's Bills row); everyone else gets `facts`. The bell checks again on every read. */
  moneyFacts?: NoticeFacts;
}): Promise<void> {
  try {
    const { data, error } = await supabaseAdmin.from('club_schedules').select('created_by, sent_by, finalized_by').eq('id', p.scheduleId).maybeSingle();
    if (error) throw error;
    const named = new Set([data?.created_by, data?.sent_by, data?.finalized_by].filter((x): x is string => !!x));
    if (!named.size && !p.everyAdminIfNone) return;
    // ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): the builders are the owners, the admins AND the members who hold Fields and
    // permits by grant, so the read widens past `.in('role', ['owner', 'admin'])` to the stored grant; `fieldsHolderUserIds` then keeps
    // only the holders the rule admits (a member limited to some levels has an inert grant).
    const { data: members, error: mErr } = await supabaseAdmin.from('organization_members').select('user_id, role, capabilities')
      .eq('organization_id', p.orgId).eq('status', 'active').or('role.in.(owner,admin),capabilities->>fields_permits.eq.true');
    if (mErr) throw mErr;
    type Member = { user_id: string; role: OrgRole; capabilities: Record<string, boolean> | null };
    const holders = await fieldsHolderUserIds(p.orgId, (members ?? []) as Member[]);
    // Only someone who still builds the club's schedules — an admin removed or demoted since is told nothing (/review). The holder BY
    // GRANT opens rep teams with the plan (as in the Calendar), so no Rep teams key of their own is asked of them.
    const admins = ((members ?? []) as Member[])
      .filter(m => holders.has(m.user_id) && isScheduleBuilder(m)
        && (!p.opensRepTeams || holdsFieldsByGrant(m) || hasCapability(m.role, m.capabilities, 'module_rep_teams')));
    // With the fallback, whoever acted is no builder to stop at: they are never told (`excludeUserIds` below), so a
    // coach who is the one builder left would leave the whole club unheard (/review, Session 4D).
    const builders = admins.filter(m => named.has(m.user_id) && !(p.everyAdminIfNone && m.user_id === p.actorUserId));
    // ⚖ Club seats Stage 3, ruling 13: the fallback stays the owners and admins — a holder is told when they built the schedule
    // (named above), not as a stand-in for a builder who left.
    const told = builders.length || !p.everyAdminIfNone ? builders : admins.filter(m => m.role === 'owner' || m.role === 'admin');
    if (!told.length) return;
    // Session 5D: the money rows only to a builder who can move the club's money (read the club's plan once, only then).
    let movers = new Set<string>();
    if (p.moneyFacts) {
      // The plan through the one door (a club's free time counts, as every access decision reads it). A failed read is
      // nobody a mover: everyone gets the plain copy, never no copy (/review 5D).
      const org = await effectiveOrgFactsForId(p.orgId).catch((e: unknown) => {
        console.error('[club-schedule-send] the club\'s plan could not be read; the builders get the plain copy:', e);
        return null;
      });
      movers = new Set(told.filter(m => org && canMoveClubMoney({ role: m.role, capabilities: m.capabilities }, org)).map(m => m.user_id));
    }
    for (const [facts, userIds] of [[p.moneyFacts, told.filter(m => movers.has(m.user_id))], [p.facts, told.filter(m => !movers.has(m.user_id))]] as const) {
      if (!userIds.length) continue;
      await notify({
        orgId: p.orgId, eventType: p.eventType, title: p.title, body: p.body, userIds: userIds.map(m => m.user_id),
        excludeUserIds: p.actorUserId ? [p.actorUserId] : [], link: `/${p.orgSlug}/admin/schedules/${p.scheduleId}`,
        metadata: { scheduleId: p.scheduleId, ...(facts ? { facts } : {}) },
      });
    }
  } catch (e) {
    console.error('[club-schedule-send] the builders\' notice failed (the act landed):', e);
  }
}

/** The send log (specimen 9): every send, newest first. */
export async function sendLog(orgId: string, scheduleId: string) {
  const rows = await fetchAll<{ id: string; kind: SendKind; sent_at: string; sent_by: string | null; team_ids: string[]; people_count: number; failed_count: number; billed: Record<string, number>; owed_back: Record<string, number>; settled: Record<string, { credited: number; toPay: number }> | null; allocation_id: string | null; changes: { leagueTeamId?: string; teamName?: string }[] | null }>((a, b) => supabaseAdmin
    .from('club_schedule_sends').select('id, kind, sent_at, sent_by, team_ids, people_count, failed_count, billed, owed_back, settled, allocation_id, changes')
    // A coach trade's money row (mig 574, kind 'trade') is no send: the log lists what the club sent.
    .eq('org_id', orgId).eq('schedule_id', scheduleId).neq('kind', 'trade').not('landed_at', 'is', null).order('sent_at', { ascending: false }).range(a, b));
  const nameOf = await resolvePersonNamer(orgId, rows.map(r => r.sent_by));
  return rows.map(r => ({
    id: r.id, kind: r.kind, at: r.sent_at, by: nameOf(r.sent_by), teamIds: r.team_ids, people: r.people_count, failed: r.failed_count,
    // Stage 11b Part 5: the house-league teams a send told (`team_ids` holds the rep teams only), by name.
    leagueTeams: (r.changes ?? []).flatMap(ch => (ch.leagueTeamId && ch.teamName ? [ch.teamName] : [])),
    // `owedBack` is an old send's (build question B's, retired by Stage 11d); `settled` is what a send credited or owes
    // back since (Ask 8). Money — the route strips both for a reader without the club's Accounting.
    billed: r.billed, owedBack: r.owed_back, settled: r.settled ?? {}, allocationId: r.allocation_id,
  }));
}

/**
 * CHANGED SINCE SENT (specimen 10): what the teams would get at Send the changes, team by team — the callout's lines.
 * Read only; nothing is sent. ⚖ Stage 11d Ask 9: a hand-back is never a change waiting for a send — with money or
 * without, it is already on the team's schedule and the club's page, so it has no lines here (part B removed the page's
 * hand-back branch with this one: §300 W10's dead end can't come back).
 */
export async function changesSummary(sctx: SchedulerCtx, loaded: LoadedSchedule): Promise<{ teams: { teamId: string; teamName: string; lines: string[]; groups: ChangeGroup[] }[] }> {
  if (loaded.row.state !== 'final') return { teams: [] };
  const orgId = sctx.ctx.org.id;
  const [c, practices] = await Promise.all([contextFor(sctx, loaded), readPractices(orgId, loaded.slots.map(s => s.id))]);
  const plan = planChanges(c, practices);
  const name = teamNamer(c.teams);
  // Stage 11b Part 5: house league's practices wait for the send too — without them a change that touches only house
  // league read "nothing waits to be sent", and its callout had no Send the changes. Lines only (no coach, no family read),
  // and a failed read costs the lines, never the schedule's page (/review 2026-10-27).
  const half = await leagueHalf(c, { audience: false }).catch(e => {
    console.error('[club-schedule-send] house league\'s changes could not be read for the callout:', e);
    return null;
  });
  return {
    teams: [
      ...[...plan.byTeam].map(([teamId, list]) => ({ teamId, teamName: name(teamId), lines: list.map(ch => changeLine(ch, clockOf)), groups: changeGroups(list, clockOf) })),
      // House league's rows are already said as runs ("Sundays from Nov 8: …"): carried as they are, a group of one each.
      ...(half?.teams ?? []).map(t => ({ teamId: t.teamId, teamName: t.teamName, lines: t.lines, groups: linesAsGroups(t.lines) })),
      // 9d-2b Part 5: a change that moves only a division's games waits for the send too.
      ...(half?.games ?? []).map(g => ({ teamId: `games:${g.key}`, teamName: g.name, lines: [g.line], groups: linesAsGroups([g.line]) })),
    ],
  };
}
