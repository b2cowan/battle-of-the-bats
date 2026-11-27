import 'server-only';
import { getAcceptedMember, readAssignedTournamentIds, type AuthContextWithRole } from './api-auth';
import { opensTournamentSponsorList } from './club-sponsorships-place';

/**
 * A TOURNAMENT-ONLY ORGANIZATION'S SPONSORS PAGE — THE SERVER'S HALF OF ITS RULE (Public tournament pages Part 3). Given a
 * context the caller already resolved: the admin layout and the page's layout (server components, which resolve their own
 * context and opt out of the billing rail), and `requireSponsorList` (every route). It resolves no auth itself.
 */

/**
 * Does this person open EVERY tournament of the organization (no tournament ticks limiting them)? `readAssignedTournamentIds`
 * is the one rule (an owner always does, with no read). The admin layout hands this fact to the browser (`opensEveryTournament`
 * in the org context) and the client asks `opensTournamentSponsorList` itself, so the row follows a plan change the org context
 * re-reads (an upgrade to Tournament Plus), as `limitedToTeamGroups` does for Sponsorships. The fact itself, a control newly
 * given (the layout reads the fact only for someone holding it) and a move INTO a tournament-only plan wait for the next full
 * load, which only mis-draws the row: the page's layout and every route read it fresh. A failed
 * read throws (`readAssignedTournamentIds`), so every caller fails closed.
 */
export async function opensEveryTournament(ctx: AuthContextWithRole): Promise<boolean> {
  if (ctx.role === 'owner') return true;
  const member = await getAcceptedMember(ctx.org.id, ctx.user.id);
  return !!member && (await readAssignedTournamentIds({ id: member.id as string, role: ctx.role })) === null;
}

/**
 * May this person open the page? The pure answer (`opensTournamentSponsorList`) and, only when it passes, the one read it
 * needs (their tournament ticks). The page's layout and `requireSponsorList` (every route) ask it.
 */
export async function opensTournamentSponsorListNow(ctx: AuthContextWithRole): Promise<boolean> {
  if (!opensTournamentSponsorList({ role: ctx.role, capabilities: ctx.capabilities, limitedToTournaments: false }, ctx.org)) return false;
  return opensEveryTournament(ctx);
}
