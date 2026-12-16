/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A PAID COACH TEAM'S CARD AND INVOICES BELONG TO THE PERSON WHO PAID (Close my account, Stage 3 B and C; ruling S3-1;
 * the /accounting review docs/agents/accounting/CLOSE_MY_ACCOUNT_STAGE3_HANDOVER_BILLING_REVIEW.md, must-fixes 1, 3, 4).
 *
 * A coach team's Stripe customer is its BUYER's own (lib/team-checkout-customer.ts): their name, address, tax ID, card and
 * invoices. `team_workspaces.billing_owner_user_id` names that person and moves only when someone else pays with their own
 * card (the checkout writes it). Since Stage 3 a team can change OWNER without changing PAYER (a handover, or a head coach
 * stepping in when the owner closes), so every door that reaches the payer's billing record, or charges their card, asks
 * this file instead of the owner role:
 *   - Keep my plan (lib/plan-ending.ts `keepEnding`, so every door asks: the owner's button, staff, the close's undo);
 *   - "Payment method & invoices" (POST /api/billing/portal), a plan move on the running subscription, cancelling it, and a
 *     club upgrade (the plan page and their routes): open only to the payer, and to a new owner after the date.
 * The billing ADDRESS is not on the list: for a coach team it is the signed-in person's own (lib/billing-location-server.ts
 * `billingBuyerOf`), never the payer's.
 * A club is unchanged: its customer is the organization's own.
 *
 * Pure, so tests/unit/team-payer.test.ts holds it. Only relative imports: lib/plan-ending.ts imports it, and the in-memory tests
 * run that file directly.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import type { PlanStanding } from './account-close.ts';
import { possessive } from './utils';
import { FIELDLOGICHQ_CONTACT_EMAIL } from './fieldlogichq-contact';

/** The waiting ending a handover writes (lib/team-handover.ts). Stored in `billing_retention_intents.reason` (text). */
export const HANDED_OVER_REASON = 'handed_over';
/** The waiting ending a close writes (lib/account-close.ts `endCoachPlan`). */
export const ACCOUNT_CLOSED_REASON = 'account_closed';
/**
 * The waiting ending the payer's own Stop renewing writes (Account › Plans you pay for, S3-6). NOT payer-only: the payer chose
 * it, and their page offers no Keep (ask 1), so a payer who wants it back asks support, whose door may keep an ordinary ending
 * while the payer's account is open (`cardHolderToAsk`).
 * The owner's door is refused anyway (it renews on someone else's card: the rule below).
 */
export const PAYER_STOPPED_REASON = 'payer_stopped';
/** Endings no one but the payer may undo: the owner who set them is gone, or never was the payer. */
export const PAYER_ONLY_REASONS: ReadonlySet<string> = new Set([HANDED_OVER_REASON, ACCOUNT_CLOSED_REASON]);

export type KeepDoor = 'owner' | 'operator' | 'stripe_portal' | 'stripe' | 'system';

/**
 * May this person press Keep my plan on this waiting ending? Only the payer may renew a coach-paid team's plan, because it
 * renews on THEIR card.
 *  - `closedCard`: the card this would renew belongs to someone who has closed their account (or it has since been wiped):
 *    refused at every door but Stripe's own (owner 2026-12-16). On a coach team that holds whatever wrote the ending; a club
 *    records no card holder, so only an ending the person's own close wrote is checked (`cardHolderToAsk`).
 *  - `coachPayerUserId` undefined: not a coach-paid team (a club, a club-paid portal, staff free time): no payer rule.
 *  - Stripe's own doors (the payer at Stripe's portal, Stripe's events) are the payer by definition.
 *  - The payer: always.
 *  - An ending a handover or a close wrote: refused to everyone else, staff included (S3-1, must-fix 3).
 *  - Any other ending, pressed as the owner (the owner door, or the system acting for one): refused when the owner is not the
 *    payer. ⚠ This is wider than the review's rule on purpose: a team whose owner set it to end BEFORE handing it over keeps
 *    that ending's own reason (the handover finds nothing new to end), and the new owner must not renew the old card either.
 *  - Staff on an ordinary ending: allowed (a coach who asked support to keep their own plan) while the payer is someone.
 * A null payer refuses (nobody is the payer, so nobody may charge the card).
 */
