import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import { withObservability } from '@/lib/observability';
import { personActionContext, personAuditValue } from '@/lib/platform-person-action';
import { hasOpenClosure } from '@/lib/account-close-server';
import { removeOtherAlertAddresses } from '@/lib/account-alert-addresses';
import { signOutEverywhere } from '@/lib/two-step-reset';

/** Ban a person, or lift the ban (the person record's Account tab; through the one front door, Support console Stage 2). */
export const POST = withObservability(async (req: NextRequest,
  { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const ctx = await personActionContext<{ action?: string }>(req, id);
  if (ctx.response) return ctx.response;
  const { auth, person, body, reason } = ctx.action;

  const action = body.action;
  if (action !== 'ban' && action !== 'unban') {
    return NextResponse.json({ error: 'action must be "ban" or "unban"' }, { status: 400 });
  }

  // A closed account already carries the close's ban, and its emailed undo link is what lifts it (Close my account §8). An
  // unban here would let the person in while their memberships are still suspended; a ban here would be lifted by that link
  // anyway. Either way the two would overwrite each other, so neither runs while a closure is open (review 2026-12-14).
  let closing: boolean;
  try {
    closing = await hasOpenClosure(id);
  } catch (e) {
    console.error('[platform-admin] closure check failed:', e);
    return NextResponse.json({ error: 'The account could not be checked, so nothing was changed. Try again.' }, { status: 503 });
  }
  if (closing) {
    return NextResponse.json({
      error: 'This person has closed their account. It is already banned, and only their own undo link opens it again. Nothing was changed.',
    }, { status: 409 });
  }

  const { error } = await supabaseAdmin.auth.admin.updateUserById(id, { ban_duration: action === 'ban' ? '87600h' : 'none' });
  if (error) {
    console.error(`[platform-admin] ${action} user error:`, error);
    return NextResponse.json({ error: action === 'ban' ? 'The ban did not go through.' : 'The ban could not be lifted.' }, { status: 500 });
  }

  // A banned account is signed out now, not when its token runs out, so nothing keeps alerting (or re-registers) its
  // devices. Signing out removes the alert addresses; if it fails they are still removed.
  if (action === 'ban' && !(await signOutEverywhere(id))) await removeOtherAlertAddresses(id, null);

  await writePlatformAuditLog(auth.user.email!, null, action === 'ban' ? 'ban_user' : 'unban_user', 'user_id',
    action === 'ban' ? 'active' : 'banned', personAuditValue(person), { reason });
  return NextResponse.json({ ok: true });
}, { route: '/api/platform-admin/users/[id]/ban' });
