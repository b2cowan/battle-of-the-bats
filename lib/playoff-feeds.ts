/**
 * WHO A PLAYOFF RESULT FEEDS, AND WHAT A PLAYED GAME KEEPS (Tournament follow-up A1, owner ruling 2026-12-01).
 *
 * A playoff game's winner and loser move on into the games whose sides read `Winner <code>` / `Loser <code>`. This
 * module answers, for the advancer (`lib/db.ts` `advancePlayoffs`), the score route and the organizer's screens:
 *
 * - `feedSidesOf`: every side a result moves into. Read with the game-order rule's reader (`sourceSide`, trimmed, any
 *   case), so the advancer and the rule see the same bracket (A4: an exact-only match left a mistyped slot behind).
 *   Same division; skipped only when both games carry a bracket id and they differ (split-pool brackets reuse codes).
 * - `playedFeedConflicts`: the PLAYED games (pending, final or forfeit) a result would re-point — a side already holding
 *   a team that the result says should be the other one. These are never rewritten without the organizer's answer:
 *   "keep" (the games stand as played) or "move" (the games were entered under the wrong teams).
 * - `feedMismatches`: played games whose team no longer matches the decided result that feeds them — the organizer's
 *   quiet note ("Played before Semifinal 1 was changed."). Worked out from the games, never stored, so it also
 *   explains the same gap left by a forfeit or a finalize.
 * - `undoWrites`: what undoing a decided result takes back out — its winner and loser from every UNPLAYED game it filled
 *   (owner ruling 2026-12-13, A). A played game keeps who took the field; the quiet note above needs a decided source,
 *   so it says nothing for a played game whose source was undone until that source is scored again.
 *
 * Pure + dependency-free for `node --test`.
 */
import { sourceSide } from './game-order.ts';
import { resolvePlayoffWinner } from './playoff-bracket.ts';

/** A game as this module reads it. */
export interface FeedGame {
  id: string;
  divisionId: string | null;
  bracketId?: string | null;
  bracketCode?: string | null;
  isPlayoff?: boolean | null;
  status?: string | null;
  homeTeamId?: string | null;
  awayTeamId?: string | null;
  homeScore?: number | null;
  awayScore?: number | null;
  homePlaceholder?: string | null;
  awayPlaceholder?: string | null;
}

/** The organizer's answer when a result reaches a played game. */
export type PlayedNextAnswer = 'keep' | 'move';
export const isPlayedNextAnswer = (v: unknown): v is PlayedNextAnswer => v === 'keep' || v === 'move';

/** A game that has started: its teams are who took the field. */
export const isPlayedStatus = (s: string | null | undefined) => s === 'submitted' || s === 'completed' || s === 'forfeit';
/**
 * A round-robin game that no longer holds the round robin open: final, forfeited or cancelled (Tournament follow-up A2,
 * owner ruling 2026-12-01, Ask 2). ONE rule for "is the round robin over?" — the seed fill, the public Overview, the
 * followers' status, the dashboard, the Playoff generator's line. A PENDING score (`submitted`) still waits for approval.
 * Standings and the coin toss keep their own readings (a cancelled game counts nothing; a pending one is a result).
 */
export const isSettledPoolGame = (s: string | null | undefined) => s === 'completed' || s === 'forfeit' || s === 'cancelled';
/** A round-robin game with a result the standings count (final or forfeited). A round robin over with NONE of these was
 *  rained out whole and decided nothing: the seed fill waits for the organizer (A2 review, 2026-12-01). */
export const hasPoolResult = (s: string | null | undefined) => s === 'completed' || s === 'forfeit';
const isFinalStatus = (s: string | null | undefined) => s === 'completed' || s === 'forfeit';

export type FeedSide = { game: FeedGame; side: 'home' | 'away'; kind: 'winner' | 'loser' };

