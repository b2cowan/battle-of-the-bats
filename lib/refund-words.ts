/**
 * WHICH REFUND WORDS APPLY — the one rule (refund wording per source, owner ruling 2026-11-30; plan BOARD_READY_PLAN.md
 * "Refund wording per source"; build prompt BOARD_READY_REFUND_WORDING_BUILD_PROMPT.md; mig 580). The club keeps one refund
 * policy and may write different words for tournaments, house league, sponsorships and club events. Pay pages, checkout, the
 * event sign-up, the event window, Settings and the Payouts card all ask here; receipts and dispute facts never do — they
 * quote what the payment kept.
 *
 *   · THE CARD: Settings › Refund policy shows on a plan that offers online payments and has Settings (League and Club). A
 *     tournament plan keeps one policy, edited on its Payouts card. Where the card shows, the Payouts card reads the policy
 *     only; the same one question decides both, so every owner has exactly one working editor.
 *   · A SOURCE shows only where the card does AND the plan or add-on carries it AND it is open. A club that loses a source,
 *     or drops to a tournament plan, shows payers the club policy: saved words are kept, never used (a payer never reads
 *     words no owner can see or change).
 *   · THE CLUB POLICY STAYS REQUIRED: with none, no words apply at all — a source's words never open a pay page or a paid
 *     sign-up on their own.
 *
 * Pure and client-safe (Settings reads it in the browser; the server reads the same).
 */
import { isTournamentTier } from './billing-urls';
import { hasPlanFeature } from './plan-features';
import { hasModuleEntitlement, type EntitlementOrg } from './module-entitlements';
import { paidEventsOpen } from './paid-events-open';
import { joinWithAnd, possessive } from './utils';
import type { Capability } from './roles';

export type RefundSource = 'tournament' | 'league' | 'sponsorship' | 'event';
/** In the order the card lists them (drawing tab 1). */
export const REFUND_SOURCES: readonly RefundSource[] = ['tournament', 'league', 'sponsorship', 'event'];
export const isRefundSource = (v: unknown): v is RefundSource => typeof v === 'string' && (REFUND_SOURCES as readonly string[]).includes(v);

export const REFUND_SOURCE_NAMES: Record<RefundSource, string> = {
  tournament: 'Tournaments', league: 'House league', sponsorship: 'Sponsorships', event: 'Club events',
};

const SOURCE_MODULE: Record<RefundSource, Capability> = {
  tournament: 'module_tournaments', league: 'module_house_league', sponsorship: 'module_sponsorships', event: 'module_events',
};

/** The words a club wrote per source (a source with none is absent). */
export type RefundSourceWords = Partial<Record<RefundSource, string>>;

/** Does this organization have the Settings "Refund policy" card? Then its Payouts card reads the policy only. */
export function refundCardShows(org: Pick<EntitlementOrg, 'planId'>): boolean {
  return !isTournamentTier(org.planId) && hasPlanFeature(org.planId, 'online_payments');
}

/** May this organization see, write and have payers read this source's own words now? */
export function refundSourceShows(org: EntitlementOrg, source: RefundSource): boolean {
  if (!refundCardShows(org)) return false;
  if (source === 'event' && !paidEventsOpen()) return false;
  return hasModuleEntitlement(org, SOURCE_MODULE[source]);
}

export const refundSourcesShown = (org: EntitlementOrg): RefundSource[] => REFUND_SOURCES.filter(s => refundSourceShows(org, s));

/** A source's own words while they are in effect (written, the source showing, and a club policy there), else null. */
export function ownRefundWords(org: EntitlementOrg, source: RefundSource, clubPolicy: string | null | undefined, own: RefundSourceWords): string | null {
  if (!clubPolicy?.trim() || !refundSourceShows(org, source)) return null;
  return own[source]?.trim() || null;
}

/** The words that apply to a payment of this source (what is being paid: a sponsor deal on a tournament is sponsorship):
 *  its own while in effect, else the club's one policy. Null while the club has no policy (nothing can be paid). */
export function refundWordsFor(org: EntitlementOrg, source: RefundSource, clubPolicy: string | null | undefined, own: RefundSourceWords): string | null {
  return ownRefundWords(org, source, clubPolicy, own) ?? (clubPolicy?.trim() || null);
}

/** The words a payer meets beside the money (drawing tab 5; /legal M1: shown open, before the buttons, accepted by paying). */
export const REFUND_PAY_WORDS = {
  title: (club: string) => `${possessive(club)} refund policy`,
  accept: (club: string) => `By paying, you accept ${possessive(club)} refund policy above.`,
  /** The words changed between reading and pressing (/legal M2). */
  changed: (club: string) => `${club} changed its refund policy. Read it, then press Pay again.`,
  /** The event check step's own button is Hold my spots, and nothing is paid there yet. */
  changedHold: (club: string) => `${club} changed its refund policy. Read it, then press Hold my spots again.`,
} as const;

/** "House league and Sponsorships have their own words." (the Payouts card, drawing tab 2), or null with none. */
export function ownWordsLine(sources: readonly RefundSource[]): string | null {
  if (!sources.length) return null;
  return `${joinWithAnd(sources.map(s => REFUND_SOURCE_NAMES[s]))} ${sources.length === 1 ? 'has its' : 'have their'} own words.`;
}
