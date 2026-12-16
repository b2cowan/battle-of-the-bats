import 'server-only';
import { findDeletionRequestToMark, markDeletionRequestDeleted } from './org-deletion-requests';
import { supabaseAdmin, getOrgOwnerEmail } from './supabase-admin';
import { writePlatformAuditLog } from './platform-audit';
import { sendEmail, orgClosedHtml } from './email';
import { stripe } from './stripe';
import { PLAN_CONFIG } from './plan-config';
import { FIELDLOGICHQ_CONTACT_EMAIL } from './fieldlogichq-contact';
import type { OrgPlan } from './types';
import { captureError } from './observability';
import { stopClubDomain } from './club-domain-service';
import { clubDomainDeps } from './club-domain-deps';
import { inFlightRefusal, moneyInFlight, readOutstanding } from './online-payment-endings';
import { closeClubPayPages } from './online-pay-pages';
import { readOrgLegacyResourceKeys } from './resource-file-server';
import { purgeOrgFiles } from './org-files-purge-server';
import { readEndingAccount } from './plan-ending-server';
import type { EndingAccount } from './plan-ending';
import { forgetClubKeptNames } from './kept-names-server';

/**
 * DELETE AN ORGANIZATION — the one path (Close my account Stage 6, S2-1 / S6-3, ruled 2026-12-15). Pulled out of staff's
 * DELETE /api/platform-admin/orgs/[id]/delete unchanged in behaviour; the nightly wipe calls it for a paid coach team whose
 * only staff member closed their account. What the caller decides comes in as options:
 *
 * - **staff** (`endSubscriptionNow` false): a live subscription REFUSES (cancel it on Billing & Access first), as before.
 * - **the wipe** (`endSubscriptionNow` true): the subscription is ended at once, no refund, no proration (Stripe's plain
 *   cancel, the one `stopSubscriptionNow` uses), and only AFTER the money checks pass, so a team that must wait keeps running
 *   to its paid date meanwhile. The close screen said "the team is deleted… The time already paid isn't refunded".
 *
 * Money in flight (an open dispute, a bank debit clearing) and a pay page still open refuse for both: the wipe tries again the
 * next night. After the row goes, the club's kept names go with it (`forgetClubKeptNames`, the /legal carried item).
 */

export type OrgDeleteActor = {
  /** Who the audit lines name: staff's own address, or the scheduled job's label. */
  email: string;
  /** The staff member's account (the owner email's `askedBy`); null for the scheduled job. */
  userId: string | null;
  /** How the pay pages' close is labelled (`closeClubPayPages`). */
  label: string;
};

export type OrgDeleteOptions = {
  reason: string;
  notifyOwner: boolean;
  deleteStripeCustomer: boolean;
  endSubscriptionNow?: boolean;
};

export type OrgDeleteRefusal =
  | 'not_found' | 'subscription' | 'subscription_unread' | 'subscription_not_ours' | 'payments_unread' | 'money_in_flight' | 'files_unread' | 'pages_open' | 'subscription_end_failed' | 'delete_failed';

export type OrgDeleteResult =
  | {
    ok: true; deletedSlug: string; stripeCustomerWarning: string | null; filesRemoved: number;
    filesFailed: Array<{ bucket: string; keyOrPrefix: string; message: string }>; keptNamesRemoved: number; placeholdersDeleted: number;
  }
  | { ok: false; refusal: OrgDeleteRefusal; status: number; error: string; inFlight?: unknown };

type OrgRow = {
  id: string; name: string; slug: string; plan_id: string;
  subscription_status: string | null; stripe_subscription_id: string | null; stripe_customer_id: string | null;
};

const refuse = (refusal: OrgDeleteRefusal, status: number, error: string, inFlight?: unknown): OrgDeleteResult =>
  ({ ok: false, refusal, status, error, ...(inFlight !== undefined ? { inFlight } : {}) });

/** What the delete's audit line records of a subscription it ended (/accounting 2026-12-15): enough to find the unused time
 *  again for a later complaint or a goodwill refund, and whether an unpaid invoice was left open (never voided here: an
 *  invoice already due runs the bad-debt road). */
type EndedSubscription = { subscriptionId: string; status: string; paidThrough: string | null; openInvoice: string | null } | null;

