import { NextResponse } from 'next/server';
import { getAuthContext, getAcceptedMember, unauthorized, forbidden } from '@/lib/api-auth';
import {
  getRepTeam,
  getActiveRepProgramYear,
  getLatestClosedRepProgramYear,
  getSeasonName,
  updateRepTeam,
  updateRepProgramYear,
  getRepProgramYears,
  setRepTeamShareClubBook,
} from '@/lib/db';
import { getEntitledTeamMembership, resolveMembershipCapabilities, setOwnShowNamePublic } from '@/lib/coach-membership';
import { mayManageSeasons, orgManagesOwnSeasons } from '@/lib/season-doors';
import { normalizeLineupSettings } from '@/lib/lineup-caps';
import { normalizeArrivalDefault } from '@/lib/coach-arrival';
import type { Organization } from '@/lib/types';
import { withObservability, captureAndJson } from '@/lib/observability';
import { cleanName, mayChangeWorkspaceIdentity } from '@/lib/workspace-identity';
import { bornLine, cutoffFor } from '@/lib/born-years';
import { isAgeListChecked, readTeamAge } from '@/lib/team-age-group-server';
import { normalizeSportId } from '@/lib/sports';
import { isPublicClubSiteOpen } from '@/lib/public-club-access';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-kind';
import { denyUnless, canViewMoney, canManageSchedule } from '@/lib/coach-capabilities';
import { DEFAULT_COACH_NAMES_POLICY, seatNameListing } from '@/lib/coach-names-policy';
import { resolveClubBookAccessFor } from '@/lib/coach-club-book';
import { getCoachTeamPlanCoverage } from '@/lib/team-plan-coverage';
import {
  SCHEDULE_VISIBILITIES, isFamilyLayerEnabled, isVisibleToFamilies, setScheduleVisibility, type ScheduleVisibility,
} from '@/lib/family-access';
import { GUARDIAN_TIER_ENABLED } from '@/lib/family-guardian';
import { FAMILY_ANSWERS_SETTINGS } from '@/lib/family-availability-rules';
import { FAMILY_AVAILABILITY_COACH_WORDS } from '@/lib/family-availability-words';
import { rosterConnection } from '@/lib/family-availability-coach';
import { supabaseAdmin } from '@/lib/supabase-admin';

/**
 * Does the plan carry a public team page at all — whatever the site switch says (a closed site still has the door,
 * Copy link only, and its notice). The same two facts `publicClubRefusal(…, 'teams')` asks after the switch: a
 * standalone team carries its page per team; a club needs Rep Teams.
 */
function hasPublicTeamPage(org: Organization): boolean {
  return isTeamWorkspaceOrg(org) || hasModuleEntitlement(org, 'module_rep_teams');
}

/**
 * M1 (2026-08-16): the gate is TEAM MEMBERSHIP, and the between-seasons state is ordinary.
 * The old resolver required a live assignment + an active year, which walled Settings off with
 * "Settings unavailable" for a coach whose season had just ended — one of the two shipped limbo
 * dead-ends the membership model closes. READS fall back to the newest closed season
 * (`requireLiveSeason: false`); WRITES still demand the live one — a finished season's
 * configuration is part of its record.
 */
async function resolveCoachContext(
  orgSlug: string,
  teamId: string,
  opts: { requireLiveSeason: boolean },
) {
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() };
  if (ctx.org.slug !== orgSlug) return { error: forbidden() };

  // Independent lookups resolve together; the checks run in order after they land.
  const [team, membership, liveYear] = await Promise.all([
    getRepTeam(teamId),
    getEntitledTeamMembership(ctx.org, teamId, ctx.user.id),
    getActiveRepProgramYear(teamId),
  ]);
  if (!team || team.orgId !== ctx.org.id) {
    return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  }
  if (!membership) return { error: forbidden() };
  const assignment = {
    coachRole: membership.coachRole,
    capabilities: resolveMembershipCapabilities(membership),
  };

  const programYear = liveYear
    ?? (opts.requireLiveSeason ? null : await getLatestClosedRepProgramYear(teamId));
  if (!programYear) {
    return { error: NextResponse.json({ error: 'No active program year' }, { status: 404 }) };
  }

  return { ctx, team, membership, assignment, programYear };
}

