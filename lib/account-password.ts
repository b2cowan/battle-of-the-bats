import 'server-only';
import { supabaseAdmin } from './supabase-admin';

/**
 * Does this account have a password (mig 650 `account_has_password`; Close my account §9.2)? Signing in is email and password
 * only, but an invited person who left before the password step, or a platform company user before their first reset link,
 * has none. A failed read answers YES: today's assumption, so the person sees the password window rather than nothing.
 */
export async function accountHasPassword(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.rpc('account_has_password', { p_user_id: userId });
  if (error) {
    console.error('[account password] the check failed; assuming a password:', error.message);
    return true;
  }
  return data !== false;
}
