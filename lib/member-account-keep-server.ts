import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { countActiveBasicCoachTeamMembershipsForUser } from './basic-coach-teams';
import {
  ACCOUNT_GUARDED_LINKS, ACCOUNT_RECORD_LINKS, accountKeptReason, isInvitationToOwnAccount,
  type AccountKeepFacts, type AccountKeptReason,
} from './member-account-keep';

/** The family-link statuses that no longer connect anyone (outside the live index, mig 445). */
const ENDED_FAMILY_LINK_STATUSES = ['declined', 'revoked'] as const;

/** Does any record that blocks an account's deletion name this one (5)? A read that can't answer THROWS. */
export async function accountHasRecords(userId: string): Promise<boolean> {
  const found = await Promise.all([...ACCOUNT_RECORD_LINKS, ...ACCOUNT_GUARDED_LINKS].map(async ([table, column]) => {
    const { count, error } = await supabaseAdmin
      .from(table)
      .select(column, { count: 'exact', head: true })
      .eq(column, userId);
    if (error) throw error;
    if (count == null) throw new Error(`account-keep record count unavailable: ${table}.${column}`);
    return count > 0;
  }));
  return found.includes(true);
}

/**
 * The facts `accountKeptReason` decides on, for a member of `orgId` (lib/member-account-keep.ts holds the rule). Read by the
 * member route's GET and DELETE alike, and the invitation sweep. ⚠ A failed read THROWS: a count that did not come back must
 * never read as zero, or a removal would delete an account that had another use.
 *
 * `orgId` null = the removal belongs to NO club (a FieldLogicHQ staff member removed from platform admin; leftover call 4,
 * owner 2026-11-19): every club seat counts as another use (1), and there is no club row for (4) to read.
 */
export async function readAccountKeepFacts(userId: string, orgId: string | null): Promise<AccountKeepFacts & { reason: AccountKeptReason | null }> {
  const seats = supabaseAdmin
    .from('organization_members')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);
  const [otherOrgs, basicCoachTeamCount, familyLinks, thisRow, authUser] = await Promise.all([
    orgId === null ? seats : seats.neq('organization_id', orgId),
    countActiveBasicCoachTeamMembershipsForUser(userId),
    supabaseAdmin
      .from('family_links')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .not('status', 'in', `(${ENDED_FAMILY_LINK_STATUSES.join(',')})`),
    // (4) this club's own row: a pending invitation to an account that already existed is never the club's to delete.
    orgId === null
      ? Promise.resolve({ data: null, error: null })
      : supabaseAdmin
        .from('organization_members')
        .select('status, invited_email')
        .eq('user_id', userId)
        .eq('organization_id', orgId)
        .maybeSingle<{ status: string; invited_email: string | null }>(),
    supabaseAdmin.auth.admin.getUserById(userId),
  ]);
  if (otherOrgs.error) throw otherOrgs.error;
  if (familyLinks.error) throw familyLinks.error;
  if (thisRow.error) throw thisRow.error;
  if (authUser.error) throw authUser.error;
  // A count that came back empty is a count that failed, never zero (zero would delete an account that has another use).
  if (otherOrgs.count == null || familyLinks.count == null) throw new Error('account-keep count unavailable');
  const facts: AccountKeepFacts = {
    otherOrgCount: otherOrgs.count,
    basicCoachTeamCount,
    familyLinkCount: familyLinks.count,
    invitedOwnAccount: thisRow.data ? isInvitationToOwnAccount(thisRow.data, authUser.data.user?.invited_at) : false,
  };
  // Records are read only when nothing else keeps the account: that is the one case where the answer decides anything.
  if (accountKeptReason(facts) === null) facts.hasRecords = await accountHasRecords(userId);
  return { ...facts, reason: accountKeptReason(facts) };
}
