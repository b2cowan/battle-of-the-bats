'use client';
/**
 * THE HAND-OFF FROM A CLUB PLACE TO THE ADMIN'S PINNED BAR (Admin header bar Phase 2, option 4, owner 2026-11-07; plan
 * `docs/projects/active/ADMIN_HEADER_BAR_PLAN.md`).
 *
 * The bar (`AdminEventHeader`) is mounted ONCE by the shell, above every page; a place's frame (`PlaceFrame` with
 * `place`) is mounted by that place's layout, below it. The frame hands the bar its parts — the name, the way up, the
 * small line's words, the status chip, the switcher beside the name, the tab row — through this context, and the bar
 * draws them. One sticky element per screen, one height to publish (`--admin-header-h`).
 *
 * ⚠ NO FLASH OF THE WRONG NAME. The hand-off lands in a layout effect, so on a client navigation the bar is redrawn
 * before the browser paints; but the server's first paint has not heard from the frame at all. The bar therefore knows
 * the place from the ADDRESS first (`useClubPlaceAt`, which every frame asks too) and shows the frame's own placeholder,
 * and it takes a hand-off only for the place the address is in (`key`), so a frame on its way out can never name the
 * next screen.
 *
 * Two contexts, so the frames — which only hand off — never re-render when the bar's copy changes.
 */
