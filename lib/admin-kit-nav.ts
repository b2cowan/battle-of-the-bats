/**
 * lib/admin-kit-nav.ts — THE CLUB'S NAVIGATION, ONCE, for the admin's kit frame (Admin Design
 * Continuity slice 1). The desktop rail (`AdminKitRail`), the phone bar and its More menu
 * (`AdminKitBottomNav`) and each place's tab row (Club Tier Stage 13i: `repTeamsTabs`, `teamTabs`, `seasonTabs`, `orgTabs`)
 * all read the programs, their pages and the Organization links from here, so they cannot tell different
 * stories — the coaches portal learned that with its two navs (`coach-nav-groups.test.ts`), and
 * `tests/unit/admin-kit-nav.test.ts` pins the same thing here.
 *
 * ⚠ WHAT IS DRAWN, AND WHAT IS NOT YET. Built to the ratified Club Stage 1 specimens 3–4 (club hub
 * v8): one rail that is always populated, Overview pinned at the top — and, since Club Tier Stage 13i
 * (2026-11-06), places only: a place's pages are its tab row, never rows under it (`clubPlaceGroups`).
 * Club Stage 1's screens session added the three things the foundation held for it: the PLAN-AWARE ORDER (`clubProgramOrder`, fed through `kitPrograms`' `order`, with the quiet
 * "Also on your plan" group), the AUDIT LOG row (its page works again, A04), and the per-program
 * waiting counts (the morning brief's, `useClubBrief`). ONE drawn row is still held: NOTIFICATIONS —
 * the org path redirects to account settings, whose club card lacks the club's programs (specimen 12
 * is not built yet), and a door to a page that does not do its job is the "404 wearing a politer
 * face" the portal forbids.
 *
 * ⚠ EVERY GATE IS THE OLD FRAME'S GATE. Each row carries exactly the condition the old console rail,
 * phone bar and org hub applied (the rail and bar were deleted in Admin Design Continuity Part B,
 * 2026-09-29; this file is now the only statement of those gates) — a restyle must not widen or
 * narrow who sees a door.
 * The ROWS are the drawing's, which is a different thing: ruling B12 gives Budget, Budget vs. Actual,
 * Payment requests and two Rep teams pages a rail row where today they are only tiles
 * on their program's first screen. Each of those pages checks the same capability as its program,
 * and the tiles show to everyone who can open it — so the rows reach the same people, sooner
 * (/review, slice 1). A page that asks MORE than its program before it gets a row gets that
 * condition on its row too.
 */
import {
  Users, DollarSign, Contact, Globe, CalendarDays, CalendarClock, Trophy, Building2, IdCard, CreditCard, Settings,
  FileText, ScrollText, ChartGantt, FileCheck, Shield, Users2, Mail, Handshake, PartyPopper, UserCheck,
  type LucideIcon,
} from 'lucide-react';
import type { Capability } from '@/lib/roles';
import type { OrgPlan } from '@/lib/types';
import type { TournamentPhase } from './tournament-phase';
import { canOpenClubSchedules } from './club-schedule-gate';
import { getBillingHref } from './billing-urls';
import { hasBillingAccess } from './roles';
import { membersLabelFor } from './member-access';
import type { OrgRole } from './types';
import { PLAN_BILLING_TITLE } from './plan-billing-title';
import { seasonPageHref, seasonPagesFor, type SeasonPageKey } from './house-league-season';
import type { HouseLeagueAccess } from './house-league-access';
import { LEAGUE_TIME_WORDS } from './league-time';
import { WEB_ADDRESS_WORDS } from './web-address-words';
import { BRING_IN_PAGE_TITLE, SHARED_LIBRARY_TITLE } from './rep-teams-titles';

export type AdminProgramKey =
  | 'rep-teams'
  | 'accounting'
  | 'families'
  | 'public-site'
  | 'house-league'
  | 'tournaments';

/**
 * One door. `exact` = lit only on its own path (a program's index), else on any sub-path; `also` =
 * the drill-ins that live under a different path but belong to this door (a team page is inside
 * Teams, a ledger inside Ledgers), so the rail never goes dark on a page it can reach.
 */
export type KitLink = {
  key: string; label: string; href: string; exact?: boolean; also?: readonly string[];
  /** Drawn on the phone More menu's rows; the rail's indented page rows carry none (as drawn). */
  icon?: LucideIcon;
};

export type KitProgram = {
  key: AdminProgramKey;
  label: string;
  icon: LucideIcon;
  /** The program's first screen — where its rail row, its phone tab and its More row go. */
  href: string;
  /** Its pages, in the order its tab row lists them (13i: never rows in the sidebar). The first IS `href`. */
  pages: KitLink[];
};

/**
 * Every program key, in the drawn club's order — the order a caller gets when it passes none (the
 * frame always passes `clubProgramOrder`'s, below), and the list `activeKitSection` recognises.
 * Nothing here should grow a second ordering rule: "what the club runs" is `clubProgramOrder`.
 */
export const INTERIM_PROGRAM_ORDER: readonly AdminProgramKey[] = [
  'rep-teams',
  'accounting',
  'families',
  'public-site',
  'house-league',
  'tournaments',
];

/** Is this key a program's (rather than Organization's, or a page's)? */
export function isAdminProgramKey(key: string): key is AdminProgramKey {
  return (INTERIM_PROGRAM_ORDER as readonly string[]).includes(key);
}

/** The role capability + plan module each program needs (the same pair the hub tile checks). */
export const PROGRAM_CAPABILITY: Record<AdminProgramKey, Capability> = {
  'rep-teams': 'module_rep_teams',
  accounting: 'module_accounting',
  families: 'module_families',
  'public-site': 'module_public_site',
  'house-league': 'module_house_league',
  tournaments: 'module_tournaments',
};

function programDef(key: AdminProgramKey, base: string): Omit<KitProgram, 'key'> {
  switch (key) {
    case 'rep-teams': {
      const r = `${base}/rep-teams`;
      return {
        // Sentence case, like every other nav label (Ask A4, 2026-10-17; `check:spelling` holds it).
        label: 'Rep teams', icon: Users, href: r,
        pages: [
          // Exact: a team is a place of its own (13i A3), with its own tab row — Teams is not lit inside it.
          { key: 'rt-teams', label: 'Teams', href: r, exact: true },
          // ⚖ Cost allocation and Payment requests MOVED to Accounting (Club Tier Stage 3a, Ask 2): the
          // treasurer's program holds the treasurer's work, and their old addresses forward there.
          // ⚖ FIVE TABS (Club seats Stage 5B, asks 3 and 4, owner 2026-12-30). Assistant coaches went: a coach's invite is answered
          // on its team's Coaches page, a "Waiting on you" band on Teams leads there, and the old address opens Teams. Bring in a
          // coach's team is a page one level down now ("← Teams"), opened from Add a team. The switches are Setup's, always last.
          { key: 'rt-docs', label: 'Document templates', href: `${r}/documents` },
          { key: 'rt-shared-library', label: SHARED_LIBRARY_TITLE, href: `${r}/shared-library` },
          { key: 'rt-past', label: 'Past seasons', href: `${r}/past` },
          { key: 'rt-setup', label: 'Setup', href: `${r}/setup` },
        ],
      };
    }
    case 'accounting': {
      // ⚖ ONE PAGE WITH TABS (Club Tier Stage 3a, Ask 2 option B, owner 2026-09-30 — the rule 13i gave every place).
      // Overview · Budget · Teams · Ledger · Bank · Allocations · Payment requests · Budget vs. Actual: the tab row on the
      // page is how a treasurer moves between them. The tabs' own list is `accountingTabs` below.
      const a = `${base}/accounting`;
      return { label: 'Accounting', icon: DollarSign, href: a, pages: [] };
    }
    case 'families': {
      // ⚖ ONE ROW THAT NEVER OPENS (Club Tier Stage 5b, Ask 14 — the 2026-09-30 rule that made Accounting one page): the
      // family list and the duplicate queue are two views of the club's people, so Families is one page with three tabs
      // (`familiesTabs` below). The row lists no pages and carries the Duplicates tab's waiting count.
      return { label: 'Families', icon: Contact, href: `${base}/families`, pages: [] };
    }
    case 'public-site': {
      // ⚖ One row that never opens (Club Website Stage 3, 3E: Site editor · Photos became the page's tab row, the way Families
      // has Duplicates — `publicSiteTabs` below). It carries the Photos tab's waiting count (the club brief's `clubPhotos`).
      return { label: 'Public site', icon: Globe, href: `${base}/public-site`, pages: [] };
    }
    case 'house-league': {
      const h = `${base}/house-league`;
      // ⚠ NO "Past seasons" ROW. Today's rail links `/house-league/past`, and there is no such page —
      // it 404s (found by `admin-kit-nav.test.ts`'s dead-door check, 2026-09-25). A restyle does not
      // carry a dead door forward; the legacy link is written down as a defect, not fixed here.
      return {
        label: 'House league', icon: CalendarDays, href: h,
        // No `also` (Stage 13 fix-now 8): a season is a place of its own (13i A4), its tab row lights its page. There is
        // no page at /house-league/seasons itself.
        pages: [{ key: 'hl-seasons', label: 'House league', href: h, exact: true }],
      };
    }
    case 'tournaments': {
      const t = `${base}/tournaments`;
      return { label: 'Tournaments', icon: Trophy, href: t, pages: [] };
    }
  }
}

/**
 * What the club RUNS — the two facts the plan alone cannot answer (Club Tier Stage 1). A plan can
 * carry house league and tournaments without the club running either; the hub, the rail and the
 * phone bar all put what it runs first, so they read the same two facts (`useClubBrief`).
 */
export type ClubShape = { runsHouseLeague: boolean; hostsTournaments: boolean };

/**
 * ⚖ THE PLAN-AWARE ORDER (Club Tier Stage 1, ratified specimens 1, 3 and 4): the programs the club
 * runs lead, most central first, and tournaments come last — a rep club is not a tournament club.
 * House league and tournaments stay OUT of the lead until the club has one; until then they are the
 * quiet "Also on your plan" group (one line each on the hub, one quiet row each in the rail — never
 * a tile, never a banner; this replaces the "first tournament setup" banner, G01).
 *
 * The order comes from the plan and the club's own records, never from the member's permissions
 * (A01, ruling D8): `kitPrograms` filters each list by what the person can open afterwards.
 */
const LEAD_ORDER: readonly AdminProgramKey[] = [
  'rep-teams', 'house-league', 'accounting', 'families', 'public-site', 'tournaments',
];

export function clubProgramOrder(shape: ClubShape): { lead: AdminProgramKey[]; also: AdminProgramKey[] } {
  const isRun = (key: AdminProgramKey) =>
    key === 'house-league' ? shape.runsHouseLeague : key === 'tournaments' ? shape.hostsTournaments : true;
  return {
    lead: LEAD_ORDER.filter(isRun),
    also: LEAD_ORDER.filter(key => !isRun(key)),
  };
}

/**
 * ⚖ THE ONE EXCEPTION TO N10 (Club Tier Stage 13a, Ask 8 = A, owner 2026-11-06): for a person whose ONLY program is house
 * league — the league admin and the registrar by default, decided by what they can OPEN, never by the role's name — house
 * league counts as run for the nav's shape, so it leads the rail and takes the phone bar's third slot before the club has a
 * season. It is their whole job; "Also on your plan" or the More sheet hid it on a brand-new club (F-L1-2, F-R1-3). Everyone
 * who can open anything else (the owner, an admin, the treasurer) keeps the club's own shape, unchanged. The club's shape
 * itself (`useClubBrief().shape`) stays a fact about the ORG: the Members role guide reads it as one.
 */
export function personClubShape(shape: ClubShape, canUse: (capability: Capability) => boolean): ClubShape {
  const only = personOnlyProgram(canUse);
  if (only === 'house-league' && !shape.runsHouseLeague) return { ...shape, runsHouseLeague: true };
  // ⚖ E15 (navigation Phase 1, owner 2026-11-09): the tournament director is house league's twin — Tournaments is their
  // whole job, so it counts as hosted from day one and stays a row (and a phone-bar slot) rather than a foot door.
  if (only === 'tournaments' && !shape.hostsTournaments) return { ...shape, hostsTournaments: true };
  return shape;
}

/** The one program this person can open, or null when they can open none or several — decided by what they can OPEN,
 *  never by the role's name (Ask 8, E15). */
export function personOnlyProgram(canUse: (capability: Capability) => boolean): AdminProgramKey | null {
  const opens = LEAD_ORDER.filter(key => canUse(PROGRAM_CAPABILITY[key]));
  return opens.length === 1 ? opens[0] : null;
}

