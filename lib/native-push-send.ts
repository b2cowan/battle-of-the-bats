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
import { inBatches } from './in-batches';
import { FAN_PUSH_CONCURRENCY } from './fan-push-dispatch';
import { deleteFirebaseInstallation, isNativePushConfigured, sendNativePush, type NativePushPayload } from './native-push';

export interface NativeDeviceRow {
  id: string;
  /** The Firebase registration token. Named `endpoint` so the shared batch dispatcher (dedupe by address) treats it as one. */
  endpoint: string;
}

/** The phones table is not on this database yet (the code reached an environment before migration 649): nothing to read or remove. */
export function isMissingPhonesTable(error: { code?: string } | null | undefined): boolean {
  return error?.code === '42P01' || error?.code === 'PGRST205';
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
    // One person's phones together, a batch at a time (each send has its own time-box; a person who has registered many
    // junk tokens must not open a connection for every one at once).
    await inBatches(devices, FAN_PUSH_CONCURRENCY, async d => {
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
    });
  } catch (err) {
    console.error('[native-push] sendNativeToUser failed (ignored):', err);
  }
}

/**
 * Ask Firebase to delete one installation, best-effort: a failure is recorded (with the installation id, the only way to
 * retry once the row is gone) and never thrown, because a person signing out or closing an account must not be held up by it.
 */
export async function deleteInstallationBestEffort(installationId: string, userId: string, route: string, when: string): Promise<void> {
  try {
    // One phone can carry a stale row of another account (a sign-out whose request was lost): never delete an
    // installation someone else is still alerted through.
    const { data: others } = await supabaseAdmin
      .from('native_push_devices')
      .select('id')
      .eq('installation_id', installationId)
      .neq('user_id', userId)
      .limit(1);
    if (others?.length) return;
    await deleteFirebaseInstallation(installationId);
  } catch (err) {
    await captureError(err, {
      route,
      severity: 'warning',
      title: `Firebase installation delete failed at ${when}`,
      user: { id: userId },
      requestContext: { installationId },
    }).catch(() => {});
  }
}

/** The most phones one person keeps (owner ruling 2026-12-16): past it, the longest unused goes. */
export const MAX_PHONES_PER_PERSON = 10;

/** Drop a person's phones past the cap, oldest first. Best-effort: registering must not fail over it. */
export async function trimPhones(userId: string): Promise<void> {
  const { data: rows, error } = await supabaseAdmin
    .from('native_push_devices')
    .select('id, installation_id')
    .eq('user_id', userId)
    .order('last_used_at', { ascending: false, nullsFirst: false });
  if (error) {
    console.error('[native-push] Phone cap check failed (ignored):', error.message);
    return;
  }
  const extra = (rows ?? []).slice(MAX_PHONES_PER_PERSON);
  if (extra.length === 0) return;
  const { error: delError } = await supabaseAdmin.from('native_push_devices').delete().in('id', extra.map(r => r.id));
  if (delError) {
    console.error('[native-push] Phone cap removal failed (ignored):', delError.message);
    return;
  }
  if (!isNativePushConfigured()) return;
  const kept = new Set((rows ?? []).slice(0, MAX_PHONES_PER_PERSON).map(r => r.installation_id));
  for (const r of extra) {
    if (r.installation_id && !kept.has(r.installation_id)) {
      await deleteInstallationBestEffort(r.installation_id, userId, 'lib/native-push-send (Firebase installation delete)', 'the phone cap');
    }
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
  if (isMissingPhonesTable(readError)) return false;
  if (readError) throw new Error(`Couldn't read the phone: ${readError.message}`);
  if (!row) return false;
  const { error } = await supabaseAdmin.from('native_push_devices').delete().eq('id', row.id);
  if (error) throw new Error(`Couldn't remove the phone: ${error.message}`);
  if (row.installation_id && isNativePushConfigured()) {
    await deleteInstallationBestEffort(row.installation_id, userId, 'lib/native-push-send (Firebase installation delete)', 'sign-out');
  }
  return true;
}
