import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll } from './supabase-paging';
import { readClubPlaces } from './permit-lookup';
import { clubDayOf, weekdayOf } from './permit-time';
import { utcToZonedInputs } from './timezone';
import { formatPartLocation } from './venue-label';
import { fieldPartName, maskOf, maskProp, maskSuffix } from './field-parts';
import { checkLeagueBookings } from './league-venue';
import { clashReportForLeagueRows } from './venue-clash-lookup';
import { clashOtherName, clashTimeRange } from './venue-clash-words';
import { formatTimeRange } from './utils';
import { dayWords } from './calendar-recipe';
import { houseLeagueSlotRows, usesOf } from './league-time-server';
import { readSlotsUsedByHand } from './league-open-times-server';
import { spansOverlap } from './league-team-facts';
import {
  buildLeagueScheduleHealth, leagueHealthPracticeFromRow, type LeagueHealthGame, type LeagueHealthPractice, type LeagueHealthRules,
} from './league-schedule-health';
import {
  arrange, planFingerprint, planGames, slotOfPiece, summaryOf, warningKey,
  type DraftGame, type GameTeam, type GameTimeSlot, type GenerateDraft, type GenerateDraftsReply, type GenerateSaveReply,
  type GenerateRestReply, type GenerateWarning, type PlacedGame, type PlanChoice, type PlanItem, type PlannedGame,
  type RestDraftsReply, type RestItemView,
} from './league-game-generator';
import {
  DRAFT_TRIES, DRAFTS_A_PAGE, draftHealthGames, draftRules, openingOf, rankDrafts, REST_TRIES, seasonAfter, type ScoredTry,
} from './league-generate-drafts';
import type { LeagueSeason } from './types';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * GENERATE GAMES, SERVER SIDE (House League Stage 9d-2a; Scheduling, end to end, Stage 3 — rulings 3 to 6 and asks S3·1 to
 * S3·10 of 2026-11-27). The pairing and the arrangement are lib/league-game-generator.ts's, the ranking
 * lib/league-generate-drafts.ts's; this file reads what they work on, scores the drafts, says what the club's records answer
 * about them, and writes.
 *
 * ⚖ THE DIVISION'S GAME TIME is the house-league slots a league admin gave it (`league_slot_uses` kind `games`, this
 * season), live, of final schedules, still to come and inside the season — the same read House league's time draws.
 * ⚖ THE DRAFTS are made on every call from this read: the window sends only the questions and a draft's key (its seed), and
 * the save makes that draft again and refuses when it is not the one shown (S3·9).
 * ⚖ THE CLUB'S RECORDS warn, never block: outside the club's permit, a booking at the place the club's schedule does not
 * hold, a team twice in a day (where the season allows it; where it doesn't, and byes back to back, are Schedule health's
 * issues, on the card's lines). One every shown draft has is said once above the cards (the drawing's c9).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** The division's game time as the generator takes it, in the club's zone, place named.
 *  ⚖ S5·3c (owner 2026-11-29): a slot a league booking made by hand uses is not game time it can place into — the hand save
 *  refuses it, and the Open game slots figure and the game window leave it off. Read for Generate games and Generate the
 *  rest alike (one rule). A failed read of those bookings throws: Generate never reads a slot as free on a read that failed. */
export async function divisionGameTime(orgId: string, season: LeagueSeason, divisionId: string): Promise<GameTimeSlot[]> {
  const all = await houseLeagueSlotRows(orgId, season);
  if (!all.length) return [];
  const [uses, places] = await Promise.all([usesOf(orgId, all.map(r => r.id)), readClubPlaces(orgId)]);
  const mine = all.filter(r => {
    const u = uses.get(r.id);
    return !!u && u.season_id === season.id && u.division_id === divisionId && u.kind === 'games';
  });
  const used = await readSlotsUsedByHand(orgId, mine.map(r => ({
    slotId: r.id, divisionId, startsAt: r.starts_at, endsAt: r.ends_at, venueId: r.org_venue_id, facilityId: r.facility_id, ...maskProp(r.section_mask),
  })));
  return mine
    .filter(r => !used.has(r.id))
    .map(r => {
      const start = utcToZonedInputs(r.starts_at), end = utcToZonedInputs(r.ends_at);
      const name = (r.facility_id ? places.facilityName.get(r.facility_id) : null) ?? places.venueName.get(r.org_venue_id) ?? '';
      return {
        id: r.id, day: start.date, weekday: weekdayOf(start.date), start: start.time, end: end.time,
        startsAt: r.starts_at, endsAt: r.ends_at,
        // A side is its own game time, two games at once (round 2 tab 8): "Field 1, side A".
        place: r.facility_id ? fieldPartName(name, r.section_mask, places.sectionsOf.get(r.facility_id) ?? 1, ', ') : name,
        placeKey: `${r.org_venue_id}|${r.facility_id ?? ''}${maskSuffix(r.section_mask)}`,
        venueId: r.org_venue_id, facilityId: r.facility_id, ...maskProp(r.section_mask),
      };
    });
}

