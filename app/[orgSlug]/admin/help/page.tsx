'use client';
import { useOrg } from '@/lib/org-context';
import { hasModuleEntitlement, isClubPlan, isTournamentOnlyWorkspace } from '@/lib/module-entitlements';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { clubSchedulerOn } from '@/lib/club-schedule-gate';
import { CHAT_PAUSED } from '@/lib/chat-pause';
import HelpHubClient, { type HelpHubCard, type HelpHubRolePath } from '@/components/help/HelpHubClient';
import LoadingState from '@/components/shared/LoadingState';
import type { OrgRole } from '@/lib/types';

/** A first-day path and the roles it is the OWN path of (Club Tier Stage 13b B4, F-A1-9); none = nobody's own. */
type RolePath = HelpHubRolePath & { roles?: readonly OrgRole[] };

/** The words this hub says about its own paths and guides (Stage 13b B4). */
const ADMIN_HELP_HUB_WORDS = {
  // Owner and admin invite the other roles, so theirs is said as the people they invite.
  othersForBoard: 'The first steps of the people you invite',
  gateNote: 'You see the guides your plan includes. Accounting and Rep teams, for example, appear only for orgs with those modules. The Org admin & setup card shows for owners and admins.',
  roleGuideStep: 'What your role can open',
} as const;

/**
 * Whose first-day path is whose (Stage 13b B4): the reader's own path opens by default and no role is offered another role's
 * path as its own. The owner and an admin also see the other roles' paths, folded under theirs, so they can point a new
 * treasurer to the treasurer's. Every other role sees only their own. A reader with no own path (a role the plan gives no
 * path, e.g. a treasurer on a plan without Accounting) sees every path folded, as before, none of them called theirs.
 */
function splitRolePaths(paths: RolePath[], role: OrgRole): { own: RolePath | null; others: RolePath[] } {
  const own = paths.find(p => p.roles?.includes(role)) ?? null;
  if (!own) return { own: null, others: paths };
  const isBoard = role === 'owner' || role === 'admin';
  return { own, others: isBoard ? paths.filter(p => p !== own) : [] };
}

