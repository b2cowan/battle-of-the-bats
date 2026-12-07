import 'server-only';
import { getDivisionsForSeason, getLeagueSeasons, getRepTeams } from './db';
import { isPublicLeagueSeason } from './league-game-changes-server';
import { clubTeamBands, runningLeagueSeason, teamRowAgeGroup, teamRowDivision, type TeamBand } from './club-site-home';
import { isAgeListChecked, readClubTeamAges, shownAgeGroup } from './team-age-group-server';
import { ageOrDivision } from './team-order';
import { getClubTeamGroups, readClubTryouts } from './club-tryouts';
import { bornFactsOf, hasBornYears, type BornFacts } from './club-born-public';
import { seasonPhrase } from './season-phrase';
import { bornYearsOf } from './born-years';
import { hasModuleEntitlement } from './module-entitlements';
import { tournamentToday } from './timezone';
import { takesSignups } from './league-registration-state';
import { orgHref } from './club-base';
import type { Organization } from './types';

/**
 * A CLUB'S LISTED TEAMS, ONE READ FOR BOTH PAGES THAT SHOW THEM (Club Tier Stage 4b-2a): the home's team grid and the
 * Teams page. Every team that is not archived, under the club's own groups (`clubTeamBands`), each with whether its
 * tryouts are open — the one tryout rule, read once with the Tryouts page and Open now (`readClubTryouts`), so they can never
 * disagree. An archived team is not listed; its page still opens for old links.
 *
 * Stage 4c-2: each team also carries its birth years — its LIVE season's pair (the season the tryouts read names), read
 * under the club's cut-off for the team's sport (`bornFactsOf`). A team with none, or whose live season has no pair,
 * carries empty facts and shows no line.
 *
 * Team Structure Stage 1: once the club has checked its age list (`ageGroupsCheckedAt`) a row's line is the team's age group,
 * READ from its season's birth years in ONE batched read for every listed team — never from a name; until then it is the
 * typed division, as before.
 */
export interface ClubListedTeam {
  name: string;
  slug: string;
  groupId: string | null;
  /** The age group (checked list) or the typed division (before), only where the band does not already say it (End state 2). */
  division: string | null;
  tryoutsOpen: boolean;
  born: BornFacts;
}

export async function readClubTeams(
  orgId: string,
  cutoffs: Organization['birthdayCutoffs'],
  ageGroupsCheckedAt?: Organization['ageGroupsCheckedAt'],
): Promise<{ bands: TeamBand<ClubListedTeam>[]; count: number }> {
  // A failed tryout read costs the "Tryouts open" chips and the birth years, never the list.
  const [teams, groups, tryouts] = await Promise.all([
    getRepTeams(orgId),
    getClubTeamGroups(orgId),
    readClubTryouts(orgId, tournamentToday()).then(r => r.teams, () => []),
  ]);
  const open = new Set(tryouts.filter(t => t.standing.state === 'open').map(t => t.slug));
  const bySlug = new Map(tryouts.map(t => [t.slug, t]));
  const shown = teams.filter(t => !t.isArchived);
  const ageOrg = { id: orgId, birthdayCutoffs: cutoffs, ageGroupsCheckedAt };
  const checked = isAgeListChecked(ageOrg);
  // A failed age read costs the line, never the list.
  const ages = checked && shown.length > 0
    ? await readClubTeamAges(ageOrg, { teamIds: shown.map(t => t.id) }).catch(() => null)
    : null;
  const listed = shown.map((t): ClubListedTeam => {
    const live = bySlug.get(t.slug);
    // The one "age group or Division" decision (Team Structure Stage 3b, ruling an); each keeps its own repeat check here.
    const read = ages?.get(t.id);
    const shownAge = ageOrDivision(checked, ages && read ? { group: shownAgeGroup(ageOrg, read) } : null, t.division);
    return {
      name: t.name,
      slug: t.slug,
      groupId: t.groupId,
      division: shownAge.kind === 'age' ? teamRowAgeGroup(shownAge.name, t.groupName)
        : shownAge.kind === 'division' ? teamRowDivision(shownAge.text, t.groupName, t.name)
        : null,
      tryoutsOpen: open.has(t.slug),
      born: bornFactsOf(live?.bornYears ?? { from: null, to: null }, cutoffs, t.sport),
    };
  });
  return { bands: clubTeamBands(listed, groups), count: listed.length };
}

/** A house-league division a Born in pick can add to the Teams page: "U13 house league" over its line and season. */
export interface ClubListedDivision {
  id: string;
  /** The division's name as the club typed it ("U13"); the row says "{name} house league". */
  name: string;
  born: BornFacts;
}

export interface ClubLeagueDivisions {
  /** Where a row goes: the registration while it is open, else the season's page. */
  href: string;
  /** "2027 season", from the season's name (`seasonPhrase`, Convention 3). */
  seasonWords: string;
  divisions: ClubListedDivision[];
}

/**
 * The divisions of the house-league season the home names (the one running — `runningLeagueSeason`; a draft season is
 * never public), each read under the cut-off for the season's sport. Only a division that carries years is returned:
 * the Teams page lists divisions only under a Born in pick, and a division with no years says nothing about an age, so
 * it would be the same noise under every pick. Null when the club runs no house league or none is running.
 */
/** `base` (Stage 4e): `{ ownHost: true }` on a club's own web address, so the season's link reads `/league/...`. Left out = our host. */
export async function readClubLeagueDivisions(org: Organization, orgSlug: string, ownBase?: { ownHost: boolean }): Promise<ClubLeagueDivisions | null> {
  if (!hasModuleEntitlement(org, 'module_house_league')) return null;
  const seasons = (await getLeagueSeasons(org.id)).filter(isPublicLeagueSeason);
  const season = runningLeagueSeason(seasons);
  if (!season) return null;
  const divisions = (await getDivisionsForSeason(season.id))
    .map((d): ClubListedDivision => ({ id: d.id, name: d.name, born: bornFactsOf(bornYearsOf({ born_from_year: d.bornFromYear, born_to_year: d.bornToYear }), org.birthdayCutoffs, season.sport) }))
    .filter(d => hasBornYears(d.born));
  if (divisions.length === 0) return null;
  const base = orgHref({ slug: orgSlug, ownHost: !!ownBase?.ownHost }, `/league/${season.slug}`);
  return {
    // The register door only while the form takes a sign-up (its dates and status together, 9b-1 Part 4).
    href: takesSignups(season) ? `${base}/register` : base,
    seasonWords: seasonPhrase(season.name),
    divisions,
  };
}