/** A division with any game, whatever became of it, is not generated (9d2·11); it starts over first (S3·6). */
export async function divisionHasGames(divisionId: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin.from('league_games').select('id', { count: 'exact', head: true }).eq('division_id', divisionId);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/** A planned game as the window reads it, on its slot. */
function draftGameOf(g: PlannedGame, slot: GameTimeSlot): DraftGame {
  return {
    slotId: g.slotId, homeTeamId: g.homeTeamId, awayTeamId: g.awayTeamId, scheduledAt: g.scheduledAt, endsAt: g.endsAt,
    place: slot.place, venueId: slot.venueId, facilityId: slot.facilityId, ...maskProp(slot.sectionMask), ...(g.gameId ? { gameId: g.gameId } : {}),
  };
}

/** The division's practices as Schedule health reads them (the clash pool a draft is scored against). */
async function divisionPractices(seasonId: string, divisionId: string): Promise<LeagueHealthPractice[]> {
  const rows = await fetchAll<Parameters<typeof leagueHealthPracticeFromRow>[0]>((a, b) => supabaseAdmin.from('league_practices')
    .select('id, division_id, team_id, scheduled_at, ends_at, status, org_venue_id, org_venue_facility_id, section_mask, location, club_schedule_slot_id')
    .eq('season_id', seasonId).eq('division_id', divisionId).order('id').range(a, b));
  return rows.map(leagueHealthPracticeFromRow);
}

/**
 * What the club's records say about some games (the check's warnings since 9d-2a): outside the club's permit, once per
 * venue; a booking there, once per place and booking; a read that failed, said as "we couldn't check".
 */
async function clubWarnings(orgId: string, season: LeagueSeason, games: readonly DraftGame[], team: (id: string) => string): Promise<GenerateWarning[]> {
  if (!games.length) return [];
  const rows = games.map((g, i) => ({
    id: `new-${i}`, scheduledAt: g.scheduledAt, endsAt: g.endsAt, status: 'scheduled', orgVenueId: g.venueId, orgVenueFacilityId: g.facilityId, ...maskProp(g.sectionMask),
  }));
  const [club, own] = await Promise.all([
    clashReportForLeagueRows(orgId, season, 'game', rows),
    checkLeagueBookings({
      orgId,
      proposed: rows.map((r, i) => ({
        id: r.id, kind: 'game' as const, startsAt: r.scheduledAt, endsAt: r.endsAt, status: 'scheduled',
        orgVenueId: r.orgVenueId, orgVenueFacilityId: r.orgVenueFacilityId, ...maskProp(r.sectionMask),
        label: `${team(games[i].homeTeamId)} vs ${team(games[i].awayTeamId)}`,
      })),
    }),
  ]);
  const warnings: GenerateWarning[] = [];
  const permitVenues = new Set<string>();
  rows.forEach((r, i) => {
    const o = club.permits[r.id];
    if (!o || permitVenues.has(o.venueName)) return;
    permitVenues.add(o.venueName);
    warnings.push({ kind: 'permit', venue: o.venueName || games[i].place, line: club.permitLines[r.id] ?? '', permitId: o.permitId });
  });
  const seen = new Set<string>();
  const booking = (place: string, other: string) => {
    if (seen.has(`${place}|${other}`)) return;
    seen.add(`${place}|${other}`);
    warnings.push({ kind: 'booking', place, other });
  };
  rows.forEach((r, i) => {
    for (const f of club.findings[r.id] ?? []) {
      booking(games[i].place, `${clashOtherName(f.other)}, ${dayWords(clubDayOf(f.other.startMs))}, ${clashTimeRange(f.other.startMs, f.other.endMs)}`);
    }
  });
  for (const c of [...own.blocking, ...own.warnings]) {
    // A draft's game against another of its games cannot happen (one game per game slot, and a slot's game slots never
    // overlap); this is the club's pool.
    if (!c.partnerStartsAt) continue;
    const s = utcToZonedInputs(c.partnerStartsAt);
    const time = formatTimeRange(s.time, c.partnerEndsAt ? utcToZonedInputs(c.partnerEndsAt).time : null);
    booking(c.fieldLabel, `${c.partnerLabel}, ${dayWords(s.date)}, ${time}`);
  }
  if (club.unread?.includes('permit')) warnings.push({ kind: 'unread', what: 'permit' });
  if (club.unread?.includes('clashes') || own.unread) warnings.push({ kind: 'unread', what: 'schedule' });
  return warnings;
}

/** One scored arrangement, its games and its own warnings. */
type DraftTry = ScoredTry & { games: DraftGame[]; own: GenerateWarning[] };

/** The page of drafts: the tries ranked, the page asked for (kept in range), each with the club's warnings and its own,
 *  split into what every draft shown has and the rest. */
async function draftPage(
  orgId: string, season: LeagueSeason, tries: readonly DraftTry[], asked: number, teams: readonly GameTeam[],
): Promise<{ drafts: GenerateDraft[]; shared: GenerateWarning[]; more: boolean; page: number }> {
  const ranked = rankDrafts(tries);
  const page = Math.max(0, Math.min(asked, Math.ceil(ranked.length / DRAFTS_A_PAGE) - 1));
  const nameOf = new Map(teams.map(t => [t.id, t.name]));
  const team = (id: string) => nameOf.get(id) ?? '';
  const shown = ranked.slice(page * DRAFTS_A_PAGE, page * DRAFTS_A_PAGE + DRAFTS_A_PAGE);
  const all = await Promise.all(shown.map(async d => [
    ...await clubWarnings(orgId, season, d.games, team), ...d.own,
  ]));
  const keys = all.map(list => new Set(list.map(warningKey)));
  const shared = (all[0] ?? []).filter(w => keys.every(k => k.has(warningKey(w))));
  const sharedKeys = new Set(shared.map(warningKey));
  return {
    drafts: shown.map((d, i) => ({ seed: d.seed, fingerprint: d.fingerprint, score: d.score, games: d.games, warnings: all[i].filter(w => !sharedKeys.has(warningKey(w))) })),
    shared,
    more: ranked.length > (page + 1) * DRAFTS_A_PAGE,
    page,
  };
}

/**
 * THE DRAFTS (S3·1): many arrangements of one choice, each scored by Schedule health against the season's rules with the
 * choice's games each as the division's plan (S3·3), the best that differ first; `page` 0 is the first three.
 */
export async function makeDrafts(p: {
  orgId: string; season: LeagueSeason; divisionId: string; teams: readonly GameTeam[]; slots: readonly GameTimeSlot[];
  choice: PlanChoice; rules: LeagueHealthRules; page: number;
}): Promise<GenerateDraftsReply> {
  // The practices read runs while the plain plan is made; a blocked plan never waits for it.
  const practicesRead = divisionPractices(p.season.id, p.divisionId);
  practicesRead.catch(() => {});
  const base = planGames({ ...p.choice, slots: p.slots, teams: p.teams, twiceInADayAllowed: p.rules.twiceInADayAllowed });
  if (base.block) return { choice: p.choice, plan: summaryOf(base), drafts: [], shared: [], page: 0, more: false };
  const practices = await practicesRead;
  const slotOf = new Map(p.slots.map(s => [s.id, s]));
  const healthTeams = p.teams.map(t => ({ id: t.id, name: t.name, divisionId: p.divisionId }));
  const rules = draftRules(p.rules, p.divisionId, p.choice.gamesEach);
  const tries: DraftTry[] = [];
  for (let seed = 0; seed < DRAFT_TRIES; seed++) {
    const plan = seed === 0 ? base : planGames({ ...p.choice, slots: p.slots, teams: p.teams, twiceInADayAllowed: p.rules.twiceInADayAllowed, seed });
    if (plan.block) continue;
    const games = plan.games.map(g => draftGameOf(g, slotOf.get(g.slotId)!));
    const health = buildLeagueScheduleHealth({ games: draftHealthGames(p.divisionId, games), practices, teams: healthTeams, rules });
    tries.push({
      seed, fingerprint: planFingerprint(plan.games), score: health.score, opening: openingOf(plan.games), games,
      // The plan's own warnings: only twice in a day where the season allows it, which Schedule health then doesn't count.
      // Byes two weeks running (and twice in a day where it isn't allowed) are health's issues, already on the card's lines.
      own: plan.warnings.filter(w => w.kind === 'twice_in_a_day' && p.rules.twiceInADayAllowed),
    });
  }
  const out = await draftPage(p.orgId, p.season, tries, p.page, p.teams);
  return { choice: p.choice, plan: summaryOf(base), ...out };
}

/** A game's typed place as a save writes it: the facility with its part ("Diamond 2, side A"), else the venue. */
function slotLocation(places: Awaited<ReturnType<typeof readClubPlaces>>, s: GameTimeSlot): string | null {
  const venue = places.venueName.get(s.venueId) ?? '';
  const facility = s.facilityId ? places.facilityName.get(s.facilityId) ?? null : null;
  return facility ? formatPartLocation(venue, facility, s.sectionMask, places.sectionsOf.get(s.facilityId!) ?? 1) : venue || null;
}

/**
 * SAVE (S3·9): the chosen draft made again from this read. `changed` when it is not the one shown (the game time or the teams
 * moved), `blocked` when the choice no longer fits at all. Then one locked write (mig 409/552 `league_games_generate_save`:
 * refused `published` and `has_games`), the save's games each as the division's plan (S3·3), and the one cross-program check
 * on what was written, whose permit lines are the shipped after-save.
 * ⚖ S8·GL3: `slots` are the game slots (cut to the choice's `gameMinutes`, null = the whole slot); each game is written at its piece's
 * own start and end on the club's slot it is cut from, and the length is saved for the division IN THE SAME WRITE (mig 607).
 * `storeMinutes` is what the division keeps: the length picked, or the saved one when the field was left alone.
 */
export async function saveDraft(p: {
  orgId: string; season: LeagueSeason; divisionId: string; teams: readonly GameTeam[]; slots: readonly GameTimeSlot[];
  choice: PlanChoice; rules: LeagueHealthRules; seed: number; fingerprint: string; storeMinutes: number | null;
}): Promise<GenerateSaveReply | { refusal: 'published' | 'has_games' | 'changed' | 'blocked' }> {
  const plan = planGames({ ...p.choice, slots: p.slots, teams: p.teams, twiceInADayAllowed: p.rules.twiceInADayAllowed, seed: p.seed });
  if (plan.block) return { refusal: 'blocked' };
  if (planFingerprint(plan.games) !== p.fingerprint) return { refusal: 'changed' };
  const slotOf = new Map(p.slots.map(s => [s.id, s]));
  const places = await readClubPlaces(p.orgId);
  const games = plan.games.map(g => {
    const s = slotOf.get(g.slotId)!;
    return {
      homeTeamId: g.homeTeamId, awayTeamId: g.awayTeamId, scheduledAt: g.scheduledAt, endsAt: g.endsAt,
      venueId: s.venueId, facilityId: s.facilityId, location: slotLocation(places, s), slotUseId: slotOfPiece(s), sectionMask: s.sectionMask,
    };
  });
  const { data, error } = await supabaseAdmin.rpc('league_games_generate_save', {
    p_org: p.orgId, p_season: p.season.id, p_division: p.divisionId, p_games: games.map(({ sectionMask: _, ...g }) => g),
    p_game_minutes: p.storeMinutes,
  });
  if (error) throw error;
  const row = (data as { refusal: string | null; ids: string[] }[] | null)?.[0];
  if (row?.refusal === 'published' || row?.refusal === 'has_games') return { refusal: row.refusal };
  // S3·3: the draft's games each becomes the division's plan in Schedule health. The games are saved already, so a failed
  // write here is not the save's failure: health then plays to the number most teams were given, which is the same number.
  const { error: planError } = await supabaseAdmin.from('league_divisions').update({ games_per_team: p.choice.gamesEach }).eq('id', p.divisionId);
  if (planError) console.error('[generate] games per team not set', planError);
  const ids = row?.ids ?? [];
  const saved = games.slice(0, ids.length).map((g, i) => ({
    id: ids[i], scheduledAt: g.scheduledAt, endsAt: g.endsAt, status: 'scheduled',
    orgVenueId: g.venueId, orgVenueFacilityId: g.facilityId, ...maskProp(g.sectionMask),
  }));
  const report = await clashReportForLeagueRows(p.orgId, p.season, 'game', saved);
  return { saved: saved.length, permitLines: Object.values(report.permitLines).filter(Boolean) };
}

/** START OVER (S3·6): every game of a draft division, in the division's locked write (mig 561). Refused once it is published. */
export async function startDivisionOver(orgId: string, seasonId: string, divisionId: string): Promise<{ removed: number } | { refusal: 'published' }> {
  const { data, error } = await supabaseAdmin.rpc('league_division_start_over', { p_org: orgId, p_season: seasonId, p_division: divisionId });
  if (error) throw error;
  const row = (data as { refusal: string | null; removed: number }[] | null)?.[0];
  if (row?.refusal === 'published') return { refusal: 'published' };
  return { removed: row?.removed ?? 0 };
}

// ── GENERATE THE REST (S3·7, S3·8) ─────────────────────────────────────────────────────────────────────────────────────

interface GameRow {
  id: string; home_team_id: string; away_team_id: string; scheduled_at: string | null; ends_at: string | null; status: string;
  org_venue_id: string | null; org_venue_facility_id: string | null; section_mask: number | null; location: string | null; slot_use_id: string | null;
}

const isWaiting = (g: GameRow) => g.status === 'postponed' || (g.status === 'scheduled' && !g.scheduled_at);
const holdsSlot = (g: GameRow) => (g.status === 'scheduled' || g.status === 'completed') && !!g.scheduled_at;

/**
 * What "the rest" is (S3·7), from the division's games: games waiting for a date are moved; a cancelled game whose two teams
 * are short of the plan gets a make-up between the same two teams; teams still short (the plan raised) get new match-ups,
 * each team paired with the one owed a game it has met least. The plan is Schedule health's (the division's games per team,
 * or the number most of its teams were given).
 */
async function restState(p: { orgId: string; season: LeagueSeason; divisionId: string; teams: readonly GameTeam[]; slots: readonly GameTimeSlot[]; rules: LeagueHealthRules; nowMs: number }) {
  const [rows, practices] = await Promise.all([
    fetchAll<GameRow>((a, b) => supabaseAdmin.from('league_games')
      .select('id, home_team_id, away_team_id, scheduled_at, ends_at, status, org_venue_id, org_venue_facility_id, section_mask, location, slot_use_id')
      .eq('season_id', p.season.id).eq('division_id', p.divisionId).order('id').range(a, b)),
    divisionPractices(p.season.id, p.divisionId),
  ]);
  const existing: LeagueHealthGame[] = rows.map(g => ({
    id: g.id, divisionId: p.divisionId, homeTeamId: g.home_team_id, awayTeamId: g.away_team_id, scheduledAt: g.scheduled_at, endsAt: g.ends_at,
    status: g.status, venueId: g.org_venue_id, facilityId: g.org_venue_facility_id, sectionMask: maskOf(g.section_mask), location: g.location,
  }));
  const healthTeams = p.teams.map(t => ({ id: t.id, name: t.name, divisionId: p.divisionId }));
  const before = buildLeagueScheduleHealth({ games: existing, practices, teams: healthTeams, rules: p.rules });
  const plan = before.plans.find(x => x.divisionId === p.divisionId)?.games ?? 0;

  const owed = new Map(p.teams.map(t => [t.id, plan]));
  for (const g of rows) if (g.status !== 'cancelled') for (const t of [g.home_team_id, g.away_team_id]) if (owed.has(t)) owed.set(t, owed.get(t)! - 1);
  const items: (PlanItem & { view: RestItemView })[] = [];
  for (const g of rows.filter(isWaiting)) {
    items.push({ home: g.home_team_id, away: g.away_team_id, round: 0, gameId: g.id, view: { gameId: g.id, homeTeamId: g.home_team_id, awayTeamId: g.away_team_id, what: 'postponed', wasOn: g.scheduled_at } });
  }
  for (const g of rows.filter(x => x.status === 'cancelled').sort((a, b) => (a.scheduled_at ?? '').localeCompare(b.scheduled_at ?? ''))) {
    if ((owed.get(g.home_team_id) ?? 0) < 1 || (owed.get(g.away_team_id) ?? 0) < 1) continue;
    owed.set(g.home_team_id, owed.get(g.home_team_id)! - 1);
    owed.set(g.away_team_id, owed.get(g.away_team_id)! - 1);
    items.push({ home: g.home_team_id, away: g.away_team_id, round: 0, view: { gameId: null, homeTeamId: g.home_team_id, awayTeamId: g.away_team_id, what: 'cancelled', wasOn: g.scheduled_at } });
  }
  const meets = new Map<string, number>();
  const home = new Map(p.teams.map(t => [t.id, 0]));
  const pk = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  for (const g of rows) if (g.status !== 'cancelled') {
    meets.set(pk(g.home_team_id, g.away_team_id), (meets.get(pk(g.home_team_id, g.away_team_id)) ?? 0) + 1);
    home.set(g.home_team_id, (home.get(g.home_team_id) ?? 0) + 1);
  }
  const unpaired: string[] = [];
  const name = new Map(p.teams.map(t => [t.id, t.name]));
  for (let guard = 0; guard < 500; guard++) {
    const owing = p.teams.map(t => t.id).filter(t => owed.get(t)! > 0)
      .sort((a, b) => owed.get(b)! - owed.get(a)! || (name.get(a) ?? '').localeCompare(name.get(b) ?? ''));
    if (!owing.length) break;
    const [t, ...others] = owing;
    if (!others.length) { unpaired.push(t); owed.set(t, 0); continue; }
    const o = [...others].sort((a, b) => (meets.get(pk(t, a)) ?? 0) - (meets.get(pk(t, b)) ?? 0) || owed.get(b)! - owed.get(a)!)[0];
    const [h, a] = home.get(t)! <= home.get(o)! ? [t, o] : [o, t];
    items.push({ home: h, away: a, round: 0, view: { gameId: null, homeTeamId: h, awayTeamId: a, what: 'new', wasOn: null } });
    home.set(h, home.get(h)! + 1);
    meets.set(pk(t, o), (meets.get(pk(t, o)) ?? 0) + 1);
    owed.set(t, owed.get(t)! - 1);
    owed.set(o, owed.get(o)! - 1);
  }

  // S8·GL1: a game slot is open when no live game on its club slot overlaps it (a slot with one game in its first half has
  // its second half open), and it has not begun. `p.slots` are the game slots, cut to the length asked for.
  const onSlot = new Map<string, { startsAt: string; endsAt: string | null }[]>();
  for (const g of rows.filter(holdsSlot)) {
    if (g.slot_use_id) (onSlot.get(g.slot_use_id) ?? onSlot.set(g.slot_use_id, []).get(g.slot_use_id)!).push({ startsAt: g.scheduled_at!, endsAt: g.ends_at });
  }
  const open = p.slots.filter(s => Date.parse(s.startsAt) > p.nowMs && !(onSlot.get(slotOfPiece(s)) ?? []).some(g => spansOverlap(g, s)))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const slotPlace = new Map(p.slots.map(s => [slotOfPiece(s), s.placeKey]));
  const prior: PlacedGame[] = rows.filter(holdsSlot).map(g => {
    const z = utcToZonedInputs(g.scheduled_at!);
    return {
      homeTeamId: g.home_team_id, awayTeamId: g.away_team_id, day: z.date, weekday: weekdayOf(z.date), start: z.time,
      startsAt: g.scheduled_at!, endsAt: g.ends_at ?? g.scheduled_at!,
      placeKey: (g.slot_use_id && slotPlace.get(g.slot_use_id)) || `${g.org_venue_id ?? ''}|${g.org_venue_facility_id ?? ''}${maskSuffix(g.section_mask)}`,
    };
  });
  return { plan, items, unpaired, open, prior, existing, practices, healthTeams };
}

/** Step 1 of Generate the rest: what is still to play, and the open slots it can go into. */
export async function readRest(p: { orgId: string; season: LeagueSeason; divisionId: string; teams: readonly GameTeam[]; slots: readonly GameTimeSlot[]; rules: LeagueHealthRules; nowMs: number; published: boolean; gameMinutes: number | null }): Promise<GenerateRestReply> {
  const s = await restState(p);
  return {
    plan: s.plan, items: s.items.map(i => i.view), unpaired: s.unpaired, published: p.published, gameMinutes: p.gameMinutes,
    open: s.open.map(x => ({ slotId: x.id, startsAt: x.startsAt, endsAt: x.endsAt, place: x.place })),
  };
}

/** One arrangement of the rest, or null when not all of it fits. */
function restTry(s: Awaited<ReturnType<typeof restState>>, rules: LeagueHealthRules, seed: number) {
  const { placed, left } = arrange({ slots: s.open, items: s.items, prior: s.prior, weekLimit: null, twiceInADayAllowed: rules.twiceInADayAllowed, seed });
  if (left.length) return null;
  return placed
    .map(({ item, slot }): PlannedGame => ({ slotId: slot.id, homeTeamId: item.home, awayTeamId: item.away, scheduledAt: slot.startsAt, endsAt: slot.endsAt, round: 1, ...(item.gameId ? { gameId: item.gameId } : {}) }))
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt) || a.slotId.localeCompare(b.slotId));
}

