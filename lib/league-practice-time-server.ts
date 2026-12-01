import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { getDivisionsForSeason, getTeamsForSeason } from './db';
import { readClubPlaces } from './permit-lookup';
import { weekdayOf } from './permit-time';
import { mondayOfDay, utcToZonedInputs } from './timezone';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { formatPartLocation } from './venue-label';
import { fieldPartName, maskSuffix } from './field-parts';
import { houseLeagueSlotRows, usesOf } from './league-time-server';
import { LEAGUE_TIME_REFUSALS, partOfSlot } from './league-time';
import {
  DEFAULT_SETTINGS, planPractices, readSettings, sameIds, PRACTICE_TIME_REFUSALS as R,
  type HandOutBody, type PartnerPractice, type PracticeTimeRead, type PracticeTimeSlot,
} from './league-practice-time';
import {
  partnersKey, practiceRuleProblems, readStoredRules, sameRules, PRACTICE_RULE_WORDS as W, type OtherTime, type SeasonTeam,
} from './league-practice-rules';
import type { LeagueSeason } from './types';
import { readPracticesNow, readTold } from './league-practice-tell-server';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * PRACTICE TIME, SERVER SIDE (Club Tier Stage 11b Part 4; frame h1; plan HOUSE_LEAGUE_STAGE9_PLAN.md §0h 9d2·5, 9d2·15,
 * 11b·B). The window's read and the hand-out — through the SQL step `league_practices_hand_out` (migs 392–393), which
 * locks each slot in id order, checks every slot is still this division's practice time and every row sits inside its
 * slot, writes each row with the SLOT's place, removes the practices still to come on those slots the rows no longer
 * name (played ones stay), and refuses `slot_full` / `team_twice` past its floors. TypeScript never writes a practice
 * or its slot link itself (the scheduler guard holds both to the SQL steps).
 *
 * ⚖ WHO: the route asks `houseLeagueRefusal` — `read` for the window, `run` on the season for a hand-out (owner, admin,
 * league admin on a live season). The registrar never reaches the window (its Tools item is absent).
 * ⚖ THE SERVER PLANS: a hand-out re-reads the division's practice time and teams, refuses `changed` when they aren't
 * what the window planned over (`saw`), and plans again with lib/league-practice-time.ts — the client's rows are never
 * sent, let alone trusted. Only slots still to come are read (lib/league-time-server.ts), so a started slot is history.
 * ⚖ Teams at once is Practice time's own (11b·B): the club's sharing rules never name house league.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** Each division's SAVED practice length, by division (Add a practice ends on it). A division with none saved is absent.
 *  It only fills a form in, so a read that fails answers nothing and the practices still show. */
export async function seasonPracticeMinutes(orgId: string, seasonId: string): Promise<Record<string, number>> {
  const { data, error } = await supabaseAdmin.from('league_practice_time').select('division_id, practice_minutes')
    .eq('org_id', orgId).eq('season_id', seasonId);
  if (error) {
    console.error('[league-practice-time] the practice lengths could not be read:', error);
    return {};
  }
  return Object.fromEntries((data ?? []).map(r => [r.division_id as string, r.practice_minutes as number]));
}

/** THE WINDOW: a division's practice time still to come, its teams and its settings. Null when the division isn't the
 *  season's. */
