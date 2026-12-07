import { sameKey } from './utils';
import { ageOrDivision } from './team-order';

/**
 * Add our teams (Club Tier Stage 7b): "a division picks itself when its name matches the team's". Never a guess beyond what is
 * below: a wrong division is worse than an empty one, and the field then says "Choose a division".
 *
 * ⚖ NOTHING IS READ OUT OF A TEAM'S NAME (Team Structure AD-3, Stage 1, 2026-12-04). The second step that looked for a division
 * name INSIDE the team's name ("15U" in "15U AA") is gone, for every club.
 *
 *   · Until the club checks its age list (`age` null): today's Division step only — the rep team's own division word ("15U")
 *     matches a division of exactly that name.
 *   · Once it is checked (`age` given): the team's AGE GROUP, read from its birth years — a division whose name is the age
 *     group's name, else the ONE division whose `maxAge` is the age group's oldest age. Anything else picks nothing. A team with
 *     no age group is not offered at all (the window says "Set its birth years to enter").
 */
export type OwnTeamAge = { group: string | null; groupOldestAge: number | null };

export function matchOwnTeamDivision(
  team: { division: string | null; age?: OwnTeamAge | null },
  divisions: ReadonlyArray<{ id: string; name: string; maxAge?: number | null }>,
): string | null {
  const one = (found: ReadonlyArray<{ id: string }>) => (found.length === 1 ? found[0].id : null);
  // The one "age group or Division" decision (Team Structure Stage 3b, ruling an): `age` is given only once the club checks.
  const shown = ageOrDivision(!!team.age, team.age, team.division);
  if (shown.kind === 'age') {
    const named = one(divisions.filter(d => sameKey(d.name) === sameKey(shown.name)));
    if (named) return named;
    const oldest = team.age?.groupOldestAge;
    return oldest == null ? null : one(divisions.filter(d => d.maxAge != null && d.maxAge === oldest));
  }
  if (shown.kind !== 'division') return null;
  const own = sameKey(shown.text);
  return own ? one(divisions.filter(d => sameKey(d.name) === own)) : null;
}