/** Ends the account's subscription now (the one the plan read found, on the org row or the workspace row). Already ended =
 *  done. Only ever reached for a subscription the team itself pays (deleteOrganization refuses a club's first). */
async function endSubscriptionNow(account: EndingAccount | null): Promise<EndedSubscription> {
  const id = account?.subscriptionId;
  if (!id) return null;
  try {
    const sub = await stripe.subscriptions.retrieve(id, { expand: ['latest_invoice'] });
    const end = sub.items?.data?.[0]?.current_period_end;
    const latest = sub.latest_invoice && typeof sub.latest_invoice === 'object' ? sub.latest_invoice : null;
    const facts = {
      subscriptionId: id, status: sub.status, paidThrough: end ? new Date(end * 1000).toISOString() : null,
      openInvoice: latest && latest.status === 'open' ? latest.id ?? null : null,
    };
    if (sub.status === 'canceled' || sub.status === 'incomplete_expired') return facts;
    await stripe.subscriptions.cancel(id);
    return facts;
  } catch (e) {
    const code = (e as { code?: string })?.code;
    if (code === 'resource_missing') return null;
    throw e;
  }
}

export async function deleteOrganization(id: string, actor: OrgDeleteActor, opts: OrgDeleteOptions): Promise<OrgDeleteResult> {
  const { reason, notifyOwner, deleteStripeCustomer } = opts;
  const { data: org, error: orgError } = await supabaseAdmin
    .from('organizations')
    .select('id, name, slug, plan_id, subscription_status, stripe_subscription_id, stripe_customer_id')
    .eq('id', id)
    .single<OrgRow>();
  if (orgError || !org) return refuse('not_found', 404, 'Organization not found.');

  // The plan, read ONCE the way every plan ending reads it (/review 2026-12-15, the staff delete gap): a coach team's
  // subscription id may sit only on its workspace row, as a retired club add-on's did by design and a coach purchase's does
  // for a moment between its two writes. Staff and the wipe both decide from this one read; a read that fails refuses.
  let account: EndingAccount | null;
  try {
    account = await readEndingAccount(id);
  } catch (e) {
    return refuse('subscription_unread', 503, `Couldn’t read this organization’s plan. Nothing was deleted. Try again. (${e instanceof Error ? e.message : String(e)})`);
  }
  const liveSubscription = !!account?.subscriptionId && account.subscriptionStatus !== 'canceled';
  if (!opts.endSubscriptionNow && liveSubscription) {
    return refuse('subscription', 400,
      'This organization has an active Stripe subscription. Cancel it first using ' +
      'Cancel Subscription in the Billing & Access tab, then return here to delete.');
  }
  // The wipe ends only a plan the team pays for itself: never a club's subscription on a coach team's workspace row (a club
  // add-on). `coachPayerUserId` is present exactly when the team is coach-paid (team_direct).
  if (opts.endSubscriptionNow && liveSubscription && account?.isCoachesPortal && account.coachPayerUserId === undefined) {
    return refuse('subscription_not_ours', 409, 'This team’s plan is paid by a club, not by the team, so the account-close wipe never ends it.');
  }

  // 12d-2 (owner ruling 2, 2026-10-27): money in flight waits — an open card dispute, a bank debit clearing. (The Stripe fees
  // FieldLogicHQ billed back, and their invoices, retired with Stripe-owned pricing Stage 4.) A count that can't be read refuses
  // too: the money record of a club that still owes must never vanish silently.
  const outstanding = await readOutstanding(id).catch(() => null);
  if (!outstanding) return refuse('payments_unread', 503, 'Couldn’t read this club’s online payments. Try again.');
  const inFlight = moneyInFlight(outstanding);
  if (inFlight.length) return refuse('money_in_flight', 409, inFlightRefusal(inFlight), inFlight);
  // Board Ready Stage 0a: the rules screen's files from before the folders carry no club id; only the club's rows name them,
  // and the cascade takes the rows. Read them now, before anything is changed (pay pages included). A read that fails refuses
  // the delete: going on would leave those files with nothing left naming them.
  const legacyResourceKeys = await readOrgLegacyResourceKeys(id).catch(() => null);
  if (!legacyResourceKeys) return refuse('files_unread', 503, 'Couldn’t read this club’s rules files. Nothing was deleted. Try again.');
  // We disconnect before deleting (words §4.4): the club's open pay pages close first, so no family pays a club that is
  // gone. The Stripe account itself stays the club's, with any money in it (ask 4).
  if (outstanding.connected) {
    await closeClubPayPages(id, actor.label);
    // Counted AGAIN after the close (/review of Part 3): a page Stripe was slow to close, or one a family finished a
    // moment ago (its payment not landed yet), is still open here — deleting now would leave that payment with no
    // record. So would a dispute or a debit that arrived since the first count. Refuse, naming it; try again later.
    const again = await readOutstanding(id).catch(() => null);
    if (!again) return refuse('payments_unread', 503, 'Couldn’t read this club’s online payments. Try again.');
    if (again.openPages > 0) {
      return refuse('pages_open', 409, `${again.openPages === 1 ? 'A pay page is' : `${again.openPages} pay pages are`} still open or finishing. Try the delete again in a few minutes.`);
    }
    const late = moneyInFlight(again);
    if (late.length) return refuse('money_in_flight', 409, inFlightRefusal(late), late);
  }

  // The wipe's paid coach team (S6-3): the plan ends now, no refund, once nothing above made the team wait.
  let ended: EndedSubscription = null;
  if (opts.endSubscriptionNow) {
    try {
      ended = await endSubscriptionNow(account);
    } catch (e) {
      return refuse('subscription_end_failed', 502, `Couldn’t end the subscription: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  // Notify the org owner before deletion so they get one last email while the
  // org data (and owner lookup) still exists.
  if (notifyOwner) {
    const ownerEmail = await getOrgOwnerEmail(id);
    if (ownerEmail) {
      const planLabel = PLAN_CONFIG[org.plan_id as OrgPlan]?.label ?? org.plan_id;
      await sendEmail(
        ownerEmail,
        `Your ${org.name} account has been closed`,
        orgClosedHtml({ orgName: org.name, planLabel, contactEmail: FIELDLOGICHQ_CONTACT_EMAIL }),
        { kind: 'org_closed', orgId: id, askedBy: actor.userId },
      );
    }
  }

  // Write the audit record with org_id: null so it doesn't create a FK reference
  // to the org row we're about to delete. The org details are preserved in new_value.
  await writePlatformAuditLog(
    actor.email,
    null,
    'delete_organization',
    'org_slug',
    org.slug,
    {
      orgId: id,
      orgName: org.name,
      planId: org.plan_id,
      subscriptionStatus: org.subscription_status,
      stripeCustomerId: org.stripe_customer_id,
      notifyOwner,
      ...(opts.endSubscriptionNow ? { subscriptionEndedNow: ended ?? true } : {}),
      // Board Ready Stage 0a: the old flat rules files carry no club id and their rows go with the cascade, so their names
      // are written here, BEFORE the change: a request cut off mid-purge still leaves a way to find them (the folders are
      // found from orgId alone). Public rules-file names, never a family's document.
      legacyResourceKeys,
    },
    { reason },
  );

  // Settings in both workspaces Session 1 (gate 2): the owner's latest deletion request, when it is open or answered, is
  // found now (its org_id turns NULL with the organization, mig 514) and marked "deleted" only AFTER the organization row is
  // gone — a delete that fails part-way leaves the request as it was. Best effort: never holds a deletion staff decided on.
  const deletionRequest = await findDeletionRequestToMark(id).catch(() => null);

  // Purge tables whose org_id FKs are NO ACTION (confirmed via schema check). The club's held time first (mig 322): its
  // blocks name the facilities. Blocks, never permits — a permit carrying money in a closed year refuses a delete.
  // The club's schedules too (Club Tier 11a, mig 326): their slots name the facilities (NO ACTION), and the schedule takes
  // its slots, its blocks, its replies and its sends with it.
  await supabaseAdmin.from('club_schedules').delete().eq('org_id', id);
  await supabaseAdmin.from('org_time_blocks').delete().eq('org_id', id);
  await supabaseAdmin.from('org_venue_facilities').delete().eq('org_id', id);

  // Purge billing records before the org delete — FK on org_id may not cascade.
  await supabaseAdmin.from('billing_retained_records').delete().eq('org_id', id);
  await supabaseAdmin.from('billing_retention_intents').delete().eq('org_id', id);

  // A club's own web address (Club Tier Stage 4e): let the host release the name BEFORE the row cascades away with the org, or
  // the association would be left holding the domain (and a slot of our domain limit) with nothing in our database naming it.
  // Best effort: a host that cannot be reached must not block closing an account; the cause is reported and the delete goes on.
  try {
    const stopped = await stopClubDomain(clubDomainDeps(), id);
    if (!stopped.ok && stopped.reason === 'failed') {
      await captureError(new Error(`org delete: the host did not release the club's own address for org ${id}`));
    }
  } catch (e) {
    await captureError(e);
  }

  // Hard-delete. DB cascade handles members, tournaments, overrides, notes,
  // org_audit_log entries (if FK is CASCADE — validated before prod use).
  const { error: deleteError } = await supabaseAdmin
    .from('organizations')
    .delete()
    .eq('id', id);
  if (deleteError) {
    console.error('[org-delete] delete-org error:', deleteError);
    return refuse('delete_failed', 500, deleteError.message ?? 'Delete failed.');
  }

  if (deletionRequest) {
    await markDeletionRequestDeleted(deletionRequest, actor.email).catch(e => captureError(e));
  }

  // The club's kept names go with it (Close my account Stage 6, /legal). Best effort here: the organization is already gone,
  // so a failure is reported (an audit line names the club, for a retry) rather than answered as a failed delete.
  let keptNamesRemoved = 0;
  let placeholdersDeleted = 0;
  try {
    const forgot = await forgetClubKeptNames(id);
    keptNamesRemoved = forgot.namesRemoved;
    placeholdersDeleted = forgot.placeholdersDeleted;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await writePlatformAuditLog(actor.email, null, 'delete_organization_kept_names_failed', 'org_id', id, { orgId: id, orgSlug: org.slug, error: message }, { reason });
    await captureError(e);
  }

  // Optional GDPR: delete the Stripe customer object after the org row is gone.
  // Run after the DB delete so a Stripe failure doesn't block an already-complete deletion.
  let stripeCustomerWarning: string | null = null;
  if (deleteStripeCustomer && org.stripe_customer_id) {
    try {
      await stripe.customers.del(org.stripe_customer_id);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[org-delete] delete-org Stripe customer deletion failed:', message);
      await writePlatformAuditLog(
        actor.email,
        null,
        'delete_organization_stripe_customer_failed',
        'stripe_customer_id',
        org.stripe_customer_id,
        { error: message, orgId: id, orgSlug: org.slug },
        { reason },
      );
      stripeCustomerWarning = message;
    }
  }

  // Board Ready Stage 0a (privacy policy §9): the files the club uploaded go too. AFTER the row is gone, so a database delete
  // that fails never leaves a club still there with its files already removed; the id still names its folders. Every file is
  // under `{orgId}/`, and the legacy flat rules keys read above go too, unless another club's row still names one. A file that
  // could not be removed does not undo the delete: the answer says so, and a `_files_failed` row names what is left, for a retry.
  const files = await purgeOrgFiles(id, legacyResourceKeys);
  if (files.failed.length) {
    await writePlatformAuditLog(
      actor.email,
      null,
      'delete_organization_files_failed',
      'org_id',
      id,
      { orgId: id, orgSlug: org.slug, removed: files.removed, byBucket: files.byBucket, legacyKept: files.legacyKept,
        failed: files.failed.slice(0, 50), failedCount: files.failed.length },
      { reason },
    );
    await captureError(new Error(`org delete: ${files.failed.length} stored-file removal(s) failed for org ${id}`));
  } else {
    await writePlatformAuditLog(
      actor.email,
      null,
      'delete_organization_files',
      'org_id',
      id,
      { orgId: id, orgSlug: org.slug, removed: files.removed, byBucket: files.byBucket, legacyKept: files.legacyKept },
      { reason },
    );
  }

  return {
    ok: true,
    deletedSlug: org.slug,
    stripeCustomerWarning,
    filesRemoved: files.removed,
    filesFailed: files.failed.map(f => ({ bucket: f.bucket, keyOrPrefix: f.keyOrPrefix, message: f.message })),
    keptNamesRemoved,
    placeholdersDeleted,
  };
}
