/**
 * lib/bar-loading-words.ts — WHAT EACH BOTTOM-BAR TAB SAYS WHILE ITS SCREEN IS ON ITS WAY (One app C2-A, 2026-12-21).
 *
 * The sentence is the SCREEN'S OWN: `LoadingState`'s rule is one sentence for the whole wait, so the line drawn at the tap
 * (`TapCover`) and the line the screen draws when it arrives must be the same words. `tests/unit/tap-answer-guard.test.ts`
 * holds each one to the screen's source, and to the words the layout sweep waits out.
 */
import type { LoadingWords } from '@/components/shared/LoadingState';

/** The app's own bar (ConsumerNav), by address. */
export const APP_LOADING = {
  '/today': 'Loading Today…',
  '/schedule': 'Loading your schedule…',
  '/inbox': 'Loading your inbox…',
  '/chat': 'Loading chat…',
  '/account': 'Loading your account…',
  '/discover': 'Loading tournaments, teams and clubs…',
  '/scores': 'Loading scores…',
  '/auth/login': 'Loading sign-in…',
} as const satisfies Record<string, LoadingWords>;

/** The paid coach bar (CoachesBottomNav), by the tab's key under the team's address. */
export const COACH_LOADING = {
  '': 'Loading your team…',
  '/season-end': 'Loading the season…',
  '/schedule': 'Loading the schedule…',
  '/practice': 'Loading practices…',
  '/chat': 'Loading the room…',
  '/roster': 'Loading the roster…',
} as const satisfies Record<string, LoadingWords>;

/** The free coach bar (CoachFreeBottomNav), by tab key. Its screens arrive whole, so this is their only loading line. */
export const FREE_COACH_LOADING = {
  overview: 'Loading your team…',
  tournaments: 'Loading tournaments…',
  chat: 'Loading the room…',
} as const satisfies Record<string, LoadingWords>;

/** The admin's two bars (AdminKitBottomNav), by the nav's own key: the club's places, then an event's. */
export const ADMIN_LOADING = {
  overview: 'Loading the overview…',
  calendar: 'Loading the club’s calendar…',
  'rep-teams': 'Loading your teams…',
  accounting: 'Loading the club’s summary…',
  'house-league': 'Loading seasons…',
  families: 'Loading families…',
  dashboard: 'Loading the dashboard…',
  registrations: 'Loading teams…',
  schedule: 'Loading the schedule…',
  results: 'Loading games…',
  branding: 'Loading the public site’s settings…',
  communication: 'Loading communications…',
  chat: 'Loading chat…',
} as const satisfies Record<string, LoadingWords>;

/** The staff tools' bar (DayOfTabBar). */
export const VOLUNTEER_LOADING = {
  score: 'Loading games…',
  gate: 'Loading check-in…',
  sessions: 'Loading your sessions…',
} as const satisfies Record<string, LoadingWords>;

/** A tab's sentence, or the plain word for a door with none of its own (a program added later). */
export function barWords(map: Readonly<Record<string, LoadingWords>>, key: string): LoadingWords {
  return map[key] ?? 'Loading…';
}
