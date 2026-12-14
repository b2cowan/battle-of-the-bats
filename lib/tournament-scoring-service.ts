import { getGames, undoGameResult, updateGame as updateGameRecord } from './db';
import { playedFeedConflicts, sameOutcome, type PlayedNextAnswer } from './playoff-feeds';
import { getEffectiveScoreFinalization } from './tournament-score-policy';
import { notifyFansForGame } from './fan-notify';
import { announceChampionsIfComplete } from './champions-notify';
import { announcePlayoffsSetForGame } from './playoffs-set';
import type { Game, GameStatus, OrgRole, ScoreSubmissionSource } from './types';
import { supabaseAdmin } from './supabase-admin';
import { scoreHeldForReview } from './volunteer-jobs';

export type TournamentScoreGame = {
  tournamentId: string;
  status: GameStatus;
  homeTeamId?: string | null;
  awayTeamId?: string | null;
  /** How the current result was entered; 'forfeit' marks a (possibly pending) forfeit. */
  scoreSubmissionSource?: ScoreSubmissionSource | null;
};

export type ScoreActor = {
  userId: string;
  email?: string | null;
  role: OrgRole;
  orgRequireScoreFinalization?: boolean;
};

type SubmitScoreInput = {
  gameId: string;
  game?: TournamentScoreGame;
  homeScore: unknown;
  awayScore: unknown;
  actor: ScoreActor;
  source: Exclude<ScoreSubmissionSource, 'system' | 'forfeit'>;
  allowFinalizedEdit?: boolean;
  /**
   * A1 (owner 2026-12-01): when this result would re-point a game already played, refuse with the played games
   * (`PlayedNextRefusal`) unless `playedNext` carries the organizer's answer. Only the organizer's score editor asks;
   * every other caller leaves played games as played (the advancer's default).
   */
  askAboutPlayedNext?: boolean;
  playedNext?: PlayedNextAnswer;
  /** The played games the organizer was shown when they answered; a "move" whose games differ now is asked again. */
  playedNextIds?: string[];
};

/** A played game the save would change, as the editor shows it. */
export type PlayedNextGame = {
  id: string;
  bracketCode: string | null;
  homeTeamId: string | null;
  awayTeamId: string | null;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
  /** The side this result reaches, the team it holds and the team the result says. */
  side: 'home' | 'away';
  kind: 'winner' | 'loser';
  current: string;
  expected: string;
};

type SubmitForfeitInput = {
  gameId: string;
  game?: TournamentScoreGame;
  /** The team that showed up and advances. */
  winningSide: 'home' | 'away';
  actor: ScoreActor;
};

/** Nominal forfeit margin — cosmetic only; RF/RA/RD exclude forfeits in tie-breakers. */
const FORFEIT_SCORE = 1;

type StatusCode = 400 | 404 | 409 | 500;

type UpdateGameForScoring = (
  id: string,
  game: Partial<Game>,
  options?: { admin?: boolean; playedNext?: PlayedNextAnswer },
) => Promise<void>;

export type TournamentScoringServiceDependencies = {
  loadGame: (gameId: string) => Promise<TournamentScoreGame>;
  updateGame: UpdateGameForScoring;
  getEffectiveScoreFinalization: (
    tournamentId: string,
    orgRequireScoreFinalization: boolean,
  ) => Promise<boolean>;
  now?: () => string;
  /**
   * Side-effect hook run after a score is persisted. The production singleton wires it to the fan push fan-out
   * (lib/fan-notify), "Champions crowned" and "Playoffs are set". Optional so unit tests can construct the service
   * without triggering real notifications.
   *
   * AWAITED, never fire-and-forget: our host (Amplify) has no waitUntil, so work still running when the reply goes is
   * frozen and lost (proven on staging 2026-12-12: a score save sent no alert at all). `afterScore` waits for it and
   * swallows a failure, so a send can never fail a save.
   */
  onScored?: (gameId: string, status: GameStatus) => Promise<void> | void;
  /**
   * Undo a result and take back what it sent on: runs `writeUndo` (the score reset), then empties the unplayed games
   * the result had filled (owner ruling 2026-12-13, A; lib/db.ts `undoGameResult`). Optional so tests can leave it out,
   * in which case only the score is reset.
   */
  undoResult?: (gameId: string, writeUndo: () => Promise<void>) => Promise<void>;
  /** The played games a result (these scores, this status) would re-point (A1). Optional so tests can leave it out. */
  findPlayedNext?: (gameId: string, result: { homeScore: number; awayScore: number; status: GameStatus }) => Promise<PlayedNextGame[]>;
};

