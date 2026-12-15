/**
 * lib/native-push-send.ts — Server-only: send an alert to a person's phones (native_push_devices, mig 649)
 *
 * The database half beside lib/native-push.ts (the Firebase sender): load a person's phone rows, send each through
 * sendNativePush, refresh `last_used_at` on success, delete a row Firebase says is dead (as the web path deletes on 410),
 * and record any other failure to observability. Never throws: an alert is best-effort and must not break the action that
 * raised it. Every caller AWAITS it (the hosting drops work started after the reply).
 *
 * Callers: lib/notify.ts (staff notices) and lib/fan-notify.ts (followers' score alerts, which merges phones into its own
 * batch dispatcher via `nativeTargetsForUsers`). The test route sends to one chosen row directly.
 */
import { supabaseAdmin } from './supabase-admin';
import { captureError } from './observability';
import { deleteFirebaseInstallation, isNativePushConfigured, sendNativePush, type NativePushPayload } from './native-push';

export interface NativeDeviceRow {
  id: string;
  /** The Firebase registration token. Named `endpoint` so the shared batch dispatcher (dedupe by address) treats it as one. */
  endpoint: string;
}

/** Every phone row of these people (one query). */
export async function nativeTargetsForUsers(userIds: readonly string[]): Promise<NativeDeviceRow[]> {
  if (userIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('native_push_devices')
    .select('id, registration_token')
    .in('user_id', [...userIds]);
  if (error) {
    // Fail open for the web half: a phone lookup that errors (e.g. the table not yet on this database) must not black out
    // the alerts that can still be sent.
    console.error('[native-push] device lookup failed (phones skipped):', error.message);
    return [];
  }
  return (data ?? []).map(r => ({ id: r.id, endpoint: r.registration_token }));
}

let misconfigReported = false;

/** Tell observability, once per process, that phones are registered but the sending key is missing. */
export async function reportNativeNotConfigured(route: string, deviceCount: number): Promise<void> {
  if (misconfigReported) return;
  misconfigReported = true;
  await captureError(
    new Error('Phone alerts not configured — FCM_SERVICE_ACCOUNT_JSON missing at runtime; store-app alerts are silently no-op\'ing.'),
    { route, severity: 'error', title: 'Phone alerts not configured (sending key missing)', requestContext: { deviceCount } },
  );
}

/** After a successful send to a phone: it was used now. */
export async function markNativeUsed(id: string): Promise<void> {
  await supabaseAdmin.from('native_push_devices').update({ last_used_at: new Date().toISOString() }).eq('id', id);
}

/** After Firebase says the token is dead: forget the phone (routine clean-up, not a failure). */
export async function removeDeadNative(token: string): Promise<void> {
  await supabaseAdmin.from('native_push_devices').delete().eq('registration_token', token);
}

/**
 * Send one alert to every phone of one person. Never throws. With no key configured nothing is sent (a state, not an
 * error; reported once so it is not invisible).
 */
export async function sendNativeToUser(
  userId: string,
  payload: NativePushPayload,
  ctx: { route: string; orgId?: string; eventType?: string },
): Promise<void> {
  try {
    const devices = await nativeTargetsForUsers([userId]);
    if (devices.length === 0) return;
    if (!isNativePushConfigured()) {
      await reportNativeNotConfigured(ctx.route, devices.length);
      return;
    }
    for (const d of devices) {
      try {
        await sendNativePush(d.endpoint, payload);
        await markNativeUsed(d.id);
      } catch (err: unknown) {
        const status = (err as { statusCode?: number })?.statusCode;
        if (status === 410) {
          await removeDeadNative(d.endpoint);
          console.info('[native-push] Removed a phone Firebase no longer knows.');
        } else {
          console.error('[native-push] Phone alert failed:', status ?? 'no status');
          await captureError(err, {
            route: ctx.route,
            severity: 'warning',
            title: 'Phone alert send failed',
            ...(ctx.orgId ? { org: { id: ctx.orgId } } : {}),
            user: { id: userId },
            statusCode: status,
            requestContext: { eventType: ctx.eventType },
          });
        }
      }
    }
  } catch (err) {
    console.error('[native-push] sendNativeToUser failed (ignored):', err);
  }
}

/**
 * Remove one phone of one person (sign-out, "Turn off", the devices list's Remove) and ask Firebase to delete its
 * installation, so Firebase stops holding an identifier for a phone that is no longer signed in (Firebase keeps an
 * installation id until the product asks it to delete it; it then clears it from live and backup systems within 180 days).
 * The row is removed first and always; the Firebase call is best-effort and time-boxed, and a failure is recorded, never
 * thrown (a person signing out must not be held up by it). Own row only. Returns whether a row was removed.
 */
export async function removeOwnPhone(userId: string, token: string): Promise<boolean> {
  const { data: row, error: readError } = await supabaseAdmin
    .from('native_push_devices')
    .select('id, installation_id')
    .eq('user_id', userId)
    .eq('registration_token', token)
    .maybeSingle();
  if (readError) throw new Error(`Couldn't read the phone: ${readError.message}`);
  if (!row) return false;
  const { error } = await supabaseAdmin.from('native_push_devices').delete().eq('id', row.id);
  if (error) throw new Error(`Couldn't remove the phone: ${error.message}`);
  if (row.installation_id && isNativePushConfigured()) {
    try {
      await deleteFirebaseInstallation(row.installation_id);
    } catch (err) {
      await captureError(err, {
        route: 'lib/native-push-send (Firebase installation delete)',
        severity: 'warning',
        title: 'Firebase installation delete failed at sign-out',
        user: { id: userId },
        // The id is the only way to retry the delete once the row is gone; error records are cleared on their own schedule.
        requestContext: { installationId: row.installation_id },
      }).catch(() => {});
    }
  }
  return true;
}
