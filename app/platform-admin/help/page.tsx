import HelpHubClient, { type HelpHubCard, type HelpHubRolePath } from '@/components/help/HelpHubClient';
import { CHAT_PAUSED } from '@/lib/chat-pause';

export default function PlatformAdminHelpPage() {
  const customerCards: HelpHubCard[] = [
    {
      title: 'Tournaments',
      desc: CHAT_PAUSED
        ? 'Customer-facing guide for tournament setup, schedules, results, registrations, and day-of operations.'
        : 'Customer-facing guide for tournament setup, schedules, results, registrations, coach chat, and day-of operations.',
      href: '/platform-admin/help/tournaments',
      topicCount: CHAT_PAUSED ? 26 : 27, // the chat article is hidden while chat is paused
      keywords: ['customer', 'tournament', 'schedule', 'scores', 'results', 'registrations', 'online payments', 'payouts', ...(CHAT_PAUSED ? [] : ['chat', 'coach chat'])],
    },
    {
      title: 'House league',
      desc: 'Customer-facing guide for seasons, divisions, teams, drafts, schedules, standings, and league operations.',
      href: '/platform-admin/help/house-league',
      topicCount: 9,
      keywords: ['customer', 'house league', 'season', 'division', 'standings', 'draft'],
    },
    {
      title: 'House league registrations',
      desc: 'Customer-facing guide for reviewing player submissions, payment status, registration exports, and follow-up.',
      href: '/platform-admin/help/registrations',
      topicCount: 6,
      keywords: ['customer', 'registration', 'payment', 'player', 'guardian', 'waitlist'],
    },
    {
      title: 'Rep teams',
      desc: 'Customer-facing guide for rep programs, tryouts, rosters, coaches, documents, and dues workflows.',
      href: '/platform-admin/help/rep-teams',
      topicCount: 8,
      keywords: ['customer', 'rep teams', 'tryouts', 'roster', 'coach', 'dues'],
    },
    {
      title: 'Coaches Portal',
      desc: CHAT_PAUSED
        ? 'Customer-facing guide coaches can use for rosters, schedules, dues, expenses, and player documents.'
        : 'Customer-facing guide coaches can use for rosters, schedules, dues, expenses, player documents, and chat.',
      href: '/platform-admin/help/coaches',
      topicCount: 9,
      keywords: ['customer', 'coach', 'coaches portal', 'roster', 'schedule', 'dues', 'documents', ...(CHAT_PAUSED ? [] : ['chat', 'tournament chat', 'staff room', 'staff chat'])],
    },
    {
      title: 'Accounting',
      desc: 'Customer-facing guide for ledgers, budget planning, budget vs. actual reporting, and team allocations.',
      href: '/platform-admin/help/accounting',
      topicCount: 7,
      keywords: ['customer', 'accounting', 'ledger', 'budget', 'expense', 'allocation'],
    },
    {
      title: 'Families',
      desc: 'Customer-facing guide for the household book: the Families tab and its Show pill, a family’s record, no family on file and Ask the coaches, Duplicates, messaging, and data export. League Plus/Club plans, per-member permission.',
      href: '/platform-admin/help/families',
      topicCount: 5,
      keywords: ['customer', 'family', 'families', 'household', 'guardian', 'duplicates', 'merge', 'opt out', 'export', 'privacy'],
    },
    {
      title: 'Communications',
      desc: 'Customer-facing guide for the club’s group email: writing to families, coaches and the board, where replies go, the list of what was sent and who can read it, and finishing an email that stopped partway.',
      href: '/platform-admin/help/communications',
      topicCount: 6,
      keywords: ['customer', 'communications', 'email families', 'email coaches', 'email the board', 'new email', 'replies', 'sent emails', 'board email'],
    },
    {
      title: 'Org admin & setup',
      desc: 'Customer-facing guide for members, roles, plan & billing, settings, modules, and org setup — including Plan & billing (billing address and taxes) and the Club setup checklist.',
      href: '/platform-admin/help/org',
      topicCount: 8,
      keywords: ['customer', 'members', 'roles', 'plan & billing', 'subscription', 'settings', 'billing', 'set up your club', 'plan ends on', 'keep plan', 'ending reminder'],
    },
    {
      title: 'Exports & downloads',
      desc: 'Customer-facing guide for Excel, CSV, PDF, and calendar exports, including privacy and plan rules.',
      href: '/platform-admin/help/exports',
      topicCount: 6,
      keywords: ['customer', 'export', 'xlsx', 'csv', 'pdf', 'ics', 'calendar'],
    },
  ];

  const internalCards: HelpHubCard[] = [
    {
      title: 'Platform Admin Operations',
      desc: 'Employee SOPs for the menu, Today and Find, the club and person records (one pencil, Put it back, the Story), password resets, overrides, plan changes, audit review, retention, feedback triage, errors, the approval queue, email templates, campaigns, and leads.',
      href: '/platform-admin/help/platform-admin',
      topicCount: 25,
      keywords: ['find', 'today', 'club record', 'person record', 'put it back', 'story', 'password reset', 'override', 'billing', 'overdue endings', 'finish this ending', 'plan ending emails', 'daily job', 'module access', 'comp period', 'audit', 'records opened', 'bulk changes', 'feedback triage', 'errors', 'approval queue', 'email templates', 'campaigns', 'leads'],
    },
  ];

  const rolePaths: HelpHubRolePath[] = [
    {
      title: 'Platform Support',
      steps: [
        { label: 'Find a club or a person, and read the club record', href: '/platform-admin/help/platform-admin#club-record' },
        { label: 'Reset a customer password', href: '/platform-admin/help/platform-admin#reset-password' },
        { label: 'Help a customer manage members and roles', href: '/platform-admin/help/org#recipe-fix-member-access' },
        { label: 'Document support work', href: '/platform-admin/help/platform-admin#support-notes' },
        { label: 'Investigate account changes', href: '/platform-admin/help/platform-admin#audit-investigation' },
      ],
    },
    {
      title: 'Product Operator',
      steps: [
        { label: 'Triage feedback and find related error groups', href: '/platform-admin/help/platform-admin#feedback-triage' },
        { label: 'Review and action the approval queue', href: '/platform-admin/help/platform-admin#change-requests' },
        { label: 'Edit an email template safely', href: '/platform-admin/help/platform-admin#email-templates' },
        { label: 'Read the Campaigns record', href: '/platform-admin/help/platform-admin#email-batch-send' },
        { label: 'Work with plans, pricing, and the feature matrix', href: '/platform-admin/help/platform-admin#plans-pricing' },
      ],
    },
    {
      title: 'Growth Operator',
      steps: [
        { label: 'Manage the early-access lead pipeline', href: '/platform-admin/help/platform-admin#early-access-pipeline' },
        { label: 'Read the Campaigns record', href: '/platform-admin/help/platform-admin#email-batch-send' },
        { label: 'Reorder and publish a pitch deck, or make a new one', href: '/platform-admin/help/platform-admin#pitch-decks' },
        { label: 'Review growth signals in Business numbers', href: '/platform-admin/business-numbers' },
      ],
    },
    {
      title: 'Billing Specialist',
      steps: [
        { label: 'Read a club\'s Money tab and refund a charge', href: '/platform-admin/help/platform-admin#club-money' },
        { label: 'Temporarily override billing access', href: '/platform-admin/help/platform-admin#billing-overrides' },
        { label: 'Cancel a customer subscription', href: '/platform-admin/help/platform-admin#cancel-subscription' },
        { label: 'Handle retained or at-risk accounts', href: '/platform-admin/help/platform-admin#retention' },
        { label: 'Run guarded bulk operations', href: '/platform-admin/help/platform-admin#bulk-operations' },
      ],
    },
    {
      title: 'Customer Owner or Admin',
      steps: [
        { label: 'Get a club through setup', href: '/platform-admin/help/org#recipe-set-up-your-club' },
        { label: 'Invite members and choose roles', href: '/platform-admin/help/org#recipe-invite-member' },
        { label: 'Fix member access problems', href: '/platform-admin/help/org#recipe-fix-member-access' },
        { label: 'Turn on modules included in a plan', href: '/platform-admin/help/org#recipe-enable-modules' },
        { label: 'Explain Plan & billing, the billing address and taxes', href: '/platform-admin/help/org#club-plan-and-billing' },
        { label: 'Explain People: who is listed, document reminders and the file clock', href: '/platform-admin/help/org#club-people' },
        { label: 'Explain exports and downloads', href: '/platform-admin/help/exports' },
      ],
    },
    {
      title: 'Tournament Operator',
      steps: [
        { label: 'Open team registration', href: '/platform-admin/help/tournaments#recipe-open-tournament-registration' },
        { label: 'Review team registrations', href: '/platform-admin/help/tournaments#recipe-review-tournament-teams' },
        { label: 'Let teams pay online by card', href: '/platform-admin/help/tournaments#online-payments' },
        { label: 'Build and adjust the schedule', href: '/platform-admin/help/tournaments#recipe-build-tournament-schedule' },
        { label: 'Enter and finalize scores', href: '/platform-admin/help/tournaments#recipe-finalize-tournament-scores' },
        { label: 'Fan following and score alerts', href: '/platform-admin/help/tournaments#public-site-preview' },
        ...(CHAT_PAUSED ? [] : [{ label: 'Chat with participating coaches', href: '/platform-admin/help/tournaments#tournament-chat' }]),
        { label: 'Close out the tournament', href: '/platform-admin/help/tournaments#recipe-closeout-tournament' },
      ],
    },
    {
      title: 'Registrar or League Admin',
      steps: [
        { label: 'Launch a house league season', href: '/platform-admin/help/house-league#recipe-launch-season' },
        { label: 'Find a child or a parent', href: '/platform-admin/help/house-league#find-a-child' },
        { label: 'Work the daily registration queue', href: '/platform-admin/help/registrations#recipe-daily-review-queue' },
        { label: 'Promote a waitlisted player', href: '/platform-admin/help/registrations#recipe-promote-waitlisted-player' },
        { label: 'Rate, draft and publish teams', href: '/platform-admin/help/house-league#recipe-build-teams' },
        { label: 'How coaches get their team page', href: '/platform-admin/help/house-league#coach-team-page' },
        { label: 'Generate games and run the schedule', href: '/platform-admin/help/house-league#recipe-generate-house-league-schedule' },
        { label: 'Divide the club’s time and hand out practices', href: '/platform-admin/help/house-league#house-league-time' },
      ],
    },
    {
      title: 'Coach or rep program admin',
      steps: [
        { label: 'Add a team and start its first season', href: '/platform-admin/help/rep-teams#recipe-create-team-program-year' },
        { label: 'Open tryouts and review applicants', href: '/platform-admin/help/rep-teams#recipe-open-tryouts-review-applicants' },
        { label: 'Invite a coach', href: '/platform-admin/help/rep-teams#recipe-assign-coach-access' },
        { label: 'Help a coach get started', href: '/platform-admin/help/coaches#recipe-first-login' },
        { label: 'Track team fees', href: '/platform-admin/help/coaches#recipe-track-dues' },
        ...(CHAT_PAUSED ? [] : [{ label: 'Coach tournament chat', href: '/platform-admin/help/coaches#recipe-tournament-chat' }]),
        ...(CHAT_PAUSED ? [] : [{ label: 'Team staff room (Premium)', href: '/platform-admin/help/coaches#recipe-staff-room' }]),
        { label: 'Families, the season recap & sharing a game (Premium)', href: '/platform-admin/help/coaches#premium-family-access' },
        { label: 'Families say if they’re coming', href: '/platform-admin/help/coaches#premium-families-say-coming' },
      ],
    },
    {
      title: 'Treasurer',
      steps: [
        { label: 'Add an entry', href: '/platform-admin/help/accounting#recipe-add-income-expense' },
        { label: 'Transfer money between the club’s books', href: '/platform-admin/help/accounting#recipe-transfer-between-ledgers' },
        { label: 'Bill the teams for a shared cost', href: '/platform-admin/help/accounting#allocations' },
        { label: 'Answer a payment request', href: '/platform-admin/help/accounting#payment-requests' },
        { label: 'Prepare a board-ready financial report', href: '/platform-admin/help/accounting#recipe-board-report' },
      ],
    },
  ];

  return (
    <HelpHubClient
      title="Help Center"
      subtitle="Customer-facing documentation and employee-only platform operations in one searchable place."
      searchPlaceholder="Search customer guides or platform admin SOPs..."
      cards={[...internalCards, ...customerCards]}
      rolePaths={rolePaths}
    />
  );
}
