/**
 * venue-week-server.ts — the bookings at ONE venue in one week, named for ONE reader (Club seats Stage 1 Session 1B,
 * rulings 5 and 6; /legal 2026-12-18). The venue page's "This week" and its printed sheet read only this.
 *
 * Two reads the product already trusts, never a third way of naming a booking:
 *   · the reader's own Calendar (`readClubCalendar`) — the programs they open, named and linked as their Calendar names
 *     them, a team outside their levels already left off;
 *   · the club's booking pool (`readClubBookings`) — everything else at the venue, as the clash rule names another program
 *     (Ask 5: the team, the season, the tournament, the kind, the time — nothing more; a club event unnamed). A full field
 *     never reads as free because the reader can't open what holds it (the drawing's census, ask 6).
 * ⚖ A team outside a level-limited reader's levels reads "A team" (owner ruling 2026-12-18, question A — the Calendar's word).
 * ⚖ A tournament's games read as one row a day ("8 tournament games"), from the pool for every reader: the Calendar keys a
 *   tournament's day to its busiest venue, so this venue's share of it would otherwise go missing.
 */
import { readClubCalendar, type CalendarReader } from './club-calendar';
import { readClubBookings } from './venue-clash-lookup';
import type { ClubBooking } from './venue-clash';
import { addCalendarDays, orgDayKey, zonedWallClockToUtc } from './timezone';
import {
  weekRowForTournamentDay as tournamentDay, weekRowFromCalendar as fromCalendar, weekRowFromPool as fromPool,
  type VenueWeekRead, type VenueWeekRow,
} from './venue-week';

export async function readVenueWeek(reader: CalendarReader, venueId: string, monday: string): Promise<VenueWeekRead> {
  const from = monday;
  const to = addCalendarDays(monday, 6);
  const startMs = Date.parse(zonedWallClockToUtc(from, '00:00')!);
  const endMs = Date.parse(zonedWallClockToUtc(addCalendarDays(to, 1), '00:00')!);
  const inWeek = (b: { startMs: number }) => b.startMs >= startMs && b.startMs < endMs;

  const [cal, pool] = await Promise.all([
    readClubCalendar(reader, from, to),
    readClubBookings(reader.org.id, startMs, endMs),
  ]);
  const rows: VenueWeekRow[] = [];
  // Every booking the Calendar SHOWS this reader, called off included: the pool never adds a second row for one of them.
  const shown = new Set(cal.bookings.map(b => b.key));
  // A shared club slot is ONE Calendar booking (`oneBookingPerSharedSlot`): only its first team's key survives the merge,
  // so each team that shares it is covered here by team and start, never a second row for the same practice.
  const sharedSlot = new Set(cal.bookings.flatMap(b => (b.sharedWith ?? []).map(t => `team:${t.teamId}|${b.startMs}`)));
  for (const b of cal.bookings) {
    if (b.where.venueId !== venueId || b.program === 'tournament' || b.state) continue;
    rows.push(fromCalendar(b));
  }

  const repTeams = reader.repTeamIds ?? null;
  const hiddenTeam = (teamId: string) => !!repTeams && !repTeams.has(teamId);
  const tournamentGames = new Map<string, ClubBooking[]>();
  for (const b of pool.bookings) {
    if (b.venueId !== venueId || !inWeek(b)) continue;
    const calendarKey = cal.calendarKeyOf.get(b.key) ?? b.key;
    if (b.program === 'tournament') {
      // A club team's game the Calendar shows as the team's own row is that row (S6-06), never twice.
      if (calendarKey.startsWith('rep_event:') && shown.has(calendarKey)) continue;
      const k = `${b.owner}|${orgDayKey(new Date(b.startMs).toISOString())}`;
      tournamentGames.set(k, [...(tournamentGames.get(k) ?? []), b]);
      continue;
    }
    if (shown.has(calendarKey) || sharedSlot.has(`${b.owner}|${b.startMs}`)) continue;
    rows.push(fromPool(b, hiddenTeam));
  }
  for (const games of tournamentGames.values()) rows.push(tournamentDay(games));
  // A tournament day whose games have no time yet is on the Calendar only (the pool needs a time): kept for its reader.
  for (const b of cal.bookings) {
    if (b.program !== 'tournament' || !b.allDay || b.state || b.where.venueId !== venueId) continue;
    const tournamentId = b.key.startsWith('tday:') ? b.key.split(':')[1] : '';
    if (!tournamentGames.has(`tournament:${tournamentId}|${b.day}`)) rows.push(fromCalendar(b));
  }

  rows.sort((a, b) => a.startMs - b.startMs || a.who.localeCompare(b.who));
  return { from, to, rows, calendar: cal.programs.length > 0 };
}
