/**
 * DELETE /api/notifications/push/unsubscribe
 *
 * Removes a Web Push subscription by endpoint. A store-app phone listed beside the browsers is removed the same way:
 * its "endpoint" is its Firebase token, so the same call also deletes the person's native_push_devices row for it.
 * Called when the user turns off all Push toggles or explicitly revokes permission.
 *
 * Body:
 *   { endpoint: string }
 */

import { NextResponse }         from 'next/server';
import { getAuthenticatedUser } from '@/lib/api-auth';
import { supabaseAdmin }        from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { removeOwnPhone } from '@/lib/native-push-send';
import { removeOtherAlertAddresses } from '@/lib/account-alert-addresses';

export const DELETE = withObservability(async (req: Request) => {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { endpoint: string; all?: boolean };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const { endpoint, all } = body;

  // The ordinary "Sign out" ends every session of the person, so every device's alerts go (owner 2026-12-16).
  if (all) {
    await removeOtherAlertAddresses(user.id, null);
    return NextResponse.json({ success: true });
  }

  if (!endpoint) {
    return NextResponse.json({ error: 'Missing required field: endpoint' }, { status: 400 });
  }

  // Only delete rows that belong to this user — prevent one user from
  // removing another user's subscription via a guessed endpoint URL.
  const { error } = await supabaseAdmin
    .from('push_subscriptions')
    .delete()
    .eq('user_id', user.id)
    .eq('endpoint', endpoint);

  if (error) {
    console.error('[push/unsubscribe] Delete failed:', error.message);
    return NextResponse.json({ error: 'Failed to remove subscription.' }, { status: 500 });
  }

  try {
    await removeOwnPhone(user.id, endpoint);
  } catch (e) {
    console.error('[push/unsubscribe] Phone delete failed:', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'Failed to remove subscription.' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}, { route: '/api/notifications/push/unsubscribe' });
