import 'server-only';
import { randomBytes } from 'node:crypto';
import { supabaseAdmin } from './supabase-admin';
import { getStripe } from './stripe';
import { signOutEverywhere } from './two-step-reset';
import { writeOrgBillingAudit } from './billing-retention';
import { endingDeps, readEndingAccount } from './plan-ending-server';
import { endedPortalFreeTime, runningPortalFreeTime } from './portal-free-time-server';
import { orgOwnerEmails } from './notify-recipients';
import { removeAccountAlertAddresses } from './account-alert-addresses';
import { keepClubNames } from './kept-names-server';
import { closedPlaceholderEmail, isClosedPlaceholderEmail } from './kept-names';
import {
  ACCOUNT_ALERT_ADDRESS_TABLES, STATUS_AT_CLOSE, SUSPENDED_TABLES, linksWithVerdict,
  type AccountClosureSnapshot, type LinkKey, type SuspendedTable,
} from './account-close-plan';
import {
  closeAccount, newUndoToken, undoClose, wipeClosure,
  type CloseDeps, type ClosedVia, type ClosureRow, type Ownership, type OwnedPortal, type PlanDeps, type PlanEndOutcome,
  type RestoreOutcome, type SnapshotRow,
} from './account-close';

/**
 * THE CLOSE ENGINE'S REAL DEPENDENCIES (Close my account, Stage 2). The logic and its order live in lib/account-close.ts;
 * this file is only how each step reaches the database, the sign-in service and Stripe. The two emails are passed in by the
 * caller (Stage 5 writes them); nothing here sends one of its own.
 */

/** The ban the support console's Ban uses (`users/[id]/ban`): ten years. A wiped placeholder gets a hundred. */
const CLOSE_BAN = '87600h';
const FOREVER_BAN = '876000h';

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

const splitKey = (k: LinkKey): [string, string] => {
  const dot = k.indexOf('.');
  return [k.slice(0, dot), k.slice(dot + 1)];
};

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

const planDeps: PlanDeps = {
  async readOwnedPortals(userId) {
    const { data: seats, error } = await supabaseAdmin.from('organization_members').select('organization_id')
      .eq('user_id', userId).eq('role', 'owner').eq('status', 'active');
    fail('Couldn’t read the teams this person owns', error);
    const orgIds = [...new Set((seats ?? []).map(s => s.organization_id as string))];
    if (orgIds.length === 0) return [];
    const [{ data: ws, error: wsError }, { data: owners, error: ownersError }] = await Promise.all([
      supabaseAdmin.from('team_workspaces').select('workspace_org_id, billing_mode, workspace_state').in('workspace_org_id', orgIds),
      supabaseAdmin.from('organization_members').select('organization_id').in('organization_id', orgIds).eq('role', 'owner').eq('status', 'active'),
    ]);
    fail('Couldn’t read the coach teams', wsError);
    fail('Couldn’t count the teams’ owners', ownersError);
    const ownerCount = (orgId: string) => (owners ?? []).filter(o => o.organization_id === orgId).length;
    return (ws ?? []).map((w): OwnedPortal => ({
      orgId: w.workspace_org_id as string, billingMode: w.billing_mode as string | null,
      workspaceState: w.workspace_state as string | null, activeOwners: ownerCount(w.workspace_org_id as string),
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
    },
    plans: planDeps,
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

    async countEndStateRecords(userId, links) {
      // The way accountHasRecords counts (lib/member-account-keep-server.ts): a failed or empty count throws.
      const found = await Promise.all(links.map(async link => {
        const [table, column] = splitKey(link);
        const { count, error } = await supabaseAdmin.from(table).select(column, { count: 'exact', head: true }).eq(column, userId);
        if (error) throw new Error(`record count failed: ${link}: ${error.message}`);
        if (count == null) throw new Error(`record count unavailable: ${link}`);
        return count > 0;
      }));
      return found.includes(true);
    },

    async readAccountEmail(userId) {
      const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
      if (error) {
        if (error.status === 404 || /not.?found/i.test(error.message)) return null;
        throw new Error(`Couldn’t read the account: ${error.message}`);
      }
      const email = data.user?.email ?? null;
      return email && !isClosedPlaceholderEmail(email) ? email : null;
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
        for (const orgId of orgIds) {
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
      for (const teamId of new Set((data ?? []).map(r => r.basic_coach_team_id as string))) {
        const { count, error: countError } = await supabaseAdmin.from('basic_coach_team_users')
          .select('id', { count: 'exact', head: true }).eq('basic_coach_team_id', teamId).eq('status', 'active');
        if (countError || count == null) throw new Error(`Couldn’t count the free team’s members: ${countError?.message ?? 'no count'}`);
        if (count > 0) continue; // another coach carries on with it
        // A free team that became a paid team's base (team_workspaces.basic_coach_team_id) is the paid team's players, fees
        // and sign-ups: never deleted here (the paid team's own end is Stage 2 ask S2-1).
        const { count: bridged, error: bridgeError } = await supabaseAdmin.from('team_workspaces')
          .select('id', { count: 'exact', head: true }).eq('basic_coach_team_id', teamId);
        if (bridgeError || bridged == null) throw new Error(`Couldn’t check the free team’s paid portal: ${bridgeError?.message ?? 'no count'}`);
        if (bridged > 0) continue;
        const { error: delError } = await supabaseAdmin.from('basic_coach_teams').delete().eq('id', teamId);
        fail('Couldn’t delete the solo free team', delError);
      }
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

/** One closure's day-14 wipe (Stage 6's nightly route). */
export function wipeClosureNow(closureId: string, emails: Pick<CloseDeps, 'sendClosedEmail' | 'sendFinalEmail'>) {
  return wipeClosure(closureId, accountCloseDeps(emails));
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
