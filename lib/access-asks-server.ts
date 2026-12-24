import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { hasCapability } from './roles';
import { GROUP_UNSCOPED_ROLES, capabilitiesForLimited, isLimitedToLevels } from './member-access';
import { notify } from './notify';
import { orgOwnerUserIds } from './notify-recipients';
import {
  ACCESS_ASK_WORDS as W, ASKS_PER_DAY, ASK_AGAIN_DAYS, DAY_MS, accessAskHref, accessLabel, askState, isAskableAccess,
  type AskState, type AskableAccess,
} from './access-asks';
import type { EntitlementOrg } from './module-entitlements';
import type { OrgRole } from './types';

/**
 * ASK FOR ACCESS — the server half (⚖ Club seats Stage 4, rulings 1 to 4; legal MUSTs 1 to 7). The rules and the words are
 * lib/access-asks.ts. `org_access_asks` (mig 675) is server-only: this module is the only reader and writer.
 *
 *   WHO MAY ASK    `askState` = 'askable' for the member as the gates read them (the route refuses everything else).
 *   WHO IS TOLD    the owners and everyone who manages members (`memberManagerUserIds`), never the asker. Bell only.
 *   WHO SEES IT    the same people, on their Overview card and The board's Manage window. The asker sees only their own
 *                  button's state. No other list of asks exists.
 *   WHEN IT ENDS   given (the member route, `answerAsksFor`, in the same step as the change: the asker gets one notice);
 *                  Leave it (`leaveAsk`: hidden at once, the row kept only for the 7-day rule, then swept); the member removed
 *                  (`deleteAsksOf`); their account closed (mig 675's cascade + `delete-at-close`); the club deleted (cascade).
 *                  Every reader ALSO requires an active member the wall still applies to, and cleans what fails it.
 *   THE NOTICES    are DELETED, never filed under All, whenever their ask ends (/legal 2026-12-23, change 4: a note naming a
 *                  colleague gets the ask's clock). A re-ask after 7 days replaces the old ones.
 */

export const ACCESS_ASKED = 'access_asked' as const;
export const ACCESS_GIVEN = 'access_given' as const;

type MemberRow = { id: string; user_id: string; role: OrgRole; capabilities: Record<string, boolean> | null; display_name: string | null; limited_to_levels: boolean | null };
export type AskMember = MemberRow & { limited: boolean };

/** Active members of one club, with their level limit as the gates read it. A failed read of the levels counts as limited
 *  (fail closed: less access — a barred switch reads Off — never more). `strict`: a failed read THROWS instead — for the
 *  clean-ups that END an ask on what they read, where "limited" would wrongly delete a live ask (review 2026-12-23). */
async function activeMembers(orgId: string, userIds?: readonly string[], opts: { strict?: boolean } = {}): Promise<AskMember[]> {
  let q = supabaseAdmin.from('organization_members').select('id, user_id, role, capabilities, display_name, limited_to_levels')
    .eq('organization_id', orgId).eq('status', 'active');
  if (userIds) q = q.in('user_id', [...userIds]);
  const { data, error } = await q;
  if (error) throw error;
  const rows = (data ?? []) as MemberRow[];
  const narrowable = rows.filter(r => !GROUP_UNSCOPED_ROLES.includes(r.role) && r.role !== 'coach');
  const counts = new Map<string, number>();
  let scopesFailed = false;
  if (narrowable.length) {
    const { data: scopes, error: sErr } = await supabaseAdmin.from('org_member_rep_group_scopes').select('member_id')
      .in('member_id', narrowable.map(r => r.id));
    if (sErr) { if (opts.strict) throw sErr; scopesFailed = true; }
    for (const s of scopes ?? []) counts.set(s.member_id as string, (counts.get(s.member_id as string) ?? 0) + 1);
  }
  return rows.map(r => ({
    ...r,
    limited: GROUP_UNSCOPED_ROLES.includes(r.role) || r.role === 'coach'
      ? false
      : scopesFailed || isLimitedToLevels(r.limited_to_levels, counts.get(r.id) ?? 0),
  }));
}

const managesMembers = (m: { role: OrgRole; capabilities: Record<string, boolean> | null; limited: boolean }) =>
  m.role === 'owner' || hasCapability(m.role, m.limited ? capabilitiesForLimited(m.capabilities) : m.capabilities, 'manage_members');

