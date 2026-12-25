'use client';
/**
 * lib/team-calendar.ts
 * Public/fan calendar export — build an .ics of a single followed team's games
 * and trigger a download. Wraps the free `downloadICSFromInstants()` exporter so
 * parents can add "my team's games" to their phone in one tap.
 *
 * A tournament game is stored as a day and a clock at the HOSTING CLUB, so each is resolved to its instant in that
 * club's zone before it is written (2026-12-25). The file used to take the phone's zone: a 2:00 p.m. Toronto game saved
 * on a Vancouver phone landed at 5:00 p.m. in Toronto.
 */
import { downloadICSFromInstants, type ICSInstantEventInput } from './export/ics';
import { gameLengthMinutes } from './booking-length';
import { zonedWallClockToUtc, zoneTimeWords } from './timezone';
import { formatTime } from './utils';
import type { Game, Team, PublicTeam, Division } from './types';

const NIL_UUID = '00000000-0000-0000-0000-000000000000';

function resolveName(teams: PublicTeam[], id: string | undefined, placeholder: string | undefined | null): string {
  if (id && id !== NIL_UUID) {
    const found = teams.find(t => t.id === id);
    if (found) return found.name;
  }
  return placeholder ?? 'TBD';
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'team';
}

export interface TeamCalendarInput {
  team: Pick<Team, 'id' | 'name'>;
  games: Game[];
  teams: PublicTeam[];
  divisions: Division[];
  tournamentName: string;
  orgSlug: string;
  tournamentSlug: string;
  /** The hosting club's own clock. Required: a caller that forgot it would save every game at the wrong hour. */
  timeZone: string;
  /** The event's own game length, under a game's and its division's (`gameLengthMinutes`, the one chain). */
  eventMinutes: number | null | undefined;
}

/**
 * The followed team's games as calendar entries, in order. A cancelled game is kept and marked, so re-importing the
 * file corrects the old entry. A game with no time yet is an all-day entry on its day.
 */
export function teamScheduleEntries({
  team,
  games,
  teams,
  divisions,
  tournamentName,
  orgSlug,
  tournamentSlug,
  timeZone,
  eventMinutes,
}: TeamCalendarInput): ICSInstantEventInput[] {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.fieldlogichq.ca';

  const teamGames = games
    .filter(g => g.homeTeamId === team.id || g.awayTeamId === team.id)
    .filter(g => !!g.date)
    .sort((a, b) => (a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '')));

  return teamGames.map(game => {
    const isHome = game.homeTeamId === team.id;
    const opponent = isHome
      ? resolveName(teams, game.awayTeamId, game.awayPlaceholder)
      : resolveName(teams, game.homeTeamId, game.homePlaceholder);
    const division = divisions.find(d => d.id === game.divisionId);
    const divisionName = division?.name ?? '';
    const stage = game.isPlayoff ? (game.bracketCode || 'Playoff') : divisionName;
    const titleSuffix = stage ? ` — ${stage}` : '';

    const startsAt = zonedWallClockToUtc(game.date, game.time, timeZone);

    return {
      uid: game.id,
      title: `${team.name} vs ${opponent}${titleSuffix}`,
      startsAtIso: startsAt ?? `${game.date}T12:00:00.000Z`,
      durationHours: gameLengthMinutes(game.durationMinutes, division?.settings?.game_duration_minutes, eventMinutes) / 60,
      ...(startsAt ? {} : { allDay: { start: game.date, end: game.date } }),
      location: game.location || undefined,
      // One fact to a line, as the coach's feed writes its notes.
      description: [tournamentName, divisionName, startsAt && `${formatTime(game.time)} (${zoneTimeWords(timeZone)})`].filter(Boolean).join('\n'),
      url: `${origin}/${orgSlug}/${tournamentSlug}/schedule/${game.id}`,
      cancelled: game.status === 'cancelled',
    };
  });
}

/** Build the followed team's schedule and download it (the share sheet in the store app). */
export async function downloadTeamScheduleICS(input: TeamCalendarInput): Promise<void> {
  const events = teamScheduleEntries(input);
  if (events.length === 0) return;
  await downloadICSFromInstants(`${slugify(input.team.name)}-schedule.ics`, events, `${input.team.name}, ${input.tournamentName}`);
}
