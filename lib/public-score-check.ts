/**
 * lib/public-score-check.ts — THE ONE HOME of how often a score screen checks (Club Website Stage 6, owner 2026-12-05:
 * S1 faster checking, S2 the interval, S4 one interval for every plan, S7 the wider close).
 *
 * Every number a score screen checks at lives here and nowhere else (tests/unit/club-website-stage6c-check.test.ts
 * fails a screen that keeps its own): the public tournament pages, the installed app's dock, results strip, Scores and
 * Following tabs, the club home and the house league pages, the coaches portal's live schedule, and the director's
 * Results, board and Check-in screens — so a director never sees a score later than a parent. Changing one is a
 * decision (plan §7, "Stage 6 … RULED 2026-12-05"), not a tidy-up.
 *
 * WHEN a screen checks is here too, in two shapes:
 *   · a tournament page (it checks all event day): fast while a game is live — from half an hour before a game to the end
 *     of its own window (its start, its own length where known, the live grace) — and once a minute between games
 *     (`isLiveForChecking`, `tournamentCheckMs`);
 *   · the club home and the house league pages (they check only inside a window, never otherwise): one window for the
 *     day, from half an hour before its first game to the end of its last (`checkWindowOf`, Club Website Stage 1 G6).
 * In both, S7 holds the close open for a game still owed its result, so a house league score typed in after the game, or
 * a long final, still reaches a page that is open: per game on a tournament page (two hours past THAT game's scheduled
 * end), for the day on the club home (two hours past the day's last scheduled end, the ruling's words — the club home
 * has no slow pace to fall back to, only on or off).
 *
 * Pure and dependency-light (no server-only import, explicit `.ts` imports): the client screens and the server reads
 * both decide with it.
 */
import { DEFAULT_GAME_DURATION_MINUTES, LIVE_GRACE_MINUTES, gameStartMs } from './game-status.ts';

/** While a game is live (S2). */
export const LIVE_MS = 15_000;
/** On an event day between games (S2). */
export const IDLE_MS = 60_000;
/** Before the event, on the coaches portal's live schedule only (the public pages do not check outside the event's dates). */
export const BEFORE_EVENT_MS = 120_000;
/** The installed app's Scores and Following tabs while nothing they follow is live (they span many events and days). */
export const FOLLOWING_IDLE_MS = 5 * 60_000;
/** The longest a failing tournament check waits between tries (Club Website loose ends, 2026-12-21): failures back off
 *  from the second in a row, doubling, up to this (or the pace itself when that is longer). */
export const BACKOFF_CAP_MS = 120_000;
/** A tab reloads for a tournament's take-down at most once in this long per address, so a page that still renders after
 *  the reload never loops (Club Website loose ends, 2026-12-21). */
export const GONE_RELOAD_GUARD_MS = 10 * 60_000;

/** The check opens this long before the day's first game (Club Website Stage 1, G6). */
export const CHECK_OPENS_BEFORE_MINUTES = 30;
/** S7: past the day's last scheduled end, a game still owed its result keeps the check on for at most this long. */
export const RESULT_WAIT_MINUTES = 120;

/** One game as the window reads it: when it starts, when it is scheduled to end (no grace), and whether its result is
 *  still owed. */
export interface CheckSpan { startMs: number; scheduledEndMs: number; owed: boolean }

/**
 * A day's check window as instants, or null when no game on it has a time (then nothing checks). The close is the last
 * window's end; while any game is still owed its result it is widened to two hours past the last scheduled end (S7) —
 * never narrowed, so a long final's own window still counts.
 */
export function checkWindowOf(spans: readonly CheckSpan[]): { fromMs: number; toMs: number } | null {
  let fromMs = Infinity, toMs = -Infinity, lastEndMs = -Infinity, owed = false;
  for (const s of spans) {
    fromMs = Math.min(fromMs, s.startMs - CHECK_OPENS_BEFORE_MINUTES * 60_000);
    toMs = Math.max(toMs, s.scheduledEndMs + LIVE_GRACE_MINUTES * 60_000);
    lastEndMs = Math.max(lastEndMs, s.scheduledEndMs);
    owed ||= s.owed;
  }
  if (owed) toMs = Math.max(toMs, lastEndMs + RESULT_WAIT_MINUTES * 60_000);
  return fromMs < toMs ? { fromMs, toMs } : null;
}

/** A tournament game's result is in once a score was entered (submitted — shown, Unofficial or Final), completed or
 *  forfeited. */
const tournamentResultIn = (status: string) => status === 'completed' || status === 'forfeit' || status === 'submitted';

/** The facts of a tournament game the pace reads (a public game carries them). */
export interface TournamentGameFacts { date?: string | null; time?: string | null; status: string; durationMinutes?: number | null }

/** A tournament day's games as spans: a cancelled game or one with no time keeps none; each runs its own length. */
export function tournamentDaySpans(games: readonly TournamentGameFacts[], day: string, timeZone?: string): CheckSpan[] {
  const spans: CheckSpan[] = [];
  for (const g of games) {
    if (g.date !== day || g.status === 'cancelled') continue;
    const startMs = gameStartMs(g, timeZone);
    if (startMs === null) continue;
    spans.push({
      startMs,
      scheduledEndMs: startMs + (g.durationMinutes ?? DEFAULT_GAME_DURATION_MINUTES) * 60_000,
      owed: !tournamentResultIn(g.status),
    });
  }
  return spans;
}

/**
 * Is a game LIVE for the checking pace at `now` (S2, "15 s while a game is live, 60 s on an event day between games")?
 * From half an hour before ANY game's start to the end of that game's own window — and, S7, while that game still owes its
 * result, to two hours past its scheduled end. Per game, not one span for the day: a three-hour gap between the
 * semifinals and the final is "between games" (found measuring 6C: the build prompt's one-span reading would have checked
 * every 15 seconds through it, against the ruling's words).
 */
function isLiveForChecking(spans: readonly CheckSpan[], now: number): boolean {
  return spans.some(s => {
    const w = checkWindowOf([s]); // one game's own window, S7 included
    return !!w && now >= w.fromMs && now < w.toMs;
  });
}

/**
 * How long a tournament screen waits before its next check, from the answer it last had (no extra read): LIVE_MS while a
 * game of today is live (`isLiveForChecking`), IDLE_MS on an event day otherwise, BEFORE_EVENT_MS before the event (only
 * the coaches portal's live schedule ever checks then; a public page's own gate stops it), and null — stop — once the
 * event is over or no longer published, whatever a caller's gate said when it was drawn. With no answer yet, LIVE_MS: the
 * first answer then sets the pace.
 */
export function tournamentCheckMs(
  data: { games?: readonly TournamentGameFacts[]; tournament?: { startDate?: string | null; endDate?: string | null; status?: string | null } | null } | null,
  today: string,
  now: number = Date.now(),
  timeZone?: string,
): number | null {
  if (!data) return LIVE_MS;
  const t = data.tournament;
  if (t?.status && t.status !== 'active') return null;
  if (t?.endDate && today > t.endDate) return null;
  if (t?.startDate && today < t.startDate) return BEFORE_EVENT_MS;
  return isLiveForChecking(tournamentDaySpans(data.games ?? [], today, timeZone), now) ? LIVE_MS : IDLE_MS;
}
