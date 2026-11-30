/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * IS A REMOVED MEMBER'S ACCOUNT KEPT? — the one decision behind Remove member (J4-036, J5-012; Stage 13 fix-now 2,
 * F-A5-10). Removing a member from a club deletes their sign-in ONLY when the account has no other use. Another use is:
 *   1. a membership in another organization (for a FieldLogicHQ staff removal, which belongs to no club: in ANY
 *      organization — leftover call 4, owner 2026-11-19);
 *   2. an active free (Basic) Coaches Portal team — org-less, so invisible to (1);
 *   3. a family connection — a parent's link to a child's team, anywhere (status not declined/revoked). A parent signs in
 *      to see their child; `family_links.user_id` is ON DELETE SET NULL, so deleting the account orphaned the link and
 *      locked the parent out (F-A5-10).
 *   4. an account its owner already had, invited and not yet joined. ⚖ Board Ready trust close-out 13 (owner 2026-11-18): an
 *      existing account is INVITED, never added on the spot, so a club can now hold a pending row on someone's own account.
 *      Cancelling that invitation must never delete the account it was sent to — the club did not make it. Only an account
 *      the invitation itself created (a new person who never joined) is deleted with its invitation, as before.
 *   5. records that name them as who did it (a ledger entry, a team expense, a sent league email). Those links block the
 *      delete in the database, so Remove failed with "Database error deleting user"; the account is kept and the records
 *      keep their "who" (owner, 2026-11-30).
 *
 * PURE: the facts come from `readAccountKeepFacts` (lib/member-account-keep-server.ts), which the member route's GET (the
 * removal window's "Their account is kept" wording) and DELETE (what actually happens) both call, so the words and the
 * behaviour cannot drift.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export interface AccountKeepFacts {
  /** Memberships in organizations other than this one. */
  otherOrgCount: number;
  /** Active free (Basic) Coaches Portal team memberships. */
  basicCoachTeamCount: number;
  /** Family connections (any club) that are not declined or revoked. */
  familyLinkCount: number;
  /** This club's row is a pending invitation sent to an account that already existed (4). Absent = false. */
  invitedOwnAccount?: boolean;
  /** A record in `ACCOUNT_RECORD_LINKS` or `ACCOUNT_GUARDED_LINKS` names this account (5). Absent = false. */
  hasRecords?: boolean;
}

/**
 * Every [table, column] that points at an account and BLOCKS its deletion (no ON DELETE action) — reason (5).
 * Kept equal to the committed schema snapshots by tests/unit/member-account-keep.test.ts. ⚠ A migration that adds one
 * adds it here, and reaches production before this list does: a check of a table that isn't there refuses every removal.
 */
export const ACCOUNT_RECORD_LINKS: ReadonlyArray<readonly [table: string, column: string]> = [
  ['accounting_entries', 'created_by'],
  ['league_email_log', 'sent_by'],
  ['league_notification_log', 'sent_by'],
  ['org_payees', 'created_by'],
  ['rep_allocation_installments', 'paid_by'],
  ['rep_cost_allocations', 'created_by'],
  ['rep_document_templates', 'published_by'],
  ['rep_dues_credits', 'created_by'],
  ['rep_player_documents', 'uploaded_by'],
  ['rep_season_surplus', 'created_by'],
  ['rep_team_expenses', 'created_by'],
  ['rep_team_payment_requests', 'created_by'],
  ['rep_team_payment_requests', 'reviewed_by'],
  ['tournament_archives', 'sealed_by'],
];

/**
 * Links that would blank themselves on an account delete, where a database guard REFUSES the blanking, so the delete fails
 * the same way (review 2026-11-30): a closed fiscal year's closer, a voided line in a closed year, a refund someone
 * resolved, a lowered team entry. They keep the account too (5). ⚠ The schema snapshots hold no triggers, so no test can
 * find the next one: a guard that refuses an update must allow an account link going null, or its link is added here.
 */
export const ACCOUNT_GUARDED_LINKS: ReadonlyArray<readonly [table: string, column: string]> = [
  ['accounting_entries', 'voided_by'],
  ['online_payment_refunds', 'resolved_by'],
  ['org_fiscal_years', 'closed_by'],
  ['tournament_team_entry_adjustments', 'created_by'],
];

/** Why the account is kept — the first reason that holds, in the order above — or null: the account is deleted. */
export type AccountKeptReason = 'other_org' | 'basic_coach_portal' | 'family_link' | 'invited_own_account' | 'recorded_history';

export function accountKeptReason(f: AccountKeepFacts): AccountKeptReason | null {
  if (f.otherOrgCount > 0) return 'other_org';
  if (f.basicCoachTeamCount > 0) return 'basic_coach_portal';
  if (f.familyLinkCount > 0) return 'family_link';
  if (f.invitedOwnAccount) return 'invited_own_account';
  if (f.hasRecords) return 'recorded_history';
  return null;
}

/**
 * Is a pending row an invitation sent to an account that ALREADY EXISTED? The invite route marks one by leaving
 * `invited_email` empty (an existing account needs no re-attaching by email — its row already names it), and an account
 * its owner made themselves carries no auth `invited_at`. Either fact says "not made by this invitation"; both must be
 * absent before a pending row's account counts as the club's own stub. Errs toward keeping: a doubt never deletes.
 */
export function isInvitationToOwnAccount(row: { status: string; invited_email: string | null }, authInvitedAt: string | null | undefined): boolean {
  if (row.status !== 'invited') return false;
  return row.invited_email == null || !authInvitedAt;
}
