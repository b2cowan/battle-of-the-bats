import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { ACCOUNT_ALERT_ADDRESS_TABLES } from './account-close-plan';
import { deleteFirebaseInstallation } from './native-push';
import { captureError } from './observability';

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
  if (readError) throw new Error(`Couldn't read the phone alert addresses: ${readError.message}`);
  for (const id of new Set((phones ?? []).map(p => p.installation_id).filter((v): v is string => !!v))) {
    try {
      await deleteFirebaseInstallation(id);
    } catch (err) {
      await captureError(err, {
        route: 'lib/account-alert-addresses (Firebase installation delete)',
        severity: 'warning',
        title: 'Firebase installation delete failed at account close',
        user: { id: userId },
        // The only way to retry the delete once the rows are gone.
        requestContext: { installationId: id },
      }).catch(() => {});
    }
  }
  for (const { table, byColumn } of ACCOUNT_ALERT_ADDRESS_TABLES) {
    const { error } = await supabaseAdmin.from(table).delete().eq(byColumn, userId);
    if (error) throw new Error(`Couldn't remove the alert addresses in ${table}: ${error.message}`);
  }
}
