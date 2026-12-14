import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { nameFromAccountMetadata } from './db';
import { KEPT_NAMES_KEY, cleanKeptName, keptNamesOf, withKeptNames } from './kept-names';

/**
 * KEEP THE CLUB'S NAME FOR A PERSON BEFORE THEIR MEMBERSHIP ROW GOES (Close my account §6.4, ⚖ owner 2026-12-14; the rule
 * and the reason it lives in app_metadata are in lib/kept-names.ts). The name kept is the one the club's records already
 * show: the club's `display_name` for them, else their own account name.
 *
 * `orgIds` null = every club the person holds a row in, whatever its status (the day-14 wipe, after the close suspended
 * them). Called with one club by Remove member and by the coach clean-up that deletes a guest coach's row, BEFORE the delete.
 * Best effort for a removal (a name that could not be kept costs a label, never the removal: the caller logs it); the wipe
 * lets a failure throw, so a resumed wipe keeps the names before the rows go.
 */
export async function keepClubNames(userId: string, orgIds: string[] | null = null): Promise<void> {
  let q = supabaseAdmin.from('organization_members').select('organization_id, display_name').eq('user_id', userId);
  if (orgIds) {
    if (orgIds.length === 0) return;
    q = q.in('organization_id', orgIds);
  }
  const { data: rows, error } = await q;
  if (error) throw new Error(`Couldn't read the memberships to keep their names: ${error.message}`);
  if (!rows || rows.length === 0) return;

  const { data, error: userError } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (userError) throw new Error(`Couldn't read the account to keep its names: ${userError.message}`);
  const user = data.user;
  if (!user) return;
  const accountName = nameFromAccountMetadata(user.user_metadata);
  const names: Record<string, string | null> = {};
  for (const r of rows as Array<{ organization_id: string; display_name: string | null }>) {
    names[r.organization_id] = cleanKeptName(r.display_name) ?? accountName;
  }
  const before = keptNamesOf(user.app_metadata);
  const after = withKeptNames(user.app_metadata, names);
  if (JSON.stringify(before) === JSON.stringify(after)) return;
  // app_metadata merges at its top level, so only this one key is written.
  const { error: writeError } = await supabaseAdmin.auth.admin.updateUserById(userId, { app_metadata: { [KEPT_NAMES_KEY]: after } });
  if (writeError) throw new Error(`Couldn't keep the club names: ${writeError.message}`);
}

/** For a removal: keep this club's name, never failing the removal itself. */
export async function keepClubNameBeforeRemoval(userId: string, orgId: string): Promise<void> {
  try {
    await keepClubNames(userId, [orgId]);
  } catch (e) {
    console.error('[kept-names] the club name was not kept before the removal:', e instanceof Error ? e.message : e);
  }
}
