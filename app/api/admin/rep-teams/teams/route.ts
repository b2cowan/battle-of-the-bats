import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { getRepTeams, createRepTeam, getNonArchivedRepTeamCount } from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { teamLimitRefusal } from '@/lib/team-cap';
import { getOrgFamilyRollup, EMPTY_TEAM_FAMILY_ROLLUP } from '@/lib/family-access';
import { DEFAULT_SPORT } from '@/lib/sports';
import { loadClubBoard } from '@/lib/club-team-board';
import { checkBornBody, type BornYears } from '@/lib/born-years';
import { clubSeasonYear, parseOptionalId } from '@/lib/team-age-group';
import { refuseLabel } from '@/lib/team-age-group-server';
import { orderTeams, pickAges } from '@/lib/team-order';
import { readLevelRunners, readTeamPlaces } from '@/lib/team-order-server';
import { startFirstSeason, firstSeasonName, type FirstSeasonResult } from '@/lib/rep-first-season';
import { auditClubTeam } from '@/lib/club-team-audit';
import { mayStartClubTeam } from '@/lib/club-team-access';

function gate(ctx: Awaited<ReturnType<typeof getAuthContextWithRole>>) {
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return forbidden();
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return forbidden();
  return null;
}

function slugify(s: string): string {
  return s.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export const GET = withObservability(async (req: Request) => {
  const url = new URL(req.url);
  const orgSlug = url.searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  const { searchParams } = url;
  const includeArchived = searchParams.get('archived') === 'true';

  // Scoped member: ignore caller ?group= and enforce their assigned group IDs
  // "Ungrouped" (`group=none`) means teams with NO group — it is not a group id. It used to go
  // straight into the uuid comparison, which failed and turned the list into a 500 + "Failed to
  // load" (Club Tier Readiness B06). It filters below instead.
  const groupParam = searchParams.get('group') || undefined;
  const ungrouped = groupParam === 'none';
  const groupFilter = ungrouped ? undefined : groupParam;
  /**
   * Chunk D 3.6 — how many families each team has actually connected, for the club.
   *
   * ONE grouped read for the whole org, not a query per row: this list already runs three
   * queries per team, and a fourth down a 30-team list is how a page starts timing out. It
   * needs only the org id, so it runs ALONGSIDE the team list rather than after it.
   */
  const [teams, familyByTeam] = await Promise.all([
    getRepTeams(ctx!.org.id, groupFilter, ctx!.repGroupIds ?? undefined),
    getOrgFamilyRollup(ctx!.org.id),
  ]);
  const visible = (includeArchived ? teams : teams.filter(t => !t.isArchived))
    .filter(t => !ungrouped || !t.groupId);

  // `?light=1` — the teams alone, for a picker (Document templates' "Applies to"): no board reads.
  // In the club's one order (Team Structure Stage 3b, tab 6): the picker heads each level's run of teams, never sorting itself.
  if (searchParams.get('light') === '1') {
    const lightPlaced = await readTeamPlaces(ctx!.org, visible, { levelScope: ctx!.repGroupIds });
    const ages = pickAges(visible, t => t.id, t => lightPlaced.places.get(t.id)!, lightPlaced.ordered);
    return NextResponse.json({
      teams: orderTeams(visible, t => lightPlaced.places.get(t.id)!, lightPlaced.ordered)
        .map(t => ({ team: { id: t.id, name: t.name, groupId: t.groupId, groupName: t.groupName, isArchived: t.isArchived, ...ages.get(t.id) } })),
    });
  }

  /**
   * THE HEALTH BOARD'S READ (Club Tier Stage 2, B08 / Ask 5) — one batched read for every team:
   * season + record, head coach, roster, next event, Documents, group. It replaced three queries a
   * team whose numbers did not mean what they seemed: the roster added up EVERY season's rows (a
   * team of 14 read 27), pending tryouts counted every season, and the season chip was simply the
   * highest year whatever its state. `activeYear`, `rosterCount` and `pendingTryouts` keep their
   * names for today's cards and now answer from the board's one rules (live season first).
   */
  // Team Structure Stage 3b: each team's PLACE in the one order (its level, its age group read from its season's birth years,
  // its label) — the teams are already narrowed to the reader's levels above, so the order never widens what they read.
  // A lead reads only their own levels' names (Stage 2a closed the levels read's leak; the pill must not reopen it), and
  // Run by (ruling ao) only for the levels this reader's teams are in; a lead's own levels say nothing.
  const [board, placed, runBy] = await Promise.all([
    loadClubBoard(ctx!.org.id, visible),
    readTeamPlaces(ctx!.org, visible, { levelScope: ctx!.repGroupIds }),
    readLevelRunners(
      ctx!.org.id,
      [...new Set(visible.map(t => t.groupId).filter((g): g is string => !!g))],
      ctx!.repGroupIds && ctx!.runsRepGroups ? ctx!.repGroupIds : [],
    ),
  ]);
  const summaries = orderTeams(visible, t => placed.places.get(t.id)!, placed.ordered).map(team => {
    const row = board.get(team.id)!;
    const place = placed.places.get(team.id)!;
    // pdfLook can carry a base64 crest (~hundreds of KB per team) and nothing on the admin
    // list reads it — stripped so a many-team club's listing doesn't ship megabytes of images.
    const teamJson = { ...team, pdfLook: undefined };
    return {
      team: teamJson,
      activeYear: row.season
        ? { id: row.season.id, name: row.season.name, year: row.season.year, status: row.season.status }
        : null,
      rosterCount: row.rosterCount ?? 0,
      pendingTryouts: row.pendingTryouts,
      family: familyByTeam.get(team.id) ?? { repTeamId: team.id, ...EMPTY_TEAM_FAMILY_ROLLUP },
      board: row,
      /** Null until the club checks its list (or when the age read failed). Otherwise the age group's name, or null with the
       *  reason ("Age not set"). Read by tournament entry's picker too. */
      age: placed.ordered ? { group: place.age?.name ?? null, reason: place.age ? null : place.ageNotSet } : null,
      place,
    };
  });

  // The season said once above the list (ruling e): the year most live seasons carry; none when no team has one.
  const liveYears = [...board.values()].map(r => (r.season?.isLive ? r.season.year : null)).filter((y): y is number => y != null);
  const seasonYear = liveYears.length > 0 ? clubSeasonYear(liveYears, new Date().getFullYear()) : null;
  return NextResponse.json({
    teams: summaries, ageGroupsChecked: placed.ageGroupsChecked, ordered: placed.ordered, levels: placed.levels, seasonYear, runBy,
  });
}, { route: '/api/admin/rep-teams/teams' });

export const POST = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  // ⚖ WHO STARTS A NEW TEAM (Club seats Stage 5, ask 5, owner 2026-12-30): the owner, an admin, or someone who runs EVERY level
  // (the head of rep teams). A head limited to some levels, a treasurer and a plain member are refused. The plan's team limit
  // below stops everyone alike. Bringing in a coach's own team stays the owner's and an admin's (org/team-links).
  if (!mayStartClubTeam(ctx!)) return forbidden();
  const runsTheClub = ctx!.role === 'owner' || ctx!.role === 'admin';

  const body = await req.json();
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : slugify(name);
  const sport = typeof body.sport === 'string' ? body.sport.trim() : DEFAULT_SPORT;

  if (!name || name.length > 100) {
    return NextResponse.json({ error: 'name is required and must be 100 characters or fewer' }, { status: 400 });
  }
  if (!slug) {
    return NextResponse.json({ error: 'slug is required' }, { status: 400 });
  }

  // Capacity enforcement (Club Repackaging 2026-06-22): a Club / Club · Association
  // subscription includes its whole coaching staff up to the plan's team cap. All team
  // types count equally. Block creating the (cap+1)th team and prompt the next step.
  // teamLimit is the effective cap (per-org override ?? plan band default); 9999 ≈ uncapped.
  const cap = ctx!.org.teamLimit;
  if (cap < 9999) {
    const currentCount = await getNonArchivedRepTeamCount(ctx!.org.id);
    if (currentCount >= cap) {
      // Structured next step (Stage 1b): the screen offers the move up in place, or "contact us".
      return teamLimitRefusal(ctx!.org.planId, cap, currentCount, { canMakeRoom: runsTheClub });
    }
  }

  // The group must be this club's own (Team Structure ask q, owner 2026-12-03). The PATCH on one team has always
  // checked this; create didn't, so a crafted request could file a new team under another club's group.
  const groupId = typeof body.groupId === 'string' && body.groupId ? body.groupId : null;
  if (body.groupId && !groupId) {
    return NextResponse.json({ error: 'Choose a level, or none.' }, { status: 400 });
  }
  if (groupId) {
    const { data: group, error: groupError } = await supabaseAdmin
      .from('rep_team_groups').select('id').eq('id', groupId).eq('org_id', ctx!.org.id).maybeSingle();
    if (groupError) throw groupError;
    if (!group) {
      return NextResponse.json({ error: 'That level isn’t one of this club’s.', code: 'group_not_found' }, { status: 400 });
    }
  }

  // The label (Team Structure Stage 1): an id, or none. The club's own and no clash: refuseLabel, below.
  const labelPick = parseOptionalId(body, 'labelId');
  if (!labelPick) return NextResponse.json({ error: 'Choose a label, or none.' }, { status: 400 });
  const labelId = labelPick.given ? labelPick.id : null;

  /**
   * The first season (ruling 4 = A): with birth years, Add team starts the team's first season through the SAME path as
   * "Start the first season" (lib/rep-first-season.ts). Left blank, the team is added with no season, as before.
   */
  const thisYear = new Date().getFullYear();
  const fs = body.firstSeason && typeof body.firstSeason === 'object' ? body.firstSeason as Record<string, unknown> : null;
  let firstSeason: { year: number; years: BornYears } | null = null;
  if (fs && (fs.bornFrom != null && fs.bornFrom !== '' || fs.bornTo != null && fs.bornTo !== '')) {
    const year = typeof fs.year === 'number' ? Math.floor(fs.year) : NaN;
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return NextResponse.json({ error: 'Choose the year of the team’s first season.' }, { status: 400 });
    }
    const born = checkBornBody(fs.bornFrom, fs.bornTo, thisYear);
    if (!born.ok) return NextResponse.json({ error: born.held }, { status: 400 });
    firstSeason = { year, years: born.years };
  }

  // The label: the club's own, and — once the list is checked and the team has birth years — no other team of this level
  // already carrying it in the same age group and season year (one rule for every door: lib/team-age-group-server.ts).
  if (labelId) {
    const refused = await refuseLabel(ctx!.org, {
      labelId, groupId, sport, years: firstSeason?.years ?? null, seasonYear: firstSeason?.year ?? null,
    });
    if (refused) return NextResponse.json(refused.body, { status: refused.status });
  }

  let team: Awaited<ReturnType<typeof createRepTeam>>;
  try {
    // ⚖ A club team's age is read from its birth years, never typed: no `division` is written (Team Structure Stage 1).
    team = await createRepTeam(ctx!.org.id, {
      name,
      slug,
      sport,
      division: null,
      description: body.description?.trim() || null,
      color: body.color?.trim() || null,
      groupId,
      labelId,
    });

    // Club Repackaging (2026-06-22): the per-team "$19/team beyond 3" Stripe meter is
    // retired. A Club / Club · Association subscription includes its whole coaching staff
    // up to the plan's team cap — no per-team charge to sync. Capacity is enforced by the
    // teamLimit guard at create time (above), not billed per team.
  } catch (e: any) {
    if (e?.code === '23505') {
      return NextResponse.json({ error: 'A team with that slug already exists for this org' }, { status: 409 });
    }
    // The database's same-club guard (mig 596): a level or label deleted or moved since it was read.
    if (e?.code === 'RT001' || e?.code === 'RT002') {
      return NextResponse.json({ error: 'That level or label isn’t one of this club’s. Refresh and try again.' }, { status: 400 });
    }
    throw e;
  }

  // Walk §624 call 5 (owner 2026-12-04): adding a team is on the owner's Audit log too (whoever added it).
  await auditClubTeam(ctx!, team, 'club_team_added');

  if (!firstSeason) return NextResponse.json({ team, seasonStarted: false }, { status: 201 });

  // ⚠ The team is kept whatever happens to its season: never delete a team the club just made. A failed season says so.
  let started: FirstSeasonResult;
  try {
    started = await startFirstSeason({
      org: ctx!.org, team, actorUserId: ctx!.user.id,
      name: firstSeasonName(firstSeason.year), year: firstSeason.year, bornYears: firstSeason.years,
    });
  } catch (e) {
    console.error('[rep-teams POST] the first season failed; the team is kept:', e);
    started = { ok: false, status: 500, error: 'The season could not be started.' };
  }
  if (!started.ok) {
    return NextResponse.json({ team, seasonStarted: false, seasonError: started.error }, { status: 201 });
  }
  return NextResponse.json({ team, seasonStarted: true, programYear: started.programYear }, { status: 201 });
}, { route: '/api/admin/rep-teams/teams' });
