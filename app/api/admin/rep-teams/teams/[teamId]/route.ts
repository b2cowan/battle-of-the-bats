import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import {
  updateRepTeam, renameRepTeam, getRepProgramYears, getNonArchivedRepTeamCount, resolveCoachUserIdentities,
} from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { teamLimitRefusal } from '@/lib/team-cap';
import { loadClubBoard, loadRosterCounts, loadSeasonRecords, seasonShape } from '@/lib/club-team-board';
import { resolveClubTeam } from '@/lib/club-team-route';
import { auditClubTeam } from '@/lib/club-team-audit';
import { LEVEL_LEAD_WORDS } from '@/lib/level-lead-words';
import { canMoveClubMoney } from '@/lib/member-access';
import { mayChangeClubTeam, runsEveryLevel, runsSomeLevel } from '@/lib/club-team-access';
import { withTheClub } from '@/lib/club-money-reads';
import { parseOptionalId } from '@/lib/team-age-group';
import { loadAgeSetup, readTeamAge, refuseLabel } from '@/lib/team-age-group-server';
import { playedAsName } from '@/lib/season-team-name';
import { cleanClubTeamName } from '@/lib/team-rename-words';
import { forgetClubNews } from '@/lib/club-news-server';

export const GET = withObservability(async (_req: Request,
  { params }: { params: Promise<{ teamId: string }> },) => {
  const { teamId } = await params;
  const resolved = await resolveClubTeam(_req, teamId, { write: false });
  if ('error' in resolved) return resolved.error;
  const { ctx, team } = resolved;

  const programYears = await getRepProgramYears(team.id);
  const yearIds = programYears.map(py => py.id);

  // `?light=1` — the team and its seasons only, for the team's sub-pages (Roster, Schedule), which
  // need its name and its live season and none of the board's reads.
  if (new URL(_req.url).searchParams.get('light') === '1') {
    return NextResponse.json({ team: { ...team, pdfLook: undefined }, programYears });
  }

  /* ⚖ "WITH THE CLUB" (Club Tier Stage 3a, Ask 2's other half): for someone who can open Accounting,
     what this team owes the club, its next due, and whether a request waits — opening the team's
     account in Accounting. The club's own records only; the team's cash is the coaches' (D1). Null
     for a member without Accounting (the section is not drawn). A failed read never fails the page.
     Started here so it runs beside the board's reads. */
  // Team Structure Stage 1: what Team details needs for "That's U11." and its Label pick, started now beside the others.
  const ageSetupRead = loadAgeSetup(ctx!.org, team.sport);
  // Team Structure Stage 2a (ruling j): someone who RUNS this team's level reads the club's one figure too — read only,
  // never the account page that moves money (`opensAccount` false; the screen draws no link).
  const movesMoney = canMoveClubMoney(ctx!, ctx!.org);
  // (The team is in the member's levels: `resolveClubTeam` refused anything else.)
  // Club Seats Stage 3A: someone who runs every level reads it as a level lead does.
  const withClubRead = movesMoney || runsSomeLevel(ctx!) || runsEveryLevel(ctx!)
    ? withTheClub(ctx!.org.id, team.id).catch(e => {
        console.error('[rep-teams team GET] with-the-club read failed:', e);
        return null;
      })
    : Promise.resolve(null);

  /**
   * THE TEAM PAGE'S READ (Club Tier Stage 2, B09 / specimen 2): the board's row for this team, plus
   * every season with its record, players and head coach(es) — by the SAME two rules the board uses
   * (`lib/team-season-figures.ts`). A season's head coach is read from that season's own staff
   * record (`rep_team_coaches`), which is the record of who coached it; the team's CURRENT head
   * coach is the board row's (memberships).
   */
  const [rosterCounts, records, seasonStaff] = await Promise.all([
    loadRosterCounts(yearIds),
    loadSeasonRecords(yearIds),
    yearIds.length === 0
      ? Promise.resolve({ data: [] as { program_year_id: string; user_id: string; coach_role: string }[], error: null })
      : supabaseAdmin
          .from('rep_team_coaches')
          .select('program_year_id, user_id, coach_role')
          .in('program_year_id', yearIds),
  ]);
  if (seasonStaff.error) throw seasonStaff.error;
  // The board row reuses what was just read — every season, its roster count and its record.
  const board = await loadClubBoard(ctx!.org.id, [team], {
    seasonsByTeam: new Map([[team.id, programYears.map(py => ({
      id: py.id, team_id: py.teamId, name: py.name, year: py.year, status: py.status, created_at: py.createdAt,
    }))]]),
    rosterCounts,
    records,
  });
  const staffRows = (seasonStaff.data ?? []) as { program_year_id: string; user_id: string; coach_role: string }[];
  const headIds = [...new Set(staffRows.filter(r => r.coach_role === 'head_coach').map(r => r.user_id))];
  const identities = await resolveCoachUserIdentities(ctx!.org.id, headIds);

  const yearsWithCounts = programYears.map(py => ({
    ...py,
    rosterCount: rosterCounts.get(py.id) ?? 0,
    coachCount: staffRows.filter(r => r.program_year_id === py.id).length,
  }));
  const seasons = programYears.map(py => ({
    ...seasonShape({ id: py.id, team_id: py.teamId, name: py.name, year: py.year, status: py.status, created_at: py.createdAt }, records.get(py.id)),
    rosterCount: rosterCounts.get(py.id) ?? 0,
    // The name a season was played under, when it is not today's (Stage 8 follow-ups, Session 6; as Past seasons says it).
    playedAs: playedAsName(py, team),
    headCoaches: staffRows
      .filter(r => r.program_year_id === py.id && r.coach_role === 'head_coach')
      .map(r => ({ userId: r.user_id, name: identities.get(r.user_id)?.displayName ?? null })),
  }));

  const [withClub, ageSetup] = await Promise.all([withClubRead, ageSetupRead]);

  // pdfLook (a base64 crest) is coach-portal data nothing on this screen reads — stripped.
  const teamJson = { ...team, pdfLook: undefined };
  return NextResponse.json({
    team: teamJson, programYears: yearsWithCounts, board: board.get(team.id), seasons, withTheClub: withClub, ageSetup,
    opensAccount: movesMoney,
  });
}, { route: '/api/admin/rep-teams/teams/[teamId]' });

