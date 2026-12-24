'use client';
/**
 * useAdminKitNav — the one reading of "where am I, and what may I open" that the kit rail, the kit
 * phone bar and the phone's "In <program>" row share (Admin Design Continuity slice 1). The pure
 * shapes live in `lib/admin-kit-nav.ts` and `./kit-tournament-groups.ts`; this binds them to the
 * signed-in person, the org, the tournament and the page, ONCE, so the navs cannot disagree.
 */
import { usePathname } from 'next/navigation';
import { helpOpenedFrom, isHelpPath } from '@/lib/help-door';
import { useOrg } from '@/lib/org-context';
import { useTournament } from '@/lib/tournament-context';
import { hasCapability, type Capability } from '@/lib/roles';
import { isStandaloneCoachOwner } from '@/lib/coach-billing-access';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-kind';
import { isTournamentOnlyWorkspace } from '@/lib/module-entitlements';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { canReadVenueLibrary } from '@/lib/venue-library';
import { holdsFieldsByGrant } from '@/lib/club-switches';
import { holderHandsTime } from '@/lib/club-schedule-gate';
import { isTournamentTier, orgSettingsOnTournamentSide } from '@/lib/billing-urls';
import { adminListsOrgPages } from '@/lib/premium-org-pages';
import { useCurrentOrgCoachAccess, coachDoorFor } from '@/lib/use-current-org-coach-access';
import { kitPrograms, kitOrgLinks, kitBillingLink, adminHelpHref, clubProgramOrder, clubTournamentsDoor, kitPortalDoors, personClubShape, personOnlyProgram, kitCalendarLink, kitSchedulesLink, kitPermitsLink, kitCommunicationsLink, kitSponsorshipsLink, kitPeopleLink, kitTournamentSponsorsLink, kitEventsLink, kitOrgPlace, litClubPlace, clubPlaceGroups, orgTabs, showsOrgBoard, isTournamentEventShell, isTournamentPhoneBarPath, tournamentSettingsTabs, canOpenPdfSettings, type KitLink, type PlaceTab } from '@/lib/admin-kit-nav';
import { deskTournamentGroups, kitTournamentGroups } from './kit-tournament-groups';
import type { TourGroup } from '../admin-nav-config';
import { briefPlaceCount, useClubBrief, useSitePhotos } from './club/ClubBriefProvider';
import { opensCommunications } from '@/lib/club-communications-place';
import { useCommunicationsFacts } from './useCommunicationsFacts';
import { opensSponsorships, opensTournamentSponsorList } from '@/lib/club-sponsorships-place';
import { opensPeople } from '@/lib/club-people-access';
import { gstHstShows, moneySetupHome } from '@/lib/money-setup';
import { opensEvents } from '@/lib/club-events-place';
import { tournamentWalled } from '@/lib/tournament-wall';

/**
 * The Organization links alone — what `useAdminKitNav` builds for the rail, without the rest of it. Organization's frame and
 * the `/org` door read this: they must not pay for the coach-access fetch and the program lists the full hook starts.
 */
export function useOrgLinks() {
  const { currentOrg, userRole, userCapabilities, limitedToTeamGroups, canOpen } = useOrg();
  const orgSlug = currentOrg?.slug ?? '';
  const base = `/${orgSlug}/admin`;
  const isCanceled = currentOrg?.subscriptionStatus === 'canceled';
  const canSeeMembers = Boolean(userRole)
    && (userRole === 'owner' || hasCapability(userRole!, userCapabilities, 'module_members'))
    && canOpen('module_members');
  // ⚠ A Tournament-plan organization has NO /admin/org at all (its layout redirects every page of it), and a Premium
  // Coaches Portal has none left (Settings in both workspaces, Session 3: its settings live in the portal, the old
  // addresses send it there) — so neither gets Organization rows, and no "Account" group can be drawn from them
  // (`adminListsOrgPages`, the one rule; a Premium workspace on free Club time keeps the club's Organization).
  const isTeamWorkspace = isTeamWorkspaceOrg(currentOrg);
  // `canReadVenueLibrary` for the signed-in person (trust close-out 2): the Permits & venues row (`usePermitsLink`).
  const readsLibrary = !!currentOrg && canReadVenueLibrary({ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups }, currentOrg);
  const orgLinks = currentOrg && !adminListsOrgPages(currentOrg) ? [] : kitOrgLinks({
    base,
    role: userRole,
    isCanceled,
    canSeeMembers,
    isTeamWorkspace,
    treasurerMoneyOnSettings: !!currentOrg && moneySetupHome(currentOrg) === 'settings' && gstHstShows(currentOrg),
  });
  return { orgSlug, base, isCanceled, isTeamWorkspace, orgLinks, canSeeMembers, readsLibrary };
}

