import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { getOrganizationByIdForServer } from './server-organizations';
import { orgOwnerUserIds } from './notify-recipients';
import { canRefundEventOnline, canRefundLeagueOnline, canRefundOnline } from './online-payment-access';
import { opensSponsorships } from './club-sponsorships-place';
import { GROUP_UNSCOPED_ROLES, isLimitedToLevels } from './member-access';
import type { Organization, OrgRole } from './types';

/**
 * WHO IS TOLD ABOUT MONEY ON A PATH: ONE RULE (Online payments, one standard, Stage 1, C6; owner ruling N1 2026-12-11).
 *
 *   The people who can refund that path's money, plus the club's owners.
 *
 *   · Tournaments: whoever runs tournaments (`canRefundOnline`). House league: the registration desk (`canRefundLeagueOnline`).
 *     Both tell EXACTLY who they told before this helper (an owner already holds both), so nothing changed for them.
 *   · Club events: whoever opens Events (`canRefundEventOnline`: by default owner, admin, league admin, registrar, and anyone the
 *     club gives Events). Before N1 an event's money notices went to the owners alone; this is the one widening.
 *   · Sponsorships: whoever opens Sponsorships, a team-group limit honoured (unchanged).
 *   · The treasurer is never added for refunding (cannot refund, owner ruling 2026-10-26); the treasurer still hears that Stripe
 *     needs something (the Payouts card's own rule, A1, not this one).
 *
 * Not this rule, by design: who ANSWERS a dispute (`disputeAnswerer`, the owners, the lead emailed); and a tournament's
 * "Payment received", which tells every active member with staff scoped to their tournaments (`notify()` with no userIds),
 * as a hand-recorded payment does: N1 kept tournaments as they were.
 *
 * Every money notice on every path asks this helper; none keeps its own list. The Data Terms (§12, "An event's sign-ups") and
 * the Privacy Policy name the events group: a change here is a change to what they promise (`/legal`).
 */
export type MoneyPath = 'tournament_team' | 'league_signup' | 'event' | 'sponsorship';

type MemberRow = { id: string; user_id: string | null; role: OrgRole; capabilities: Record<string, boolean> | null; limited_to_levels: boolean | null };

export async function moneyNoticePeople(org: Organization, path: MoneyPath): Promise<string[]> {
  try {
    return await readMoneyNoticePeople(org, path);
  } catch (e) {
    // A club event's notice is never lost to a failed read of the member list: the owners, then (their read failing too) the caller's
    // own catch. The other paths keep throwing as they did before this helper.
    if (path !== 'event') throw e;
    console.error('[money-notice-people] the events group could not be read; telling the owners:', org.id, e instanceof Error ? e.message : String(e));
    return orgOwnerUserIds(org.id);
  }
}

async function readMoneyNoticePeople(org: Organization, path: MoneyPath): Promise<string[]> {
  const { data, error } = await supabaseAdmin.from('organization_members').select('id, user_id, role, capabilities, limited_to_levels')
    .eq('organization_id', org.id).eq('status', 'active'); // ⚠ organization_id: this table predates the org_id convention
  if (error) throw error;
  const rows = ((data ?? []) as MemberRow[]).filter((m): m is MemberRow & { user_id: string } => !!m.user_id);
  let refunds: (m: MemberRow) => boolean;
  if (path === 'sponsorship') {
    const { data: scoped, error: scopedErr } = rows.length
      ? await supabaseAdmin.from('org_member_rep_group_scopes').select('member_id').in('member_id', rows.map(m => m.id))
      : { data: [] as { member_id: string }[], error: null };
    const limited = new Set(((scoped ?? []) as { member_id: string }[]).map(x => x.member_id));
    // A failed read of the team-group limits fails CLOSED (owner ruling 2026-11-27): only the roles a group never limits hear it
    // this time, never everyone as "not limited". It does not throw: this runs while a sponsor's card payment lands.
    const isLimited = (m: MemberRow) => !GROUP_UNSCOPED_ROLES.includes(m.role)
      && (!!scopedErr || isLimitedToLevels(m.limited_to_levels, limited.has(m.id) ? 1 : 0));
    refunds = m => opensSponsorships({ role: m.role, capabilities: m.capabilities, limited: isLimited(m) }, org);
  } else {
    const can = path === 'tournament_team' ? canRefundOnline : path === 'league_signup' ? canRefundLeagueOnline : canRefundEventOnline;
    refunds = m => can(m, org);
  }
  return [...new Set(rows.filter(m => m.role === 'owner' || refunds(m)).map(m => m.user_id as string))];
}

