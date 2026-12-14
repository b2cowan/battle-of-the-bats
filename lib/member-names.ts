import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { getUserPersonName } from './user-display';
import { keptNameFor, recordPersonName, shownEmail } from './kept-names';
import { BOARD_ROLES, type BoardPerson } from './board-people';
import type { OrgRole } from './types';

/**
 * The name a member is shown by, to another person — the name they gave this organization
 * (`organization_members.display_name`), else the name on their account, else their email.
 *
 * Used where one person is named to another: the plan-check wall names the club's owner ("Ask
 * your club's owner, Dana Whitfield, about the plan"), and the invitation names who sent it
 * (specimen 6, J10-010). Best-effort by design — a failed read returns null and the sentence
 * drops the name; it never fails the page it sits on.
 *
 * ⚖ Someone the organization no longer holds a row for (removed, or a closed account wiped at day 14) is named by the rule
 * every record reader shares (lib/kept-names.ts, Close my account §6.4, owner 2026-12-14): the name the club last knew them
 * by, else null — NEVER their email address, nor the account name they can rewrite themselves. Several callers name a record's "who" this way
 * (who published, who decided, who sent the invitation), and that person may be long gone.
 */
export async function memberDisplayName(orgId: string, userId: string): Promise<string | null> {
  try {
    const { data: member } = await supabaseAdmin
      .from('organization_members')
      .select('display_name')
      .eq('organization_id', orgId)
      .eq('user_id', userId)
      .maybeSingle<{ display_name: string | null }>();
    const given = member?.display_name?.trim();
    if (given) return given;
    const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
    if (!data?.user) return null;
    if (!member) {
      return recordPersonName({ isMember: false, clubName: null, keptName: keptNameFor(data.user.app_metadata, orgId), accountName: getUserPersonName(data.user) });
    }
    return getUserPersonName(data.user) || shownEmail(data.user.email);
  } catch (error) {
    console.error('[member-names] display name read failed:', error);
    return null;
  }
}

export type InvitationSender = {
  /** The sender's account — who a decline tells (null when the invitation predates the log). */
  userId: string | null;
  name: string | null;
  /** The sender's role in the org at the time of reading ('owner', 'admin', …), when known. */
  role: string | null;
  /** When the invitation was sent (the audit row's timestamp). */
  sentAt: string | null;
};

/**
 * Who sent this person their invitation to this organization — read from the org audit log's most
 * recent `member_invited` row for them, the one record that names the sender (the membership row
 * has no inviter column, and adding one for this was not worth a migration). Null fields when the
 * invitation predates the log or the read fails; the card then simply omits the "From" line.
 */
export async function invitationSender(orgId: string, invitedUserId: string): Promise<InvitationSender> {
  const empty: InvitationSender = { userId: null, name: null, role: null, sentAt: null };
  const { data, error } = await supabaseAdmin
    .from('org_audit_log')
    .select('actor_id, created_at')
    .eq('org_id', orgId)
    .eq('target_id', invitedUserId)
    .eq('action', 'member_invited')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle<{ actor_id: string | null; created_at: string }>();
  if (error || !data?.actor_id) return error ? empty : { ...empty, sentAt: data?.created_at ?? null };
  const [{ data: actor }, name] = await Promise.all([
    supabaseAdmin
      .from('organization_members')
      .select('role')
      .eq('organization_id', orgId)
      .eq('user_id', data.actor_id)
      .maybeSingle<{ role: string }>(),
    memberDisplayName(orgId, data.actor_id),
  ]);
  return { userId: data.actor_id, name, role: actor?.role ?? null, sentAt: data.created_at };
}

/** The organization owner's display name (the earliest owner when there are several), or null. */
export async function orgOwnerDisplayName(orgId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from('organization_members')
    .select('user_id')
    .eq('organization_id', orgId)
    .eq('role', 'owner')
    .order('invited_at', { ascending: true })
    .limit(1)
    .maybeSingle<{ user_id: string }>();
  if (error || !data) return null;
  return memberDisplayName(orgId, data.user_id);
}

/**
 * THE BOARD BY NAME (Club Tier Stage 13a, ALSO row R1 + Ask 6): the people who hold a board role in this club, as
 * `{ name, role }` and nothing more. ⚖ NAMES ONLY (owner 2026-11-06): no email, no phone, no user id leaves this read,
 * and a member whose account holds no name is left out rather than shown by their email. Every member of the club may
 * read it (it answers "who creates the season?" and "who can give me access?"); it collects nothing new.
 *
 * Cost: one indexed select on the club's members, plus one account read per board member who gave the club no name
 * (a board is a handful of people). Called only by the screens that name someone, never by the club brief. A refusal that
 * names only the owner asks for `['owner']`, so it costs one account read, not one per board member.
 */
export async function boardNames(orgId: string, roles: readonly OrgRole[] = BOARD_ROLES): Promise<BoardPerson[]> {
  const { data, error } = await supabaseAdmin
    .from('organization_members')
    .select('user_id, role, display_name, invited_at')
    .eq('organization_id', orgId)
    .eq('status', 'active')
    .in('role', [...roles])
    .order('invited_at', { ascending: true })
    .returns<{ user_id: string; role: OrgRole; display_name: string | null; invited_at: string | null }[]>();
  if (error || !data) {
    if (error) console.error('[member-names] board read failed:', error);
    return [];
  }
  const people = await Promise.all(data.map(async (row): Promise<BoardPerson | null> => {
    const name = await memberPersonName(row.display_name, row.user_id);
    return name ? { name, role: row.role } : null;
  }));
  return people.filter((p): p is BoardPerson => p !== null);
}

/**
 * A member's name, NAMES ONLY: the name they gave the club, else the name on their account; null when neither is a name.
 * A name field somebody filled with an address (an '@') is not a name: left out, like an unnamed account. Shared by the
 * board's names and a level's "Run by" (Team Structure Stage 3b).
 */
export async function memberPersonName(displayName: string | null | undefined, userId: string | null | undefined): Promise<string | null> {
  let name = displayName?.trim() ?? '';
  if (!name && userId) {
    try {
      const { data: account } = await supabaseAdmin.auth.admin.getUserById(userId);
      name = account?.user ? getUserPersonName(account.user) : '';
    } catch {
      name = '';
    }
  }
  return name && !name.includes('@') ? name : null;
}
