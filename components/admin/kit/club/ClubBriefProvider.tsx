'use client';
/**
 * ClubBriefProvider — the morning brief, read ONCE for the whole kit frame (Club Tier Stage 1,
 * screens session). The hub's "This morning" strip, the desktop rail's waiting counts and the phone
 * bar's all read this one answer, and so does the plan-aware program ORDER (the brief's `shape`:
 * what the club runs). Three readers, one fetch, one set of numbers — a rail that said "3 waiting"
 * beside a hub that said 2 would be the two-navs drift the coaches portal already paid for once.
 *
 * Mounted by `AdminChrome` round the whole frame. It reads again whenever you come back to the hub
 * (the page whose job is "what waits this morning"), so the counts there are never a visit stale.
 *
 * ⚠ Before the first answer the ORDER is still right: the admin layout reads the club's shape on the server and hands it
 * down as `seedShape` (navigation Phase 1 Part B, owner 2026-11-09), so the rows and the foot's Tournaments door are in the
 * server's HTML and nothing moves when the brief lands. `initialShape` is the seed, or the guess for a render with no seed (a test, a
 * failed server read): what the org itself says (a League plan runs its house league by definition) and the tournaments
 * the shell already holds.
 */
import { createContext, useCallback, useContext, useEffect, useEffectEvent, useMemo, useState, type ReactNode } from 'react';
import { useFreshOnReturn } from '@/lib/hooks/useFreshOnReturn';
import { usePathname } from 'next/navigation';
import { useOrg } from '@/lib/org-context';
import { useTournament } from '@/lib/tournament-context';
import { isTournamentOnlyWorkspace } from '@/lib/module-entitlements';
import { hasBillingAccess } from '@/lib/roles';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { permitsSetupMayShow } from '@/lib/place-setup';
import type { ClubTaken } from '@/lib/permit-dates-off-view';
import type { AccessAsksCard } from '@/lib/access-asks';
import type { TellFamiliesCardFacts } from '@/lib/league-tell-families';
import type { TeamTimeAsksCard } from '@/lib/team-time-asks';
import { EVENTS_SEGMENT, isAdminProgramKey, repTeamsTabs, type AdminProgramKey, type ClubShape } from '@/lib/admin-kit-nav';
import type { TimeAsksCard } from '@/lib/league-time-handoff';

export type BriefKey = 'tryoutApplications' | 'paymentRequests' | 'installmentsDue' | 'assistantCoaches' | 'teamMoves' | 'campSignups' | 'familyDuplicates' | 'familyChildDuplicates' | 'peopleDuplicates' | 'leagueRegistrations' | 'clubPhotos' | 'clubNews';

export type ClubBrief = {
  /** Read with the hub's own parts (Lighter page loads 4c): the payout-held line, the installments card and the asks for
   *  time are present only then. Off the hub the brief leaves them out. */
  hub?: true;
  asOf: string;
  /** A key is present only where the person can act on it; a present 0 means nothing waits. ⚠ Except `installmentsDue`, which
   *  is read only with the hub's parts: off the hub its absence means NOT READ, so never treat it there as 0 (4c /review). */
  counts: Partial<Record<BriefKey, number>>;
  shape: ClubShape;
  /** Present (true) only for someone who opens Public site · Photos while the photo switch is on. */
  sitePhotos?: boolean;
  /** Present (true) only for someone who opens Events while the club has a camp or clinic (Board Ready Stage 7 Session 3,
   *  ruling 1): Events' bar grows its Sign-ups tab exactly then. */
  camps?: boolean;
  /** Present only for someone who can open Rep Teams. */
  teams?: { active: number; groups: number };
  detail: {
    tryoutApplications?: { teams: number; oldest: { teamId: string; programYearId: string } | null };
    /** `holdingPayout`: waiting requests the club's answer is the one thing between a team and its
     *  end-of-season payout (Stage 3a, Ask 5b) — named on the door card. */
    paymentRequests?: { oldestDays: number | null; holdingPayout?: number };
    /** `sent`: payments coaches say are on the way; `overdue`: the overdue band inside the count. */
    installmentsDue?: { sent: number; overdue?: number };
  };
  /** Stage 13d (A4): house league seasons asking for time — owners and admins on a plan with the club's schedule, only while
   *  a live season asks with no time given (absent otherwise and when the read failed). */
  timeAsks?: TimeAsksCard;
  /** Club seats Stage 4 (rulings 2, 4): members' asks for access — owners and whoever manages members, only while one waits. */
  accessAsks?: AccessAsksCard;
  /** Club seats Stage 4 (ruling 14): teams asking for field time — the people who hand rep teams time, only while one waits. */
  teamTimeAsks?: TeamTimeAsksCard;
  /** Club seats Stage 4 (ruling 10): seasons taking sign-ups — whoever holds Website and announcements and can't open a season, only
   *  until an every-family email has gone out since registration opened. */
  tellFamilies?: TellFamiliesCardFacts;
};