export function keepPlanRefusal(p: {
  coachPayerUserId: string | null | undefined;
  pendingReason: string | null | undefined;
  door: KeepDoor;
  actorUserId: string | null;
  closedCard?: boolean;
}): 'not_the_payer' | null {
  if (p.door === 'stripe' || p.door === 'stripe_portal') return null;
  if (p.closedCard) return 'not_the_payer';
  if (p.coachPayerUserId === undefined) return null;
  if (p.actorUserId && p.coachPayerUserId && p.actorUserId === p.coachPayerUserId) return null;
  if (p.coachPayerUserId === null) return 'not_the_payer';
  if (p.pendingReason && PAYER_ONLY_REASONS.has(p.pendingReason)) return 'not_the_payer';
  if (p.door === 'owner' || p.door === 'system') return 'not_the_payer';
  return null;
}

/**
 * Whose account Keep must check before it renews a card: a coach team's payer, or, on a club, the person whose close wrote
 * the ending. `null`: that person is gone (the wipe blanked the id). `undefined`: nobody's account to ask about.
 */
export function cardHolderToAsk(p: {
  coachPayerUserId: string | null | undefined;
  pending: { reason: string | null; createdBy: string | null } | null;
}): string | null | undefined {
  if (p.coachPayerUserId) return p.coachPayerUserId;
  if (p.pending?.reason === ACCOUNT_CLOSED_REASON) return p.pending.createdBy;
  return undefined;
}

/** A coach team's billing facts, as the gates below read them (team_workspaces). */
export type TeamBillingFacts = {
  billingMode: string | null;
  billingOwnerUserId: string | null;
  /** `team_workspaces.stripe_customer_id`: a billing record exists (someone paid at some point). */
  stripeCustomerId?: string | null;
};

/**
 * Is a PERSON's billing record behind this team (/review 2026-12-14)? A coach-paid plan (`team_direct`) always; staff free time
 * (`platform_override`) only when the team was paid for before it (its customer is still the payer's). Never a club-paid
 * team (`org_team_addon`, `club_included`: the club's customer, its billing owner null) and never free time nobody paid for.
 */
export function personPaysFor(facts: TeamBillingFacts): boolean {
  if (facts.billingMode === 'team_direct') return true;
  if (facts.billingMode === 'org_team_addon' || facts.billingMode === 'club_included') return false;
  return !!facts.stripeCustomerId;
}

/**
 * The payer gate for the plan page's doors into the billing record (must-fix 1): on a coach team, only the billing owner.
 * A null billing owner refuses. Null facts (not a coach team) never refuse: a club's customer is the organization's.
 */
export function payerGateRefusal(facts: TeamBillingFacts | null, viewerUserId: string): 'not_the_payer' | null {
  if (!facts || !personPaysFor(facts)) return null;
  return facts.billingOwnerUserId && facts.billingOwnerUserId === viewerUserId ? null : 'not_the_payer';
}

/**
 * NO FREE TRIAL ON A TEAM THAT WAS ALREADY PAID FOR (Close my account S3-7, owner 2026-12-14). A team handed over (or made
 * someone else's by support) is taken up on the NEW owner's own Stripe customer, often a brand-new one, so the customer's own
 * history (`returningCustomer`) would hand it a fresh trial. The team's stored subscription says it was paid for: a handover
 * never clears it, and the subscription ending keeps it (lib/team-checkout.ts `syncTeamWorkspaceSubscription`).
 */
export function teamWasPaidFor(workspace: { stripeSubscriptionId: string | null } | null): boolean {
  return !!workspace?.stripeSubscriptionId;
}

