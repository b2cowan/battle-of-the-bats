import { hasCapability, type Capability } from './roles';
import { hasModuleEntitlement, isTournamentOnlyWorkspace, type EntitlementOrg } from './module-entitlements';
import { isTeamWorkspaceOrg } from './team-workspace-kind';
import type { OrgRole } from './types';
import { isTournamentOrgScreen } from './admin-kit-nav';

/**
 * THE TOURNAMENT WALL (⚖ Club seats Stage 4, ruling 13, owner 2026-12-23; legal MUST 9). Client-safe and pure: the
 * tournaments layout asks it on the SERVER (the page wall in place of every tournament page), and the sidebar, the phone bar
 * and the header ask the same rule in the browser so they collapse to the club's own frame — no event name, no event rows.
 *
 * Walled = a member of a CLUB whose plan carries tournaments, who holds neither the Tournaments area nor any one of the
 * tournament controls. Before this a treasurer who opened a tournament from a link got the whole tournament frame, with Add
 * team, Set up divisions and a bare "Forbidden · Try again" from every read. Anyone holding any control keeps today's frame;
 * an owner is never walled; a tournament-only organization (where the tournaments ARE the workspace) and a coach's team are
 * left as they are; a plan without tournaments keeps its own card.
 */

/** The tournament controls (Manage member's "Tournaments ›" fold; tests/unit/club-seats-stage4a.test.ts pins the two lists). */
export const TOURNAMENT_CONTROL_KEYS = [
  'create_tournaments', 'manage_registrations', 'manage_schedule_structure', 'update_schedule', 'submit_scores', 'check_in_teams',
  'manage_contacts', 'post_announcements', 'post_rules', 'send_communications', 'seal_tournaments', 'manage_branding',
] as const satisfies readonly Capability[];

export function tournamentWalled(
  member: { role: OrgRole | null | undefined; capabilities: Record<string, boolean> | null | undefined },
  org: (EntitlementOrg & { accountKind?: string | null }) | null | undefined,
): boolean {
  if (!org || !member.role || member.role === 'owner') return false;
  if (isTournamentOnlyWorkspace(org) || isTeamWorkspaceOrg(org)) return false;
  if (!hasModuleEntitlement(org, 'module_tournaments')) return false;
  const caps = member.capabilities ?? null;
  if (hasCapability(member.role, caps, 'module_tournaments')) return false;
  return !TOURNAMENT_CONTROL_KEYS.some(c => hasCapability(member.role as OrgRole, caps, c));
}

/** Is this address one of the pages the wall stands on: the tournaments segment, minus the ORGANIZATION's own screens that live
 *  under it (Settings & access and its tabs, Sponsors: `isTournamentOrgScreen`, the one list). Those keep their own gates and
 *  their redirects to the club's pages (review 2026-12-23: an old link to them must not meet the Tournaments wall). */
export const isTournamentPagePath = (pathname: string | null | undefined, base: string) =>
  !!pathname && (pathname === `${base}/tournaments` || pathname.startsWith(`${base}/tournaments/`))
  && !isTournamentOrgScreen(pathname, base);