/** A club event's money notices: the events group (owners included), read from the club's id. */
export async function eventMoneyPeople(orgId: string): Promise<string[]> {
  try {
    const org = await getOrganizationByIdForServer(orgId);
    if (org) return await moneyNoticePeople(org, 'event');
    // The club can't be read whole (its plan facts): the owners, never nobody.
    return await orgOwnerUserIds(orgId);
  } catch (e) {
    // Neither list could be read. This never fails what the notice follows (a withdraw request already made, a family's email still to
    // go, a "told once" mark already set): every caller treats an empty list as "no one to tell" and skips the bell.
    console.error('[money-notice-people] no one could be found to tell about an event payment:', orgId, e instanceof Error ? e.message : String(e));
    return [];
  }
}

/**
 * A TEAM's event-money notice (Board Ready Stage 5 Part 5 Session 3 part 4, carried item C5; §668 call 9): the events group above,
 * narrowed to the people who can answer that team. A member limited to some levels hears only its levels' teams (an ungrouped team
 * reaches no limited member), the same rule the answer press keeps (`teamInLevels`). Fails CLOSED: a failed read of the limits
 * leaves only the roles a level never limits (the owners among them), never everyone.
 */
export async function eventTeamMoneyPeople(orgId: string, teamGroupId: string | null): Promise<string[]> {
  const userIds = await eventMoneyPeople(orgId);
  if (!userIds.length) return userIds;
  try {
    const { data, error } = await supabaseAdmin.from('organization_members').select('id, user_id, role, limited_to_levels')
      .eq('organization_id', orgId).eq('status', 'active').in('user_id', userIds); // ⚠ organization_id (predates org_id)
    if (error) throw error;
    const rows = (data ?? []) as { id: string; user_id: string; role: OrgRole; limited_to_levels: boolean | null }[];
    const narrowable = rows.filter(m => !GROUP_UNSCOPED_ROLES.includes(m.role));
    const groups = new Map<string, Set<string>>();
    if (narrowable.length) {
      const { data: scoped, error: sErr } = await supabaseAdmin.from('org_member_rep_group_scopes').select('member_id, group_id')
        .in('member_id', narrowable.map(m => m.id));
      if (sErr) throw sErr;
      for (const r of (scoped ?? []) as { member_id: string; group_id: string }[]) {
        groups.set(r.member_id, (groups.get(r.member_id) ?? new Set<string>()).add(r.group_id));
      }
    }
    const hears = new Set(rows.filter(m => {
      if (GROUP_UNSCOPED_ROLES.includes(m.role)) return true;
      const g = groups.get(m.id);
      if (!isLimitedToLevels(m.limited_to_levels, g?.size ?? 0)) return true;
      return !!teamGroupId && !!g?.has(teamGroupId);
    }).map(m => m.user_id));
    return userIds.filter(u => hears.has(u));
  } catch (e) {
    console.error('[money-notice-people] the level limits could not be read; telling the owners:', orgId, e instanceof Error ? e.message : String(e));
    try { return await orgOwnerUserIds(orgId); } catch { return []; }
  }
}

/**
 * Where an event's money notice opens (D5): the sign-up it is about (the event page opens its window from `signup=`), else the
 * event, else the Events list. Staff side only.
 */
export function eventNoticeHref(orgSlug: string, eventId: string | null | undefined, signupId?: string | null): string {
  if (!eventId) return `/${orgSlug}/admin/events`;
  return signupId ? `/${orgSlug}/admin/events/${eventId}?signup=${signupId}` : `/${orgSlug}/admin/events/${eventId}`;
}
/** The same for a camp or clinic (Board Ready Stage 7 Session 4): its sign-up on the Sign-ups list, else its page, else the list. */
export function campNoticeHref(orgSlug: string, eventId: string | null | undefined, signupId?: string | null): string {
  if (!eventId) return `/${orgSlug}/admin/events`;
  return signupId ? `/${orgSlug}/admin/events/sign-ups?camp=${eventId}&signup=${signupId}` : `/${orgSlug}/admin/events/${eventId}`;
}
