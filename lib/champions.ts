/**
 * lib/champions.ts
 * Shared champion derivation for fan-facing surfaces (J6-052/J6-025). A division's
 * champion is the winner of its decided bracket final — grand-final reset (GF2) >
 * grand final (GF) > single-elim/placement final (FIN), in that priority. Mirrors
 * the logic the OG image already uses so every surface agrees on who won.
 *
 * TIER-AWARE: a division can carry multiple brackets (tiers — e.g. Tier 1 championship +
 * Tier 2 consolation — or per-pool brackets), which share final codes. `groupGamesByBracketId`
 * orders those groups top-tier-first (Tier 1 < Tier 2, Gold < Silver), so the *division*
 * champion is the TOP tier's final winner — never an arbitrary lower-tier/consolation final.
 */
// Relative (not '@/lib/…') so the unit suite can load the champions rule through lib/event-recap.ts.
import type { Division } from './types';
import { groupGamesByBracketId } from './playoff-bracket';
import { isPlayedStatus } from './playoff-feeds.ts';
import { FACT_LABELS, capFactList, factLine, factRow, noticeFacts, type NoticeFacts } from './notification-facts';
import { joinWithAnd } from './utils';

export interface ChampionInfo {
  division: string;
  champion: string;
  runnerUp: string | null;
}

/** Up to this many champions, the one line names each with its division; past it, the line counts them (owner 2026-11-15). */
export const NAMED_CHAMPIONS = 3;

/**
 * "Champions crowned", to the tournament's staff — the kind's ONE words entry (Notifications read at a glance, Stage 3; owner
 * ruling 2026-11-15). The body is the one line the list rows, push and email read: up to three champions each named with its
 * division ("Ridge 12U won U12, Hawks 13U won U13 and Stars 15U won U15."), more than three counted, so a ten-division
 * tournament's push stays one line. Opened: one line per champion under Champions, "U12 · **Ridge 12U**". With no champion
 * found the body is unchanged and there are no rows. The fans' push (`notifyFansForChampions`) is a separate message. [marketing]
 */
export function championsNotice(champs: readonly ChampionInfo[]): { body: string; facts?: NoticeFacts } {
  if (!champs.length) return { body: 'The playoffs are complete — see the final results.' };
  return {
    body: champs.length <= NAMED_CHAMPIONS
      ? `${joinWithAnd(champs.map(c => `${c.champion} won ${c.division}`))}.`
      : `${champs.length} divisions have their champions — see the final results.`,
    facts: noticeFacts([
      factRow(FACT_LABELS.champions, null, {
        list: capFactList(champs.map(c => factLine(c.division, c.champion)), { one: 'champion', many: 'champions' }, n => `and ${n} more on the final results`),
      }),
    ]),
  };
}

/** A per-tier champion row — one per decided bracket group within a division. Used by the
 *  /champions recap page, which lists every tier's winner (Tier 1 headlined as THE champion,
 *  lower tiers shown as crowned tier winners beneath). */
export interface TierChampion {
  division: string;
  /** Tier/bracket-group name (e.g. "Tier 1", "Gold"); null when the division has a single bracket. */
  tierLabel: string | null;
  /** True for the top tier (the overall division championship). */
  isTopTier: boolean;
  champion: string;
  runnerUp: string | null;
  championScore: number | null;
  runnerUpScore: number | null;
  /** The final was decided by forfeit: its score is the forfeit's, not a game's, so the card says "by forfeit". */
  byForfeit: boolean;
  /** Where the row came from, so a sealed record keeps it as it is (Stage 8 follow-ups A, mig 618's `champions`). */
  divisionId: string;
  bracketId: string | null;
  championTeamId: string;
}

/** Why a division or tier has no champion (the seal window names it; ruling A2: sealing is still allowed). */
export type ChampionGap = 'tied' | 'unapproved' | 'unplayed' | 'withdrawn' | 'no_playoffs';

/** One division's tier, with its champion or the reason it has none. A division with no playoff game is one row. */
export interface BracketVerdict {
  divisionId: string;
  division: string;
  tierLabel: string | null;
  isTopTier: boolean;
  champion: TierChampion | null;
  gap: ChampionGap | null;
}

/**
 * The minimal game shape champion derivation reads. `Game` is a structural superset,
 * so camelCase callers pass `Game[]` unchanged — and snake-case admin API rows can be
 * mapped to this WITHOUT constructing a full `Game`, so the tournament dashboard and
 * post-event summary share this one tier-aware source of truth instead of drifting
 * naive `bracket_code === 'FIN'` copies (which crown a lower tier's consolation final).
 */
export interface ChampionGameInput {
  isPlayoff?: boolean | null;
  divisionId?: string | null;
  bracketId?: string | null;
  bracketLabel?: string | null;
  bracketCode?: string | null;
  status?: string | null;
  homeScore?: number | null;
  awayScore?: number | null;
  homeTeamId?: string | null;
  awayTeamId?: string | null;
}

