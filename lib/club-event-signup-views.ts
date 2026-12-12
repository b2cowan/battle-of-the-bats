/**
 * WHO'S COMING, BY VIEW — where each sign-up sits in the list's view pill, and what its Status says (Board Ready Stage 5 Part 4
 * follow-up, owner rulings 2026-12-02 2, 4 and 7; build prompt EVENT_PAGE_LAYOUT_BUILD_PROMPT.md Session 1). PURE and
 * client-safe: the server places each sign-up ONCE (readWhosComing) so the card never re-derives a money rule, and the table
 * test reads the same statement.
 *
 * A live event:      Coming · Refunded · Can't come anymore · Released · Taken off
 * A cancelled event: Still to refund · Refunded · Nothing paid · Said they can't come · Everyone (opens on Still to refund when
 *                    it has rows, else Everyone). Never "Can't come anymore" for a family the club cancelled on.
 * A free event has no money views: live, Coming · Can't come anymore · Taken off; cancelled, Said they can't come · Everyone.
 */
import type { SignupMoney, SignupRefund } from './club-event-money-server';
import { refundStanding } from './club-event-refund';

/** The sign-up's stored state, with a hold past its time read as released (the server's `stateOf`). */
export type SignupStoredState = 'coming' | 'not_coming' | 'taken_off' | 'released' | 'ended';

type LiveView = 'coming' | 'refunded' | 'cant_come' | 'released' | 'taken_off';
type CancelledView = 'owed' | 'refunded' | 'nothing' | 'cant_come';
export type SignupView = LiveView | CancelledView;
/** The list's pill: a view, or (a cancelled event) every sign-up. */
export type ListView = SignupView | 'everyone';

/** What the Status column (and a phone row's line) says. `coming`: the sign-up's own payment pill, or "Coming" when free.
 *  `asked` (Session 4B, mig 589): a family's request to withdraw is open — the row stays in Coming and says "Asked to withdraw". */
export type SignupStatus =
  | 'coming' | 'asked' | 'refunded' | 'on_its_way' | 'by_hand' | 'when_clears' | 'cant_come' | 'released' | 'taken_off'
  | 'taken_back' | 'nothing_paid' | 'ended_by_cancel' | 'signed_up'
  /** Online payments Stage 1 Session B (O0-1, H1): a refund held while the payer's bank disputes the payment. */
  | 'waits_for_dispute';

const LIVE_VIEWS: readonly LiveView[] = ['coming', 'refunded', 'cant_come', 'released', 'taken_off'];
const CANCELLED_VIEWS: readonly (CancelledView | 'everyone')[] = ['owed', 'refunded', 'nothing', 'cant_come', 'everyone'];
/** The views a free event (or any event while paid events are closed) never offers. */
const MONEY_VIEWS: ReadonlySet<string> = new Set(['refunded', 'released', 'owed', 'nothing']);

type Money = Pick<SignupMoney, 'state' | 'reversedAt' | 'receivedAgainAt'> & { refund: (Pick<SignupRefund, 'status'> & { waitsForDispute?: boolean }) | null;
  request?: { state: string } | null };

const refundStatus = (r: Pick<SignupRefund, 'status'> & { waitsForDispute?: boolean }): SignupStatus =>
  (r.status === 'succeeded' ? 'refunded' : r.status === 'pending' ? (r.waitsForDispute ? 'waits_for_dispute' : 'on_its_way')
    : r.status === 'by_hand' ? 'by_hand' : 'when_clears');

/**
 * Where one sign-up sits. `priced`: the event has money on it (paid events open); a free sign-up on a cancelled free event is
 * "Signed up", in Everyone only.
 */
export function placeSignup(s: { state: SignupStoredState; money: Money | null }, at: { cancelled: boolean; priced: boolean }):
  { view: SignupView; status: SignupStatus } {
  const m = s.money;
  const r = m?.refund ?? null;
  // The payment's own standing; read only once a refund (the `r` returns above) is ruled out.
  const standing = refundStanding(m);
  if (!at.cancelled) {
    switch (s.state) {
      case 'coming': return { view: 'coming', status: m?.request?.state === 'open' ? 'asked' : 'coming' };
      case 'not_coming': return { view: 'cant_come', status: 'cant_come' };
      case 'released': return { view: 'released', status: 'released' };
      case 'taken_off': return r ? { view: 'refunded', status: refundStatus(r) } : { view: 'taken_off', status: 'taken_off' };
      // Ended: refunded in full (a whole refund in Stripe, or a cancel since put back), or a hold the cancel ended.
      case 'ended': return r ? { view: 'refunded', status: refundStatus(r) } : { view: 'released', status: 'ended_by_cancel' };
    }
  }
  if (s.state === 'not_coming') return { view: 'cant_come', status: 'cant_come' };
  if (r) return { view: r.status === 'succeeded' ? 'refunded' : 'owed', status: refundStatus(r) };
  if (s.state === 'coming' && m && (standing === 'refundable' || standing === 'clearing')) {
    // Never left by the cancel (it opens a refund for each); said as owed rather than lost.
    return { view: 'owed', status: standing === 'clearing' ? 'when_clears' : 'coming' };
  }
  if (s.state === 'released' || s.state === 'taken_off') return { view: 'nothing', status: s.state };
  if (standing === 'taken_back') return { view: 'nothing', status: 'taken_back' };
  return { view: 'nothing', status: at.priced || m ? 'nothing_paid' : 'signed_up' };
}

/** Status order on a cancelled event's Everyone and its search: owed first. */
export const STATUS_RANK: Record<SignupStatus, number> = {
  by_hand: 0, when_clears: 1, on_its_way: 2, waits_for_dispute: 2, asked: 3, coming: 3, refunded: 4, nothing_paid: 5, released: 6, taken_back: 7,
  ended_by_cancel: 8, taken_off: 9, signed_up: 10, cant_come: 11,
};

/** The views to offer, each with its count (only views with rows; Coming always on a live event; no pill when it would be
 *  the only option), and the one the list opens on. */
export function viewsFor(signups: readonly { view: SignupView }[], at: { cancelled: boolean; priced: boolean }):
  { options: { view: ListView; count: number }[]; opens: ListView } {
  const counts = new Map<ListView, number>();
  for (const s of signups) counts.set(s.view, (counts.get(s.view) ?? 0) + 1);
  const n = (v: ListView) => (v === 'everyone' ? signups.length : counts.get(v) ?? 0);
  const order: readonly ListView[] = at.cancelled ? CANCELLED_VIEWS : LIVE_VIEWS;
  // Coming is always offered on a live event; Everyone always on a cancelled one; any other view only with rows (and never a money view
  // on a free event).
  const options = order
    .filter(v => (at.priced || !MONEY_VIEWS.has(v)) && (v === 'everyone' || (v === 'coming' && !at.cancelled) || n(v) > 0))
    .map(v => ({ view: v, count: n(v) }));
  return { options, opens: at.cancelled && options.some(o => o.view === 'owed') ? 'owed' : at.cancelled ? 'everyone' : 'coming' };
}

/** Search (ruling 2): a sign-up's contact name and its people's names, any view, case and accents ignored. */
export function signupMatches(s: { contactName: string; people: readonly { firstName: string; lastName: string }[] }, query: string): boolean {
  const fold = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const q = fold(query.trim());
  if (!q) return true;
  return fold([s.contactName, ...s.people.map(p => `${p.firstName} ${p.lastName}`)].join(' ')).includes(q);
}
