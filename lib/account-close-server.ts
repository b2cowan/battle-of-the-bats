import 'server-only';
import { randomBytes } from 'node:crypto';
import { supabaseAdmin } from './supabase-admin';
import { captureError } from './observability';
import { getStripe } from './stripe';
import { signOutEverywhere } from './two-step-reset';
import { writeOrgBillingAudit } from './billing-retention';
import { endingDeps, readEndingAccount } from './plan-ending-server';
import { endedPortalFreeTime, runningPortalFreeTime } from './portal-free-time-server';
import { orgOwnerEmails } from './notify-recipients';
import { removeAccountAlertAddresses } from './account-alert-addresses';
import { deleteAskNoticesNaming } from './access-asks-server';
import { deleteTeamTimeAskNoticesNaming } from './team-time-asks-server';
import { countRecordsNaming, keepClubNames } from './kept-names-server';
import { closedPlaceholderEmail, isClosedPlaceholderEmail } from './kept-names';
import { accountIsReachable, reachableEmail } from './account-reachable';
import { getOrgMemberDisplayNames } from './db';
import { clearAddressFromOrgHistory, writeOrgAudit } from './org-audit';
import { stopAddress } from './email-address-stops';
import { sendEmail, teamOwnerSteppedInHtml, type HandoverPlanLine } from './email';
import { formatStoredDate } from './timezone';
import { WAITING_ROLE_CLEARED } from './waiting-board-role';
import { LEVEL_LIMIT_CLEARED, TOURNAMENT_LIMIT_CLEARED } from './member-access';
import { roleChangeStartsGrace, startTwoStepGrace } from './two-step-grace';
import { listActiveHeadCoachesForTeams, listActiveStaffForTeams, removeFromLiveSeasonCoachList } from './coach-membership';
import { deleteOrganization } from './org-delete-server';
import { runNightlyWipe } from './account-closures-nightly';
import { getActiveOwnedTeamWorkspace } from './team-workspace-owned';
import { payerAccessFor, tellOwnersPayerResumed, tellOwnersPayerStopped } from './team-payer-server';
import {
  ACCOUNT_ALERT_ADDRESS_TABLES, STATUS_AT_CLOSE, SUSPENDED_TABLES, linksWithVerdict, splitKey,
  type AccountClosureSnapshot, type LinkKey, type SuspendedTable,
} from './account-close-plan';
import {
  WIPE_GRACE_MS, closeAccount, hashUndoToken, newUndoToken, undoClose, undoRefusal, wipeClosure,
  type CloseDeps, type ClosedVia, type ClosureRow, type Ownership, type OwnedPortal, type PlanDeps, type PlanEndOutcome,
  type RestoreOutcome, type SnapshotRow, type StepInTeam,
} from './account-close';

/**
 * THE CLOSE ENGINE'S REAL DEPENDENCIES (Close my account, Stage 2). The logic and its order live in lib/account-close.ts;
 * this file is only how each step reaches the database, the sign-in service and Stripe. The two emails are passed in by the
 * caller (Stage 5 writes them); the only one sent from here is Stage 3 C's, to a head coach who now owns a team.
 */

/** The ban the support console's Ban uses (`users/[id]/ban`): ten years. A wiped placeholder gets a hundred. */
const CLOSE_BAN = '87600h';
const FOREVER_BAN = '876000h';

/** Who the platform audit lines of a wipe's team deletion name (no staff member pressed anything). */
const WIPE_ACTOR = 'account-closures-nightly';

/** Of each night's batch, at least this many go to closures whose paid team is waiting (they never starve the fresh ones). */
const WAITING_SLICE = 5;

/** Statuses a close leaves alone: already ended (a family link) or already in its close status. */
const ENDED_STATUSES: Partial<Record<SuspendedTable, string[]>> = { family_links: ['declined', 'revoked'] };
/** Tables whose close also stamps `revoked_at` (and restores it on undo). */
const STAMPS_REVOKED_AT: ReadonlySet<SuspendedTable> = new Set(['rep_team_staff_memberships', 'family_links']);
/** delete-at-close links where only the OUTSTANDING rows go at close: an accepted invitation is the record of who invited a
 *  coach still on the team (it goes with the account if the account is deleted: ON DELETE CASCADE, mig 174). */
const OUTSTANDING_ONLY: Partial<Record<LinkKey, string[]>> = {
  'assistant_invite_tokens.invited_by_user_id': ['pending_approval', 'pending'],
};

function inBatches<T>(items: T[], size = 100): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

type ClosureDbRow = {
  id: string; user_id: string; state: ClosureRow['state']; closed_at: string; purge_after: string;
  snapshot: AccountClosureSnapshot | null; final_email_at: string | null;
};
const CLOSURE_COLUMNS = 'id, user_id, state, closed_at, purge_after, snapshot, final_email_at';
const fromDb = (r: ClosureDbRow): ClosureRow => ({
  id: r.id, userId: r.user_id, state: r.state, closedAt: r.closed_at, purgeAfter: r.purge_after,
  snapshot: r.snapshot, finalEmailAt: r.final_email_at,
});

function fail(what: string, error: { message: string } | null | undefined): void {
  if (error) throw new Error(`${what}: ${error.message}`);
}

async function deleteLinks(userId: string, links: LinkKey[], what: string): Promise<void> {
  for (const link of links) {
    const [table, column] = splitKey(link);
    const { error } = await supabaseAdmin.from(table).delete().eq(column, userId);
    fail(`${what} (${link})`, error);
  }
}

async function setBan(userId: string, duration: string): Promise<void> {
  const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { ban_duration: duration });
  fail('Couldn’t set the sign-in ban', error);
}

