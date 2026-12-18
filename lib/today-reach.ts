/**
 * lib/today-reach.ts — WHICH OF A PERSON'S HATS TODAY ASKS (One app R1, Session 1, 2026-12-17).
 *
 * Today reads each place through that place's own gate (lib/today.ts); this decides only which places are asked, from the
 * access contexts — the list that draws their workspace cards and the Workspaces menu:
 *   · staff     every club they are a member of (an organization card): its "This morning" counts and its events' worklist
 *   · officials every club they score or run the gate for (an official card): today's games, opened on their own screen
 *   · coaches   every club where they coach a team (a Coaches Portal card): their teams' next events
 * `scheduleReach` (Session 3) adds the house league coach and the free coach, whose rows are their own (no club card): Schedule
 * reads every hat through it, and Today's "Next" is that read's first rows — so Today asks those hats too.
 * A follow is not a hat. A PAUSED card (the club's plan no longer carries the portal) asks nothing: its screens are walled.
 * A person removed from a club has no card for it, so it is never asked.
 *
 * Pure, so the rule is tested without a database: tests/unit/one-app-today.test.ts.
 */

type ReachContext = { kind: string; orgId?: string; orgSlug?: string; paused?: string; destination: string };

export interface TodayReach {
  staffOrgs: string[];
  officials: { orgSlug: string; home: string }[];
  coaches: { orgId: string; orgSlug: string }[];
}

export function todayReach(contexts: readonly ReachContext[]): TodayReach {
  const live = contexts.filter(c => c.orgSlug && !c.paused);
  const staffOrgs = [...new Set(live.filter(c => c.kind === 'organization').map(c => c.orgSlug!))];
  const officials = [...new Map(live.filter(c => c.kind === 'tournament_official').map(c => [c.orgSlug!, { orgSlug: c.orgSlug!, home: c.destination }])).values()];
  const coaches = [...new Map(live.filter(c => c.kind === 'coaches_premium' && c.orgId).map(c => [c.orgId!, { orgId: c.orgId!, orgSlug: c.orgSlug! }])).values()];
  return { staffOrgs, officials, coaches };
}

/**
 * Schedule's hats (One app R1, Session 3), and so Today's "Next" (ruling 7): Today's, and two more it never asked before —
 * a house league coach (a card per team, read from their own coaching rows) and a free coach (the Coaches Portal's free
 * card, which carries no club). Each is only a flag: the read asks that person's own rows, never a club's.
 */
export function scheduleReach(contexts: readonly ReachContext[]): TodayReach & { leagueCoach: boolean; freeCoach: boolean } {
  return {
    ...todayReach(contexts),
    leagueCoach: contexts.some(c => c.kind === 'house_league_coach' && !c.paused),
    freeCoach: contexts.some(c => c.kind === 'coaches_basic' && !c.paused),
  };
}