/**
 * ⚖ E4 (navigation Phase 1, owner 2026-11-09): Tournaments is a PORTAL door, not a place — a row that swaps the whole
 * sidebar sits in the sidebar's foot (and the phone's More → You), beside the Coaches Portal. So once the club hosts a
 * tournament it leaves the lead (the Programs group AND the phone bar's and tiles' fill, N10) and `door` is true. Two
 * keeps it where it was: the tournament director (`tournamentsIsRow`, E15 — it leads as a row, as house league does for a
 * registrar).
 * ⚖ ONE PLACE, BEFORE AND AFTER THE FIRST TOURNAMENT (owner 2026-11-11, amending E4): the door is there whether or not the
 * club has hosted anything. It used to wait in the middle of the rail as "Also on your plan" until the first tournament, then
 * jump to the foot — the nav changed under the person for no reason they could see, and they went to the same place. A
 * club with none yet reaches the tournaments list (create one) through the same door; the Overview keeps its quiet
 * "Tournaments: none yet · Run a tournament" line (`quietTournaments` in the nav hook).
 */
export function clubTournamentsDoor(
  order: { lead: AdminProgramKey[]; also: AdminProgramKey[] },
  tournamentsIsRow: boolean,
): { lead: AdminProgramKey[]; also: AdminProgramKey[]; door: boolean } {
  if (tournamentsIsRow) return { ...order, door: false };
  return {
    lead: order.lead.filter(key => key !== 'tournaments'),
    also: order.also.filter(key => key !== 'tournaments'),
    door: true,
  };
}

/**
 * ⚖ THE OTHER PORTALS (N4, navigation Phase 1, E4): the doors the sidebar's foot and the phone's More → You list, in one
 * order — Club · Tournaments · Coaches Portal — less the portal you are in. Club: inside a club's tournament (it replaced the
 * "Club overview" row). Tournaments: in the club, once it hosts one (`clubTournamentsDoor`; never the director's, whose row
 * it is) and only for someone who can open it. A tournament-only organization has no club to go back to; a cancelled club
 * has no rail or bar at all. The Coaches Portal door is the person's own (`coachDoorFor`).
 * ⚖ The Tournaments door LEAVES the club for the tournament admin, like the other two (owner 2026-11-10, amending Part B's T1):
 * `/tournaments` opens the Dashboard of the event the choice rule lands on, in the event's own sidebar. The list of tournaments
 * is no door of its own: it is the event switcher's "All tournaments" (and it wears the event's sidebar too).
 */
export function kitPortalDoors({ base, onTournaments, tournamentOnly, isCanceled, tournamentsDoor, canUse, coachDoor }: {
  base: string;
  /** On one of the event's own pages or the list inside a club's tournament admin (the computer's foot), or anywhere under
   *  Tournaments (the phone's). */
  onTournaments: boolean;
  tournamentOnly: boolean;
  isCanceled: boolean;
  /** `clubTournamentsDoor(...).door`: the club hosts a tournament and this person is not its director. */
  tournamentsDoor: boolean;
  canUse: (capability: Capability) => boolean;
  coachDoor: { show: boolean; href: string };
}): KitLink[] {
  const club = !isCanceled && !tournamentOnly;
  const doors: (KitLink | null)[] = [
    club && onTournaments ? { key: 'club', label: 'Club', href: base, icon: Shield } : null,
    club && !onTournaments && tournamentsDoor && canUse('module_tournaments')
      ? { key: 'tournaments', label: 'Tournaments', href: `${base}/tournaments`, icon: Trophy } : null,
    coachDoor.show ? { key: 'coaches-portal', label: 'Coaches Portal', href: coachDoor.href, icon: Users2 } : null,
  ];
  return doors.filter((d): d is KitLink => d !== null);
}

/**
 * The amber waiting count's text, one rule for the club admin kit's pills (Stage 13a, B2): the real number up to 99, then
 * "99+". It used to stop at "9+", which hid the number a registrar works from. The rail, the phone bar's program tabs, the
 * Overview's program cards and a season's Registrations all wear it. NOT the chat, notification or coaches-portal badges.
 */
export function kitCountText(n: number): string {
  return n > 99 ? '99+' : String(n);
}

/**
 * The programs this person can open, in order. `canUse` is the caller's role-capability + plan-
 * module check (`hasCapability && hasModuleEntitlement`) — the hub tile's predicate, unchanged.
 */
export function kitPrograms({
  base,
  canUse,
  order = INTERIM_PROGRAM_ORDER,
}: {
  base: string;
  canUse: (capability: Capability) => boolean;
  /** Club Stage 1's plan-aware order, when it exists. */
  order?: readonly AdminProgramKey[];
}): KitProgram[] {
  return order
    .filter(key => canUse(PROGRAM_CAPABILITY[key]))
    .map(key => ({ key, ...programDef(key, base) }));
}

/**
 * ⚖ THE CLUB CALENDAR'S DOOR (Club Tier Stage 6b, Ask 7 — design log 2026-10-09 (1)): "Calendar", directly under Overview
 * in the rail and the FIRST row of the phone's More sheet. It spans every program, so it belongs to no program's group.
 * Its glyph is a calendar with a clock, because House league's rail glyph is already the plain calendar. It shows to
 * whoever can open at least one program whose schedule it reads (rep teams, house league, tournaments — `canUse` is the
 * same role + plan pair the page's route asks, `calendarPrograms`), and never on a Tournament plan (no club side) or a
 * cancelled one. Each reader sees only the programs they can open; the page says so by what it shows.
 */
/** The Calendar's one gate, asked by its rail row (`kitCalendarLink`) and by the header that names it (`opensCalendar`). */
export function canOpenCalendar({ canUse, tournamentTier, fieldsHolder = false }: {
  canUse: (capability: Capability) => boolean;
  tournamentTier: boolean;
  /** ⚖ Club seats Stage 3, ruling 13: the member who holds Fields and permits BY GRANT (`holdsFieldsByGrant`) reads every program the
   *  plan carries (`calendarPrograms`, the API's), so the switch opens the Calendar with no program key of their own. */
  fieldsHolder?: boolean;
}): boolean {
  // Board Ready Stage 5 Part 2: club events are the Calendar's fourth program (held with Events, `canOpenModule`).
  return !tournamentTier && (fieldsHolder || canUse('module_rep_teams') || canUse('module_house_league') || canUse('module_tournaments') || canUse('module_events'));
}

export function kitCalendarLink({ base, canUse, isCanceled, tournamentTier, fieldsHolder }: {
  base: string;
  canUse: (capability: Capability) => boolean;
  isCanceled: boolean;
  tournamentTier: boolean;
  fieldsHolder?: boolean;
}): KitLink | null {
  if (isCanceled) return null;
  return canOpenCalendar({ canUse, tournamentTier, fieldsHolder }) ? { key: 'calendar', label: 'Calendar', href: `${base}/calendar`, exact: true, icon: CalendarClock } : null;
}

/**
 * ⚖ THE CLUB SCHEDULER'S DOOR (Club Tier Stage 11a — plan CLUB_PERMITS_AND_SCHEDULER_PLAN.md §5.3; hub Stages 10 + 11,
 * specimen 4): "Schedules", DIRECTLY UNDER Calendar in the rail and the More sheet — Calendar reads what is booked,
 * Schedules is where the club hands its time out (two jobs, two rows: the 2026-09-30 rule). Its glyph is a timeline of
 * booked slots (the nav standard's N5, 2026-10-17: the clipboard it first wore is Tryouts' in the coaches portal).
 * It shows only where the route answers (`resolveScheduler`, through the one rule `canOpenClubSchedules`):
 * the club's OWNER, an ADMIN or the Fields and permits holder (ruling 13), a plan carrying `club_scheduler` (League Plus and both Club bands), never cancelled — and ONLY where there is something to schedule:
 * the rep teams program this person can open (`canUse('module_rep_teams')`), or house league (Stage 11b: the club gives
 * house league its time here, so a League Plus club with no rep teams has Schedules too). With neither the row is ABSENT
 * — an entry point that can't serve is the 404's politer face.
 */
export function kitSchedulesLink({ base, canUse, isCanceled, role, capabilities, limited, planId, holderHandsTime = false }: {
  base: string;
  canUse: (capability: Capability) => boolean;
  isCanceled: boolean;
  role: string | null | undefined;
  /** ⚖ Club seats Stage 3, ruling 13: the Fields and permits switch makes its holder a schedule builder (`isScheduleBuilder`). */
  capabilities?: Record<string, boolean> | null;
  limited?: boolean;
  planId: OrgPlan | null | undefined;
  /** The holder BY GRANT on a plan with a program to hand time to (`holderHandsTime`): no program key of their own needed. */
  holderHandsTime?: boolean;
}): KitLink | null {
  if (isCanceled || !canOpenClubSchedules({ planId, role, capabilities, limited })) return null;
  return holderHandsTime || canUse('module_rep_teams') || canUse('module_house_league') ? { key: 'schedules', label: 'Schedules', href: `${base}/schedules`, icon: ChartGantt } : null;
}

/** The Permits & venues place's name (Club seats Stage 1, ask 1, owner 2026-12-18): the sidebar row, the bar and the page. */
export const PERMITS_PLACE_TITLE = 'Permits & venues';
/** The Venues tab's name inside it (ask 1: "Venues", never "Venue library"). */
export const VENUES_TAB_LABEL = 'Venues';

/**
 * ⚖ THE CLUB'S PERMITS ARE A PLACE (Club Tier Stage 13c — Ask 1 A, C1 = A, owner 2026-11-08; staff = A the same day), AND THE
 * VENUES LIVE BESIDE THEM (Club seats Stage 1, asks 1, 2 and 11, owner 2026-12-18): "Permits & venues", the third row of
 * Where & when (after Calendar and Schedules), and on a phone a row inside that group of the More sheet (the lone row above
 * the groups, N7's exception, ended). Its tabs are Permits · Venues (`permitsTabs`); the Venues tab is Organization's old
 * Venue library, whose address forwards (`proxy.ts`). Its glyph is a document with a check (N5: `MapPin` stays the
 * venues', `FileText` PDF settings'). On a plan carrying the Venue library only (permits ride it, Ask 4), never cancelled,
 * never a Tournament plan. Not inside a tournament (the rail's rule for Calendar and Schedules).
 * ⚖ WHO (Board Ready trust close-out 2, owner 2026-11-18; replaces 13c's "nobody loses the list"): `readsLibrary` is
 * `canReadVenueLibrary` (`lib/venue-library.ts`) — the people who schedule, run tournaments or handle money. Staff, a
 * scorekeeper and a registrar no longer see the row, and the permits route refuses them by the same answer.
 */
export function kitPermitsLink({ base, readsLibrary, isCanceled, tournamentTier, hasVenueLibrary }: {
  base: string;
  readsLibrary: boolean;
  isCanceled: boolean;
  tournamentTier: boolean;
  hasVenueLibrary: boolean;
}): KitLink | null {
  if (isCanceled || tournamentTier || !hasVenueLibrary || !readsLibrary) return null;
  return { key: 'permits', label: PERMITS_PLACE_TITLE, href: `${base}/permits`, icon: FileCheck };
}

/** The Venues tab's address (Club seats Stage 1): the old `/org/venues` forwards here. */
export function venuesHref(base: string): string {
  return `${base}/permits/venues`;
}

/** A venue's own page (Club seats Stage 1B), and the one address every venue name links to (1C, ruling 4). `day` opens it
 *  at the week holding that day (ruling 5: a link from a booking in another week lands on it). Only for someone who can
 *  open venues (`canReadVenueLibrary`); everyone else reads the name as plain text (ruling 7). */
export function venuePageHref(base: string, venueId: string, day?: string | null): string {
  const page = `${venuesHref(base)}/${encodeURIComponent(venueId)}`;
  return day ? `${page}?week=${encodeURIComponent(day)}` : page;
}

/** Organization › Settings with one of its windows open on arrival (Club seats Stage 2C, ruling 8: a link lands on the right
 *  window, never an anchor on a page of rows). Only Settings' own windows; the Money group reads its own (`moneySetupHref`). */
export type SettingsWindow = 'birthdays';
export function settingsWindowHref(base: string, open: SettingsWindow): string {
  return `${base}/org/settings?open=${open}`;
}

/** Permits & venues' Setup tab (Club seats Stage 2C, ruling 9): "Booking on the club's time". */
export function permitsSetupHref(base: string): string {
  return `${base}/permits/setup`;
}

/** Permits & venues' tabs (ask 1): Permits, the place's front page, then Venues. Both are for everyone the place is for
 *  (`kitPermitsLink`'s one gate, `canReadVenueLibrary`), so neither is ever taken away from one person.
 *  ⚖ Setup, third and last (Club seats Stage 2C, ruling 9): only for the owner and admins once the club holds a permit — the
 *  brief provider's own `permitsSetup` read (`permitsSetupMayShow`), the same rule the card it replaced followed. */
