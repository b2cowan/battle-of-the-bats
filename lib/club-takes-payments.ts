import type { Organization } from './types';
import { hasPlanFeature } from './plan-features';
import { isOrgBillingSuspended } from './org-billing-access';
import { onlinePaymentsOn } from './online-payments-switch';
import { takesPayments, type PayoutsAccountFacts } from './online-payment-account';

/**
 * DOES THIS CLUB TAKE PAYMENTS ONLINE NOW? — the one gate every pay path asks (Online payments, one standard, Stage 5, C1).
 * Pure: the caller reads the club (with its grants applied, so free time counts) and its payouts account; this decides.
 *
 * Before Stage 5 each path kept its own copy, and they had drifted: the events path never read a cancel, the tournament
 * probe and the house-league desk never read one either, and sponsorships never read the plan. Now each path asks here and
 * says which of the checks it leaves out, and why (the parity test reads the options).
 *
 * The answer is the FIRST reason in this order, or null: the launch switch; the plan's `online_payments` feature; a cancelled
 * subscription (it keeps its plan id, so it is read on its own); the account taking payments (`takesPayments`: connected,
 * card payments on, a refund policy, not the old fee setting); the terms naming the flow, when the path has any.
 */
export type PaymentsRefusal = 'switch_off' | 'plan' | 'cancelled' | 'not_taking_payments' | 'terms';

export interface PaymentsGateOptions {
  /** Read the plan and a cancel (default true). False reads only the switch, the account and the terms: for a path that reads
   *  the plan LAST, after its own refusals (12d-2 ask 4: a wound-down club still shows a clearing debit or a fee already paid),
   *  with `planRefusal`. */
  plan?: boolean;
  /** The plan must carry `online_payments` (default true). Sponsorships pass false: their door is the sponsorship module,
   *  checked upstream (`publicClubRefusal`); whether they should need the feature too is an owner question (Stage 5). A cancel
   *  is still read. */
  feature?: boolean;
  /** Events: whether the club agreed to terms naming event tickets (Session 1 ruling 11). Absent: the path has no such terms. */
  termsAgreed?: boolean;
}

type GateOrg = Pick<Organization, 'planId' | 'subscriptionStatus'>;

/** The gate's plan step alone: the plan's `online_payments` feature (unless `feature: false`), then a cancel. The team and
 *  house-league paths read it LAST, after their own refusals; a path may read it before any database read. */
export function planRefusal(org: GateOrg, opts: Pick<PaymentsGateOptions, 'feature'> = {}): 'plan' | 'cancelled' | null {
  if (opts.feature !== false && !hasPlanFeature(org.planId, 'online_payments')) return 'plan';
  if (isOrgBillingSuspended(org)) return 'cancelled';
  return null;
}

export function clubCanTakePayments(org: GateOrg, account: PayoutsAccountFacts | null, opts: PaymentsGateOptions = {}): PaymentsRefusal | null {
  if (!onlinePaymentsOn()) return 'switch_off';
  const plan = opts.plan === false ? null : planRefusal(org, opts);
  if (plan) return plan;
  if (!takesPayments(account)) return 'not_taking_payments';
  if (opts.termsAgreed === false) return 'terms';
  return null;
}
