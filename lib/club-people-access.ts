/**
 * WHO OPENS PEOPLE, AND WHO OPENS ITS SAVED FILES (Board Ready Stage 3, ruling 2). PURE and client-safe: the sidebar row,
 * the bar, the place's server layout and every /api/admin/people route ask these same answers, so a hidden row never decides
 * anything a route would not.
 *
 *   · People (`module_people`): names, roles, dates and statuses. On by default for the owner, admins, the league admin and the
 *     registrar; given to anyone else by name; paired with the plan (League Plus and both Club bands; absent below, ruling 14).
 *   · Open saved files (`people_files`): the sensitive part, folded under People in Manage member. On by default for the owner
 *     and admins only. It opens nothing without People.
 *   · ⚖ A member limited to some levels who holds People reads THEIR LEVELS' COACHES only (Club seats Stage 3, ruling 2, owner
 *     2026-12-21, which changes Board Ready Stage 3's ruling 2 of 2026-12-09): `peopleScopeOf` (lib/club-people-scope.ts)
 *     decides who that is, on the server, for every People door. Saved files only when Manage switches them on. They never
 *     delete a file or a person, never edit document types, settings, import, merge or change roles (`requirePeople` returns
 *     the scope; each route refuses or narrows by it).
 *   · A coach has no member seat to give it to; a tournament-only organization has no club side.
 */
import { canOpenModule, type MemberAccessInput } from './member-access';
import { hasModuleEntitlement, isTournamentOnlyWorkspace, type EntitlementOrg } from './module-entitlements';
import { hasCapability } from './roles';

export type PeopleMember = MemberAccessInput & { limited: boolean };

/** May this person open the People place? */
export function opensPeople(member: PeopleMember, org: EntitlementOrg): boolean {
  // Never a coach (ruling 2), whatever a stored override says: a coach's row is portal plumbing, not a seat to give it to.
  // A limited member is no longer refused here (Club seats Stage 3, ruling 2): their routes narrow to their levels' coaches.
  return member.role !== 'coach' && !isTournamentOnlyWorkspace(org) && canOpenModule(member, org, 'module_people');
}

/** May this person delete a saved file or a person? Saved files AND no level limit (Club seats Stage 3, ruling 2: a level
 *  head never deletes, even with Open saved files on; that stays with the owner and admins by default). */
export function deletesInPeople(member: PeopleMember, org: EntitlementOrg): boolean {
  return !member.limited && opensPeopleFiles(member, org);
}

/** May this person change People's club-wide settings (document types)? The owner and admins only (Club seats Stage 3, the
 *  build rule before a level head opens People: document types were editable by anyone with People). */
export function editsDocumentTypes(member: PeopleMember, org: EntitlementOrg): boolean {
  return (member.role === 'owner' || member.role === 'admin') && opensPeople(member, org);
}

/** May this person open a person's saved file? People AND the folded switch. */
export function opensPeopleFiles(member: PeopleMember, org: EntitlementOrg): boolean {
  return opensPeople(member, org)
    && hasModuleEntitlement(org, 'module_people')
    && hasCapability(member.role, member.capabilities, 'people_files');
}
