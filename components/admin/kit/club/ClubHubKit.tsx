'use client';
/**
 * THE CLUB HUB on the kit — "Overview" (Club Tier Stage 1, screens session; ratified specimens 1–2,
 * built to club hub v8). Rendered by `AdminHub` (its old hub branch went with Admin Design Continuity
 * Part B, area 2).
 *
 *   The club today — the joined band above This morning (Stage 13b, A1; `ClubBand`): cash, what is owed, this week, who is
 *                    needed. For the owner and the club admin, from its own route after This morning has rendered.
 *   This morning   — the president's brief: COUNTS the person can act on. A card
 *                    is a door only where its page opens for this person; the treasurer's two are
 *                    plain counts until Stage 3a gives them their screens (owner, 2026-09-26). When
 *                    every count is zero the strip is one line. (Counts, not money, because the club's figures were
 *                    known-wrong until Stage 3 — C04, Stage 1's rule. Stage 3 shipped, so that reason has EXPIRED; the
 *                    money lives in the band above, and this strip is unchanged because it is the right first look.)
 *   Your programs  — the club's programs in the plan-aware order (what it RUNS first — the same
 *                    order the rail and the phone bar read, `useAdminKitNav`).
 *   The quiet rows — what the plan carries but the club does not run yet (never a tile, never a
 *                    banner: this replaces "First tournament setup", G01); Organization, with the
 *                    team-capacity readout beside Plan & billing (v8); the owner's setup progress
 *                    while it is unfinished; and "You also coach…" for someone who really coaches here.
 *
 * ⚠ Not drawn, added and flagged at build time: the owner's "Setup: n of 5 · Continue setup" line
 * (the checklist tells the owner "you can come back to this from Overview", and the drawn hub had no
 * door), and the league and tournament registration counts today's hub shows in its attention box
 * (a club that runs either keeps that signal; drawn clubs run neither).
 */
import { useEffect, useState, useTransition, type CSSProperties, type ReactNode } from 'react';
import { useFreshOnReturn } from '@/lib/hooks/useFreshOnReturn';
import { useServerRefreshOnReturn } from '@/components/shared/RefreshOnReturn';
import Link from 'next/link';
import IntentPrefetchLink from '@/components/shared/IntentPrefetchLink';
import { useRouter, useSearchParams } from 'next/navigation';
import { PLAN_BILLING_WORDS as W } from '@/lib/plan-billing-words';
import billing from '@/components/billing/Billing.module.css';
import { IN_PLACE_RETURN_PARAM, isInPlaceReturn } from '@/lib/workspace-upgrade';
import {
  CalendarDays, Trophy, Building2, UserCheck, Lock, ListChecks,
  RefreshCw, UserPlus, ExternalLink, CloudRain,
} from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { hasCapability, hasBillingAccess } from '@/lib/roles';
import { isClubPlan } from '@/lib/module-entitlements';
import { usePageTitle } from '@/lib/usePageTitle';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { CLOSE_WORDS as CW, canClosePlace, closedParks, type StaffClosure } from '@/lib/place-closure-window';
import type { PlanGating } from '@/lib/use-plan-gating';
import type { TwoStepOverview } from '@/lib/two-step-overview';
import { closedProgramPlansSentence } from '@/lib/plan-config';
import { joinWithAnd, pluralize } from '@/lib/utils';
import { installmentsDueWords } from '@/lib/club-money-words';
import { CoachCard, CoachDoorCard, CoachEyebrow, CoachFigure, CoachChip, kit } from '@/components/coaches/kit';
import { useAdminKitNav } from '../useAdminKitNav';
import { useClubBrief, type BriefKey, type ClubBrief } from './ClubBriefProvider';
import { AROUND_YOUR_CLUB, kitCountText } from '@/lib/admin-kit-nav';
import ck from './ClubKit.module.css';
import styles from './ClubHub.module.css';
import moneyKit from './money/Money.module.css';
import frame from '../AdminKitFrame.module.css';
import LoadingState from '@/components/shared/LoadingState';
import PageNotice from '@/components/shared/PageNotice';
import WhatsNewNote from './WhatsNewNote';
import TwoStepOverviewNotice from './TwoStepOverviewNotice';
import ClubBand from './ClubBand';
import ClubStillToDo, { type StillToDoChecklist } from './ClubStillToDo';
import ClosePlaceWindow from './places/ClosePlaceWindow';
import { useBoardPeople } from '@/lib/use-board-people';
import { boardOwnerName, seasonStarterShort } from '@/lib/board-people';
import { NOT_YOURS_WORDS } from '@/lib/not-yours-words';
import { LEAGUE_RUNNER_ROLES } from '@/lib/house-league-access';
import { outsideCardWords } from '@/lib/permit-words';
import { CLUB_SCREENS_WORDS as CSW } from '@/lib/club-own-screens-words';
import { permitDoor } from '@/lib/permit-dates-off-view';
import { NEW_SCHEDULE_ON_A_COMPUTER, TIME_HANDOFF_WORDS, timeAskHref } from '@/lib/league-time-handoff';
import { ACCESS_ASK_WORDS, accessAskHref } from '@/lib/access-asks';
import { TEAM_TIME_ASK_WORDS } from '@/lib/team-time-asks';
import { TELL_FAMILIES_WORDS, writeToFamiliesHref } from '@/lib/league-tell-families';
import { Callout } from './RepKit';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import LevelOrientation from './LevelOrientation';
import { finishedCampsCount, type FinishedCampsToSettle } from '@/lib/club-camp-money';
import { MORNING_BRIEF_DOORS, MORNING_REGISTRATION_DOORS, type MorningBriefDoor } from '@/lib/club-morning-doors';