export function permitsTabs(base: string, { setup = false }: { setup?: boolean } = {}): PlaceTab[] {
  return [
    { id: 'permits', label: 'Permits', href: `${base}/permits` },
    { id: 'venues', label: VENUES_TAB_LABEL, href: venuesHref(base) },
    ...(setup ? [{ id: 'setup', label: 'Setup', href: permitsSetupHref(base) }] : []),
  ];
}

/** Communications' address segment: never the tournament's `communication` page or `/api/admin/communications`. */
export const COMMUNICATIONS_SEGMENT = 'club-emails';

/**
 * ⚖ COMMUNICATIONS IS A CLUB PLACE (Club Communications Stage 1, direction rulings 1–3, ask 6, owner 2026-11-16): the Club
 * group's row between Families and Public site, the envelope (N5 row 11), and on a phone a row in the More sheet's Club
 * group. It is NOT a program: it never joins the bar's and tiles' fill order (ask 6), so no seat's phone changes. `opens` is
 * `opensCommunications` (`lib/club-communications-place.ts`), the one answer the page's layout and its routes ask too.
 */
export function kitCommunicationsLink({ base, opens, isCanceled, tournamentTier }: {
  base: string; opens: boolean; isCanceled: boolean; tournamentTier: boolean;
}): KitLink | null {
  if (!opens || isCanceled || tournamentTier) return null;
  return { key: COMMUNICATIONS_SEGMENT, label: 'Communications', // = PLACE.name (lib/club-group-email-words.ts); not imported: the mail renderer stays out of every page's nav
    href: `${base}/${COMMUNICATIONS_SEGMENT}`, icon: Mail };
}

/** People's address segment (Board Ready Stage 3). */
export const PEOPLE_SEGMENT = 'people';

/**
 * ⚖ PEOPLE IS A CLUB PLACE (Board Ready Stage 3, ruling 3, owner 2026-12-09): its own place in the Club group, after Families
 * (the people who play, then the people who help run the club), tabs People · (Documents · Document types from Session 2)
 * · Duplicates while a question is open, its amber count. Not a program, so it never joins the bar's and tiles' fill order;
 * on a phone it is a row in the More sheet's Club group. `opens` is `opensPeople` (lib/club-people-access.ts), the one answer
 * the layout and the routes ask too. Absent below League Plus (ruling 14). Hidden, never locked.
 */
export function kitPeopleLink({ base, opens, isCanceled, tournamentTier }: {
  base: string; opens: boolean; isCanceled: boolean; tournamentTier: boolean;
}): KitLink | null {
  if (!opens || isCanceled || tournamentTier) return null;
  return { key: PEOPLE_SEGMENT, label: 'People', href: `${base}/${PEOPLE_SEGMENT}`, icon: UserCheck };
}

export type PeopleTabId = 'people' | 'documents' | 'document-types' | 'duplicates' | 'setup';
/** People › Setup (Club seats Stage 2C): "People and documents". */
export function peopleSetupHref(base: string): string {
  return `${base}/${PEOPLE_SEGMENT}/setup`;
}
/** People's tabs. A person is a RECORD page (`/people/{id}`, "← People │ name", no tab row — `peoplePersonId`). Duplicates is
 *  listed here always; the place's frame shows it only while a question is open (ruling 3) or while it is the page on screen.
 *  ⚖ Setup is last (Club seats Stage 2C, ruling 9), for the owner and admins only — who read and change the club's document
 *  rules today (`peopleSetupShows`). */
export function peopleTabs(base: string, { setup = false }: { setup?: boolean } = {}): (PlaceTab & { id: PeopleTabId })[] {
  const p = `${base}/${PEOPLE_SEGMENT}`;
  return [
    { id: 'people', label: 'People', href: p },
    { id: 'documents', label: 'Documents', href: `${p}/documents` },
    { id: 'document-types', label: 'Document types', href: `${p}/document-types` },
    { id: 'duplicates', label: 'Duplicates', href: `${p}/duplicates` },
    ...(setup ? [{ id: 'setup' as const, label: 'Setup', href: peopleSetupHref(base) }] : []),
  ];
}

/** The address segments that are tabs, never a person's id: every tab but the first (the list itself, at the bare address). */
const PEOPLE_TAB_SEGMENTS = peopleTabs('', { setup: true }).slice(1).map(t => t.href.slice(`/${PEOPLE_SEGMENT}/`.length));

/** One person's address (`/people/{personId}`): their id, or null for any other address (a tab). */
export function peoplePersonId(pathname: string, base: string): string | null {
  const p = `${base}/${PEOPLE_SEGMENT}/`;
  if (!pathname.startsWith(p)) return null;
  const rest = pathname.slice(p.length);
  return /^[^/]+$/.test(rest) && !PEOPLE_TAB_SEGMENTS.includes(rest) ? decodeURIComponent(rest) : null;
}

/** Sponsorships' address segment (Board Ready Stage 6). */
export const SPONSORSHIPS_SEGMENT = 'sponsorships';

/**
 * ⚖ SPONSORSHIPS IS A CLUB PLACE (Board Ready Stage 6, ask 12, owner 2026-11-22): its own place with four tabs (five since Club Website Stage 5C added Report), Deals ·
 * Packages · Sponsors · Setup, in the Club group between Communications and Public site (the site editor's Sponsors line is
 * its door), the handshake (N5). Not a program, so it never joins the bar's and tiles' fill order; on a phone it is a row in
 * the More sheet's Club group. `opens` is `opensSponsorships` (`lib/club-sponsorships-place.ts`), the one answer the layout
 * and the routes ask too. Hidden, never locked.
 */
export function kitSponsorshipsLink({ base, opens, isCanceled, tournamentTier }: {
  base: string; opens: boolean; isCanceled: boolean; tournamentTier: boolean;
}): KitLink | null {
  if (!opens || isCanceled || tournamentTier) return null;
  return { key: SPONSORSHIPS_SEGMENT, label: 'Sponsorships', href: `${base}/${SPONSORSHIPS_SEGMENT}`, icon: Handshake };
}

export type SponsorshipsTabId = 'deals' | 'packages' | 'sponsors' | 'report' | 'setup';
/** The place's tabs (ask 12; Report joined in Club Website Stage 5C, S11). Setup holds the sponsorship form one level down, so it lights there too (`views`). One
 *  deal (`/sponsorships/{dealId}`, Part 2) is no tab's view: it is a RECORD page, "← Deals │ business" in the bar with no
 *  tab row (A8, the schedule's and the child's shape; owner 2026-11-23) — `sponsorshipsDealId`. */
export function sponsorshipsTabs(base: string): (PlaceTab & { id: SponsorshipsTabId; views?: true })[] {
  const s = `${base}/${SPONSORSHIPS_SEGMENT}`;
  return [
    { id: 'deals', label: 'Deals', href: s },
    { id: 'packages', label: 'Packages', href: `${s}/packages` },
    { id: 'sponsors', label: 'Sponsors', href: `${s}/sponsors` },
    // Club Website Stage 5 (5C, S11): the fifth tab, between Sponsors and Setup. One sponsor's page under it is a record
    // page (`sponsorshipsReportSponsorId`, "← Report │ business"), like a deal.
    { id: 'report', label: 'Report', href: `${s}/report` },
    { id: 'setup', label: 'Setup', href: `${s}/setup`, views: true },
  ];
}

/** One deal's address (`/sponsorships/{dealId}`): its id, or null for any other address (a tab, the form under Setup). */
export function sponsorshipsDealId(pathname: string, base: string): string | null {
  const s = `${base}/${SPONSORSHIPS_SEGMENT}/`;
  if (!pathname.startsWith(s)) return null;
  const rest = pathname.slice(s.length);
  return rest && !rest.includes('/') && !['packages', 'sponsors', 'report', 'setup'].includes(rest) ? rest : null;
}

/** One sponsor's report page (`/sponsorships/report/{sponsorId}`, Club Website Stage 5, 5C): its id, or null. */
export function sponsorshipsReportSponsorId(pathname: string, base: string): string | null {
  const s = `${base}/${SPONSORSHIPS_SEGMENT}/report/`;
  if (!pathname.startsWith(s)) return null;
  const rest = pathname.slice(s.length);
  return rest && !rest.includes('/') ? rest : null;
}

/** Events' address segment (Board Ready Stage 5). */
export const EVENTS_SEGMENT = 'events';

/**
 * ⚖ EVENTS IS ITS OWN PLACE IN PROGRAMS (Board Ready Stage 5, round 1 ask 1, owner 2026-11-24; Part 1 ask 12, 2026-11-27): after
 * House league when House league is in Programs, otherwise in House league's place after Rep teams; NEVER under "Also on your
 * plan" (it needs no setup first). Not an `AdminProgramKey`: it never joins the phone bar's or tiles' fill (N10), so on a phone
 * it is always a row in the More sheet's Programs group, and the registrar's "house league is my only program" shape (Ask 8)
 * stays theirs. No tab row in Part 1 (one page; a record page one level down). `opens` is `opensEvents`
 * (`lib/club-events-place.ts`), the one answer the layout and the routes ask too. Hidden, never locked.
 */
export function kitEventsLink({ base, opens, isCanceled, tournamentTier }: {
  base: string; opens: boolean; isCanceled: boolean; tournamentTier: boolean;
}): KitLink | null {
  if (!opens || isCanceled || tournamentTier) return null;
  return { key: EVENTS_SEGMENT, label: 'Events', href: `${base}/${EVENTS_SEGMENT}`, icon: PartyPopper };
}

/** Events' Sign-ups tab's address segment (Board Ready Stage 7 Session 3): `/events/sign-ups`, never an event id. */
export const EVENTS_SIGNUPS_SEGMENT = 'sign-ups';

/** One event's address (`/events/{eventId}`): its id, or null for the list, Sign-ups or any other address. */
export function eventsEventId(pathname: string, base: string): string | null {
  const e = `${base}/${EVENTS_SEGMENT}/`;
  if (!pathname.startsWith(e)) return null;
  const rest = pathname.slice(e.length);
  return rest && !rest.includes('/') && rest !== EVENTS_SIGNUPS_SEGMENT ? rest : null;
}

/** Events' tab row (Board Ready Stage 7 Session 3, ruling 1): Events and Sign-ups, once the club has a camp or clinic. */
export function eventsTabs(base: string): PlaceTab[] {
  const ev = `${base}/${EVENTS_SEGMENT}`;
  return [{ id: EVENTS_SEGMENT, label: 'Events', href: ev }, { id: EVENTS_SIGNUPS_SEGMENT, label: 'Sign-ups', href: `${ev}/${EVENTS_SIGNUPS_SEGMENT}` }];
}

/** Organization's icon (its sidebar row and its More sheet row share it). */
export const ORGANIZATION_ICON: LucideIcon = Building2;

/** Plan & billing lives beside Help on every admin plan, including a suspended account's comeback path. */
export function kitBillingLink({ orgSlug, planId, accountKind, role, capabilities }: {
  orgSlug: string; planId: OrgPlan | null | undefined; role: OrgRole | null | undefined;
  accountKind?: string | null;
  capabilities: Record<string, boolean> | null;
}): KitLink | null {
  return hasBillingAccess(role, capabilities)
    ? { key: 'org/billing', label: PLAN_BILLING_TITLE, href: getBillingHref({ slug: orgSlug, planId, accountKind }), icon: CreditCard }
    : null;
}

/**
 * The Organization group — the old console rail's org mode + the org hub's PDF settings tile, each
 * with the gate it had there. ⚠ "Plan & billing", not "Subscription": the rail said one thing and the
 * page's own tab another; the ratified drawing settles it on the page's name (one spelling).
 */
export function kitOrgLinks({
  base,
  role,
  isCanceled,
  canSeeMembers,
  isTeamWorkspace = false,
  treasurerMoneyOnSettings = false,
}: {
  base: string;
  role: string | null | undefined;
  isCanceled: boolean;
  canSeeMembers: boolean;
  isTeamWorkspace?: boolean;
  /** The club's money settings live on Settings (a plan without Accounting, League Plus — owner ruling 2026-12-19, ask
   *  2B-1) and GST/HST is asked there: the treasurer, who changes it, keeps a Settings tab holding the Money group. */
  treasurerMoneyOnSettings?: boolean;
}): KitLink[] {
  const o = `${base}/org`;
  const links: (KitLink | false)[] = [
    // A member card (N5, 2026-10-17): `Users2` is the Coaches Portal door's, and both sit on the phone's More sheet.
    // ⚖ Club seats Stage 2 (ruling 2, N11): The board, Settings, PDF settings, Audit log — The board first, so a president
    // clicking Organization lands on it (`OrgDoor` opens the first tab held).
    !isCanceled && canSeeMembers && { key: 'org/members', label: membersLabelFor(isTeamWorkspace ? 'team' : 'club'), href: `${o}/members`, icon: IdCard },
    // An admin reaches Settings for two-step sign-in (read, ruled 2026-11-11) and the privacy link (changes it, 2026-11-21).
    // ⚖ A treasurer has no Settings tab (Club seats Stage 2B: GST/HST, its one card here, moved to Accounting › Setup) — except
    // where the club has no Accounting and its money settings stay on Settings (League Plus, ask 2B-1).
    !isCanceled && (role === 'owner' || role === 'admin' || (role === 'treasurer' && treasurerMoneyOnSettings)) && { key: 'org/settings', label: 'Settings', href: `${o}/settings`, exact: true, icon: Settings },
    // ⚰ The Venue library tab left Organization for Permits & venues (Club seats Stage 1, asks 1 and 14, owner 2026-12-18; N11):
    // its address forwards to the Venues tab (`proxy.ts`).
    !isCanceled && canOpenPdfSettings(role) && { key: 'org/pdf', label: 'PDF settings', href: `${o}/settings/pdf`, icon: FileText },
    // H08 (Club Tier Stage 1): the audit log gets its rail row now that its page works (A04, fixed
    // Stage 0; redrawn Stage 1 specimen 11). Owner-only, as the page and its route are. Last since Club seats Stage 2.
    !isCanceled && role === 'owner' && { key: 'org/audit', label: 'Audit log', href: `${o}/members/audit`, icon: ScrollText },
  ];
  return links.filter((l): l is KitLink => Boolean(l));
}