/** Who may self-manage seasons + division: a head coach of a STANDALONE Team workspace (not an
 *  org-owned/adopted team — those stay under the club admin). `linked` still counts as standalone. */
function computeScope(
  org: Pick<Organization, 'accountKind' | 'planId' | 'teamWorkspaceStatus'>,
  coachRole: 'head_coach' | 'assistant_coach',
) {
  // The seasons route's and the closed-season page's own predicate (Club Tier S2-01) — three
  // hand-copied conjunctions of one rule became one function in `lib/season-doors.ts`.
  const isStandalone = orgManagesOwnSeasons(org);
  const isHeadCoach = coachRole === 'head_coach';
  return {
    isStandalone,
    isHeadCoach,
    canManageSeasons: mayManageSeasons(org, coachRole),
    canEditDivision: isStandalone && isHeadCoach,
  };
}

// GET /api/coaches/[orgSlug]/teams/[teamId] — team identity + current season + scope (Settings page)
export const GET = withObservability(async (_req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  // Read: works between seasons too (newest closed year stands in; status says which it is).
  const resolved = await resolveCoachContext(orgSlug, teamId, { requireLiveSeason: false });
  if ('error' in resolved) return resolved.error!;
  const { ctx, team, membership, assignment, programYear } = resolved;

  const scope = computeScope(ctx.org, assignment.coachRole);
  const clubAccess = resolveClubBookAccessFor(ctx.org, team);
  // The premium family layer: Schedule visibility's row, and the family-answers row beside it, exist only with it.
  const familyLayer = await isFamilyLayerEnabled({ org: ctx.org, repTeamId: teamId });
  // The family-answers row exists only with the tier on, the family layer and a live season; its "10 of 13" counts are read
  // together with the plan-coverage read, not behind it. (Information only: a failed payer/role read means no card, never a
  // failed page.)
  // A CLUB team whose club has checked its age list shows the age group; until the check, today's Division (ruling r).
  const clubAge = !scope.isStandalone && isAgeListChecked(ctx.org);
  const familyAnswersRow = familyLayer && GUARDIAN_TIER_ENABLED && programYear.status === 'active';
  const [planCoverage, familyCounts, orgMember, ageRead, renameSeasons] = await Promise.all([
    getCoachTeamPlanCoverage(ctx.org, teamId, ctx.user.id).catch((err) => {
      console.error('[coaches team GET] plan coverage unavailable:', err);
      return null;
    }),
    familyAnswersRow ? rosterConnection(programYear.id) : null,
    // The Organization rows are the workspace OWNER's (A3): the caller's own seat says whether they are.
    scope.isStandalone ? getAcceptedMember(ctx.org.id, ctx.user.id) : null,
    // A CLUB team's age group (Team Structure Stage 1, tab 5): read SERVER-side with the board's season rule (live, newest
    // created; else the latest closed), never the client's highest-year rule and never the name. Quiet: no read, no row.
    !clubAge ? null : readTeamAge(ctx.org, team.id).catch(err => {
      console.error('[coaches team GET] age group unavailable:', err);
      return null;
    }),
    // The rename window says what each season will read (Club Website Stage 8 follow-ups, Session 5): a standalone
    // workspace's own seasons, names only. Quiet on failure: the window then asks only for the name.
    scope.isStandalone ? getRepProgramYears(team.id).catch(() => null) : null,
  ]);
  const ageGroup = !clubAge ? null : {
    name: ageRead?.age.group?.name ?? null,
    seasonYear: ageRead?.seasonYear ?? null,
    born: ageRead ? bornLine(ageRead.years, cutoffFor(ctx.org.birthdayCutoffs, team.sport)) : null,
  };

  return NextResponse.json({
    // ⚖ `division` is a standalone team's own text (and a club team's old text until its club checks its age list); a
    // checked club team's age group is `ageGroup` (Team Structure Stage 1).
    team: { id: team.id, name: team.name, division: clubAge ? null : team.division, sport: team.sport },
    ageGroup,
    season: {
      id: programYear.id, name: programYear.name, year: programYear.year, status: programYear.status,
      lineupSettings: programYear.lineupSettings, // P3 season-default caps (any assigned coach may edit)
    },
    nextYearDefault: programYear.year + 1,
    scope,
    planCoverage,
    /**
     * Team settings › Organization (Settings in both workspaces Session 2, rulings A3/A5/A6): the team's name, the web
     * address and the birthday date of a STANDALONE workspace — null for a club's team (its club owns all three).
     * `canChange` is the workspace owner; a head coach who is not the owner reads the rows ("Owner only").
     */
    organization: scope.isStandalone
      ? {
          canChange: mayChangeWorkspaceIdentity(ctx.org, orgMember?.role),
          workspaceName: ctx.org.name,
          webAddress: ctx.org.slug,
          birthday: { sport: normalizeSportId(team.sport), cutoff: cutoffFor(ctx.org.birthdayCutoffs, team.sport) },
          // Only the workspace owner can rename, so only the owner is sent the seasons the rename window reads.
          seasons: !mayChangeWorkspaceIdentity(ctx.org, orgMember?.role) ? [] : (renameSeasons ?? []).map(s => ({ name: s.name, year: s.year, status: s.status, teamName: s.teamName })),
        }
      : null,
    /**
     * Club Shared Book — the head coach's switch. `showSwitch` is false unless BOTH the Club
     * plan includes the feature and the club admin has turned sharing on for the org: a coach
     * must never be offered a switch that would do nothing, and a non-Club org sees no trace
     * of the feature at all (absent, not locked — owner ruling §8 Q3).
     */
    clubBook: {
      showSwitch: clubAccess.showTeamSwitch,
      sharing: clubAccess.teamSharing,
      // HEAD COACH ONLY, as ruled (Club Shared Book §8 Q1: "each head coach opts their own team in";
      // Club Tier B13 — it had been gated on the notes grant, so an assistant with notes could opt
      // the whole team's book in).
      canEdit: assignment.capabilities.isHeadCoach,
    },
    /**
     * Schedule visibility — who outside the coaching staff may see games and practices. It sat
     * on the Roster page's "Team family access" card until 2026-09-12, when the family link and
     * its followers were removed (owner); the setting survived because it still decides two real
     * things — whether connected families see the schedule (`staff` refuses it) and whether the public team
     * page shows the schedule (`public_link`) — and a team SETTING belongs on Team settings.
     *
     * ⚠ NULL when the team is not on the premium portal. The family layer is premium and the
     * setting does nothing without it, so the row is ABSENT, never locked — the same rule as
     * `clubBook.showSwitch` above. `canEdit` is schedule MANAGEMENT — publishing the schedule is
     * a schedule act.
     */
    /**
     * The club's public site is off (the owner's switch, or the club cancelled) — so the team's public page does not
     * open for anyone, whatever Schedule visibility says (Club Tier Stage 4a, S4-08). Read here, on the server, so
     * Sharing can say so; there is nothing for the coach to set.
     */
    clubSiteOff: !isPublicClubSiteOpen(ctx.org),
    /**
     * "Your team's public page" and the coach's OWN name switch (Club Tier Stage 4c-2 Part B, Stage 4 Ask 2). Served to
     * EVERY coach on the team — every coach can open Settings since Part B (owner ruling 2026-10-22), and each decides
     * about their own name. NULL when the plan carries no public team page (absent, never locked); a closed site still
     * has the door (Copy link only) and the notice. The path is relative: the client prefixes its own origin.
     *
     * The club's choice (mig 352) rides along, computed HERE through the one rule — the client never decides:
     * `namesPolicy` is the club's choice, `ownSwitchApplies` is false where the club has decided for this coach's role,
     * and `listedByClub` is whether they are listed then. `showMyName` stays the coach's own STORED switch, whatever the
     * club chose, so it is what returns when the club goes back to Coaches choose.
     */
    publicPage: hasPublicTeamPage(ctx.org)
      ? (() => {
          const policy = ctx.org.coachNamesPolicy ?? DEFAULT_COACH_NAMES_POLICY;
          const listing = seatNameListing(policy, membership);
          return {
            path: `/${ctx.org.slug}/teams/${team.slug}`,
            showMyName: membership.showNamePublic,
            namesPolicy: policy,
            ownSwitchApplies: listing.ownSwitchApplies,
            listedByClub: !listing.ownSwitchApplies && listing.listed,
          };
        })()
      : null,
    scheduleVisibility: familyLayer
      ? { value: team.scheduleVisibility, canEdit: canManageSchedule(assignment.capabilities) }
      : null,
    /**
     * "Families say if they're coming" (Signed-in family accounts Stage 4b, Part 4): the row under Schedule visibility, shown
     * exactly where that row is shown (the family layer) and edited by exactly its gate (schedule management; O3, owner
     * 2026-11-13), and ONLY with the guardian tier on and a live season. Null = the row does not exist. `connected`/`roster`
     * feed the "10 of 13 players have a parent in the app" line.
     */
    familyAnswers: familyCounts
      ? { value: team.familyAnswers, canEdit: canManageSchedule(assignment.capabilities), ...familyCounts }
      : null,
    /**
     * The Money group's two settings, for the Settings page.
     *
     * ⚠ Served from HERE rather than by a second request to the accounting-settings route: that
     * route re-resolves the auth context, the team, the assignments and the active program year —
     * all four of which this handler has already done — purely to read two fields off the
     * `programYear` sitting in scope right now. Two round trips and eight queries where one and
     * four will do.
     *
     * ⚠ NULL for a coach without money access — the two figures never leave the server for
     * someone who may not see team finances. The client keys the whole group off the same
     * capability rather than off this being present, so the two cannot disagree. Writes still go
     * to the accounting-settings route, which gates them on money WRITE independently.
     */
    money: canViewMoney(assignment.capabilities)
      ? {
          autoRemindersEnabled: programYear.autoRemindersEnabled,
          creditApplication: programYear.creditApplication,
          // The team's standard split (mig 237). It pre-fills the new-fundraiser and new-sponsor
          // forms and NOTHING else — it is never applied to a record that already exists.
          defaultPlayerCreditPercent: programYear.defaultPlayerCreditPercent ?? 0,
          /* What the team was already holding when this season started (mig 262) — the one setting
             in this group that MOVES a figure elsewhere (Cash on hand, the register's first line,
             every running balance on Budget vs. Actual).
             ⚠ NULL IS NOT ZERO: a season that carried nothing shows no opening line anywhere, and
             the settings row says "None carried" rather than "$0.00". */
          openingBalance: programYear.openingBalance,
          openingBalanceFrom: await getSeasonName(programYear.openingBalanceFromYearId),
        }
      : null,
    /**
     * The team's arrival habit (mig 307, Arrival & Places D2): minutes before a game / a practice
     * that a NEW event starts from. Served to everyone who can read the team (the Add Event form
     * seeds from it); editing is a schedule act. A team setting, not a season one.
     */
    arrivalDefaults: {
      game: team.arrivalBeforeGameMin,
      practice: team.arrivalBeforePracticeMin,
      canEdit: canManageSchedule(assignment.capabilities),
    },
    // Assistant Coaches: the caller's effective capability set + their role, so the client can
    // hide/disable ungranted areas (defense-in-depth — the routes also enforce server-side).
    coachRole: assignment.coachRole,
    capabilities: assignment.capabilities,
  });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]' });

// PATCH /api/coaches/[orgSlug]/teams/[teamId] — one team setting per request (the team's name: the workspace owner only)
export const PATCH = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const body = await req.json().catch(() => ({}));
  // The caller's own public-name switch is consent, not season configuration: it can be turned off between seasons
  // too (the Coaches section has no season condition). Every other write: the live season only — a finished
  // season's configuration is part of its record.
  const ownName = !!body && typeof body === 'object' && 'showMyName' in body;
  const resolved = await resolveCoachContext(orgSlug, teamId, { requireLiveSeason: !ownName });
  if ('error' in resolved) return resolved.error!;
  const { ctx, team, membership, assignment, programYear } = resolved;

  /**
   * "Show my name on the team's public page" — the caller's OWN switch (Club Tier Stage 4c-2 Part B). Any active coach
   * of the team, and only ever their own membership: the body names no person, so there is no one else's to change.
   */
  if (ownName) {
    if (typeof body.showMyName !== 'boolean') {
      return NextResponse.json({ error: 'showMyName must be true or false' }, { status: 400 });
    }
    const saved = await setOwnShowNamePublic(membership.id, teamId, body.showMyName);
    if (saved === null) return NextResponse.json({ error: "Couldn't save your changes. Try again." }, { status: 409 });
    return NextResponse.json({ ok: true, showMyName: saved });
  }

  /**
   * The team's name (ruling A5): renaming the team renames the workspace to "{new} Coaches Portal" with it, and the copies
   * C1 ruled follow — one database function, one transaction (mig 517). The workspace OWNER only (A3), on a standalone
   * workspace; a club's team is renamed on the club side.
   */
  if (body && typeof body === 'object' && 'name' in body) {
    const member = await getAcceptedMember(ctx.org.id, ctx.user.id);
    if (!mayChangeWorkspaceIdentity(ctx.org, member?.role)) {
      return NextResponse.json({ error: 'Only the owner can rename the team.' }, { status: 403 });
    }
    const cleaned = cleanName(body.name);
    if ('error' in cleaned) return NextResponse.json({ error: cleaned.error }, { status: 400 });
    const { data, error } = await supabaseAdmin.rpc('rename_team_workspace', {
      p_team: teamId, p_name: cleaned.name,
      p_running_keeps_old: body.runningSeason === 'old', p_fix_past: body.fixPast === true,
    });
    if (error) return captureAndJson(error, { error: "Couldn't rename the team. Nothing was changed." }, 500);
    const row = (Array.isArray(data) ? data[0] : data) as { team_name: string; workspace_name: string } | null;
    return NextResponse.json({ ok: true, name: row?.team_name ?? cleaned.name, workspaceName: row?.workspace_name ?? null });
  }

  /**
   * Club Shared Book — "Share our book with the club" (owner ruling §8 Q1: the club admin
   * enables, each head coach opts their own team in). HEAD COACH ONLY (Club Tier B13): it was
   * gated on the `notes` grant, which let an assistant who writes notes decide that the whole
   * team's book — every coach's words — became club-readable. That is the head coach's call.
   *
   * ⚠ The org-level switch is re-checked HERE and not merely on the GET: a stale tab, or a
   * hand-rolled request, must not be able to turn on sharing in an org that never allowed it.
   */
  if ('shareClubBook' in body) {
    const denied = denyUnless(
      assignment.capabilities.isHeadCoach,
      'Only the head coach can change book sharing.',
    );
    if (denied) return denied;
    const access = resolveClubBookAccessFor(ctx.org, team);
    if (!access.showTeamSwitch) {
      return NextResponse.json(
        { error: 'Your club has not turned on opponent-book sharing.' },
        { status: 403 },
      );
    }
    if (typeof body.shareClubBook !== 'boolean') {
      return NextResponse.json({ error: 'shareClubBook must be true or false' }, { status: 400 });
    }
    // A JSON error rather than an unhandled throw: the client reverts its optimistic switch on
    // any non-ok response, and a switch that governs who may read this team's notes must never
    // be left showing a state the server did not accept.
    try {
      const sharing = await setRepTeamShareClubBook(teamId, body.shareClubBook);
      return NextResponse.json({ ok: true, shareClubBook: sharing });
    } catch {
      return NextResponse.json({ error: 'Could not change book sharing.' }, { status: 500 });
    }
  }

  /**
   * Schedule visibility — see the GET's note. Gated on schedule MANAGEMENT (publishing the
   * schedule is a schedule act), and the premium gate is re-checked HERE rather than trusted from the GET,
   * for the same reason the club-book switch re-checks the org-level switch above.
   */
  if ('scheduleVisibility' in body) {
    const denied = denyUnless(
      canManageSchedule(assignment.capabilities),
      'Only coaches who manage the schedule can change who sees it.',
    );
    if (denied) return denied;
    if (!(await isFamilyLayerEnabled({ org: ctx.org, repTeamId: teamId }))) {
      return NextResponse.json({ error: 'Schedule visibility is a Premium Coaches Portal setting.' }, { status: 404 });
    }
    const visibility = body.scheduleVisibility;
    if (!SCHEDULE_VISIBILITIES.includes(visibility)) {
      return NextResponse.json({ error: 'scheduleVisibility must be staff, families or public_link' }, { status: 400 });
    }
    await setScheduleVisibility({ repTeamId: teamId, visibility: visibility as ScheduleVisibility });
    return NextResponse.json({ ok: true, scheduleVisibility: visibility });
  }

  /**
   * "Families say if they're coming" (Stage 4b, Part 4): the SAME gate as Schedule visibility above (O3, owner 2026-11-13), plus
   * the guardian tier (off = the setting does not exist, 404). Nothing is sent to anyone when it is turned on; turning it off
   * hides the answers and keeps them (they come back if it is turned on again this season). Refused while the schedule is Staff
   * only: families can't see the events, so they can't answer.
   */
  if ('familyAnswers' in body) {
    if (!GUARDIAN_TIER_ENABLED) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const denied = denyUnless(
      canManageSchedule(assignment.capabilities),
      'Only coaches who manage the schedule can change this.',
    );
    if (denied) return denied;
    if (!(await isFamilyLayerEnabled({ org: ctx.org, repTeamId: teamId }))) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const value = body.familyAnswers;
    if (!FAMILY_ANSWERS_SETTINGS.includes(value)) {
      return NextResponse.json({ error: 'familyAnswers must be off, games or games_and_practices' }, { status: 400 });
    }
    if (value !== 'off' && !isVisibleToFamilies(team.scheduleVisibility)) {
      return NextResponse.json({ error: FAMILY_AVAILABILITY_COACH_WORDS.setting.staffOnly }, { status: 409 });
    }
    const { error } = await supabaseAdmin.from('rep_teams').update({ family_answers: value }).eq('id', teamId);
    if (error) throw error;
    return NextResponse.json({ ok: true, familyAnswers: value });
  }

  // The arrival habit (mig 307) — a schedule act. Each key is one of the seven answers or null;
  // anything else reads as null rather than 400ing, because the CHECK on the column is the last word.
  if ('arrivalDefaults' in body) {
    const denied = denyUnless(canManageSchedule(assignment.capabilities), 'Only coaches who manage the schedule can change arrival defaults.');
    if (denied) return denied;
    const raw = body.arrivalDefaults && typeof body.arrivalDefaults === 'object' ? body.arrivalDefaults : {};
    const patch: { arrivalBeforeGameMin?: number | null; arrivalBeforePracticeMin?: number | null } = {};
    if ('game' in raw) patch.arrivalBeforeGameMin = normalizeArrivalDefault(raw.game);
    if ('practice' in raw) patch.arrivalBeforePracticeMin = normalizeArrivalDefault(raw.practice);
    const updated = await updateRepTeam(teamId, patch);
    return NextResponse.json({ ok: true, arrivalDefaults: { game: updated.arrivalBeforeGameMin, practice: updated.arrivalBeforePracticeMin } });
  }

  // Lineup season-default caps (P3) — an OPERATIONAL setting, gated on the lineups capability
  // (a head coach or an assistant granted lineups). Program-year scoped.
  if ('lineupSettings' in body) {
    const denied = denyUnless(assignment.capabilities.lineups, 'You do not have access to lineups.');
    if (denied) return denied;
    const settings = normalizeLineupSettings(body.lineupSettings);
    const updated = await updateRepProgramYear(programYear.id, { lineupSettings: settings });
    return NextResponse.json({ ok: true, lineupSettings: updated.lineupSettings });
  }

  // Division — restricted to the head coach of a standalone team.
  if ('division' in body) {
    const scope = computeScope(ctx.org, assignment.coachRole);
    if (!scope.canEditDivision) {
      return NextResponse.json(
        { error: 'Only the head coach of a standalone Premium team can change the division.' },
        { status: 403 },
      );
    }
    const raw = body.division;
    if (raw != null && typeof raw !== 'string') {
      return NextResponse.json({ error: 'division must be a string or null' }, { status: 400 });
    }
    const division = typeof raw === 'string' ? raw.trim() : '';
    if (division.length > 30) {
      return NextResponse.json({ error: 'Division must be 30 characters or fewer.' }, { status: 400 });
    }
    const team = await updateRepTeam(teamId, { division: division || null });
    return NextResponse.json({ ok: true, division: team.division });
  }

  return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]' });