/**
 * The team checkout's trial length. None for Keep Premium (the coach already had Premium free: a trial would only push the
 * first charge out), none for a customer that ever held a subscription (the club checkout's one rule), and none for a team
 * that was paid for before (S3-7). Otherwise the plan's own trial.
 */
export function teamCheckoutTrialDays(p: {
  planTrialDays: number;
  keepPremium: boolean;
  returningCustomer: boolean;
  teamPaidBefore: boolean;
}): number {
  if (p.keepPremium || p.returningCustomer || p.teamPaidBefore) return 0;
  return p.planTrialDays > 0 ? p.planTrialDays : 0;
}

/** What the plan page needs to say in place of the payer's panels (the preflight read carries it). */
export type TeamPayerView = {
  /** The viewer is the payer: every panel shows as before. */
  you: boolean;
  /** The payer's name as the team knows them (null when it cannot be read). */
  name: string | null;
  /** The team has a billing record at Stripe (a paid plan was bought). False on staff-given free time never paid for. */
  billed: boolean;
  /** The payer is still one of the team's owners (a co-owner): they use this plan page, not Account › Plans you pay for. */
  payerOwns?: boolean;
};

/** The words (run past /marketing once, with the rest of Close my account's words, plan §15). */
export const TEAM_PAYER_WORDS = {
  /** In place of "Payment method & invoices" and the billing address, for an owner who is not the payer. */
  notYours: (name: string | null, billed: boolean, payerOwns = false) => billed
    ? `The card and invoices are ${name ? possessive(name) : 'the payer’s'} until you take the plan up with your own card.${payerOwns ? '' : ` ${name ? firstName(name) : 'The payer'} finds them under Account › Plans you pay for.`}`
    : 'You’ll use your own card when you take the plan up.',
  /** Under it, while the plan someone else paid for still runs. */
  takeUpOn: (date: string) => `You can take the plan up on ${date}.`,
  /** A route's refusal (the portal, the address, a move, a club upgrade, Keep my plan). */
  refused: 'Only the person who paid for this plan can change its card, address or plan. Nothing changed.',
  keepRefused: 'Only the person who paid for this plan can keep it, because it renews on their card. Nothing changed.',
  /** A checkout before the date: the plan someone else paid for still runs (must-fix 4). */
  checkoutTooEarly: (date: string | null) => date
    ? `This team’s plan runs to ${date}. You can take the plan up on ${date}.`
    : 'This team’s plan is still running. You can take the plan up once it ends.',
} as const;

/** "Sam Rivera" → "Sam". The name a team shows is the person's own words; a one-word name stays whole. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ACCOUNT › PLANS YOU PAY FOR (Close my account S3-6; drawing CLOSE_MY_ACCOUNT_S3_6_PAYER_DRAWINGS.html, four asks ruled as
 * recommended by the owner 2026-12-14). A person whose card paid for a coach team plan, on a team they no longer own, reaches
 * that plan's invoices and card here, and nowhere else: the plan page is the owners', and its Stripe button is the payer's
 * only. One card per team: where the plan stands, who owns the team now, and the one way to the invoices. Keep my plan is
 * NOT offered (ask 1); Stop renewing is, on a plan that still renews on their card (ask 3).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** Where a plan the person pays for stands, as its card's chip says it. */
export type PayerCardState = 'renews' | 'payment_failed' | 'wont_renew' | 'ended';

/**
 * The card's state. `live`: the team's billing record is still the person's (else only the hand-over's record names them,
 * because the new owner took the plan up, or the team is gone): Ended. A subscription Stripe ended: Ended. A failed payment
 * is the person's to fix while the plan runs. A waiting ending: Won't renew. Otherwise it renews on their card.
 */