export async function readPracticeTime(orgId: string, season: LeagueSeason, divisionId: string, withTold = false,
  partnersFrom?: string): Promise<PracticeTimeRead | null> {
  const divisions = await getDivisionsForSeason(season.id);
  const division = divisions.find(d => d.id === divisionId);
  if (!division) return null;
  const [rows, places, seasonTeams, storedAll, storedRules] = await Promise.all([
    houseLeagueSlotRows(orgId, season),
    readClubPlaces(orgId),
    getTeamsForSeason(season.id, { strict: true }),
    // Every division's saved settings: this one's opens the window; another's gives its starts, for R6 (Stage 3).
    supabaseAdmin.from('league_practice_time').select('division_id, practice_minutes, teams_at_once')
      .eq('org_id', orgId).eq('season_id', season.id),
    supabaseAdmin.from('league_practice_rules').select('same_time, version').eq('org_id', orgId).eq('season_id', season.id).maybeSingle(),
  ]);
  if (storedAll.error) throw storedAll.error;
  const stored = (storedAll.data ?? []).find(r => r.division_id === divisionId) ?? null;
  if (storedRules.error) throw storedRules.error;
  const teams = seasonTeams.filter(t => t.divisionId === divisionId);
  const uses = await usesOf(orgId, rows.map(r => r.id));
  const toSlot = (r: (typeof rows)[number]): PracticeTimeSlot => {
    const start = utcToZonedInputs(r.starts_at), end = utcToZonedInputs(r.ends_at);
    const venue = places.venueName.get(r.org_venue_id) ?? '';
    const name = (r.facility_id ? places.facilityName.get(r.facility_id) : null) ?? venue;
    // A side or a quarter is its own place (it holds one team, round 2 Ask 5 A); its label names the part.
    const field = partOfSlot({ facilityId: r.facility_id, sectionMask: r.section_mask }, name, f => places.sectionsOf.get(f) ?? 1);
    return {
      id: r.id, day: start.date, weekday: weekdayOf(start.date), start: start.time, end: end.time, startsAt: r.starts_at,
      place: field ? fieldPartName(field.name, field.mask, field.sections, ', ') : name,
      placeKey: `${r.org_venue_id}|${r.facility_id ?? ''}${maskSuffix(r.section_mask)}`, venue,
      ...(field ? { field } : {}),
    };
  };
  const bySlot = (a: PracticeTimeSlot, b: PracticeTimeSlot) => a.startsAt.localeCompare(b.startsAt) || a.placeKey.localeCompare(b.placeKey);
  /** Each division's practice time still to come, by division. */
  const timeOf = new Map<string, PracticeTimeSlot[]>();
  for (const r of rows) {
    const u = uses.get(r.id);
    if (!u || u.season_id !== season.id || u.kind !== 'practices') continue;
    (timeOf.get(u.division_id) ?? timeOf.set(u.division_id, []).get(u.division_id)!).push(toSlot(r));
  }
  const slots = (timeOf.get(divisionId) ?? []).sort(bySlot);
  const saved = stored
    ? readSettings({
      practiceMinutes: stored.practice_minutes, teamsAtOnce: stored.teams_at_once,
      practicesAWeek: await practicesAWeekNow(orgId, slots.map(x => x.id)),
    })
    : null;
  // The re-hand-out confirm's facts, for the window only (a hand-out reads the division again and never asks): the told
  // teams' practices now and what they were told. A team never told has nobody to tell twice.
  // The other divisions' practices (the rules' partners, Stage 3) are read beside it.
  const [told, partnersRead] = await Promise.all([
    withTold ? readTold(teams.map(t => t.id)) : null,
    slots.length ? readPartners(orgId, season.id, new Set(teams.map(t => t.id)), slots, places.venueName, partnersFrom)
      : { from: new Date().toISOString(), rows: [] },
  ]);
  const current = told ? await readPracticesNow(orgId, [...told.keys()]) : null;

  // ── Teams at the same time (Club schedules Stage 3, round 2 Ask 6 A) ──
  const divisionName = new Map(divisions.map(d => [d.id, d.name]));
  const rulesTeams: SeasonTeam[] = seasonTeams
    .filter(t => divisionName.has(t.divisionId))
    .map(t => ({ id: t.id, name: t.name, divisionId: t.divisionId, divisionName: divisionName.get(t.divisionId)! }));
  const settingsOf = new Map((storedAll.data ?? []).map(r => [r.division_id as string,
    readSettings({ practiceMinutes: r.practice_minutes, teamsAtOnce: r.teams_at_once, practicesAWeek: 1 }) ?? DEFAULT_SETTINGS]));
  const others: OtherTime[] = [...timeOf.entries()].filter(([d]) => d !== divisionId && divisionName.has(d))
    .map(([d, list]) => ({ divisionId: d, name: divisionName.get(d)!, settings: settingsOf.get(d) ?? DEFAULT_SETTINGS, slots: list.sort(bySlot) }));
  return {
    division: { id: division.id, name: division.name },
    slots,
    teams: teams.map(t => ({ id: t.id, name: t.name })),
    settings: saved ?? DEFAULT_SETTINGS,
    saved: !!saved,
    ...(told && current ? { told: { current: Object.fromEntries(current), snapshot: Object.fromEntries([...told].map(([t, r]) => [t, r.snapshot])) } } : {}),
    rules: {
      list: readStoredRules(storedRules.data?.same_time, new Set(rulesTeams.map(t => t.id))),
      version: (storedRules.data?.version as number | undefined) ?? 0,
      teams: rulesTeams, others, partners: partnersRead.rows, partnersFrom: partnersRead.from,
    },
  };
}

