import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { chunked, fetchAll, fetchAllIn, inParallel } from './supabase-paging';
import { getOrgPlaceNames } from './db';
import { isFinishedLeagueSeason } from './house-league-access';
import { sendFamilyServiceBatch, type FamilyServiceMessage } from './family-email';
import { sendSecondParentServiceCopies } from './league-second-parent-mail';
import { isSendableGuardianEmail, normalizeGuardianEmail } from './guardian-email';
import { leaguePracticesChangedHtml } from './email';
import { systemMailFace, type ClubEmailOrg } from './club-email-context';
import { seasonEmailReason, SEASON_EMAIL_WORDS as SW } from './families-words';
import { formatShortWeekdayDate, timesInZoneSentence, utcToZonedInputs } from './timezone';
import { formatTime } from './utils';
import { memberDisplayName } from './member-names';
import { readHouseholds, type Household } from './club-schedule-league-mail';
import { copyCoachesOnFirstTell } from './league-practice-coach-copy';
import { maskOf, WHOLE } from './field-parts';
import {
  changeLines, dateLines, placeOfTold, practiceChangeWaits, practiceSummary, practiceTimesEmailWords, practiceTrayRows, sawKey, snapshotOf,
  teamChange, tellStateOf, type CurrentPractice, type PracticeSaw, type TeamChange, type TeamTellState, type TellPart, type ToldPractice,
} from './league-practice-tell';
import { practiceHearOf, type PracticeHear } from './league-practice-time';
import type { EmailWords } from './club-schedule-words';
import type { LeagueSeason } from './types';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * TELLING FAMILIES THEIR PRACTICE TIMES, SERVER SIDE (House League Stage 9d-3 Parts 2–3; rulings 9d3·1, 9d3·4, 9d3·6;
 * mig 415). The Tell step's read, the press, the send and "Send again" — the pure rules are lib/league-practice-tell.ts.
 *
 *   · A FACT FIRST, AN EMAIL SECOND (the 9d-2b pattern, lib/league-schedule-mail.ts): the press writes the notice, what it
 *     tells each team and one row per household in ONE transaction (`league_practices_tell`), and only then does this
 *     send. Each row is CLAIMED first, so the send, a double press and "Send again" never email a family twice. A
 *     household's row is marked sent with its teams marked told in the same statement (`league_practice_emails_sent`):
 *     "a family is marked as told only once its email goes".
 *   · ⚖ HOUSEHOLDS COME FROM `readHouseholds` AND NOWHERE ELSE (the build prompt; Stage 3 of
 *     SIGNED_IN_FAMILY_ACCOUNTS_PLAN.md widens that one reader to a second address and every family email follows).
 *   · SERVICE notices (`sendFamilyServiceBatch`): about the family's own children, so a family who left club news still
 *     gets them (9c·4's ground). Never counted toward a cap (Q12c). No link, no button, no unsubscribe link.
 *   · ⚖ WHAT AN EMAIL SAYS IS WHAT THE SEND TOLD (`league_practice_tells`): a first email's dates are the snapshot at the
 *     press; a change is the snapshot against the Was side read under the lock — so "Send again" days later says the same
 *     thing, only the dates already past left out.
 *   · A team counts only once it has families: a team nobody is registered on is never "not told".
 * Dev sends no email: a row the transport skipped there counts as reached (so a walk can see the told state follow), and
 * the server log says who would have been mailed.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export interface TellMailOrg extends ClubEmailOrg { slug?: string }

const quietTransport = () => process.env.NODE_ENV !== 'production';

interface PracticeRow {
  team_id: string; scheduled_at: string; ends_at: string | null; org_venue_id: string | null; org_venue_facility_id: string | null;
  section_mask: number | null; location: string | null; club_schedule_slot_id: string | null;
}

/** Each team's upcoming practices that are on (not cancelled), as families would be told them. */
export async function readPracticesNow(orgId: string, teamIds: readonly string[]): Promise<Map<string, CurrentPractice[]>> {
  const out = new Map<string, CurrentPractice[]>(teamIds.map(t => [t, []]));
  if (!teamIds.length) return out;
  const rows = await fetchAllIn<PracticeRow & { id: string }>([...teamIds], (c, a, b) => supabaseAdmin.from('league_practices')
    .select('id, team_id, scheduled_at, ends_at, org_venue_id, org_venue_facility_id, section_mask, location, club_schedule_slot_id')
    .eq('org_id', orgId).in('team_id', c).neq('status', 'cancelled').gt('scheduled_at', new Date().toISOString())
    .order('id').range(a, b));
  for (const r of rows) {
    const f = r.org_venue_id ? r.org_venue_facility_id : null;
    // The part, when the practice is on one (side A is not side B: moving between them is a change families hear).
    const m = f ? maskOf(r.section_mask) : WHOLE;
    out.get(r.team_id)?.push({
      s: r.scheduled_at, e: r.ends_at, v: r.org_venue_id, f, l: r.org_venue_id ? null : r.location,
      ...(m !== WHOLE ? { m } : {}), slot: r.club_schedule_slot_id,
    });
  }
  return out;
}

export interface ToldRow { at: string; snapshot: ToldPractice[] }

/** What each team's families were told (no entry = never told). */
export async function readTold(teamIds: readonly string[]): Promise<Map<string, ToldRow>> {
  if (!teamIds.length) return new Map();
  const rows = await fetchAllIn<{ team_id: string; told_at: string; snapshot: ToldPractice[] }>([...teamIds], (c, a, b) =>
    supabaseAdmin.from('league_team_practices_told').select('team_id, told_at, snapshot').in('team_id', c).order('team_id').range(a, b));
  return new Map(rows.map(r => [r.team_id, { at: r.told_at, snapshot: r.snapshot ?? [] }]));
}

/**
 * The club's practice-change send emailed these teams' families (11b Part 5): a team already told now knows its practices
 * as they are, so its told snapshot follows — or the next hand-out would send them the same change again. A team never
 * told stays untold (its first email lists every date). Never throws: the emails have gone.
 */
export async function refreshToldAfterClubSend(orgId: string, teamIds: readonly string[]): Promise<void> {
  try {
    const told = await readTold(teamIds);
    if (!told.size) return;
    const now = await readPracticesNow(orgId, [...told.keys()]);
    const at = new Date().toISOString();
    await inParallel([...told.keys()], 8, async teamId => {
      const { error } = await supabaseAdmin.from('league_team_practices_told')
        .update({ told_at: at, snapshot: snapshotOf(now.get(teamId) ?? [], Date.now()), notice_id: null, updated_at: at })
        .eq('team_id', teamId);
      if (error) throw error;
    });
  } catch (err) {
    console.error('[league-practice-tell] a told team was not refreshed after the club\'s send:', err instanceof Error ? err.message : String(err));
  }
}

/**
 * A moved child's new team's dates (9d-3 Part 4, ruled 2026-11-01; owner 2026-10-31: only when that team has been TOLD):
 * every upcoming date FROM THE TOLD SNAPSHOT, one line each, so a later change reaches the moved family through the same
 * change email as everyone else. No entry for a team never told (the family gets that team's first notice).
 */
export async function toldDateLines(orgId: string, teamIds: readonly string[]): Promise<Map<string, string[]>> {
  const told = await readTold([...new Set(teamIds)]);
  if (!told.size) return new Map();
  const placeOf = await placeReader(orgId);
  const nowMs = Date.now();
  return new Map([...told].map(([t, r]) => [t, dateLines(r.snapshot, nowMs, placeOf)] as const).filter(([, lines]) => lines.length > 0));
}

interface TeamRow { id: string; name: string; division_id: string }

async function divisionTeams(seasonId: string, divisionId: string): Promise<TeamRow[]> {
  const { data, error } = await supabaseAdmin.from('league_teams').select('id, name, division_id')
    .eq('season_id', seasonId).eq('division_id', divisionId).order('sort_order').order('created_at');
  if (error) throw error;
  return (data ?? []) as TeamRow[];
}

/** A place's words from the club's places. */
async function placeReader(orgId: string) {
  const places = await getOrgPlaceNames(orgId);
  return placeOfTold({
    venue: id => places.venues.get(id)?.name ?? null, facility: id => places.facilities.get(id) ?? null,
    sections: id => places.sections.get(id) ?? 1,
  });
}

/** A household that can be emailed: a usable address, and only its children on these teams. */
function sendableHouseholds(all: readonly Household[], seasonId: string, teams: ReadonlySet<string>): Household[] {
  return all
    .filter(h => h.seasonId === seasonId && isSendableGuardianEmail(h.email))
    .map(h => ({ ...h, children: h.children.filter(c => teams.has(c.teamId)) }))
    .filter(h => h.children.length > 0);
}

/** A household as the send's rows take it (`league_practices_tell`, `league_practice_emails_add`). */
const householdRows = (hs: readonly Household[]) => hs.map(h => ({
  email: normalizeGuardianEmail(h.email), registrationIds: h.children.map(c => c.registrationId), teamIds: [...new Set(h.children.map(c => c.teamId))],
}));

/** A send row that has not gone: still to try, failed, or held by a send that may have died. */
const UNSENT = ['pending', 'failed', 'sending'];

const fullName = (first: string, last: string) => `${first} ${last}`.trim();
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

/** Who won't get it: an active child on these teams with no email, or one no mail can reach. */
export interface LeftOutFamily { registrationId: string; name: string; team: string; email: string | null }

async function readLeftOut(seasonId: string, teams: ReadonlyMap<string, string>): Promise<LeftOutFamily[]> {
  if (!teams.size) return [];
  const regs = await fetchAllIn<{ id: string; team_id: string; player_first_name: string; player_last_name: string; guardian_email: string | null }>(
    [...teams.keys()], (c, a, b) => supabaseAdmin.from('league_registrations')
      .select('id, team_id, player_first_name, player_last_name, guardian_email')
      .eq('season_id', seasonId).eq('status', 'active').in('team_id', c).order('id').range(a, b));
  return regs
    .filter(r => !isSendableGuardianEmail(r.guardian_email))
    .map(r => ({ registrationId: r.id, name: fullName(r.player_first_name, r.player_last_name), team: teams.get(r.team_id) ?? '', email: r.guardian_email?.trim() || null }))
    .sort(byName);
}

// ── The Tell step's read ─────────────────────────────────────────────────────────────────────────────────────

export interface TellTeam { id: string; name: string; state: TeamTellState; toldAt: string | null }
/** A team to tell, with the told time the step read (the press refuses when it moved underneath). */
export interface TellSaw { teamId: string; saw: string | null; kind: 'first' | 'change' }
/** One team being told, as the step lists it: when and where its practices are, and how many families will be emailed. */
export interface TellRow { teamId: string; name: string; kind: 'first' | 'change'; when: string; where: string; families: number }

export interface TellRead {
  division: { id: string; name: string };
  finished: boolean;
  /**
   * ⚖ Families are told their team BEFORE anything about it (the Teams publish is the placement email; the game
   * Publish is gated on it the same way). A division whose teams aren't published has placements that are still a draft,
   * so the step names no one and sends nothing: the window says "Publish {division}'s teams first".
   */
  teamsPublished: boolean;
  teams: TellTeam[];
  tell: TellSaw[];
  /** The same teams, one row each, for the step's list. */
  rows: TellRow[];
  /** Households that will be sent (usable address, a child on a team to tell). */
  households: number;
  twoTeams: number;
  leftOut: LeftOutFamily[];
  /** Teams with families and no practices (frame c1b: "Hand out for them"), and their households. */
  noPractices: { teams: string[]; families: number };
  /** The division's last send: who, how many, when (for "Everyone has been told"). */
  last: { by: string; families: number; date: string; time: string } | null;
  /** The division's last send, still missing families ("Send again"). */
  open: { noticeId: string; families: number; reached: number; missed: number; missedFamilies: LeftOutFamily[] } | null;
  sample: { to: string; words: EmailWords } | null;
}

/** The divisions of a season whose teams are published (their placements are no longer a draft). */
async function publishedDivisions(seasonId: string): Promise<Set<string>> {
  const { data, error } = await supabaseAdmin.from('league_divisions').select('id, teams_published_at').eq('season_id', seasonId);
  if (error) throw error;
  return new Set((data ?? []).filter(d => d.teams_published_at).map(d => d.id as string));
}

/** A division whose teams aren't published: nothing to tell yet, and nobody named. */
const unpublishedRead = (season: LeagueSeason, division: { id: string; name: string }): TellRead => ({
  division, finished: isFinishedLeagueSeason(season), teamsPublished: false, teams: [], tell: [], rows: [], households: 0, twoTeams: 0,
  leftOut: [], noPractices: { teams: [], families: 0 }, last: null, open: null, sample: null,
});

export async function readTell(org: TellMailOrg, season: LeagueSeason, division: { id: string; name: string }): Promise<TellRead> {
  if (!(await publishedDivisions(season.id)).has(division.id)) return unpublishedRead(season, division);
  const teams = await divisionTeams(season.id, division.id);
  const ids = teams.map(t => t.id);
  const nowMs = Date.now();
  // A team counts once it has families (`registered`: anyone registered on it, with an email or not).
  const [now, told, all, registered] = await Promise.all([readPracticesNow(org.id, ids), readTold(ids), readHouseholds(ids), registeredTeams(season.id, ids)]);
  const names = new Map(teams.map(t => [t.id, t.name]));
  const reachable = sendableHouseholds(all, season.id, new Set(ids));

  const rows: TellTeam[] = teams.map(t => {
    const tl = told.get(t.id) ?? null;
    return { id: t.id, name: t.name, state: tellStateOf(now.get(t.id) ?? [], tl, nowMs), toldAt: tl?.at ?? null };
  });
  // ⚖ A TEAM'S FIRST EMAIL ONLY (4d, call 4, ruled 2026-12-12): a told team's change waits in Changes to send
  // (`readPracticeChanges`), so this step never lists one — and a told team never returns here.
  const tell: TellSaw[] = rows.filter(r => r.state === 'untold' && registered.has(r.id))
    .map(r => ({ teamId: r.id, saw: r.toldAt, kind: 'first' as const }));
  const tellSet = new Set(tell.map(t => t.teamId));
  const going = sendableHouseholds(all, season.id, tellSet);

  // Who won't get it: on the teams being told — or, once every team is told, on the told teams (so a family with no
  // email can still be given one, and "Send again" then reaches it).
  const leftOutTeams = tellSet.size ? tellSet : new Set(told.keys());
  const leftOutNames = new Map([...leftOutTeams].map(t => [t, names.get(t) ?? '']));
  const [leftOut, lastAndOpen, sample] = await Promise.all([
    readLeftOut(season.id, leftOutNames),
    readLast(org.id, season.id, division.id, names, reachable),
    going.length ? sampleOf(org, season, going, names, now, nowMs) : Promise.resolve(null),
  ]);
  const without = rows.filter(r => r.state === 'none' && registered.has(r.id));
  const withoutIds = new Set(without.map(r => r.id));
  const placeOf = tell.length ? await placeReader(org.id) : null;
  const tellRows: TellRow[] = tell.map(t => ({
    teamId: t.teamId, name: names.get(t.teamId) ?? '', kind: t.kind,
    ...(placeOf ? practiceSummary(now.get(t.teamId) ?? [], nowMs, placeOf) : { when: '', where: '' }),
    families: going.filter(h => h.children.some(c => c.teamId === t.teamId)).length,
  }));
  return {
    division,
    finished: isFinishedLeagueSeason(season),
    teamsPublished: true,
    teams: rows,
    tell,
    rows: tellRows,
    households: going.length,
    twoTeams: going.filter(h => new Set(h.children.map(c => c.teamId)).size > 1).length,
    leftOut,
    noPractices: { teams: without.map(r => r.name), families: reachable.filter(h => h.children.some(c => withoutIds.has(c.teamId))).length },
    ...lastAndOpen,
    sample,
  };
}

async function registeredTeams(seasonId: string, teamIds: readonly string[]): Promise<Set<string>> {
  if (!teamIds.length) return new Set();
  const regs = await fetchAllIn<{ team_id: string }>([...teamIds], (c, a, b) => supabaseAdmin.from('league_registrations')
    .select('team_id').eq('season_id', seasonId).eq('status', 'active').in('team_id', c).order('id').range(a, b));
  return new Set(regs.map(r => r.team_id));
}

async function readLast(orgId: string, seasonId: string, divisionId: string, names: ReadonlyMap<string, string>, reachable: readonly Household[]): Promise<Pick<TellRead, 'last' | 'open'>> {
  const { data, error } = await supabaseAdmin.from('league_season_notices')
    .select('id, family_count, reached_count, failed_count, created_by, created_at')
    .eq('org_id', orgId).eq('season_id', seasonId).eq('division_id', divisionId).eq('kind', 'practices_sent')
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  if (!data) return { last: null, open: null };
  const by = (data.created_by ? await memberDisplayName(orgId, data.created_by as string) : null) ?? 'A league admin';
  const at = utcToZonedInputs(data.created_at as string);
  const last = { by, families: data.reached_count as number, date: formatShortWeekdayDate(at.date), time: formatTime(at.time) };
  const missed = await missedOf(data.id as string, seasonId, names);
  // "Send again" also reaches a household of the send's teams that has a usable address now and no email in it — one
  // whose address was added since, or a family placed since (league_practice_emails_add joins them).
  const [teams, rows] = await Promise.all([
    fetchAll<{ team_id: string }>((a, b) => supabaseAdmin.from('league_practice_tells').select('team_id').eq('notice_id', data.id).order('team_id').range(a, b)),
    fetchAll<{ guardian_email: string }>((a, b) => supabaseAdmin.from('league_practice_emails').select('guardian_email').eq('notice_id', data.id).order('id').range(a, b)),
  ]);
  const sentTeams = new Set(teams.map(t => t.team_id));
  const inIt = new Set(rows.map(r => r.guardian_email));
  const joining = reachable.filter(h => h.children.some(c => sentTeams.has(c.teamId)) && !inIt.has(normalizeGuardianEmail(h.email) ?? h.email)).length;
  const open = missed.length + joining > 0
    ? { noticeId: data.id as string, families: data.family_count as number, reached: data.reached_count as number, missed: missed.length + joining, missedFamilies: missed }
    : null;
  return { last, open };
}

/** A send's households still to reach (failed, or never tried), as the See them window names them. */
async function missedOf(noticeId: string, seasonId: string, names: ReadonlyMap<string, string>): Promise<LeftOutFamily[]> {
  const rows = await fetchAll<{ guardian_email: string; registration_ids: string[]; status: string; updated_at: string }>((a, b) =>
    supabaseAdmin.from('league_practice_emails').select('guardian_email, registration_ids, status, updated_at')
      .eq('notice_id', noticeId).in('status', UNSENT).order('id').range(a, b));
  // A row a live send holds is going, not missed.
  const stale = rows.filter(r => r.status === 'failed' || Date.parse(r.updated_at) < Date.now() - 10 * 60_000);
  if (!stale.length) return [];
  const regs = await fetchAllIn<{ id: string; team_id: string | null; player_first_name: string; player_last_name: string }>(
    stale.map(r => r.registration_ids[0]), (c, a, b) => supabaseAdmin.from('league_registrations')
      .select('id, team_id, player_first_name, player_last_name').eq('season_id', seasonId).in('id', c).order('id').range(a, b));
  const reg = new Map(regs.map(r => [r.id, r]));
  return stale.map(r => {
    const g = reg.get(r.registration_ids[0]);
    return { registrationId: r.registration_ids[0], name: g ? fullName(g.player_first_name, g.player_last_name) : r.guardian_email, team: g?.team_id ? names.get(g.team_id) ?? '' : '', email: r.guardian_email };
  }).sort(byName);
}

// ── The email ────────────────────────────────────────────────────────────────────────────────────────────────

interface TellFact { kind: 'first' | 'change'; snapshot: ToldPractice[]; toldBefore: ToldPractice[] | null }
interface RegRow { id: string; player_first_name: string; player_last_name: string; guardian_first_name: string | null; team_id: string | null; status: string }

/** One household's parts: each child on a team of the send, its lines from what the send told it. */
function partsFor(children: readonly { teamId: string; first: string }[], names: ReadonlyMap<string, string>,
  facts: ReadonlyMap<string, TellFact>, placeOf: ReturnType<typeof placeOfTold>, nowMs: number): TellPart[] {
  const parts: TellPart[] = [];
  for (const c of children) {
    const f = facts.get(c.teamId);
    if (!f) continue;
    if (f.kind === 'first') {
      const lines = dateLines(f.snapshot, nowMs, placeOf);
      if (lines.length) parts.push({ child: c.first, team: names.get(c.teamId) ?? '', kind: 'first', lines, firstDay: null, teamId: c.teamId });
    } else {
      const change = teamChange(c.teamId, f.toldBefore ?? [], f.snapshot, nowMs);
      const lines = changeLines(change, placeOf);
      if (lines.length) parts.push({ child: c.first, team: names.get(c.teamId) ?? '', kind: 'change', lines, firstDay: change.firstDay, teamId: c.teamId });
    }
  }
  return parts;
}

const firstNameOf = (full: string) => full.split(' ')[0] || full;

function wordsFor(org: TellMailOrg, season: LeagueSeason, guardianFirst: string | null, parts: readonly TellPart[]) {
  return practiceTimesEmailWords({ club: org.name, season: season.name, guardianFirst, parts, zoneSentence: timesInZoneSentence() });
}

/** "See an example": the household with the most children among those that will be sent, as the press would email it. */
async function sampleOf(org: TellMailOrg, season: LeagueSeason, going: readonly Household[], names: ReadonlyMap<string, string>,
  now: ReadonlyMap<string, readonly ToldPractice[]>, nowMs: number) {
  // The fullest shape: the household on the most teams, then the most children, then by name — the 9d-2b "See their email" pick.
  const teamsOf = (x: Household) => new Set(x.children.map(c => c.teamId)).size;
  const h = [...going].sort((a, b) => teamsOf(b) - teamsOf(a) || b.children.length - a.children.length || a.children[0].name.localeCompare(b.children[0].name))[0];
  const placeOf = await placeReader(org.id);
  const facts = new Map<string, TellFact>();
  for (const c of h.children) {
    const snapshot = [...(now.get(c.teamId) ?? [])];
    facts.set(c.teamId, { kind: 'first', snapshot, toldBefore: null });
  }
  const parts = partsFor(h.children.map(c => ({ teamId: c.teamId, first: firstNameOf(c.name) })), names, facts, placeOf, nowMs);
  if (!parts.length) return null;
  const last = h.children[0].name.split(' ').slice(1).join(' ');
  return { to: last ? SW.oneFamilyTo(last) : (h.guardianFirst ?? h.email), words: wordsFor(org, season, h.guardianFirst, parts) };
}

// ── The press and the send ───────────────────────────────────────────────────────────────────────────────────

export type TellResult =
  | { refusal: null; noticeId: string | null; families: number; reached: number; failed: number; coachesMissed: number }
  | { refusal: 'finished' | 'teams_first' | 'nothing' | 'nobody' | 'changed' | 'already' | 'sending'; noticeId: null; families: 0; reached: 0; failed: 0 };

const refusedWith = (refusal: Exclude<TellResult['refusal'], null>): TellResult => ({ refusal, noticeId: null, families: 0, reached: 0, failed: 0 });

/**
 * THE PRESS ("Send to {n} families"): read again, check it is what the step showed (`saw` — its teams and their told
 * times — and how many families), write the send in one transaction, then email it. A team's told time moved underneath
 * is `changed` (or `already`, every one told since: the second press).
 */
export async function tellFamilies(p: { org: TellMailOrg; season: LeagueSeason; division: { id: string; name: string }; actorId: string; saw: readonly TellSaw[]; families: number }): Promise<TellResult> {
  const read = await readTell(p.org, p.season, p.division);
  if (read.finished) return refusedWith('finished');
  if (!read.teamsPublished) return refusedWith('teams_first');
  if (!read.tell.length) return refusedWith(p.saw.length ? 'already' : 'nothing');
  const key = (list: readonly TellSaw[]) => list.map(t => `${t.teamId}@${t.saw ?? ''}#${t.kind}`).sort().join(',');
  if (key(read.tell) !== key(p.saw) || read.households !== p.families) return refusedWith('changed');

  const ids = read.tell.map(t => t.teamId);
  const tellSet = new Set(ids);
  const [now, all] = await Promise.all([readPracticesNow(p.org.id, ids), readHouseholds(ids)]);
  const nowMs = Date.now();
  const households = sendableHouseholds(all, p.season.id, tellSet);
  const { data, error } = await supabaseAdmin.rpc('league_practices_tell', {
    p_org: p.org.id, p_season: p.season.id, p_division: p.division.id, p_actor: p.actorId,
    p_teams: read.tell.map(t => ({ teamId: t.teamId, saw: t.saw, kind: t.kind, snapshot: snapshotOf(now.get(t.teamId) ?? [], nowMs) })),
    p_households: householdRows(households),
  });
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as { refusal: string | null; notice: string | null; families: number } | null;
  if (!row) throw new Error('The practice-times send returned nothing');
  if (row.refusal) return refusedWith(row.refusal as Exclude<TellResult['refusal'], null>);
  const sent = await sendPracticeNotice({ org: p.org, season: p.season, noticeId: row.notice! });
  const coachesMissed = await copyCoachesOnFirstTell({ org: p.org, season: p.season, noticeId: row.notice! });
  return { refusal: null, noticeId: row.notice, ...sent, coachesMissed };
}

export interface PracticeSendOutcome { families: number; reached: number; failed: number }

/** Write an outcome onto rows this send still holds (`sending`): a newer send that took them over is never overwritten. */
async function recordOutcome(ids: readonly string[], status: 'failed' | 'skipped'): Promise<void> {
  for (const chunk of chunked([...ids])) {
    const { error } = await supabaseAdmin.from('league_practice_emails')
      .update({ status, updated_at: new Date().toISOString() }).in('id', chunk).eq('status', 'sending');
    if (error) console.error('[league-practice-tell] an outcome was not recorded:', error.message);
  }
}

async function markSent(orgId: string, ids: readonly string[]): Promise<void> {
  const { error } = await supabaseAdmin.rpc('league_practice_emails_sent', { p_org: orgId, p_ids: [...ids] });
  if (error) console.error('[league-practice-tell] a sent email was not recorded (its family may read as missed):', error.message);
}

/**
 * The notice's reached / failed, recounted from its rows (failed = every household still to reach). Never throws. A call
 * that took no rows only READS (`write` false): another send holds them, and a stale write here could land after its last
 * one (the schedule notice's rule, lib/league-schedule-mail.ts).
 */
async function refreshCounts(noticeId: string, write = true): Promise<PracticeSendOutcome> {
  try {
    const rows = await fetchAll<{ status: string }>((a, b) => supabaseAdmin.from('league_practice_emails')
      .select('status').eq('notice_id', noticeId).order('id').range(a, b));
    const reached = rows.filter(r => r.status === 'sent').length;
    const failed = rows.filter(r => UNSENT.includes(r.status)).length;
    const families = rows.filter(r => r.status !== 'skipped').length;
    if (write) {
      const { error } = await supabaseAdmin.from('league_season_notices').update({ reached_count: reached, failed_count: failed }).eq('id', noticeId);
      if (error) throw error;
    }
    return { families, reached, failed };
  } catch (err) {
    console.error('[league-practice-tell] a notice\'s counts were not updated (the emails went):', err instanceof Error ? err.message : String(err));
    return { families: 0, reached: 0, failed: 0 };
  }
}

/**
 * Send a practices_sent notice's households every email not yet sent (pending, failed, or left `sending` by a send that
 * died). NEVER THROWS — the press has landed: a failure after the claim marks the rows failed; one before it leaves them
 * pending. Either way they are "Send again".
 */
export async function sendPracticeNotice(p: { org: TellMailOrg; season: LeagueSeason; noticeId: string }): Promise<PracticeSendOutcome> {
  try {
    const ids = await claimPracticeEmails(p.org.id, p.noticeId);
    if (ids === null) return refreshCounts(p.noticeId);
    if (!ids.length) return refreshCounts(p.noticeId, false);
    try {
      await sendClaimed(p, ids);
    } catch (err) {
      console.error('[league-practice-tell] a send failed after its claim (its rows are marked failed):', err instanceof Error ? err.message : String(err));
      await recordOutcome(ids, 'failed');
    }
    return refreshCounts(p.noticeId);
  } catch (err) {
    console.error('[league-practice-tell] a send didn\'t start (its families wait to be sent):', err instanceof Error ? err.message : String(err));
    return refreshCounts(p.noticeId);
  }
}

/**
 * Claim a practices_sent notice's unsent rows (pending, failed, or left `sending` by a send that died). Null = none to send.
 * ⚖ Counted BEFORE the first email, so a send that dies partway still reads "stopped" with its "Send again". Only when
 * something is free to send: a call that finds every row held by another send writes nothing. Throws on a failed claim.
 */
export async function claimPracticeEmails(orgId: string, noticeId: string): Promise<string[] | null> {
  const unsent = await fetchAll<{ id: string; status: string }>((a, b) => supabaseAdmin.from('league_practice_emails')
    .select('id, status').eq('notice_id', noticeId).eq('org_id', orgId).in('status', UNSENT).order('id').range(a, b));
  if (!unsent.length) return null;
  if (unsent.some(r => r.status !== 'sending')) await refreshCounts(noticeId);
  const { data: claimed, error } = await supabaseAdmin.rpc('league_practice_emails_claim', { p_org: orgId, p_ids: unsent.map(r => r.id) });
  if (error) throw new Error(`Couldn't claim the emails: ${error.message}`);
  return ((claimed ?? []) as unknown[]).map(v => (typeof v === 'string' ? v : (v as Record<string, string>).league_practice_emails_claim));
}

/** One claimed household's practice email, ready to send: its address, children and parts (empty = nothing to say). */
export interface PracticeMailRow { id: string; email: string; registrationIds: string[]; guardianFirst: string | null; parts: TellPart[] }

/**
 * The claimed rows' emails, from what the send told each team (`league_practice_tells`: a resend says the same thing), and
 * each team's change lines for its coaches' copy (4d, call 6: team lines only, never a child). Rows with nothing to say or
 * no usable address come back in `nothingToSay` for the caller to mark skipped.
 */
export async function preparePracticeEmails(org: TellMailOrg, season: LeagueSeason, noticeId: string, ids: readonly string[]): Promise<{
  rows: PracticeMailRow[]; nothingToSay: string[]; names: Map<string, string>; teamLines: Map<string, string[]>;
}> {
  const [rows, tells, placeOf] = await Promise.all([
    fetchAllIn<{ id: string; guardian_email: string; registration_ids: string[]; team_ids: string[] }>([...ids], (c, a, b) =>
      supabaseAdmin.from('league_practice_emails').select('id, guardian_email, registration_ids, team_ids').in('id', c).order('id').range(a, b)),
    fetchAll<{ team_id: string; kind: 'first' | 'change'; snapshot: ToldPractice[]; told_before: ToldPractice[] | null }>((a, b) =>
      supabaseAdmin.from('league_practice_tells').select('team_id, kind, snapshot, told_before').eq('notice_id', noticeId).order('team_id').range(a, b)),
    placeReader(org.id),
  ]);
  const facts = new Map(tells.map(t => [t.team_id, { kind: t.kind, snapshot: t.snapshot ?? [], toldBefore: t.told_before } satisfies TellFact]));
  const [regRows, teamRows] = await Promise.all([
    fetchAllIn<RegRow>([...new Set(rows.flatMap(r => r.registration_ids))], (c, a, b) => supabaseAdmin.from('league_registrations')
      .select('id, player_first_name, player_last_name, guardian_first_name, team_id, status').in('id', c).eq('season_id', season.id).order('id').range(a, b)),
    fetchAllIn<{ id: string; name: string }>([...facts.keys()], (c, a, b) => supabaseAdmin.from('league_teams').select('id, name').in('id', c).order('id').range(a, b)),
  ]);
  const regs = new Map(regRows.map(r => [r.id, r]));
  const names = new Map(teamRows.map(t => [t.id, t.name]));
  const nowMs = Date.now();
  const out: PracticeMailRow[] = [];
  const nothingToSay: string[] = [];
  for (const row of rows) {
    // Each child still on the team the row is about (a child who moved since is told by the moved email, 9c·12).
    const children = row.registration_ids
      .map(id => regs.get(id))
      .filter((r): r is RegRow => !!r && r.status === 'active' && !!r.team_id && row.team_ids.includes(r.team_id))
      .map(r => ({ teamId: r.team_id!, first: r.player_first_name.trim() || fullName(r.player_first_name, r.player_last_name) }));
    const parts = partsFor(children, names, facts, placeOf, nowMs);
    if (!parts.length || !isSendableGuardianEmail(row.guardian_email)) { nothingToSay.push(row.id); continue; }
    out.push({ id: row.id, email: row.guardian_email, registrationIds: row.registration_ids, guardianFirst: regs.get(row.registration_ids[0])?.guardian_first_name ?? null, parts });
  }
  const teamLines = new Map<string, string[]>();
  for (const [teamId, f] of facts) {
    if (f.kind !== 'change') continue;
    const lines = changeLines(teamChange(teamId, f.toldBefore ?? [], f.snapshot, nowMs), placeOf);
    if (lines.length) teamLines.set(teamId, lines);
  }
  return { rows: out, nothingToSay, names, teamLines };
}

/** A practice-only household's message, in today's words (`practiceTimesEmailWords`). */
export function practiceMessage(org: TellMailOrg, season: LeagueSeason, row: PracticeMailRow, face: Awaited<ReturnType<typeof systemMailFace>>): FamilyServiceMessage {
  const w = wordsFor(org, season, row.guardianFirst, row.parts);
  return {
    to: row.email, subject: w.subject,
    html: leaguePracticesChangedHtml({ greeting: w.greeting, intro: w.paragraphs[0] ?? null, parts: w.lists, outro: w.outro, foot: w.foot ?? null, reason: seasonEmailReason(season.name), face }),
  };
}

/**
 * A batch of claimed practice rows came back: sent (dev's skipped counts as reached, so a walk sees the told state follow —
 * `league_practice_emails_sent` moves each team's told snapshot forward) or failed (offered as "Send again").
 */
export async function recordPracticeOutcome(orgId: string, ids: readonly string[], status: 'sent' | 'skipped' | 'failed'): Promise<void> {
  if (!ids.length) return;
  // In production a transport's "skipped" is a failure, never a quiet outcome (the 9d-3 rule).
  if (status === 'sent' || (status === 'skipped' && quietTransport())) await markSent(orgId, ids);
  else await recordOutcome(ids, 'failed');
}

/** Rows with nothing to say, and the notice's recount (recordOutcome touches only `sending`). */
export const skipPracticeRows = (ids: readonly string[]) => recordOutcome(ids, 'skipped');
export const recountPracticeNotice = (noticeId: string) => refreshCounts(noticeId);

async function sendClaimed(p: { org: TellMailOrg; season: LeagueSeason; noticeId: string }, ids: readonly string[]): Promise<void> {
  const [prep, face] = await Promise.all([preparePracticeEmails(p.org, p.season, p.noticeId, ids), systemMailFace(p.org)]);
  if (prep.nothingToSay.length) await recordOutcome(prep.nothingToSay, 'skipped');
  if (!prep.rows.length) return;
  const messages = prep.rows.map(r => practiceMessage(p.org, p.season, r, face));
  const messageRows = prep.rows.map(r => r.id);
  const answered = new Set<string>();
  const results = await sendFamilyServiceBatch({
    orgId: p.org.id,
    kind: 'house_league_practice_times', messages, fromName: face?.sendOpts.fromName ?? null, replyTo: face?.sendOpts.replyTo ?? null,
    onBatch: async (indexes, result) => {
      const batch = indexes.map(i => messageRows[i]);
      batch.forEach(id => answered.add(id));
      if (result.status === 'skipped' && quietTransport()) console.info('[league-practice-tell] dev: would have emailed', indexes.map(i => messages[i].to).join(', '));
      await recordPracticeOutcome(p.org.id, batch, result.status === 'sent' ? 'sent' : result.status === 'skipped' ? 'skipped' : 'failed');
    },
  });
  // Anything the batches never answered for is a failure, once (recordOutcome only touches rows still `sending`).
  const unanswered = messageRows.filter(id => !answered.has(id));
  if (unanswered.length) await recordOutcome(unanswered, 'failed');
  // Signed-in family accounts Stage 3: the second parents' copies, after the households are marked (they never change
  // "told", a count or a row's status).
  await sendSecondParentServiceCopies({
    kind: 'house_league_practice_times', orgId: p.org.id, fromName: face?.sendOpts.fromName ?? null, replyTo: face?.sendOpts.replyTo ?? null, results,
    households: prep.rows.map((r, i) => ({ firstEmail: r.email, registrationIds: r.registrationIds, message: messages[i] })),
  });
}

/**
 * "SEND AGAIN" (the See them window, and the season's Email families history): a household of the send's teams with a
 * usable address now — added since, or fixed after it was refused — joins the send (`league_practice_emails_add`), then
 * every household still to reach is sent. Refuses a finished season.
 */
export async function resendPracticeNotice(p: { org: TellMailOrg; season: LeagueSeason; noticeId: string }): Promise<(PracticeSendOutcome & { coachesMissed: number }) | { refusal: 'finished' | 'not_found' }> {
  if (isFinishedLeagueSeason(p.season)) return { refusal: 'finished' };
  const { data: notice } = await supabaseAdmin.from('league_season_notices').select('id')
    .eq('id', p.noticeId).eq('org_id', p.org.id).eq('season_id', p.season.id).eq('kind', 'practices_sent').maybeSingle();
  if (!notice) return { refusal: 'not_found' };
  const tells = await fetchAll<{ team_id: string }>((a, b) => supabaseAdmin.from('league_practice_tells')
    .select('team_id').eq('notice_id', p.noticeId).order('team_id').range(a, b));
  const teamIds = tells.map(t => t.team_id);
  const households = sendableHouseholds(await readHouseholds(teamIds), p.season.id, new Set(teamIds));
  const { error } = await supabaseAdmin.rpc('league_practice_emails_add', {
    p_org: p.org.id, p_notice: p.noticeId,
    p_households: householdRows(households),
  });
  if (error) {
    if (/\bfinished\b/.test(error.message ?? '')) return { refusal: 'finished' };
    throw error;
  }
  const sent = await sendPracticeNotice(p);
  // A first send that reached nobody on a team leaves it untold: the send that reaches one copies its coaches.
  return { ...sent, coachesMissed: await copyCoachesOnFirstTell(p) };
}

// ── The reminder (frame c3) ──────────────────────────────────────────────────────────────────────────────────

/**
 * THE SEASON'S PRACTICE STATE, ONE READ (4d): for the schedule page of whoever runs the season.
 *   · `divisions` — the reminder (frame c3): each division's teams never sent their FIRST practice email (call 4: a told
 *     team never returns to it). A division whose teams aren't published owes nobody a practice time yet.
 *   · `waiting` — the practice ROWS waiting in each division's Changes to send (`practiceChangeWaits`), counted as the
 *     window's Send counts them so the door and the button never disagree; read for a draft game schedule too (call 7).
 *   · `hear` — each team's who-is-notified state for the Cancel / Put it back question and the edit form's line
 *     (`practiceHearOf`).
 */
export interface PracticeSeasonRead { divisions: Record<string, number>; waiting: Record<string, number>; hear: Record<string, PracticeHear> }

export async function readPracticeSeason(orgId: string, seasonId: string): Promise<PracticeSeasonRead> {
  const { data, error } = await supabaseAdmin.from('league_teams').select('id, division_id').eq('season_id', seasonId);
  if (error) throw error;
  const teams = (data ?? []) as { id: string; division_id: string }[];
  const ids = teams.map(t => t.id);
  if (!ids.length) return { divisions: {}, waiting: {}, hear: {} };
  const [now, told, registered, published, all] = await Promise.all([
    readPracticesNow(orgId, ids), readTold(ids), registeredTeams(seasonId, ids), publishedDivisions(seasonId), readHouseholds(ids),
  ]);
  const nowMs = Date.now();
  const emailable = emailableByTeam(all, seasonId);
  const out: PracticeSeasonRead = { divisions: {}, waiting: {}, hear: {} };
  let placeOf: Awaited<ReturnType<typeof placeReader>> | null = null;
  for (const t of teams) {
    const state = tellStateOf(now.get(t.id) ?? [], told.get(t.id) ?? null, nowMs);
    const pub = published.has(t.division_id);
    const emailableHere = emailable.get(t.id) ?? 0;
    out.hear[t.id] = practiceHearOf({ published: pub, registered: registered.has(t.id), told: told.has(t.id), emailable: emailableHere > 0 });
    if (state === 'untold' && registered.has(t.id) && pub) out.divisions[t.division_id] = (out.divisions[t.division_id] ?? 0) + 1;
    if (!practiceChangeWaits({ state, published: pub, emailable: emailableHere })) continue;
    placeOf ??= await placeReader(orgId);
    const rows = practiceTrayRows('', teamChange(t.id, told.get(t.id)!.snapshot, now.get(t.id) ?? [], nowMs), placeOf).length;
    if (rows) out.waiting[t.division_id] = (out.waiting[t.division_id] ?? 0) + rows;
  }
  return out;
}

/** How many households each team has that can be emailed (`readHouseholds` already leaves out an unpublished division's). */
function emailableByTeam(all: readonly Household[], seasonId: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const h of all) {
    if (h.seasonId !== seasonId || !isSendableGuardianEmail(h.email)) continue;
    for (const t of new Set(h.children.map(c => c.teamId))) out.set(t, (out.get(t) ?? 0) + 1);
  }
  return out;
}

