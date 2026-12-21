import { isUuid } from './utils';

/**
 * L3 (Online payments, one standard, Stage 5; owner ruling 2026-12-16): a Stripe page WE opened completed, and the landing found
 * no record of it on that account. Every path saves its `online_payments` row before it hands the page's address out (Session
 * B's finding), so this should never happen; it exists so a person hears it if it ever does. **Report only**: no re-find, no new
 * record, no notice to the club.
 *
 * A page is ours when its own metadata carries our record's id (every path sets `online_payment_id` when it opens one). A club's
 * own Checkout pages carry no such id and stay silent: a club may use Stripe for other things. Ids only (the Data Terms: no
 * person's information goes to a service), read from the event itself, never a call to Stripe. The metadata lives on the club's
 * own account, so nothing in it is copied as text: the flow is told by which of our keys is present and named in the database's
 * own words, and only the session, the account and a uuid go out.
 */
export interface PaidPageNoRecord {
  sessionId: string;
  accountId: string;
  onlinePaymentId: string;
  /** `online_payments.flow`'s own word, or 'unknown'. */
  flow: 'tournament_team' | 'league_signup' | 'event' | 'camp' | 'sponsorship' | 'unknown';
}

interface PageFacts { id: string; metadata?: Record<string, string> | null }

export function paidPageWithNoRecord(session: PageFacts, accountId: string): PaidPageNoRecord | null {
  const meta = session.metadata ?? {};
  const ours = meta.online_payment_id;
  if (!isUuid(ours)) return null;
  // A camp's page carries `flow: 'camp'` beside an event's own (Board Ready Stage 7 Session 4).
  const flow = meta.flow === 'event' ? 'event' : meta.flow === 'camp' ? 'camp' : meta.team_id ? 'tournament_team' : meta.signup_key ? 'league_signup'
    : meta.sponsor_deal_id ? 'sponsorship' : 'unknown';
  return { sessionId: session.id, accountId, onlinePaymentId: ours, flow };
}

/** The report's one line: what happened, and the ids a person needs to find it in Stripe and in our records. "Completed", not
 *  "paid": a bank debit's page completes before its money clears. */
export function paidPageNoRecordMessage(p: PaidPageNoRecord): string {
  return `A completed Stripe page we opened has no record on its account: session ${p.sessionId}, account ${p.accountId}, our payment ${p.onlinePaymentId}, flow ${p.flow}`;
}

/** The report as an error of its own: one error group per page (the stack is its message, so the grouping reads the ids), so a
 *  second lost page alerts on its own instead of folding into the first one's open issue. */
export function paidPageNoRecordError(p: PaidPageNoRecord): Error {
  const err = new Error(paidPageNoRecordMessage(p));
  err.name = 'PaidPageNoRecord';
  err.stack = `${err.name}: ${err.message}`;
  return err;
}