export class TournamentScoringError extends Error {
  status: StatusCode;
  /** The played games the editor asks about (A1); present only on that refusal. */
  playedNext?: PlayedNextGame[];

  constructor(message: string, status: StatusCode, playedNext?: PlayedNextGame[]) {
    super(message);
    this.name = 'TournamentScoringError';
    this.status = status;
    this.playedNext = playedNext;
  }
}

/** The refusal's sentence, for a caller that shows it as text rather than asking. */
export const PLAYED_NEXT_REFUSAL = 'A game after this one has already been played. Choose who played it, then save again.';
/** A "move" answered about games that have changed since: asked again with the games as they are now. */
export const PLAYED_NEXT_CHANGED = 'The games after this one changed while you were choosing. Check them, then save again.';

async function findPlayedNextInDb(
  gameId: string,
  result: { homeScore: number; awayScore: number; status: GameStatus },
): Promise<PlayedNextGame[]> {
  const { data: row, error } = await supabaseAdmin
    .from('games').select('tournament_id, is_playoff, bracket_code').eq('id', gameId).maybeSingle();
  if (error) throw new TournamentScoringError(error.message, 500);
  // A pool game, or a playoff game with no code, feeds nothing: no second read.
  if (!row || !row.is_playoff || !row.bracket_code) return [];
  const games = await getGames(row.tournament_id as string, { admin: true });
  const source = games.find(g => g.id === gameId);
  if (!source) return [];
  const next = { ...source, ...result };
  // The same winner as the result already saved (a margin fix, or a re-save after "keep"): nothing new to ask.
  if (sameOutcome(source, next)) return [];
  const conflicts = playedFeedConflicts(next, games);
  return conflicts.map(c => ({
    id: c.game.id,
    bracketCode: c.game.bracketCode ?? null,
    homeTeamId: c.game.homeTeamId ?? null,
    awayTeamId: c.game.awayTeamId ?? null,
    homeScore: c.game.homeScore ?? null,
    awayScore: c.game.awayScore ?? null,
    status: c.game.status ?? 'scheduled',
    side: c.side,
    kind: c.kind,
    current: c.current,
    expected: c.expected,
  }));
}

/** Run the after-score sends to the end, never letting one fail the save that triggered it. */
async function afterScore(
  onScored: TournamentScoringServiceDependencies['onScored'],
  gameId: string,
  status: GameStatus,
) {
  if (!onScored) return;
  try {
    await onScored(gameId, status);
  } catch (err) {
    console.error('[tournament-scoring] after-score sends failed (the save stands):', err);
  }
}

function toGameStatus(value: unknown): GameStatus {
  if (value === 'submitted' || value === 'completed' || value === 'cancelled' || value === 'forfeit') return value;
  return 'scheduled';
}

function parseScore(value: unknown) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new TournamentScoringError('Scores must be non-negative whole numbers.', 400);
  }
  return value;
}

async function loadTournamentScoreGameFromDb(gameId: string): Promise<TournamentScoreGame> {
  const { data, error } = await supabaseAdmin
    .from('games')
    .select('tournament_id, status, home_team_id, away_team_id, score_submission_source')
    .eq('id', gameId)
    .maybeSingle();

  if (error) throw new TournamentScoringError(error.message, 500);
  if (!data) throw new TournamentScoringError('Game not found.', 404);

  return {
    tournamentId: data.tournament_id as string,
    status: toGameStatus(data.status),
    homeTeamId: (data.home_team_id as string | null) ?? null,
    awayTeamId: (data.away_team_id as string | null) ?? null,
    scoreSubmissionSource: (data.score_submission_source as ScoreSubmissionSource | null) ?? null,
  };
}

