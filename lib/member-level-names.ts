import { supabaseAdmin } from './supabase-admin';

/**
 * The level names each member leads, for the WORDS of an invitation only (Club seats Stage 3, 3B /review): the first email
 * names a head of a level's level ("Rep teams for Senior"), so the resend, the accept page and Home's invitation card must
 * name it too (`lib/email.ts`: the email and the accept page never disagree). Never an access read: who opens what is
 * `readLevelLimit` in `lib/api-auth.ts`. A failed read gives no names, and the sentence falls back to "Rep teams".
 */
export async function memberLevelNames(memberIds: readonly string[]): Promise<Map<string, string[]>> {
  const byMember = new Map<string, string[]>();
  if (memberIds.length === 0) return byMember;
  const { data, error } = await supabaseAdmin
    .from('org_member_rep_group_scopes')
    .select('member_id, rep_team_groups(name)')
    .in('member_id', [...memberIds]);
  if (error) return byMember;
  for (const row of (data ?? []) as { member_id: string; rep_team_groups: { name: string } | { name: string }[] | null }[]) {
    const group = Array.isArray(row.rep_team_groups) ? row.rep_team_groups[0] : row.rep_team_groups;
    const name = group?.name?.trim();
    if (!name) continue;
    byMember.set(row.member_id, [...(byMember.get(row.member_id) ?? []), name].sort((a, b) => a.localeCompare(b)));
  }
  return byMember;
}