type State = { orgSlug: string | null; status: 'loading' | 'ready' | 'error'; brief: ClubBrief | null };

type ClubBriefValue = {
  status: State['status'];
  brief: ClubBrief | null;
  /** What the club runs — the brief's answer, or the org's own facts until it arrives. */
  shape: ClubShape;
  /**
   * "Outside the permit · N" (Club Tier 13c Session B, C3 = A): the bookings the club's permits' dates off took, each once.
   * Null when nothing is outside a permit, before it is read, when it fails, and for anyone but the owner and an unscoped
   * club admin. ⚖ ITS OWN READ, asked only after the brief has answered (owner 2026-11-08, the measured gate: it costs one
   * small read for a club with no date off ahead, about sixteen for one with) — so it never holds up the brief's counts.
   */
  outside: ClubTaken | null;
  /**
   * Permits & venues' Setup tab (Club seats Stage 2C, ruling 9): the owner or an admin, on a plan with permits, once the club
   * holds one. ⚖ ITS OWN READ, never inside the brief (the measured gate above), and asked only while the reader is in Permits &
   * venues, the one place the tab shows; it keeps its last answer after leaving. False before it answers and when it fails.
   */
  permitsSetup: boolean;
  reload: () => void;
};

const ClubBriefContext = createContext<ClubBriefValue | null>(null);