export default function AdminHelpHubPage() {
  const { currentOrg, userRole, loading } = useOrg();

  if (loading) {
    return <LoadingState label="Loading help…" />;
  }

  if (!userRole) return null;

  const helpBase = currentOrg?.slug ? `/${currentOrg.slug}/admin/help` : './help';
  // Show a module's guide only when the org actually has that module — by plan,
  // free-tier floor, or add-on (hasModuleEntitlement), NOT by role. (Owners are
  // granted every capability, so the old hasCapability gate showed all guides to
  // every owner regardless of their plan.) Help itself stays free; this is relevance.
  const canHouseLeague  = !!currentOrg && hasModuleEntitlement(currentOrg, 'module_house_league');
  const canRepTeams     = !!currentOrg && hasModuleEntitlement(currentOrg, 'module_rep_teams');
  const canAccounting   = !!currentOrg && hasModuleEntitlement(currentOrg, 'module_accounting');
  const canFamilies     = !!currentOrg && hasModuleEntitlement(currentOrg, 'module_families');
  const canPublicSite   = !!currentOrg && hasModuleEntitlement(currentOrg, 'module_public_site');
  const canSponsorships = !!currentOrg && hasModuleEntitlement(currentOrg, 'module_sponsorships');
  const canEvents       = !!currentOrg && hasModuleEntitlement(currentOrg, 'module_events');
  // People rides League Plus and both Club bands (Board Ready Stage 3, ruling 14). Like every guide here the card follows the plan; the place itself decides who opens it (lib/club-people-access.ts).
  const canPeople       = !!currentOrg && hasModuleEntitlement(currentOrg, 'module_people');
  // Communications is a club-portal place: any plan that carries something beyond tournaments (the server's own rule).
  const canCommunications = !!currentOrg && !isTournamentOnlyWorkspace(currentOrg);
  const canOrgAdmin     = userRole === 'owner' || userRole === 'admin';
  const isClub          = !!currentOrg && isClubPlan(currentOrg.planId);

  const cards: HelpHubCard[] = [
    {
      title: 'Tournaments',
      desc:  CHAT_PAUSED
        ? 'Create tournaments, manage the lifecycle, build schedules, hand scoring and check-in to volunteers, enter scores, and seal final results.'
        : 'Create tournaments, manage the lifecycle, build schedules, hand scoring and check-in to volunteers, enter scores, chat with coaches, and seal final results.',
      href:  `${helpBase}/tournaments`,
      topicCount: CHAT_PAUSED ? 26 : 27, // the chat article is hidden while chat is paused
      keywords: ['create tournament', 'schedule', 'scorekeeper', 'volunteer', 'staff kit', 'check-in', 'scores', 'results', 'archive', 'teams', 'online payments', 'payouts', 'pay by card', 'refund', ...(CHAT_PAUSED ? [] : ['chat', 'coach chat'])],
    },
    ...(canHouseLeague ? [
      {
        title: 'House league',
        desc:  'Set up seasons, manage teams and the draft, run schedules and standings.',
        href:  `${helpBase}/house-league`,
        topicCount: 9,
        keywords: ['season', 'division', 'draft', 'teams', 'standings', 'schedule'],
      },
      {
        title: 'House league registrations',
        desc:  'Handle player registrations, review submissions, and manage payment status.',
        href:  `${helpBase}/registrations`,
        topicCount: 6,
        keywords: ['registration', 'payment', 'player', 'waitlist', 'guardian', 'status'],
      },
    ] : []),
    ...(canRepTeams ? [
      {
        title: 'Rep teams',
        desc:  'Manage rep team programs, tryouts, rosters, cost allocation, and coaches.',
        href:  `${helpBase}/rep-teams`,
        topicCount: 8,
        keywords: ['rep team', 'tryout', 'roster', 'coach', 'dues', 'program'],
      },
      {
        title: 'Coaches Portal',
        desc:  CHAT_PAUSED
          ? 'Help coaches manage rosters, schedules, dues, expenses, and player documents.'
          : 'Help coaches manage rosters, schedules, dues, expenses, player documents, and chat.',
        href:  `${helpBase}/coaches`,
        topicCount: 9,
        keywords: ['coach', 'coaches portal', 'roster', 'dues', 'documents', 'schedule', ...(CHAT_PAUSED ? [] : ['chat', 'tournament chat', 'staff room', 'staff chat'])],
      },
    ] : []),
    ...(canAccounting ? [{
      title: 'Accounting',
      desc:  'The club’s books, what it bills its teams, and what they ask of it — one page with tabs.',
      href:  `${helpBase}/accounting`,
      topicCount: 7,
      keywords: ['ledger', 'budget', 'expense', 'revenue', 'allocation', 'actual', 'payment request', 'payee', 'reminders'],
    }] : []),
    ...(canFamilies ? [{
      title: 'Families',
      desc:  'Look up any household across rep and house league: who owes, who is missing forms, children with no family on file, duplicates, messaging, and data export.',
      href:  `${helpBase}/families`,
      topicCount: 6,
      keywords: ['family', 'families', 'household', 'guardian', 'parent', 'duplicates', 'merge', 'opt out', 'export', 'privacy', 'ask the coaches', 'no family on file'],
    }] : []),
    // Club Communications Stage 1 (Close): the guide for any club-portal plan, whatever the seat; the page itself decides who sees it.
    ...(canCommunications ? [{
      title: 'Communications',
      desc:  'Write to families, coaches and the board, and read the list of every email the club sent: who can write to whom, where replies go, finishing an email that stopped partway.',
      href:  `${helpBase}/communications`,
      topicCount: 6,
      keywords: ['communications', 'email families', 'email coaches', 'email the board', 'new email', 'replies', 'sent emails', 'last sent', 'stopped email', 'send to the ones it missed', 'who can read', 'board email'],
    }] : []),
    ...(canOrgAdmin ? [{
      title: 'Org admin & setup',
      desc:  'Configure your organization settings, manage members, plan & billing, and venues.',
      href:  `${helpBase}/org`,
      topicCount: 8,
      keywords: ['members', 'roles', 'invite', 'plan & billing', 'subscription', 'billing', 'settings', 'venues', 'set up your club', 'plan ends on', 'keep plan', 'ending reminder', 'cancel', 'reactivate', ...(canPeople ? ['people', 'people and documents', 'documents', 'document types', 'document reminders', 'saved files', 'who helps run the club'] : [])],
    }] : []),
    {
      title: 'Exports & downloads',
      desc:  'Export registrations, schedules, rosters, and reports to Excel, CSV, iCal, or PDF.',
      href:  `${helpBase}/exports`,
      topicCount: 6,
      keywords: ['export', 'xlsx', 'csv', 'excel', 'pdf', 'calendar', 'ics', 'download'],
    },
  ];

  // The guide's role table, for a role with no Org admin card (the page itself opens for every member).
  const roleGuideStep = { label: ADMIN_HELP_HUB_WORDS.roleGuideStep, href: `${helpBase}/org#roles` };

  const rolePaths: RolePath[] = [
    ...(canOrgAdmin ? [{
      title: 'Owner / Admin',
      roles: ['owner', 'admin'] as const,
      steps: [
        ...(isClub ? [{ label: 'Set up your club', href: `${helpBase}/org#recipe-set-up-your-club` }] : []),
        { label: 'Invite members and choose roles', href: `${helpBase}/org#recipe-invite-member` },
        { label: 'Fix a member access issue', href: `${helpBase}/org#recipe-fix-member-access` },
        { label: 'Require two-step sign-in', href: `${helpBase}/org#two-step-sign-in` },
        { label: 'Close your account, or hand over a club first', href: `${helpBase}/org#close-your-account-club` },
        { label: 'Turn on included modules', href: `${helpBase}/org#recipe-enable-modules` },
        ...(canCommunications ? [{ label: 'Email your families, coaches and board', href: `${helpBase}/communications#comms-new-email` }] : []),
        // Board Ready Stage 3: the People place, where the plan carries it.
        ...(canPeople ? [{ label: 'Keep the club’s people and their documents', href: `${helpBase}/org#club-people` }] : []),
        // Club Tier Stage 4c-1: the club runs its own site, where the plan carries it.
        // Board Ready Stage 6: the club's Sponsorships place, where the plan carries it.
        ...(canSponsorships ? [{ label: 'Sell sponsorships and show sponsors', href: `${helpBase}/org#club-sponsorships` }] : []),
        // Board Ready Stage 5: the club's Events place, where the plan carries it (held on production until Part 3).
        ...(canEvents ? [{ label: 'Keep the club’s events', href: `${helpBase}/org#club-events` }] : []),
        ...(canPublicSite ? [{ label: 'Run your public site', href: `${helpBase}/org#public-site-editor` }] : []),
        // Club Website Stage 4: News rides the public site's plans (League Plus and Club); written for when the site can show photos.
        ...(canPublicSite ? [{ label: 'Post news on your club’s site', href: `${helpBase}/org#club-site-news` }] : []),
        // Club Website Stage 8C-1: the Trophy case tab is the owner's and the club admins' (mayKeepTrophyCase).
        ...(canPublicSite && canOrgAdmin ? [{ label: 'Keep your club’s trophy case', href: `${helpBase}/org#club-trophy-case` }] : []),
        // The two plan quick links are not shown inside the store app (One app A2, owner 2026-12-14: the buying walkthrough's doors).
        { label: 'Plan & billing, your billing address and taxes', href: `${helpBase}/org#club-plan-and-billing`, hideInApp: true },
        // Club Tier Stage 6b: the club calendar and the Venue library, where the plan carries the library.
        ...(hasOrgVenueLibrary(currentOrg?.planId) ? [
          { label: 'See the whole club’s week', href: `${helpBase}/org#club-calendar` },
          { label: 'Set up the club’s venues', href: `${helpBase}/org#venue-library` },
          // Club Website Stage 2: Close a place rides the same plans as the Venue library (K14).
          { label: 'Close a park or a diamond', href: `${helpBase}/org#close-a-place` },
        ] : []),
        // Club Tier Stage 11a: Schedules, where the plan carries it (the page's own gate).
        ...(clubSchedulerOn(currentOrg?.planId) ? [{ label: 'Hand the club’s time out to its teams', href: `${helpBase}/org#club-schedules` }] : []),
        { label: 'If your subscription ends', href: `${helpBase}/org#subscription-ends`, hideInApp: true },
      ],
    }] : []),
    {
      title: 'Tournament admin',
      roles: ['staff'] as const,
      steps: [
        { label: 'Open team registration', href: `${helpBase}/tournaments#recipe-open-tournament-registration` },
        { label: 'Review team registrations', href: `${helpBase}/tournaments#recipe-review-tournament-teams` },
        { label: 'Let teams pay online by card', href: `${helpBase}/tournaments#online-payments` },
        { label: 'Build and adjust the schedule', href: `${helpBase}/tournaments#recipe-build-tournament-schedule` },
        { label: 'Hand scoring and check-in to volunteers', href: `${helpBase}/tournaments#scores-and-results` },
        { label: 'Review and finalize scores', href: `${helpBase}/tournaments#recipe-finalize-tournament-scores` },
        { label: 'Help fans follow a team and get score alerts', href: `${helpBase}/tournaments#public-site-preview` },
        ...(CHAT_PAUSED ? [] : [{ label: 'Chat with your coaches', href: `${helpBase}/tournaments#tournament-chat` }]),
        { label: 'Close out the tournament', href: `${helpBase}/tournaments#recipe-closeout-tournament` },
        roleGuideStep,
      ],
    },
    ...(canHouseLeague ? [
      {
        title: 'League admin',
        roles: ['league_admin'] as const,
        steps: [
          { label: 'Launch a house league season', href: `${helpBase}/house-league#recipe-launch-season` },
          { label: 'Open, pause, or close registration', href: `${helpBase}/house-league#recipe-open-close-registration` },
          { label: 'Rate, draft and publish teams', href: `${helpBase}/house-league#recipe-build-teams` },
          { label: 'How coaches get their team page', href: `${helpBase}/house-league#coach-team-page` },
          { label: 'Generate games and run the schedule', href: `${helpBase}/house-league#recipe-generate-house-league-schedule` },
          { label: 'Divide the club’s time and hand out practices', href: `${helpBase}/house-league#house-league-time` },
          { label: 'Record scores and update standings', href: `${helpBase}/house-league#recipe-record-house-league-scores` },
          ...(canPeople ? [{ label: 'Keep your coaches’ documents in People', href: `${helpBase}/org#club-people` }] : []),
          roleGuideStep,
        ],
      },
      {
        title: 'League registrar',
        roles: ['league_registrar'] as const,
        steps: [
          { label: 'Find a child or a parent', href: `${helpBase}/house-league#find-a-child` },
          { label: 'Work the daily review queue', href: `${helpBase}/registrations#recipe-daily-review-queue` },
          { label: 'Promote a waitlisted player', href: `${helpBase}/registrations#recipe-promote-waitlisted-player` },
          { label: 'Add a manual registration', href: `${helpBase}/registrations#recipe-add-manual-registration` },
          { label: 'Message or export a targeted group', href: `${helpBase}/registrations#recipe-message-and-export-registrants` },
          ...(canPeople ? [{ label: 'Keep your coaches’ documents in People', href: `${helpBase}/org#club-people` }] : []),
          roleGuideStep,
        ],
      },
    ] : []),
    ...(canRepTeams ? [
      {
        title: 'Rep program admin',
        // No roles: nobody's own path (the board runs the rep program, under its own).
        steps: [
          { label: 'Add a team and start its first season', href: `${helpBase}/rep-teams#recipe-create-team-program-year` },
          { label: 'Open tryouts and review applicants', href: `${helpBase}/rep-teams#recipe-open-tryouts-review-applicants` },
          { label: 'Accept a player onto the roster', href: `${helpBase}/rep-teams#recipe-accept-player-to-roster` },
          { label: 'Invite a coach', href: `${helpBase}/rep-teams#recipe-assign-coach-access` },
          { label: 'Publish document templates', href: `${helpBase}/rep-teams#recipe-publish-document-templates` },
        ],
      },
      {
        title: 'Coach',
        roles: ['coach'] as const,
        steps: [
          { label: 'Get started as a coach', href: `${helpBase}/coaches#recipe-first-login` },
          { label: 'Add or update a player', href: `${helpBase}/coaches#recipe-add-player` },
          { label: 'Build your team schedule', href: `${helpBase}/coaches#recipe-build-coach-schedule` },
          { label: 'Track team fees', href: `${helpBase}/coaches#recipe-track-dues` },
          { label: 'Track player documents', href: `${helpBase}/coaches#recipe-track-documents` },
          ...(CHAT_PAUSED ? [] : [{ label: 'Chat with the tournament organizer', href: `${helpBase}/coaches#recipe-tournament-chat` }]),
          { label: 'Families and the season recap', href: `${helpBase}/coaches#premium-family-access` },
          { label: 'Families say if they’re coming', href: `${helpBase}/coaches#premium-families-say-coming` },
        ],
      },
    ] : []),
    ...(canAccounting ? [{
      title: 'Treasurer',
      roles: ['treasurer'] as const,
      steps: [
        { label: 'Add an entry', href: `${helpBase}/accounting#recipe-add-income-expense` },
        { label: 'Transfer money between the club’s books', href: `${helpBase}/accounting#recipe-transfer-between-ledgers` },
        { label: 'Bill the teams for a shared cost', href: `${helpBase}/accounting#allocations` },
        { label: 'Answer a payment request', href: `${helpBase}/accounting#payment-requests` },
        { label: 'Prepare a board-ready financial report', href: `${helpBase}/accounting#recipe-board-report` },
        roleGuideStep,
      ],
    }] : []),
  ];

  const { own, others } = splitRolePaths(rolePaths, userRole);

  return (
    <HelpHubClient
      title="Help & guides"
      subtitle="Search for what you need, or browse the guides for your organization."
      cards={cards}
      ownRolePath={own}
      rolePaths={others}
      otherPathsLabel={ADMIN_HELP_HUB_WORDS.othersForBoard}
      gateNote={ADMIN_HELP_HUB_WORDS.gateNote}
    />
  );
}
