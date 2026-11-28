/**
 * league-generate-drafts.ts — GENERATE GAMES' DRAFTS (Scheduling, end to end, Stage 3: ruling 4 and asks S3·1, S3·2 and S3·9 of
 * 2026-11-27; drawing docs/projects/active/SCHEDULING_STAGE3_DRAWINGS.html tabs 3 and 5). Client-safe, pure.
 *
 * ⚖ ONE SCORE. A draft is scored by Schedule health (lib/league-schedule-health.ts) on its unsaved games, the division's
 * practices and the season's rules with the draft's games each as the division's plan (S3·3: the save makes it so), so the
 * number on a card is the number the Schedule tab shows once it is saved. The server ranks with it; the window reads the
 * same function on the same games for the card's lines and By team (lib/league-team-facts.ts, built to take unsaved games).
 * ⚖ THREE THAT DIFFER (S3·1): the best scores first, one per arrangement; among equal scores, a draft that opens with a game
 * no draft before it opens with comes first, so three cards at 100 still read as three schedules. "Three more drafts" is
 * the next three of the same order.
 */
import {
  healthPlaceKey, leagueIssueWords, type LeagueHealthGame, type LeagueHealthIssue, type LeagueHealthRules, type LeagueScheduleHealth,
} from './league-schedule-health.ts';
import type { LeagueDivisionFacts } from './league-team-facts.ts';
import { GENERATE_WORDS as W, type DraftGame, type GamePlan, type PlanSummary } from './league-game-generator.ts';
import { orgDayKey, utcToZonedInputs } from './timezone.ts';
import { dayWords } from './calendar-recipe.ts';
import { formatTime } from './utils.ts';

/** How many arrangements are tried for a new season's drafts, and for the rest of one. */
export const DRAFT_TRIES = 48;
export const REST_TRIES = 24;
/** Drafts a page shows. */
export const DRAFTS_A_PAGE = 3;

/** The rules a draft is scored by: the season's, with its games each as the division's plan (S3·3). */
export const draftRules = (rules: LeagueHealthRules, divisionId: string, gamesEach: number | null): LeagueHealthRules =>
  (gamesEach == null ? rules : { ...rules, gamesPerTeam: { ...rules.gamesPerTeam, [divisionId]: gamesEach } });

/** A draft's games as Schedule health reads a game (`draft-{i}`, or the game it moves). */
export function draftHealthGames(divisionId: string, games: readonly DraftGame[]): LeagueHealthGame[] {
  return games.map((g, i) => ({
    id: g.gameId ?? `draft-${i}`, divisionId, homeTeamId: g.homeTeamId, awayTeamId: g.awayTeamId,
    scheduledAt: g.scheduledAt, endsAt: g.endsAt, status: 'scheduled',
    venueId: g.venueId, facilityId: g.facilityId, ...(g.sectionMask ? { sectionMask: g.sectionMask } : {}), location: null,
  }));
}

/** Generate the rest's season after a draft: the division's games with the moved ones on their new slots and the new ones added. */
export function seasonAfter(divisionId: string, existing: readonly LeagueHealthGame[], draft: readonly DraftGame[]): LeagueHealthGame[] {
  const moved = new Map(draft.filter(g => g.gameId).map(g => [g.gameId!, g]));
  const kept = existing.map(g => {
    const m = moved.get(g.id);
    return m ? { ...g, scheduledAt: m.scheduledAt, endsAt: m.endsAt, status: 'scheduled', venueId: m.venueId, facilityId: m.facilityId, sectionMask: m.sectionMask ?? 0, location: null } : g;
  });
  return [...kept, ...draftHealthGames(divisionId, draft.filter(g => !g.gameId))];
}

/** One scored try: its key, what it is, its score and the game it opens with. */
export interface ScoredTry { seed: number; fingerprint: string; score: number; opening: string }

/** The drafts in the order the cards show them (the header's "three that differ"). */
export function rankDrafts<T extends ScoredTry>(tries: readonly T[]): T[] {
  const unique = new Map<string, T>();
  for (const t of [...tries].sort((a, b) => b.score - a.score || a.seed - b.seed)) if (!unique.has(t.fingerprint)) unique.set(t.fingerprint, t);
  const left = [...unique.values()];
  const out: T[] = [];
  const opened = new Set<string>();
  while (left.length) {
    const top = left[0].score;
    const fresh = left.findIndex(t => t.score === top && !opened.has(t.opening));
    const [pick] = left.splice(fresh >= 0 ? fresh : 0, 1);
    opened.add(pick.opening);
    out.push(pick);
  }
  return out;
}

/** The game a plan opens with: its first by time, as "home|away". */
export const openingOf = (games: readonly Pick<GamePlan['games'][number], 'homeTeamId' | 'awayTeamId'>[]) =>
  (games[0] ? `${games[0].homeTeamId}|${games[0].awayTeamId}` : '');

/** One of a card's lines: ticked, amber, or its own (no mark). */
export interface CardLine { text: string; tone: 'good' | 'amber' | 'own' }

/** A sentence as a card line says it: no full stop. */
export const noStop = (s: string) => s.replace(/\.$/, '');

