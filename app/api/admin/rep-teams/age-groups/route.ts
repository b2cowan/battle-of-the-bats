import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveClubRepTeams } from '@/lib/club-team-route';
import { mayStartClubTeam } from '@/lib/club-team-access';
import { forbidden } from '@/lib/api-auth';
import { getRepTeamGroups } from '@/lib/db';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { writeOrgAudit } from '@/lib/org-audit';
import { checkAgeGroupInput, clubSeasonYear } from '@/lib/team-age-group';
import {
  loadAgeList, loadTeamLabels, readClubTeamAges, isAgeListChecked,
} from '@/lib/team-age-group-server';

/**
 * The club's age list (Team Structure Stage 1). GET is what the "Check your age groups" window and the "Levels and age
 * groups" window read: the stored list, the labels, the levels, the checked mark, the season year, the cut-offs and every
 * team's read birth years (so a window can count teams against a proposal or a draft without asking again). Never a
 * team's name to read from (AD-3): names come back only to be SHOWN in a refusal or a count.
 *
 * POST adds one age group, owner or admin, only once the list is checked (before it, the check stores the whole list).
 */
export const GET = withObservability(async (req: Request) => {
  // It lists EVERY team with its birth years, and a member limited to some levels must not read the rest (review 2026-12-04).
  // The owner and admins (the two windows and Add a team), and someone who runs every level (Add a team: Club seats Stage 5B,
  // ask 5), who already reads every team. The POST below stays the owner's and an admin's.
  const g = await resolveClubRepTeams(req, { write: false });
  if ('error' in g) return g.error;
  if (!mayStartClubTeam(g.ctx)) return forbidden();
  const { org } = g.ctx;
  const list = await loadAgeList(org.id);
  const [labels, levels, reads] = await Promise.all([loadTeamLabels(org.id), getRepTeamGroups(org.id), readClubTeamAges(org, { list })]);
  // The year most of the club's live seasons carry (ruling 4: Add team's and the check window's season), else this year.
  const seasonYear = clubSeasonYear([...reads.values()].filter(r => r.live && r.seasonYear != null).map(r => r.seasonYear!), new Date().getFullYear());
  return NextResponse.json({
    checked: isAgeListChecked(org),
    seasonYear,
    cutoffs: org.birthdayCutoffs ?? {},
    list,
    labels,
    levels: levels.map(l => ({ id: l.id, name: l.name, displayOrder: l.displayOrder })),
    teams: [...reads.values()].map(r => ({
      id: r.teamId, name: r.name, sport: r.sport, groupId: r.groupId, labelId: r.labelId,
      seasonYear: r.seasonYear, years: r.years, span: r.span,
    })),
  });
}, { route: '/api/admin/rep-teams/age-groups' });

export const POST = withObservability(async (req: Request) => {
  const g = await resolveClubRepTeams(req, { write: true });
  if ('error' in g) return g.error;
  const { ctx } = g;
  if (!isAgeListChecked(ctx.org)) {
    return NextResponse.json({ error: 'Check your age groups first.', code: 'not_checked' }, { status: 409 });
  }
  const body = await req.json().catch(() => ({}));
  const list = await loadAgeList(ctx.org.id);
  const c = checkAgeGroupInput(body ?? {}, list);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });

  const { data, error } = await supabaseAdmin
    .from('rep_age_groups')
    .insert({ org_id: ctx.org.id, name: c.value.name, youngest_age: c.value.youngestAge, oldest_age: c.value.oldestAge })
    .select('id, name, youngest_age, oldest_age')
    .single();
  if (error) {
    // The list was read a moment ago; another tab may have added one since. The database refuses the same clash.
    if (error.code === '23505' || error.code === '23P01') {
      return NextResponse.json({ error: 'Another age group already has that name or those ages. Refresh to see it.' }, { status: 409 });
    }
    throw error;
  }
  await writeOrgAudit(ctx.org.id, ctx.user.id, data.id, 'rep_age_group_created', { ...c.value });
  return NextResponse.json({
    ageGroup: { id: data.id, name: data.name, youngestAge: data.youngest_age, oldestAge: data.oldest_age },
  }, { status: 201 });
}, { route: '/api/admin/rep-teams/age-groups' });