/** A database `games` row as the rule reads it (every server reader of raw rows maps through here). */
export function championGameFromRow(r: Record<string, unknown>): ChampionGameInput {
  return {
    isPlayoff: r.is_playoff === true,
    divisionId: (r.division_id as string | null) ?? null,
    bracketId: (r.bracket_id as string | null) ?? null,
    bracketLabel: (r.bracket_label as string | null) ?? null,
    bracketCode: (r.bracket_code as string | null) ?? null,
    status: (r.status as string | null) ?? null,
    homeScore: (r.home_score as number | null) ?? null,
    awayScore: (r.away_score as number | null) ?? null,
    homeTeamId: (r.home_team_id as string | null) ?? null,
    awayTeamId: (r.away_team_id as string | null) ?? null,
  };
}

/** A bracket final is "decided" once it's scored with a clear winner and both sides
 *  filled. Includes 'forfeit' — a forfeited final records scores (winner FORFEIT_SCORE,
 *  loser 0) and is terminal, so finalizing a forfeit must not drop the champion. */
export function isDecided(g?: ChampionGameInput): boolean {
  return !!g
    && isPlayedStatus(g.status)
    && g.homeScore != null && g.awayScore != null && g.homeScore !== g.awayScore
    && !!g.homeTeamId && !!g.awayTeamId;
}

const FINAL_CODES = ['GF2', 'GF', 'FIN'] as const;
const codeOf = (g: ChampionGameInput) => (g.bracketCode ?? '').toUpperCase();

/** The group's DECIDING final: the highest of GF2 → GF → FIN that is there and not cancelled. A grand final reset (GF2)
 *  is cancelled when it isn't needed; while it is there, it decides — the grand final before it does not (/review
 *  2026-12-08: a reset still to play, or unapproved, must never let the first grand final's winner be sealed). */
function decidingFinalOfGroup<T extends ChampionGameInput>(groupGames: T[]): T | undefined {
  for (const code of FINAL_CODES) {
    const g = groupGames.find(x => codeOf(x) === code && x.status !== 'cancelled');
    if (g) return g;
  }
  return undefined;
}

/** The deciding final, when it has decided, or undefined. `approvedOnly` (sealing): a score still waiting for approval
 *  decides nothing. */
function decidedFinalOfGroup<T extends ChampionGameInput>(groupGames: T[], approvedOnly = false): T | undefined {
  const g = decidingFinalOfGroup(groupGames);
  return g && isDecided(g) && !(approvedOnly && g.status === 'submitted') ? g : undefined;
}

/** Why a group whose deciding final has not decided has no champion. */
function gapOfGroup(final: ChampionGameInput, approvedOnly: boolean): ChampionGap {
  if (approvedOnly && final.status === 'submitted') return 'unapproved';
  if (isPlayedStatus(final.status) && final.homeScore != null && final.homeScore === final.awayScore) return 'tied';
  return 'unplayed';
}

/** The decided championship final for a division — the TOP tier's final (tier-aware).
 *  Tiered/per-pool brackets share final codes, so we group by bracket and read the
 *  first (top) group; returns undefined if the top tier's final isn't decided yet. */
export function decidedFinalFor<T extends ChampionGameInput>(games: T[], divisionId: string): T | undefined {
  const pg = games.filter(g => g.isPlayoff && g.divisionId === divisionId);
  if (pg.length === 0) return undefined;
  const groups = groupGamesByBracketId(pg);
  return groups.length > 0 ? decidedFinalOfGroup(groups[0].games) : undefined;
}

/** Derive champions per division from decided TOP-tier bracket finals. Divisions without a
 *  decided top-tier final are omitted. `teams` only needs id + name. The top tiers of the one rule. */
export function deriveChampions(
  games: ChampionGameInput[],
  teams: Array<{ id: string; name: string }>,
  divisions: Array<Pick<Division, 'id' | 'name'>>,
): ChampionInfo[] {
  return deriveTierChampions(games, teams, divisions)
    .filter(c => c.isTopTier)
    .map(c => ({ division: c.division, champion: c.champion, runnerUp: c.runnerUp }));
}

/**
 * THE ONE RULE FOR WHO WON, per division and tier, with the reason when nobody did (Stage 8 follow-ups A; rulings A1, A2).
 * Every bracket group of every division is a row, top tier first; a division with no playoff game is one row with
 * `no_playoffs`. A grand final counts (GF2 → GF → FIN), a tied final crowns nobody, a forfeit counts and says so.
 * `approvedOnly` is sealing's: an unapproved score decides nothing (the live pages reach the same answer through their
 * gate, which waits for every playoff game to be final). `deriveTierChampions` is this list's champions: no second rule.
 */
