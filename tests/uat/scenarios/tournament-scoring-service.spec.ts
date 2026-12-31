import { expect, test } from '@playwright/test'

import '../allow-server-only'
import {
  createTournamentScoringService,
  TournamentScoringError,
  type TournamentScoreGame,
} from '../../../lib/tournament-scoring-service'
import { GameMovedError, type SeenGame } from '../../../lib/db'
import type { Game, OrgRole } from '../../../lib/types'

type UpdateCall = {
  id: string
  game: Partial<Game>
  options?: { admin?: boolean }
}

type PolicyCall = {
  tournamentId: string
  orgRequireScoreFinalization: boolean
}

const NOW = '2026-05-23T12:34:56.000Z'

function createHarness(input: {
  game?: TournamentScoreGame
  requiresFinalization?: boolean
} = {}) {
  const game = input.game ?? { tournamentId: 'tournament-1', status: 'scheduled' as const }
  const updates: UpdateCall[] = []
  const policyCalls: PolicyCall[] = []

  const service = createTournamentScoringService({
    loadGame: async (gameId) => {
      expect(gameId).toBe('game-1')
      return game
    },
    updateGame: async (id, update, options) => {
      updates.push({ id, game: update, options })
    },
    getEffectiveScoreFinalization: async (tournamentId, orgRequireScoreFinalization) => {
      policyCalls.push({ tournamentId, orgRequireScoreFinalization })
      return input.requiresFinalization ?? orgRequireScoreFinalization
    },
    now: () => NOW,
  })

  return { policyCalls, service, updates }
}

function actor(role: OrgRole = 'official', overrides: Partial<Parameters<ReturnType<typeof createHarness>['service']['submitTournamentScore']>[0]['actor']> = {}) {
  return {
    userId: 'user-1',
    email: 'scorekeeper@example.test',
    role,
    orgRequireScoreFinalization: false,
    ...overrides,
  }
}