const codeOf = (g: FeedGame) => g.bracketCode?.trim().toUpperCase() || '';
const sameScope = (a: FeedGame, b: FeedGame) =>
  (a.divisionId ?? '') === (b.divisionId ?? '') && !(a.bracketId && b.bracketId && a.bracketId !== b.bracketId);

/** Every side, in these games, that takes this game's winner or loser. */
export function feedSidesOf(source: FeedGame, games: readonly FeedGame[]): FeedSide[] {
  const code = codeOf(source);
  if (!source.isPlayoff || !code) return [];
  const out: FeedSide[] = [];
  for (const g of games) {
    if (g.id === source.id || !g.isPlayoff || !sameScope(source, g)) continue;
    for (const side of ['home', 'away'] as const) {
      const ref = sourceSide(side === 'home' ? g.homePlaceholder : g.awayPlaceholder);
      if (ref && ref.code === code) out.push({ game: g, side, kind: ref.kind });
    }
  }
  return out;
}

/** The winner and loser a decided game sends on; null while it is undecided, tied, or missing a team. */
export function feedOutcome(source: FeedGame): { winner: string; loser: string } | null {
  if (!isFinalStatus(source.status) || !source.homeTeamId || !source.awayTeamId) return null;
  const r = resolvePlayoffWinner({
    homeTeamId: source.homeTeamId,
    awayTeamId: source.awayTeamId,
    homeScore: source.homeScore,
    awayScore: source.awayScore,
    status: source.status ?? undefined,
  });
  return r.tie ? null : { winner: r.winner, loser: r.loser };
}

export const sideTeam = (g: FeedGame, side: 'home' | 'away') => (side === 'home' ? g.homeTeamId : g.awayTeamId) ?? null;

/** One game's team writes after a result: the sides that change, and whether the game had been played. */
export type FeedWrite = { game: FeedGame; homeTeamId?: string; awayTeamId?: string; played: boolean };

/**
 * The advancer's writes for a decided result (winner and loser given): every fed side that holds a different team.
 * A PLAYED game holding a team keeps it — its teams are who took the field — unless the organizer answered "move"
 * (the games were entered under the wrong teams). A played side still empty is filled. Unplayed games always follow.
 */
export function feedWrites(
  source: FeedGame,
  games: readonly FeedGame[],
  winner: string,
  loser: string,
  answer?: PlayedNextAnswer,
): FeedWrite[] {
  const byGame = new Map<string, FeedWrite>();
  for (const f of feedSidesOf(source, games)) {
    const expected = f.kind === 'winner' ? winner : loser;
    const current = sideTeam(f.game, f.side);
    // A source missing a team has no one to send on: never clear or fill a side with nothing.
    if (!expected || current === expected) continue;
    const played = isPlayedStatus(f.game.status);
    if (current && played && answer !== 'move') continue;
    const w = byGame.get(f.game.id) ?? { game: f.game, played };
    if (f.side === 'home') w.homeTeamId = expected; else w.awayTeamId = expected;
    byGame.set(f.game.id, w);
  }
  return [...byGame.values()];
}

export type PlayedConflict = FeedSide & { current: string; expected: string };

/**
 * Every played game a "move" answer would change, side by side, in the order the advancer reaches them: the games this
 * result feeds, then — because a moved final game sends ITS result on — the played games after those (the change
 * carries through every later played game the team reached). A played side still empty is filled, not asked. This is
 * exactly what the advancer writes under "move", so the question lists everything the answer touches.
 */
