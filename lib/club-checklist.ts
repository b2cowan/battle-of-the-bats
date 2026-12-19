import 'server-only';
import { loadFiscalSetting } from './club-fiscal-year-server';
import { fiscalYearOf } from './club-fiscal-year';
import { supabaseAdmin } from './supabase-admin';
import { planCarriesModule, type EntitlementOrg } from './module-entitlements';
import { memberDisplayName } from './member-names';
import { roleLabel } from './member-access';
import { tournamentToday } from './timezone';
import { listTeamsWithActiveHeadCoach } from './coach-membership';
import { houseLeagueRuns } from './club-schedule-server';
import { orderTeams, placeOr } from './team-order';
import { readTeamPlaces, PLACE_TEAM_COLUMNS, placeTeamOf } from './team-order-server';
import type { AgeOrg } from './team-age-group-server';

/**
 * THE CLUB'S SETUP CHECKLIST, computed on the server (A11; Stage 1 specimen 10).
 *
 * Eight steps, each with a REAL done condition read from the club's own data, and a door to the screen
 * that does the job. Before this the checklist was half-built: three steps had no button, the
 * accounting step could never be done, a rep club was asked to create a house-league season, and
 * Families was absent.
 *
 *   1 board    — at least one other ACTIVE Admin or Treasurer (the work isn't all the owner's)
 *   2 teams    — at least one active (non-archived) rep team
 *   3 coaches  — every active team has an active HEAD coach (team staff memberships, the access truth
 *                since 2026-08-16 — never the per-season projection); "n of m", naming the gaps
 *   4 venues   — at least one ACTIVE venue in the library (Scheduling end to end Stage 7, S7·3). A venue added from the Add
 *                permit form, House league's own-time form or the event window is the same row (one table, one add).
 *   5 permits  — at least one permit, OR a club schedule that has been sent: a club that handed out time it typed in is
 *                not stuck one short (S7·3, the third option was not chosen: nothing is stored for this)
 *   6 handout  — a club schedule has been SENT (`sent_at`) and is the club's own: a schedule that is a house league
 *                season's own time (`league_season_id`) is not the club handing time out. Every club sees all three of
 *                these (S7·3); a club that finished setup earlier is not special-cased (S7·5), so it reads 5 of 8.
 *   7 public   — a tagline AND a contact email are saved on the public page (F-XR-3: the step asks for both, so it
 *                ticks on both; the contact email is where families reach the club, and the "Stop these emails"
 *                page's reply fallback reaches nobody without it)
 *   8 budget   — the club budget has at least one line for the FISCAL year today falls in (Stage 3c — the one
 *                definition, lib/club-fiscal-year.ts; `budgetYear` is that year's NAME, "2026–27")
 *   families   — present (a Club inclusion), never a step that can be "done"
 *
 * House league and tournaments are two optional lines, never steps, for a club that runs neither.
 * Session 2's checklist screen renders this; the door for step 3 opens the first uncovered team's
 * Coaches page, whose header carries "Invite a coach" (Stage 2, ruling D10).
 */

export type ChecklistStepKey = 'board' | 'teams' | 'coaches' | 'venues' | 'permits' | 'handout' | 'public' | 'budget';

export type ChecklistStep = {
  key: ChecklistStepKey;
  done: boolean;
  /** Where the step's button goes (an admin path under /{org}/admin). */
  href: string;
  /** The facts the step's line states. Plain data — the screen writes the sentence. */
  detail: Record<string, unknown>;
};

export type ClubChecklist = {
  steps: ChecklistStep[];
  doneCount: number;
  totalSteps: number;
  allDone: boolean;
  families: { available: boolean; href: string };
  optional: {
    houseLeague: { runs: boolean; href: string };
    tournaments: { hosts: boolean; href: string };
  };
};

type Org = EntitlementOrg & AgeOrg & { id: string; slug: string };

