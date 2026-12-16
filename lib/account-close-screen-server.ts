import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { getOrgMemberDisplayNames, getActiveRepProgramYear } from './db';
import { roleLabel } from './member-access';
import { readFamilyHome } from './family-home';
import { getBasicCoachTeamsForUser, getSoleOwnedActiveBasicCoachTeamIds } from './basic-coach-teams';
import { listActiveStaffForTeams, listActiveStaffTeamIdsForUser, resolveMembershipCapabilities } from './coach-membership';
import { canViewMoney } from './coach-capabilities';
import { loadSeasonSettlement } from './coach-season-settlement';
import { unsettledFamilyCounts } from './season-close-warning';
import { readPendingEnding } from './plan-ending-server';
import { hasRealSubscription, stripeIdToStopNow, upcomingDate } from './plan-ending';
import { formatStoredDate } from './timezone';
import { END_STATE_LINKS, type LinkKey } from './account-close-plan';
import {
  clubsNeedingHandover, clubsWhosePlanStops, freeTeamsShownAsPaid, keptTeamHelper, isCoachPaidPlanToEnd, payerPlansToStop, pickStepIn, planStanding, type Ownership, type PaidTeamBase, type PlanStanding,
} from './account-close';
import { accountCloseDeps, planDeps } from './account-close-server';
import { accountHasPassword } from './account-password';
import { CLOSE_EMAILS, coachTeamNames } from './account-close-emails';
import { CLOSE_SCREEN_WORDS as W, type Band, type EndsRow } from './account-close-words';

/**
 * WHAT THE CLOSE SCREEN SAYS (Close my account, Stage 4; plan §4.1, §6.1 to §6.3, §9.1; drawing frames 2 to 6). One read for
 * the signed-in person: what ends, what stays and why, the warnings (a line, never a gate: ruling 3), the clubs they alone
 * own (the engine's own refusal, so the screen never offers a way out it does not know), their paid coach teams and the
 * plans on their card. Records are COUNTS by kind, never rows (plan §12 frame 3). Every secondary read is quiet: a read that
 * fails drops its line, it never stops the person closing (the season close's rule).
 *
 * The screen previews what `closeAccount` will do; it decides nothing. The close route asks the engine again.
 */

export type ClubRow = { orgId: string; orgSlug: string; orgName: string; state: 'needs' | 'fine' | 'requested' };
export type PaidTeam = {
  orgId: string; orgSlug: string; teamId: string | null; teamName: string;
  /** The plan the close sets not to renew: its paid-through date. `left`: the close leaves it as it is, and why. */
  ends: { paidThrough: string | null; standing?: PlanStanding } | null;
  left: keyof typeof W.planLeft | null;
  otherCoaches: string[];
  stepIn: string | null;
  live: boolean;
};
/** A warning band: amber warns (an icon of a warning), olive tells (people carry on). Never a gate (ruling 3). */
export type Notice = Band & { tone: 'amber' | 'olive' };

export type CloseScreenView = {
  email: string;
  twoStep: boolean;
  hasPassword: boolean;
  ends: EndsRow[];
  childRecords: string[];
  records: { lead: string; rows: { label: string; count: number }[] } | null;
  notices: Notice[];
  clubs: ClubRow[];
  paidTeams: PaidTeam[];
  paidFor: { team: string; date: string | null; standing?: PlanStanding }[];
  plansLeft: string[];
  /** How many plans undo would put back to renewing (the 14-day line). */
  plansThatRenewAgain: number;
};

const longDay = (iso: string | null | undefined) => (iso ? formatStoredDate(iso, { withYear: true, longMonth: true }) : null);

async function quiet<T>(what: string, fallback: T, read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (error) {
    console.error(`[close screen] ${what} could not be read:`, error);
    return fallback;
  }
}

/** A link's kind, as the screen counts it (frame 3: money entries, documents, emails, then the rest). */
export function recordKind(link: LinkKey): keyof typeof W.recordKinds {
  const table = link.slice(0, link.indexOf('.'));
  if (/document/.test(table)) return 'documents';
  if (/email_log|notification_log/.test(table)) return 'emails';
  if (/(accounting|expense|payee|payment|allocation|dues|surplus|payable|money|refund|sponsor|bank|fiscal|fee|invoice|credit|payout)/.test(table)) return 'money';
  return 'other';
}

