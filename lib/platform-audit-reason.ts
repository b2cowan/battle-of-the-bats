/**
 * Which audit entries never carry a reason (Support console Stage 3, owner Q6 2026-10-26): the product's own jobs and the
 * console's work tools. Every other entry is a staff change that asks why, so one without a reason reads "Not recorded"
 * (an entry written before Stage 2 asked) rather than "—". Plain, with no database client, so the audit screen and its
 * export share it. The writers' side of the same list is `tests/unit/platform-audit-reason-guard.test.ts`.
 */
const NO_REASON = new Set([
  // The product's own jobs (and the same job run by hand).
  'club_domains_tick', 'coach_sandbox_tick', 'demo_sandbox_tick', 'dues_reminders_sweep', 'club_hand_back_sweep',
  'insights_digest_sweep', 'schedule_change_notices_sweep', 'observability_sweep', 'create_platform_metric_snapshot',
  'process_billing_retention_expiry', 'team_workspace_created', 'demo_world_seeded',
  // The console's work tools: the record is its own reason.
  'create_internal_note', 'update_internal_note', 'delete_internal_note', 'create_user_note', 'delete_user_note',
  'save_pitch_deck', 'update_pitch_deck', 'create_pitch_deck', 'clear_pitch_deck', 'delete_pitch_deck',
  'save_pitch_page_pull', 'clear_pitch_page_pull', 'create_catalog_campaign', 'update_catalog_campaign_status',
  'create_catalog_change_request', 'update_catalog_change_request_status', 'escalate_feedback',
  'clear_feedback_escalation', 'update_feedback_status', 'update_error_group_status', 'update_early_access_lead',
  // Stage 7: a lead's work tools (lib/lead-writes.ts). A lead is not yet a customer (owner Q6).
  'link_early_access_lead', 'unlink_early_access_lead', 'dismiss_early_access_offer', 'add_early_access_note',
  'remove_early_access_note', 'copy_early_access_emails', 'export_early_access_leads', 'allow_early_access_contact',
  // Staff roles: a reason arrives when Stage 8 draws Staff.
  'invite_platform_user', 'update_platform_user', 'remove_platform_user',
  // 12d-1 Part 4: the online-payments daily job (keeps its "Stripe fees" name: the GST/HST worksheet finds its backfill marker by
  // it). The fee retry it once sat beside retired with the fees billed back (Stripe-owned pricing Stage 4).
  'stripe_fees_sweep',
  // Stage 4b: the Coaches Portal free-time daily job (the ending reminders).
  'portal_free_time_sweep',
  // Stage 0 Part 11: the daily comparison with Stripe (reports only; its result row is its own record).
  'billing_drift_check',
  // Board Ready two-step, Part 3: the hourly run of waiting support resets, the person's own confirmation, and the
  // product's cancel when the person signs in with a real code. Support's request, hold, release and cancel ask why.
  'two_step_resets_tick', 'two_step_reset_confirmed', 'two_step_reset_cancelled',
  // Board Ready Stage 4 Part 2: the sweep of family files that never joined a sign-up (ruling 9: within a day).
  'club_form_files_sweep',
  // Club Website Stage 3 Session 3F: the club photo clear-out (a photo past its clock, old refusals, the file queue, stray files).
  'club_photos_sweep',
  'people_reminders_sweep',
  // Board Ready Stage 3 Session 4: the daily deletion of saved People files by their club's file clock.
  'people_retention_sweep',
  // Club Website Stage 9 Session 9B: the 5-minute "Email me when it opens" job (its sends and its clocks; counts only).
  'opening_emails_tick',
  // Plans & pricing Stage 2 Part 4: the Renewals export (a work tool; the entry is its own record).
  'export_renewals',
  // Stage 0 Part 10: sign in again and the owner's email. Each sits beside the change that carries the reason.
  'signed_in_again', 'sign_in_again_wrong_password', 'sign_in_again_wrong_code', 'owner_email_not_sent',
]);

/**
 * A refund's entries (Stage 3), a sale's "looked at" marks (GST/HST Stage 3 Part 3b; the why can name a buyer) and a Stripe
 * update's replay (Plans & pricing Stage 2 Part 5, the reason names what was fixed and for whom) and a fee recorded by hand (Board Ready Stage 5 Part 4 Session 6): money, so their reason and
 * details are read only by the roles that read Stripe (A2: Super admin, Billing, Support). The typed reason can hold a
 * customer's details. Every other role sees that one was made.
 */
export function isMoneyEntry(action: string): boolean {
  return action.startsWith('refund_charge') || action.startsWith('sale_look_') || action.startsWith('replay_billing_event') || action.startsWith('record_fee_returned');
}
export const MONEY_ENTRY_HIDDEN = 'Shown to Super admin, Billing and Support';

/**
 * A lead's entries (Stage 7 Part 0, owner Q10 2026-10-27): entries written before Part 0 hold the whole lead (a
 * stranger's name, address, organization and words, and staff notes), so every lead entry's details are read only by the
 * growth power (Super admin, Product, Growth). Every other role sees the entry, its action, actor and time.
 */
export function isLeadEntry(action: string): boolean {
  return LEAD_ACTIONS.has(action);
}
/** Every action a lead's work writes (Stage 7); each names a lead, so each is the growth power's to read. */
export const LEAD_ACTIONS: ReadonlySet<string> = new Set([
  'update_early_access_lead', 'link_early_access_lead', 'unlink_early_access_lead', 'dismiss_early_access_offer',
  'add_early_access_note', 'remove_early_access_note', 'copy_early_access_emails', 'export_early_access_leads', 'allow_early_access_contact',
]);
export const LEAD_ENTRY_HIDDEN = 'Lead details are shown to the roles that work leads.';

/** The one line that stands in for an entry's reason and details when this reader may not see them, else null. */
export function hiddenEntryLine(action: string, reads: { money: boolean; leads: boolean }): string | null {
  if (!reads.money && isMoneyEntry(action)) return MONEY_ENTRY_HIDDEN;
  if (!reads.leads && isLeadEntry(action)) return LEAD_ENTRY_HIDDEN;
  return null;
}

/** The words in an entry's Reason cell: the reason, "Not recorded" for a staff change without one, else null ("—"). */
export function auditReasonText(action: string, reason: string | null | undefined): { text: string | null; notRecorded: boolean } {
  const r = typeof reason === 'string' ? reason.trim() : '';
  if (r) return { text: r, notRecorded: false };
  if (NO_REASON.has(action)) return { text: null, notRecorded: false };
  return { text: 'Not recorded', notRecorded: true };
}
