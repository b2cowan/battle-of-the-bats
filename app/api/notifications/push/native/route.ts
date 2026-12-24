/**
 * /api/notifications/push/native
 *
 * The store app's alert address (One App, Android session 2; table native_push_devices, mig 649). The browser twin is
 * ./subscribe and ./unsubscribe (Web Push); this is for a phone that reaches us through Firebase Cloud Messaging.
 *
 * POST   { token, installationId?, deviceLabel?, appVersion?, platform? }  register or refresh THIS phone for the
 *        signed-in person. Upserts by token (unique): a phone that was registered by someone else MOVES to this person, it
 *        never stays on both. A phone has one Firebase installation, so a refreshed token replaces the old row for that
 *        installation (the old token is dead the moment Firebase issues a new one). A reinstalled app is a new installation:
 *        this person's other phones of the same name are checked with Firebase, and the dead ones go.
 * DELETE { token }  remove THIS person's row for that token (sign-out). Own row only.
 *
 * Signed in only (the same hardening as ./subscribe). The route is not an entitlement decision: anyone can claim to be
 * the app, and a row only ever receives the alerts its own person is already owed.
 */

import { NextResponse }         from 'next/server';
import { getAuthenticatedUser } from '@/lib/api-auth';
import { supabaseAdmin }        from '@/lib/supabase-admin';
import { withObservability }    from '@/lib/observability';
import { removeDeadTwins, removeOwnPhone, trimPhones } from '@/lib/native-push-send';

/** Firebase registration tokens are a couple of hundred characters; the cap only refuses nonsense. */
const MAX_TOKEN = 4096;
const short = (v: unknown, max: number): string | null =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;

export const POST = withObservability(async (req: Request) => {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { token?: unknown; installationId?: unknown; deviceLabel?: unknown; appVersion?: unknown; platform?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const token = typeof body.token === 'string' ? body.token.trim() : '';
  if (!token || token.length > MAX_TOKEN) {
    return NextResponse.json({ error: 'Missing required field: token' }, { status: 400 });
  }
  // Android only today; Apple's route (platform 'ios') is a later session's.
  const platform = body.platform === undefined || body.platform === 'android' ? 'android' : null;
  if (!platform) return NextResponse.json({ error: 'Unsupported platform.' }, { status: 400 });
  const installationId = short(body.installationId, 256);

  const { error } = await supabaseAdmin
    .from('native_push_devices')
    .upsert(
      {
        user_id:         user.id,
        platform,
        registration_token: token,
        // A value the phone could not read this time is left out, so a refresh never blanks what an earlier call saved
        // (a blank installation id would stop account close from asking Firebase to delete it).
        ...(installationId ? { installation_id: installationId } : {}),
        ...(short(body.deviceLabel, 120) ? { device_label: short(body.deviceLabel, 120) } : {}),
        ...(short(body.appVersion, 60) ? { app_version: short(body.appVersion, 60) } : {}),
        last_used_at:    new Date().toISOString(),
      },
      { onConflict: 'registration_token', ignoreDuplicates: false },
    );

  if (error) {
    console.error('[push/native] Upsert failed:', error.message);
    return NextResponse.json({ error: 'Failed to save this phone.' }, { status: 500 });
  }

  // A refreshed token replaces the phone's old one: same installation, a different token, is the same phone.
  if (installationId) {
    const { error: staleErr } = await supabaseAdmin
      .from('native_push_devices')
      .delete()
      .eq('user_id', user.id) // own rows only: knowing someone's installation id removes nothing of theirs
      .eq('installation_id', installationId)
      .neq('registration_token', token);
    if (staleErr) console.error('[push/native] Stale-token clean-up failed (ignored):', staleErr.message);
  }

  await removeDeadTwins(user.id, token); // an old install of the app on this phone, once Firebase says it is gone
  await trimPhones(user.id);

  return NextResponse.json({ success: true });
}, { route: '/api/notifications/push/native' });

export const DELETE = withObservability(async (req: Request) => {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { token?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const token = typeof body.token === 'string' ? body.token.trim() : '';
  if (!token) return NextResponse.json({ error: 'Missing required field: token' }, { status: 400 });

  // Own rows only: nobody removes another person's phone by guessing its token. Firebase is asked to delete the phone's
  // installation too (best-effort), so it keeps no identifier for a phone that is no longer signed in.
  try {
    await removeOwnPhone(user.id, token);
  } catch (e) {
    console.error('[push/native] Delete failed:', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'Failed to remove this phone.' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}, { route: '/api/notifications/push/native' });
