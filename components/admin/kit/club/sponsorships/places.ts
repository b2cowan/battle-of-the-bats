/**
 * The Sponsors tab's "Shows on" pick list (Board Ready Stage 6, Part 1; round 1 tab 8). A place's NAME is `placeName`
 * (lib/club-sponsorships.ts: a finished tournament reads "Spring Classic 2025, finished", §7a ruling 7). Pure, and it
 * imports the library by relative path so the node test runner can load it (as `member-summary.ts` does).
 */
import { eventDates, eventName, tournamentDates, tournamentName, type SponsorPlaceKind } from '../../../../../lib/club-sponsorships';
import type { PlaceTargets } from './api';

export { placeName } from '../../../../../lib/club-sponsorships';

/** The pick list's value for a place: `club`, or `division:{id}` and so on. */
export const placeKey = (p: { kind: SponsorPlaceKind; targetId: string | null }) => (p.kind === 'club' ? 'club' : `${p.kind}:${p.targetId}`);
export function placeFromKey(key: string): { kind: SponsorPlaceKind; targetId: string | null } {
  if (key === 'club') return { kind: 'club', targetId: null };
  const [kind, targetId] = key.split(':') as [SponsorPlaceKind, string];
  return { kind, targetId };
}

/**
 * Stage 5D walk call 5: picking a club event fills in that event's own last day, so the sponsor leaves About by itself once the
 * event is over (a place with no last day keeps it there). `fromId` and `toId` are the event ids before and after the pick (null
 * when the place is not an event). The club's own typed day is never overwritten: only an empty field, or the day the PREVIOUS
 * pick put there, is replaced (and cleared when the pick moves off an event). The club can still clear or change it. The day is
 * copied at pick time; it does not follow the event if its dates move later.
 */
export function endsOnAfterPick(t: Pick<PlaceTargets, 'events'>, fromId: string | null, toId: string | null, current: string): string {
  const eventDay = (id: string | null) => (id ? t.events.find(e => e.id === id)?.endsOn ?? '' : '');
  if (current && current !== eventDay(fromId)) return current;
  return eventDay(toId);
}

/** The event id of a place key, or null when the place is not an event. */
export const eventIdOfKey = (key: string): string | null => {
  const p = placeFromKey(key);
  return p.kind === 'event' ? p.targetId : null;
};

/**
 * The pick list: the club, then the live divisions, teams, tournaments and events (a finished season's stay only on a place that
 * has one). Each is a NAME and a SUB-LINE — the portal's two-line dropdown (`SublinedChoice`) draws the name bold with the
 * season (and division) quiet beneath it, where a native select had to run them together in one string.
 */
export function placeOptions(t: PlaceTargets, keep: readonly string[] = []) {
  const keepSet = new Set(keep);
  const ok = <T extends { id: string; live: boolean }>(kind: SponsorPlaceKind, list: T[]) => list.filter(x => x.live || keepSet.has(`${kind}:${x.id}`));
  return {
    divisions: ok('division', t.divisions).map(d => ({ key: `division:${d.id}`, name: `${d.name} division`, sub: d.seasonName })),
    teams: ok('team', t.teams).map(x => ({ key: `team:${x.id}`, name: x.name, sub: `${x.divisionName} · ${x.seasonName}` })),
    // Ruling 8: its dates on the grey line (two years of one event read apart); ruling 7: a finished one says so.
    tournaments: ok('tournament', t.tournaments).map(x => ({
      key: `tournament:${x.id}`, name: tournamentName(x), sub: tournamentDates(x),
    })),
    // Stage 5D (S13): a club event shown to everyone; its dates on the grey line, as a tournament's.
    events: ok('event', t.events).map(x => ({ key: `event:${x.id}`, name: eventName(x), sub: eventDates(x) })),
  };
}