/**
 * ⚖ WHO MANAGES MEMBERS (ruling 2; the 12-19 member-access ruling): the owners, and every active member whose role gives
 * `manage_members` unless switched off, or who was granted it — never a member limited to some teams (the gates read it Off
 * for them). Suspended and invited members are never in it. Throws on a failed read.
 */
export async function memberManagerUserIds(orgId: string): Promise<string[]> {
  const members = await activeMembers(orgId);
  return [...new Set(members.filter(managesMembers).map(m => m.user_id))];
}

/** May this viewer answer asks (see the card, open the line in Manage, press Leave it)? The owner, or whoever manages members. */
export function answersAsks(viewer: { role: OrgRole; capabilities: Record<string, boolean> | null; limited: boolean }): boolean {
  return managesMembers(viewer);
}

/** The asker as the ask route reads them: from the signed-in context (capabilities already read through the level limit). */
export type Asker = { userId: string; role: OrgRole; capabilities: Record<string, boolean> | null; limited: boolean };

type AskRow = { org_id: string; asked_by: string; access: string; asked_at: string; left_at: string | null };

async function askRow(orgId: string, userId: string, access: AskableAccess): Promise<AskRow | null> {
  const { data, error } = await supabaseAdmin.from('org_access_asks').select('org_id, asked_by, access, asked_at, left_at')
    .eq('org_id', orgId).eq('asked_by', userId).eq('access', access).maybeSingle<AskRow>();
  if (error) throw error;
  return data ?? null;
}

/** Delete the bell notices of one asker's asks (one switch, or all of them). Never throws: a notice left over clears on read. */
async function deleteNotices(orgId: string, askerUserId: string, access?: AskableAccess): Promise<void> {
  try {
    let q = supabaseAdmin.from('notifications').delete().eq('org_id', orgId).eq('event_type', ACCESS_ASKED)
      .eq('metadata->>askerUserId', askerUserId);
    if (access) q = q.eq('metadata->>access', access);
    const { error } = await q;
    if (error) throw error;
  } catch (e) {
    console.error('[access-asks] the ask’s notices could not be deleted (they clear on read):', e);
  }
}

/** Leave it's remnants older than 7 days go (legal MUST 5: kept only for the 7-day rule). Never throws. */
async function sweepLeft(orgId: string): Promise<void> {
  const cutoff = new Date(Date.now() - ASK_AGAIN_DAYS * DAY_MS).toISOString();
  const { error } = await supabaseAdmin.from('org_access_asks').delete().eq('org_id', orgId).not('left_at', 'is', null).lte('asked_at', cutoff);
  if (error) console.error('[access-asks] the sweep failed (it runs again on the next read):', error);
}

export type MyAsk = { state: AskState; askedAt: string | null; waiting: boolean };

/** The wall's button, for the person reading it: can they ask, and their own last ask (never anyone else's). */
export async function readMyAsk(org: EntitlementOrg & { id: string }, asker: Asker, access: AskableAccess): Promise<MyAsk> {
  const state = askState({ role: asker.role, capabilities: asker.capabilities, limited: asker.limited }, org, access);
  if (state !== 'askable') return { state, askedAt: null, waiting: false };
  const row = await askRow(org.id, asker.userId, access);
  return { state, askedAt: row?.asked_at ?? null, waiting: !!row && !row.left_at };
}

export type AskResult =
  | { ok: true; askedAt: string }
  | { ok: false; status: number; code: 'not_askable' | 'held' | 'asked_recently' | 'too_many'; askedAt?: string | null; waiting?: boolean };

/**
 * THE ASK (ruling 1; legal MUSTs 3 and 6). Refuses anything but an askable wall; 5 asks a day per person across all walls;
 * the 7-day rule per person and switch, as Ask for time's (insert, else update only where the last ask is 7 days old).
 * Tells the owners and member managers by bell; a failed bell never fails the ask.
 */
