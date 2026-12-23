import 'server-only';
/**
 * THE CLUB'S TWO MONEY FACTS — its one refund policy and its GST/HST registration (Board Ready Stage 5 Part 4, Session 1
 * rulings 4 and 10, all A 2026-11-30; mig 578). Server only; every query is scoped by the caller's proved org id.
 *
 *   · ruling 4 — ONE refund policy, stored apart from Stripe (`club_refund_policies`), changed by the owner. The payouts row
 *     keeps the same words (mig 578's two triggers), so the Payouts card and every pay page read what Settings saved.
 *   · ruling 10 — ONE registration fact ("Registered for GST/HST" with its number and the day it took effect). It lives on the
 *     row Sponsorships' Invoice details already writes (`club_sponsorship_settings`), so that switch and Settings › GST/HST
 *     change the same fact. The rate follows the club's own province (its billing address) on the day.
 */
import { supabaseAdmin } from './supabase-admin';
import { readBillingLocation } from './billing-location-server';
import { gstHstRateOn } from './gst-hst-rates';

export { REFUND_POLICY_MAX } from './club-event-price';

export async function readClubRefundPolicy(orgId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from('club_refund_policies').select('policy').eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  return (data?.policy as string | undefined) ?? null;
}

/** Save the policy (the caller proved the owner). Blank is refused by the caller; the trigger copies it to the payouts row. */
export async function saveClubRefundPolicy(orgId: string, userId: string | null, policy: string): Promise<void> {
  const { error } = await supabaseAdmin.from('club_refund_policies').upsert(
    { org_id: orgId, policy, updated_by: userId, updated_at: new Date().toISOString() }, { onConflict: 'org_id' });
  if (error) throw error;
}

export type ClubGstHst = {
  registered: boolean;
  /** Stored without spaces: 9 digits, RT, 4 digits. */
  number: string | null;
  /** YYYY-MM-DD, the day the registration took effect; null when not registered. */
  from: string | null;
};

export async function readClubGstHst(orgId: string): Promise<ClubGstHst> {
  const { data, error } = await supabaseAdmin.from('club_sponsorship_settings')
    .select('gst_hst_registered, gst_hst_number, gst_hst_registered_from').eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  return {
    registered: data?.gst_hst_registered === true,
    number: (data?.gst_hst_number as string | null | undefined) ?? null,
    from: (data?.gst_hst_registered_from as string | null | undefined) ?? null,
  };
}

/** Save the registration fact (the caller proved who). Upserts the row Sponsorships keeps; its other columns keep their values
 *  (or the table's defaults for a club that never opened Sponsorships). */
export async function saveClubGstHst(orgId: string, userId: string | null, next: ClubGstHst): Promise<ClubGstHst> {
  const row = next.registered
    ? { gst_hst_registered: true, gst_hst_number: next.number, gst_hst_registered_from: next.from }
    : { gst_hst_registered: false, gst_hst_number: null, gst_hst_registered_from: null };
  const { error } = await supabaseAdmin.from('club_sponsorship_settings').upsert(
    { org_id: orgId, ...row, updated_by: userId, updated_at: new Date().toISOString() }, { onConflict: 'org_id' });
  if (error) throw error;
  return readClubGstHst(orgId);
}

/** Is the club registered for GST/HST on this day (the fact, and the day it took effect)? */
export const gstRegisteredOn = (g: ClubGstHst, day: string): boolean => g.registered && !!g.from && g.from <= day;

export type ClubTaxRate = { name: 'GST' | 'HST'; bp: number };

/** The GST/HST rate of the club's own province on a day (ruling 10: an event in another province waits for /accounting), or
 *  null when the club has no Canadian billing address on our records. */
export async function readClubTaxRate(orgId: string, day: string): Promise<ClubTaxRate | null> {
  return (await readClubTaxPlace(orgId, day)).rate;
}

/** The same rate and the province it came from (a camp's provincial sales tax warning reads the province; Camps Session 5 second
 *  half). Both null when the club has no Canadian billing address on our records. */
export async function readClubTaxPlace(orgId: string, day: string): Promise<{ rate: ClubTaxRate | null; province: string | null }> {
  const where = await readBillingLocation({ kind: 'org', orgId, name: '' });
  if (!where || where.country !== 'CA') return { rate: null, province: null };
  const rate = gstHstRateOn(where.regionCode, day);
  return { rate: rate ? { name: rate.kind, bp: Math.round(rate.rate * 100) } : null, province: where.regionCode ?? null };
}
