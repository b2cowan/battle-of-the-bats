import 'server-only';
import { writeOrgAudit } from './org-audit';
import type { AuthContextWithRole } from './api-auth';
import type { ClubTeamAuditAction } from './member-audit';
import type { RepTryoutRegistration } from './types';

/**
 * EVERY CLUB-SIDE TEAM CHANGE IS RECORDED, BY ANYONE (Team Structure Stage 2a, ruling z, owner 2026-12-04).
 *
 * Details (and archive), seasons, coaches, tryouts and documents — whoever made the change: the owner, an admin, or
 * someone who runs the team's level. It makes Privacy Policy §3 ("who changed a roster or a schedule") true for the
 * club side, and the owner reads it in Members › Audit log (owner only; a lead never does).
 *
 * The row: `target_id` = the TEAM's id (never a person — the audit route never looks it up as a user), and the payload
 * carries `team` (its name when the change was made, for the "To" column) plus what changed. It holds no family's or
 * child's name, no email address and no document's contents: a sentence says WHAT changed, the owner opens the team for
 * the rest. A failed write is swallowed (`writeOrgAudit`): the change already happened.
 */
export async function auditClubTeam(
  ctx: Pick<AuthContextWithRole, 'org' | 'user'>,
  team: { id: string; name: string } | null,
  action: ClubTeamAuditAction,
  detail: Record<string, unknown> = {},
): Promise<void> {
  await writeOrgAudit(ctx.org.id, ctx.user.id, team?.id ?? null, action, { team: team?.name ?? null, ...detail });
}

/**
 * ⚖ Ruling ac (owner 2026-12-04): the IP address kept with a family's tryout consent never travels to a club screen — for
 * anyone. It stays stored as the consent's proof. Every club-side tryout answer goes through this.
 */
export function clubTryoutRow<T extends Pick<RepTryoutRegistration, 'consentIp'>>(r: T): Omit<T, 'consentIp'> {
  const { consentIp: _ip, ...rest } = r;
  return rest;
}