export function createTournamentScoringService(deps: TournamentScoringServiceDependencies) {
  async function loadTournamentScoreGame(gameId: string): Promise<TournamentScoreGame> {
    return deps.loadGame(gameId);
  }

  async function submitTournamentScore(input: SubmitScoreInput) {
    const game = input.game ?? await deps.loadGame(input.gameId);
    if (game.status === 'cancelled') {
      throw new TournamentScoringError('This game has been cancelled and cannot be scored.', 409);
    }
    if (game.status === 'completed' && !input.allowFinalizedEdit) {
      throw new TournamentScoringError('This score has already been finalized.', 409);
    }
    // A forfeit is as final as a completed score: only an admin correction may replace it.
    if (game.status === 'forfeit' && !input.allowFinalizedEdit) {
      throw new TournamentScoringError('This game is already final as a forfeit.', 409);
    }

    const homeScore = parseScore(input.homeScore);
    const awayScore = parseScore(input.awayScore);

    const requiresFinalization = await deps.getEffectiveScoreFinalization(
      game.tournamentId,
      input.actor.orgRequireScoreFinalization ?? false,
    );
    const status: GameStatus = scoreHeldForReview(input.actor.role, requiresFinalization) ? 'submitted' : 'completed';

    // A1: a final result that would re-point a game already played asks the organizer first. Only a caller that asks
    // may answer (the route asks only someone who can change a final result); an answer is honoured only while the
    // played games are still the ones the organizer was shown, and dropped when there is nothing left to move.
    let playedNext = input.askAboutPlayedNext ? input.playedNext : undefined;
    if (status === 'completed' && input.askAboutPlayedNext && deps.findPlayedNext) {
      const played = await deps.findPlayedNext(input.gameId, { homeScore, awayScore, status });
      if (played.length === 0) {
        playedNext = undefined;
      } else if (!playedNext) {
        throw new TournamentScoringError(PLAYED_NEXT_REFUSAL, 409, played);
      } else if (playedNext === 'move') {
        const asked = new Set(input.playedNextIds ?? []);
        const now = new Set(played.map(p => p.id));
        if (asked.size !== now.size || [...now].some(id => !asked.has(id))) {
          throw new TournamentScoringError(PLAYED_NEXT_CHANGED, 409, played);
        }
      }
    }

    await deps.updateGame(input.gameId, {
      homeScore,
      awayScore,
      status,
      scoreSubmittedByUserId: input.actor.userId,
      scoreSubmittedByEmail: input.actor.email ?? null,
      scoreSubmittedAt: deps.now ? deps.now() : new Date().toISOString(),
      scoreSubmissionSource: input.source,
    }, playedNext ? { admin: true, playedNext } : { admin: true });

    // Fan score alerts, champions, playoffs set (covers scorekeeper/official/admin). Awaited: see `onScored`.
    await afterScore(deps.onScored, input.gameId, status);

    return { status };
  }

  async function submitForfeit(input: SubmitForfeitInput) {
    const game = input.game ?? await deps.loadGame(input.gameId);
    if (game.status === 'cancelled') {
      throw new TournamentScoringError('This game has been cancelled and cannot be forfeited.', 409);
    }
    if (game.status === 'completed') {
      throw new TournamentScoringError('This game is already finalized.', 409);
    }
    if (!game.homeTeamId || !game.awayTeamId) {
      throw new TournamentScoringError('Both teams must be set before a game can be forfeited.', 409);
    }

    // A forfeit rides the SAME approval rule as a score: when the org requires
    // finalization and a field volunteer (official/staff) records it, it lands as
    // a PENDING forfeit (status 'submitted', source 'forfeit') and does NOT advance
    // the bracket until an owner/admin approves it via finalize. An admin's own
    // forfeit — or any forfeit in an org that doesn't require finalization — is
    // final immediately (status 'forfeit').
    const requiresFinalization = await deps.getEffectiveScoreFinalization(
      game.tournamentId,
      input.actor.orgRequireScoreFinalization ?? false,
    );
    const pending = scoreHeldForReview(input.actor.role, requiresFinalization);
    const status: GameStatus = pending ? 'submitted' : 'forfeit';

    await deps.updateGame(input.gameId, {
      homeScore: input.winningSide === 'home' ? FORFEIT_SCORE : 0,
      awayScore: input.winningSide === 'away' ? FORFEIT_SCORE : 0,
      status,
      scoreSubmittedByUserId: input.actor.userId,
      scoreSubmittedByEmail: input.actor.email ?? null,
      scoreSubmittedAt: deps.now ? deps.now() : new Date().toISOString(),
      // 'forfeit' source marks this result a forfeit through BOTH lifecycle states,
      // so finalize knows a pending forfeit promotes to status 'forfeit' (not 'completed').
      scoreSubmissionSource: 'forfeit',
    }, { admin: true });

    await afterScore(deps.onScored, input.gameId, status);

    return { status, pending };
  }

  async function finalizeTournamentScore(gameId: string, game?: TournamentScoreGame) {
    const scoreGame = game ?? await deps.loadGame(gameId);
    if (scoreGame.status === 'submitted') {
      // A pending forfeit promotes to the terminal 'forfeit' status (not 'completed'),
      // so it advances the bracket but stays excluded from RF/RA/RD in tie-breakers.
      const nextStatus: GameStatus =
        scoreGame.scoreSubmissionSource === 'forfeit' ? 'forfeit' : 'completed';
      await deps.updateGame(gameId, { status: nextStatus }, { admin: true });
      // Fire the fan "Final:" push on the submitted→terminal transition (J6-049).
      // Without this, orgs that require score finalization only ever sent the
      // mid-game "Score update:" push (from the submit step) and the "Final:" title
      // was dead code. notifyFansForGame ignores 'forfeit' (no meaningful scoreline),
      // so a promoted forfeit advances the bracket without a misleading score push.
      await afterScore(deps.onScored, gameId, nextStatus);
      return { status: nextStatus };
    }
    return { status: scoreGame.status };
  }

  async function revertTournamentScore(gameId: string) {
    const writeUndo = () => deps.updateGame(gameId, {
      status: 'scheduled',
      homeScore: null,
      awayScore: null,
      scoreSubmittedByUserId: null,
      scoreSubmittedByEmail: null,
      scoreSubmittedAt: null,
      scoreSubmissionSource: null,
    }, { admin: true });
    // A playoff result's winner and loser come back out of the games they were sent into, unless played (2026-12-13).
    if (deps.undoResult) await deps.undoResult(gameId, writeUndo);
    else await writeUndo();

    return { status: 'scheduled' as const };
  }

  return {
    loadTournamentScoreGame,
    submitTournamentScore,
    submitForfeit,
    finalizeTournamentScore,
    revertTournamentScore,
  };
}