/** True when someone other than the closer, with a seat on this coach team (any status), has a closure still open. */
async function anotherPersonIsClosing(orgId: string, closerUserId: string): Promise<boolean> {
  // Owners and coaches both hold an organization seat on a coach team (any status: a closing person's is suspended).
  const { data: seats, error: seatError } = await supabaseAdmin.from('organization_members').select('user_id').eq('organization_id', orgId);
  fail('Couldn’t read the team’s people', seatError);
  const others = [...new Set((seats ?? []).map(r => r.user_id as string | null).filter((id): id is string => !!id && id !== closerUserId))];
  if (others.length === 0) return false;
  const { data: open, error } = await supabaseAdmin.from('account_closures').select('id').eq('state', 'closed').in('user_id', others).limit(1);
  fail('Couldn’t read the team’s open closures', error);
  return (open ?? []).length > 0;
}

export const planDeps: PlanDeps = {
  async readOwnedPortals(userId) {
    const { data: seats, error } = await supabaseAdmin.from('organization_members').select('organization_id')
      .eq('user_id', userId).eq('role', 'owner').eq('status', 'active');
    fail('Couldn’t read the teams this person owns', error);
    const orgIds = [...new Set((seats ?? []).map(s => s.organization_id as string))];
    if (orgIds.length === 0) return [];
    const [{ data: ws, error: wsError }, { data: owners, error: ownersError }] = await Promise.all([
      supabaseAdmin.from('team_workspaces').select('workspace_org_id, billing_mode, workspace_state, billing_owner_user_id').in('workspace_org_id', orgIds),
      supabaseAdmin.from('organization_members').select('organization_id').in('organization_id', orgIds).eq('role', 'owner').eq('status', 'active'),
    ]);
    fail('Couldn’t read the coach teams', wsError);
    fail('Couldn’t count the teams’ owners', ownersError);
    const ownerCount = (orgId: string) => (owners ?? []).filter(o => o.organization_id === orgId).length;
    return (ws ?? []).map((w): OwnedPortal => ({
      orgId: w.workspace_org_id as string, billingMode: w.billing_mode as string | null,
      workspaceState: w.workspace_state as string | null, activeOwners: ownerCount(w.workspace_org_id as string),
      billingOwnerUserId: (w.billing_owner_user_id as string | null) ?? null,
    }));
  },
  async readPaidForPortals(userId) {
    const { data, error } = await supabaseAdmin.from('team_workspaces').select('workspace_org_id, billing_mode, billing_owner_user_id')
      .eq('billing_owner_user_id', userId).eq('billing_mode', 'team_direct');
    fail('Couldn’t read the plans this person pays for', error);
    return (data ?? []).map(w => ({
      orgId: w.workspace_org_id as string, billingMode: w.billing_mode as string | null,
      billingOwnerUserId: (w.billing_owner_user_id as string | null) ?? null,
    }));
  },
  readEndingAccount,
  async onFreeTime(orgId) {
    return Boolean((await runningPortalFreeTime(orgId)) ?? (await endedPortalFreeTime(orgId)));
  },
  ending: endingDeps,
  async stopSubscriptionNow(subscriptionId) {
    await getStripe().subscriptions.cancel(subscriptionId);
  },
  writeBillingAudit: writeOrgBillingAudit,
};

/** The engine's dependencies. `sendClosedEmail` / `sendFinalEmail` come from the caller (Stage 5's emails). */
/**
 * Delete a free team nobody is left on. Never one that is a paid team's base (team_workspaces.basic_coach_team_id): those are
 * the paid team's players, fees and sign-ups, and they go only when the paid team does (`deletePaidTeam`).
 */
async function deleteFreeTeamIfUnused(teamId: string): Promise<void> {
  const { count, error: countError } = await supabaseAdmin.from('basic_coach_team_users')
    .select('id', { count: 'exact', head: true }).eq('basic_coach_team_id', teamId).eq('status', 'active');
  if (countError || count == null) throw new Error(`Couldn’t count the free team’s members: ${countError?.message ?? 'no count'}`);
  if (count > 0) return; // another coach carries on with it
  const { count: bridged, error: bridgeError } = await supabaseAdmin.from('team_workspaces')
    .select('id', { count: 'exact', head: true }).eq('basic_coach_team_id', teamId);
  if (bridgeError || bridged == null) throw new Error(`Couldn’t check the free team’s paid portal: ${bridgeError?.message ?? 'no count'}`);
  if (bridged > 0) return;
  const { error: delError } = await supabaseAdmin.from('basic_coach_teams').delete().eq('id', teamId);
  fail('Couldn’t delete the solo free team', delError);
}