async function countRecords(userId: string): Promise<Record<keyof typeof W.recordKinds, number>> {
  const out = { money: 0, documents: 0, emails: 0, other: 0 };
  await Promise.all(END_STATE_LINKS.map(async link => {
    const dot = link.indexOf('.');
    const [table, column] = [link.slice(0, dot), link.slice(dot + 1)];
    const { count, error } = await supabaseAdmin.from(table).select(column, { count: 'exact', head: true }).eq(column, userId);
    if (error || count == null) { console.error('[close screen] a record count failed:', link, error?.message); return; }
    out[recordKind(link)] += count;
  }));
  return out;
}

type Membership = { orgId: string; role: string; orgName: string; orgSlug: string; isCoachTeam: boolean };

async function readMemberships(userId: string): Promise<Membership[]> {
  const { data: seats, error } = await supabaseAdmin.from('organization_members').select('organization_id, role')
    .eq('user_id', userId).eq('status', 'active');
  if (error) throw new Error(error.message);
  const ids = [...new Set((seats ?? []).map(s => s.organization_id as string))];
  if (ids.length === 0) return [];
  const { data: orgs, error: orgError } = await supabaseAdmin.from('organizations').select('id, name, slug, account_kind').in('id', ids);
  if (orgError) throw new Error(orgError.message);
  return (seats ?? []).flatMap(s => {
    const o = (orgs ?? []).find(x => x.id === s.organization_id);
    return o ? [{ orgId: o.id as string, role: s.role as string, orgName: o.name as string, orgSlug: o.slug as string, isCoachTeam: o.account_kind === 'team_workspace' }] : [];
  });
}

/** What a close would do to one coach plan (endCoachPlan's own checks, read-only). */
async function planPreview(orgId: string, atDateOnly: boolean): Promise<{ ends: boolean; left: PaidTeam['left']; standing?: PlanStanding }> {
  const account = await planDeps.readEndingAccount(orgId);
  if (!account) return { ends: false, left: null };
  if (account.isCoachesPortal && await planDeps.onFreeTime(orgId)) return { ends: false, left: 'free_time' };
  if (account.subscriptionStatus === 'canceled') return { ends: false, left: null };
  if (await readPendingEnding(orgId)) return { ends: false, left: 'already_ending' };
  // No paying subscription: a plan on someone else's team is left alone (atDateOnly). An owned one with a Stripe id to stop
  // ends NOW (endCoachPlan's `ended`), which the reopen link does not undo, so the screen says so (/review 2026-12-15).
  if (!hasRealSubscription(account)) return { ends: false, left: atDateOnly ? null : stripeIdToStopNow(account) ? 'ends_now' : 'not_billed' };
  return { ends: true, left: null, standing: planStanding(account.subscriptionStatus) };
}

/** An organization's own renewal date (a coach team's is on its workspace row). */
async function orgPeriodEnd(orgId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from('organizations').select('current_period_end').eq('id', orgId).maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.current_period_end as string | null) ?? null;
}

async function paidTeamBases(basicTeamIds: string[]): Promise<PaidTeamBase[]> {
  if (basicTeamIds.length === 0) return [];
  const { data, error } = await supabaseAdmin.from('team_workspaces').select('basic_coach_team_id, workspace_org_id, rep_team_id').in('basic_coach_team_id', basicTeamIds);
  if (error) throw new Error(error.message);
  return (data ?? []).map(w => ({ basicTeamId: w.basic_coach_team_id as string, orgId: w.workspace_org_id as string, repTeamId: (w.rep_team_id as string | null) ?? null }));
}

async function workspaceFacts(orgIds: string[]): Promise<Map<string, { teamId: string | null; periodEnd: string | null }>> {
  if (orgIds.length === 0) return new Map();
  const { data, error } = await supabaseAdmin.from('team_workspaces').select('workspace_org_id, rep_team_id, current_period_end').in('workspace_org_id', orgIds);
  if (error) throw new Error(error.message);
  return new Map((data ?? []).map(w => [w.workspace_org_id as string, { teamId: (w.rep_team_id as string | null) ?? null, periodEnd: (w.current_period_end as string | null) ?? null }]));
}

