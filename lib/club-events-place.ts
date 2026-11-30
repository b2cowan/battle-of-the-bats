/**
 * WHO OPENS EVENTS (Board Ready Stage 5, Part 1). PURE and client-safe: the sidebar row, the bar, the place's server layout and
 * every events route ask this same answer, so a hidden row never decides anything a route would not.
 *
 * Rulings: round 1 ask 1 (owner 2026-11-24) — its own place in Programs; the owner, admins and the registrar open it, and a club
 * can give it to anyone else, as it can Sponsorships; Part 1 ask 11 (2026-11-27) — the league admin is in by default too. The
 * access is `module_events`, paired with the plan's entitlement (League Plus and both Club bands) like every area, and held on
 * production by lib/events-open.ts (through `canOpenModule` → `hasModuleEntitlement` → `planCarriesModule`).
 *
 * ⚠ A member limited to some rep team groups IS given it when their access holds it — unlike Sponsorships, Families and
 * Communications, which refuse a limited member because each holds people's contact details or the club's money. An event
 * holds neither (a name, a day, a venue, a few lines), and the league admin and the registrar, who hold it by default, can
 * carry a team limit: a refusal here would have made every save of such a member's access refuse (build-time call
 * 2026-11-27, said to the owner). A tournament-only organization has no club side.
 * ⚠ Part 3 Session 3B (2026-11-29): Who's coming puts the sign-ups' contact names and emails here, so "an event holds
 * neither" no longer holds. Left as built (a house league registration's contacts already reach a team-limited registrar)
 * and put to /legal and the owner at the close; health answers are walled apart (`readsEventHealth`).
 */
import { canOpenModule, type MemberAccessInput } from './member-access';
import { isTournamentOnlyWorkspace, type EntitlementOrg } from './module-entitlements';

/** May this person open the Events place (its list, each event, and adding a venue from the event window)? */
export function opensEvents(member: MemberAccessInput, org: EntitlementOrg): boolean {
  return !isTournamentOnlyWorkspace(org) && canOpenModule(member, org, 'module_events');
}

/**
 * May this person read an event sign-up's HEALTH answers (Part 3 Session 3B; ruling 5, /legal MUST-FIX)? Only someone who
 * opens Events AND Registrations (house league's read, the shipped "opens Registrations"), because the published Data Terms
 * §12 say a club's health answers are readable only by the people who can open its registrations. Everyone else who opens
 * Events reads "A health answer. People who open Registrations can read it."
 */
export function readsEventHealth(member: MemberAccessInput, org: EntitlementOrg): boolean {
  return opensEvents(member, org) && canOpenModule(member, org, 'module_house_league');
}