export async function askForAccess(org: EntitlementOrg & { id: string; slug: string }, asker: Asker, access: AskableAccess): Promise<AskResult> {
  const state = askState({ role: asker.role, capabilities: asker.capabilities, limited: asker.limited }, org, access);
  if (state === 'held') return { ok: false, status: 409, code: 'held' };
  if (state !== 'askable') return { ok: false, status: 403, code: 'not_askable' };

  await sweepLeft(org.id);
  const now = Date.now();
  const askedAt = new Date(now).toISOString();
  const cutoff = new Date(now - ASK_AGAIN_DAYS * DAY_MS).toISOString();

  const { count, error: cErr } = await supabaseAdmin.from('org_access_asks').select('access', { count: 'exact', head: true })
    .eq('asked_by', asker.userId).gt('asked_at', new Date(now - DAY_MS).toISOString());
  if (cErr) throw cErr;
  if ((count ?? 0) >= ASKS_PER_DAY) return { ok: false, status: 429, code: 'too_many' };

  const { error: insErr } = await supabaseAdmin.from('org_access_asks')
    .insert({ org_id: org.id, asked_by: asker.userId, access, asked_at: askedAt });
  if (insErr) {
    if (insErr.code !== '23505') throw insErr;
    const { data, error } = await supabaseAdmin.from('org_access_asks').update({ asked_at: askedAt, left_at: null })
      .eq('org_id', org.id).eq('asked_by', asker.userId).eq('access', access).lte('asked_at', cutoff).select('asked_at');
    if (error) throw error;
    if (!data?.length) {
      const row = await askRow(org.id, asker.userId, access);
      return { ok: false, status: 409, code: 'asked_recently', askedAt: row?.asked_at ?? null, waiting: !!row && !row.left_at };
    }
  }

  try {
    const [members, owners] = await Promise.all([activeMembers(org.id), orgOwnerUserIds(org.id)]);
    const me = members.find(m => m.user_id === asker.userId);
    const told = [...new Set([...owners, ...members.filter(managesMembers).map(m => m.user_id)])].filter(id => id !== asker.userId);
    const name = me?.display_name?.trim() || null;
    // Never an empty list (notify() would reach every member), and never a notice with no one named in it.
    if (told.length && me && name) {
      await deleteNotices(org.id, asker.userId, access);
      const label = accessLabel(access);
      await notify({
        orgId: org.id, eventType: ACCESS_ASKED, userIds: told, excludeUserIds: [asker.userId],
        title: W.bell.title(name, label), body: W.bell.body(name, label),
        link: accessAskHref(`/${org.slug}/admin`, me.id, access),
        metadata: { askerUserId: asker.userId, access, askedAt },
      });
    }
  } catch (e) {
    console.error('[access-asks] the bell failed (the ask stands, the card shows it):', e);
  }
  return { ok: true, askedAt };
}

export type OpenAsk = { memberId: string; userId: string; name: string; access: AskableAccess; label: string; askedAt: string };

/**
 * THE OPEN ASKS, for someone who answers them (the Overview card, The board's Manage window). Never the viewer's own. An ask
 * whose asker is no longer an active member, or whose wall no longer applies to them (given by another path, or now closed on
 * purpose), is deleted here with its notices, so a stale one never shows. Empty for anyone who doesn't answer asks.
 */
export async function readOpenAsks(
  org: EntitlementOrg & { id: string },
  viewer: { userId: string; role: OrgRole; capabilities: Record<string, boolean> | null; limited: boolean },
): Promise<OpenAsk[]> {
  if (!answersAsks(viewer)) return [];
  await sweepLeft(org.id);
  const { data, error } = await supabaseAdmin.from('org_access_asks').select('org_id, asked_by, access, asked_at, left_at')
    .eq('org_id', org.id).is('left_at', null).order('asked_at');
  if (error) throw error;
  const rows = (data ?? []) as AskRow[];
  if (!rows.length) return [];
  const members = new Map((await activeMembers(org.id, [...new Set(rows.map(r => r.asked_by))], { strict: true })).map(m => [m.user_id, m]));
  const open: OpenAsk[] = [];
  for (const r of rows) {
    if (!isAskableAccess(r.access)) continue;
    const m = members.get(r.asked_by);
    if (!m || askState(m, org, r.access) !== 'askable') {
      await endAsk(org.id, r.asked_by, r.access);
      continue;
    }
    if (r.asked_by === viewer.userId) continue;
    open.push({ memberId: m.id, userId: m.user_id, name: m.display_name?.trim() || 'A member', access: r.access, label: accessLabel(r.access), askedAt: r.asked_at });
  }
  return open;
}

/** An ask ends: its row and its notices go. */
async function endAsk(orgId: string, userId: string, access: AskableAccess): Promise<void> {
  const { error } = await supabaseAdmin.from('org_access_asks').delete().eq('org_id', orgId).eq('asked_by', userId).eq('access', access);
  if (error) console.error('[access-asks] an ended ask could not be deleted:', error);
  await deleteNotices(orgId, userId, access);
}

