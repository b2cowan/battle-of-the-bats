/**
 * The schedule tests' fixture teams carry their age in their name for brevity ("13U AAA" → 13). This is a TEST fixture's
 * shorthand, nothing more: the product never reads an age out of a team's name (Team Structure AD-3) — the scheduler orders
 * teams by their live season's birth years (`clubTeamAge` in lib/club-schedule-engine.ts).
 */
export function fixtureAge(name: string): number | null {
  const m = /(\d{1,2})\s*U\b/i.exec(name) ?? /\bU\s*(\d{1,2})\b/i.exec(name);
  return m ? Number(m[1]) : null;
}
