import 'server-only';
/**
 * A PRICED CAMP'S TERMS, read at the request (Board Ready Stage 7 Session 4; C10, C14; owner 2026-12-21; mig 668). What a family's
 * sign-up keeps when it is made, so its receipts, refunds and credit notes later say what was true that day: the tax class and rate
 * (the venue's province's, else the club's own), the club's name, address and GST/HST number, and the refund words the family read.
 *
 * A priced camp takes a family only with a refund policy, a mailing address and, where it is taxable for a registered club, a rate
 * (`campShutReason`, the paid event's rule). A camp takes no money at the sign-up, so a missing "How families pay" or a card account
 * that is paused never closes it: Your sign-up says what to do when something is owed.
 * Imports nothing of the family's or the club's camp modules, so both ask it.
 */
import { cache } from 'react';
import { supabaseAdmin } from './supabase-admin';
import { campIsPriced } from './club-event-camp';
import { campShutReason, campTaxRate, type CampShutReason, type CampTaxRate } from './club-camp-money';
import { campFixedRefundLine } from './club-camp-money-words';
import { readClubPaidFacts } from './club-event-money-server';
import { readClubGstHst } from './club-money-settings-server';
import { readRefundWords } from './refund-words-server';
import type { ClubEvent } from './club-events';
import type { EntitlementOrg } from './module-entitlements';
import { tournamentToday } from './timezone';

type Org = EntitlementOrg & { id: string; name: string };
type PricedCamp = Pick<ClubEvent, 'camp' | 'paid' | 'venueId'>;

/** The venue's province (mig 667), or null: none said, or no library venue. Once per page render (the box, the shut card and the
 *  terms each ask it). */
const venueProvince = cache(async (orgId: string, venueId: string | null): Promise<string | null> => {
  if (!venueId) return null;
  const { data, error } = await supabaseAdmin.from('org_venues').select('province').eq('org_id', orgId).eq('id', venueId).maybeSingle();
  if (error) throw error;
  return (data as { province: string | null } | null)?.province ?? null;
});

export type CampPriceFacts = {
  /** Why a family can't sign up for this priced camp now, or null. */
  shut: CampShutReason | null;
  registered: boolean;
  rate: CampTaxRate | null;
  policy: string | null;
  address: string | null;
};

/** A priced camp's facts now; null for a camp with no price (it needs none of them). */
export async function readCampPriceFacts(orgId: string, event: PricedCamp, today = tournamentToday()): Promise<CampPriceFacts | null> {
  if (!event.camp || !campIsPriced(event.camp.sessions)) return null;
  const [club, province] = await Promise.all([readClubPaidFacts(orgId, today), venueProvince(orgId, event.venueId)]);
  const rate = club.registered ? campTaxRate(province, club.rate, today) : null;
  return {
    shut: campShutReason({ policy: club.policy, address: club.address, registered: club.registered, taxable: event.paid.taxClass === 'taxable', rate }),
    registered: club.registered, rate, policy: club.policy, address: club.address,
  };
}

/** Does this camp's price hold tax now ("Tax included.")? */
export const campTaxed = (event: PricedCamp, f: CampPriceFacts | null): boolean => !!f && f.registered && event.paid.taxClass === 'taxable' && !!f.rate;

/** A camp's GST/HST fact for the club's page and window (C14): said only to a club registered today. `locked`: someone has paid, or is
 *  paying now, so the choice can't change (mig 668 ES099 holds it). */
export async function readCampTaxFacts(orgId: string, event: Pick<ClubEvent, 'id' | 'venueId'>, today = tournamentToday()): Promise<{ rate: CampTaxRate | null; locked: boolean } | null> {
  const [club, province, records] = await Promise.all([
    readClubPaidFacts(orgId, today), venueProvince(orgId, event.venueId),
    supabaseAdmin.from('club_camp_payments').select('id, club_camp_records!inner(event_id)')
      .eq('club_camp_records.event_id', event.id).in('state', ['open', 'clearing', 'paid', 'reversed']).limit(1),
  ]);
  if (records.error) throw records.error;
  return club.registered ? { rate: campTaxRate(province, club.rate, today), locked: (records.data ?? []).length > 0 } : null;
}

/** The refund words a family reads for this camp, and the line about a cancelled or moved one. Null while the club has no policy. */
export async function readCampRefundWords(org: Org, policy: string | null): Promise<{ policy: string; fixed: string } | null> {
  const words = await readRefundWords(org, 'event', policy);
  return words ? { policy: words, fixed: campFixedRefundLine(org.name) } : null;
}

/** The terms `club_camp_signup_on_terms` keeps with a sign-up: null for a camp with no price; 'shut' while it can't take one. */
export async function readCampTerms(org: Org, event: PricedCamp): Promise<Record<string, unknown> | null | 'shut'> {
  const facts = await readCampPriceFacts(org.id, event);
  if (!facts) return null;
  if (facts.shut) return 'shut';
  const taxed = campTaxed(event, facts);
  const [words, gst] = await Promise.all([readCampRefundWords(org, facts.policy), taxed ? readClubGstHst(org.id) : null]);
  if (!words) return 'shut';
  const taxClass = !facts.registered ? 'none' : taxed ? 'taxable' : 'exempt';
  return {
    taxClass,
    taxName: taxed ? facts.rate!.name : null, taxRateBp: taxed ? facts.rate!.bp : null,
    taxNumber: gst?.number ?? null,
    sellerName: org.name, sellerAddress: facts.address, refundPolicy: words.policy, refundFixedLine: words.fixed,
  };
}