/**
 * A Tournament-plan organization's Settings & access tabs for this person (navigation Phase 2 Part B, E3 + P1), or null on
 * every other plan, where those settings live in the club portal (P2). The sidebar's row and the header's place read it.
 */
export function useTournamentSettingsTabs(): PlaceTab[] | null {
  const { currentOrg, userRole, tournamentPayoutsTab } = useOrg();
  const { base, isCanceled, canSeeMembers } = useOrgLinks();
  if (!currentOrg || isCanceled || !orgSettingsOnTournamentSide(currentOrg)) return null;
  return tournamentSettingsTabs(base, {
    members: canSeeMembers,
    payouts: tournamentPayoutsTab,
    pdf: canOpenPdfSettings(userRole),
  });
}

/** The person's Organization tabs — the pinned bar's, Organization's frame's and the `/org` door's one list. */
export function useOrgTabs() {
  const { userRole } = useOrg();
  const { base, orgLinks, isTeamWorkspace } = useOrgLinks();
  const tabs = orgTabs({
    base,
    orgLinks,
    showsBoard: showsOrgBoard({ role: userRole, orgLinks, isTeamWorkspace }),
  });
  return { tabs, isTeamWorkspace };
}

/** The Permits & venues row (Club Tier 13c, C1; Club seats Stage 1) or null — the rail, the More sheet, the Overview's map and
 *  the bar's place all read this one answer. */
export function usePermitsLink() {
  const { currentOrg } = useOrg();
  const { base, isCanceled, readsLibrary } = useOrgLinks();
  return kitPermitsLink({
    base, readsLibrary, isCanceled,
    tournamentTier: isTournamentTier(currentOrg?.planId), hasVenueLibrary: hasOrgVenueLibrary(currentOrg?.planId),
  });
}

/** Communications' row (Club Communications Stage 1) or null — the rail, the More sheet and the bar's place read this one
 *  answer, which is the one the page's layout and its routes ask (`opensCommunications`). */
export function useCommunicationsLink() {
  const { currentOrg } = useOrg();
  const { base, isCanceled } = useOrgLinks();
  // The same facts every Communications button reads (a level lead included, Team Structure Stage 2b).
  const facts = useCommunicationsFacts();
  const opens = !!facts && opensCommunications(facts);
  return kitCommunicationsLink({ base, opens, isCanceled, tournamentTier: isTournamentTier(currentOrg?.planId) });
}

/** Sponsorships' row (Board Ready Stage 6) or null — the rail, the More sheet and the bar read this one answer, which is the
 *  one the place's layout and its routes ask (`opensSponsorships`). */
export function useSponsorshipsLink() {
  const { currentOrg, userRole, userCapabilities, limitedToTeamGroups } = useOrg();
  const { base, isCanceled } = useOrgLinks();
  const opens = !!currentOrg && !!userRole
    && opensSponsorships({ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups }, currentOrg);
  return kitSponsorshipsLink({ base, opens, isCanceled, tournamentTier: isTournamentTier(currentOrg?.planId) });
}

/** People's row (Board Ready Stage 3) or null — the rail, the More sheet and the bar read this one answer, which is the one
 *  the place's layout and its routes ask (`opensPeople`). */
export function usePeopleLink() {
  const { currentOrg, userRole, userCapabilities, limitedToTeamGroups } = useOrg();
  const { base, isCanceled } = useOrgLinks();
  const opens = !!currentOrg && !!userRole
    && opensPeople({ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups }, currentOrg);
  return kitPeopleLink({ base, opens, isCanceled, tournamentTier: isTournamentTier(currentOrg?.planId) });
}

/** A tournament-only organization's Sponsors row (Public tournament pages Part 3) or null: the short sidebar, the event's foot,
 *  the More sheet and a tournament's Sponsors section read this one answer, the rule the page's layout and its routes ask
 *  (`opensTournamentSponsorList`), with the server's tournament-ticks fact (`opensEveryTournament`). */
export function useTournamentSponsorsLink() {
  const { currentOrg, userRole, userCapabilities, opensEveryTournament } = useOrg();
  const { base, isCanceled } = useOrgLinks();
  const opens = !!currentOrg && !!userRole
    && opensTournamentSponsorList({ role: userRole, capabilities: userCapabilities, limitedToTournaments: !opensEveryTournament }, currentOrg);
  return kitTournamentSponsorsLink({ base, opens, isCanceled });
}

