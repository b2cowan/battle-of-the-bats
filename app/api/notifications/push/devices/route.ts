/**
 * GET /api/notifications/push/devices
 *
 * Lists the Web Push devices registered for the authenticated user, so the
 * notification settings screen can show a "your devices" list and let the user
 * fire a test push at a specific one (see /api/notifications/push/test).
 *
 * Returns:
 *   { devices: [{ id, endpoint, deviceLabel, lastUsedAt, createdAt }] }
 *
 * The endpoint is returned so the client can flag which row is "this device"
 * (by matching against its own PushSubscription.endpoint). It's the user's own
 * subscription data, scoped to their user id — never another user's.
 */

import { NextResponse }         from 'next/server';
import { getAuthenticatedUser } from '@/lib/api-auth';
import { supabaseAdmin }        from '@/lib/supabase-admin';
import { withObservability }    from '@/lib/observability';
import { isMissingPhonesTable } from '@/lib/native-push-send';

export const GET = withObservability(async () => {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from('push_subscriptions')
    .select('id, endpoint, device_label, last_used_at, created_at')
    .eq('user_id', user.id)
    .order('last_used_at', { ascending: false, nullsFirst: false });

  if (error) {
    return NextResponse.json({ error: 'Failed to load devices.' }, { status: 500 });
  }

  // The store app's phones, listed beside the browsers (mig 649). A phone's "endpoint" is its Firebase token: it is the
  // person's own, and it lets the app flag which row is THIS phone, as a browser does by its subscription endpoint.
  const { data: phones, error: phonesError } = await supabaseAdmin
    .from('native_push_devices')
    .select('id, registration_token, device_label, last_used_at, created_at')
    .eq('user_id', user.id);
  // A missing phones table (code reached the database before mig 649) means no phones, not a broken device list.
  if (phonesError && !isMissingPhonesTable(phonesError)) {
    return NextResponse.json({ error: 'Failed to load devices.' }, { status: 500 });
  }

  const toDevice = (row: { id: string; device_label: string | null; last_used_at: string | null; created_at: string }, endpoint: string) => ({
    id:          row.id,
    endpoint,
    deviceLabel: row.device_label,
    lastUsedAt:  row.last_used_at,
    createdAt:   row.created_at,
  });
  const devices = [
    ...(data ?? []).map(row => toDevice(row, row.endpoint)),
    ...(phones ?? []).map(row => toDevice(row, row.registration_token)),
  ].sort((a, b) => (b.lastUsedAt ?? '').localeCompare(a.lastUsedAt ?? ''));

  return NextResponse.json({ devices });
}, { route: '/api/notifications/push/devices' });