export function accountCloseDeps(emails: Pick<CloseDeps, 'sendClosedEmail' | 'sendFinalEmail'>): CloseDeps {
  return {
    now: () => new Date(),
    newToken: newUndoToken,

    async readOwnerships(userId) {
      const { data: seats, error } = await supabaseAdmin.from('organization_members').select('organization_id')
        .eq('user_id', userId).eq('role', 'owner').eq('status', 'active');
      fail('Couldn’t read the clubs this person owns', error);
      const orgIds = [...new Set((seats ?? []).map(s => s.organization_id as string))];
      if (orgIds.length === 0) return [];
      const [orgs, owners, requests] = await Promise.all([
        supabaseAdmin.from('organizations').select('id, name, account_kind').in('id', orgIds),
        supabaseAdmin.from('organization_members').select('organization_id').in('organization_id', orgIds).eq('role', 'owner').eq('status', 'active'),
        supabaseAdmin.from('org_deletion_requests').select('org_id').in('org_id', orgIds).eq('status', 'sent'),
      ]);
      fail('Couldn’t read the clubs', orgs.error);
      fail('Couldn’t count the clubs’ owners', owners.error);
      fail('Couldn’t read the clubs’ deletion requests', requests.error);
      return (orgs.data ?? []).map((o): Ownership => ({
        orgId: o.id as string,
        orgName: o.name as string,
        isCoachTeam: o.account_kind === 'team_workspace',
        activeOwners: (owners.data ?? []).filter(r => r.organization_id === o.id).length,
        deletionRequestOpen: (requests.data ?? []).some(r => r.org_id === o.id),
      }));
    },

    async findOpenClosure(userId) {
      const { data, error } = await supabaseAdmin.from('account_closures').select(CLOSURE_COLUMNS)
        .eq('user_id', userId).eq('state', 'closed').maybeSingle<ClosureDbRow>();
      fail('Couldn’t read the account’s closure', error);
      return data ? fromDb(data) : null;
    },

    async readRowsToSuspend(userId) {
      const out: SnapshotRow[] = [];
      for (const table of SUSPENDED_TABLES) {
        const stamps = STAMPS_REVOKED_AT.has(table);
        const { data, error } = await supabaseAdmin.from(table).select(stamps ? 'id, status, revoked_at' : 'id, status').eq('user_id', userId);
        fail(`Couldn’t read ${table}`, error);
        const leave = new Set([STATUS_AT_CLOSE[table], ...(ENDED_STATUSES[table] ?? [])]);
        for (const r of (data ?? []) as unknown as Array<{ id: string; status: string; revoked_at?: string | null }>) {
          if (leave.has(r.status)) continue;
          out.push({ table, id: r.id, status: r.status, ...(stamps ? { revokedAt: r.revoked_at ?? null } : {}) });
        }
      }
      return out;
    },

    async insertClosure(row) {
      const { data, error } = await supabaseAdmin.from('account_closures').insert({
        user_id: row.userId, closed_via: row.via, closed_at: row.closedAt, purge_after: row.purgeAfter,
        undo_token_hash: row.undoTokenHash, snapshot: row.snapshot, state: 'closed',
      }).select(CLOSURE_COLUMNS).single<ClosureDbRow>();
      if (error?.code === '23505') return 'conflict';
      fail('Couldn’t record the closure', error);
      return fromDb(data!);
    },

    async updateSnapshot(closureId, snapshot) {
      const { error } = await supabaseAdmin.from('account_closures').update({ snapshot }).eq('id', closureId).eq('state', 'closed');
      fail('Couldn’t update the closure’s snapshot', error);
    },

    async suspendRows(rows, at) {
      // Grouped by table and the status read, and conditional on it: a row that moved since the read is left as it is
      // (undo then finds it out of the close's status and leaves it too).
      const groups = new Map<string, { table: SuspendedTable; from: string; ids: string[] }>();
      for (const r of rows) {
        const k = `${r.table}|${r.status}`;
        const g = groups.get(k) ?? { table: r.table, from: r.status, ids: [] };
        g.ids.push(r.id);
        groups.set(k, g);
      }
      for (const g of groups.values()) {
        const patch: Record<string, unknown> = { status: STATUS_AT_CLOSE[g.table] };
        if (STAMPS_REVOKED_AT.has(g.table)) patch.revoked_at = at;
        if (g.table === 'family_links') patch.ended_by = 'parent'; // the person left (mig 453's value for it)
        // In batches: a busy coach's chat rooms alone can run to hundreds, past what one request's address can carry.
        for (const ids of inBatches(g.ids)) {
          const { error } = await supabaseAdmin.from(g.table).update(patch).in('id', ids).eq('status', g.from);
          fail(`Couldn’t suspend ${g.table}`, error);
        }
      }
    },

    async countActiveOwners(orgIds) {
      const { data, error } = await supabaseAdmin.from('organization_members').select('organization_id')
        .in('organization_id', orgIds).eq('role', 'owner').eq('status', 'active');
      fail('Couldn’t count the clubs’ owners', error);
      const counts = new Map<string, number>();
      for (const r of data ?? []) counts.set(r.organization_id as string, (counts.get(r.organization_id as string) ?? 0) + 1);
      return counts;
    },

    async abandonClosure(closureId, at) {
      const { error } = await supabaseAdmin.from('account_closures').update({ state: 'reopened', reopened_at: at })
        .eq('id', closureId).eq('state', 'closed');
      fail('Couldn’t mark the unfinished closure reopened', error);
    },

    ban: userId => setBan(userId, CLOSE_BAN),
    endSessions: signOutEverywhere,
    removeAlertAddresses: removeAccountAlertAddresses,
    async deleteAtClose(userId) {
      const alerts = new Set(ACCOUNT_ALERT_ADDRESS_TABLES.map(t => `${t.table}.${t.byColumn}`));
      for (const link of linksWithVerdict('delete-at-close').filter(k => !alerts.has(k))) {
        const [table, column] = splitKey(link);
        let q = supabaseAdmin.from(table).delete().eq(column, userId);
        const outstanding = OUTSTANDING_ONLY[link];
        if (outstanding) q = q.in('status', outstanding);
        const { error } = await q;
        fail(`Couldn’t remove a delete-at-close row (${link})`, error);
      }
      // Their asks for access went above (org_access_asks.asked_by); the owners' bell notices that name them go with them
      // (Club seats Stage 4, legal MUST 5: a note naming a colleague gets the ask's clock).
      try { await deleteAskNoticesNaming(userId); } catch (e) { fail('Couldn’t remove the notices of their asks for access', e as { message: string }); }
      try { await deleteTeamTimeAskNoticesNaming(userId); } catch (e) { fail('Couldn’t remove the notices of their asks for field time', e as { message: string }); }
    },
    plans: planDeps,

    // ── Stage 3 C: the head coach steps in ──
    async readStepInTeams(orgIds) {
      const { data: wss, error } = await supabaseAdmin.from('team_workspaces').select('workspace_org_id, rep_team_id, primary_owner_user_id, free_time_given_at')
        .in('workspace_org_id', orgIds);
      fail('Couldn’t read the teams this person owns', error);
      const teams = (wss ?? []).filter(w => !!w.rep_team_id && !!w.workspace_org_id);
      if (teams.length === 0) return [];
      // Through the staff module's own reader (membership semantics live there), earliest seat first.
      const seats = await listActiveHeadCoachesForTeams(teams.map(t => t.rep_team_id as string));
      const userIds = [...new Set(seats.map(r => r.userId))];
      const [members, closures] = userIds.length === 0 ? [{ data: [], error: null }, { data: [], error: null }] : await Promise.all([
        supabaseAdmin.from('organization_members').select('id, organization_id, user_id, role, status')
          .in('organization_id', teams.map(t => t.workspace_org_id as string)).in('user_id', userIds),
        supabaseAdmin.from('account_closures').select('user_id').in('user_id', userIds).eq('state', 'closed'),
      ]);
      fail('Couldn’t read the head coaches’ places in the teams', members.error);
      fail('Couldn’t read the head coaches’ closures', closures.error);
      const closing = new Set((closures.data ?? []).map(r => r.user_id as string));
      const reachable = new Map<string, boolean>();
      // The hand-over's two refusals, asked of each head coach (see StepInCandidate.ownsAnotherTeam): a doubt reads as "owns".
      const paidTeamElsewhere = new Map<string, string | null>();
      const freeTimeOwnerOf = new Map<string, string[]>();
      for (const id of userIds) {
        const { data, error: userError } = await supabaseAdmin.auth.admin.getUserById(id);
        reachable.set(id, !userError && accountIsReachable(data.user));
        paidTeamElsewhere.set(id, (await getActiveOwnedTeamWorkspace(id))?.workspaceOrgId ?? null);
      }
      if (teams.some(t => !!t.free_time_given_at)) {
        const { data: marked, error: markedError } = await supabaseAdmin.from('team_workspaces').select('workspace_org_id, primary_owner_user_id')
          .in('primary_owner_user_id', userIds).not('free_time_given_at', 'is', null);
        fail('Couldn’t read the head coaches’ free-time teams', markedError);
        for (const m of marked ?? []) {
          const owner = m.primary_owner_user_id as string;
          freeTimeOwnerOf.set(owner, [...(freeTimeOwnerOf.get(owner) ?? []), m.workspace_org_id as string]);
        }
      }
      const ownsAnotherTeam = (userId: string, t: { workspace_org_id: unknown; free_time_given_at: unknown }) => {
        const paid = paidTeamElsewhere.get(userId);
        if (paid && paid !== t.workspace_org_id) return true;
        return !!t.free_time_given_at && (freeTimeOwnerOf.get(userId) ?? []).some(o => o !== t.workspace_org_id);
      };
      return teams.map((t): StepInTeam => ({
        orgId: t.workspace_org_id as string,
        primaryOwnerUserId: (t.primary_owner_user_id as string | null) ?? null,
        headCoaches: seats.filter(r => r.teamId === t.rep_team_id).map(r => {
          const m = (members.data ?? []).find(x => x.organization_id === t.workspace_org_id && x.user_id === r.userId);
          return {
            userId: r.userId, membershipId: (m?.id as string | undefined) ?? null,
            membershipRole: (m?.role as string | undefined) ?? null, membershipStatus: (m?.status as string | undefined) ?? null,
            seatCreatedAt: r.createdAt, reachable: reachable.get(r.userId) ?? false, closing: closing.has(r.userId),
            ownsAnotherTeam: ownsAnotherTeam(r.userId, t),
          };
        }),
      }));
    },

    async promoteStepIn(s) {
      const { data, error } = await supabaseAdmin.from('organization_members')
        .update({ role: 'owner', ...WAITING_ROLE_CLEARED, ...LEVEL_LIMIT_CLEARED, ...TOURNAMENT_LIMIT_CLEARED })
        .eq('id', s.membershipId).eq('organization_id', s.orgId).eq('role', 'coach').eq('status', 'active').select('id');
      fail('Couldn’t make the head coach the owner', error);
      if ((data ?? []).length !== 1) return false;
      // The owner column follows, only while it still holds what RECORD read (the six column-gates find the team by it).
      let q = supabaseAdmin.from('team_workspaces').update({ primary_owner_user_id: s.userId }).eq('workspace_org_id', s.orgId);
      q = s.previousPrimaryOwnerUserId ? q.eq('primary_owner_user_id', s.previousPrimaryOwnerUserId) : q.is('primary_owner_user_id', null);
      const { data: moved, error: columnError } = await q.select('id');
      if (columnError || (moved ?? []).length !== 1) {
        // The role goes back BEFORE anything is thrown or refused (/review 2026-12-14): the close records only a step-in that
        // returned true, so a role left as owner here would survive the close's rollback. A column that moved meanwhile (a
        // handover landed between RECORD and ACT) is "no step-in", never a second owner nobody chose.
        const { error: backError } = await supabaseAdmin.from('organization_members').update({ role: 'coach' })
          .eq('id', s.membershipId).eq('organization_id', s.orgId).eq('role', 'owner');
        fail('Couldn’t put the head coach’s role back after the owner column refused', backError);
        fail('Couldn’t move the team’s owner column', columnError);
        return false;
      }
      // Two-step (Board Ready, Part 3): a coach team's seats never require a code today, so this starts nothing. Kept so the
      // rule decides (tests/unit/two-step-part3.test.ts lists every place a seat begins). It never throws.
      if (roleChangeStartsGrace('coach', 'owner')) {
        await startTwoStepGrace(s.userId, s.orgId, 'owner');
      }
      return true;
    },

    async takeBackStepIn(s) {
      const { error: columnError } = await supabaseAdmin.from('team_workspaces').update({ primary_owner_user_id: s.previousPrimaryOwnerUserId })
        .eq('workspace_org_id', s.orgId).eq('primary_owner_user_id', s.userId);
      fail('Couldn’t put the team’s owner column back', columnError);
      const { error } = await supabaseAdmin.from('organization_members').update({ role: 'coach' })
        .eq('id', s.membershipId).eq('organization_id', s.orgId).eq('role', 'owner');
      fail('Couldn’t put the head coach’s role back', error);
    },

    async restoreOwnerColumn(s, returningUserId) {
      const { error } = await supabaseAdmin.from('team_workspaces').update({ primary_owner_user_id: returningUserId })
        .eq('workspace_org_id', s.orgId).eq('primary_owner_user_id', s.userId);
      fail('Couldn’t give the team’s owner column back', error);
    },

    async announceStepIn(s, closerUserId, plan) {
      const line: HandoverPlanLine = plan?.outcome === 'scheduled'
        ? { kind: 'ends', paidThrough: plan.paidThrough ? formatStoredDate(plan.paidThrough, { withYear: true, longMonth: true }) : null, standing: plan.standing }
        : plan?.outcome === 'ended' ? { kind: 'ended' } : { kind: 'none' };
      // /accounting recommendation 5, as the handover's line: the billing record as it stood, findable after a new checkout.
      const { data: record } = await supabaseAdmin.from('team_workspaces').select('stripe_customer_id, stripe_subscription_id, billing_owner_user_id, billing_mode')
        .eq('workspace_org_id', s.orgId).maybeSingle();
      await writeOrgAudit(s.orgId, closerUserId, s.userId, 'team_owner_stepped_in', {
        previousPrimaryOwnerUserId: s.previousPrimaryOwnerUserId, plan: plan?.outcome ?? 'nothing',
        previousStripeCustomerId: record?.stripe_customer_id ?? null, previousStripeSubscriptionId: record?.stripe_subscription_id ?? null,
        billingOwnerUserId: record?.billing_owner_user_id ?? null, billingMode: record?.billing_mode ?? null,
      });
      const { data: account, error } = await supabaseAdmin.auth.admin.getUserById(s.userId);
      fail('Couldn’t read the head coach’s account', error);
      const to = reachableEmail(account.user);
      if (!to) return;
      const [{ data: org }, { data: ws }, names] = await Promise.all([
        supabaseAdmin.from('organizations').select('name, slug').eq('id', s.orgId).maybeSingle<{ name: string; slug: string }>(),
        supabaseAdmin.from('team_workspaces').select('rep_team_id').eq('workspace_org_id', s.orgId).maybeSingle<{ rep_team_id: string | null }>(),
        getOrgMemberDisplayNames(s.orgId, [closerUserId]).catch(() => ({} as Record<string, string>)),
      ]);
      const team = ws?.rep_team_id
        ? (await supabaseAdmin.from('rep_teams').select('name').eq('id', ws.rep_team_id).maybeSingle<{ name: string }>()).data?.name
        : null;
      const teamName = team ?? org?.name ?? 'your team';
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';
      await sendEmail(
        to,
        `You now own ${teamName}`,
        teamOwnerSteppedInHtml({
          teamName, closerName: names[closerUserId] ?? null, plan: line,
          openUrl: `${appUrl}/auth/login?next=${encodeURIComponent(`/${org?.slug ?? ''}/coaches`)}`,
        }),
        { kind: 'team_owner_stepped_in', orgId: s.orgId, askedBy: closerUserId },
      );
    },

    async announcePayerStop(orgId, closerUserId, paidThrough, standing) {
      // The team's name as Plans you pay for shows it (the payer read still finds the team: the closer no longer owns it).
      const access = await payerAccessFor(closerUserId, orgId).catch(() => null);
      await tellOwnersPayerStopped({ orgId, payerUserId: closerUserId, teamName: access?.teamName ?? 'Your team', endsAt: paidThrough, unpaid: !!standing });
    },

    async announcePayerKept(orgId, payerUserId, renewsOn) {
      const access = await payerAccessFor(payerUserId, orgId).catch(() => null);
      await tellOwnersPayerResumed({ orgId, payerUserId, teamName: access?.teamName ?? 'Your team', renewsOn });
    },

    sendClosedEmail: emails.sendClosedEmail,

    async findClosureByTokenHash(hash) {
      const { data, error } = await supabaseAdmin.from('account_closures').select(CLOSURE_COLUMNS)
        .eq('undo_token_hash', hash).maybeSingle<ClosureDbRow>();
      fail('Couldn’t read the closure', error);
      return data ? fromDb(data) : null;
    },

    async reopenClosure(closureId, at) {
      const { data, error } = await supabaseAdmin.from('account_closures').update({ state: 'reopened', reopened_at: at })
        .eq('id', closureId).eq('state', 'closed').select('id');
      fail('Couldn’t reopen the closure', error);
      return (data ?? []).length === 1;
    },

    async restoreRow(row): Promise<RestoreOutcome> {
      const patch: Record<string, unknown> = { status: row.status };
      if (STAMPS_REVOKED_AT.has(row.table)) patch.revoked_at = row.revokedAt ?? null;
      if (row.table === 'family_links') patch.ended_by = null; // only a revoked/declined row carries one (mig 453 CHECK)
      const { data, error } = await supabaseAdmin.from(row.table).update(patch)
        .eq('id', row.id).eq('status', STATUS_AT_CLOSE[row.table]).select('id');
      if (error?.code === '23505') return 'conflict'; // e.g. family_links_live_child_uniq: re-invited meanwhile
      fail(`Couldn’t restore ${row.table}`, error);
      return (data ?? []).length === 1 ? 'restored' : 'changed';
    },

    unban: userId => setBan(userId, 'none'),

    async revertReopen(closureId) {
      const { error } = await supabaseAdmin.from('account_closures').update({ state: 'closed', reopened_at: null })
        .eq('id', closureId).eq('state', 'reopened');
      fail('Couldn’t put the closure back to closed', error);
    },

    async readClosure(closureId) {
      const { data, error } = await supabaseAdmin.from('account_closures').select(CLOSURE_COLUMNS).eq('id', closureId).maybeSingle<ClosureDbRow>();
      fail('Couldn’t read the closure', error);
      return data ? fromDb(data) : null;
    },
    sendFinalEmail: emails.sendFinalEmail,
    async markFinalEmailSent(closureId, at) {
      const { data, error } = await supabaseAdmin.from('account_closures').update({ final_email_at: at })
        .eq('id', closureId).eq('state', 'closed').is('final_email_at', null).select('id');
      fail('Couldn’t stamp the final email', error);
      return (data ?? []).length === 1;
    },

    countEndStateRecords: countRecordsNaming,

    async readAccountEmail(userId) {
      const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
      if (error) {
        if (error.status === 404 || /not.?found/i.test(error.message)) return null;
        throw new Error(`Couldn’t read the account: ${error.message}`);
      }
      const email = data.user?.email ?? null;
      return email && !isClosedPlaceholderEmail(email) ? email : null;
    },

    async accountIsLive(userId) {
      const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
      if (error) {
        if (error.status === 404 || /not.?found/i.test(error.message)) return false;
        throw new Error(`Couldn’t read the account: ${error.message}`);
      }
      return accountIsReachable(data.user);
    },

    async moveStripeCustomerEmails(email) {
      const stripe = getStripe();
      const same = (a: string) => a.toLowerCase() === email.toLowerCase();
      // Stripe's email filter matches the exact spelling, so the address is looked up as stored and in lower case.
      const seen = new Map<string, { id: string }>();
      for (const spelling of new Set([email, email.toLowerCase()])) {
        for await (const c of stripe.customers.list({ email: spelling, limit: 100 })) {
          if (same(c.email ?? '')) seen.set(c.id, c);
        }
      }
      for (const c of seen.values()) {
        // Every organization billed through this customer; an error stops the wipe (it runs again) rather than blank an
        // address a live owner still needs.
        const [orgs, wss] = await Promise.all([
          supabaseAdmin.from('organizations').select('id').eq('stripe_customer_id', c.id),
          supabaseAdmin.from('team_workspaces').select('workspace_org_id').eq('stripe_customer_id', c.id),
        ]);
        fail('Couldn’t read the organizations billed to a Stripe customer', orgs.error);
        fail('Couldn’t read the teams billed to a Stripe customer', wss.error);
        const orgIds = [...new Set([
          ...(orgs.data ?? []).map(o => o.id as string),
          ...(wss.data ?? []).map(w => w.workspace_org_id as string | null).filter((id): id is string => !!id),
        ])];
        let owner: string | undefined;
        // A coach team's customer is its PAYER's own billing record (lib/team-payer.ts): its address is blanked, never moved to
        // whoever owns the team now (a handover, or a head coach who stepped in), who would get Stripe mail addressed to the
        // closed person (/accounting recommendation 6). Only a club's own customer is moved to another owner.
        const teamOrgIds = new Set((wss.data ?? []).map(w => w.workspace_org_id as string | null).filter((id): id is string => !!id));
        const clubOrgIds = (orgs.data ?? []).map(o => o.id as string).filter(id => !teamOrgIds.has(id));
        // A club's customer that also sits on a club-paid team (org_team_addon) is still the club's: moved to its other owner.
        const billsACoachTeam = teamOrgIds.size > 0 && clubOrgIds.length === 0;
        for (const orgId of billsACoachTeam ? [] : orgIds) {
          owner = (await orgOwnerEmails(orgId)).find(o => !same(o.email) && !isClosedPlaceholderEmail(o.email))?.email;
          if (owner) break;
        }
        // '' clears the field at Stripe: no owner left means no address, never the closed person's.
        await stripe.customers.update(c.id, { email: owner ?? '' });
      }
    },

    keepClubNames: userId => keepClubNames(userId),

    async deleteSoloFreeTeams(userId, snapshot) {
      const rowIds = (snapshot?.rows ?? []).filter(r => r.table === 'basic_coach_team_users').map(r => r.id);
      if (rowIds.length === 0) return;
      const { data, error } = await supabaseAdmin.from('basic_coach_team_users').select('basic_coach_team_id').in('id', rowIds).eq('user_id', userId);
      fail('Couldn’t read the free teams', error);
      for (const teamId of new Set((data ?? []).map(r => r.basic_coach_team_id as string))) await deleteFreeTeamIfUnused(teamId);
    },

    async deleteSuspendedRows(userId) {
      for (const table of SUSPENDED_TABLES) {
        const { error } = await supabaseAdmin.from(table).delete().eq('user_id', userId);
        fail(`Couldn’t delete ${table}`, error);
      }
    },

    async scrubCopies(userId, copies) {
      for (const copy of copies) {
        const patch: Record<string, unknown> = {};
        for (const col of copy.columns) {
          const req = copy.required?.[col];
          patch[col] = req === 'placeholder' ? closedPlaceholderEmail(userId) : req === 'empty' ? '' : null;
        }
        let q = supabaseAdmin.from(copy.table).update(patch).eq(copy.byColumn, userId);
        if (copy.onlyWhereNull) q = q.is(copy.onlyWhereNull, null);
        const { error } = await q;
        fail(`Couldn’t clear the copy in ${copy.table}`, error);
      }
    },

    async readPaidSoloTeams(userId, waiting) {
      // The same allowlist the close screen promised deletion by (isCoachPaidPlanToEnd + no other coach): a coach-paid,
      // independent team on this person's card. Their own owner seat is suspended by now, so "alone" = no OTHER active owner.
      // A remembered (waiting) team is re-checked the same way each night; its payer column may already be cleared by the
      // first run (clearOwnerSeats), so for it an empty payer also passes (/review 2026-12-15).
      const { data: seats, error } = await supabaseAdmin.from('organization_members').select('organization_id')
        .eq('user_id', userId).eq('role', 'owner');
      fail('Couldn’t read the teams this person owned', error);
      const remembered = new Set(waiting);
      const orgIds = [...new Set([...(seats ?? []).map(s => s.organization_id as string), ...waiting])];
      if (orgIds.length === 0) return [];
      const { data: ws, error: wsError } = await supabaseAdmin.from('team_workspaces')
        .select('workspace_org_id, rep_team_id, billing_mode, workspace_state, billing_owner_user_id').in('workspace_org_id', orgIds);
      fail('Couldn’t read the coach teams', wsError);
      // A team with no team record cannot be shown to have no other coach, so it is never deleted here (/review).
      const paid = (ws ?? []).filter(w => w.billing_mode === 'team_direct' && w.workspace_state === 'independent' && !!w.rep_team_id
        && (w.billing_owner_user_id === userId || (remembered.has(w.workspace_org_id as string) && w.billing_owner_user_id == null)));
      if (paid.length === 0) return [];
      const paidOrgIds = paid.map(w => w.workspace_org_id as string);
      const teamIds = paid.map(w => w.rep_team_id as string);
      // The team's coaches through the one membership module (its active seats; the closer's own is revoked by now).
      const [owners, staff] = await Promise.all([
        supabaseAdmin.from('organization_members').select('organization_id').in('organization_id', paidOrgIds)
          .eq('role', 'owner').eq('status', 'active').neq('user_id', userId),
        listActiveStaffForTeams(teamIds),
      ]);
      fail('Couldn’t count the teams’ other owners', owners.error);
      const ownedByOthers = new Set((owners.data ?? []).map(o => o.organization_id as string));
      const coachedByOthers = new Set(staff.filter(m => m.userId !== userId).map(m => m.teamId));
      return paid.filter(w => !ownedByOthers.has(w.workspace_org_id as string) && !coachedByOthers.has(w.rep_team_id as string))
        .map(w => w.workspace_org_id as string);
    },

    async deletePaidTeam(orgId, closerUserId) {
      // Someone else on the team may have closed too and still be inside their own 14 days: their seat is suspended, so the
      // read above does not count it, but their undo would find the team gone. The team waits until that closure ends
      // (undone: they count as staff again and it is never deleted; wiped: nobody is left) (/review 2026-12-15).
      if (await anotherPersonIsClosing(orgId, closerUserId)) return 'waiting';
      // The free team underneath it, read BEFORE the delete (the workspace row goes with the organization). A team that waited
      // a night is deleted after the person's seats are gone, so nothing else would ever find that free team (/review 2026-12-16).
      const { data: bases, error: baseError } = await supabaseAdmin.from('team_workspaces').select('basic_coach_team_id').eq('workspace_org_id', orgId);
      fail('Couldn’t read the paid team’s free base', baseError);
      const deleted = async (): Promise<'deleted'> => {
        for (const b of bases ?? []) if (b.basic_coach_team_id) await deleteFreeTeamIfUnused(b.basic_coach_team_id as string);
        return 'deleted';
      };
      const r = await deleteOrganization(orgId, { email: WIPE_ACTOR, userId: null, label: 'account close wipe' }, {
        reason: 'Close my account: the 14 days ended and no other staff carries this paid coach team on (S6-3).',
        notifyOwner: false, deleteStripeCustomer: false, endSubscriptionNow: true,
      });
      if (r.ok) return deleted();
      // 'not_found' is also what a failed READ of the organization returns, so it counts as deleted only once the row is
      // confirmed gone; otherwise the team is left ownerless and never retried (/review 2026-12-15).
      if (r.refusal === 'not_found') {
        const { data: still, error: readError } = await supabaseAdmin.from('organizations').select('id').eq('id', orgId).maybeSingle();
        if (!readError && !still) return deleted();
      }
      // Nothing changed. The team waits and the next night tries again; the person's own details are wiped regardless, and
      // the nightly report counts it. Money still moving is expected to clear by itself; any other refusal (a read or the
      // delete itself failing) may not, so it is reported as an error for someone to look at (/review 2026-12-15).
      console.error('[account-close] a paid team waits for its deletion:', orgId, r.refusal, r.error);
      if (r.refusal !== 'money_in_flight' && r.refusal !== 'pages_open') {
        await captureError(new Error(`account close wipe: a paid team could not be deleted (${r.refusal}) for org ${orgId}`));
      }
      return 'waiting';
    },

    async removeFromLiveCoachLists(userId) {
      const { data, error } = await supabaseAdmin.from('rep_team_coaches').select('team_id').eq('user_id', userId);
      fail('Couldn’t read the coach lists', error);
      for (const teamId of new Set((data ?? []).map(r => r.team_id as string))) {
        await removeFromLiveSeasonCoachList(teamId, userId);
      }
    },

    async scrubHistoryAddresses(userId, email) {
      await clearAddressFromOrgHistory(email, userId);
    },

    async keepMarketingStop(userId, email) {
      const { data, error } = await supabaseAdmin.from('user_marketing_opt_outs').select('user_id').eq('user_id', userId).maybeSingle();
      fail('Couldn’t read the person’s unsubscribe', error);
      if (data) await stopAddress(email, 'account_closed');
    },

    async deleteAtWipe(userId) {
      await deleteLinks(userId, linksWithVerdict('delete-at-wipe'), 'Couldn’t remove a delete-at-wipe row');
    },

    async clearOwnerSeats(userId) {
      for (const column of linksWithVerdict('owner-seat').map(k => splitKey(k)[1])) {
        const { error } = await supabaseAdmin.from('team_workspaces').update({ [column]: null }).eq(column, userId);
        fail(`Couldn’t clear team_workspaces.${column}`, error);
      }
    },

    async scrubSignIn(userId) {
      // ⚠ The sign-in service MERGES user_metadata key by key (a key set to null is removed; `{}` removes nothing), so every
      // key it holds now is named with null.
      const { data: current, error: readError } = await supabaseAdmin.auth.admin.getUserById(userId);
      fail('Couldn’t read the account to wipe it', readError);
      const clearedMetadata = Object.fromEntries(Object.keys(current.user?.user_metadata ?? {}).map(k => [k, null]));
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        email: closedPlaceholderEmail(userId), email_confirm: true,
        password: randomBytes(32).toString('base64url'),
        user_metadata: clearedMetadata,
      });
      fail('Couldn’t replace the sign-in details', error);
      // Only the kept names stay in app_metadata; the account's own name keys go with user_metadata above.
      const factors = await supabaseAdmin.auth.admin.mfa.listFactors({ userId });
      fail('Couldn’t read the two-step factors', factors.error);
      for (const f of factors.data?.factors ?? []) {
        const { error: delError } = await supabaseAdmin.auth.admin.mfa.deleteFactor({ userId, id: f.id });
        fail('Couldn’t remove a two-step factor', delError);
      }
      await deleteLinks(userId, linksWithVerdict('sign-in'), 'Couldn’t remove a two-step row');
    },

    banForGood: userId => setBan(userId, FOREVER_BAN),

    async deleteAccount(userId) {
      const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
      if (error && !(error.status === 404 || /not.?found/i.test(error.message))) throw new Error(`Couldn’t delete the account: ${error.message}`);
    },

    async finishWipe(closureId, at, endState) {
      const { data, error } = await supabaseAdmin.from('account_closures').update({
        state: 'wiped', wiped_at: at, end_state: endState, snapshot: null, undo_token_hash: null,
      }).eq('id', closureId).eq('state', 'closed').select('id');
      fail('Couldn’t mark the closure wiped', error);
      return (data ?? []).length === 1;
    },
  };
}