export function playedFeedConflicts(source: FeedGame, games: readonly FeedGame[]): PlayedConflict[] {
  const byId = new Map(games.map(g => [g.id, { ...g }]));
  byId.set(source.id, { ...source });
  const out: PlayedConflict[] = [];
  const visited = new Set<string>();
  const step = (src: FeedGame) => {
    if (visited.has(src.id)) return; // a malformed bracket that feeds itself never loops
    visited.add(src.id);
    const outcome = feedOutcome(src);
    if (!outcome) return;
    const moved: string[] = [];
    for (const f of feedSidesOf(src, [...byId.values()])) {
      if (!isPlayedStatus(f.game.status)) continue;
      const expected = f.kind === 'winner' ? outcome.winner : outcome.loser;
      const current = sideTeam(f.game, f.side);
      if (!current || current === expected) continue;
      out.push({ ...f, game: { ...f.game }, current, expected });
      const g = byId.get(f.game.id)!;
      if (f.side === 'home') g.homeTeamId = expected; else g.awayTeamId = expected;
      if (!moved.includes(g.id)) moved.push(g.id);
    }
    for (const id of moved) step(byId.get(id)!);
  };
  step(byId.get(source.id)!);
  return out;
}

/** Whether two results send the same teams on (both decided, same winner and loser). */
export function sameOutcome(a: FeedGame, b: FeedGame): boolean {
  const x = feedOutcome(a);
  const y = feedOutcome(b);
  return !!x && !!y && x.winner === y.winner && x.loser === y.loser;
}

/**
 * Played games whose team no longer matches the decided result that feeds it: each game id → the games that fed the
 * mismatched sides. A side whose code could mean more than one game (no bracket ids in a several-bracket division) is
 * left alone rather than guessed.
 */
export function feedMismatches(games: readonly FeedGame[]): Map<string, FeedGame[]> {
  const byCode = new Map<string, FeedGame[]>();
  for (const g of games) {
    const code = codeOf(g);
    if (!g.isPlayoff || !code) continue;
    const list = byCode.get(code);
    if (list) list.push(g); else byCode.set(code, [g]);
  }
  const out = new Map<string, FeedGame[]>();
  for (const y of games) {
    if (!y.isPlayoff || !isPlayedStatus(y.status)) continue;
    for (const side of ['home', 'away'] as const) {
      const ref = sourceSide(side === 'home' ? y.homePlaceholder : y.awayPlaceholder);
      if (!ref) continue;
      const candidates = (byCode.get(ref.code) ?? []).filter(x => x.id !== y.id && sameScope(x, y));
      if (candidates.length !== 1) continue;
      const x = candidates[0];
      const outcome = feedOutcome(x);
      const current = sideTeam(y, side);
      if (!outcome || !current) continue;
      const expected = ref.kind === 'winner' ? outcome.winner : outcome.loser;
      if (current === expected) continue;
      const list = out.get(y.id);
      if (!list) out.set(y.id, [x]);
      else if (!list.some(s => s.id === x.id)) list.push(x);
    }
  }
  return out;
}

/** One game's sides to empty when the result that filled them is undone: each side names the team it must still hold. */
export type FeedClear = { game: FeedGame; home?: string; away?: string };

/**
 * What undoing a decided result takes back out (Hosting dropped-sends Phase 4, owner ruling 2026-12-13, A): every side
 * this result filled that has NOT been played — still holding the very team the result sent — is emptied, back to its
 * "Winner SF1" placeholder. A PLAYED game keeps the teams who took the field, the 2026-12-01 rule (A1): an undo never
 * rewrites a played game. A side holding some other team was not filled by this result and is left alone. `source` is
 * the game AS IT WAS before the undo; an undecided or tied result sent no one, so it takes nothing back. A second Grand
 * Final the first one called off is left as it is (re-scoring the Grand Final decides it again).
 */
export function undoWrites(source: FeedGame, games: readonly FeedGame[]): FeedClear[] {
  const outcome = feedOutcome(source);
  if (!outcome) return [];
  const byGame = new Map<string, FeedClear>();
  for (const f of feedSidesOf(source, games)) {
    if (isPlayedStatus(f.game.status)) continue;
    const sent = f.kind === 'winner' ? outcome.winner : outcome.loser;
    if (sideTeam(f.game, f.side) !== sent) continue;
    const c = byGame.get(f.game.id) ?? { game: f.game };
    c[f.side] = sent;
    byGame.set(f.game.id, c);
  }
  return [...byGame.values()];
}
