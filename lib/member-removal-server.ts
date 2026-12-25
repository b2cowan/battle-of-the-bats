import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { keepClubNameBeforeRemoval } from './kept-names-server';
import { discardClubWorkUnlessAllowed } from './bank-check-work-server';
import { deleteAsksOf } from './access-asks-server';
import { deleteTeamTimeAsksOf } from './team-time-asks-server';

/**
 * TAKE ONE CLUB'S MEMBERSHIP AWAY AND KEEP THE ACCOUNT — the membership-only half of Remove (J4-036), shared by Members'
 * Remove (app/api/admin/members/[memberId] DELETE, when the account has a presence beyond this club) and Step down as owner's
 * Leave the club (Club seats Stage 3, which ALWAYS keeps the account: "Your account stays").
 *
 * The scope and tournament rows go explicitly (they key to the membership, not the account); the club's records keep the
 * name the club knew them by, saved before the row that holds it goes (Close my account §6.4); the tournament and division
 * contact columns null themselves (ON DELETE SET NULL, mig 088); their saved bank work on the club's accounts goes with the
 * membership (Bank check S7). Answers the delete's error message, or null.
 */
export async function removeMembershipKeepAccount(
  org: Parameters<typeof discardClubWorkUnlessAllowed>[0],
  memberId: string,
  userId: string,
  opts: { pendingInvite?: boolean } = {},
): Promise<string | null> {
  await supabaseAdmin.from('org_member_tournament_assignments').delete().eq('org_member_id', memberId);
  await supabaseAdmin.from('org_member_rep_group_scopes').delete().eq('member_id', memberId);
  // Their asks for access, and the owners' notices naming them (Club seats Stage 4, legal MUST 5). Never throws.
  await deleteAsksOf(org.id, userId);
  await deleteTeamTimeAsksOf(org.id, userId);
  if (!opts.pendingInvite) await keepClubNameBeforeRemoval(userId, org.id);
  const { error } = await supabaseAdmin
    .from('organization_members')
    .delete()
    .eq('id', memberId)
    .eq('organization_id', org.id);
  if (error) return error.message;
  await discardClubWorkUnlessAllowed(org, userId);
  return null;
}