/** PDF settings is the owner's or an admin's: the club's Organization tab and a Tournament plan's Settings & access tab. */
export function canOpenPdfSettings(role: string | null | undefined): boolean {
  return role === 'owner' || role === 'admin';
}

/* ⚰ The owner's LOCKED ROWS on the rail and the phone's More sheet (Club Stage 1 specimens 2–3,
   J10-016) — retired 2026-10-01 (owner): the nav lists only doors the person can open, as it already
   did for every program and page, and as the coaches portal does. The question a locked row answered
   ("is this missing, or just not mine?") is asked once, so it is answered once — on the club hub's
   Organization section, which keeps Plan & billing and Settings as locked rows for a non-owner. Do
   not bring them back to the nav: three of an admin's five Organization rows were permanently dead. */

/** Is this door the page on screen? */
export function isKitLinkActive(pathname: string, link: KitLink): boolean {
  const under = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);
  if (link.also?.some(under)) return true;
  return link.exact ? pathname === link.href : under(link.href);
}

/**
 * Is this door the page on screen, when the other doors on the same menu are counted? A door whose page lives UNDER
 * another door's address (Plan & billing under Settings & access on the tournament tiers; Audit log under Members) lit
 * both rows on a plain prefix match. The parent steps aside while a more specific door is the page on screen; the
 * parent's own pages still light it.
 */
export function isKitLinkActiveAmong(pathname: string, link: KitLink, others: readonly (KitLink | null | undefined)[]): boolean {
  if (!isKitLinkActive(pathname, link)) return false;
  return !others.some(o => o && o.href !== link.href && o.href.startsWith(`${link.href}/`) && isKitLinkActive(pathname, o));
}

/** Which program (or Organization) the page on screen belongs to, by its address alone. */
export function activeKitSection(pathname: string, base: string): AdminProgramKey | 'org' | null {
  const rest = pathname.startsWith(`${base}/`) ? pathname.slice(base.length + 1) : '';
  const first = rest.split('/')[0];
  if (first === 'org') return 'org';
  return isAdminProgramKey(first) ? first : null;
}

/**
 * The guide for where you are, opened in a new tab: any tournament page → the tournaments guide, a program's or
 * Organization's pages → theirs, everything else → the admin help home. ONE answer for its two homes (E16, navigation
 * Phase 1): the desktop account menu's Help row, and the phone More sheet's foot.
 */
export function adminHelpHref(pathname: string, base: string): string {
  if (pathname.startsWith(`${base}/tournaments`)) return `${base}/help/tournaments`;
  const section = activeKitSection(pathname, base);
  return section === 'house-league' || section === 'rep-teams' || section === 'accounting' || section === 'org'
    ? `${base}/help/${section}`
    : `${base}/help`;
}

/* ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
 * ⚖ PLACES IN THE SIDEBAR (Club Tier Stage 13i Session B, Asks 1, 2 and 5 = A, Ask 4 = B, owner 2026-11-06; NAV_STANDARD
 * N2, N3, N7, N11). The club sidebar lists PLACES only and never grows: nothing renders under a row, no row carries a
 * chevron, and one row is lit — the place you are in, at any depth. A place's pages are its tab row (above).
 * ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */

/**
 * ⚖ THE SIDEBAR'S FIVE HEADINGS (Club seats Stage 1, asks 1 and 2, owner 2026-12-18; replaces 13i Ask 5's Programs and Club):
 * Where & when (Calendar, Schedules, Permits & venues), Programs (Rep teams, House league, Events, then "Also on your plan"),
 * Community (Families, People), Get the word out (Public site, Communications, Sponsorships), Club office (Accounting, then
 * Organization). ⚠ A map BESIDE `LEAD_ORDER`, never a reordered `LEAD_ORDER`: the phone bar and tiles fill from the programs'
 * own order (N10). Tournaments sits in Programs only for the tournament director (E15); for everyone else a hosted tournament
 * is a foot door (`clubTournamentsDoor`), and an unhosted one the Overview's quiet row.
 * ⚖ THE STANDING RULE (ask 3): a new place names the group it joins here, and the seat that uses it, before it gets a row.
 */
const PLACE_GROUP: Record<AdminProgramKey, 'programs' | 'community' | 'word' | 'office'> = {
  'rep-teams': 'programs',
  'house-league': 'programs',
  tournaments: 'programs',
  families: 'community',
  'public-site': 'word',
  accounting: 'office',
};

export type ClubPlaceGroupKey = 'where' | 'programs' | 'also' | 'community' | 'word' | 'office';
export type ClubPlaceGroup<T> = { key: ClubPlaceGroupKey; heading: string; places: T[] };

/** The five headings and "Also on your plan", in the words ruled (ask 1). One spelling: the sidebar, the More sheet and the
 *  Overview's map all read these. */
export const CLUB_PLACE_HEADINGS: Record<ClubPlaceGroupKey, string> = {
  where: 'Where & when',
  programs: 'Programs',
  also: 'Also on your plan',
  community: 'Community',
  word: 'Get the word out',
  office: 'Club office',
};

/** The Overview's map of the person's places, in these groups (ask 13; "Around your club", ruled under ask 1). */
export const AROUND_YOUR_CLUB = 'Around your club';

/**
 * The club body's places, grouped — the sidebar's, the More sheet's and the Overview map's one list (N7: the sheet lists the
 * sidebar's places, under the sidebar's names, in the sidebar's order). Where & when, Programs, "Also on your plan" (what the
 * plan carries that the club does not run yet), Community, Get the word out, then Club office with Organization last. A group
 * with no place is not returned. Overview stays alone above them (the rail's own row).
 */
export function clubPlaceGroups<T extends { key: string }>({
  calendar = null, schedules = null, permits = null, programs, alsoOnPlan, organization, communications = null, sponsorships = null, events = null, people = null,
}: {
  /** Calendar's row (`kitCalendarLink`): Where & when's first. */
  calendar?: T | null;
  /** Schedules' row (`kitSchedulesLink`): Where & when's second. */
  schedules?: T | null;
  /** Permits & venues' row (`kitPermitsLink`): Where & when's third (ask 2). */
  permits?: T | null;
  programs: readonly T[];
  alsoOnPlan: readonly T[];
  organization: T | null;
  /** Communications' row (`kitCommunicationsLink`): Get the word out's second, after Public site — not a program (ask 6). */
  communications?: T | null;
  /** Sponsorships' row (`kitSponsorshipsLink`): Get the word out's third — not a program (Stage 6, ask 12). */
  sponsorships?: T | null;
  /** Events' row (`kitEventsLink`): in Programs, after House league, else after Rep teams — never "Also on your plan"
   *  (Board Ready Stage 5, Part 1 ask 12). */
  events?: T | null;
  /** People's row (`kitPeopleLink`): Community's, after Families (Board Ready Stage 3, ruling 3). */
  people?: T | null;
}): ClubPlaceGroup<T>[] {
  const of = (group: 'programs' | 'community' | 'word' | 'office') => programs.filter(p => PLACE_GROUP[p.key as AdminProgramKey] === group);
  const present = (...places: (T | null)[]) => places.filter((p): p is T => !!p);
  const inPrograms = of('programs');
  if (events) {
    const hl = inPrograms.findIndex(p => p.key === 'house-league');
    const rt = inPrograms.findIndex(p => p.key === 'rep-teams');
    const after = hl >= 0 ? hl : rt;
    inPrograms.splice(after + 1, 0, events);
  }
  const groups: ClubPlaceGroup<T>[] = [
    { key: 'where', heading: CLUB_PLACE_HEADINGS.where, places: present(calendar, schedules, permits) },
    { key: 'programs', heading: CLUB_PLACE_HEADINGS.programs, places: inPrograms },
    { key: 'also', heading: CLUB_PLACE_HEADINGS.also, places: [...alsoOnPlan] },
    { key: 'community', heading: CLUB_PLACE_HEADINGS.community, places: [...of('community'), ...present(people)] },
    { key: 'word', heading: CLUB_PLACE_HEADINGS.word, places: [...of('word'), ...present(communications, sponsorships)] },
    { key: 'office', heading: CLUB_PLACE_HEADINGS.office, places: [...of('office'), ...present(organization)] },
  ];
  return groups.filter(g => g.places.length > 0);
}

/**
 * ⚖ Every group with at least one row wears its heading — over one row or many — and a group with no rows wears nothing
 * (owner, 2026-11-09, replacing N2 of 13i, which left a blank line over a lone row: the same height as the word, so it saved
 * nothing, and it read as inconsistent beside "Also on your plan" over a lone Tournaments).
 */
export function placeGroupHeading(group: ClubPlaceGroup<unknown>): string | null {
  return group.places.length > 0 ? group.heading : null;
}

/**
 * ⚖ THE CLUB MORE SHEET'S GROUPS (N7, 13i B5): the sidebar's places, under the sidebar's names, in its order, less the doors
 * the phone bar and its tiles already show (`clubPhoneNav`, unchanged) — so every place is reached once on a phone. A place's
 * pages are never sheet rows: Organization is one row, its pages are its tabs.
 */
export function clubSheetGroups<T extends { key: string }>(
  groups: readonly ClubPlaceGroup<T>[],
  phone: { tabs: readonly { key: string }[]; tiles: readonly { key: string }[] | null },
): ClubPlaceGroup<T>[] {
  const taken = new Set([...phone.tabs, ...(phone.tiles ?? [])].map(d => d.key));
  return groups
    .map(g => ({ ...g, places: g.places.filter(p => !taken.has(p.key)) }))
    .filter(g => g.places.length > 0);
}

/** Organization as a place: its one row (the sidebar and the More sheet), for a club that has Organization tabs to show
 *  (a cancelled club has none: `kitOrgLinks`). Its pages are its tabs (`orgTabs`); `/org` goes to the first one held. */
export function kitOrgPlace({ base, orgLinks, tournamentOnly, showsBoard = false }: {
  base: string; orgLinks: readonly KitLink[]; tournamentOnly: boolean;
  /** "The board" is one of this person's tabs (`showsOrgBoard`). Since trust close-out 2 took the Venue library from staff
   *  and a registrar, The board can be the only tab they hold — and it keeps Organization in their sidebar. */
  showsBoard?: boolean;
}): KitLink | null {
  return !tournamentOnly && (orgLinks.length > 0 || showsBoard)
    ? { key: 'org', label: 'Organization', href: `${base}/org`, icon: ORGANIZATION_ICON }
    : null;
}

/**
 * ⚖ ONE LIT ROW (13i B1): the club place the page on screen is in, at any depth — Rep teams on a team's Roster, House league
 * on a season's Registrations, Organization on Audit log or The board. ⚠ Plan & billing lives under `/org` but is no
 * Organization tab (Ask 4 = B): on its page the FOOT row is the lit one, so no place is. Overview lights on its own address
 * (the rail's row, above the groups). Since Club seats Stage 1 Calendar, Schedules and Permits & venues are Where & when's
 * places, so they light here: Calendar on its one address, Schedules and Permits & venues anywhere under theirs.
 */