test.describe('tournament scoring service', () => {
  test('submits scorekeeper scores as pending review when finalization is required', async () => {
    const { policyCalls, service, updates } = createHarness({ requiresFinalization: true })

    await expect(service.submitTournamentScore({
      gameId: 'game-1',
      homeScore: 7,
      awayScore: 4,
      actor: actor('official'),
      source: 'scorekeeper',
    })).resolves.toEqual({ status: 'submitted' })

    expect(policyCalls).toEqual([
      { tournamentId: 'tournament-1', orgRequireScoreFinalization: false },
    ])
    expect(updates).toEqual([
      {
        id: 'game-1',
        game: {
          homeScore: 7,
          awayScore: 4,
          status: 'submitted',
          scoreSubmittedByUserId: 'user-1',
          scoreSubmittedByEmail: 'scorekeeper@example.test',
          scoreSubmittedAt: NOW,
          scoreSubmissionSource: 'scorekeeper',
        },
        options: { admin: true },
      },
    ])
  })

  test('finalizes scorekeeper scores immediately when finalization is disabled', async () => {
    const { service, updates } = createHarness({ requiresFinalization: false })

    await expect(service.submitTournamentScore({
      gameId: 'game-1',
      homeScore: 3,
      awayScore: 2,
      actor: actor('official'),
      source: 'scorekeeper',
    })).resolves.toEqual({ status: 'completed' })

    expect(updates[0].game.status).toBe('completed')
  })

  test('admin results submissions complete even when field submissions require review', async () => {
    const { service, updates } = createHarness({ requiresFinalization: true })

    await expect(service.submitTournamentScore({
      gameId: 'game-1',
      homeScore: 8,
      awayScore: 4,
      actor: actor('admin', { email: 'admin@example.test' }),
      source: 'admin_results',
    })).resolves.toEqual({ status: 'completed' })

    expect(updates[0].game).toMatchObject({
      homeScore: 8,
      awayScore: 4,
      status: 'completed',
      scoreSubmittedByEmail: 'admin@example.test',
      scoreSubmissionSource: 'admin_results',
    })
  })

  test('rejects invalid, cancelled, and finalized scorekeeper submissions before writing', async () => {
    const invalid = createHarness()
    await expect(invalid.service.submitTournamentScore({
      gameId: 'game-1',
      homeScore: 7.5,
      awayScore: 4,
      actor: actor(),
      source: 'scorekeeper',
    })).rejects.toMatchObject({
      status: 400,
      message: 'Scores must be non-negative whole numbers.',
    } satisfies Partial<TournamentScoringError>)
    expect(invalid.updates).toHaveLength(0)

    const cancelled = createHarness({ game: { tournamentId: 'tournament-1', status: 'cancelled' } })
    await expect(cancelled.service.submitTournamentScore({
      gameId: 'game-1',
      homeScore: 7,
      awayScore: 4,
      actor: actor(),
      source: 'scorekeeper',
    })).rejects.toMatchObject({
      status: 409,
      message: 'This game has been cancelled and cannot be scored.',
    } satisfies Partial<TournamentScoringError>)
    expect(cancelled.updates).toHaveLength(0)

    const finalized = createHarness({ game: { tournamentId: 'tournament-1', status: 'completed' } })
    await expect(finalized.service.submitTournamentScore({
      gameId: 'game-1',
      homeScore: 7,
      awayScore: 4,
      actor: actor(),
      source: 'scorekeeper',
    })).rejects.toMatchObject({
      status: 409,
      message: 'This score has already been finalized.',
    } satisfies Partial<TournamentScoringError>)
    expect(finalized.updates).toHaveLength(0)

    const forfeited = createHarness({ game: { tournamentId: 'tournament-1', status: 'forfeit' } })
    await expect(forfeited.service.submitTournamentScore({
      gameId: 'game-1',
      homeScore: 7,
      awayScore: 4,
      actor: actor(),
      source: 'scorekeeper',
    })).rejects.toMatchObject({
      status: 409,
      message: 'This game is already final as a forfeit.',
    } satisfies Partial<TournamentScoringError>)
    expect(forfeited.updates).toHaveLength(0)
  })

  test('allows admin corrections to finalized scores when explicitly enabled', async () => {
    const { service, updates } = createHarness({
      game: { tournamentId: 'tournament-1', status: 'completed' },
      requiresFinalization: true,
    })

    await expect(service.submitTournamentScore({
      gameId: 'game-1',
      homeScore: 8,
      awayScore: 4,
      actor: actor('admin'),
      source: 'admin_results',
      allowFinalizedEdit: true,
    })).resolves.toEqual({ status: 'completed' })

    expect(updates[0].game).toMatchObject({
      homeScore: 8,
      awayScore: 4,
      status: 'completed',
      scoreSubmissionSource: 'admin_results',
    })
  })

  test('finalizes submitted scores and leaves other statuses unchanged', async () => {
    const submitted = createHarness({ game: { tournamentId: 'tournament-1', status: 'submitted' } })
    await expect(submitted.service.finalizeTournamentScore('game-1')).resolves.toEqual({ status: 'completed' })
    expect(submitted.updates).toEqual([
      {
        id: 'game-1',
        game: { status: 'completed' },
        options: { admin: true },
      },
    ])

    const scheduled = createHarness({ game: { tournamentId: 'tournament-1', status: 'scheduled' } })
    await expect(scheduled.service.finalizeTournamentScore('game-1')).resolves.toEqual({ status: 'scheduled' })
    expect(scheduled.updates).toHaveLength(0)
  })

  test('reverts scores and clears audit metadata', async () => {
    const { service, updates } = createHarness()

    await expect(service.revertTournamentScore('game-1')).resolves.toEqual({ status: 'scheduled' })

    expect(updates).toEqual([
      {
        id: 'game-1',
        game: {
          status: 'scheduled',
          homeScore: null,
          awayScore: null,
          scoreSubmittedByUserId: null,
          scoreSubmittedByEmail: null,
          scoreSubmittedAt: null,
          scoreSubmissionSource: null,
        },
        options: { admin: true },
      },
    ])
  })

  // ── Forfeit lifecycle (FP-5 / J1-091): rides the same submit→finalize rule ──

  test('a field volunteer forfeit lands PENDING when finalization is required (does not advance)', async () => {
    const { service, updates } = createHarness({
      game: { tournamentId: 'tournament-1', status: 'scheduled', homeTeamId: 'home', awayTeamId: 'away' } as TournamentScoreGame,
      requiresFinalization: true,
    })

    await expect(service.submitForfeit({
      gameId: 'game-1',
      winningSide: 'home',
      actor: actor('official'),
    })).resolves.toEqual({ status: 'submitted', pending: true })

    // status 'submitted' (not 'forfeit') → advancePlayoffs won't fire yet.
    expect(updates[0].game).toMatchObject({
      status: 'submitted',
      scoreSubmissionSource: 'forfeit',
      homeScore: 1,
      awayScore: 0,
    })
  })

  test('an admin forfeit is final immediately even when finalization is required', async () => {
    const { service, updates } = createHarness({
      game: { tournamentId: 'tournament-1', status: 'scheduled', homeTeamId: 'home', awayTeamId: 'away' } as TournamentScoreGame,
      requiresFinalization: true,
    })

    await expect(service.submitForfeit({
      gameId: 'game-1',
      winningSide: 'away',
      actor: actor('admin', { email: 'admin@example.test' }),
    })).resolves.toEqual({ status: 'forfeit', pending: false })

    expect(updates[0].game).toMatchObject({ status: 'forfeit', awayScore: 1, homeScore: 0 })
  })

  test('forfeit is final immediately for everyone when finalization is disabled', async () => {
    const { service, updates } = createHarness({
      game: { tournamentId: 'tournament-1', status: 'scheduled', homeTeamId: 'home', awayTeamId: 'away' } as TournamentScoreGame,
      requiresFinalization: false,
    })

    await expect(service.submitForfeit({
      gameId: 'game-1',
      winningSide: 'home',
      actor: actor('official'),
    })).resolves.toEqual({ status: 'forfeit', pending: false })

    expect(updates[0].game.status).toBe('forfeit')
  })

  test('forfeit refuses a cancelled game, an already-final game, and a TBD matchup', async () => {
    const cancelled = createHarness({ game: { tournamentId: 'tournament-1', status: 'cancelled', homeTeamId: 'h', awayTeamId: 'a' } as TournamentScoreGame })
    await expect(cancelled.service.submitForfeit({ gameId: 'game-1', winningSide: 'home', actor: actor('admin') })).rejects.toThrow(/cancelled/)

    const done = createHarness({ game: { tournamentId: 'tournament-1', status: 'completed', homeTeamId: 'h', awayTeamId: 'a' } as TournamentScoreGame })
    await expect(done.service.submitForfeit({ gameId: 'game-1', winningSide: 'home', actor: actor('admin') })).rejects.toThrow(/finalized/)

    const tbd = createHarness({ game: { tournamentId: 'tournament-1', status: 'scheduled', homeTeamId: null, awayTeamId: 'a' } as TournamentScoreGame })
    await expect(tbd.service.submitForfeit({ gameId: 'game-1', winningSide: 'home', actor: actor('admin') })).rejects.toThrow(/Both teams/)
  })

  test('finalizing a PENDING forfeit promotes it to forfeit (not completed)', async () => {
    const { service, updates } = createHarness({
      game: { tournamentId: 'tournament-1', status: 'submitted', scoreSubmissionSource: 'forfeit' } as TournamentScoreGame,
    })

    await expect(service.finalizeTournamentScore('game-1')).resolves.toEqual({ status: 'forfeit' })
    expect(updates[0].game.status).toBe('forfeit')
  })

  test('finalizing a normal submitted score still promotes it to completed', async () => {
    const { service, updates } = createHarness({
      game: { tournamentId: 'tournament-1', status: 'submitted', scoreSubmissionSource: 'scorekeeper' } as TournamentScoreGame,
    })

    await expect(service.finalizeTournamentScore('game-1')).resolves.toEqual({ status: 'completed' })
    expect(updates[0].game.status).toBe('completed')
  })
})