/** Close an account (Stage 4's route and Stage 5's confirm page call this). */
export function closeAccountNow(userId: string, via: ClosedVia, emails: Pick<CloseDeps, 'sendClosedEmail' | 'sendFinalEmail'>) {
  return closeAccount(userId, via, accountCloseDeps(emails));
}

/** The undo link's button (Stage 5). */
export function undoCloseNow(token: string, emails: Pick<CloseDeps, 'sendClosedEmail' | 'sendFinalEmail'>) {
  return undoClose(token, accountCloseDeps(emails));
}

/**
 * What the undo page shows before its button is pressed (frame 9): nothing is written. The token is the proof; a token that
 * matches nothing, was used, or ran out reads the same ("this link can't be used").
 */
export async function readClosureForUndo(token: string): Promise<
  { state: 'ask'; closedAt: string; purgeAfter: string; plans: number } | { state: 'spent' }
> {
  if (typeof token !== 'string' || token.length < 16) return { state: 'spent' };
  const { data, error } = await supabaseAdmin.from('account_closures').select(CLOSURE_COLUMNS)
    .eq('undo_token_hash', hashUndoToken(token)).maybeSingle<ClosureDbRow>();
  fail('Couldn’t read the closure', error);
  const row = data ? fromDb(data) : null;
  if (undoRefusal(row, new Date()) || !row) return { state: 'spent' };
  return { state: 'ask', closedAt: row.closedAt, purgeAfter: row.purgeAfter, plans: row.snapshot?.plansSetNotToRenew.length ?? 0 };
}

