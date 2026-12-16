import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { ACCOUNT_ALERT_ADDRESS_TABLES } from './account-close-plan';
import { deleteInstallationBestEffort, isMissingPhonesTable } from './native-push-send';
import { captureError } from './observability';
import { phonesToRemove } from './alert-addresses-to-remove';

/**
 * Remove EVERY alert address of an account (Close my account §9.3): every web push subscription and every store-app phone
 * (native_push_devices, One App session 2), and Firebase's installation of each phone. Undo costs the person one re-allow at
 * their next sign-in. A failed row delete throws: a closed person must not keep being buzzed quietly.
 *
 * Firebase's installation delete runs FIRST (it needs the installation ids the rows hold) and is best-effort: Firebase
 * clears a deleted installation from live and backup systems within 180 days (its privacy page, which the privacy policy
 * says too). If it fails the rows still go, so the person is no longer addressable by us, and the failure is recorded
 * (with the installation id, the only way to retry) rather than blocking someone from closing their account.
 */
export async function removeAccountAlertAddresses(userId: string): Promise<void> {
  const { data: phones, error: readError } = await supabaseAdmin
    .from('native_push_devices')
    .select('installation_id')
    .eq('user_id', userId);
  if (readError && !isMissingPhonesTable(readError)) throw new Error(`Couldn't read the phone alert addresses: ${readError.message}`);
  const installationIds = new Set((phones ?? []).map(p => p.installation_id).filter((v): v is string => !!v));
  await Promise.all([...installationIds].map(id =>
    deleteInstallationBestEffort(id, userId, 'lib/account-alert-addresses (Firebase installation delete)', 'account close')));
  for (const { table, byColumn } of ACCOUNT_ALERT_ADDRESS_TABLES) {
    const { error } = await supabaseAdmin.from(table).delete().eq(byColumn, userId);
    if (error && !isMissingPhonesTable(error)) throw new Error(`Couldn't remove the alert addresses in ${table}: ${error.message}`);
  }
}

/**
 * Signed out means no alerts (owner ruling 2026-12-16): when a person's OTHER sessions are ended (Sign out other devices, a
 * password change or reset), every alert address of theirs goes except the one of the device doing it (`keep`: its browser
 * endpoint or phone token, sent by the page; null = it has none, so all go). Never throws: a password change must not fail
 * over an alert row, so a failure is recorded instead. The next sign-in on a device registers it again.
 */
export async function removeOtherAlertAddresses(userId: string, keep: string | null): Promise<void> {
  try {
    const web = supabaseAdmin.from('push_subscriptions').delete().eq('user_id', userId);
    const { error: webError } = await (keep ? web.neq('endpoint', keep) : web);
    if (webError) throw new Error(`Couldn't remove the browser alert addresses: ${webError.message}`);

    const { data: phones, error: readError } = await supabaseAdmin
      .from('native_push_devices')
      .select('id, registration_token, installation_id')
      .eq('user_id', userId);
    if (isMissingPhonesTable(readError)) return;
    if (readError) throw new Error(`Couldn't read the phone alert addresses: ${readError.message}`);
    const { rowIds, installationIds } = phonesToRemove(phones ?? [], keep);
    if (rowIds.length === 0) return;
    const { error } = await supabaseAdmin.from('native_push_devices').delete().in('id', rowIds);
    if (error) throw new Error(`Couldn't remove the phone alert addresses: ${error.message}`);
    await Promise.all(installationIds.map(id =>
      deleteInstallationBestEffort(id, userId, 'lib/account-alert-addresses (Firebase installation delete)', 'signing out other devices')));
  } catch (err) {
    await captureError(err, {
      route: 'lib/account-alert-addresses (other devices)',
      severity: 'error',
      title: 'Alerts were not removed from signed-out devices',
      user: { id: userId },
    }).catch(() => {});
  }
}

/** The address of the device making a request, as its page sent it (`keepAlerts`), or null. */
export function keepAlertsFrom(body: unknown): string | null {
  const v = (body as { keepAlerts?: unknown } | null)?.keepAlerts;
  return typeof v === 'string' && v.length > 0 && v.length <= 4096 ? v : null;
}
