/**
 * THE TWO SWITCHES OF CLUB SEATS STAGE 3 — one rule each (rulings 3, 4, 9, 11 and 13, owner 2026-12-21; plan
 * CLUB_SEATS_AND_NAVIGATION_PLAN.md §6 Stage 3). PURE and client-safe: the server's gates, the sidebar, the buttons and
 * Manage member ask these same answers, so a shown button never opens onto a refusal and a hidden one never decides
 * anything a route would not.
 *
 *   · FIELDS AND PERMITS (`fields_permits`): permits, venues, Close a place (every place), Schedules (reads included),
 *     handing out time, the "asked for time" notices, the Calendar.
 *   · WEBSITE AND ANNOUNCEMENTS (`website_announcements`): Public site writes (pages, look, notice, trophy case) and the
 *     every-family email. Never the web address, the club's own address, the site's on/off switch, the listing or the
 *     club's name.
 *
 * ⚖ Both ADD a holder to doors that were the owner's and admins' (and, for venues and Close a place, the league admin's).
 *   Nobody loses a door: the owner and an admin pass BY ROLE, whatever a stored override says, exactly as before.
 * ⚖ Never for a member limited to some levels (both reach the whole club; `LIMIT_BARRED_PROGRAMS`), never a coach.
 * ⚖ Fields and permits is never for a league admin or a league registrar (owner 2026-12-21, Session 3A start): a permit is
 *   what limits where they place house league's games and practices, so the person it limits never changes it. A stray
 *   stored grant on either role is inert here, and the member PATCH refuses to write one.
 *
 * Pass `limited` wherever the caller knows it (a client gate, whose capabilities are the stored row). The server's
 * membership read already turns both keys Off for a limited member (`capabilitiesForLimited`), so a server gate is closed
 * either way.
 */
import { hasCapability, ROLE_DEFAULTS } from './roles';
import type { OrgRole } from './types';

export type SwitchMember = {
  role: OrgRole | string | null | undefined;
  capabilities: Record<string, boolean> | null | undefined;
  /** Limited to some levels. Omitted = not known here (the server's capabilities already carry the bar). */
  limited?: boolean;
};

/** The roles never offered Fields and permits (owner 2026-12-21). */
export const FIELDS_SWITCH_BARRED_ROLES: readonly OrgRole[] = ['league_admin', 'league_registrar'];

/** Owner and admin: they hold both switches by role and every door the switches open was theirs already. */
const holdsByRole = (role: string): boolean => role === 'owner' || role === 'admin';

/** May the role be given this switch at all (in Manage, or by any write)? Owner and admin need no grant; a coach never, and
 *  never a volunteer (`official`: their access is their job, and Manage offers them no programs, so a grant carried over from
 *  an earlier role stays inert — /review 2026-12-21). An unknown role string is never offered (no defaults to read). */
export function switchOfferedTo(role: OrgRole | string | null | undefined, cap: 'fields_permits' | 'website_announcements'): boolean {
  if (!role || role === 'coach' || role === 'official' || holdsByRole(role)) return false;
  if (!Object.hasOwn(ROLE_DEFAULTS, role)) return false;
  if (cap === 'fields_permits' && (FIELDS_SWITCH_BARRED_ROLES as readonly string[]).includes(role)) return false;
  return true;
}

/** THE Fields and permits rule. */
export function looksAfterFields(m: SwitchMember): boolean {
  if (!m.role) return false;
  if (holdsByRole(m.role)) return true;
  if (m.limited || !switchOfferedTo(m.role, 'fields_permits')) return false;
  return hasCapability(m.role as OrgRole, m.capabilities ?? null, 'fields_permits');
}

/** THE Website and announcements rule. */
export function looksAfterWebsite(m: SwitchMember): boolean {
  if (!m.role) return false;
  if (holdsByRole(m.role)) return true;
  if (m.limited || !switchOfferedTo(m.role, 'website_announcements')) return false;
  return hasCapability(m.role as OrgRole, m.capabilities ?? null, 'website_announcements');
}

/** A holder BY GRANT (not by role): the people the switches add, for the places that name them apart from owner and admin
 *  (the "asked for time" notice, the every-family email's reader rule). */
export const holdsFieldsByGrant = (m: SwitchMember): boolean => !!m.role && !holdsByRole(m.role) && looksAfterFields(m);
export const holdsWebsiteByGrant = (m: SwitchMember): boolean => !!m.role && !holdsByRole(m.role) && looksAfterWebsite(m);
