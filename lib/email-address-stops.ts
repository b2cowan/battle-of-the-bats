import 'server-only';
import { supabaseAdmin } from './supabase-admin';

/**
 * "No more email from FieldLogicHQ" for an ADDRESS (Club Website Track P, Session P4; /legal's Track P review finding 3;
 * owner 2026-11-26: every promotional send FieldLogicHQ makes honours it). Written by the unsubscribe in the one
 * preview email (`email_address_stops`, mig 547) and by the day-14 wipe of a closed account that had unsubscribed (mig 652),
 * keyed to the address alone so it outlives what it came from.
 *
 * FAIL-CLOSED: a stop that cannot be read counts as stopped. Mailing someone who unsubscribed is the CASL harm; a missed
 * promotional email is not.
 */
/** Records the stop (lower-cased, trimmed; a repeat is a no-op). Throws on a failed write: the caller says what it was doing. */
export async function stopAddress(email: string, source: 'preview_link' | 'account_closed'): Promise<void> {
  const { error } = await supabaseAdmin.from('email_address_stops')
    .upsert({ email: email.trim().toLowerCase(), source }, { onConflict: 'email', ignoreDuplicates: true });
  if (error) throw new Error(`Couldn’t keep the unsubscribe at the address: ${error.message}`);
}

export async function isAddressStopped(email: string): Promise<boolean> {
  const key = email.trim().toLowerCase();
  if (!key) return true;
  const { data, error } = await supabaseAdmin.from('email_address_stops').select('email').eq('email', key).maybeSingle();
  if (error) {
    console.error('[email-address-stops] the stop could not be read, so the email is not sent:', error.code, error.message);
    return true;
  }
  return Boolean(data);
}