export function litClubPlace(pathname: string, base: string, billingLink: KitLink | null): AdminProgramKey | 'org' | 'calendar' | 'schedules' | 'permits' | typeof COMMUNICATIONS_SEGMENT | typeof SPONSORSHIPS_SEGMENT | typeof EVENTS_SEGMENT | typeof PEOPLE_SEGMENT | null {
  if (billingLink && isKitLinkActive(pathname, billingLink)) return null;
  if (pathname === `${base}/calendar`) return 'calendar';
  const sc = `${base}/schedules`;
  if (pathname === sc || pathname.startsWith(`${sc}/`)) return 'schedules';
  const pm = `${base}/permits`;
  if (pathname === pm || pathname.startsWith(`${pm}/`)) return 'permits';
  const pe = `${base}/${PEOPLE_SEGMENT}`;
  if (pathname === pe || pathname.startsWith(`${pe}/`)) return PEOPLE_SEGMENT;
  const comms = `${base}/${COMMUNICATIONS_SEGMENT}`;
  if (pathname === comms || pathname.startsWith(`${comms}/`)) return COMMUNICATIONS_SEGMENT;
  const sp = `${base}/${SPONSORSHIPS_SEGMENT}`;
  if (pathname === sp || pathname.startsWith(`${sp}/`)) return SPONSORSHIPS_SEGMENT;
  const ev = `${base}/${EVENTS_SEGMENT}`;
  if (pathname === ev || pathname.startsWith(`${ev}/`)) return EVENTS_SEGMENT;
  return activeKitSection(pathname, base);
}

/* ⚰ KIT_TOURNAMENT_LABELS / kitTournamentLabel (the map from the old console rail's Title Case to the kit's
   sentence case) retired with admin type sweep Stage 5 (2026-10-20): `admin-nav-config.ts` holds the
   sentence-case words itself. */

/**
 * ⚖ THE TOURNAMENT PHONE BAR FOLLOWS THE EVENT'S PHASE (owner, 2026-10-16 — hub 5zEgCokKRD5KfBsHRmwqFx, A1–A4 as
 * recommended, game day and draft ruled). The bar read the STATUS, so a launched event months before its first game
 * led with Results and Check-in under a header that said "Open". It now reads the phase the header shows:
 *
 *   Draft                          Dashboard · Teams · Schedule · Site
 *   Open                           Dashboard · Teams · Schedule · Chat
 *   Game day, Completed, Archived  Dashboard · Results · Schedule · Chat (Check-in in More)
 *
 * DASHBOARD IS PINNED TO THE LEFT CORNER IN EVERY PHASE (owner: the draft dashboard holds the checklist, and every
 * setup step is a link from it, so Setup went to More). Schedule keeps the third slot. The keys are the tournament
 * nav's; the bar relabels Public site "Site" and Communications "Messages" where the plan has no Chat.
 */
export function tournamentBarKeys(phase: TournamentPhase): readonly string[] {
  if (phase === 'draft') return ['dashboard', 'registrations', 'schedule', 'branding'];
  if (phase === 'open') return ['dashboard', 'registrations', 'schedule', 'chat'];
  return ['dashboard', 'results', 'schedule', 'chat'];
}

/**
 * ⚖ ACCOUNTING'S TABS (Club Tier Stage 3a, Ask 2 option B) — the one list the Accounting page's tab row,
 * the hub's program line and the help read, so none of them names a tab the page does not have.
 * Teams, Allocations and Payment requests are the club ↔ team loop: they exist only where the club runs rep
 * teams (`canOpenRepMoney`'s org half). Each tab is a real address (`HubTabBar` tabs are links).
 * ⚖ BUDGET IS SECOND, TEAMS THIRD (owner, 2026-10-18 — tab consistency across portals): the coach's Money row and
 * this one read ONE shape, Overview · Budget · <the portal's own> · Ledger · <the club-and-team loop> · Budget vs.
 * Actual, so a person who works both meets the same row. The plan opens the year and its report closes it. Teams
 * keeps its place at the front for the reason it was moved there (the tab a treasurer opens most, Club Accounting ·
 * Teams Ask 1, 2026-10-16) — one step further along, not to the back. The coach row's order is the
 * one that did not move.
 */
export type AccountingTabId = 'overview' | 'teams' | 'ledger' | 'bank' | 'allocations' | 'payment-requests' | 'budget' | 'budget-vs-actual' | 'payouts' | 'setup';

/** `hasPayouts`: the club has connected payouts at some time (Club Tier 12d-2, words §3.1 and §7 question 6: the Payouts
 *  tab is hidden for a club that never connected). Optional: a reader that doesn't know never names the tab. */
export type AccountingTabOpts = { runsRepTeams: boolean; hasPayouts?: boolean };

/** `views`: the tab also lights one level under its address — its records are views OF the tab (a team's account inside
 *  Teams), each naming itself; every other tab lights on its own address only. */
export type AccountingTab = { id: AccountingTabId; label: string; href: string; views?: true };

export function accountingTabs(base: string, opts: AccountingTabOpts): AccountingTab[] {
  const a = `${base}/accounting`;
  return [
    { id: 'overview' as const, label: 'Overview', href: a },
    { id: 'budget' as const, label: 'Budget', href: `${a}/budget` },
    ...(opts.runsRepTeams ? [{ id: 'teams' as const, label: 'Teams', href: `${a}/teams`, views: true as const }] : []),
    { id: 'ledger' as const, label: 'Ledger', href: `${a}/ledger` },
    // ⚖ BANK RIGHT AFTER THE LEDGER (Bank reconciliation B8, ruled 2026-11-04): the statement is checked against the book,
    // so the two sit together. For everyone who reads Accounting, ALWAYS — unlike Payouts it is where a club starts.
    { id: 'bank' as const, label: 'Bank', href: `${a}/bank` },
    ...(opts.runsRepTeams ? [
      { id: 'allocations' as const, label: 'Allocations', href: `${a}/allocations` },
      { id: 'payment-requests' as const, label: 'Payment requests', href: `${a}/payment-requests` },
    ] : []),
    { id: 'budget-vs-actual' as const, label: 'Budget vs. Actual', href: `${a}/budget-vs-actual` },
    // ⚖ Second-last (Club seats Stage 2: Setup is last), for everyone who reads Accounting (12d-2, ask 5): the treasurer matches a Stripe payout to the
    // bank statement here, needing neither Stripe nor the owner.
    // Online payments Stage 4 (Ask 1 A, 2026-12-14): the tab holds payments and payouts, so it takes the wider name; its id and
    // address stay `payouts` (bookmarks, the bank check's link).
    ...(opts.hasPayouts ? [{ id: 'payouts' as const, label: 'Online payments', href: `${a}/payouts` }] : []),
    // ⚖ SETUP IS LAST (Club seats Stage 2, ruling 1, 2026-12-19; Online payments second-last when connected): the club's money
    // settings — the fiscal year, the refund policy, GST/HST and online payments — each a row opening its record window. For
    // everyone who reads Accounting, always. "Setup" names a place's own tab (ruling 2).
    { id: 'setup' as const, label: 'Setup', href: `${a}/setup` },
  ];
}

/**
 * Which Accounting tab a path is, or null for an address that is no tab. Each tab lights on its OWN address only
 * (Budget never lights on Budget vs. Actual); a tab with `views` lights one segment under it too — a team's account is a
 * VIEW of the Teams tab, as a book is a view of the Ledger (Club Accounting · Teams, Ask 2 — the 2026-09-30 "page one
 * level down" rule retired in Accounting with its last page). One segment only: deeper is no page. Read against the
 * club's OWN tab list: where the club runs no rep teams, the loop's addresses are no tab (a tab row with nothing lit is
 * the frame lying about where you are).
 */
export function accountingTabFor(pathname: string, base: string, opts: AccountingTabOpts): AccountingTabId | null {
  return litTab(accountingTabs(base, opts), pathname);
}

/** A program page's tab, as a tab row lights it: a tab on its OWN address first, then a tab with `views` one segment
 *  under its address (deeper is no page). The one rule for every program that is one page with tabs. */
type ProgramTab<Id extends string> = { id: Id; href: string; views?: true };
function litTab<Id extends string>(tabs: readonly ProgramTab<Id>[], pathname: string): Id | null {
  const oneUnder = (href: string) => pathname.startsWith(`${href}/`) && /^[^/]+$/.test(pathname.slice(href.length + 1));
  return (tabs.find(t => t.href === pathname) ?? tabs.find(t => t.views && oneUnder(t.href)))?.id ?? null;
}

/**
 * ⚖ FAMILIES' TABS (Club Tier Stage 5b, Ask 14): Families (the book and its questions) · Duplicates (the queue, its
 * waiting count the amber pill). A family is a record OVER the Families tab, at `/families/{personId}` — so that tab
 * lights one segment under its address too (`views`), and Duplicates' own address wins first.
 * ⚖ The Emails tab LEFT Families for Communications (Club Communications Stage 1, direction ruling 3, ask 7): no pointer is
 * left here; its old address forwards (`next.config.ts`, above the Families layout's refusal).
 */
export type FamiliesTabId = 'families' | 'duplicates';
export type FamiliesTab = { id: FamiliesTabId; label: string; href: string; views?: true };

export function familiesTabs(base: string): FamiliesTab[] {
  const f = `${base}/families`;
  return [
    { id: 'families', label: 'Families', href: f, views: true },
    { id: 'duplicates', label: 'Duplicates', href: `${f}/duplicates` },
  ];
}

export function familiesTabFor(pathname: string, base: string): FamiliesTabId | null {
  return litTab(familiesTabs(base), pathname);
}

/**
 * ⚖ THE PUBLIC SITE'S TABS (Club Website Stage 3, Session 3E; the Stage 3 drawing's tab 6): Site editor · Photos, the person's
 * own only. A News and Photos holder without the editor has Photos alone (p2: "the banner, colours and home page stay with
 * owners and admins").
 */
export type PublicSiteTabId = 'editor' | 'news' | 'photos' | 'trophy-case';
/** ⚖ Stage 4 (Session 4B; w1, N16): News is the middle tab, for the same people as Photos (the "News and Photos" setting). */
/** ⚖ Stage 8 (Session 8A; T1, T20): Trophy case is the last tab, for owners and club admins on a plan that carries the site
 *  (`mayKeepTrophyCase` in lib/club-trophies-rules.ts, the trophy route's own door), never the News and Photos holder alone. */
export function publicSiteTabs(base: string, opens: { editor: boolean; photos: boolean; trophies: boolean }): PlaceTab[] {
  const p = `${base}/public-site`;
  return [
    ...(opens.editor ? [{ id: 'editor', label: 'Site editor', href: p }] : []),
    ...(opens.photos ? [{ id: 'news', label: 'News', href: `${p}/news` }, { id: 'photos', label: 'Photos', href: `${p}/photos` }] : []),
    ...(opens.trophies ? [{ id: 'trophy-case', label: 'Trophy case', href: `${p}/trophy-case` }] : []),
  ];
}

/**
 * A CHILD'S PAGE (Club Tier Stage 14 S5, drawings tab 5): a page of its own under Families, two segments down — so it is
 * no tab (`familiesTabFor` answers null) and the Families frame draws no title or tab row over it; the page wears its own
 * header, back to the household it was opened from (`from`) or to Families.
 */
export function familiesChildHref(base: string, childId: string, fromPersonId?: string | null): string {
  return `${base}/families/children/${encodeURIComponent(childId)}${fromPersonId ? `?from=${encodeURIComponent(fromPersonId)}` : ''}`;
}
export function isFamiliesChildPage(pathname: string, base: string): boolean {
  return /^[^/]+$/.test(pathname.startsWith(`${base}/families/children/`) ? pathname.slice(`${base}/families/children/`.length) : '');
}

/* ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
 * ⚖ PAGES ON THE PAGE (Club Tier Stage 13i, Asks 1 and 3 = A, owner 2026-11-06; drawing tab 6, N11). Every club place
 * with more than one page shows them as THE shared tab row (`HubTabBar`) under its title, as Accounting and Families
 * already do. The lists below are the one statement of each place's tabs: the place's layout draws them (the More sheet
 * lists the place once, never its tabs — N7). A tab a person cannot open is not in the list; a list of one draws no row (the
 * component's own rule). Each tab lights on its OWN address only (`litTab`, no `views`): an address under a place that is
 * no tab is a RECORD page one level down (a team's History, Rename team addresses, a club schedule read from a season —
 * owner 2026-11-06, the 2026-09-30 rule kept): it keeps its own back arrow and the place draws no tab row over it.
 * ⚰ The Organization hub's tiles (`orgHubDoors`) retired with this: `/org` goes to the first tab the person holds.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */

/** A place's tab, as the shared tab row draws it. */
export type PlaceTab = { id: string; label: string; href: string };

/** Which tab of a place a path is, or null for an address that is no tab (a record page, or a place inside it). */
export function placeTabFor(tabs: readonly PlaceTab[], pathname: string): string | null {
  return litTab(tabs, pathname);
}

/** Rep teams' five tabs: the program's own pages, in their order (Teams · Document templates · Tags, awards and drills · Past
 *  seasons · Setup). A team under Teams is its own place (`teamTabs`); Bring in a coach's team is a page one level down. */
