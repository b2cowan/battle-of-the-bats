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

/**
 * Which of these addresses are stopped, in a few reads (slices of 25: an address can be 254 characters, and the list rides
 * in the request's address). THROWS on a failed read rather than guessing, so a caller that holds work (a claimed batch)
 * can put it back and try later instead of treating everyone as stopped (Club Website Stage 9 9B review).
 */
export async function stoppedAmong(emails: readonly string[]): Promise<Set<string>> {
  const keys = [...new Set(emails.map(e => e.trim().toLowerCase()).filter(Boolean))];
  const out = new Set<string>();
  for (let i = 0; i < keys.length; i += 25) {
    const { data, error } = await supabaseAdmin.from('email_address_stops').select('email').in('email', keys.slice(i, i + 25));
    if (error) throw new Error(`the address stops could not be read: ${error.message}`);
    for (const r of (data ?? []) as { email: string }[]) out.add(r.email);
  }
  return out;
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