// ── Field scores tells the truth (One app C7-A, 2026-12-30): one conditional write, a repeat that alerts nobody ──

const SEEN: SeenGame = { status: 'scheduled', homeScore: null, awayScore: null, homeTeamId: 'home', awayTeamId: 'away' }

/** A game held in memory with the database's own rule: `onlyIf` is checked in the write, and `between` runs just before it. */
function fieldHarness(input: {
  game?: Partial<TournamentScoreGame>
  requiresFinalization?: boolean
  between?: (game: TournamentScoreGame) => void
  failBracketOnce?: boolean
  /** How many times finishing the bracket fails too. */
  failFinish?: number
  now?: () => string
} = {}) {
  const game: TournamentScoreGame = {
    tournamentId: 'tournament-1', status: 'scheduled', homeTeamId: 'home', awayTeamId: 'away',
    homeScore: null, awayScore: null, scoreSubmissionSource: null, ...input.game,
  }
  const count = { writes: 0, alerts: 0, finished: 0 }
  let failBracket = input.failBracketOnce ?? false
  let failFinish = input.failFinish ?? 0
  const service = createTournamentScoringService({
    loadGame: async () => ({ ...game }),
    updateGame: async (_id, update, options) => {
      input.between?.(game)
      const seen = options?.onlyIf
      if (seen && (Object.keys(seen) as (keyof SeenGame)[]).some(k => (game[k] ?? null) !== seen[k])) throw new GameMovedError()
      count.writes++
      Object.assign(game, update)
      if (failBracket) { failBracket = false; throw new Error('the bracket did not move') }
    },
    getEffectiveScoreFinalization: async () => input.requiresFinalization ?? false,
    onScored: async () => { count.alerts++ },
    finishAdvancing: async () => {
      if (failFinish > 0) { failFinish--; throw new Error('the bracket is still stuck') }
      count.finished++
    },
    now: input.now,
  })
  const save = (homeScore: number, awayScore: number, seen: SeenGame | null = SEEN, role: OrgRole = 'official', userId = 'user-1') => service.submitTournamentScore({
    gameId: 'game-1', homeScore, awayScore, actor: actor(role, { userId }), source: 'scorekeeper', field: { seen },
  })
  return { game, count, save }
}

