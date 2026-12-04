import 'server-only';
/**
 * lib/rep-first-season.ts — A CLUB TEAM'S FIRST SEASON, ONE PATH (Team Structure Stage 1, ruling 4 = A).
 *
 * "Start the first season" (`program-years/route.ts` POST) and Add team (when it is given birth years) both call this, so
 * the two can never drift: "{Y} Season", created ACTIVE, tryouts closed unless asked, the staff record written from the
 * team's memberships with the half-made season deleted if that fails, the second check against a double submit, and the
 * staff told. Extracted from the route verbatim (2026-12-04); never copy it.
 */
import { supabaseAdmin } from './supabase-admin';
import { getRepProgramYears, createRepProgramYear } from './db';
import { projectMembershipsOntoProgramYear } from './coach-membership';
import { tellClubTeamStaff } from './club-season-notify';
import { isLiveSeasonStatus } from './season-live';
import type { BornYears } from './born-years';
import type { RepProgramYear } from './types';

export type FirstSeasonResult =
  | { ok: true; programYear: RepProgramYear }
  | { ok: false; status: number; error: string; code?: string };

/** "2027 Season" — the name the first season takes when the club doesn't type one (Add team). */
export function firstSeasonName(year: number): string {
  return `${year} Season`;
}

export async function startFirstSeason(p: {
  org: { id: string; slug: string; name: string };
  team: { id: string; name: string };
  actorUserId: string;
  name: string;
  year: number;
  tryoutOpen?: boolean;
  tryoutDescription?: string | null;
  bornYears?: BornYears;
}): Promise<FirstSeasonResult> {
  const { org, team } = p;
  /**
   * ⚖ THE FIRST SEASON ONLY (Club Tier Stage 2, Ask 1 (a), owner 2026-09-28). This door made a
   * BLANK year beside a live one — no roster, budget plan, fee plan, opening balance or player
   * history links — and a Draft made this way became the coach's live season mid-year, emptying
   * their portal. Once a team has any season, the next one comes from Start next season (the roll,
   * `app/api/admin/rep-teams/teams/[teamId]/seasons`), which carries all five.
   */
  const existing = await getRepProgramYears(team.id);
  if (existing.length > 0) {
    return {
      ok: false, status: 409, code: 'season_exists',
      error: `${team.name} already has a season. Start the next one from the team’s current season, `
        + 'so its roster, budget, fee plan and opening balance come with it.',
    };
  }

  let programYear: RepProgramYear;
  try {
    // ⚠ LIVE FROM THE START: a season is live when it is draft or active, and "Draft" is no longer a
    // preparation state anywhere a club reads (Ask 1). The first season is created active.
    programYear = await createRepProgramYear(team.id, org.id, {
      name: p.name,
      year: p.year,
      status: 'active',
      tryoutOpen: p.tryoutOpen === true,
      tryoutDescription: p.tryoutDescription ?? null,
      bornYears: p.bornYears,
    });
  } catch (e) {
    if ((e as { code?: string } | null)?.code === '23505') {
      return { ok: false, status: 409, error: 'A program year for that calendar year already exists for this team' };
    }
    throw e;
  }
  // M1 (2026-08-16): the new season's staff RECORD is written from the team's memberships the
  // moment the year exists. Before this, a fresh year started with ZERO coach rows and the
  // admin re-added everyone by hand — under the old access model that was also a lock-out
  // window for the whole staff.
  //
  // ⚠ REVERT ON FAILURE, exactly like the rollover path — a draft year counts as LIVE for
  // every coach operation the moment it exists, so a year whose staff projection silently
  // failed would make the team look "between seasons" to its own staff (the ~54 write routes
  // and the live assignments list still read season rows) while memberships insist all is
  // well, and nothing self-heals team-wide. Deleting the year is clean: rows cascade with it.
  try {
    await projectMembershipsOntoProgramYear(team.id, org.id, programYear.id);
  } catch (e) {
    console.error('[first season] staff projection failed; deleting the half-created year:', e);
    await supabaseAdmin.from('rep_program_years').delete().eq('id', programYear.id);
    return {
      ok: false, status: 500,
      error: 'Could not set up coaching access for the new program year. Nothing was created — please try again.',
    };
  }
  /* ⚠ THE SECOND CHECK (review 2026-09-28). "No season yet" was read before the insert, so two
     submits at once (a double click, two tabs, two admins) can each create a "first" season in a
     different year — the unique (team, year) key catches only the same year. After the insert the
     team is read again: if an EARLIER-created open season exists, this one withdraws (the later of
     the two always loses, so exactly one survives in every interleaving). */
  try {
    const earlier = (await getRepProgramYears(team.id)).filter(s =>
      s.id !== programYear.id && isLiveSeasonStatus(s.status)
      && (s.createdAt < programYear.createdAt || (s.createdAt === programYear.createdAt && s.id < programYear.id)));
    if (earlier.length > 0) {
      await supabaseAdmin.from('rep_program_years').delete().eq('id', programYear.id);
      return {
        ok: false, status: 409, code: 'season_exists',
        error: `${team.name} already has the ${earlier[0].name}. Refresh to see where the team is now.`,
      };
    }
  } catch (e) {
    console.error('[first season] first-season re-check failed (season kept):', e);
  }

  // The coach is told (a coach invited before the team's first season is already on its staff).
  await tellClubTeamStaff({
    org, team, actorUserId: p.actorUserId, action: 'started', seasonName: programYear.name,
    tryoutsOpen: programYear.tryoutOpen,
  });
  return { ok: true, programYear };
}