const tournamentScoringService = createTournamentScoringService({
  loadGame: loadTournamentScoreGameFromDb,
  updateGame: updateGameRecord,
  getEffectiveScoreFinalization,
  findPlayedNext: findPlayedNextInDb,
  undoResult: (gameId, writeUndo) => undoGameResult(gameId, writeUndo, { admin: true }),
  // All three run at once and are waited for (see `onScored`); each never throws, and allSettled keeps one failure from
  // cutting the others short.
  onScored: async (gameId, status) => {
    await Promise.allSettled([
      notifyFansForGame(gameId, status),
      // If this terminal score completed the whole tournament's playoffs, the one-time "Champions crowned" moment.
      announceChampionsIfComplete(gameId),
      // The score that ends a division's round robin fills its playoff teams (advancePlayoffs, inside the update): if
      // the division is published, that is the moment "Playoffs are set" is true (A69 / P4, once per division).
      ...(status === 'completed' || status === 'forfeit' ? [announcePlayoffsSetForGame(gameId)] : []),
    ]);
  },
});

export const loadTournamentScoreGame = tournamentScoringService.loadTournamentScoreGame;
export const submitTournamentScore = tournamentScoringService.submitTournamentScore;
export const submitForfeit = tournamentScoringService.submitForfeit;
export const finalizeTournamentScore = tournamentScoringService.finalizeTournamentScore;
export const revertTournamentScore = tournamentScoringService.revertTournamentScore;