export function repTeamsTabs(base: string, opts: { clubWide?: boolean } = {}): PlaceTab[] {
  // Team Structure Stage 2a (drawing tab 3 note 2): someone limited to some levels has no Tags, awards and drills tab: it is the
  // club's. They keep Setup and read it (whether a coach's invite waits for a yes is their business; only the owner and admins change it).
  const clubWide = opts.clubWide ?? true;
  return programDef('rep-teams', base).pages
    .filter(p => clubWide || p.key !== 'rt-shared-library')
    .map(p => ({ id: p.key, label: p.label, href: p.href }));
}

/** A rep team's five tabs (moved here from the rail, 13i A1): Team page · Roster · Schedule · Tryouts · Coaches. */
export function teamTabs(teamPath: string): PlaceTab[] {
  return [
    { id: 'team', label: 'Team page', href: teamPath },
    { id: 'roster', label: 'Roster', href: `${teamPath}/roster` },
    { id: 'schedule', label: 'Schedule', href: `${teamPath}/schedule` },
    { id: 'tryouts', label: 'Tryouts', href: `${teamPath}/tryouts` },
    { id: 'coaches', label: 'Coaches', href: `${teamPath}/coaches` },
  ];
}

/** A house-league season's tabs: the pages this person can open (`seasonPagesFor`, the one season gate), in its order. */
export function seasonTabs(seasonPath: string, access: Pick<HouseLeagueAccess, 'read' | 'readMoney' | 'email'>): (PlaceTab & { key: SeasonPageKey })[] {
  return seasonPagesFor(access).map(p => ({ id: p.key, key: p.key, label: p.label, href: seasonPageHref(seasonPath, p.segment) }));
}

/** Every page a season has — to ask "is this address a tab at all?" before anyone's access is known. */
const EVERY_SEASON_PAGE = { read: true, readMoney: true, email: true } as const;

/**
 * ⚖ THE PLACE AN ADDRESS IS IN, FROM THE ADDRESS ALONE (Admin header bar Phase 2, owner option 4, 2026-11-07; plan
 * `docs/projects/active/ADMIN_HEADER_BAR_PLAN.md`, "No flash of the wrong name"). The admin's pinned bar names the place
 * you are in and pins its tab row; the place's frame hands it the live parts (the season's name, its switcher and chip,
 * the waiting counts). The bar is drawn ABOVE the frame, so on the server's first paint it has not heard from the frame
 * yet — it asks this, and draws the same placeholder the frame would (the name "Season" until the season loads), so the
 * club's name never shows and swaps. The frame asks this too, so the bar and the frame cannot disagree about whether an
 * address is a place, which tab it is, or who may open it — every gate is in ONE object (`ClubPlaceAccess`), which the bar
 * and every frame build the same way (`useClubPlaceAt`, `components/admin/AdminBarPlace.tsx`).
 * The seven places: Rep teams, a team, a season, Accounting, Families, Organization, Permits (13c).
 * ⚠ Every place added here is a place the bar titles, so its frame must hand the bar its parts (`PlaceFrame`'s `place`).
 *
 * ⚖ PHASE 3 (round 5, owner 2026-11-08, Q1–Q6 as recommended): THE SCREENS WITH NO PLACE OF THEIR OWN name themselves too.
 * A screen with a fixed name (Calendar, Schedules, Notifications, House league's Seasons, the Public site, Plan & billing) is
 * a NAMED SCREEN: a title, no tabs, nothing to hand off. A RECORD PAGE one level down (a schedule, a team's History, one past
 * season, a club schedule read from a season, a child's page) is one too, with its way back; the address
 * gives a placeholder ("Schedule", "Child") and the page hands over its live name, facts and chip (`useHandNamedPlace`).
 * Each carries ITS PAGE'S OWN REFUSAL RULE in `ClubPlaceAccess`: someone the page refuses keeps the club's name over the
 * refusal (Q5), and the page keeps its paper heading wherever this answers null (`TabPageHeader`). Not here: Club setup (Q1,
 * keeps its heading), a team's account in Accounting (a view of Teams, 2026-10-16), the org-wide tournament screens (they
 * name the organization, Q6: `isTournamentOrgScreen`).
 */
export type ClubPlaceAt = {
  /** Which place, and which one of them (`season:{id}`): the frame's hand-off counts only for the same key. */
  key: string;
  /** The place's name, or its placeholder until the frame's data names it. */
  title: string;
  /** The way up, named by where it goes. */
  back?: { href: string; label: string };
  /** The phone's small line: the section a place sits in ("House league"). Desktop has no small line (round 4, D1/D3). */
  facts: readonly string[];
  /** A RECORD's own fact ("Born Mar 14, 2015", a past season's team): on BOTH widths — quiet words beside the name in the
   *  desktop strip, the way a tournament's dates sit (round 5, Q4), and on the phone's small line. */
  detail?: string;
  tabs: readonly PlaceTab[];
  activeId: string;
  /** Names the tab row for a screen reader. */
  ariaLabel: string;
};

/** Who may open which place — every gate `clubPlaceAt` asks, in one object. */
export type ClubPlaceAccess = {
  /** The rail's one gate, capability AND plan (`useOrg().canOpen`): Rep teams and a team, Accounting, Families. */
  canUse: (capability: Capability) => boolean;
  /** The season gate's answer for the member (`useHouseLeagueAccess(null)`), or null before it is known. */
  seasonAccess: Pick<HouseLeagueAccess, 'read' | 'readMoney' | 'email'> | null;
  /** This person's Organization tabs (`orgTabs`), or null where Organization is no place (a one-team workspace). */
  orgTabs: readonly PlaceTab[] | null;
  /** Accounting's club ↔ team loop tabs: the plan carries Rep teams (the Accounting layout's `runsRepTeams`). */
  runsRepTeams: boolean;
  /** The member is limited to some levels (Team Structure Stage 2a): Rep teams' club-wide tabs are absent. */
  limitedToLevels?: boolean;
  /** Accounting's Payouts tab: the club has connected payouts (`clubHasPayouts`, read by the admin layout's server). */
  hasPayouts: boolean;
  /** The Families layout's gate (`canOpenFamilies`): the module, and never a member limited to some team groups. */
  opensFamilies: boolean;
  /** The Permits place (Club Tier 13c, C1): `kitPermitsLink`'s gate answered — the rail row and the bar agree. Absent = no. */
  opensPermits?: boolean;
  /** Communications' own gate (`kitCommunicationsLink`): the bar names it exactly where the sidebar lists it. */
  opensCommunications?: boolean;
  /** Sponsorships' own gate (`kitSponsorshipsLink`, Board Ready Stage 6): the bar names it where the sidebar lists it. */
  opensSponsorships?: boolean;
  /** Events' own gate (`kitEventsLink`, Board Ready Stage 5): the bar names it where the sidebar lists it. */
  opensEvents?: boolean;
  /** Events' Sign-ups tab (Board Ready Stage 7 Session 3, ruling 1): the club has a camp or clinic (the club brief's `camps`). */
  eventsSignups?: boolean;
  /** People's own gate (`kitPeopleLink`, Board Ready Stage 3): the bar names it where the sidebar lists it. */
  opensPeople?: boolean;
  /** People › Setup (Club seats Stage 2C): the owner and admins (`peopleSetupShows`). */
  peopleSetup?: boolean;
  /** Permits & venues › Setup (Club seats Stage 2C, ruling 9): the owner and admins once the club holds a permit (the brief
   *  provider's own read, never inside the brief). */
  permitsSetup?: boolean;
  /* Phase 3's named screens, each its page's own refusal rule (absent = no, so the screen keeps the club's name): */
  /** Calendar: not a Tournament-tier org, and at least one of its programs is this person's (`calendarPrograms`, the API's). */
  opensCalendar?: boolean;
  /** Schedules and a schedule: the plan carries the scheduler AND an owner or admin (`canOpenClubSchedules`, the API's). */
  opensSchedules?: boolean;
  /** The Public site: the plan carries the site AND the capability (the page's `noSite` card and its "not yours"). */
  opensPublicSite?: boolean;
  /** The Public site's Photos tab (Club Website Stage 3, Session 3E): News and Photos on the plan, the photo switch on — the club
   *  brief's Photos count is present exactly then (the switch is the server's; `opensClubPhotos` the rest). */
  opensSitePhotos?: boolean;
  /** The Public site's Trophy case tab (Club Website Stage 8, Session 8A): an owner or club admin who opens the site
   *  (`mayKeepTrophyCase`, the trophy route's own door). */
  opensTrophyCase?: boolean;
  /** Plan & billing: the owner (BillingKit's "not yours"; the route sends a team workspace away). */
  opensBilling?: boolean;
  /** A Tournament-plan organization's Settings & access tabs (`tournamentSettingsTabs`, navigation Phase 2 Part B, E3 + P1),
   *  or null where the organization's settings live in the club portal (every other plan: P2, one home per setting). */
  tournamentSettingsTabs?: readonly PlaceTab[] | null;
};

/** One of Phase 3's screens: a name and, for a record, its way back — no tab row (round 5). */
const namedScreen = (key: string, title: string, more: Partial<ClubPlaceAt> = {}): ClubPlaceAt =>
  ({ key, title, facts: [], tabs: [], activeId: '', ariaLabel: title, ...more });

/** Is this address the place's own, or under it (never a sibling that merely starts with the same letters)? */
const isAtOrUnder = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** A place with no way up and no small line beyond the club: its name says what its tab row is. */
const flatPlace = (key: string, title: string, tabs: readonly PlaceTab[], activeId: string | null): ClubPlaceAt | null =>
  activeId ? { key, title, facts: [], tabs, activeId, ariaLabel: title } : null;

