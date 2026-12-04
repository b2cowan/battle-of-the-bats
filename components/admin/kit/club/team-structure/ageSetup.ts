/**
 * What the two Team Structure windows share (Stage 1): the club's age setup as GET /api/admin/rep-teams/age-groups returns
 * it, and the counts and born lines read from it with lib/team-age-group.ts. A team is counted from its own birth years
 * and its own sport's cut-off; nothing is read from a name (AD-3).
 */
import { cutoffFor, bornMeta, type BornYears, type Cutoff } from '@/lib/born-years';
import { sportLabel } from '@/lib/sports';
import { teamAgeGroup, bornOfAges, type AgeGroup, type AgeGroupDraft, type AgeSpan } from '@/lib/team-age-group';

export type SetupTeam = {
  id: string; name: string; sport: string; groupId: string | null; labelId: string | null;
  seasonYear: number | null; years: BornYears; span: AgeSpan | null;
};
export type AgeSetup = {
  checked: boolean;
  seasonYear: number;
  cutoffs: Record<string, Cutoff>;
  list: AgeGroup[];
  labels: { id: string; name: string; displayOrder: number }[];
  levels: { id: string; name: string; displayOrder: number }[];
  teams: SetupTeam[];
};

/** A draft has no ids yet; the windows give each one a stable key. */
export const withKeys = (drafts: readonly AgeGroupDraft[]): AgeGroup[] =>
  drafts.map((d, i) => ({ id: `draft-${i}-${d.oldestAge}`, ...d }));

/** Each age group's team count, and how many teams have no birth years or fall outside (the check window's line). */
export function countTeams(setup: Pick<AgeSetup, 'teams' | 'cutoffs'>, list: readonly AgeGroup[]) {
  const byGroup = new Map<string, number>();
  let noYears = 0;
  let outside = 0;
  for (const t of setup.teams) {
    const r = teamAgeGroup(list, t.years, t.seasonYear, cutoffFor(setup.cutoffs, t.sport));
    if (r.group) byGroup.set(r.group.id, (byGroup.get(r.group.id) ?? 0) + 1);
    else if (t.seasonYear == null || (t.years.from == null && t.years.to == null)) noYears += 1;
    else outside += 1;
  }
  return { byGroup, noYears, outside, fit: setup.teams.length - noYears - outside };
}

/** The spans the proposal is made from: each team's own read ages, as the server read them. */
export const teamSpans = (setup: Pick<AgeSetup, 'teams'>): AgeSpan[] => setup.teams.flatMap(t => (t.span ? [t.span] : []));

/** The sports the club's teams play (one "born" line each in a two-sport club). */
export const clubSports = (setup: Pick<AgeSetup, 'teams'>): string[] =>
  [...new Set(setup.teams.map(t => t.sport))].sort();

/** "born 2016–2017" for one sport; "Softball: born …" per sport when the club plays two. */
export function bornLines(g: Pick<AgeGroup, 'youngestAge' | 'oldestAge'>, setup: Pick<AgeSetup, 'teams' | 'cutoffs' | 'seasonYear'>): string[] {
  const sports = clubSports(setup);
  const one = (sport: string | null) => bornMeta(bornOfAges(g, setup.seasonYear, cutoffFor(setup.cutoffs, sport)), cutoffFor(setup.cutoffs, sport)) ?? '';
  if (sports.length <= 1) return [one(sports[0] ?? null)];
  return sports.map(s => `${sportLabel(s)}: ${one(s)}`);
}