/**
 * ANSWERED ON THE SERVER (ruling 4): called by the member route after an access, role or limit change has landed, in the same
 * request. Every ask of this member that they now hold is ended and the member gets ONE notice per page given (never who gave
 * it). An ask that can no longer be given (now limited, a role without the row) ends quietly. Never throws: the change stands.
 */
export async function answerAsksFor(org: EntitlementOrg & { id: string; slug: string }, userId: string): Promise<void> {
  try {
    const { data, error } = await supabaseAdmin.from('org_access_asks').select('org_id, asked_by, access, asked_at, left_at')
      .eq('org_id', org.id).eq('asked_by', userId);
    if (error) throw error;
    const rows = (data ?? []) as AskRow[];
    if (!rows.length) return;
    const [member] = await activeMembers(org.id, [userId], { strict: true });
    for (const r of rows) {
      if (!isAskableAccess(r.access)) continue;
      const state = member ? askState(member, org, r.access) : 'closed';
      if (state === 'askable') continue;
      await endAsk(org.id, userId, r.access);
      if (state === 'held' && !r.left_at && member) {
        const label = accessLabel(r.access);
        await notify({
          orgId: org.id, eventType: ACCESS_GIVEN, userIds: [userId],
          title: W.given.title(label), body: W.given.body(label),
          link: `/${org.slug}/admin`, metadata: { access: r.access },
        }).catch(e => console.error('[access-asks] the "you can open it now" notice failed:', e));
      }
    }
  } catch (e) {
    console.error('[access-asks] answering the member’s asks failed (the change stands; the card cleans it on read):', e);
  }
}

/** LEAVE IT (ruling 4): the ask stops showing for everyone and every notice goes; nobody is told. The row stays only for the
 *  7-day rule. False when nothing was waiting (answered or left a moment ago). */
export async function leaveAsk(orgId: string, memberId: string, access: AskableAccess, viewerUserId: string): Promise<boolean> {
  const { data: m, error: mErr } = await supabaseAdmin.from('organization_members').select('user_id')
    .eq('organization_id', orgId).eq('id', memberId).maybeSingle<{ user_id: string }>();
  if (mErr) throw mErr;
  // Nobody answers their own ask (they never see it), so nobody leaves it either.
  if (!m || m.user_id === viewerUserId) return false;
  const { data, error } = await supabaseAdmin.from('org_access_asks').update({ left_at: new Date().toISOString() })
    .eq('org_id', orgId).eq('asked_by', m.user_id).eq('access', access).is('left_at', null).select('access');
  if (error) throw error;
  await deleteNotices(orgId, m.user_id, access);
  return !!data?.length;
}

/** REMOVE MEMBER / LEAVE THE CLUB: every ask of theirs and its notices go (legal MUST 5). Never throws. */
export async function deleteAsksOf(orgId: string, userId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('org_access_asks').delete().eq('org_id', orgId).eq('asked_by', userId);
  if (error) console.error('[access-asks] a removed member’s asks could not be deleted:', error);
  await deleteNotices(orgId, userId);
}

/** ACCOUNT CLOSE: the notices that name this person, in every club (the asks themselves go by `delete-at-close`). */
export async function deleteAskNoticesNaming(userId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('notifications').delete().eq('event_type', ACCESS_ASKED).eq('metadata->>askerUserId', userId);
  if (error) throw error;
}

/** Whether one notice's ask still waits (the Needs-attention resolver): the row is there, not left, and the same ask. */
export async function waitingAsks(keys: readonly { orgId: string; userId: string; access: string; askedAt: string | null }[]): Promise<Set<string>> {
  const out = new Set<string>();
  const users = [...new Set(keys.map(k => k.userId))];
  if (!users.length) return out;
  const { data, error } = await supabaseAdmin.from('org_access_asks').select('org_id, asked_by, access, asked_at, left_at')
    .in('asked_by', users).is('left_at', null);
  if (error) throw error;
  const rows = (data ?? []) as AskRow[];
  for (const k of keys) {
    const r = rows.find(x => x.org_id === k.orgId && x.asked_by === k.userId && x.access === k.access);
    if (r && k.askedAt && Date.parse(r.asked_at) === Date.parse(k.askedAt)) out.add(`${k.orgId}|${k.userId}|${k.access}|${k.askedAt}`);
  }
  return out;
}