import { createContext, useContext, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { usePathname } from 'next/navigation';
import type { HubTab } from '@/components/shared/HubTabBar';
import { useOrg } from '@/lib/org-context';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { isTournamentTier } from '@/lib/billing-urls';
import { canOpenClubSchedules } from '@/lib/club-schedule-gate';
import { holdsFieldsByGrant } from '@/lib/club-switches';
import { canOpenCalendar, clubPlaceAt, type ClubPlaceAt, type PlaceTab } from '@/lib/admin-kit-nav';
import { useHouseLeagueAccess } from '@/components/admin/kit/useHouseLeagueSeasons';
import { useEventsSignups, usePermitsSetup, useSitePhotos } from '@/components/admin/kit/club/ClubBriefProvider';
import { peopleSetupShows } from '@/lib/place-setup';
import { useCommunicationsLink, useEventsLink, usePeopleLink, useSponsorshipsLink, useOrgTabs, usePermitsLink, useTournamentSettingsTabs } from '@/components/admin/kit/useAdminKitNav';
import { mayKeepTrophyCase } from '@/lib/club-trophies-rules';

/** What the address says (`ClubPlaceAt`: key, title, way up, facts, tabs, lit tab, label) plus the live parts only a frame has.
 *  Both of the admin's headers draw it (`useAdminPlace`): the phone bar and, above 900px, the top strip. */
export type AdminBarPlace = Omit<ClubPlaceAt, 'tabs'> & {
  /** The place's status chip, last on the small line (a season's "Registration open"). */
  chip?: ReactNode;
  /** Beside the name: the control that switches it (a season's chevron). */
  switcher?: ReactNode;
  tabs: readonly HubTab<string>[];
};

/**
 * THE ONE QUESTION, ASKED THE SAME WAY BY THE BAR AND EVERY FRAME: which place is this address in, which tab, and may this
 * person open it? Every gate is built here, once (`ClubPlaceAccess`), so a frame and the bar can never read two answers.
 */
/** `at`: the header's own question while a tapped screen is on its way (One app C2-A) — a page's frame never passes it, so the
 *  page under the cover keeps its place. */
export function useClubPlaceAt(at?: string): ClubPlaceAt | null {
  const here = usePathname();
  const pathname = at ?? here;
  const { currentOrg, userRole, userCapabilities, canOpen, clubHasPayouts, limitedToTeamGroups } = useOrg();
  const seasonAccess = useHouseLeagueAccess(null);
  const { tabs: orgTabs, isTeamWorkspace } = useOrgTabs();
  const permitsLink = usePermitsLink();
  const communicationsLink = useCommunicationsLink();
  const sponsorshipsLink = useSponsorshipsLink();
  const eventsLink = useEventsLink();
  const peopleLink = usePeopleLink();
  // The Public site's Photos tab (Club Website Stage 3, 3E): the brief carries its count exactly where the routes open it.
  const opensSitePhotos = useSitePhotos();
  // Events' Sign-ups tab (Board Ready Stage 7 Session 3, ruling 1): the brief says the club has a camp or clinic.
  const eventsSignups = useEventsSignups();
  // Permits & venues' Setup tab (Club seats Stage 2C, ruling 9): the brief provider's own read says the club holds a permit.
  const permitsSetup = usePermitsSetup();
  // A Tournament plan's Settings & access tabs (navigation Phase 2 Part B, E3 + P1): the sidebar's row reads the same list.
  const tournamentSettingsTabs = useTournamentSettingsTabs();
  // A cancelled account has one page and no place (`AdminChrome`'s `suspended`): its bar names the organization and its strip
  // draws no place, so nothing but the page itself can supply the `<h1>`. Answering null keeps Plan & billing's paper title.
  if (!currentOrg || currentOrg.subscriptionStatus === 'canceled') return null;
  return clubPlaceAt(pathname, `/${currentOrg.slug}/admin`, {
    canUse: canOpen,
    seasonAccess,
    // A one-team workspace keeps its staff page as it was (13i Ask 9): Organization is no place there.
    orgTabs: isTeamWorkspace ? null : orgTabs,
    runsRepTeams: hasModuleEntitlement(currentOrg, 'module_rep_teams'),
    limitedToLevels: limitedToTeamGroups,
    hasPayouts: clubHasPayouts,
    // The Families layout's own gate (`canOpenFamilies`): the module AND never a member limited to some team groups.
    opensFamilies: canOpen('module_families') && !limitedToTeamGroups,
    // The rail row's own gate (`kitPermitsLink`, Club Tier 13c), so the bar names Permits exactly where the sidebar lists it.
    opensPermits: !!permitsLink,
    // Communications' row's own gate (Club Communications Stage 1), so the bar names it exactly where the sidebar lists it.
    opensCommunications: !!communicationsLink,
    // Sponsorships' row's own gate (Board Ready Stage 6), so the bar names it exactly where the sidebar lists it.
    opensSponsorships: !!sponsorshipsLink,
    // Events' row's own gate (Board Ready Stage 5), so the bar names it exactly where the sidebar lists it.
    opensEvents: !!eventsLink,
    eventsSignups,
    // People's row's own gate (Board Ready Stage 3), so the bar names it exactly where the sidebar lists it.
    opensPeople: !!peopleLink,
    // Each place's own Setup tab (Club seats Stage 2C): the seats its settings had on Settings, as today (ask 3).
    peopleSetup: peopleSetupShows(userRole),
    permitsSetup,
    // Phase 3 (round 5): each named screen's OWN refusal rule, so the header never names a screen over its refusal (Q5).
    // Calendar: the API's `calendarPrograms` (a program the reader opens) on a club-side plan.
    opensCalendar: canOpenCalendar({
      canUse: canOpen, tournamentTier: isTournamentTier(currentOrg.planId),
      fieldsHolder: holdsFieldsByGrant({ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups }), // ⚖ Club seats Stage 3, ruling 13
    }),
    opensSchedules: canOpenClubSchedules({ planId: currentOrg.planId, role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups }),
    opensPublicSite: canOpen('module_public_site'),
    opensSitePhotos,
    // Stage 8: the trophy route's own door (owner or club admin, and the site on the plan).
    opensTrophyCase: mayKeepTrophyCase({ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups, opensSite: canOpen('module_public_site') }),
    opensBilling: userRole === 'owner',
    tournamentSettingsTabs,
  });
}

/** What a record page knows once its data arrives: its name, and the live parts the address could not know. */
export type NamedPlaceParts = Pick<AdminBarPlace, 'title'> & Partial<Pick<AdminBarPlace, 'back' | 'facts' | 'detail' | 'chip' | 'tabs'>>;

/**
 * A NAMED SCREEN'S HAND-OFF (Phase 3, round 5): a record page (a schedule, a team's History, one past season, a club
 * schedule, a child) hands over its live name, facts and chip; a fixed-name screen (the Public site) hands over only its chip.
 * The address already named it with a placeholder and its way back (`clubPlaceAt`). Nothing while the page loads (`parts`
 * null), and nothing where the address names no place (someone the page refuses keeps the club's name, Q5).
 */
export function useHandNamedPlace(parts: NamedPlaceParts | null) {
  const at = useClubPlaceAt();
  useHandBarPlace(at && parts ? { ...at, ...parts } : null);
}

/** Does the header name THIS page (a place's tab, or one of Phase 3's named screens)? Then the page drops its paper title. */
export function useNamedInBar(): boolean {
  return useClubPlaceAt() !== null;
}

/** A place's tabs with a mark (a waiting count) on the ones that carry one; a tab with no mark is passed through. */
export function markTabs(tabs: readonly PlaceTab[], markFor: (id: string) => ReactNode): HubTab<string>[] {
  return tabs.map(t => {
    const mark = markFor(t.id);
    return mark ? { ...t, mark } : t;
  });
}

const HandedPlace = createContext<AdminBarPlace | null>(null);
const HandPlace = createContext<Dispatch<SetStateAction<AdminBarPlace | null>> | null>(null);

export function AdminBarPlaceProvider({ children }: { children: ReactNode }) {
  const [place, setPlace] = useState<AdminBarPlace | null>(null);
  return (
    <HandPlace.Provider value={setPlace}>
      <HandedPlace.Provider value={place}>{children}</HandedPlace.Provider>
    </HandPlace.Provider>
  );
}

/** The bar's read: what the place on screen handed it, if anything. */
export function useHandedBarPlace(): AdminBarPlace | null {
  return useContext(HandedPlace);
}

/** A place frame's hand-off: on every render (the frame's live parts change with its data), withdrawn on unmount — and
 *  only if the bar still holds THIS frame's place, so a frame leaving in a later commit can never wipe its successor's. */
export function useHandBarPlace(place: AdminBarPlace | null) {
  const hand = useContext(HandPlace);
  const mine = useRef(place?.key ?? null);
  // Null hands nothing (a record page still loading): the bar keeps the address's placeholder.
  useLayoutEffect(() => { if (!place) return; mine.current = place.key; hand?.(place); });
  useLayoutEffect(() => () => hand?.(held => (held?.key === mine.current ? null : held)), [hand]);
}
