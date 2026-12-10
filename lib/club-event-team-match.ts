/**
 * THE BOTH-LISTS MATCH (Board Ready Stage 5 Part 5 Session 2, ruling 41): a name on a sent team list that is also on a family
 * sign-up coming, matched by NAME ONLY (never merged, never a person's record). Plain, so a test reads it without the database.
 * A child's family sign-up may carry only a last initial, so a one-letter last name matches by its first letter.
 */
export function bothListNames(
  teams: readonly { teamName: string; people: readonly { first: string; last: string; coming: boolean }[] }[],
  families: readonly { contactName: string; people: readonly { firstName: string; lastName: string; coming: boolean }[] }[],
): { name: string; team: string; family: string }[] {
  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\.$/, '');
  // Each family person once, by first name (the first family to carry a name wins, as before).
  const byFirst = new Map<string, { last: string; family: string }[]>();
  for (const fam of families) for (const y of fam.people) {
    if (!y.coming) continue;
    const k = norm(y.firstName);
    (byFirst.get(k) ?? byFirst.set(k, []).get(k)!).push({ last: norm(y.lastName), family: fam.contactName });
  }
  const out: { name: string; team: string; family: string }[] = [];
  for (const t of teams) for (const x of t.people) {
    if (!x.coming) continue;
    const last = norm(x.last);
    const f = byFirst.get(norm(x.first))?.find(y => y.last === last || ((y.last.length === 1 || last.length === 1) && y.last[0] === last[0]));
    if (f) out.push({ name: `${x.first} ${x.last}`, team: t.teamName, family: f.family });
  }
  return out;
}