/** One closure's day-14 wipe (Stage 6's nightly route). */
export function wipeClosureNow(closureId: string, emails: Pick<CloseDeps, 'sendClosedEmail' | 'sendFinalEmail'>) {
  return wipeClosure(closureId, accountCloseDeps(emails));
}

/**
 * The nightly wipe (Stage 6): every closure still `closed` whose 14 days and the grace hour are past, oldest first, wiped one
 * by one (lib/account-closures-nightly.ts). The `(state, purge_after)` index (mig 645) serves the list.
 */
export function runNightlyWipeNow(emails: Pick<CloseDeps, 'sendClosedEmail' | 'sendFinalEmail'>) {
  return runNightlyWipe({
    async listDue(limit) {
      // Fresh closures first; then those whose paid team is waiting (already wiped but for the team), with at least a small
      // slice of their own, so a pile of waiting teams can never keep a new closure from its wipe (/review 2026-12-15).
      const cutoff = new Date(Date.now() - WIPE_GRACE_MS).toISOString();
      const due = () => supabaseAdmin.from('account_closures').select('id')
        .eq('state', 'closed').lt('purge_after', cutoff).order('purge_after', { ascending: true });
      const [fresh, waiting] = await Promise.all([
        due().is('snapshot->teamsWaiting', null).limit(limit),
        due().not('snapshot->teamsWaiting', 'is', null).limit(limit),
      ]);
      fail('Couldn’t list the closures due for their wipe', fresh.error ?? waiting.error);
      const f = (fresh.data ?? []).map(r => r.id as string);
      const w = (waiting.data ?? []).map(r => r.id as string).slice(0, Math.max(WAITING_SLICE, limit - f.length));
      return [...f.slice(0, limit - w.length), ...w];
    },
    wipe: closureId => wipeClosureNow(closureId, emails),
  });
}