/** Each team's games at each key (a clock or a place), for the fewest and most a team gets of the rarest key. */
function rarest<G>(games: readonly G[], teamIds: readonly string[], keyOf: (g: G) => string, teamsOf: (g: G) => string[]) {
  const total = new Map<string, number>();
  const per = new Map<string, number>();
  for (const g of games) {
    const k = keyOf(g);
    total.set(k, (total.get(k) ?? 0) + 1);
    for (const t of teamsOf(g)) per.set(`${k}\u0000${t}`, (per.get(`${k}\u0000${t}`) ?? 0) + 1);
  }
  if (total.size < 2) return null;
  const key = [...total].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))[0][0];
  const counts = teamIds.map(t => per.get(`${key}\u0000${t}`) ?? 0);
  return { key, min: Math.min(...counts), max: Math.max(...counts) };
}

/**
 * A new season's card (the drawing's tab 3): games each, home, the rarest start time, the rarest place, how often teams meet —
 * each ticked, or amber in Schedule health's own words where the draft falls short — then the draft's own warnings, and, when
 * every card shown reaches 100, the game it opens with (`own`).
 */
export function draftCardLines(p: {
  divisionId: string;
  games: readonly DraftGame[];
  health: LeagueScheduleHealth;
  facts: LeagueDivisionFacts | null;
  plan: PlanSummary;
  team: (id: string) => string;
  /** A place said ("Diamond 2"), for the issue lines. */
  place: (venueId: string, facilityId: string | null, sectionMask?: number) => string;
  ownLine: boolean;
}): CardLine[] {
  const ctx = { team: p.team, label: () => '', place: p.place, division: () => '' };
  const issues = p.health.issues.filter(i => !('divisionId' in i) || i.divisionId === p.divisionId);
  const amber = (i: LeagueHealthIssue): CardLine => ({ text: noStop(leagueIssueWords(i, ctx).text), tone: 'amber' });
  const of = (kind: LeagueHealthIssue['kind']) => issues.filter(i => i.kind === kind);
  const ids = p.facts?.teams.map(t => t.teamId) ?? [];
  const out: CardLine[] = [];

  out.push(...(of('short').length ? of('short').map(amber) : [{ text: W.plays(p.plan.gamesEach, p.plan.oneAWeek), tone: 'good' as const }]));
  if (of('home_away').length) out.push(...of('home_away').map(amber));
  else if (p.facts) {
    const homes = p.facts.teams.map(t => t.home);
    out.push({ text: W.atHome(Math.min(...homes), Math.max(...homes)), tone: 'good' });
  }
  const teamsOf = (g: DraftGame) => [g.homeTeamId, g.awayTeamId];
  const time = rarest(p.games, ids, g => utcToZonedInputs(g.scheduledAt).time, teamsOf);
  if (of('times_uneven').length) out.push(...of('times_uneven').map(amber));
  else if (time) out.push({ text: W.atTime(time.min, time.max, formatTime(time.key)), tone: 'good' });
  const placeName = new Map(draftHealthGames(p.divisionId, p.games).map((g, i) => [healthPlaceKey(g), p.games[i].place]));
  const where = rarest(draftHealthGames(p.divisionId, p.games), ids, healthPlaceKey, g => [g.homeTeamId, g.awayTeamId]);
  if (of('places_uneven').length) out.push(...of('places_uneven').map(amber));
  else if (where) out.push({ text: W.onPlace(where.min, where.max, placeName.get(where.key) ?? ''), tone: 'good' });
  if (p.facts) {
    const meet = p.facts.teams.flatMap(t => Object.values(t.meetings));
    const min = Math.min(...meet), max = Math.max(...meet);
    out.push(min === 0
      ? { text: noStop(W.opponents(`${Math.min(...p.facts.teams.map(t => t.opponents.met))}`, p.facts.teams[0]?.opponents.of ?? 0)), tone: 'good' }
      : { text: W.meetsLine(min, max), tone: 'good' });
  }
  for (const kind of ['clash', 'twice_in_a_day', 'byes_back_to_back'] as const) out.push(...of(kind).map(amber));
  if (p.ownLine && p.games[0]) out.push({ text: W.opens(p.team(p.games[0].homeTeamId), p.team(p.games[0].awayTeamId)), tone: 'own' });
  return out;
}

/**
 * The rest's card (tab 5): every team back on its plan (or amber where not), each game where it goes when there are three or
 * fewer, then what it leaves open (its own).
 */
export function restCardLines(p: {
  divisionId: string;
  games: readonly DraftGame[];
  health: LeagueScheduleHealth;
  plan: number;
  openLeft: number;
  team: (id: string) => string;
  place: (venueId: string, facilityId: string | null, sectionMask?: number) => string;
}): CardLine[] {
  const ctx = { team: p.team, label: () => '', place: p.place, division: () => '' };
  const issues = p.health.issues.filter(i => !('divisionId' in i) || i.divisionId === p.divisionId);
  const short = issues.filter(i => i.kind === 'short');
  const out: CardLine[] = short.length
    ? short.map(i => ({ text: noStop(leagueIssueWords(i, ctx).text), tone: 'amber' as const }))
    : [{ text: W.hasAgain(p.plan), tone: 'good' }];
  if (p.games.length <= 3) {
    for (const g of p.games) {
      out.push({
        text: W.gameAt(`${p.team(g.homeTeamId)} vs ${p.team(g.awayTeamId)}`, dayWords(orgDayKey(g.scheduledAt)),
          formatTime(utcToZonedInputs(g.scheduledAt).time), g.place),
        tone: 'good',
      });
    }
  }
  for (const i of issues) if (['clash', 'twice_in_a_day', 'times_uneven', 'places_uneven'].includes(i.kind)) out.push({ text: noStop(leagueIssueWords(i, ctx).text), tone: 'amber' });
  out.push({ text: W.leaves(p.openLeft), tone: 'own' });
  return out;
}