/** Events' row (Board Ready Stage 5) or null — the rail, the More sheet and the bar read this one answer, which is the one the
 *  place's layout and its routes ask (`opensEvents`). */
export function useEventsLink() {
  const { currentOrg, userRole, userCapabilities } = useOrg();
  const { base, isCanceled } = useOrgLinks();
  const opens = !!currentOrg && !!userRole
    && opensEvents({ role: userRole, capabilities: userCapabilities }, currentOrg);
  return kitEventsLink({ base, opens, isCanceled, tournamentTier: isTournamentTier(currentOrg?.planId) });
}

/**
 * `helpBack`: the recorded `?back=` of the page, passed only by the phone's bottom bar (the one reader of the phone flag on
 * Help), so no other caller re-renders when the query changes.
 */
export function useAdminKitNav({ helpBack = null }: { helpBack?: string | null } = {}) {
  const pathname = usePathname();
  const { currentOrg, userRole, userCapabilities, limitedToTeamGroups, canOpen } = useOrg();
  const { currentTournament } = useTournament();
  const { orgSlug, base, isCanceled, isTeamWorkspace, orgLinks } = useOrgLinks();

  // The role holds the capability AND the plan carries the module — `canOpen`, the ONE gate every
  // route asks (Club Stage 1, lib/member-access.ts), so the rail can never offer a door the server
  // refuses.
  const canUse = canOpen;
  // ⚖ The Public site ROW also opens for a News and Photos holder without the editor (Club Website Stage 3, 3E: the Photos tab
  // alone). Not a second gate: the brief says so exactly where the photo routes open (the server's `clubPhotoRoute`), so the
  // row is offered where the server answers. Only the rows read it; the club's shape keeps `canUse`.
  const club = useClubBrief();
  const opensSitePhotos = useSitePhotos();
  const rowOpens = (capability: Capability) => canUse(capability) || (capability === 'module_public_site' && opensSitePhotos);

  // ⚖ The plan-aware order (Club Tier Stage 1): what the club RUNS leads, what the plan merely
  // carries is the quiet "Also on your plan" group. Read from the morning brief's `shape`, which the
  // hub reads too — so the rail, the phone bar and the hub list the programs in one order.
  // ⚖ Ask 8 (Stage 13a): a person whose only program is house league sees it lead from day one — the one exception to
  // N10, decided here ONCE so the rail, the phone bar and the Overview cannot disagree.
  // ⚖ E4 + E15 (navigation Phase 1, owner 2026-11-09): a hosted Tournaments leaves the lead for the foot's door — except
  // for the tournament director, whose whole job it is (it stays their row, as house league does for a registrar).
  const runOrder = clubProgramOrder(personClubShape(club.shape, canUse));
  const order = clubTournamentsDoor(runOrder, personOnlyProgram(canUse) === 'tournaments');
  // Two lists: the Overview's program cards list everything the club RUNS, Tournaments included (the rulings moved it out
  // of the sidebar and the phone, never off the club's front page); the sidebar's places and the phone's fill read `navPrograms`.
  const programs = kitPrograms({ base, canUse: rowOpens, order: runOrder.lead });
  const navPrograms = kitPrograms({ base, canUse: rowOpens, order: order.lead });
  const alsoOnPlan = kitPrograms({ base, canUse: rowOpens, order: order.also });
  // The Overview's quiet "Tournaments: none yet" line. Tournaments is never in `alsoOnPlan` (the foot's door is its one place,
  // owner 2026-11-11), so the hub reads this instead: set only for a club that has not hosted one, and only if it can open it.
  const quietTournaments = kitPrograms({ base, canUse, order: runOrder.also.filter(key => key === 'tournaments') })[0] ?? null;
  // ⚖ D8 (Club Stage 1): "tournament-only" is a fact about the PLAN, never the person — the same
  // helper the hub, today's sidebar and the post-login resolver call, so a club's staff member is
  // not tournament-only here while being a club member there.
  const tournamentOnly = canUse('module_tournaments') && !!currentOrg && isTournamentOnlyWorkspace(currentOrg);
  // The club calendar (Club Tier 6b): under Overview in the rail, the More sheet's first row — one gate for both.
  // ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): the Fields and permits holder reads every program (`calendarPrograms`).
  const fieldsHolder = holdsFieldsByGrant({ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups });
  const calendarLink = kitCalendarLink({ base, canUse, isCanceled, tournamentTier: isTournamentTier(currentOrg?.planId), fieldsHolder });
  // The club scheduler (Club Tier 11a): directly under Calendar in both navs — one gate for both.
  const schedulesLink = kitSchedulesLink({
    base, canUse, isCanceled, role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups, planId: currentOrg?.planId,
    holderHandsTime: holderHandsTime({ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups }, currentOrg),
  });
  // Permits & venues (Club Tier 13c, C1; Club seats Stage 1): Where & when's third row, after Calendar and Schedules — one gate.
  const permitsLink = usePermitsLink();
  const communicationsLink = useCommunicationsLink();
  const sponsorshipsLink = useSponsorshipsLink();
  const peopleLink = usePeopleLink();
  const eventsLink = useEventsLink();
  const tournamentSponsorsLink = useTournamentSponsorsLink();
  const billingLink = kitBillingLink({ orgSlug, planId: currentOrg?.planId, accountKind: currentOrg?.accountKind, role: userRole, capabilities: userCapabilities });
  // The person's own Coaches Portal door — the rail's foot and the More sheet's "You" both show it.
  const coachAccess = useCurrentOrgCoachAccess(currentOrg?.slug, !isCanceled);
  const coachDoor = coachDoorFor(coachAccess, currentOrg?.slug,
    isStandaloneCoachOwner(currentOrg, userRole, userCapabilities));
  // The tournament's groups as this person sees them, every row's address resolved ONCE. Every row is an event page:
  // the club's Accounting book is not one (owner 2026-10-30 — a tournament admin manages payments on Teams).
  const groups = kitTournamentGroups({
    status: currentTournament?.status, role: userRole, planId: currentOrg?.planId, accountKind: currentOrg?.accountKind,
    sponsorsPage: !!tournamentSponsorsLink,
  });
  const withHrefs = (list: TourGroup[]) =>
    list.map(g => ({ ...g, items: g.items.map(i => ({ ...i, href: i.href ?? `${base}/tournaments/${i.key}` })) }));
  // The phone's More sheet list (it keeps the organization's screens as rows: no sidebar foot on a phone); the computer reads
  // `deskTournamentGroups`.
  const tournamentGroups = withHrefs(groups);

  // ⚖ 13i Session B: the club's places in their groups (Organization one place, its pages its tabs), built ONCE — the
  // sidebar and the More sheet read this list. None for a tournament-only organization (its flat Account list) or a
  // cancelled club. One club row is lit: the place you are in at any depth, none on Plan & billing's page (its foot row).
  // The board can be someone's only Organization tab (trust close-out 2 took staff's and a registrar's Venue library); a
  // Tournament-plan club has no /admin/org (its layout redirects), so it never holds the place open there.
  const orgShowsBoard = !isTournamentTier(currentOrg?.planId) && showsOrgBoard({ role: userRole, orgLinks, isTeamWorkspace });
  // ⚖ Club seats Stage 1 (asks 1, 2 and 11): the five headings, Calendar, Schedules and Permits & venues under Where & when.
  const orgPlace = kitOrgPlace({ base, orgLinks, tournamentOnly, showsBoard: orgShowsBoard });
  const placeSet = {
    calendar: calendarLink, schedules: schedulesLink, permits: permitsLink, organization: orgPlace,
    communications: communicationsLink, sponsorships: sponsorshipsLink, events: eventsLink, people: peopleLink,
  };
  const placeGroups = tournamentOnly || isCanceled ? [] : clubPlaceGroups<KitLink>({ ...placeSet, programs: navPrograms, alsoOnPlan });
  // ⚖ The Overview's map, "Around your club" (ask 13): every place this person can open, in the SAME groups (one call, so the
  // two never drift). It lists `programs` — what the club runs, a hosted Tournaments included (the rulings took it out of the
  // sidebar, never off the club's front page) — and leaves "Also on your plan" to the Overview's quiet rows, as today.
  const overviewGroups = tournamentOnly || isCanceled ? [] : clubPlaceGroups<KitLink>({ ...placeSet, programs, alsoOnPlan: [] });
  // ⚖ ONE WAITING COUNT PER PLACE (N9): the sidebar's rows, the More sheet's and the Overview map's. Permits & venues wears
  // "Outside the permit · N" (13c Session B, C3 = A); every other place its tabs' sum from the brief.
  const permitsCount = club.outside?.count ?? 0;
  const placeCount = (key: string): number => (key === 'permits' ? permitsCount : briefPlaceCount(club.brief, key));
  const litPlace = litClubPlace(pathname, base, billingLink);
  // The PHONE's flag (bar + More's You doors): every tournament address EXCEPT a club's Tournaments list, which wears the club's
  // bar (One app C1-C ask 5, owner 2026-12-19) — `isTournamentPhoneBarPath`. The computer reads `inEvent` below, unchanged.
  // ⚖ Help wears the bar of the place it was opened from (One app C1-C, P5, 2026-12-19): a guide opened from an event's page
  // (its recorded `?back=`, inside this organization's admin) wears the event's bar; any other guide reads its own address.
  const openedFrom = isHelpPath(pathname) ? helpOpenedFrom(helpBack, [base]) : null;
  // ⚖ Club seats Stage 4, ruling 13: someone the tournament wall stops (lib/tournament-wall.ts — the layout decides the page on the
  // server) keeps the CLUB's frame on a tournament address: no event sidebar, no event bar, no event name. The same rule, asked here.
  const walledFromTournaments = tournamentWalled({ role: userRole, capabilities: userCapabilities }, currentOrg);
  const onTournaments = isTournamentPhoneBarPath(openedFrom?.split(/[?#]/)[0] ?? pathname, base, { tournamentOnly });
  const tournamentBarShown = onTournaments && !walledFromTournaments;
  // ⚖ An organization's tournament screens (Settings & access and its tabs, Plan & billing) wear the ORGANIZATION's sidebar,
  // never the event's (navigation Phase 2 Part B; E3): `isTournamentOrgScreen`, the one list. The Tournaments LIST is the
  // exception in a club that has an event: it wears the event's (owner 2026-11-10, amending T1) — `isTournamentEventShell`.
  // ⚖ Owner 2026-11-11: a tournament-only organization's Settings & access and Plan & billing keep the event's sidebar too.
  const inEvent = !walledFromTournaments && isTournamentEventShell(pathname, base, { tournamentOnly, hasEvent: !!currentTournament });
  // The guide for where you are, in a new tab — the phone's More sheet foot (N7); on a desktop it is the account menu's
  // Help row (E16), which reads the same answer.
  const helpHref = adminHelpHref(pathname, base);
  // ⚖ THE OTHER PORTALS (E4, navigation Phase 1): one list, the rail's foot and the sheet's You read it.
  // The phone's list (navigation Phase 3 renamed the phone's bar, not the sheet's You doors).
  const portalDoors = kitPortalDoors({ base, onTournaments: tournamentBarShown, tournamentOnly, isCanceled, tournamentsDoor: order.door, canUse, coachDoor });
  // The computer's foot: in the event's shell (its pages, and the list in a club) the Club door; in the club, the Tournaments
  // door, which opens an event's Dashboard. An organization's other tournament screens wear the club's own foot. The phone's
  // More sheet keeps `portalDoors`.
  const deskPortalDoors = kitPortalDoors({ base, onTournaments: inEvent, tournamentOnly, isCanceled, tournamentsDoor: order.door, canUse, coachDoor });

  return {
    pathname,
    orgSlug,
    base,
    helpHref,
    isCanceled,
    canUse,
    programs,
    /** The sidebar's and the phone's programs: `programs` less a hosted Tournaments, which is a portal door (E4). */
    navPrograms,
    alsoOnPlan,
    quietTournaments,
    brief: club.brief,
    tournamentOnly,
    /** A one-team workspace (Organization's frame leaves its staff page as it was — Club Tier Stage 13i, Ask 9). */
    isTeamWorkspace,
    orgLinks,
    placeGroups,
    /** The Overview's map (ask 13): the same groups, with a hosted Tournaments and without "Also on your plan". */
    overviewGroups,
    /** A place's amber waiting count, wherever its row is drawn. */
    placeCount,
    litPlace,
    billingLink,
    calendarLink,
    permitsLink,
    /** The Permits row's amber count (13c Session B, C3 = A): "Outside the permit · N", the Overview card's own N. Owner and
     *  admin only — 0 for everyone else (the provider never asks for them). */
    permitsCount,
    schedulesLink,
    /** A tournament-only organization's Sponsors row (Part 3): the short sidebar, or the foot in the event's shell. */
    tournamentSponsorsLink,
    coachDoor,
    portalDoors,
    deskPortalDoors,
    tournamentGroups,
    /** The event's sidebar on a computer: its own pages, "Your notifications" last (Part B, T2). The phone keeps `tournamentGroups`. */
    deskTournamentGroups: withHrefs(deskTournamentGroups(groups)),
    // The phone bar's flag, with the tournament wall applied (Club seats Stage 4, ruling 13).
    onTournaments: tournamentBarShown,
    /** On one of the event's own pages: the event heads the sidebar and the strip names the page. */
    inEvent,
  };
}