/** The org's own word for itself on its hub: a Club is a club; a League Plus org, a league. */
function orgNoun(planId: string | undefined): string {
  if (isClubPlan(planId)) return 'club';
  if (planId === 'league') return 'league';
  return 'organization';
}

// The name and the door of each card are lib/club-morning-doors.ts — shared with Today's "Needs you" (One app R1), so
// the two say the same word and open the same page. The line under the figure stays here.
type BriefCardSpec = MorningBriefDoor & {
  key: BriefKey;
  /** The line under the figure — facts only (a count of teams, an age), never an amount. */
  sub: (n: number, brief: ClubBrief) => ReactNode;
};

const BRIEF_CARDS: BriefCardSpec[] = [
  {
    key: 'tryoutApplications',
    ...MORNING_BRIEF_DOORS.tryoutApplications,
    sub: (n, b) => {
      if (n === 0) return 'nothing waiting';
      const teams = b.detail.tryoutApplications?.teams ?? 0;
      return teams > 0 ? `waiting on a decision · ${pluralize(teams, 'team')}` : 'waiting on a decision';
    },
  },
  {
    key: 'paymentRequests',
    ...MORNING_BRIEF_DOORS.paymentRequests,
    sub: (n, b) => {
      if (n === 0) return 'nothing waiting';
      const days = b.detail.paymentRequests?.oldestDays;
      const held = b.detail.paymentRequests?.holdingPayout ?? 0;
      const age = days == null ? 'from coaches' : `oldest waiting ${days === 0 ? 'today' : pluralize(days, 'day')}`;
      // ⚖ Club Tier Stage 3a, Ask 5b: a request holding up a team's payout to families is the one thing
      // waiting on the club that holds up families' money, so the door names it.
      return held > 0 ? `${age} · ${held} holding up a payout` : age;
    },
  },
  {
    key: 'installmentsDue',
    ...MORNING_BRIEF_DOORS.installmentsDue,
    /* 13e B6 (F-O6-2): "7 overdue · 5 more in the next 14 days" — the 7 are INSIDE the 12 (it read as 12 coming up plus 7
       late). Overdue first, in red: it is the call to act. Derived from the counts the brief already sends. */
    sub: (n, b) => {
      const w = installmentsDueWords(n, b.detail.installmentsDue?.overdue ?? 0);
      return w.overdue
        ? <><span className={moneyKit.owedLate}>{w.overdue}</span>{w.rest ? ` · ${w.rest}` : ''}</>
        : w.rest;
    },
  },
  {
    key: 'assistantCoaches',
    ...MORNING_BRIEF_DOORS.assistantCoaches,
    sub: n => (n === 0 ? 'nothing waiting' : 'awaiting your approval'),
  },
];

type Attention = {
  pendingTournamentCount: number; pendingLeagueCount: number; openLeagueSeasonId: string | null; pendingCampCount?: number;
  campRestOwing?: { families: number; eventId: string | null };
  finishedCamps?: FinishedCampsToSettle;
};
type Checklist = StillToDoChecklist;

/**
 * ⚖ What the hub page reads for the hub on the server, for THIS request (Lighter page loads 4a, 2026-12-18) — each was a fetch
 * after the first paint. `gating`: the live plan-gating map.
 * `coachedTeams`: the teams this person coaches here, live seasons first (null when the read failed: the upgrade card's "check
 * again" notice). `twoStep`: the two-step notice's facts (`'none'` for someone it is not for, or when the read failed).
 */
export type HubSeed = {
  gating: PlanGating;
  coachedTeams: { teamId: string; teamName: string }[] | null;
  twoStep: TwoStepOverview | 'none';
};

