/**
 * WHO BUILDS THE CLUB'S SCHEDULES — one rule (Club Tier Stage 11; Ask 6), read by the server's gate
 * (`resolveScheduler`, which says each refusal in its own words) and by every door to the screens: the Schedules row,
 * a permit's "Hand out this time in a schedule", the club calendar's From link. A door decided anywhere else is a
 * door that can open onto a refusal.
 *
 *   · the plan carries `club_scheduler` (League Plus and both Club bands — the Facts doc);
 *   · an owner or an admin, or a member who holds the Fields and permits switch (`looksAfterFields`).
 *
 * ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): the Fields and permits switch makes its holder a schedule builder —
 *   Schedules (reads included), handing out time, the "asked for time" notices. Never a league admin, a league registrar,
 *   a coach or a member limited to some levels (`looksAfterFields`). Pass `capabilities` (and, on a client, `limited`).
 *
 * A door that STARTS a schedule also needs rep teams to hand time to (`module_rep_teams`, which each caller reads from
 * its own access); the server asks that of a write only, so a reader without rep teams can still open what exists.
 * Client-safe: no server imports.
 */
import { hasPlanFeature } from './plan-features';
import { holdsFieldsByGrant, looksAfterFields } from './club-switches';
import { canOpenModule } from './member-access';
import { hasModuleEntitlement, type EntitlementOrg } from './module-entitlements';
import type { OrgPlan, OrgRole } from './types';

/** The plan carries the scheduler — the one test a coach's side asks (a coach is never a builder). */
export const clubSchedulerOn = (planId: OrgPlan | null | undefined): boolean => !!planId && hasPlanFeature(planId, 'club_scheduler');

/** Who is asking: the role and the capabilities the caller holds (the server's carry the level bar; a client passes `limited`). */
export type ScheduleMember = {
  role: string | null | undefined;
  capabilities?: Record<string, boolean> | null;
  limited?: boolean;
};

/** The members who build the club's schedules: owner, admin, and the Fields and permits holder. */
export const isScheduleBuilder = (m: ScheduleMember): boolean =>
  looksAfterFields({ role: m.role, capabilities: m.capabilities ?? null, limited: m.limited });

/** The plan and the member, together — what every door to the schedules asks. */
export const canOpenClubSchedules = (p: { planId: OrgPlan | null | undefined } & ScheduleMember): boolean =>
  clubSchedulerOn(p.planId) && isScheduleBuilder(p);

/**
 * May this schedule builder hand time to REP TEAMS? The plan carries them, and the member opens Rep Teams or holds Fields and
 * permits by grant (who opens every program the plan carries: ruling 13 below). Asked with `isScheduleBuilder`, never instead of
 * it: the server's `resolveScheduler` and the Overview's "Teams ask for field time" card read this one answer.
 */
export const handsTeamsTime = (m: { role: OrgRole; capabilities: Record<string, boolean> | null }, org: EntitlementOrg): boolean =>
  hasModuleEntitlement(org, 'module_rep_teams') && (canOpenModule(m, org, 'module_rep_teams') || holdsFieldsByGrant(m));

/**
 * ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): the Fields and permits holder BY GRANT opens every program the plan
 * carries (as owner and admin do), so "something to hand time to" — rep teams or house league — is the PLAN's answer for them,
 * not their own program keys (a holder with the switch and nothing else would otherwise see a Schedules row that refuses).
 * Owner and admin are decided by their own keys exactly as before. The server's `resolveScheduler` reads the same.
 */
export const holderHandsTime = (m: ScheduleMember, org: EntitlementOrg | null | undefined): boolean =>
  !!org && holdsFieldsByGrant({ role: m.role, capabilities: m.capabilities ?? null, limited: m.limited })
  && (hasModuleEntitlement(org, 'module_rep_teams') || hasModuleEntitlement(org, 'module_house_league'));
