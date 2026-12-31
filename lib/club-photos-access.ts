/**
 * WHO OPENS THE CLUB'S PHOTOS, AND WHO RECORDS AN ANSWER (Club Website Stage 3, Session 3E; Q5, /legal S2, S1). Pure predicates:
 * the routes (lib/club-photos-route.ts), the club's brief and the navigation read the same answer, so a door is never offered
 * that the server refuses. The photo switch is the server's own question (`clubPhotosOn`, an env var the browser never sees):
 * the brief carries a Photos count only when it is on, and the navigation reads that.
 *
 *  · Opens Photos: "News and Photos" (`news_photos`: on by default for owners and admins; a club may give it to anyone) on a plan
 *    that carries the public site (S1, no new module key).
 *  · Records a family's written answer or change: an owner or an admin who opens Photos — never the holder alone, so the person
 *    who chooses a photo can't also unlock it (/legal S2).
 *
 * No `server-only` import: the navigation and the Photos screens read it in the browser.
 */
import { hasCapability } from './roles';
import { hasModuleEntitlement, type EntitlementOrg } from './module-entitlements';
import type { OrgRole } from './types';

export type PhotoMember = { role: OrgRole; capabilities: Record<string, boolean> | null };

export const opensClubPhotos = (member: PhotoMember, org: EntitlementOrg): boolean =>
  hasCapability(member.role, member.capabilities, 'news_photos') && hasModuleEntitlement(org, 'module_public_site');

/** The role half: a camp's staff open Events, not Photos, and only these of them record a Yes (owner 2026-12-30). */
export const recordsPhotoYes = (role: OrgRole): boolean => role === 'owner' || role === 'admin';

export const recordsPhotoAnswers = (member: PhotoMember, org: EntitlementOrg): boolean =>
  recordsPhotoYes(member.role) && opensClubPhotos(member, org);