/** The rest's drafts: many arrangements into the open slots, each scored as the whole season after them. */
export async function makeRestDrafts(p: { orgId: string; season: LeagueSeason; divisionId: string; teams: readonly GameTeam[]; slots: readonly GameTimeSlot[]; rules: LeagueHealthRules; nowMs: number; page: number }): Promise<RestDraftsReply> {
  const s = await restState(p);
  const slotOf = new Map(p.slots.map(x => [x.id, x]));
  const tries: DraftTry[] = [];
  if (s.items.length) {
    for (let seed = 0; seed < REST_TRIES; seed++) {
      const planned = restTry(s, p.rules, seed);
      if (!planned) continue;
      const games = planned.map(g => draftGameOf(g, slotOf.get(g.slotId)!));
      const health = buildLeagueScheduleHealth({ games: seasonAfter(p.divisionId, s.existing, games), practices: s.practices, teams: s.healthTeams, rules: p.rules });
      tries.push({ seed, fingerprint: planFingerprint(planned), score: health.score, opening: openingOf(planned), games, own: [] });
    }
  }
  const out = await draftPage(p.orgId, p.season, tries, p.page, p.teams);
  return { plan: s.plan, ...out };
}

/** The rest's save (S3·8): the chosen arrangement made again; one locked write (mig 561). On a published division the change
 *  trigger holds each game for Changes to send. */