export function bracketVerdicts(
  games: ChampionGameInput[],
  teams: Array<{ id: string; name: string }>,
  divisions: Array<Pick<Division, 'id' | 'name'>>,
  options: { approvedOnly?: boolean } = {},
): BracketVerdict[] {
  const approvedOnly = options.approvedOnly === true;
  const names = new Map(teams.map(t => [t.id, t.name]));
  const teamName = (id?: string | null) => (id ? names.get(id) ?? null : null);
  const playoffsBy = new Map<string, ChampionGameInput[]>();
  for (const g of games) {
    if (!g.isPlayoff || !g.divisionId) continue;
    const list = playoffsBy.get(g.divisionId);
    if (list) list.push(g); else playoffsBy.set(g.divisionId, [g]);
  }
  const out: BracketVerdict[] = [];
  for (const div of divisions) {
    const pg = playoffsBy.get(div.id) ?? [];
    if (pg.length === 0) {
      out.push({ divisionId: div.id, division: div.name, tierLabel: null, isTopTier: true, champion: null, gap: 'no_playoffs' });
      continue;
    }
    const groups = groupGamesByBracketId(pg);
    const multi = groups.length > 1;
    const before = out.length;
    groups.forEach((grp, i) => {
      const tierLabel = multi ? (grp.label ?? `Bracket ${i + 1}`) : null;
      const row = { divisionId: div.id, division: div.name, tierLabel, isTopTier: i === 0 };
      const deciding = decidingFinalOfGroup(grp.games);
      // A group with no final at all (a placement round) crowns no one and is no gap to name.
      if (!deciding) return;
      const finalG = decidedFinalOfGroup(grp.games, approvedOnly);
      if (!finalG) { out.push({ ...row, champion: null, gap: gapOfGroup(deciding, approvedOnly) }); return; }
      const homeWon = (finalG.homeScore ?? 0) > (finalG.awayScore ?? 0);
      const champId = homeWon ? finalG.homeTeamId : finalG.awayTeamId;
      const loserId = homeWon ? finalG.awayTeamId : finalG.homeTeamId;
      const champion = teamName(champId);
      if (!champion || !champId) { out.push({ ...row, champion: null, gap: 'withdrawn' }); return; }
      out.push({
        ...row,
        gap: null,
        champion: {
          division: div.name,
          tierLabel,
          isTopTier: i === 0,
          champion,
          runnerUp: teamName(loserId),
          championScore: homeWon ? (finalG.homeScore ?? null) : (finalG.awayScore ?? null),
          runnerUpScore: homeWon ? (finalG.awayScore ?? null) : (finalG.homeScore ?? null),
          byForfeit: finalG.status === 'forfeit',
          divisionId: div.id,
          bracketId: finalG.bracketId ?? null,
          championTeamId: champId,
        },
      });
    });
    // Playoff games but no final in any group yet: the division's final has not been played.
    if (out.length === before) {
      out.push({ divisionId: div.id, division: div.name, tierLabel: null, isTopTier: true, champion: null, gap: 'unplayed' });
    }
  }
  return out;
}

/** Derive a winner for EVERY decided bracket tier/group across all divisions, ordered
 *  division-then-top-tier-first. Used by the /champions recap page to celebrate each tier
 *  (Tier 1 flagged `isTopTier` as THE champion). A single-bracket division yields one row
 *  with `tierLabel: null`. The champions of `bracketVerdicts`, the one rule. */
export function deriveTierChampions(
  games: ChampionGameInput[],
  teams: Array<{ id: string; name: string }>,
  divisions: Array<Pick<Division, 'id' | 'name'>>,
): TierChampion[] {
  return bracketVerdicts(games, teams, divisions).flatMap(v => (v.champion ? [v.champion] : []));
}

/** Fan-facing badge label for a tier-champion row. Shared by the /champions recap page
 *  and the completed-home champion banner so tier wording can never drift between the two.
 *  Top tier reads "{Tier} · Champion" (or just "Champion" when the division has one bracket);
 *  a lower tier reads "{Tier} Champion" (it medalled — its own bracket winner). */
export function tierBadgeLabel(tierLabel: string | null, isTopTier: boolean): string {
  if (isTopTier) return tierLabel ? `${tierLabel} · Champion` : 'Champion';
  return tierLabel ? `${tierLabel} Champion` : 'Champion';
}

/**
 * True once the WHOLE tournament's playoffs are complete: it has ≥1 playoff game, every
 * playoff game is terminal (`completed`/`forfeit`/`cancelled` — no `scheduled`/`submitted`
 * game still pending), and at least one division has a decided championship final. This is
 * the live signal (independent of any manual "completed" status flag) that drives the home
 * Champions hero takeover, the /champions recap page, and the one-time "Champions crowned"
 * announcement. The double-elim if-necessary reset (GF2) auto-cancels when unneeded, so it
 * never blocks completion; a tie-stalled elimination game stays `scheduled` and correctly does.
 */
export function isTournamentPlayoffsComplete(games: ChampionGameInput[], divisions: Array<Pick<Division, 'id'>>): boolean {
  const playoffGames = games.filter(g => g.isPlayoff);
  if (playoffGames.length === 0) return false;
  const allTerminal = playoffGames.every(
    g => g.status === 'completed' || g.status === 'forfeit' || g.status === 'cancelled',
  );
  if (!allTerminal) return false;
  return divisions.some(d => decidedFinalFor(games, d.id) != null);
}