export function payerCardState(p: { live: boolean; subscriptionStatus: string | null; pendingEnding: boolean }): PayerCardState {
  if (!p.live) return 'ended';
  const status = p.subscriptionStatus;
  if (!status || status === 'canceled' || status === 'incomplete_expired') return 'ended';
  if (status === 'past_due' || status === 'unpaid') return 'payment_failed';
  if (p.pendingEnding) return 'wont_renew';
  return 'renews';
}

/** One card, as the page draws it (the server read builds it; dates already said the house way). */
export type PlanYouPayFor = {
  orgId: string;
  teamName: string;
  state: PayerCardState;
  /** The plan's name; null on an ended card read only from the hand-over's record. */
  planLabel: string | null;
  /** The card's date: renews on / paid through / ended on (null when none is known). */
  date: string | null;
  /** The team's owner now, by the name the team shows (null when it cannot be read). */
  ownerName: string | null;
  /** The person pressed Stop renewing themselves (the line says so), with its day. */
  stoppedOn: string | null;
  /** A free trial or a payment being retried: nothing on the card says the time was paid for. */
  standing?: PlanStanding;
};

export const PLANS_YOU_PAY_FOR_WORDS = {
  title: 'Plans you pay for',
  intro: 'Coach team plans on your card, on teams you don’t own. Your invoices stay here.',
  /** The phone row's second line. */
  rowSub: (teams: string[]) => teams.length > 1 ? `${teams[0]} and ${teams.length - 1} more` : teams[0] ?? '',
  chip: { renews: 'Renews', payment_failed: 'Payment failed', wont_renew: 'Won’t renew', ended: 'Ended' } satisfies Record<PayerCardState, string>,
  facts: { plan: 'Plan', paidThrough: 'Paid through', ends: 'Ends', ended: 'Ended', renews: 'Renews', owner: 'Owner' },
  renewsOn: (date: string) => `${date}, on your card`,
  wontRenew: (ownerName: string | null, date: string | null) => `Your card won’t be charged again.${ownerName && date ? ` ${firstName(ownerName)} takes the plan up with their own card on ${date}.` : ''}`,
  stopped: (day: string) => `You stopped it renewing on ${day}. Your card won’t be charged again.`,
  failed: 'Stripe will try your card again. Update it to keep the team’s plan running to its date.',
  invoicesAndCard: 'Invoices and card',
  invoices: 'Invoices',
  opening: 'Opening Stripe…',
  stop: 'Stop renewing',
  stopping: 'Stopping…',
  stopTitle: (team: string) => `Stop renewing ${team}?`,
  stopBody: (date: string | null, standing?: PlanStanding) => `The team’s plan won’t renew on your card. ${standing === 'trial'
    ? `Its free trial runs to ${date ?? 'its end date'}, and you won’t be charged.`
    : standing === 'retrying'
      ? 'A payment that hasn’t gone through may still be taken.'
      : `It stays paid${date ? ` through ${date}` : ' to its renewal date'} and isn’t refunded.`}`,
  stopOwner: (ownerName: string | null) => ownerName
    ? `${ownerName} owns the team and is told by email. ${firstName(ownerName)} can take the plan up with their own card when it ends.`
    : 'The team’s owner is told by email, and can take the plan up with their own card when it ends.',
  /** There is no Keep on this page (ask 1); support may keep it at the payer's request (/legal 2026-12-14, Terms §8). */
  stopUndo: `To keep it after all, write to us at ${FIELDLOGICHQ_CONTACT_EMAIL}.`,
  stoppedNotice: (team: string) => `${team} won’t renew on your card.`,
  empty: 'You don’t pay for a plan on a team you don’t own.',
  /** The routes' refusals. */
  refused: 'Only the person who pays for this plan can open its invoices or stop it renewing. Nothing changed.',
  notRenewing: 'This plan isn’t renewing on your card any more. Nothing changed.',
  failedToOpen: 'Stripe’s billing page didn’t open. Try again.',
  failedToStop: 'The plan couldn’t be stopped. Nothing changed. Try again.',
} as const;