export function clubPlaceAt(pathname: string, base: string, {
  canUse, seasonAccess, orgTabs, runsRepTeams, hasPayouts, opensFamilies, limitedToLevels = false, opensPermits = false, opensCommunications = false, opensSponsorships = false,
  opensEvents = false, eventsSignups = false, opensPeople = false, peopleSetup = false, permitsSetup = false, opensCalendar = false, opensSchedules = false, opensPublicSite = false, opensSitePhotos = false, opensTrophyCase = false, opensBilling = false,
  tournamentSettingsTabs = null,
}: ClubPlaceAccess): ClubPlaceAt | null {
  // ⚖ A TOURNAMENT-ONLY ORGANIZATION'S SETTINGS & ACCESS IS A PLACE (navigation Phase 2 Part B, E3 + P1, owner 2026-11-09 /
  // 2026-11-10): Members · Payouts · PDF settings · Web address as its tab row, as Organization is a club's. Only the person's
  // own tabs; one tab draws no row. The audit log is a record page one level down, "← Members". The Settings & access address
  // itself is the door to the first tab (its page), and Plan & billing is the foot's row, no tab (as a club's is).
  const settingsAccess = `${base}/tournaments/settings`;
  if (tournamentSettingsTabs && isAtOrUnder(pathname, settingsAccess) && isTournamentOrgScreen(pathname, base)) {
    const membersTab = tournamentSettingsTabs.find(t => t.id === 'members');
    if (membersTab && isAtOrUnder(pathname, `${membersTab.href}/audit`)) {
      return namedScreen('tsettings-audit', 'Audit log', { back: { href: membersTab.href, label: membersTab.label } });
    }
    return flatPlace('tsettings', SETTINGS_ACCESS_TITLE, tournamentSettingsTabs, placeTabFor(tournamentSettingsTabs, pathname));
  }
  // Permits & venues (Club Tier 13c, C1 = A; Club seats Stage 1, ask 1): Permits · Venues as its tab row. An address under it
  // that is no tab renders alone (a record page one level down: the venue's own page, Stage 1B).
  const permits = `${base}/permits`;
  if (isAtOrUnder(pathname, permits)) {
    if (!opensPermits) return null;
    // A venue's own page (Club seats 1B, ruling 4): a record one level down, "← Venues", no tab row. The page hands over
    // the venue's name once it has read it (`useHandNamedPlace`).
    const venues = venuesHref(base);
    if (pathname.startsWith(`${venues}/`)) {
      return namedScreen(`venue:${pathname.slice(venues.length + 1).split('/')[0]}`, 'Venue', { back: { href: venues, label: VENUES_TAB_LABEL } });
    }
    const tabs = permitsTabs(base, { setup: permitsSetup });
    return flatPlace('permits', PERMITS_PLACE_TITLE, tabs, placeTabFor(tabs, pathname));
  }
  // Communications (Club Communications Stage 1): one page, so no tab row (N11), as Permits. Not its place = the club's name.
  const comms = `${base}/${COMMUNICATIONS_SEGMENT}`;
  if (isAtOrUnder(pathname, comms)) {
    return opensCommunications
      ? flatPlace(COMMUNICATIONS_SEGMENT, 'Communications', [{ id: COMMUNICATIONS_SEGMENT, label: 'Communications', href: comms }], COMMUNICATIONS_SEGMENT)
      : null;
  }
  // People (Board Ready Stage 3, ruling 3). One person is a record page (A8): "← People" from the address; the page hands over
  // the person's name. Not its place = the club's name.
  const pe = `${base}/${PEOPLE_SEGMENT}`;
  if (isAtOrUnder(pathname, pe)) {
    if (!opensPeople) return null;
    const personId = peoplePersonId(pathname, base);
    if (personId) return namedScreen(`person:${personId}`, 'Person', { back: { href: pe, label: 'People' }, facts: ['People'] });
    const tabs = peopleTabs(base, { setup: peopleSetup });
    return flatPlace(PEOPLE_SEGMENT, 'People', tabs, placeTabFor(tabs, pathname));
  }
  // Sponsorships (Board Ready Stage 6, ask 12): five tabs (Report since Club Website Stage 5C). Not its place = the club's name.
  const sp = `${base}/${SPONSORSHIPS_SEGMENT}`;
  if (isAtOrUnder(pathname, sp)) {
    if (!opensSponsorships) return null;
    // One deal is a record page (A8): "← Deals" from the address; the page hands over the business, its line and its pill.
    const dealId = sponsorshipsDealId(pathname, base);
    if (dealId) return namedScreen(`deal:${dealId}`, 'Deal', { back: { href: sp, label: 'Deals' }, facts: ['Sponsorships'] });
    // The sponsorship form is a page one level under Setup, named as the season's sign-up form is: "← Setup │ Sponsorship
    // form" in the bar, no tab row, and no title or back link repeated in the page (owner 2026-11-23).
    // One sponsor's report page (Club Website Stage 5, 5C; drawing tab 7): a record under the Report tab, "← Report │ business".
    const reportOf = sponsorshipsReportSponsorId(pathname, base);
    if (reportOf) return namedScreen(`sponsor-report:${reportOf}`, 'Sponsor report', { back: { href: `${sp}/report`, label: 'Report' }, facts: ['Sponsorships'] });
    if (pathname === `${sp}/setup/form`) return namedScreen('sponsorship-form', 'Sponsorship form', { back: { href: `${sp}/setup`, label: 'Setup' }, facts: ['Sponsorships'] });
    const tabs = sponsorshipsTabs(base);
    return flatPlace(SPONSORSHIPS_SEGMENT, 'Sponsorships', tabs, placeTabFor(tabs, pathname));
  }
  // Events (Board Ready Stage 5, Part 1): one page, so no tab row (N11). One event is a record page one level down,
  // "← Events │ name" (Part 1 ask 2); the page hands over its name and its kind · day line. Not its place = the club's name.
  const ev = `${base}/${EVENTS_SEGMENT}`;
  if (isAtOrUnder(pathname, ev)) {
    if (!opensEvents) return null;
    const eventId = eventsEventId(pathname, base);
    if (eventId) return namedScreen(`event:${eventId}`, 'Event', { back: { href: ev, label: 'Events' } });
    // Part 3 Session 3: one event's sign-up questions, one level under its page ("← Event │ Sign-up questions").
    const asked = /^([^/]+)\/questions$/.exec(pathname.startsWith(`${ev}/`) ? pathname.slice(ev.length + 1) : '');
    if (asked) return namedScreen(`event-questions:${asked[1]}`, 'Sign-up questions', { back: { href: `${ev}/${asked[1]}`, label: 'Event' } });
    // Stage 7 Session 3 (ruling 1): once the club has a camp or clinic, Events and Sign-ups are its tab row. Sign-ups' own address
    // answers either way (a bookmark, the Needs attention line), lit as its tab only when the row is drawn.
    if (pathname === `${ev}/${EVENTS_SIGNUPS_SEGMENT}`) {
      return eventsSignups ? flatPlace(EVENTS_SEGMENT, 'Events', eventsTabs(base), EVENTS_SIGNUPS_SEGMENT) : namedScreen('events-sign-ups', 'Sign-ups', { back: { href: ev, label: 'Events' } });
    }
    return pathname === ev ? flatPlace(EVENTS_SEGMENT, 'Events', eventsSignups ? eventsTabs(base) : [{ id: EVENTS_SEGMENT, label: 'Events', href: ev }], EVENTS_SEGMENT) : null;
  }
  // ── Phase 3's named screens (round 5): one address each, the page's own gate. ──
  if (pathname === `${base}/calendar`) return opensCalendar ? namedScreen('calendar', 'Calendar') : null;
  if (pathname === `${base}/notifications`) return namedScreen('notifications', 'Notifications');
  const site = `${base}/public-site`;
  // The place's own addresses are its tabs' (never anything else under it: the site's preview is not a tab).
  if (publicSiteTabs(base, { editor: true, photos: true, trophies: true }).some(t => t.href === pathname)) {
    // ⚖ Club Website Stage 3, Session 3E (and 4B, 8A): the Public site's tabs are the person's own. With the editor alone it
    // stays the named screen it was (one tab draws no row); a News and Photos holder without the editor gets News and Photos.
    const tabs = publicSiteTabs(base, { editor: opensPublicSite, photos: opensSitePhotos, trophies: opensTrophyCase });
    if (pathname === site && opensPublicSite && tabs.length === 1) return namedScreen('public-site', 'Public site');
    return flatPlace('public-site', 'Public site', tabs, placeTabFor(tabs, pathname));
  }
  if (pathname === `${base}/org/billing`) return opensBilling ? namedScreen('billing', PLAN_BILLING_TITLE) : null;
  const schedules = `${base}/schedules`;
  if (isAtOrUnder(pathname, schedules)) {
    if (!opensSchedules) return null;
    if (pathname === schedules) return namedScreen('schedules', 'Schedules');
    const scheduleId = pathname.slice(schedules.length + 1);
    // A schedule: the record, "← Schedules"; its name and state chip come from the page (`useHandNamedPlace`).
    return /^[^/]+$/.test(scheduleId)
      ? namedScreen(`schedule:${scheduleId}`, 'Schedule', { back: { href: schedules, label: 'Schedules' } })
      : null;
  }
  // A team is a place of its own inside Rep teams (its five tabs, "← Teams"), so it is asked before Rep teams. Rep teams'
  // own gate (its layout's): someone who cannot open Rep teams sees the refusal there, under the club's name.
  const teams = `${base}/rep-teams/teams/`;
  if (pathname.startsWith(teams)) {
    const teamId = pathname.slice(teams.length).split('/')[0];
    if (!teamId || !canUse(PROGRAM_CAPABILITY['rep-teams'])) return null;
    const teamPath = `${teams}${teamId}`;
    const tabs = teamTabs(teamPath);
    const tab = placeTabFor(tabs, pathname);
    // The team's History and one past season are record pages (A8): no tab row, their own way back. The team's name comes
    // from the page; until it does, "Team" (the team place's own placeholder) and, on the phone's line, "Rep teams".
    if (!tab) {
      const rest = pathname.slice(teamPath.length);
      if (rest === '/history') {
        return namedScreen(`team-history:${teamId}`, 'History', { back: { href: teamPath, label: 'Team' }, facts: ['Rep teams'] });
      }
      const year = /^\/history\/([^/]+)$/.exec(rest)?.[1];
      return year
        ? namedScreen(`team-year:${year}`, 'Season', { back: { href: `${teamPath}/history`, label: 'History' }, facts: ['Rep teams'] })
        : null;
    }
    return {
      key: `team:${teamId}`,
      title: 'Team',
      back: { href: `${base}/rep-teams`, label: 'Teams' },
      // No group on this line: on a phone "Rep teams · group" plus the chip measured too long (the drawing), and the desktop
      // has no small line at all since round 4 (D3, 2026-11-08) — the group stays in Team details.
      facts: ['Rep teams'],
      tabs,
      activeId: tab,
      ariaLabel: 'Team pages',
    };
  }
  if (isAtOrUnder(pathname, `${base}/rep-teams`)) {
    if (!canUse(PROGRAM_CAPABILITY['rep-teams'])) return null;
    // Bring in a coach's team (Club seats Stage 5B, ask 4): a page one level under Teams, opened from Add a team; no tab row.
    if (pathname === `${base}/rep-teams/bring-in`) {
      return namedScreen('rep-teams-bring-in', BRING_IN_PAGE_TITLE, { back: { href: `${base}/rep-teams`, label: 'Teams' }, facts: ['Rep teams'] });
    }
    const tabs = repTeamsTabs(base, { clubWide: !limitedToLevels });
    return flatPlace('rep-teams', 'Rep teams', tabs, placeTabFor(tabs, pathname));
  }
  const league = `${base}/house-league`;
  if (pathname.startsWith(`${league}/seasons/`)) {
    // In the season when ANY of its pages is this person's — the season gate's own answer, not the program's
    // capability: a treasurer holds no House league yet reads a season's Money through the club's Accounting
    // (`readMoney = opens || holdsBooks`), and keeps the season's name and its way back (/review, 2026-11-07).
    if (!seasonAccess || !(seasonAccess.read || seasonAccess.readMoney || seasonAccess.email)) return null;
    const seasonId = pathname.slice(`${league}/seasons/`.length).split('/')[0];
    if (!seasonId) return null;
    const seasonPath = `${league}/seasons/${seasonId}`;
    // The club's schedule read from a season: a record page under the season's Schedule tab (the season frame steps aside
    // for it), back to "House league's time"; its own gate is the house league's read (the page's `hasAccess`).
    const clubSchedule = /^\/club-schedule\/([^/]+)$/.exec(pathname.slice(seasonPath.length))?.[1];
    if (clubSchedule) {
      return seasonAccess.read
        ? namedScreen(`club-schedule:${clubSchedule}`, 'Schedule', {
          back: { href: `${seasonPath}/schedule?time=1`, label: LEAGUE_TIME_WORDS.club.back },
          facts: [LEAGUE_TIME_WORDS.club.eyebrow],
        })
        : null;
    }
    // The season's sign-up form (Board Ready Stage 4, drawing tab 1): one level down from the Overview's Registration
    // block, so the bar reads "← Overview" and names the page. Read by anyone who can open the season.
    if (pathname === `${seasonPath}/form`) {
      return seasonAccess.read
        ? namedScreen(`season-form:${seasonId}`, 'Sign-up form', { back: { href: seasonPath, label: 'Overview' }, facts: ['House league'] })
        : null;
    }
    const tab = placeTabFor(seasonTabs(seasonPath, EVERY_SEASON_PAGE), pathname);
    if (!tab) return null;
    return {
      key: `season:${seasonId}`,
      title: 'Season',
      // Someone who reads only the season's Money (the treasurer, through Accounting) can't open House league: their way back is
      // Accounting, never a wall (Club seats Stage 4, drawing tab "Who refunds").
      back: !seasonAccess.read && seasonAccess.readMoney ? { href: `${base}/accounting`, label: 'Accounting' } : { href: league, label: 'House league' },
      facts: ['House league'],
      // The pages this person can open (`seasonPagesFor`, the one season gate). Before the member is known the whole
      // place is null (above), never a place with no tabs.
      tabs: seasonTabs(seasonPath, seasonAccess),
      activeId: tab,
      ariaLabel: 'Season pages',
    };
  }
  // House league's list of seasons, named after its place (Club seats Stage 5, name 1; "Seasons" until then): its page's
  // gate is the house league's read (`NotYours page="houseLeague"`).
  if (pathname === league) return seasonAccess?.read ? namedScreen('hl-seasons', 'House league') : null;
  if (isAtOrUnder(pathname, `${base}/accounting`)) {
    // The Accounting layout's gate (`canOpenModule`, capability AND plan): someone refused sees the refusal, not the tabs.
    // No fiscal year in the bar (A6): the Year pill in each tab's toolbar keeps it.
    if (!canUse(PROGRAM_CAPABILITY.accounting)) return null;
    // Owed to the club (Club seats Stage 4, ruling 8): the list behind the tile of that name, one level down ("← Accounting").
    if (pathname === `${base}/accounting/owed`) return namedScreen('accounting-owed', 'Owed to the club', { back: { href: `${base}/accounting`, label: 'Accounting' } });
    // An address that is no tab (no page, or the loop's addresses on a club with no rep teams) renders alone.
    const tabs = accountingTabs(base, { runsRepTeams, hasPayouts });
    return flatPlace('accounting', 'Accounting', tabs, placeTabFor(tabs, pathname));
  }
  if (isAtOrUnder(pathname, `${base}/families`)) {
    // Its layout's gate: someone refused (incl. a member limited to some team groups) sees the refusal under the club's name.
    if (!opensFamilies) return null;
    // A child's page (Stage 14 S5) is a record page (A8): "← Families" from the address; the page hands over the child's
    // name, the household it was opened from (`?from=`, data, not the address), the date of birth and the season chip.
    if (isFamiliesChildPage(pathname, base)) {
      const childId = pathname.slice(`${base}/families/children/`.length);
      return namedScreen(`child:${childId}`, 'Child', { back: { href: `${base}/families`, label: 'Families' } });
    }
    // A family's address lights Families (a record OVER the tab, `views`); any other address under it lights Families too.
    // The name is the place's own (the frame hands it on unchanged): `FAMILY_LIST_WORDS.title`, spelled here so the nav
    // module does not load the Families word book for one word.
    const tabs = familiesTabs(base);
    return flatPlace('families', 'Families', tabs, placeTabFor(tabs, pathname) ?? 'families');
  }
  if (pathname.startsWith(`${base}/org/`) && orgTabs) {
    // Only the person's own tabs: Plan & billing (`/org/billing`) is no tab (13i Ask 4 = B), nor is a page they cannot
    // open — each renders alone with its own header. One tab draws no row (the bar's rule).
    return flatPlace('org', 'Organization', orgTabs, placeTabFor(orgTabs, pathname));
  }
  return null;
}