export function ClubBriefProvider({ children, seedShape }: { children: ReactNode; seedShape?: ClubShape }) {
  const pathname = usePathname();
  const { currentOrg, userRole, userCapabilities, opensEveryTournament } = useOrg();
  const { tournaments } = useTournament();
  const orgSlug = currentOrg?.slug ?? null;
  const base = orgSlug ? `/${orgSlug}/admin` : null;
  const onHub = pathname === base;
  // A tournament-only workspace has no club hub and no program order to feed — but its OWNER still owes fee invoices
  // (Fee invoice alerts, Part 2, owner ruling 2026-11-05), so the read stays on for the person with the billing door and
  // for no one else there. A cancelled one has nothing to act on (every program is closed until it pays again).
  const enabled = !!currentOrg && currentOrg.subscriptionStatus !== 'canceled'
    && (!isTournamentOnlyWorkspace(currentOrg) || hasBillingAccess(userRole, userCapabilities));

  const [state, setState] = useState<State>({ orgSlug: null, status: 'loading', brief: null });
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce(n => n + 1), []);
  // Back after a minute away: every waiting count the rail, the bar and the Overview show (One app C2-A). Inside an event the bar
  // shows the event's own, which it reads itself, so this heavier one is left alone there.
  useFreshOnReturn(reload, { enabled, paused: !!base && pathname.startsWith(`${base}/tournaments/`), alone: true });
  // Count ARRIVALS on the hub, not every change of "am I on it" — leaving the hub needs no new numbers
  // (the rail keeps the ones it has), and keying the read on the bare boolean fetched again on the way out.
  const [wasOnHub, setWasOnHub] = useState(onHub);
  const [hubArrivals, setHubArrivals] = useState(0);
  if (onHub !== wasOnHub) {
    setWasOnHub(onHub);
    if (onHub) setHubArrivals(n => n + 1);
  }

  // ⚖ The hub's own parts only on the hub (Lighter page loads 4c): every other admin page's read leaves out the ~110 database
  // requests of what only the hub draws. Read when the read starts — being on the hub is not itself a reason to read again
  // (an arrival is, and leaving needs no new numbers).
  const briefUrl = useEffectEvent((slug: string) =>
    `/api/admin/club-brief?orgSlug=${encodeURIComponent(slug)}${onHub ? '&hub=1' : ''}`);
  useEffect(() => {
    if (!enabled || !orgSlug) return;
    // A late answer for the org you just left must never paint under this one's name.
    let stale = false;
    fetch(briefUrl(orgSlug), { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((brief: ClubBrief) => { if (!stale) setState({ orgSlug, status: 'ready', brief }); })
      .catch(() => { if (!stale) setState(prev => ({ orgSlug, status: 'error', brief: prev.orgSlug === orgSlug ? prev.brief : null })); });
    return () => { stale = true; };
    // `hubArrivals` re-reads on every return to the hub; `nonce` on a "Try again".
  }, [enabled, orgSlug, hubArrivals, nonce]);

  const current = state.orgSlug === orgSlug ? state : { orgSlug, status: 'loading' as const, brief: null };

  // The permits' count rides behind the brief: each new answer of the brief (mount, a return to the hub, Try again) asks
  // again. Owner and admin on a plan with permits only, and an admin only when no tournament ticks limit them: the route
  // refuses one who is limited (`opensEveryTournament`, read by the admin layout; an owner always opens every tournament),
  // so asking would fail silently on every Overview (Team Structure Stage 2a).
  const asksOutside = enabled && !!currentOrg && (userRole === 'owner' || (userRole === 'admin' && opensEveryTournament))
    && hasOrgVenueLibrary(currentOrg.planId) && !isTournamentOnlyWorkspace(currentOrg);
  // …and on LEAVING Permits, where a date off is added or a booking's permit changes: the pill follows the change on the
  // way out instead of waiting for the next return to the hub (/review 13c B). Leaving, not every visit, as the hub counts.
  const onPermits = !!base && (pathname === `${base}/permits` || pathname.startsWith(`${base}/permits/`));
  const [wasOnPermits, setWasOnPermits] = useState(onPermits);
  const [permitsLeft, setPermitsLeft] = useState(0);
  if (onPermits !== wasOnPermits) {
    setWasOnPermits(onPermits);
    if (!onPermits) setPermitsLeft(n => n + 1);
  }
  const [outside, setOutside] = useState<{ orgSlug: string | null; value: ClubTaken | null }>({ orgSlug: null, value: null });
  const briefAnswer = current.brief;
  useEffect(() => {
    if (!asksOutside || !orgSlug || !briefAnswer) return;
    let stale = false;
    fetch(`/api/admin/org/permits?orgSlug=${encodeURIComponent(orgSlug)}&outside=1`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((r: { outside: ClubTaken | null }) => { if (!stale) setOutside({ orgSlug, value: r.outside ?? null }); })
      // A failed count draws nothing (never a wrong one): the Overview's card and the pill simply wait for the next read.
      .catch(() => { if (!stale) setOutside({ orgSlug, value: null }); });
    return () => { stale = true; };
  }, [asksOutside, orgSlug, briefAnswer, permitsLeft]);
  const outsideNow = asksOutside && outside.orgSlug === orgSlug ? outside.value : null;
  // Does the club hold a permit? The club-time route answers it for exactly the people who may change the setting (the
  // owner and any admin, `permitsSetupMayShow`). Asked on arriving in Permits & venues and on a reload (the Permits page
  // reloads on every add and delete, so the first permit grows the tab).
  const asksHeld = enabled && !!currentOrg && !isTournamentOnlyWorkspace(currentOrg)
    && permitsSetupMayShow({ role: userRole, planId: currentOrg.planId });
  const [held, setHeld] = useState<{ orgSlug: string | null; value: boolean }>({ orgSlug: null, value: false });
  useEffect(() => {
    if (!asksHeld || !onPermits || !orgSlug) return;
    let stale = false;
    fetch(`/api/admin/org-settings/club-time?orgSlug=${encodeURIComponent(orgSlug)}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((r: { hasPermit?: boolean }) => { if (!stale) setHeld({ orgSlug, value: r.hasPermit === true }); })
      // A failed read keeps the last answer for this club (never a wrong "no" mid-visit); for a new club it stays false.
      .catch(() => {});
    return () => { stale = true; };
  }, [asksHeld, onPermits, orgSlug, nonce]);
  // On the Setup page itself its server gate has already proven the permit, so the tab is lit on the first paint (/review 2C).
  const onPermitsSetup = !!base && pathname === `${base}/permits/setup`;
  const permitsSetup = asksHeld && (onPermitsSetup || (held.orgSlug === orgSlug && held.value));
  const initialShape = useMemo<ClubShape>(() => seedShape ?? ({
    runsHouseLeague: currentOrg?.planId === 'league',
    hostsTournaments: tournaments.some(t => t.status !== 'archived'),
  }), [seedShape, currentOrg?.planId, tournaments]);

  const value = useMemo<ClubBriefValue>(() => ({
    status: current.status,
    brief: current.brief,
    shape: current.brief?.shape ?? initialShape,
    outside: outsideNow,
    permitsSetup,
    reload,
  }), [current.status, current.brief, initialShape, outsideNow, permitsSetup, reload]);

  return <ClubBriefContext.Provider value={value}>{children}</ClubBriefContext.Provider>;
}

/**
 * The morning brief and the club's shape. Outside the provider (a test, anything rendered outside the
 * admin frame) it answers "nothing known yet" with the org-less shape, so a caller never has to branch.
 */
export function useClubBrief(): ClubBriefValue {
  return useContext(ClubBriefContext) ?? {
    status: 'loading',
    brief: null,
    shape: { runsHouseLeague: false, hostsTournaments: false },
    outside: null,
    permitsSetup: false,
    reload: () => {},
  };
}

/** Does this person open Public site · Photos? The brief says (false until it answers). The sidebar, the phone, the admin
 *  header, the member window and the two Public site pages all ask here. */
export function useSitePhotos(): boolean {
  return useClubBrief().brief?.sitePhotos === true;
}

/** Events' Sign-ups tab (Board Ready Stage 7 Session 3, ruling 1): the club has a camp or clinic, and this person opens Events. */
export function useEventsSignups(): boolean {
  return useClubBrief().brief?.camps === true;
}

/** Permits & venues' Setup tab (Club seats Stage 2C, ruling 9): the owner or an admin, once the club holds a permit. */
export function usePermitsSetup(): boolean {
  return useClubBrief().permitsSetup;
}

/**
 * The waiting count a program or one of its pages carries on the rail and the phone bar. Rep Teams
 * carries its Teams tab's (the "Waiting on you" band's number), Accounting its waiting payment requests — the hub's
 * "N waiting" is the same figure, so the door, the rail and the bar say one number. Tryout
 * applications sit on each team's own page (no rail row to carry them) and installments on
 * Accounting › Allocations' Coming due; they are the morning strip's, not the rail's.
 */
export function briefPageCount(brief: ClubBrief | null, pageKey: string): number {
  if (!brief) return 0;
  // Teams carries its "Waiting on you" band's own number: coach invites plus asks to bring a team in (Club seats Stage 5B).
  if (pageKey === 'rt-teams') return (brief.counts.assistantCoaches ?? 0) + (brief.counts.teamMoves ?? 0);
  return 0;
}

/**
 * ⚖ Payment requests count on ACCOUNTING since Club Tier Stage 3a (Ask 2: the requests moved there,
 * and "Rep Teams' waiting count drops the requests"). ⚖ N9 (Club Tier Stage 13i): a place's row carries the sum of its
 * tabs' counts, at every depth — Rep teams' is computed from its own tab list, so a tab that gains a count is summed.
 */
export function briefProgramCount(brief: ClubBrief | null, programKey: AdminProgramKey): number {
  if (programKey === 'rep-teams') return REP_TEAMS_TAB_IDS.reduce((n, id) => n + briefPageCount(brief, id), 0);
  // Families' Duplicates tab is two halves (parents, children — Stage 14 S6): the row wears their sum.
  if (programKey === 'families') return familyDuplicatesTotal(brief);
  // Public site: its Photos tab's count plus its News tab's (wins in Ready to post; Stage 4, w1) — the sum of its tabs.
  if (programKey === 'public-site') return (brief?.counts.clubPhotos ?? 0) + (brief?.counts.clubNews ?? 0);
  const key = PROGRAM_COUNT[programKey];
  return key ? brief?.counts[key] ?? 0 : 0;
}

/** Rep teams' tab ids (the address part plays no role in a count). */
const REP_TEAMS_TAB_IDS = repTeamsTabs('').map(t => t.id);

/** A club place's waiting count — a program's (`briefProgramCount`), People's Duplicates, Events' camp sign-ups, or 0 for Organization, whose tabs carry none. The
 *  sidebar's place rows and the phone's tabs, tiles and sheet rows all read this one. */
export function briefPlaceCount(brief: ClubBrief | null, placeKey: string): number {
  // People (Board Ready Stage 3, ruling 3): not a program; its row wears its Duplicates tab's count.
  if (placeKey === 'people') return brief?.counts.peopleDuplicates ?? 0;
  // Events (owner 2026-12-21): not a program; its row wears its Sign-ups tab's count.
  if (placeKey === EVENTS_SEGMENT) return brief?.counts.campSignups ?? 0;
  return isAdminProgramKey(placeKey) ? briefProgramCount(brief, placeKey) : 0;
}

/** A program that is one page with tabs carries its waiting tab's count on its rail row: Accounting its Payment
 *  requests', Families its Duplicates' (⚖ Club Tier Stage 5b, Ask 14). House league carries the registrations waiting for
 *  review across the club's live seasons (Stage 13a, B2) — the sum of its seasons' own Registrations pills. */
const PROGRAM_COUNT: Partial<Record<AdminProgramKey, BriefKey>> = {
  accounting: 'paymentRequests',
  'house-league': 'leagueRegistrations',
};

/** Everything waiting on Families › Duplicates: the parents' proposals plus the children's. */
export function familyDuplicatesTotal(brief: ClubBrief | null): number {
  return (brief?.counts.familyDuplicates ?? 0) + (brief?.counts.familyChildDuplicates ?? 0);
}