test.describe('a volunteer’s save (C7-A)', () => {
  test('a lost reply pressed again: OK, one write, one alert, and the bracket step runs again', async () => {
    const { count, save } = fieldHarness()
    await expect(save(7, 4)).resolves.toEqual({ status: 'completed' })
    await expect(save(7, 4)).resolves.toEqual({ status: 'completed', repeated: true })
    expect(count).toEqual({ writes: 1, alerts: 1, finished: 1 })
  })

  test('a bracket that did not move is finished in the same save, and people are told', async () => {
    const { count, save } = fieldHarness({ failBracketOnce: true })
    await expect(save(7, 4)).resolves.toEqual({ status: 'completed' })
    expect(count).toEqual({ writes: 1, alerts: 1, finished: 1 })
  })

  test('still stuck: people are told once, the press is not called done, and pressing again finishes it', async () => {
    const { count, save } = fieldHarness({ failBracketOnce: true, failFinish: 1 })
    await expect(save(7, 4)).rejects.toThrow('the bracket is still stuck')
    await expect(save(7, 4)).resolves.toEqual({ status: 'completed', repeated: true })
    expect(count).toEqual({ writes: 1, alerts: 1, finished: 1 })
  })

  test('someone else’s same score, or an old one of your own, never moves the bracket again: the organizer may have changed it', async () => {
    let now = '2026-05-23T12:00:00.000Z'
    const { count, save } = fieldHarness({ now: () => now })
    await save(7, 4)
    await expect(save(7, 4, SEEN, 'official', 'user-2')).resolves.toEqual({ status: 'completed', repeated: true })
    now = '2026-05-23T12:30:00.000Z'
    await expect(save(7, 4)).resolves.toEqual({ status: 'completed', repeated: true })
    expect(count).toEqual({ writes: 1, alerts: 1, finished: 0 })
  })

  test('different numbers on a final game are refused with the score as it stands', async () => {
    const { count, save } = fieldHarness({ game: { status: 'completed', homeScore: 6, awayScore: 4 } })
    await expect(save(7, 4)).rejects.toMatchObject({
      status: 409, moved: { code: 'final', now: { status: 'completed', homeScore: 6, awayScore: 4, forfeit: false } },
    })
    expect(count.writes).toBe(0)
  })

  test('the same score waiting for review is a repeat for a volunteer; the host saving it still finalizes it', async () => {
    const waiting = { status: 'submitted' as const, homeScore: 7, awayScore: 4 }
    const volunteer = fieldHarness({ requiresFinalization: true, game: waiting })
    await expect(volunteer.save(7, 4)).resolves.toEqual({ status: 'submitted', repeated: true })
    expect(volunteer.count).toEqual({ writes: 0, alerts: 0, finished: 0 })

    const host = fieldHarness({ requiresFinalization: true, game: waiting })
    await expect(host.save(7, 4, { ...SEEN, ...waiting }, 'owner')).resolves.toEqual({ status: 'completed' })
    expect(host.count).toMatchObject({ writes: 1, alerts: 1 })
  })

  test('a forfeit waiting at 1–0 is never "already entered"', async () => {
    const forfeit = { status: 'submitted' as const, homeScore: 1, awayScore: 0, scoreSubmissionSource: 'forfeit' as const }
    const blind = fieldHarness({ requiresFinalization: true, game: forfeit })
    await expect(blind.save(1, 0)).rejects.toMatchObject({ moved: { code: 'changed', now: { forfeit: true } } })
    const knowing = fieldHarness({ requiresFinalization: true, game: forfeit })
    await expect(knowing.save(1, 0, { ...SEEN, status: 'submitted', homeScore: 1, awayScore: 0 })).resolves.toEqual({ status: 'submitted' })
    expect(knowing.game.scoreSubmissionSource).toBe('scorekeeper')
  })

  test('someone else’s score is shown, not replaced; "Use mine" then takes it knowingly', async () => {
    const { count, save } = fieldHarness({ requiresFinalization: true, game: { status: 'submitted', homeScore: 6, awayScore: 4 } })
    await expect(save(7, 4)).rejects.toMatchObject({ moved: { code: 'changed', now: { status: 'submitted', homeScore: 6, awayScore: 4 } } })
    expect(count).toEqual({ writes: 0, alerts: 0, finished: 0 })
    await expect(save(7, 4, { ...SEEN, status: 'submitted', homeScore: 6, awayScore: 4 })).resolves.toEqual({ status: 'submitted' })
    expect(count.alerts).toBe(1)
  })

  test('a score that lands between the read and the write is caught by the write itself', async () => {
    const other = fieldHarness({ between: g => { Object.assign(g, { status: 'completed', homeScore: 6, awayScore: 4 }) } })
    await expect(other.save(7, 4)).rejects.toMatchObject({ moved: { code: 'final', now: { homeScore: 6 } } })
    expect(other.count).toEqual({ writes: 0, alerts: 0, finished: 0 })
    const same = fieldHarness({ between: g => { Object.assign(g, { status: 'completed', homeScore: 7, awayScore: 4 }) } })
    await expect(same.save(7, 4)).resolves.toEqual({ status: 'completed', repeated: true })
    expect(same.count.alerts).toBe(0)
  })

  test('changed teams are refused, even when the numbers match a final score', async () => {
    const open = fieldHarness({ game: { awayTeamId: 'other' } })
    await expect(open.save(7, 4)).rejects.toMatchObject({ moved: { code: 'teams_changed' } })
    const final = fieldHarness({ game: { awayTeamId: 'other', status: 'completed', homeScore: 7, awayScore: 4 } })
    await expect(final.save(7, 4)).rejects.toMatchObject({ moved: { code: 'teams_changed' } })
  })

  test('a page left open over the release sends nothing it saw: taken as before', async () => {
    const { count, save } = fieldHarness({ requiresFinalization: true, game: { status: 'submitted', homeScore: 6, awayScore: 4 } })
    await expect(save(7, 4, null)).resolves.toEqual({ status: 'submitted' })
    expect(count.writes).toBe(1)
  })
})