export const PATCH = withObservability(async (req: Request,
  { params }: { params: Promise<{ teamId: string }> },) => {
  const { teamId } = await params;
  const resolved = await resolveClubTeam(req, teamId, { write: true });
  if ('error' in resolved) return resolved.error;
  const { ctx, team } = resolved;

  const body = await req.json();
  const fields: Parameters<typeof updateRepTeam>[1] = {};
  /* THE TEAM'S NAME (Club Website Stage 8 follow-ups, Session 5; migration 630). A rename is the Rename window's one act and
     goes through `renameRepTeam`, never `updateRepTeam`: closed seasons keep the old name, the running season takes the new
     one (owner 2026-12-11: a rename names this year's team only; nothing else is asked). */
  let rename: { name: string } | null = null;
  if (typeof body.name === 'string') {
    const cleaned = cleanClubTeamName(body.name);
    if ('error' in cleaned) return NextResponse.json({ error: cleaned.error }, { status: 400 });
    if (cleaned.name !== team.name) rename = { name: cleaned.name };
  }
  /**
   * THE TEAM'S GROUP (Club Tier Stage 2, B09) — the hub said "assign from the edit form" and this save
   * ignored it, so a team's group could never change. Validated to THIS org (a group id from another
   * club is refused, never written), and a member limited to team groups can move a team only into a
   * group they hold — never to Ungrouped or to a group they cannot see, which would lose the team
   * from their own view.
   */
  if ('groupId' in body) {
    const groupId = body.groupId === null || body.groupId === '' ? null
      : typeof body.groupId === 'string' ? body.groupId : undefined;
    if (groupId === undefined) {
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
    // The one rule, asked of the level the team moves INTO (Team Structure Stage 2a).
    if (!mayChangeClubTeam(ctx!, groupId)) {
      return NextResponse.json(
        { error: 'You can move a team only into a level you manage.', code: 'group_out_of_scope' },
        { status: 403 },
      );
    }
    fields.groupId = groupId;
  }
  /**
   * THE TEAM'S LABEL (Team Structure Stage 1): one of the club's labels, or none. A label already used by another team of
   * the same level, age group and season year is refused by name — checked when a label is picked AND when a labelled team
   * moves to another level (one rule: refuseLabel in lib/team-age-group-server.ts).
   */
  const labelPick = parseOptionalId(body, 'labelId');
  if (!labelPick) return NextResponse.json({ error: 'Choose a label, or none.' }, { status: 400 });
  if (labelPick.given) fields.labelId = labelPick.id;
  const labelAfter = labelPick.given ? labelPick.id : team.labelId;
  const groupAfter = fields.groupId !== undefined ? fields.groupId : team.groupId;
  if (labelAfter && (labelPick.given || fields.groupId !== undefined)) {
    const self = await readTeamAge(ctx!.org, teamId);
    const refused = await refuseLabel(ctx!.org, {
      labelId: labelAfter, teamId, groupId: groupAfter, sport: team.sport,
      years: self?.years ?? null, seasonYear: self?.seasonYear ?? null,
    });
    if (refused) return NextResponse.json(refused.body, { status: refused.status });
  }
  if (typeof body.sport === 'string') fields.sport = body.sport.trim();
  // ⚖ A club team's division is no longer written (Team Structure Stage 1): its age is read from its birth years.
  if ('description' in body) fields.description = body.description?.trim() || null;
  if ('color' in body) fields.color = body.color?.trim() || null;
  // ⚖ ARCHIVE AND BRING BACK stay the owner's and an admin's (Team Structure Stage 2a, ruling j: teams count against the
  // club's plan). The details save admits someone who runs the team's level, so archive is split out of it here with its
  // own role check, and the team page draws no Archive door for anyone else.
  if (typeof body.isArchived === 'boolean') {
    if (ctx!.role !== 'owner' && ctx!.role !== 'admin') {
      return NextResponse.json(
        { error: LEVEL_LEAD_WORDS.archiveOwnerAdmin, code: 'archive_owner_admin' },
        { status: 403 },
      );
    }
    fields.isArchived = body.isArchived;
  }

  // Capacity enforcement (Club Repackaging): un-archiving returns a team to the org's active
  // (counted) set, so it must respect the plan team cap exactly like create/adopt do. Only the
  // archived→active transition can push a club over; archiving or other field edits are unaffected.
  if (body.isArchived === false && team.isArchived) {
    const cap = ctx!.org.teamLimit;
    if (cap < 9999) {
      const currentCount = await getNonArchivedRepTeamCount(ctx!.org.id);
      if (currentCount >= cap) {
        // Structured next step (Stage 1b): the screen offers the move up in place, or "contact us".
        return teamLimitRefusal(ctx!.org.planId, cap, currentCount);
      }
    }
  }

  let updated: Awaited<ReturnType<typeof updateRepTeam>>;
  let renamedFrom = team.name;
  try {
    // The other fields first: they are the ones a level or label deleted since it was checked can refuse. The rename is
    // its own transaction (stamping the seasons), so it goes LAST, once nothing else can fail it half way, and the audit
    // below then always follows it.
    updated = await updateRepTeam(teamId, fields);
    if (rename) {
      // The routine answers with the name it actually replaced, which is what the change log must say (another rename may
      // have landed since this request read the team).
      renamedFrom = (await renameRepTeam(teamId, rename.name)) || team.name;
      updated = { ...updated, name: rename.name };
      // Public News names this season's wins by today's name: forget the cached copy so it reads the new one now.
      forgetClubNews(ctx!.org.id);
    }
  } catch (e) {
    // A level or label deleted or moved since it was checked (the same-club trigger, mig 596, or the label's foreign key).
    const code = (e as { code?: string } | null)?.code;
    if (code === 'RT001' || code === 'RT002' || code === '23503') {
      return NextResponse.json({ error: 'That level or label isn’t one of this club’s. Refresh and try again.' }, { status: 400 });
    }
    throw e;
  }
  // ⚖ Ruling z: recorded, by whoever made it. Archive is its own row; the details are named by what changed.
  const changed = ([
    ['name', rename !== null],
    ['level', fields.groupId !== undefined && fields.groupId !== team.groupId],
    ['label', fields.labelId !== undefined && fields.labelId !== team.labelId],
    ['sport', fields.sport !== undefined && fields.sport !== team.sport],
    ['description', fields.description !== undefined && (fields.description ?? null) !== (team.description ?? null)],
    ['colour', fields.color !== undefined && (fields.color ?? null) !== (team.color ?? null)],
  ] as const).filter(([, did]) => did).map(([key]) => key);
  if (changed.length) {
    await auditClubTeam(ctx!, updated, 'club_team_details_changed', {
      changed, ...(changed.includes('name') ? { renamedFrom } : {}),
    });
  }
  if (fields.isArchived !== undefined && fields.isArchived !== team.isArchived) {
    await auditClubTeam(ctx!, updated, fields.isArchived ? 'club_team_archived' : 'club_team_restored');
  }
  // pdfLook (a base64 crest) is coach-portal data nothing on this screen reads — stripped.
  return NextResponse.json({ team: { ...updated, pdfLook: undefined } });
}, { route: '/api/admin/rep-teams/teams/[teamId]' });
