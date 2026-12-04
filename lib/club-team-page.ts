/**
 * lib/club-team-page.ts — THE PUBLIC TEAM PAGE'S RECIPE (Club Tier Stage 4b-2a; End state 3, ruled 2026-10-19).
 *
 * The name, its division and season → the tryout door (or one quiet sentence) → the schedule, when the coach
 * chose Public link → Coaches → About the team. A part with nothing to show is absent. No Past seasons list (DC-07).
 * Coaches (Club Tier 4c-2 Part B) lists only coaches who turned on their own name switch — name and role only — and is
 * absent when none has. Pure, so the absences are unit-tested.
 */

export type TeamPagePart = 'photo' | 'concluded' | 'tryoutDoor' | 'tryoutQuiet' | 'schedule' | 'news' | 'about' | 'coaches';

/** The page's parts in phone order. An archived team's page still opens for old links, says it has concluded, and offers
 *  no tryout part at all (a "not taking sign-ups right now" would promise a later). The team photo (Stage 3 Pass 2, F1) comes
 *  first, under the name, and only when the one photo rule says it shows; an archived team shows none. */
export function teamPageParts(has: {
  photo?: boolean; archived: boolean; tryoutOpen: boolean; schedule: boolean; about: boolean; coaches?: boolean;
  /** The team's News card (Club Website Stage 4, N18): its newest posts. After the schedule on a phone; under the tryout
   *  part in the side column at a desk. An archived team's page keeps it: a post filed under it is still up. */
  news?: boolean;
}): TeamPagePart[] {
  const out: TeamPagePart[] = [];
  if (has.photo && !has.archived) out.push('photo');
  if (has.archived) out.push('concluded');
  else out.push(has.tryoutOpen ? 'tryoutDoor' : 'tryoutQuiet');
  if (has.schedule && !has.archived) out.push('schedule');
  if (has.news) out.push('news');
  // Coaches before About, as End state › 3 draws it. An archived team's page names no coaches: the program has
  // concluded, and a seat on it is not a current one.
  if (has.coaches && !has.archived) out.push('coaches');
  if (has.about) out.push('about');
  return out;
}

/** Whether a team's public schedule draws anything: a view the coach made public AND at least one entry in it. The page
 *  decides its schedule part (and so its desk's two columns) from this, never from the view existing alone — a team with
 *  no games yet left an empty main column at a desk (club layout census, 2026-11-05). The schedule section asks the same. */
export function teamScheduleShows(view: { entries: readonly unknown[] } | null | undefined): boolean {
  return !!view && view.entries.length > 0;
}

/** "Provincial AAA · 2026 season" — either part alone, or nothing. The first part is the team's age group once the club
 *  has checked its list (read server-side from birth years, Team Structure Stage 1), else today's typed division. */
export function teamMetaLine(division: string | null | undefined, seasonYear: number | null | undefined): string | null {
  const parts = [division?.trim() || null, seasonYear ? `${seasonYear} season` : null].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : null;
}

/** How many coming events show before "Show the rest of the season". */
export const SCHEDULE_SHOWN = 4;

/**
 * The season's events split at now (C3): what is over folds into "Earlier this season" above Up next; then the next
 * few; then the rest on demand. An event is over when it has ENDED — a game in progress stays in view (a family arriving
 * late still finds it); one with no end time is over once it has started, the rule that picks Up next
 * (`lib/family-view.ts` findNextUpId) — unless it is LIVE (`lib/club-game-live.ts`, Stage 1 G7), which keeps it in view
 * through its live window. Instants, so it is right in every zone. A cancelled event stays where its date
 * puts it (C9).
 */
export function splitPublicSchedule<T extends { startsAt: string; endsAt?: string | null; live?: boolean }>(
  entries: readonly T[],
  now: number = Date.now(),
  shown: number = SCHEDULE_SHOWN,
): { earlier: T[]; upcoming: T[]; later: T[] } {
  const sorted = [...entries].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const over = (e: T) => !e.live && Date.parse(e.endsAt ?? e.startsAt) < now;
  const coming = sorted.filter(e => !over(e));
  return { earlier: sorted.filter(over), upcoming: coming.slice(0, shown), later: coming.slice(shown) };
}