/** The other divisions' practices still to come, inside this division's dates (the only ones a plan can meet): every
 *  live practice of the season's other teams, hand-booked ones too — "the other's practices as they stand". `since`: a
 *  hand-out reads from the moment its window read from (/review 2026-11-27), so a partner's practice that STARTED while
 *  the window was open is still in both reads and the fingerprint still matches — never "Another division's practices
 *  changed" when nothing did. Held to the last day, so a body can't widen the read further. */
async function readPartners(orgId: string, seasonId: string, mine: ReadonlySet<string>, slots: readonly PracticeTimeSlot[],
  venueName: ReadonlyMap<string, string>, since?: string): Promise<{ from: string; rows: PartnerPractice[] }> {
  const now = Date.now();
  const asked = since ? Date.parse(since) : NaN;
  const start = Number.isFinite(asked) ? Math.min(now, Math.max(asked, now - 24 * 3600_000)) : now;
  const from = new Date(Math.max(start, Date.parse(slots[0].startsAt) - 24 * 3600_000)).toISOString();
  const to = new Date(Math.max(...slots.map(s => Date.parse(s.startsAt))) + 2 * 24 * 3600_000).toISOString();
  const rows = await fetchAll<{ team_id: string; scheduled_at: string; ends_at: string | null; org_venue_id: string | null; location: string | null }>(
    (a, b) => supabaseAdmin.from('league_practices').select('id, team_id, scheduled_at, ends_at, org_venue_id, location')
      .eq('org_id', orgId).eq('season_id', seasonId).neq('status', 'cancelled')
      .gt('scheduled_at', from).lt('scheduled_at', to).order('id').range(a, b));
  return { from, rows: rows.filter(r => !mine.has(r.team_id) && r.scheduled_at).map(r => ({
    teamId: r.team_id, scheduledAt: r.scheduled_at,
    // A practice with no end reads as an hour (the hand-booked form's default).
    endsAt: r.ends_at ?? new Date(Date.parse(r.scheduled_at) + 3600_000).toISOString(),
    venueId: r.org_venue_id, place: (r.org_venue_id ? venueName.get(r.org_venue_id) : null) ?? r.location ?? '',
  })) };
}

/**
 * Practices a week as handed out now: the most any team has in one week, still to come on the division's practice time
 * (1–3; 1 when none). Read from the practices rather than stored, so the window reopens on what is really there and a
 * second hand-out never quietly drops a team to fewer (owner 2026-10-27).
 */
async function practicesAWeekNow(orgId: string, slotIds: readonly string[]): Promise<number> {
  if (!slotIds.length) return 1;
  const rows = await fetchAllIn<{ id: string; team_id: string; scheduled_at: string }>(slotIds, (c, a, b) => supabaseAdmin
    .from('league_practices').select('id, team_id, scheduled_at').eq('org_id', orgId).in('club_schedule_slot_id', c)
    .neq('status', 'cancelled').gt('scheduled_at', new Date().toISOString()).order('id').range(a, b));
  const perWeek = new Map<string, number>();
  for (const r of rows) {
    const key = `${r.team_id}|${mondayOfDay(utcToZonedInputs(r.scheduled_at).date)}`;
    perWeek.set(key, (perWeek.get(key) ?? 0) + 1);
  }
  return Math.min(3, Math.max(1, ...perWeek.values()));
}

export type HandOutResult =
  | { ok: true; written: number; removed: number; practicesAWeek: number }
  | { ok: false; status: number; code: string; error: string };

const refused = (status: number, code: string, error: string): HandOutResult => ({ ok: false, status, code, error });

