import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { ACCOUNT_ALERT_ADDRESS_TABLES } from './account-close-plan';

/**
 * Remove EVERY alert address of an account (Close my account §9.3): every web push subscription today; One App session 2
 * adds the native addresses and Firebase's installation delete to ACCOUNT_ALERT_ADDRESS_TABLES and here. Undo costs the
 * person one re-allow at their next sign-in. A failed delete throws: a closed person must not keep being buzzed quietly.
 */
export async function removeAccountAlertAddresses(userId: string): Promise<void> {
  for (const { table, byColumn } of ACCOUNT_ALERT_ADDRESS_TABLES) {
    const { error } = await supabaseAdmin.from(table).delete().eq(byColumn, userId);
    if (error) throw new Error(`Couldn't remove the alert addresses in ${table}: ${error.message}`);
  }
}