export default function ClubHubKit({ seed }: { seed: HubSeed }) {
  const params = useSearchParams();
  const router = useRouter();
  const isPhone = useIsPhone();
  const [arrivedFromUpgrade] = useState(() => isInPlaceReturn(params));
  const { currentOrg, userRole, userCapabilities, limitedToTeamGroups, canOpen, loading } = useOrg();
  usePageTitle('Overview');
  const { base, programs, alsoOnPlan, quietTournaments, permitsLink, schedulesLink, overviewGroups, placeCount } = useAdminKitNav();
  const briefRead = useClubBrief();
  const { reload, outside } = briefRead;
  // ⚖ The hub draws the brief read WITH its own parts (Lighter page loads 4c). Arriving from another admin page, the brief in
  // hand is that page's lighter one until the hub's own read lands (the provider reads again on every arrival): wait for it,
  // rather than draw the cards and then add the installments card and the payout line. When the hub's read FAILS, the lighter
  // brief is still drawn under the "didn't load" notice, as a stale brief always was (/review): only its own parts are missing.
  const brief = briefRead.brief?.hub || briefRead.status === 'error' ? briefRead.brief : null;
  const status = briefRead.brief && !briefRead.brief.hub && briefRead.status === 'ready' ? 'loading' : briefRead.status;
  // The locked-programs note says which plans are closed from the LIVE gate (BUSINESS_DECISIONS 2026-09-28).
  const closedPlansLine = closedProgramPlansSentence(seed.gating);
  const slug = currentOrg?.slug ?? '';
  const isOwner = userRole === 'owner';
  // The board by name (Stage 13a: names only), read only by those who see a named sentence: an admin (the locked rows'
  // "Ask Morgan Ellis") and a non-runner on a club not running house league yet ("… starts one", on the quiet row or, when
  // the program leads for them under Ask 8, its card).
  // From the brief's ANSWER only: before it (or when it fails) the shape is the plan's guess, which reads a Club plan's
  // running league as "not running" and would say "No season yet" to a registrar whose league has seasons (/review).
  const leagueNotRunning = !!brief && !brief.shape.runsHouseLeague && canOpen('module_house_league');
  const board = useBoardPeople(
    userRole === 'admin'
    || (!!userRole && !LEAGUE_RUNNER_ROLES.includes(userRole) && leagueNotRunning),
  );
  const canManageBilling = hasBillingAccess(userRole, userCapabilities);
  const club = isClubPlan(currentOrg?.planId);
  const showUpgradeSetup = arrivedFromUpgrade && isOwner && club;
  const noun = orgNoun(currentOrg?.planId);
  useEffect(() => {
    if (!showUpgradeSetup || !slug || !params.has(IN_PLACE_RETURN_PARAM)) return;
    const query = new URLSearchParams(params.toString());
    query.delete(IN_PLACE_RETURN_PARAM);
    router.replace(`/${slug}/admin${query.size ? `?${query}` : ''}`, { scroll: false });
  }, [showUpgradeSetup, slug, params, router]);

  // Today's hub's two registration counts (its attention box) — kept for the club that runs a house
  // league or hosts tournaments. Only asked where the person can open that program.
  const [attention, setAttention] = useState<Attention | null>(null);
  const [returned, setReturned] = useState(0);
  // Board Ready Stage 7 Session 3: Events too, for its camp sign-ups to review.
  const wantsAttention = canOpen('module_tournaments') || canOpen('module_house_league') || canOpen('module_events');
  useEffect(() => {
    if (!slug || !wantsAttention) return;
    let stale = false;
    fetch(`/api/admin/attention-summary?orgSlug=${encodeURIComponent(slug)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (!stale && d) setAttention(d as Attention); })
      .catch(() => {});
    return () => { stale = true; };
  }, [slug, wantsAttention, returned]);

  // Close a place (Club Website Stage 2): the closures showing now, for the people who close and reopen (K1), on the places
  // gate (K14). The Overview's card while one shows; its button sits at the right end of the page's FIRST heading (owner
  // 2026-11-26) and opens the window here: The club today for the people who get that band, else This morning.
  const closesPlaces = !!currentOrg && hasOrgVenueLibrary(currentOrg.planId)
    && canClosePlace({ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups }); // ⚖ Club seats Stage 3, ruling 13: the Fields and permits holder too
  const [closures, setClosures] = useState<StaffClosure[]>([]);
  const [closing, setClosing] = useState(false);
  /** Bumped by a press: the closures and the band's week read again (the games it called off leave the count); the
   *  brief is asked again beside it. */
  const [pressed, setPressed] = useState(0);
  // Back after a minute away (One app C2-A): the closures and the band (as a press does), the page's own seed from the server, and
  // the counts above. The brief reads itself again (`ClubBriefProvider`).
  useFreshOnReturn(() => { setReturned(n => n + 1); setPressed(n => n + 1); });
  useServerRefreshOnReturn();
  useEffect(() => {
    if (!slug || !closesPlaces) return;
    let stale = false;
    fetch(`/api/admin/org/place-closures?orgSlug=${encodeURIComponent(slug)}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (!stale && d) setClosures((d as { closures?: StaffClosure[] }).closures ?? []); })
      .catch(() => {});
    return () => { stale = true; };
  }, [slug, closesPlaces, pressed]);

  // The owner's setup progress, while it is unfinished (a Club's checklist — A11). A club ADMIN reads the same list, read-only,
  // as "Still to do" (Stage 13b, A2); the owner's "Setup: n of m" line is theirs alone.
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const isAdmin = userRole === 'admin';
  useEffect(() => {
    if (!slug || !(isOwner || isAdmin) || !club) return;
    let stale = false;
    fetch(`/api/admin/org/club-checklist?orgSlug=${encodeURIComponent(slug)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (!stale && d) setChecklist(d as Checklist); })
      .catch(() => {});
    return () => { stale = true; };
  }, [slug, isOwner, isAdmin, club, returned]);

  // "You also coach 13U AA" — only for someone who really coaches a team HERE (the sidebar door's
  // own check, J4-047): an owner who coaches nothing sees no line and no dead end.
  // ⚖ Read by the hub page on the server (Lighter page loads 4a): the assignments route's own reader, fresh on every return
  // to the hub. "Check again" asks the page again (`router.refresh()`), never the route — the admin side fetches it nowhere.
  const [recheckingTeams, startTeamRecheck] = useTransition();
  const assignmentRows = seed.coachedTeams ?? [];
  const teamRead: 'loading' | 'ready' | 'error' = recheckingTeams ? 'loading' : seed.coachedTeams ? 'ready' : 'error';
  const coachedTeams = [...new Set(assignmentRows.map(r => r.teamName).filter((n): n is string => !!n))];
  const upgradeTeams = [...new Map(assignmentRows.filter(r => !!r.teamId && !!r.teamName).map(r => [r.teamId, r])).values()];

  if (loading || !userRole || !currentOrg) {
    return <LoadingState label="Loading the overview…" />;
  }

  const canOpenRepTeams = canOpen('module_rep_teams');
  const canSeeMembers = (isOwner || hasCapability(userRole, userCapabilities, 'module_members')) && canOpen('module_members');
  const canManageMembers = hasCapability(userRole, userCapabilities, 'manage_members');
  const canRunLeague = LEAGUE_RUNNER_ROLES.includes(userRole);
  const canCreateTournaments = hasCapability(userRole, userCapabilities, 'create_tournaments');
  // ⚖ J10-016 + Ask 7 = A (Club Tier Stage 13a): an ADMIN keeps the owner's areas as locked rows that name the owner; for
  // anyone else they go, and the section with them when it would hold nothing but locks (F-NAV-10).
  // A tournament-plan org has no /admin/org pages at all, so there is nothing to lock.
  const showsLockedRows = userRole === 'admin' && currentOrg.planId !== 'tournament';

  // The setup list a coach sees after becoming a club: the board and public-site steps reuse the checklist's own destinations.
  const stepHref = (key: string, fallback: string) => checklist?.steps?.find(step => step.key === key)?.href ?? fallback;
  const setupSteps = [
    { title: W.clubUpgrade.staffStep, help: W.clubUpgrade.staffHelp, action: W.clubUpgrade.invite, Icon: UserPlus, href: stepHref('board', `${base}/org/members`) },
    { title: W.clubUpgrade.publicStep, help: W.clubUpgrade.publicHelp, action: W.clubUpgrade.open, Icon: ExternalLink, href: stepHref('public', `${base}/public-site`) },
  ];

  // ── This morning ─────────────────────────────────────────────────────────────────────────────
  const briefCards = brief ? BRIEF_CARDS.filter(c => brief.counts[c.key] !== undefined) : [];
  const extraCards: { key: string; label: string; n: number; sub: ReactNode; href: string | null }[] = [];
  if (attention && canOpen('module_house_league') && attention.pendingLeagueCount > 0) {
    const door = MORNING_REGISTRATION_DOORS.league;
    extraCards.push({
      key: 'league', label: door.label, n: attention.pendingLeagueCount, sub: door.sub,
      href: door.href(base, attention.openLeagueSeasonId),
    });
  }
  if (attention && canOpen('module_events') && (attention.pendingCampCount ?? 0) > 0) {
    const door = MORNING_REGISTRATION_DOORS.camps;
    extraCards.push({ key: 'camps', label: door.label, n: attention.pendingCampCount!, sub: door.sub, href: door.href(base) });
  }
  if (attention && canOpen('module_events') && (attention.campRestOwing?.families ?? 0) > 0) {
    const door = MORNING_REGISTRATION_DOORS.campRest;
    extraCards.push({ key: 'campRest', label: door.label, n: attention.campRestOwing!.families, sub: door.sub(attention.campRestOwing!.families), href: door.href(base, attention.campRestOwing!.eventId) });
  }
  const settle = attention?.finishedCamps;
  if (settle && canOpen('module_events') && finishedCampsCount(settle) > 0) {
    const door = MORNING_REGISTRATION_DOORS.finishedCamps;
    extraCards.push({ key: 'finishedCamps', label: door.label, n: finishedCampsCount(settle), sub: door.sub(settle), href: door.href(base, settle.eventId) });
  }
  if (attention && canOpen('module_tournaments') && attention.pendingTournamentCount > 0) {
    const door = MORNING_REGISTRATION_DOORS.tournament;
    extraCards.push({
      key: 'tournament', label: door.label, n: attention.pendingTournamentCount, sub: door.sub,
      href: door.href(base),
    });
  }
  // "On a date off" (Club Tier 13c Session B, C3 = A; worded by the simplicity pass, stage 5): only while true, after the cards that exist (a fifth wraps).
  // Owner and admin only — the provider asks for no one else. Its door is a door only for someone who can open Permits:
  // one permit → that permit with its notice; two or more → Permits, whose flagged rows say which.
  if (outside && outside.count > 0 && permitsLink) {
    extraCards.push({
      key: 'outside-permit', label: CSW.dateOffCount.cardLabel, n: outside.count, sub: outsideCardWords(outside.count, outside.days, outside.venues),
      href: permitDoor(permitsLink.href, outside.permitIds),
    });
  }
  // "Asks for access" (Club seats Stage 4, rulings 2 and 4; drawing tab "What the owner sees"): beside house league's card, only
  // while an ask waits. The brief carries it to the owners and whoever manages members, never with the viewer's own ask. The figure
  // counts PEOPLE; the door opens The board with the oldest ask's person in Manage and the page marked (Manage opens on a phone too).
  const accessAsks = brief?.accessAsks;
  if (accessAsks?.asks.length) {
    const oldest = accessAsks.asks[0];
    extraCards.push({
      key: 'access-asks', label: ACCESS_ASK_WORDS.card.label, n: new Set(accessAsks.asks.map(a => a.memberId)).size,
      sub: ACCESS_ASK_WORDS.card.sub(accessAsks.asks), href: accessAskHref(base, oldest.memberId, oldest.access),
    });
  }
  // "House league asks for time" (Stage 13d, A4; drawing tab 3 note 3): after the cards that exist, only while true. The brief
  // carries it to owners and admins only (Accounting or not: giving time isn't money). Its door opens where time is given —
  // New schedule, on the club's one permit when it has one, with House league ticked (stage 5: never Permits).
  const asks = brief?.timeAsks;
  if (asks?.seasons.length) {
    extraCards.push({
      key: 'time-asks', label: TIME_HANDOFF_WORDS.card.label, n: asks.seasons.length,
      // New schedule is absent on a phone (ruled): there the card says so and is no door, rather than open a list with no way forward.
      sub: isPhone ? `${TIME_HANDOFF_WORDS.card.sub(asks.seasons)} ${NEW_SCHEDULE_ON_A_COMPUTER}` : TIME_HANDOFF_WORDS.card.sub(asks.seasons),
      href: isPhone ? null : timeAskHref(base, asks.door),
    });
  }
  // "Teams ask for field time" (Club seats Stage 4, ruling 14): beside it, only while a team asks. Its door is Schedules, which lists
  // what each team asked for (and works on a phone: Leave it is there).
  const teamAsks = brief?.teamTimeAsks;
  if (teamAsks?.teams.length) {
    extraCards.push({
      key: 'team-time-asks', label: TEAM_TIME_ASK_WORDS.card.label, n: teamAsks.teams.length,
      sub: TEAM_TIME_ASK_WORDS.card.sub(teamAsks.teams), href: `${base}/schedules`,
    });
  }
  // "Places closed" (Club Website Stage 2): only while a closure shows on the site; its door is the Venue library, where
  // each closure's Reopen lives.
  // Counted by park (Session 2D): two diamonds at one park are one place closed, "2 diamonds at Lions Park".
  if (closures.length > 0) {
    const parks = closedParks(closures);
    extraCards.push({
      key: 'places-closed', label: CW.overviewLabel, n: parks.length,
      sub: <>{CW.overviewSub(parks)[0]}<br />{CW.overviewSub(parks)[1]}</>, href: `${base}/permits/venues`,
    });
  }
  // "… registration is open" (Club seats Stage 4, ruling 10): the website volunteer's half of telling families. Not a count, so it is
  // the kit's note with its one button, above the cards.
  const tell = brief?.tellFamilies;
  const cardsWait = briefCards.some(c => (brief?.counts[c.key] ?? 0) > 0) || extraCards.length > 0;
  const anythingWaits = cardsWait || !!tell;
  const hasBand = club && (isOwner || isAdmin);
  const closeButton = closesPlaces ? (
    <button type="button" className={`btn btn-outline ${styles.headAction}`} onClick={() => setClosing(true)}>
      <CloudRain size={16} aria-hidden />{CW.door}
    </button>
  ) : null;
  // With no band, the button lives in this section's head, so the section shows for them even when nothing else waits (a
  // house league admin, a League Plus club with no rep teams).
  const hasBriefSection = briefCards.length > 0 || extraCards.length > 0 || !!tell || (closesPlaces && !hasBand) || status === 'error' || (status === 'loading' && !brief);

  // ── Around your club (Club seats Stage 1, ask 13) ─────────────────────────────────────────────
  const teams = brief?.teams;
  // ⚖ Ask 8 (Stage 13a, B1): a person whose only program is house league sees it lead before the club has a season. Its card
  // said "No season yet" and who starts one; the map has no caption, so that line joins the quiet rows below, beside the one
  // an unrun house league already wears there.
  const leagueStartRow = alsoOnPlan.some(p => p.key === 'house-league')
    || (leagueNotRunning && programs.some(p => p.key === 'house-league'));
  const leagueHref = [...programs, ...alsoOnPlan].find(p => p.key === 'house-league')?.href ?? `${base}/house-league`;

  // ── The capacity readout (v8: in the Organization line, beside the plan it counts) ─────────────
  const capacity = club && teams && currentOrg.teamLimit < 9999 ? `${teams.active} of ${currentOrg.teamLimit} teams` : null;

  return (
    <div className={`${ck.page} ${styles.hubPage}`} data-club-hub>
      {/* No paper heading (Admin header bar A3, owner 2026-11-07): the pinned bar names the club here, and its name is
          this page's <h1> (`AdminEventHeader`). The word "Overview" stays on the rail row that opens it. The first
          content starts the portal's masthead gap under the bar (`.hubPage`). */}
      {/* An ANNOUNCED release, one line, dismissible (owner 2026-11-07); nothing when none is unread. It sits
          directly under the title, which is now the bar (What's new plan, ruling 5). */}
      {/* ONE notice spot (Board Ready two-step Part 4, owner 2026-11-12): a two-step notice first (the owner's one-time
          card, or "N people still need to set up" for owners and admins), otherwise the What's-new line. */}
      {/* Team Structure Stage 2a, journey J10: one quiet line for someone limited to some levels (nothing for anyone else). */}
      <LevelOrientation />
      <TwoStepOverviewNotice
        slug={slug} base={base} noun={noun} canSee={isOwner || isAdmin}
        fallback={<WhatsNewNote />} facts={seed.twoStep}
      />
      {showUpgradeSetup && <>
        <CoachCard className={billing.setupCard}>
          <h2 className={billing.sectionTitle}>{W.clubUpgrade.ready}</h2>
          <p className={billing.hint}>{W.clubUpgrade.readyBody(currentOrg.name)}</p>
          <ol className={billing.setupSteps} aria-label={W.clubUpgrade.setupLabel}>
            <li><span aria-hidden>✓</span><div><strong>{W.clubUpgrade.nameStep}</strong><small>{currentOrg.name}</small></div></li>
            {setupSteps.map((step, index) => <li key={step.title}>
              <span aria-hidden>{index + 2}</span><div><strong>{step.title}</strong><small>{step.help}</small></div>
              <Link className={`btn btn-outline ${billing.setupAction} ${billing.symbolAction}`} aria-label={step.action} href={step.href}><step.Icon size={16} aria-hidden className={billing.phoneIcon} /><span className={billing.desktopText}>{step.action}</span></Link>
            </li>)}
          </ol>
        </CoachCard>
        <CoachCard className={billing.setupCard}>
          <h2 className={billing.sectionTitle}>{W.clubUpgrade.repTeams}</h2>
          {teamRead === 'loading' && <LoadingState inline label={W.clubUpgrade.loadingTeam} />}
          {teamRead === 'error' && <>
            <PageNotice notice={{ tone: 'bad', text: W.clubUpgrade.teamReadFailed }} inline />
            <button className={`btn btn-outline ${billing.setupAction}`} type="button" onClick={() => startTeamRecheck(() => router.refresh())}>{W.clubUpgrade.checkAgain}</button>
          </>}
          {teamRead === 'ready' && upgradeTeams.length === 0 && <>
            <p className={billing.hint}>{W.clubUpgrade.noTeam}</p>
            <Link href={`${base}/rep-teams`} className={`btn btn-outline ${billing.setupAction}`}>{W.clubUpgrade.repTeams}</Link>
          </>}
          {teamRead === 'ready' && upgradeTeams.map(team => <div key={team.teamId}>
            <strong>{team.teamName}</strong>
            <p className={billing.hint}>{W.clubUpgrade.teamHelp}</p>
            <Link className={`btn btn-lime ${billing.setupAction}`} href={`/${slug}/coaches/teams/${team.teamId}`}>{W.clubUpgrade.openTeam}</Link>
          </div>)}
        </CoachCard>
      </>}

      {/* Stage 13b, A1 (Ask 2): the club band sits ABOVE This morning, never instead of it. Owner and club admin on a Club
          plan; it asks only once the brief has answered (or failed), so This morning never waits on it. */}
      {club && (isOwner || isAdmin) && <ClubBand
        slug={slug} base={base} ready={status !== 'loading' || !!brief}
        action={closeButton} refresh={pressed}
      />}

      {hasBriefSection && (
        <section className={ck.section} aria-labelledby="hub-brief">
          <div className={ck.sectionHead}>
            <span id="hub-brief" className={kit.eye}>This morning</span>
            {!hasBand && closeButton}
          </div>
          {status === 'error' && !brief ? (
            <div className={`${ck.notice} ${ck.noticeWarn}`} role="status">
              <RefreshCw size={15} aria-hidden />
              <div className={ck.noticeBody}>
                This morning’s brief didn’t load.{' '}
                <button type="button" className={ck.link} onClick={reload}>Try again</button>
              </div>
            </div>
          ) : !brief ? (
            <LoadingState inline label="Loading this morning’s brief…" />
          ) : !anythingWaits ? (
            <p className={styles.calm}>Nothing is waiting on you this morning.</p>
          ) : (<>
            {tell && brief && (
              <Callout role="note" flush={!cardsWait}
                action={<Link href={writeToFamiliesHref(base)} className="btn btn-outline">{TELL_FAMILIES_WORDS.email.door}</Link>}>
                <b>{TELL_FAMILIES_WORDS.card.title(tell.seasons)}</b>
                <br />{TELL_FAMILIES_WORDS.card.until(tell.seasons, brief.asOf)} {TELL_FAMILIES_WORDS.card.email} {TELL_FAMILIES_WORDS.card.poster(tell.ownerName)}
              </Callout>
            )}
            {cardsWait && <div className={styles.brief}>
              {briefCards.map(c => {
                const n = brief.counts[c.key] ?? 0;
                const href = c.href(base, brief.detail, { repTeams: canOpenRepTeams, accounting: canOpen('module_accounting') });
                const body = (
                  <>
                    <CoachEyebrow arrow={!!href}>{c.label}</CoachEyebrow>
                    <CoachFigure tone={n === 0 ? 'muted' : undefined}>{n}</CoachFigure>
                    <p className={kit.sub}>{c.sub(n, brief)}</p>
                  </>
                );
                return href
                  ? <CoachDoorCard key={c.key} href={href} className={styles.briefCard}>{body}</CoachDoorCard>
                  : <CoachCard key={c.key} className={styles.briefCard}>{body}</CoachCard>;
              })}
              {extraCards.map(c => c.href ? (
                <CoachDoorCard key={c.key} href={c.href} className={styles.briefCard}>
                  <CoachEyebrow arrow>{c.label}</CoachEyebrow>
                  <CoachFigure>{c.n}</CoachFigure>
                  <p className={kit.sub}>{c.sub}</p>
                </CoachDoorCard>
              ) : (
                <CoachCard key={c.key} className={styles.briefCard}>
                  <CoachEyebrow>{c.label}</CoachEyebrow>
                  <CoachFigure>{c.n}</CoachFigure>
                  <p className={kit.sub}>{c.sub}</p>
                </CoachCard>
              ))}
            </div>}
          </>)}
        </section>
      )}

      {/* Stage 13b, A2 (Ask 11): the owner's open setup steps, READ-ONLY, on a club admin's Overview — gone when setup is done.
          A door only on a step whose page this admin can open. */}
      {isAdmin && club && checklist && (
        <ClubStillToDo
          checklist={checklist}
          ownerName={boardOwnerName(board)}
          canOpenStep={key => key === 'board' ? canSeeMembers
            : key === 'public' ? canOpen('module_public_site')
            : key === 'budget' ? canOpen('module_accounting')
            // Stage 7 (S7·3): the Venue library and Permits open for the one reader rule (`canReadVenueLibrary`, the Permits row's
            // own answer); Schedules for the one scheduler rule (`canOpenClubSchedules`, the Schedules row's). A step a plain
            // admin cannot open reads "Ask the owner" instead of a door that refuses.
            : key === 'venues' || key === 'permits' ? !!permitsLink
            : key === 'handout' ? !!schedulesLink
            : canOpenRepTeams}
        />
      )}

      {/* ⚖ AROUND YOUR CLUB (Club seats Stage 1, ask 13, owner 2026-12-18; the drawing's Overview tab): every place this person
          can open, as ONE quiet map in the sidebar's groups (`overviewGroups`, the sidebar's own call, so the two never drift),
          each place a row with its waiting count — the rail's amber pill, the number, never words (owner 2026-10-01). It
          replaced "Your programs" (up to six cards, three of them no program, eight places missing). A hosted Tournaments sits
          in Programs here (the rulings took it out of the sidebar, never off the club's front page); "Also on your plan" stays
          the quiet rows' below. Public site still wears Online / Offline (owner 2026-11-29). Two columns on a phone. */}
      {overviewGroups.length > 0 && (
        <section className={ck.section} aria-labelledby="hub-places">
          <div className={ck.sectionHead}>
            <span id="hub-places" className={kit.eye}>{AROUND_YOUR_CLUB}</span>
          </div>
          <nav className={styles.places} aria-labelledby="hub-places" style={{ '--place-cols': overviewGroups.length } as CSSProperties}>
            {overviewGroups.map(group => (
              <div key={group.key}>
                <h3 className={styles.placeHead}>{group.heading}</h3>
                <ul className={styles.placeList}>
                  {group.places.map(place => {
                    const Icon = place.icon;
                    const waiting = placeCount(place.key);
                    return (
                      <li key={place.key}>
                        {/* A menu door (IntentPrefetchLink): the map lists every place, so loading each page ahead on
                            arrival would fetch the whole club; it loads one ahead only on intent, as the sidebar's rows do. */}
                        <IntentPrefetchLink href={place.href} className={styles.placeRow}>
                          {Icon && <Icon size={14} aria-hidden />}
                          <span className={styles.placeName}>{place.label}</span>
                          {place.key === 'public-site' && <CoachChip tone={currentOrg.isPublic ? 'good' : 'warn'}>{currentOrg.isPublic ? 'Online' : 'Offline'}</CoachChip>}
                          {waiting > 0 && (
                            // The rail's pill, without the rail row's `margin-left: auto`, so it stays beside the name.
                            <span className={frame.count} style={{ marginLeft: 0 }}
                              aria-label={place.key === 'permits' ? CSW.dateOffCount.countLabel(waiting) : `${waiting} waiting`}>{kitCountText(waiting)}</span>
                          )}
                        </IntentPrefetchLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </section>
      )}

      {/* ── The quiet rows ─────────────────────────────────────────────────────────────────────── */}
      <div className={ck.quietRow}>
        {leagueStartRow && (
          <span className={ck.quietItem}>
            {/* ⚖ A5 (Club Tier Stage 13a, F-R1-4): "Start a season" only to someone who can start one (the house-league gate's
                runners); anyone else is told who does, by name. */}
            <CalendarDays size={14} aria-hidden />
            <span>House league: not running<br />
              {canRunLeague ? <Link href={leagueHref} className={ck.link}>Start a season</Link> : board ? seasonStarterShort(board) : null}</span>
          </span>
        )}
        {quietTournaments && (
          <span className={ck.quietItem}>
            {/* The same rule (A5): "Run a tournament" only to someone who may create one (`create_tournaments`). */}
            <Trophy size={14} aria-hidden />
            <span>Tournaments: none yet<br />
              {canCreateTournaments ? <Link href={quietTournaments.href} className={ck.link}>Run a tournament</Link> : NOT_YOURS_WORDS.tournamentStarterShort}</span>
          </span>
        )}
        {isOwner && (
          <span className={ck.quietItem}>
            <Building2 size={14} aria-hidden />
            {/* One inline run after the icon (Stage 13 fix-now 6, F-NAV-1): each piece as its own flex item took the row's
                gap, and read "Organization : members , plan & billing (8 of 15 teams) , settings". */}
            <span>
              <Link href={`${base}/org`} className={ck.link}>Organization</Link>:
              {' '}<Link href={`${base}/org/members`} className={ck.link}>members</Link>,
              {' '}<Link href={`${base}/org/billing`} className={ck.link}>plan &amp; billing</Link>
              {capacity && <> <span className={ck.muted}>({capacity})</span></>},
              {' '}<Link href={`${base}/org/settings`} className={ck.link}>settings</Link>
            </span>
          </span>
        )}
        {isOwner && checklist && !checklist.allDone && (
          <span className={ck.quietItem}>
            <ListChecks size={14} aria-hidden />
            Setup: {checklist.doneCount} of {checklist.totalSteps} steps done ·{' '}
            <Link href={`${base}/onboarding?plan=club`} className={ck.link}>Continue setup</Link>
          </span>
        )}
      </div>
      {coachedTeams.length > 0 && (
        <div className={ck.quietRow}>
          <span className={ck.quietItem}>
            <UserCheck size={14} aria-hidden />
            You also coach <span className={ck.strong}>{joinWithAnd(coachedTeams)}</span> ·{' '}
            <Link href={`/${slug}/coaches`} className={ck.link}>Open your Coaches Portal</Link>
          </span>
        </div>
      )}

      {/* ── Organization, for someone who is not the owner (specimen 2): the board they can open,
            and the owner's areas as LOCKED rows that say whose they are (J10-016) ───────────── */}
      {!isOwner && (canSeeMembers || showsLockedRows) && (
        <section className={`${ck.section} ${styles.orgSection}`} aria-labelledby="hub-org">
          <div className={ck.sectionHead}>
            <span id="hub-org" className={kit.eye}>Organization</span>
          </div>
          <div className={ck.list}>
            {canSeeMembers && (
              <Link href={`${base}/org/members`} className={ck.row}>
                <span className={ck.rowMain}>
                  <span className={ck.rowTitle}>Members</span>
                  <span className={ck.rowSub}>{canManageMembers ? 'Invite and manage the board' : 'View the board'}</span>
                </span>
              </Link>
            )}
            {canManageBilling && <Link href={`${base}/org/billing`} className={ck.row}>
              <span className={ck.rowMain}><span className={ck.rowTitle}>Plan &amp; billing</span></span>
            </Link>}
            {/* An admin opens Settings for its two-step card, read-only (Board Ready two-step, Part 3, 2026-11-11), and to set
                the club's privacy policy link (Board Ready 4.P, 2026-11-21). */}
            {showsLockedRows && <Link href={`${base}/org/settings`} className={ck.row}>
              <span className={ck.rowMain}><span className={ck.rowTitle}>Settings</span><span className={ck.rowSub}>Your privacy policy · two-step sign-in, read-only</span></span>
            </Link>}
            {showsLockedRows && !canManageBilling && ['Plan & billing'].map(label => (
              <div key={label} className={`${ck.row} ${ck.rowLocked}`} aria-label={NOT_YOURS_WORDS.lockedRowLabel(label)}>
                <span className={ck.rowMain}><span className={`${ck.rowTitle} ${ck.muted}`}>{label}</span></span>
                <span className={ck.rowEnd}><span className={ck.chip}><Lock size={11} aria-hidden /> {NOT_YOURS_WORDS.askChip(boardOwnerName(board))}</span></span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Today's "Coming soon" teaser, restyled: an owner on a plan without the club programs
            (League Plus). It never shows on a Club (specimen 1's note). ────── */}
      {isOwner && !club && !canOpen('module_accounting') && !canOpen('module_rep_teams') && (
        // One app, Stage A2 (ruled 2026-12-14): a plan to move to, so never shown in the store app.
        <section className={ck.section} aria-labelledby="hub-soon" data-store-hidden="">
          <div className={ck.sectionHead}><span id="hub-soon" className={kit.eye}>In League Plus and Club</span></div>
          <p className={ck.lede}>
            {[
              !canOpen('module_public_site') && 'Public site',
              !canOpen('module_house_league') && 'House league',
              'Accounting',
              'Rep teams',
            ].filter(Boolean).join(' · ')}{' '}
            —{closedPlansLine && <> {closedPlansLine}</>}{' '}
            <Link href={`${base}/org/billing`} className={ck.link}>View billing and upgrade options</Link>
          </p>
        </section>
      )}

      {closing && currentOrg && (
        <ClosePlaceWindow
          orgSlug={slug}
          venueLibraryHref={`${base}/permits/venues`}
          // The brief too: a called-off game leaves "Outside the permit", whose count is asked behind each new brief.
          onClosed={() => { setPressed(n => n + 1); reload(); }}
          onClose={() => setClosing(false)}
        />
      )}
    </div>
  );
}