// ── 4d · Practice changes in Changes to send ─────────────────────────────────────────────────────────────────

/** One team whose practice change waits: the told time the window saw, its rows, its families and what is there now. */
export interface PracticeWaiting {
  teamId: string; name: string; saw: string; rows: string[]; families: number;
  /** Each child's part as the email will say it (the sample and the household note read these). */
  change: TeamChange; now: CurrentPractice[];
  /** The family email's lines for this team (`changeLines`): the sample reads them, as the send will. */
  lines: string[];
}

export interface PracticeChangesRead {
  teams: PracticeWaiting[];
  /** The households of those teams that can be emailed, children filtered to them (the foot's union, the sample). */
  households: Household[];
}

/**
 * A division's practice changes waiting in Changes to send (4d, call 1): `practiceChangeWaits` over the told snapshot
 * against the practices now — never a second definition of what changed. Rows are the admin's words
 * (`practiceTrayRows`); a practice's notes are never read.
 */
export async function readPracticeChanges(orgId: string, seasonId: string, divisionId: string): Promise<PracticeChangesRead> {
  const [published, teams] = await Promise.all([publishedDivisions(seasonId), divisionTeams(seasonId, divisionId)]);
  if (!published.has(divisionId)) return { teams: [], households: [] };
  const ids = teams.map(t => t.id);
  const [now, told, all] = await Promise.all([readPracticesNow(orgId, ids), readTold(ids), readHouseholds(ids)]);
  const nowMs = Date.now();
  const emailable = emailableByTeam(all, seasonId);
  const waiting: { team: TeamRow; told: ToldRow; families: number }[] = [];
  for (const t of teams) {
    const tl = told.get(t.id);
    const families = emailable.get(t.id) ?? 0;
    if (tl && practiceChangeWaits({ state: tellStateOf(now.get(t.id) ?? [], tl, nowMs), published: true, emailable: families })) waiting.push({ team: t, told: tl, families });
  }
  if (!waiting.length) return { teams: [], households: [] };
  const placeOf = await placeReader(orgId);
  const out: PracticeWaiting[] = waiting.map(w => {
    const list = now.get(w.team.id) ?? [];
    const change = teamChange(w.team.id, w.told.snapshot, list, nowMs);
    return {
      teamId: w.team.id, name: w.team.name, saw: w.told.at, rows: practiceTrayRows(w.team.name, change, placeOf), families: w.families,
      change, now: list, lines: changeLines(change, placeOf),
    };
  }).filter(w => w.rows.length > 0);
  return { teams: out, households: sendableHouseholds(all, seasonId, new Set(out.map(w => w.teamId))) };
}