/** THE HAND-OUT: read again, check it is what the window saw, plan again, and write through the step. */
export async function handOutPractices(p: { orgId: string; season: LeagueSeason; actorId: string; body: HandOutBody }): Promise<HandOutResult> {
  const read = await readPracticeTime(p.orgId, p.season, p.body.divisionId, false, p.body.saw.partnersFrom);
  if (!read) return refused(404, 'not_found', LEAGUE_TIME_REFUSALS.notFound);
  const changed = () => refused(409, 'changed', R.changed(read.division.name));
  if (!sameIds(read.slots.map(s => s.id), p.body.saw.slotIds) || !sameIds(read.teams.map(t => t.id), p.body.saw.teamIds)) return changed();

  // The rules (Stage 3): the version the window read, a team gone underneath, the partners it planned against, then the
  // refusals the window shows (asked of this division's rules only: another division's window answers for its own).
  const rules = read.rules;
  const rulesChanged = () => refused(409, 'rules_changed', W.rulesChanged);
  if (p.body.saw.rulesVersion !== rules.version) return rulesChanged();
  const known = new Set(rules.teams.map(t => t.id));
  if (p.body.rules.some(r => r.teamIds.some(id => !known.has(id)))) return rulesChanged();
  if (partnersKey(rules.partners, p.body.rules) !== p.body.saw.partners) return refused(409, 'changed', W.othersChanged);
  const problem = practiceRuleProblems({
    rules: p.body.rules, teams: rules.teams, divisionId: read.division.id,
    mine: { slots: read.slots, settings: p.body.settings }, others: rules.others,
  }).find(x => x);
  if (problem) return refused(400, 'bad_rule', problem.short);

  const plan = planPractices({ slots: read.slots, teams: read.teams, settings: p.body.settings, rules: p.body.rules, partners: rules.partners });
  if (!plan.rows.length) return refused(400, 'nothing', R.nothing);
  const slot = new Map(read.slots.map(s => [s.id, s]));
  const rows = plan.rows.map(r => {
    const s = slot.get(r.slotId)!;
    // The display cache, as a picked venue writes it (lib/league-venue.ts), with the slot's part after a comma ("Field 1,
    // side A", round 2 tab 8); the step writes the slot's venue, facility and part.
    const facility = s.field ? s.field.name : s.place;
    return {
      ...r,
      location: s.venue && facility !== s.venue
        ? formatPartLocation(s.venue, facility, s.field?.mask, s.field?.sections ?? 1)
        : s.place,
    };
  });

  const { data, error } = await supabaseAdmin.rpc('league_practices_hand_out', {
    p_org: p.orgId, p_season: p.season.id, p_division: read.division.id, p_actor: p.actorId,
    // The step keeps the two settings it knows; practices a week is the plan's, read back from the practices.
    p_slots: plan.slotIds, p_rows: rows,
    p_settings: { practiceMinutes: p.body.settings.practiceMinutes, teamsAtOnce: p.body.settings.teamsAtOnce },
    // Saved with the practices (owner 2026-11-27); an unchanged list is left as it is, so the version moves only on a change.
    p_rules: sameRules(p.body.rules, rules.list) ? null : p.body.rules,
    p_rules_version: rules.version,
  });
  if (error) {
    const message = error.message ?? '';
    if (/\bslot_full\b/.test(message)) return refused(409, 'slot_full', R.slotFull);
    const twice = /\bteam_twice: (.+) has two practices at once/.exec(message);
    if (twice) return refused(409, 'team_twice', R.teamTwice(twice[1]));
    // A deadlock with the club's own writers (rolled back whole), a division deleted or a practice written under the
    // hand-out: the time changed, so the window reads again.
    if (error.code === '40P01' || error.code === '23503' || error.code === '23505') return changed();
    throw error;
  }
  const r = (data ?? {}) as { ok?: boolean; code?: string; written?: number; removed?: number };
  if (r.ok) return { ok: true, written: r.written ?? rows.length, removed: r.removed ?? 0, practicesAWeek: plan.practicesAWeek };
  if (r.code === 'bad_settings') return refused(400, 'bad_settings', R.badSettings);
  if (r.code === 'not_found') return refused(404, 'not_found', LEAGUE_TIME_REFUSALS.notFound);
  if (r.code === 'season_closed') return refused(423, 'season_closed', R.seasonClosed);
  if (r.code === 'rules_changed') return rulesChanged();
  if (r.code === 'bad_rules') return refused(400, 'bad_rule', W.badRules);
  return changed();
}
