/**
 * lib/game-calendar.ts — ONE tournament game into the person's own calendar (One app C4-A, 2026-12-30: the game page's
 * "Add to calendar"). The entry is written on the server, in the hosting club's own clock (`zonedWallClockToUtc`), so a
 * phone in another zone saves the right hour; a game with no time yet is an all-day entry on its day.
 *
 * `addGameToCalendar` is the ONE place that decides HOW it gets there. Today it is a calendar file: a phone browser opens
 * it, the store app hands it to the phone's share sheet (lib/export/deliver-file.ts). The owner asked for the file "for
 * now" (2026-12-30): if a file is not one clear step inside the Android app, only this function changes there, to a Google
 * Calendar page with the game filled in. Nothing else on the page knows which it is.
 */
import { downloadICSFromInstants, type ICSInstantEventInput } from './export/ics';
import { zonedWallClockToUtc, zoneTimeWords } from './timezone';
import { formatTime } from './utils';
import type { Game } from './types';

/** An entry without its link, which only the browser can address (a club may be on its own web address). */
export type GameCalendarEntry = Omit<ICSInstantEventInput, 'url'>;

export function gameCalendarEntry({ game, awayName, homeName, division, round, minutes, place, tournamentName, timeZone }: {
  game: Pick<Game, 'id' | 'date' | 'time'>; awayName: string; homeName: string; division: string; round: string;
  /** The page's own length for this game (`gameLengthMinutes`), so the page and the entry never disagree. */
  minutes: number;
  place: string | null; tournamentName: string;
  /** The hosting club's clock. Required: without it a game would be saved at the wrong hour. */
  timeZone: string;
}): GameCalendarEntry {
  const startsAt = zonedWallClockToUtc(game.date, game.time, timeZone);
  return {
    // The game's own id, as the team's calendar file uses: adding both leaves one entry, not two.
    uid: game.id,
    title: `${awayName} vs ${homeName}`,
    startsAtIso: startsAt ?? `${game.date}T12:00:00.000Z`,
    durationHours: minutes / 60,
    ...(startsAt ? {} : { allDay: { start: game.date, end: game.date } }),
    location: place ?? undefined,
    description: [tournamentName, `${division}, ${round}`, startsAt && `${formatTime(game.time)} (${zoneTimeWords(timeZone)})`].filter(Boolean).join('\n'),
  };
}

export async function addGameToCalendar(entry: GameCalendarEntry, gameHref: string): Promise<void> {
  // Named for the game: the person sees this name in the phone's own share sheet or their downloads.
  await downloadICSFromInstants(`${entry.title.slice(0, 100)}.ics`, [{ ...entry, url: `${window.location.origin}${gameHref}` }], entry.title);
}
