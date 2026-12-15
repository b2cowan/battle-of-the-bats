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
import { possessive } from './utils';

/** The waiting ending a handover writes (lib/team-handover.ts). Stored in `billing_retention_intents.reason` (text). */
export const HANDED_OVER_REASON = 'handed_over';
/** The waiting ending a close writes (lib/account-close.ts `endCoachPlan`). */
export const ACCOUNT_CLOSED_REASON = 'account_closed';
/** Endings no one but the payer may undo: the owner who set them is gone, or never was the payer. */
export const PAYER_ONLY_REASONS: ReadonlySet<string> = new Set([HANDED_OVER_REASON, ACCOUNT_CLOSED_REASON]);

export type KeepDoor = 'owner' | 'operator' | 'stripe_portal' | 'stripe' | 'system';

/**
 * May this person press Keep my plan on this waiting ending? Only the payer may renew a coach-paid team's plan, because it
 * renews on THEIR card.
 *  - `coachPayerUserId` undefined: not a coach-paid team (a club, a club-paid portal, staff free time): no payer rule.
 *  - Stripe's own doors (the payer at Stripe's portal, Stripe's events) are the payer by definition.
 *  - The payer: always.
 *  - An ending a handover or a close wrote: refused to everyone else, staff included (S3-1, must-fix 3).
 *  - Any other ending, pressed as the owner (the owner door, or the system acting for one): refused when the owner is not the
 *    payer. ⚠ This is wider than the review's rule on purpose: a team whose owner set it to end BEFORE handing it over keeps
 *    that ending's own reason (the handover finds nothing new to end), and the new owner must not renew the old card either.
 *  - Staff on an ordinary ending: allowed (a coach who asked support to keep their own plan).
 * A null payer refuses (nobody is the payer, so nobody may charge the card).
 */
export function keepPlanRefusal(p: {
  coachPayerUserId: string | null | undefined;
  pendingReason: string | null | undefined;
  door: KeepDoor;
  actorUserId: string | null;
}): 'not_the_payer' | null {
  if (p.coachPayerUserId === undefined) return null;
  if (p.door === 'stripe' || p.door === 'stripe_portal') return null;
  if (p.actorUserId && p.coachPayerUserId && p.actorUserId === p.coachPayerUserId) return null;
  if (p.pendingReason && PAYER_ONLY_REASONS.has(p.pendingReason)) return 'not_the_payer';
  if (p.door === 'owner' || p.door === 'system') return 'not_the_payer';
  return null;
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

/** What the plan page needs to say in place of the payer's panels (the preflight read carries it). */
export type TeamPayerView = {
  /** The viewer is the payer: every panel shows as before. */
  you: boolean;
  /** The payer's name as the team knows them (null when it cannot be read). */
  name: string | null;
  /** The team has a billing record at Stripe (a paid plan was bought). False on staff-given free time never paid for. */
  billed: boolean;
};

/** The words (run past /marketing once, with the rest of Close my account's words, plan §15). */
export const TEAM_PAYER_WORDS = {
  /** In place of "Payment method & invoices" and the billing address, for an owner who is not the payer. */
  notYours: (name: string | null, billed: boolean) => billed
    ? `The card and invoices are ${name ? possessive(name) : 'the payer’s'} until you take the plan up with your own card.`
    : 'You’ll use your own card when you take the plan up.',
  /** Under it, while the plan someone else paid for still runs. */
  takeUpOn: (date: string) => `You can take the plan up on ${date}.`,
  /** A route's refusal (the portal, the address, a move, a club upgrade, Keep my plan). */
  refused: 'Only the person who paid for this plan can change its card, address or plan. Nothing changed.',
  keepRefused: 'Only the person who paid for this plan can keep it, because it renews on their card. Nothing changed.',
  /** A checkout before the date: the plan someone else paid for still runs (must-fix 4). */
  checkoutTooEarly: (date: string | null) => date
    ? `This team’s plan is paid through ${date}. You can take the plan up on ${date}.`
    : 'This team’s plan is still running. You can take the plan up once it ends.',
} as const;