export async function readCloseScreen(user: { id: string; email: string | null }, twoStep: boolean): Promise<CloseScreenView> {
  const userId = user.id;
  const deps = accountCloseDeps(CLOSE_EMAILS);

  const [hasPassword, memberships, ownerships, owned, paidForAll, family, staffTeamIds, freeTeams, soloFree, records] = await Promise.all([
    accountHasPassword(userId),
    readMemberships(userId),
    deps.readOwnerships(userId),
    planDeps.readOwnedPortals(userId),
    planDeps.readPaidForPortals(userId),
    quiet('the family links', null, () => readFamilyHome(userId)),
    listActiveStaffTeamIdsForUser(userId),
    quiet('the free teams', [] as Awaited<ReturnType<typeof getBasicCoachTeamsForUser>>, () => getBasicCoachTeamsForUser(userId)),
    quiet('the free teams they alone coach', [] as string[], () => getSoleOwnedActiveBasicCoachTeamIds(userId)),
    quiet('the record counts', null, () => countRecords(userId)),
  ]);

  const ends: EndsRow[] = [W.signIn(twoStep)];
  const childRecords: string[] = [];
  const notices: Notice[] = [];

  // Family: one line per child link; the club keeps the child's records.
  const children = family?.children ?? [];
  for (const c of children) {
    ends.push(W.childLink(c.firstName));
    const club = family?.clubs.find(x => x.orgId === c.orgId)?.name;
    if (club) childRecords.push(W.childRecords(c.firstName, club));
  }

  // Club seats (a coach team's own organization is the team seat below, not a club).
  const clubSeats = memberships.filter(m => !m.isCoachTeam);
  for (const m of clubSeats) ends.push(W.clubSeat(roleLabel(m.role), m.orgName));

  // Team seats.
  const { data: teamRows } = staffTeamIds.length > 0
    ? await supabaseAdmin.from('rep_teams').select('id, name, org_id').in('id', staffTeamIds)
    : { data: [] as { id: string; name: string; org_id: string }[] };
  const teamName = (id: string) => (teamRows ?? []).find(t => t.id === id)?.name as string | undefined ?? 'Your team';
  for (const id of staffTeamIds) ends.push(W.teamSeat(teamName(id), false));
  // The paid coach teams the person alone owns (§6.2). A free team under one of these, or under a team they are staff of, is
  // that same team: listed once.
  const paidOwned = owned.filter(p => isCoachPaidPlanToEnd(p, userId));
  const bases = await quiet('the paid teams’ free bases', [] as PaidTeamBase[], () => paidTeamBases(freeTeams.map(t => t.id)));
  const sameTeam = freeTeamsShownAsPaid(bases, staffTeamIds, paidOwned.map(p => p.orgId));
  for (const t of freeTeams) {
    if (!sameTeam.has(t.id)) ends.push(W.teamSeat(t.name, true));
    // Owner of the paid team with no staff seat on it: no line above says their access ends, so this one does.
    else if (!bases.some(b => b.basicTeamId === t.id && b.repTeamId && staffTeamIds.includes(b.repTeamId))) ends.push(W.teamSeat(t.name, false));
  }
  ends.push(W.alerts(children.length > 0));

  // And the plans on their card elsewhere (Stage 4 ask).
  const payerPortals = payerPlansToStop(paidForAll, owned, userId);
  const aloneCoachTeams = ownerships.filter(o => o.isCoachTeam && o.activeOwners <= 1).map(o => o.orgId);
  // Not quiet: these decide what the screen promises (a plan that stops, who else coaches, who steps in). A failed read shows
  // the page's "couldn't read" line instead of a wrong "you are the only coach" or a missing plan (/review 2026-12-15).
  const [wsFacts, stepInTeams, names] = await Promise.all([
    workspaceFacts([...new Set([...paidOwned, ...payerPortals].map(p => p.orgId).concat(aloneCoachTeams))]),
    deps.readStepInTeams(aloneCoachTeams),
    quiet('the team names', {} as Record<string, string>, () => coachTeamNames([...new Set([...paidOwned, ...payerPortals].map(p => p.orgId).concat(aloneCoachTeams))])),
  ]);
  // Who else coaches each team: the person's own seats, and each paid team they own even without a seat on its staff.
  const paidOwnedTeamIds = paidOwned.map(p => wsFacts.get(p.orgId)?.teamId).filter((id): id is string => !!id);
  const staff = await listActiveStaffForTeams([...new Set([...staffTeamIds, ...paidOwnedTeamIds])]);

  const paidTeams: PaidTeam[] = [];
  const plansLeft: string[] = [];
  let plansThatRenewAgain = 0;
  for (const p of paidOwned) {
    const ws = wsFacts.get(p.orgId);
    const name = names[p.orgId] ?? 'Your team';
    const preview = await planPreview(p.orgId, false);
    if (preview.ends) plansThatRenewAgain += 1;
    if (preview.left) plansLeft.push(W.planLeft[preview.left](name));
    const teamStaff = ws?.teamId ? staff.filter(s => s.teamId === ws.teamId && s.userId !== userId) : [];
    const coachNames = teamStaff.length > 0 ? await quiet('the coaches’ names', {} as Record<string, string>, () => getOrgMemberDisplayNames(p.orgId, teamStaff.map(s => s.userId))) : {};
    const team = stepInTeams.find(t => t.orgId === p.orgId);
    const step = team ? pickStepIn(team, userId) : null;
    const stepName = step ? (await quiet('the head coach’s name', {} as Record<string, string>, () => getOrgMemberDisplayNames(p.orgId, [step.userId])))[step.userId] ?? null : null;
    const live = ws?.teamId ? !!(await quiet('the season', null, () => getActiveRepProgramYear(ws.teamId!))) : false;
    paidTeams.push({
      orgId: p.orgId, orgSlug: memberships.find(m => m.orgId === p.orgId)?.orgSlug ?? '',
      teamId: ws?.teamId ?? null, teamName: name,
      ends: preview.ends ? { paidThrough: longDay(ws?.periodEnd), standing: preview.standing } : null, left: preview.left,
      otherCoaches: teamStaff.map(s => coachNames[s.userId]).filter((n): n is string => !!n),
      stepIn: stepName, live,
    });
  }

  // A coach team they alone own that is not paid by them: the head coach still steps in (Stage 3 C); say so.
  for (const orgId of aloneCoachTeams) {
    if (paidOwned.some(p => p.orgId === orgId)) continue;
    const team = stepInTeams.find(t => t.orgId === orgId);
    const step = team ? pickStepIn(team, userId) : null;
    if (!step) continue;
    const n = (await quiet('the head coach’s name', {} as Record<string, string>, () => getOrgMemberDisplayNames(orgId, [step.userId])))[step.userId];
    if (n) notices.push({ tone: 'olive', ...W.stepsInBand(names[orgId] ?? 'Your team', n) });
  }

  const paidFor: CloseScreenView['paidFor'] = [];
  for (const p of payerPortals) {
    const preview = await planPreview(p.orgId, true);
    if (!preview.ends) continue;
    plansThatRenewAgain += 1;
    paidFor.push({ team: names[p.orgId] ?? 'Your team', date: longDay(wsFacts.get(p.orgId)?.periodEnd), standing: preview.standing });
  }

  // A club they alone own and asked us to delete: closing stops its plan (owner 2026-12-16). Not quiet, as above: it
  // decides what the screen promises.
  for (const c of clubsWhosePlanStops(ownerships)) {
    const preview = await planPreview(c.orgId, true);
    if (!preview.ends) continue;
    plansThatRenewAgain += 1;
    notices.push({ tone: 'olive', ...W.clubPlanBand(c.orgName, longDay(upcomingDate(await orgPeriodEnd(c.orgId), new Date())), preview.standing) });
  }

  // Whose team each is: it decides who can add a coach to one left with none. Quiet: a failed read drops that warning.
  const teamOrgs = await quiet('the teams’ clubs', new Map<string, { id: string; name: string; isCoachTeam: boolean }>(), async () => {
    const ids = [...new Set((teamRows ?? []).map(t => t.org_id as string))];
    if (ids.length === 0) return new Map();
    const { data, error } = await supabaseAdmin.from('organizations').select('id, name, account_kind').in('id', ids);
    if (error) throw new Error(error.message);
    return new Map((data ?? []).map(o => [o.id as string, { id: o.id as string, name: o.name as string, isCoachTeam: o.account_kind === 'team_workspace' }]));
  });

  // Team warnings (§6.2, §6.3, §9.1): other staff carry on; the only coach of a team (deleted or kept); unsettled money.
  const paidTeamIds = new Set(paidTeams.map(t => t.teamId).filter(Boolean));
  for (const id of staffTeamIds) {
    if (paidTeamIds.has(id)) continue; // the paid team's own block says it
    const others = staff.filter(s => s.teamId === id && s.userId !== userId);
    if (others.length > 0) { notices.push({ tone: 'olive', ...W.carriesOn(teamName(id)) }); continue; }
    const org = teamOrgs.get((teamRows ?? []).find(t => t.id === id)?.org_id as string);
    const helper = keptTeamHelper(org, aloneCoachTeams);
    if (helper === 'support') notices.push({ tone: 'amber', ...W.onlyCoachKeptOwn(teamName(id)) });
    if (helper === 'club') notices.push({ tone: 'amber', ...W.onlyCoachKeptClub(teamName(id), org!.name) });
  }
  for (const t of paidTeams) {
    if (t.otherCoaches.length === 0) notices.push({ tone: 'amber', ...W.onlyCoachPaid(t.teamName, t.live) });
  }
  // A free team under a paid team is never "deleted with its players": closing keeps it, or deletes it with the paid team,
  // whose own block says so.
  const underPaid = new Set(bases.map(b => b.basicTeamId));
  for (const id of soloFree) {
    if (underPaid.has(id)) continue;
    const t = freeTeams.find(x => x.id === id);
    if (t) notices.push({ tone: 'amber', ...W.onlyCoachFree(t.name) });
  }
  for (const id of staffTeamIds) {
    const mine = staff.find(s => s.teamId === id && s.userId === userId);
    if (!mine || !canViewMoney(resolveMembershipCapabilities(mine))) continue;
    const owing = await quiet('the team’s unsettled money', 0, async () => {
      const season = await getActiveRepProgramYear(id);
      if (!season) return 0;
      const sheet = await loadSeasonSettlement({ programYear: season, capabilities: resolveMembershipCapabilities(mine) });
      return unsettledFamilyCounts(sheet.rows).familiesOwing;
    });
    if (owing > 0) notices.push({ tone: 'amber', ...W.unsettled(teamName(id), owing) });
  }

  // What stays: the kinds of record that name them, as counts.
  const kinds = records ? (Object.keys(W.recordKinds) as (keyof typeof W.recordKinds)[]).filter(k => records[k] > 0) : [];
  const recordsBlock = kinds.length > 0
    ? { lead: W.recordsLead(clubSeats.length === 1 ? clubSeats[0].orgName : null), rows: kinds.map(k => ({ label: W.recordKinds[k], count: records![k] })) }
    : null;

  // The clubs they own (6a): the engine's own refusal list decides "needs".
  const needs = new Set(clubsNeedingHandover(ownerships).map(c => c.orgId));
  const clubs: ClubRow[] = ownerships.filter((o: Ownership) => !o.isCoachTeam).map(o => ({
    orgId: o.orgId, orgName: o.orgName, orgSlug: memberships.find(m => m.orgId === o.orgId)?.orgSlug ?? '',
    state: needs.has(o.orgId) ? 'needs' : o.deletionRequestOpen ? 'requested' : 'fine',
  }));

  return {
    email: user.email ?? '', twoStep, hasPassword, ends, childRecords, records: recordsBlock, notices,
    clubs, paidTeams, paidFor, plansLeft, plansThatRenewAgain,
  };
}