export async function computeClubChecklist(org: Org): Promise<ClubChecklist> {
  const base = `/${org.slug}/admin`;
  // The fiscal year today falls in (Stage 3c, S3C-01) — never today's first four characters.
  const fiscal = fiscalYearOf(tournamentToday(), await loadFiscalSetting(org.id));
  const budgetYear = fiscal.name;

  const [boardRes, teamsRes, covered, siteRes, budgetRes, seasonsRes, tournamentsRes, venuesRes, permitsRes, sentRes, runsHouseLeague] = await Promise.all([
    supabaseAdmin.from('organization_members').select('user_id, role')
      .eq('organization_id', org.id).eq('status', 'active').in('role', ['admin', 'treasurer'])
      .order('accepted_at', { ascending: true }),
    supabaseAdmin.from('rep_teams').select(PLACE_TEAM_COLUMNS)
      .eq('org_id', org.id).eq('is_archived', false),
    // The access truth, through the module that owns it (the projection guard allows no other door).
    listTeamsWithActiveHeadCoach(org.id),
    supabaseAdmin.from('org_public_site_content').select('tagline, contact_email').eq('org_id', org.id).maybeSingle(),
    fiscal.id
      ? supabaseAdmin.from('org_budget_lines').select('id', { count: 'exact', head: true }).eq('fiscal_year_id', fiscal.id)
      : Promise.resolve({ count: 0, error: null }),
    // Any season counts, finished ones too: a club that ran one runs house league (an archived season, from before
    // Archive was retired in 9f·4, reads exactly as a completed one).
    supabaseAdmin.from('league_seasons').select('id', { count: 'exact', head: true })
      .eq('org_id', org.id),
    supabaseAdmin.from('tournaments').select('id', { count: 'exact', head: true })
      .eq('org_id', org.id).neq('status', 'archived'),
    // Stage 7: the three scheduling steps. Counts only: nothing about a venue, a permit or a schedule is read.
    supabaseAdmin.from('org_venues').select('id', { count: 'exact', head: true }).eq('org_id', org.id).eq('is_active', true),
    supabaseAdmin.from('org_permits').select('id', { count: 'exact', head: true }).eq('org_id', org.id),
    // parts-ok: only none vs some matters, and a sent part has a sent parent. A season's own time is not the club handing time out.
    supabaseAdmin.from('club_schedules').select('id', { count: 'exact', head: true })
      .eq('org_id', org.id).not('sent_at', 'is', null).is('league_season_id', null),
    // What the club runs now, for the hand-out sentence: a season that is not finished. The one test the schedule pages use;
    // it throws on a failed read, so it needs no entry in `failed` below.
    houseLeagueRuns(org.id),
  ]);
  const failed = [boardRes, teamsRes, siteRes, budgetRes, seasonsRes, tournamentsRes, venuesRes, permitsRes, sentRes].find(r => r.error);
  // A read that failed is not a step that is "not done" — the screen must not tell an owner a
  // finished step is waiting. Throw, and let the route answer an error the screen can show.
  if (failed?.error) throw failed.error;

  const board = boardRes.data ?? [];
  const boardNames = await Promise.all(board.slice(0, 3).map(async m => ({
    name: await memberDisplayName(org.id, m.user_id as string),
    role: roleLabel(m.role as string),
  })));

  // The club's one order (Team Structure Stage 3b): the door opens on the first team the Rep teams list shows uncovered.
  const read = (teamsRes.data ?? []).map(placeTeamOf);
  const placed = await readTeamPlaces(org, read);
  const teams = orderTeams(read, t => placeOr(placed.places, t.id, t.name), placed.ordered);
  const uncovered = teams.filter(t => !covered.has(t.id));

  // Step 3's door: the first uncovered team's Coaches page, where "Invite a coach" is. Coaches
  // belong to the team, not a season, so the door needs no season to open.
  const coachesHref = uncovered.length > 0
    ? `${base}/rep-teams/teams/${uncovered[0].id}/coaches`
    : `${base}/rep-teams`;

  const tagline = (siteRes.data?.tagline as string | null | undefined)?.trim() ?? '';
  // The club's PUBLIC contact email is the public-site editor's “Questions go to” field, saved on the public-site content —
  // not the account-level contact email on the organization row, which the editor never writes.
  const contactEmail = (siteRes.data?.contact_email as string | null | undefined)?.trim() ?? '';

  const steps: ChecklistStep[] = [
    {
      key: 'board',
      done: board.length > 0,
      // Members, with NOTHING open (owner, 2026-11-08): a first-time owner is about to choose roles, and the page's own
      // "What each role can open" table is what they read first — an invite window already open hid it behind a form.
      href: `${base}/org/members`,
      detail: { joined: boardNames, count: board.length },
    },
    {
      key: 'teams',
      done: teams.length > 0,
      href: `${base}/rep-teams`,
      detail: { activeTeams: teams.length },
    },
    {
      key: 'coaches',
      done: teams.length > 0 && uncovered.length === 0,
      href: coachesHref,
      detail: {
        withHeadCoach: teams.length - uncovered.length,
        activeTeams: teams.length,
        missing: uncovered.map(t => t.name),
      },
    },
    {
      key: 'venues',
      done: (venuesRes.count ?? 0) > 0,
      href: `${base}/permits/venues`,
      detail: { venues: venuesRes.count ?? 0 },
    },
    {
      key: 'permits',
      // A club that handed out time it typed in, with no permit on file, is not stuck one step short (S7·3).
      done: (permitsRes.count ?? 0) > 0 || (sentRes.count ?? 0) > 0,
      href: `${base}/permits`,
      detail: { permits: permitsRes.count ?? 0 },
    },
    {
      key: 'handout',
      done: (sentRes.count ?? 0) > 0,
      href: `${base}/schedules`,
      // What the club runs, so the sentence names only that: rep teams, house league, or both.
      detail: { runsRepTeams: teams.length > 0, runsHouseLeague, sent: sentRes.count ?? 0 },
    },
    {
      key: 'public',
      done: tagline.length > 0 && contactEmail.length > 0,
      href: `${base}/public-site`,
      detail: { hasTagline: tagline.length > 0, hasContactEmail: contactEmail.length > 0 },
    },
    {
      key: 'budget',
      done: (budgetRes.count ?? 0) > 0,
      href: `${base}/accounting/budget`,
      detail: { budgetYear, lines: budgetRes.count ?? 0 },
    },
  ];
  const doneCount = steps.filter(s => s.done).length;

  return {
    steps,
    doneCount,
    totalSteps: steps.length,
    allDone: doneCount === steps.length,
    families: { available: planCarriesModule(org, 'module_families'), href: `${base}/families` },
    optional: {
      houseLeague: { runs: (seasonsRes.count ?? 0) > 0, href: `${base}/house-league` },
      tournaments: { hosts: (tournamentsRes.count ?? 0) > 0, href: `${base}/tournaments` },
    },
  };
}