export async function saveRest(p: { orgId: string; season: LeagueSeason; divisionId: string; teams: readonly GameTeam[]; slots: readonly GameTimeSlot[]; rules: LeagueHealthRules; nowMs: number; seed: number; fingerprint: string; storeMinutes: number | null }): Promise<{ saved: number } | { refusal: 'changed' }> {
  const s = await restState(p);
  const planned = s.items.length ? restTry(s, p.rules, p.seed) : null;
  if (!planned || planFingerprint(planned) !== p.fingerprint) return { refusal: 'changed' };
  const slotOf = new Map(p.slots.map(x => [x.id, x]));
  const places = await readClubPlaces(p.orgId);
  const row = (g: PlannedGame) => {
    const slot = slotOf.get(g.slotId)!;
    return {
      homeTeamId: g.homeTeamId, awayTeamId: g.awayTeamId, scheduledAt: g.scheduledAt, endsAt: g.endsAt, venueId: slot.venueId, facilityId: slot.facilityId,
      location: slotLocation(places, slot), slotUseId: slotOfPiece(slot), ...(g.gameId ? { gameId: g.gameId } : {}),
    };
  };
  const { data, error } = await supabaseAdmin.rpc('league_games_rest_save', {
    p_org: p.orgId, p_season: p.season.id, p_division: p.divisionId,
    p_add: planned.filter(g => !g.gameId).map(row), p_move: planned.filter(g => g.gameId).map(row),
    // S8·GL5: a length changed here is saved with the games it places, in the same write (mig 607).
    p_game_minutes: p.storeMinutes,
  });
  if (error) throw error;
  const r = (data as { refusal: string | null; added: string[]; moved: number }[] | null)?.[0];
  if (r?.refusal) return { refusal: 'changed' };
  return { saved: (r?.added.length ?? 0) + (r?.moved ?? 0) };
}
