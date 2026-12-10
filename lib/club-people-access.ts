/**
 * WHO OPENS PEOPLE, AND WHO OPENS ITS SAVED FILES (Board Ready Stage 3, ruling 2). PURE and client-safe: the sidebar row,
 * the bar, the place's server layout and every /api/admin/people route ask these same answers, so a hidden row never decides
 * anything a route would not.
 *
 *   · People (`module_people`): names, roles, dates and statuses. On by default for the owner, admins, the league admin and the
 *     registrar; given to anyone else by name; paired with the plan (League Plus and both Club bands; absent below, ruling 14).
 *   · Open saved files (`people_files`): the sensitive part, folded under People in Manage member. On by default for the owner
 *     and admins only. It opens nothing without People.
 *   · A member limited to some teams is never given either: People is everyone who helps run the WHOLE club (LIMIT_BARRED_*).
 *   · A coach has no member seat to give it to; a tournament-only organization has no club side.
 */
import { canOpenModule, type MemberAccessInput } from './member-access';
import { hasModuleEntitlement, isTournamentOnlyWorkspace, type EntitlementOrg } from './module-entitlements';
import { hasCapability } from './roles';

export type PeopleMember = MemberAccessInput & { limited: boolean };

/** May this person open the People place? */
export function opensPeople(member: PeopleMember, org: EntitlementOrg): boolean {
  // Never a coach (ruling 2), whatever a stored override says: a coach's row is portal plumbing, not a seat to give it to.
  return member.role !== 'coach' && !member.limited && !isTournamentOnlyWorkspace(org) && canOpenModule(member, org, 'module_people');
}

/** May this person open a person's saved file? People AND the folded switch. */
export function opensPeopleFiles(member: PeopleMember, org: EntitlementOrg): boolean {
  return opensPeople(member, org)
    && hasModuleEntitlement(org, 'module_people')
    && hasCapability(member.role, member.capabilities, 'people_files');
}
