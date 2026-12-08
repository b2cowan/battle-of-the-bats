import { hasModuleEntitlement } from './module-entitlements';
import { isOrgBillingSuspended } from './org-billing-access';
import { isTeamWorkspaceOrg } from './team-workspace-kind';
import type { Capability } from './roles';
import type { Organization } from './types';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ONE RULE FOR A CLUB'S PUBLIC PAGES (Club Tier Stage 4a; Ask 5 ruled 2026-10-19).
 *
 * The one question every public club page and route asks BEFORE it renders: does the club exist, is it not cancelled,
 * is its site on (`organizations.is_public`, the owner's switch), and does its plan carry what this page shows? Before
 * 4a only the home and the league pages asked it; the team page, the tryout pages, the sign-up form and its submit, the
 * team calendar and the archives each asked part of it or none (F06, F07).
 *
 * Pure, so the rule is unit-tested; the server door (`requirePublicClubPage` / `resolvePublicClub`) is
 * `lib/public-club-page.ts`. ⚠ Tournament pages never ask it — the site switch does not gate them
 * (BUSINESS_DECISIONS 2026-07-22), and a guard keeps it that way.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** Which kind of club page is asking. `teams` covers the team page, its calendar and every tryout address. */
export type PublicClubPage = 'home' | 'teams' | 'league' | 'tournaments' | 'archives' | 'about' | 'sponsorship' | 'events' | 'news'
  | 'trophies';

/**
 * What each page needs the plan to carry. The home needs nothing beyond the switch: a tournament-only org without the
 * public-site module keeps its basic home (the home itself picks its layout from the plan). The Tournaments page (Stage
 * 4f) and an archive page (a sealed tournament) need the tournaments module, which every plan carries.
 */
const PAGE_MODULE: Record<PublicClubPage, Capability | null> = {
  home: null,
  teams: 'module_rep_teams',
  league: 'module_house_league',
  tournaments: 'module_tournaments',
  archives: 'module_tournaments',
  // The About page (Stage 4c-1) is the public site's own page: a plan without the module has no editor to fill it.
  about: 'module_public_site',
  // A business's sponsorship link (Board Ready Stage 6 Part 2): the plan's Sponsorships, never the public site's switch —
  // it is a bearer link to one deal's offer and invoice, like a pay link, not a page of the club's site.
  sponsorship: 'module_sponsorships',
  // A club event's own page (Board Ready Stage 5 Part 3): the plan's Events, which carries the release hold
  // (planCarriesModule, lib/events-open.ts), so a held or unbought Events is the club's page-not-found.
  events: 'module_events',
  // The club's News page and a post's page (Club Website Stage 4, N20): News rides the public site, no key of its own.
  news: 'module_public_site',
  // The club's trophy case (Club Website Stage 8, 8C-1; T1): a page of the public site, behind the same rule as About.
  trophies: 'module_public_site',
};

export type PublicClubAccessOrg = Pick<Organization,
  'isPublic' | 'subscriptionStatus' | 'planId' | 'enabledAddons' | 'accountKind'>;

/**
 * Is the club's public site open at all: the owner's switch on, and the club not cancelled. `past_due` stays open (the
 * billing rail's rule, `isOrgBillingSuspended`).
 */
export function isPublicClubSiteOpen(org: Pick<Organization, 'isPublic' | 'subscriptionStatus'>): boolean {
  return org.isPublic !== false && !isOrgBillingSuspended(org);
}

/**
 * `no-club` — no such club. `site-closed` — the switch is off or the club is cancelled. `not-in-plan` — the site is
 * open but the plan does not carry this page. `null` — render.
 */
export type PublicClubRefusal = 'no-club' | 'site-closed' | 'not-in-plan';

/**
 * What `/{org}/teams` is (Club Tier Stage 4b-2a, Ask 9A). For a club whose plan carries a public site AND rep teams it is
 * the club's Teams page (which then asks the one rule like any club page — a closed site is the refusal). For any other
 * org (a tournament-only org, a League-plan club, a standalone coaches-portal team) it stays the shortcut it was: it
 * forwards into the running tournament's teams, because printed tournament links and QR codes carry that address, and
 * with none running it is the club's "not found" (lib/club-shortcut.ts). The Teams tab asks this too, so the tab and the
 * page cannot disagree.
 */
export function clubTeamsAddress(org: PublicClubAccessOrg): 'teams-page' | 'shortcut' {
  if (isTeamWorkspaceOrg(org)) return 'shortcut';
  return hasModuleEntitlement(org, 'module_public_site') && hasModuleEntitlement(org, 'module_rep_teams')
    ? 'teams-page'
    : 'shortcut';
}

/**
 * What `/{org}/news` is (Club Website Stage 4, N4 and N20). For an org whose plan carries a public site it is the club's
 * News page, always (never a forward to a tournament by its "running" mark). For any other org (a tournament-only org, a
 * standalone coaches-portal team) it stays the shortcut it was, because printed tournament links and QR codes carry it.
 */
export function clubNewsAddress(org: PublicClubAccessOrg): 'news-page' | 'shortcut' {
  if (isTeamWorkspaceOrg(org)) return 'shortcut';
  return hasModuleEntitlement(org, 'module_public_site') ? 'news-page' : 'shortcut';
}

export function publicClubRefusal(org: PublicClubAccessOrg | null, page: PublicClubPage): PublicClubRefusal | null {
  if (!org) return 'no-club';
  // A sponsorship link answers to the club being cancelled only: the site's own switch never stops an invoice reaching its
  // business (the link is not a page of the site; it carries no site chrome of its own).
  if (page === 'sponsorship' ? isOrgBillingSuspended(org) : !isPublicClubSiteOpen(org)) return 'site-closed';
  // A standalone Coaches-Portal team (the `team` plan) carries its rep team PER TEAM (team_entitlements), never through
  // the plan's modules — its team page and feed stay up, and the schedule on them is gated per team downstream
  // (getPublicTeamSchedule → isFamilyLayerEnabled), exactly as before 4a.
  if (page === 'teams' && isTeamWorkspaceOrg(org)) return null;
  const needs = PAGE_MODULE[page];
  if (needs && !hasModuleEntitlement(org, needs)) return 'not-in-plan';
  return null;
}
