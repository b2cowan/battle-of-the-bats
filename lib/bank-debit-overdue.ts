import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { landCheckoutSession } from './online-payment-landing';
import { DEBIT_OVERDUE_DAYS } from './bank-debit';

/**
 * A bank debit still CLEARING past Stripe's window (Club Tier Stage 12c Part 5, review 2026-10-26). The webhook is the
 * source of truth, but a missed `async_payment_succeeded` / `async_payment_failed` (an event the Connect destination
 * doesn't subscribe to, an endpoint down past Stripe's retries) would hold the place — and refuse every later payment —
 * for good. So the pay page and the family's status page ask Stripe about an OVERDUE clearing debit when they are read:
 * the landing lands it, records it returned, or leaves it clearing. Never throws: a page always renders.
 *
 * Board Ready Stage 5 Part 4 Session 4A (Session 3's "clearing debit has no cap"; /legal Session 3 SHOULD 4 and 6): a club
 * event's clearing debit holds its spots, so the event's Who's coming and the family's Your sign-up ask the same way
 * (`eventId`), and the daily job asks for every debit (`all`, below) so a debit nobody looks at still frees or keeps
 * its spots on Stripe's answer. A debit that clears late lands through the landing's own lateness rule; nothing here guesses.
 *
 * Online payments, one standard — Stage 0, B5 (plan §3.6 C8): the daily job asks for EVERY path (`all`) — a tournament
 * team's or a house league family's debit nobody looks at no longer blocks that team or child's next payment for good.
 */
export async function settleOverdueDebits(at: { teamId: string } | { registrationId: string } | { eventId: string | null } | { all: true }): Promise<void> {
  try {
    const cutoff = new Date(Date.now() - DEBIT_OVERDUE_DAYS * 24 * 60 * 60 * 1000).toISOString();
    let q = supabaseAdmin.from('online_payments').select('stripe_account_id, stripe_checkout_session_id')
      .eq('status', 'clearing').lt('clearing_at', cutoff);
    if ('all' in at) {
      // every flow: tournament teams, house league sign-ups, club events, camps (a sponsor's page takes no bank debit)
    } else if ('teamId' in at) {
      q = q.eq('team_id', at.teamId);
    } else if ('eventId' in at) {
      q = q.eq('flow', 'event');
      if (at.eventId) {
        const { data: records, error } = await supabaseAdmin.from('club_event_payments').select('id')
          .eq('event_id', at.eventId).eq('state', 'clearing').limit(200);
        if (error) throw error;
        const ids = (records ?? []).map(r => r.id as string);
        if (!ids.length) return;
        q = q.in('club_event_payment_id', ids);
      }
    } else {
      const { data: reg } = await supabaseAdmin.from('league_registrations').select('id, season_id, signup_ref').eq('id', at.registrationId).maybeSingle();
      if (!reg) return;
      q = q.eq('flow', 'league_signup').eq('season_id', reg.season_id as string).eq('signup_key', (reg.signup_ref as string | null) ?? (reg.id as string));
    }
    const { data } = await q.order('clearing_at').limit('all' in at ? 100 : 5);
    for (const op of (data ?? []) as Array<{ stripe_account_id: string; stripe_checkout_session_id: string | null }>) {
      if (!op.stripe_checkout_session_id) continue;
      // One debit that keeps failing (an account disconnected, a session Stripe won't read) never stops the ones behind it (/review).
      await landCheckoutSession(op.stripe_account_id, op.stripe_checkout_session_id).catch(e =>
        console.error('[bank-debit-overdue] could not ask Stripe about an overdue debit:', e instanceof Error ? e.message : String(e)));
    }
  } catch (err) {
    console.error('[bank-debit-overdue] could not ask Stripe about an overdue debit:', err instanceof Error ? err.message : String(err));
  }
}