export type PracticeClaim =
  | { refusal: null; noticeId: string; teamIds: string[] }
  | { refusal: 'finished' | 'changed' | 'already' | 'sending' | 'nothing' };

/**
 * 4d · CLAIM THE WAITING PRACTICE CHANGES (call 3): the existing practice press (`league_practices_tell`, mig 415) for the
 * division's waiting teams, as `change` — refused `changed` unless the waiting teams and their told times are exactly what
 * the window saw. Writes the practices_sent notice and one row per household; nothing is emailed here (the caller sends
 * the rows, with the games, `sendChangesAndPractices`).
 */
export async function claimPracticeChanges(p: { org: TellMailOrg; season: LeagueSeason; divisionId: string; actorId: string; saw: readonly PracticeSaw[] }): Promise<PracticeClaim> {
  if (isFinishedLeagueSeason(p.season)) return { refusal: 'finished' };
  const read = await readPracticeChanges(p.org.id, p.season.id, p.divisionId);
  if (!read.teams.length) return { refusal: p.saw.length ? 'already' : 'nothing' };
  if (sawKey(read.teams) !== sawKey(p.saw)) return { refusal: 'changed' };
  const nowMs = Date.now();
  const { data, error } = await supabaseAdmin.rpc('league_practices_tell', {
    p_org: p.org.id, p_season: p.season.id, p_division: p.divisionId, p_actor: p.actorId,
    p_teams: read.teams.map(t => ({ teamId: t.teamId, saw: t.saw, kind: 'change', snapshot: snapshotOf(t.now, nowMs) })),
    p_households: householdRows(read.households),
  });
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as { refusal: string | null; notice: string | null } | null;
  if (!row) throw new Error('The practice-changes claim returned nothing');
  if (row.refusal) return { refusal: row.refusal === 'nobody' ? 'changed' : row.refusal as Exclude<PracticeClaim['refusal'], null> };
  return { refusal: null, noticeId: row.notice!, teamIds: read.teams.map(t => t.teamId) };
}