/**
 * ⚖ A10 + ROUND 5 Q6 (owner 2026-11-07 / 2026-11-08): THE ORG-WIDE TOURNAMENT SCREENS NAME THE ORGANIZATION, in a club and a
 * tournament-only organization alike, never the event the tournament context happened to pick. Event pages name the event.
 * Listed one by one, because `settings/` is not all the organization's: Event settings (`settings/event`), the event's own
 * Notifications (`settings/notifications`, "mute this tournament") and `settings/registration-fields` (a redirect into Event
 * settings) are the EVENT's. The list, archives, the Settings & access hub, Members, Plan & billing, Payouts, PDF settings
 * and Web address (Part B, P1) are the organization's. ⚖ Navigation Phase 2 Part B (E3, T1): these screens also take the
 * ORGANIZATION'S sidebar — a club's own, or a tournament-only organization's short one — never the event's.
 */
const TOURNAMENT_ORG_SCREENS = ['manage', 'archives', 'sponsors', 'settings/members', 'settings/subscription', 'settings/payouts', 'settings/pdf', 'settings/web-address'] as const;
export function isTournamentOrgScreen(pathname: string, base: string): boolean {
  const path = pathname.replace(/\/+$/, '');
  const t = `${base}/tournaments`;
  return path === `${t}/settings` || TOURNAMENT_ORG_SCREENS.some(s => isAtOrUnder(path, `${t}/${s}`));
}

/** ⚖ One of the EVENT's own pages (navigation Phase 2 Part B): a tournament address that is not the organization's. The event
 *  heads the sidebar there, the strip says "Events" and names the page, and the tab title carries the event's name. */
export function isTournamentEventPath(pathname: string, base: string): boolean {
  return isAtOrUnder(pathname.replace(/\/+$/, ''), `${base}/tournaments`) && !isTournamentOrgScreen(pathname, base);
}

/** The Tournaments list (and its old Past tournaments address): `manage` and `archives`. */
export function isTournamentListPath(pathname: string, base: string): boolean {
  const path = pathname.replace(/\/+$/, '');
  return isAtOrUnder(path, `${base}/tournaments/manage`) || isAtOrUnder(path, `${base}/tournaments/archives`);
}

/**
 * ⚖ THE PHONE'S BAR (One app C1-C, ask 5, owner 2026-12-19, amending 2026-11-10 for the PHONE only): is this address one the
 * TOURNAMENT bar belongs to? Every address under `/tournaments` wears it, EXCEPT the Tournaments LIST (`manage`, `archives`)
 * in a club, which wears the CLUB's bar (the list is the club's, one level above the events; an opened event wears the
 * event's). A tournament-only organization has no club bar, so its list keeps the tournament bar. The organization's other
 * tournament screens (settings, members, sponsors, ...) are NOT the list and keep the tournament bar, as today. The computer's
 * sidebar is `isTournamentEventShell` and does not read this.
 */
export function isTournamentPhoneBarPath(pathname: string, base: string, { tournamentOnly }: { tournamentOnly: boolean }): boolean {
  if (!isAtOrUnder(pathname.replace(/\/+$/, ''), `${base}/tournaments`)) return false;
  return tournamentOnly || !isTournamentListPath(pathname, base);
}

/**
 * ⚖ THE STRIP'S TWO PAGES (One app C1-C, G1 + asks 2 and 3, owner 2026-12-19): the "teams to review" strip's standing
 * worklist action shows on the tournament Dashboard and Teams (`registrations`) only. Matched on the page part, never the org
 * prefix (the org context can lag a cross-org navigation).
 */
export function isStripStandingPage(pathname: string): boolean {
  return /\/admin\/tournaments\/(dashboard|registrations)\/?$/.test(pathname.split(/[?#]/)[0]);
}

/**
 * ⚖ THE EVENT'S SHELL (owner 2026-11-10, amending Part B's T1): the event heads the sidebar, the strip says "Events", and the
 * foot offers the Club door. It is on the event's own pages, AND on the Tournaments list in a CLUB that has an event to
 * show — the list is the tournament admin's, reached by the switcher's "All tournaments". A tournament-only organization keeps
 * its own short sidebar on the list (it has Settings & access beside it). A club with no event yet wears the shell too (owner
 * 2026-11-11, amending 2026-11-10): the foot's Tournaments door must not change what it does after the first tournament.
 * `isTournamentOrgScreen` still decides what shows an event's dates and chip and what the tab title names: the list shows
 * neither, though the event heads the sidebar.
 * ⚖ A TOURNAMENT-ONLY ORGANIZATION'S SETTINGS & ACCESS AND PLAN & BILLING KEEP THE EVENT'S SIDEBAR (owner 2026-11-11, amending
 * Part B's E3): choosing either from the foot must not swap the sidebar for another one. Only with an event to show, and only
 * there — a club's `/tournaments/settings/*` addresses redirect to its own Organization pages, and the list is the one screen
 * a tournament-only organization still gives its short sidebar.
 */
export function isTournamentEventShell(pathname: string, base: string, { tournamentOnly, hasEvent }: { tournamentOnly: boolean; hasEvent: boolean }): boolean {
  if (isTournamentEventPath(pathname, base)) return true;
  // ⚖ A club's list wears the shell with or without an event (owner 2026-11-11): the Tournaments door must behave the same
  // before and after the first tournament. With no event the sidebar is the club's cell, the list's one row and the Club door.
  if (isTournamentListPath(pathname, base)) return !tournamentOnly;
  if (!hasEvent) return false;
  return tournamentOnly && isTournamentOrgScreen(pathname, base);
}

/** The organization's Settings & access, on the Tournament plans: one name for its sidebar row, its place and its door. */
export const SETTINGS_ACCESS_TITLE = 'Settings & access';

/** Who may open which of a Tournament-plan organization's Settings & access tabs — each tab its page's own gate. */
export type TournamentSettingsAccess = {
  /** Members: the owner, or a role holding `module_members` on a plan that carries it (the sidebar's `canSeeMembers`). */
  members: boolean;
  /** Payouts: online payments are on, the person may see payouts, and the plan offers them or an account exists (the
   *  payouts route's own gate, read by the admin layout's server so the tab row is right on the first paint). */
  payouts: boolean;
  /** PDF settings: `canOpenPdfSettings`, the club's Organization tab's own rule. */
  pdf: boolean;
};

/**
 * ⚖ A TOURNAMENT-ONLY ORGANIZATION'S SETTINGS & ACCESS TABS (navigation Phase 2 Part B; E3 as drawn, P1 = the fourth tab,
 * owner 2026-11-10): Members · Payouts · PDF settings · Web address, the person's own only. Web address is everyone's who
 * reaches the place (the owner changes it; anyone else reads it). Empty = no Settings & access row at all.
 */
export function tournamentSettingsTabs(base: string, access: TournamentSettingsAccess): PlaceTab[] {
  const t = `${base}/tournaments/settings`;
  const tabs: (PlaceTab | false)[] = [
    access.members && { id: 'members', label: membersLabelFor('tournament'), href: `${t}/members` },
    // Club seats Stage 2 (ruling 2): one name, Online payments; the id and address keep `payouts`.
    access.payouts && { id: 'payouts', label: 'Online payments', href: `${t}/payouts` },
    access.pdf && { id: 'pdf', label: 'PDF settings', href: `${t}/pdf` },
  ];
  const own = tabs.filter((x): x is PlaceTab => Boolean(x));
  // The address alone is no reason to open the place: a person with none of its pages has no Settings & access.
  return own.length ? [...own, { id: 'web-address', label: WEB_ADDRESS_WORDS.tabName, href: `${t}/web-address` }] : [];
}

/**
 * ⚖ ONE LIT ROW IN THE EVENT'S SIDEBAR, and the strip names it (E2, navigation Phase 2 Part B): the row whose page this is,
 * at any depth — the most specific key wins (`settings/event` over a shorter one), and Plan & billing, the foot's more
 * specific door, takes the light from a row its page sits under. The sidebar lights it; the strip says its words.
 */
export function litTournamentRow(pathname: string, base: string, keys: readonly string[], billingLink: KitLink | null): string | null {
  const t = `${base}/tournaments/`;
  const lit = keys
    .filter(key => isAtOrUnder(pathname.replace(/\/+$/, ''), `${t}${key}`))
    .sort((a, b) => b.length - a.length)[0];
  if (!lit) return null;
  return isKitLinkActiveAmong(pathname, { key: lit, label: lit, href: `${t}${lit}` }, [billingLink]) ? lit : null;
}

/**
 * ⚖ THE ORGANIZATION'S TOURNAMENT SCREENS THE STRIP NAMES ON A COMPUTER (E2 + E3 + T1, navigation Phase 2 Part B): the
 * Tournaments list (archives goes to it), and Plan & billing on a Tournament plan. Settings & access is a place
 * (`clubPlaceAt`). Null for any other address. Since navigation Phase 3 (2026-11-11) the phone bar names
 * them too, with no event line under the name (R3).
 */
export function tournamentOrgScreenName(pathname: string, base: string): string | null {
  const t = `${base}/tournaments`;
  if (isAtOrUnder(pathname, `${t}/manage`) || isAtOrUnder(pathname, `${t}/archives`)) return 'Tournaments';
  if (isAtOrUnder(pathname, `${t}/settings/subscription`)) return PLAN_BILLING_TITLE;
  if (isAtOrUnder(pathname, `${t}/sponsors`)) return TOURNAMENT_SPONSORS_TITLE;
  return null;
}

/** A tournament-only organization's Sponsors page (Public tournament pages Part 3, ruling 2): one name for its row and page. */
export const TOURNAMENT_SPONSORS_TITLE = 'Sponsors';

/**
 * Its row (the short sidebar, the event's foot, a tournament's Sponsors section's door) or null. `opens` is
 * `opensTournamentSponsorList` asked in the browser with the server's tournament-ticks fact (`useTournamentSponsorsLink`), the
 * rule the page's layout and its routes ask.
 */
export function kitTournamentSponsorsLink({ base, opens, isCanceled }: { base: string; opens: boolean; isCanceled: boolean }): KitLink | null {
  if (!opens || isCanceled) return null;
  return { key: 'sponsors', label: TOURNAMENT_SPONSORS_TITLE, href: `${base}/tournaments/sponsors`, icon: Handshake };
}

/** The Organization tab a person without Members reads in its place: who runs the club, names and roles only (13a R1).
 *  ⚖ ONE NAME FOR BOTH VIEWS (Club seats Stage 2, ruling 2): the owner's people tab is "The board" too (`membersLabelFor`). */
export const ORG_BOARD_TAB_LABEL = membersLabelFor('club');

/**
 * Organization's tabs (13i Ask 3 = A, Ask 4 = B): the person's `kitOrgLinks` in their order and nothing else — Plan &
 * billing stays a foot row, Tournaments a program, the Coaches Portal a foot door. ⚖ THE BOARD (owner 2026-11-06, 13i
 * Session A): a person with no Members tab (anyone but the owner on a club, once Members is not theirs) reads "The board"
 * in Members' place, so 13a's R1 ("who runs the board, names only") keeps the home the retired hub gave it.
 */
export function orgTabs({ base, orgLinks, showsBoard }: { base: string; orgLinks: readonly KitLink[]; showsBoard: boolean }): PlaceTab[] {
  const tabs = orgLinks.map(l => ({ id: l.key, label: l.label, href: l.href }));
  return showsBoard ? [{ id: 'org/board', label: ORG_BOARD_TAB_LABEL, href: `${base}/org/board` }, ...tabs] : tabs;
}

/** Does this person read "The board" tab? Not the owner (Members is always theirs), not a one-team workspace (its staff
 *  page is its own), and only when Members is not among their tabs. */
export function showsOrgBoard({ role, orgLinks, isTeamWorkspace }: { role: string | null | undefined; orgLinks: readonly KitLink[]; isTeamWorkspace: boolean }): boolean {
  return !!role && role !== 'owner' && !isTeamWorkspace && !orgLinks.some(l => l.key === 'org/members');
}
