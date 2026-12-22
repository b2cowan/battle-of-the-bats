import 'server-only';
import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, type AuthContextWithRole } from './api-auth';
import { deletesInPeople, editsDocumentTypes, opensPeople, opensPeopleFiles } from './club-people-access';
import { peopleScopeOf, type PeopleScope } from './club-people-scope';
import { PEOPLE_WORDS as W } from './club-people-words';

/**
 * PEOPLE — THE GATE EVERY ROUTE ASKS (Board Ready Stage 3, ruling 2). The place's layout asks the same pure answer
 * (`opensPeople`), so a hidden row never decides anything a route would not. `files` says whether this person may also open
 * saved files (Session 2 reads it). Every route sets `requireOrgSlug` (the J3-012 fail-closed rule for every admin route).
 */
export interface PeopleGate {
  ctx: AuthContextWithRole;
  files: boolean;
  /**
   * Club seats Stage 3, ruling 2: `null` = every person; otherwise a member limited to some levels, who reads ONLY these
   * people (`peopleScopeOf`). Every route narrows a list by it, answers a person or document outside it as gone (404), and
   * refuses a club-wide write (import, merge, settings, document types, roles) while it is set.
   */
  scope: PeopleScope | null;
  /** Deleting a file or a person (`deletesInPeople`): saved files AND no level limit. */
  deletes: boolean;
  /** Document types (`editsDocumentTypes`): the owner and admins only. */
  editsTypes: boolean;
}

export async function requirePeople(req: Request): Promise<PeopleGate | { failure: Response }> {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { failure: unauthorized() };
  const member = { role: ctx.role, capabilities: ctx.capabilities, limited: !!ctx.repGroupIds };
  if (!opensPeople(member, ctx.org)) {
    return { failure: NextResponse.json({ error: W.say.noPlace, code: 'no_place' }, { status: 403 }) };
  }
  // A failed scope read throws into the route's error answer (fails closed: never "every person").
  const scope = await peopleScopeOf(ctx);
  return {
    ctx, files: opensPeopleFiles(member, ctx.org), scope,
    deletes: deletesInPeople(member, ctx.org), editsTypes: editsDocumentTypes(member, ctx.org),
  };
}

/** A person or document outside a level head's scope reads as gone (404), never "not yours": they must not learn it exists. */
export const outOfScope = () => NextResponse.json({ error: W.say.gone, code: 'gone' }, { status: 404 });

/** A club-wide People write a level head never makes (import, merge, settings, roles, adding a person), and the document types
 *  only the owner and admins change. Plain words that stay true for a member who DOES hold People ("You don’t have access to
 *  People" would not be). */
export const scopedRefusal = () => NextResponse.json({ error: W.settings.ownerAdmin, code: 'no_place' }, { status: 403 });

export const refused = (error: string, status = 400, code: string | null = null) =>
  NextResponse.json({ error, ...(code ? { code } : {}) }, { status });

/** A write's refusal, in the place's words (lib/club-people-words.ts). */
export function refuseCode(o: { status: number; code: string }) {
  const say: Record<string, string> = {
    no_email: W.add.needEmail, bad_email: W.add.badEmail, no_name: W.add.needName, no_role: W.add.needRole,
    role_taken: W.add.roleTaken, gone: W.say.gone, joined: W.say.gone, changed: W.duplicates.changed, both_sign_in: W.duplicates.bothSignIn,
    no_place_choice: W.say.placeGone, not_changeable: W.say.roleEnded,
    // A person under 18 (mig 670).
    has_account: W.person.hasAccount, from_a_seat: W.person.fromSeat, has_joined: W.person.hasJoined, email_taken: W.person.emailTaken,
    person_changed: W.person.changedMeanwhile, under_18: W.person.changedMeanwhile,
    // Document types (Session 2).
    type_no_name: W.types.needName, bad_lasts: W.types.badLasts, type_taken: W.types.taken, retired: W.types.isRetired,
    type_gone: W.types.gone,
    // A person's documents (Session 2).
    bad_received: W.docs.badReceived, bad_expires: W.docs.badExpires, expires_before: W.docs.expiresBefore,
    no_files: W.docs.deleteNeedsFiles, file_big: W.docs.fileOver, file_type: W.docs.fileType, doc_gone: W.docs.docGone,
    // Settings, and deleting a person (Session 2).
    bad_setting: W.settings.saveFailed, unrecorded: W.person.deleteUnrecorded,
  };
  return refused(say[o.code] ?? W.add.saveFailed, o.status, o.code);
}
