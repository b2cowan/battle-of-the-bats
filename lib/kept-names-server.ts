import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { nameFromAccountMetadata } from './db';
import { KEPT_NAMES_KEY, cleanKeptName, isClosedPlaceholderEmail, keptNamesOf, withKeptNames, withoutKeptName } from './kept-names';
import { END_STATE_LINKS, type LinkKey } from './account-close-plan';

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

/**
 * Does a row in any of these links name the person? The way accountHasRecords counts (lib/member-account-keep-server.ts): a
 * failed or empty count THROWS, so a doubt never deletes an account. The wipe's end state and a deleted club's leftover
 * placeholder both ask it (Close my account §6.4, Stage 6).
 */
export async function countRecordsNaming(userId: string, links: ReadonlyArray<LinkKey>): Promise<boolean> {
  const found = await Promise.all(links.map(async link => {
    const dot = link.indexOf('.');
    const table = link.slice(0, dot);
    const column = link.slice(dot + 1);
    const { count, error } = await supabaseAdmin.from(table).select(column, { count: 'exact', head: true }).eq(column, userId);
    if (error) throw new Error(`record count failed: ${link}: ${error.message}`);
    if (count == null) throw new Error(`record count unavailable: ${link}`);
    return count > 0;
  }));
  return found.includes(true);
}

export type ForgetKeptNamesResult = { namesRemoved: number; placeholdersDeleted: number };

/**
 * A CLUB'S KEPT NAMES GO WITH THE CLUB (Close my account Stage 6, /legal carried item; plan §16 S6-3). Called right after an
 * organization row is deleted (staff's delete and the wipe's paid-team delete share lib/org-delete-server.ts): every account
 * keeping a name for it loses that name, and a wiped placeholder (a closed account's `@closed.invalid` sign-in) left with no
 * club name and no record naming it is deleted, as the wipe would have deleted it had nothing named it on day 14. A
 * placeholder whose closure is still open (a wipe waiting on a team) is left to that wipe, which recounts on its next run.
 *
 * The sign-in service has no metadata filter, so every account is read a page at a time: fine for a rare action and today's
 * numbers; a service-role SQL function (a /dba call) is the step up if the account count grows large.
 */
export async function forgetClubKeptNames(orgId: string): Promise<ForgetKeptNamesResult> {
  let namesRemoved = 0;
  let placeholdersDeleted = 0;
  const perPage = 1000;
  const touched: Array<{ id: string; email: string | null; left: number }> = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(`Couldn't read the accounts to forget a club's names: ${error.message}`);
    const users = data?.users ?? [];
    for (const u of users) {
      if (!(orgId in keptNamesOf(u.app_metadata))) continue;
      const after = withoutKeptName(u.app_metadata, orgId);
      const { error: writeError } = await supabaseAdmin.auth.admin.updateUserById(u.id, { app_metadata: { [KEPT_NAMES_KEY]: after } });
      if (writeError) throw new Error(`Couldn't forget a club's kept name: ${writeError.message}`);
      namesRemoved += 1;
      touched.push({ id: u.id, email: u.email ?? null, left: Object.keys(after).length });
    }
    if (users.length < perPage) break;
  }
  for (const t of touched) {
    if (!isClosedPlaceholderEmail(t.email) || t.left > 0) continue;
    const { count, error } = await supabaseAdmin.from('account_closures').select('id', { count: 'exact', head: true })
      .eq('user_id', t.id).eq('state', 'closed');
    if (error || count == null) throw new Error(`Couldn't read the placeholder's closure: ${error?.message ?? 'no count'}`);
    if (count > 0) continue;
    if (await countRecordsNaming(t.id, END_STATE_LINKS)) continue;
    const { error: delError } = await supabaseAdmin.auth.admin.deleteUser(t.id);
    if (delError && !(delError.status === 404 || /not.?found/i.test(delError.message))) {
      throw new Error(`Couldn't delete a placeholder no record names: ${delError.message}`);
    }
    placeholdersDeleted += 1;
  }
  return { namesRemoved, placeholdersDeleted };
}

/** For a removal: keep this club's name, never failing the removal itself. */
export async function keepClubNameBeforeRemoval(userId: string, orgId: string): Promise<void> {
  try {
    await keepClubNames(userId, [orgId]);
  } catch (e) {
    console.error('[kept-names] the club name was not kept before the removal:', e instanceof Error ? e.message : e);
  }
}
