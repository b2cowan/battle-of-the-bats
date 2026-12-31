import { pluralize } from './utils';

/** The club's finished rep seasons, in words: Past seasons, a team's History, and one past season (Club seats Stage 5B, ask 10). */
export const PAST_SEASON_WORDS = {
  loading: 'Loading past seasons…',
  loadFailed: 'We couldn’t load the past seasons.',
  historyLoading: 'Loading this team’s history…',
  historyFailed: 'We couldn’t load this team’s history.',
  seasonLoading: 'Loading the season…',
  seasonFailed: 'We couldn’t load this season.',
  /** ⚖ Every past season is Closed, whichever of the two stored states it is in (name 13). */
  closed: 'Closed',
  noneTitle: 'No closed seasons yet',
  none: 'A season is listed here once its coach closes it.',
  fullHistory: 'Full history',
  playedAs: (name: string) => `Played as ${name}`,
  accepted: (total: number, accepted: number) => (total > 0 ? `${Math.round((accepted / total) * 100)}% accepted` : '—'),

  // ── One past season ──
  players: 'Players',
  record: 'Record',
  coaches: 'Coaches',
  roster: 'Roster',
  schedule: 'Schedule and results',
  rosterCount: (n: number) => pluralize(n, 'player'),
  /** Everything on the schedule: practices and team events are in it beside the games. */
  scheduleCount: (n: number) => pluralize(n, 'event'),
  coachCount: (n: number) => pluralize(n, 'coach', 'coaches'),
  noRoster: 'No players were on this season’s roster.',
  noSchedule: 'Nothing was on this season’s schedule.',
  noCoaches: 'No coaches were on this season.',
  /** A player who wasn't active when the season closed says why; an active one says nothing. */
  playerState: (status: string): string | null => (status === 'active' ? null : status === 'callup' ? 'Call-up' : 'Inactive'),
  result: { win: 'Win', loss: 'Loss', tie: 'Tie' } as Record<string, string>,
} as const;