/** What support's person page says about a closure (§8's plain line): the latest one, or none. Staff cannot act on it. */
export type ClosureLine =
  | { state: 'closed'; closedAt: string; wipeOn: string; due: boolean }
  | { state: 'team_waiting'; closedAt: string; teams: number }
  | { state: 'wiped'; closedAt: string; wipedAt: string };

export async function readClosureLine(userId: string): Promise<ClosureLine | null> {
  const { data, error } = await supabaseAdmin.from('account_closures')
    .select('state, closed_at, purge_after, wiped_at, teams_waiting:snapshot->teamsWaiting')
    .eq('user_id', userId).in('state', ['closed', 'wiped']).order('closed_at', { ascending: false }).limit(1)
    .maybeSingle<{ state: 'closed' | 'wiped'; closed_at: string; purge_after: string; wiped_at: string | null; teams_waiting: string[] | null }>();
  fail('Couldn’t read the account’s closure', error);
  if (!data) return null;
  if (data.state === 'wiped') return { state: 'wiped', closedAt: data.closed_at, wipedAt: data.wiped_at ?? data.purge_after };
  // Wiped but for a paid team whose money is still moving (S6-3): the undo is long gone; the job retries the team nightly.
  const waiting = data.teams_waiting?.length ?? 0;
  if (waiting > 0) return { state: 'team_waiting', closedAt: data.closed_at, teams: waiting };
  return { state: 'closed', closedAt: data.closed_at, wipeOn: data.purge_after, due: Date.parse(data.purge_after) <= Date.now() };
}

/** Does this account have an open closure? Staff "Delete this person" refuses while it does (plan §8). */
export async function hasOpenClosure(userId: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin.from('account_closures').select('id', { count: 'exact', head: true })
    .eq('user_id', userId).eq('state', 'closed');
  if (error) throw new Error(`Couldn’t read the account’s closure: ${error.message}`);
  if (count == null) throw new Error('closure count unavailable');
  return count > 0;
}

export type { PlanEndOutcome };
