import 'server-only';
import { getTournamentsByOrg } from './db';
import { newsDoorOf, type NewsTournamentDoor } from './club-news-rules';
import { newsHasSomething } from './club-news-server';
import type { Organization } from './types';

/**
 * THE NEWS PAGE'S TOURNAMENT DOOR AND THE NEWS TAB (Club Website Stage 4, Session 4C; N3, N4, N5, E2).
 *
 * ⚖ The door reads the tournament's DATES, never its "running" mark (N4): it shows only while today is inside them
 *   (`tournamentHomeStatus(...) === 'live'`, the home's own Live now), and it is gone the day after the last day, even when the
 *   organizer left the tournament marked running. It opens that tournament's own News page in one tap (its other pages are
 *   one more), or its Overview when the organizer hid its News page. Tournament news and club news never mix (N5).
 */

/** The door for this club now (a failed read is no door, never the page). */
export async function readNewsTournamentDoor(org: Organization, today: string): Promise<NewsTournamentDoor | null> {
  try {
    return newsDoorOf(await getTournamentsByOrg(org.id), today);
  } catch (error) {
    console.error('[club-news] the tournament door read failed', { orgId: org.id, error });
    return null;
  }
}

/** The News tab (N3, E2): shown while the News page has a post, a coming event or a tournament door. The page answers
 *  whatever the tab says ("No news yet." with a way home); only the tab leaves. */
export async function newsTabShows(org: Organization, today: string): Promise<boolean> {
  if (await newsHasSomething(org, today)) return true;
  return (await readNewsTournamentDoor(org, today)) !== null;
}
