/**
 * THE PAYOUTS STATE, AS THE PEOPLE TAKING PAYMENTS READ IT (Online payments, one standard, Stage 3 Session B; U3 and U6,
 * ruled 2026-12-12 Ask 3). Pure: no database. The payouts route (`/api/admin/payouts`) answers 403 to a registrar, a
 * tournament director or an event organizer, and it must stay that way: it carries the bank, the terms, the names and the
 * deadline. These people get this read instead — the state and its reason, nothing else — from
 * `/api/admin/payouts/state`.
 *
 *  - The staff line (`PayoutsStatusLine` with a `program`) shows ONLY while cards are off (`cardsOff`): paused by Stripe,
 *    paused for the refund policy, disconnected, the plan no longer includes online payments, and on Events only, priced
 *    event sign-ups closed until the owner agrees to the new payments terms. Nothing on a working day (Ask 3), and nothing
 *    while payouts were never set up (every record already reads "Pays the club directly").
 *  - The tournament Fees & payments hint (U6) reads the same answer, worded by the state.
 */
import { pausedForRefundPolicy, payoutsState, takesPayments, type PayoutsAccountFacts } from './online-payment-account';

/** The program whose working screen asks: tournament teams, house league Money, or the Events list. */
export const PAYOUTS_PROGRAMS = ['tournament', 'league', 'event'] as const;
export type PayoutsProgram = (typeof PAYOUTS_PROGRAMS)[number];

export type PayoutsStaffState =
  | 'not_set_up' | 'setting_up'
  /** Cards on; `still_on` = Stripe needs something by a date, and cards still work (the owner's job, not staff's). */
  | 'taking' | 'still_on'
  /** Cards off. */
  | 'paused' | 'policy' | 'disconnected' | 'plan_ended' | 'event_terms';

/** What the state read returns. The day of a disconnect is part of the treasurer's words ("disconnected payouts on Nov 20");
 *  `policyElsewhere` only says where the owner writes the policy. No bank, no terms version, no names, no deadline. */
export type PayoutsStaffRead = {
  state: PayoutsStaffState;
  isOwner: boolean;
  disconnectedOn: string | null;
  policyElsewhere: boolean;
};

const OFF: ReadonlySet<PayoutsStaffState> = new Set(['paused', 'policy', 'disconnected', 'plan_ended', 'event_terms']);

/** Are cards actually off? The staff line shows only then. */
export const cardsOff = (state: PayoutsStaffState | null | undefined): boolean => !!state && OFF.has(state);

/**
 * The one reading of the facts for these people, in the treasurer line's order: disconnected, then a plan that no longer
 * includes online payments (12d-2 wind-down), then the card's state. `eventTermsClosed` is the Events list's own question
 * (paid events open, and the club's agreed terms predate the event-tickets version); only a club whose cards work (taking, or
 * still on with Stripe's deadline open) reads it, since a paused one is already off.
 */
export function staffPayoutsState(facts: PayoutsAccountFacts | null, p: { planOffers: boolean; eventTermsClosed?: boolean }): PayoutsStaffState {
  if (!facts) return 'not_set_up';
  if (facts.disconnectedAt) return 'disconnected';
  if (!p.planOffers) return 'plan_ended';
  const state = payoutsState(facts);
  if (state === 'setting_up') return 'setting_up';
  if (state === 'needs_attention') {
    if (pausedForRefundPolicy(facts)) return 'policy';
    if (!takesPayments(facts)) return 'paused';
    // Cards still work with Stripe's deadline open, so priced event sign-ups close for unagreed terms here too.
    return p.eventTermsClosed ? 'event_terms' : 'still_on';
  }
  return p.eventTermsClosed ? 'event_terms' : 'taking';
}
