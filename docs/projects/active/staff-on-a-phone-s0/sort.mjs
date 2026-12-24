/**
 * Staff on a phone, Session 0: every staff screen of the layout sweep's list, sorted into a place, one of F1's three
 * columns, and the ladder stage that walks it.
 *
 * col: 'phone' = Phone job · 'fine' = Fine on a phone · 'desk' = Desk job ("Best on a computer").
 * basis: 'ruled' = named in the owner's F1 answer of 2026-12-19 (the list, or one of the page's other two columns)
 *        'proposed' = this session's sort, for the owner to rule.
 * First match wins. The id is the sweep's own id.
 */
export const COL_LABEL = { phone: 'Phone job', fine: 'Fine on a phone', desk: 'Desk job' };

const R = (re, place, col, basis, stage, note = '') => ({ re, place, col, basis, stage, note });

export const RULES = [
  // ── Club admin ────────────────────────────────────────────────────────────────────────────────────────────────
  R(/^admin-(club-more|tourn-more)$/, 'The bar and the More sheet', 'phone', 'proposed', 'S1'),
  R(/^admin-(hub|hub-outside-permit|hub-admin|hub-treasurer)$/, 'Overview', 'phone', 'proposed', 'S1'),
  R(/^admin-notifications$/, 'Notifications', 'phone', 'proposed', 'S1'),
  R(/^admin-(club-setup|onboarding)$/, 'Setup and first run', 'fine', 'proposed', 'S10'),
  R(/^admin-org-members-audit$/, 'Organization: Audit log', 'desk', 'ruled', 'S3', 'the audit log'),
  R(/^admin-org-(board|members|members-invite|members-invite-level|members-manage|members-co-owner|members-step-down|members-treasurer)$/, 'Organization: The board (members)', 'phone', 'ruled', 'S3', 'members'),
  R(/^admin-org-billing$/, 'Plan and billing', 'fine', 'proposed', 'S3'),
  R(/^admin-org-settings-pdf$/, 'Organization: PDF settings', 'desk', 'ruled', 'S3', 'document templates'),
  R(/^admin-org-settings/, 'Organization: Settings', 'fine', 'proposed', 'S3'),
  R(/^admin-org-coach-links$/, 'Organization: Coach links', 'fine', 'proposed', 'S6'),
  R(/^admin-org-(permits|permit-window|permit-add|permits-setup|permits-setup-window)$/, 'Permits', 'desk', 'ruled', 'S4', 'permits'),
  R(/^admin-org-(venues|venues-window|venue-page|venues-add)$/, 'Venues', 'fine', 'proposed', 'S4'),
  R(/^admin-calendar-(dates-off|dates-off-list)$/, 'Calendar: close a place and tell everyone', 'phone', 'ruled', 'S4', 'close a place and tell everyone'),
  R(/^admin-calendar/, 'Calendar', 'phone', 'ruled', 'S4', 'the calendar'),
  R(/^admin-(schedule-new|schedule-new-opening)$/, 'Schedules: build a schedule', 'desk', 'ruled', 'S4', 'generating a schedule'),
  R(/^admin-(schedules|schedule|schedule-slot|schedule-bill|schedule-bill-window|schedule-dates-off|schedule-send)$/, 'Schedules: read, change a time, send', 'fine', 'proposed', 'S4'),
  R(/^admin-tournaments-(list|wall-treasurer)$/, 'Tournaments list (and its wall)', 'fine', 'ruled', 'S7', 'the Tournaments list'),
  R(/^admin-club-t-dashboard$/, 'Tournament in a club: Dashboard', 'phone', 'proposed', 'S7'),
  // rep teams
  R(/^admin-rep-team-(tryouts|tryouts-share-kit|tryouts-closed)$/, 'Rep teams: tryouts', 'fine', 'ruled', 'S6', 'tryouts'),
  R(/^admin-rep-(documents|documents-upload|shared-library)$/, 'Rep teams: documents and the shared library', 'fine', 'proposed', 'S6'),
  R(/^admin-rep-/, 'Rep teams: teams, roster, schedule, coaches', 'fine', 'ruled', 'S6', 'rep team roster, schedule and coaches'),
  // accounting
  R(/^admin-accounting-(budget)$/, 'Accounting: Budget', 'desk', 'ruled', 'S5', 'building a budget'),
  R(/^admin-accounting-(bva)$/, 'Accounting: Budget vs. Actual', 'desk', 'ruled', 'S5', 'Budget vs. Actual by line'),
  R(/^admin-accounting-(ledger|payees|payee-report)$/, 'Accounting: Ledger and payees', 'desk', 'ruled', 'S5', 'the ledger'),
  R(/^admin-accounting-bank$/, 'Accounting: Bank (the balance check)', 'desk', 'proposed', 'S5'),
  R(/^admin-accounting-(payment-requests)$/, 'Accounting: Payment requests', 'phone', 'ruled', 'S5', 'payment requests'),
  R(/^admin-accounting-(coming-due)$/, 'Accounting: Coming due', 'phone', 'ruled', 'S5', 'who has paid and what is waiting'),
  R(/^admin-(accounting|accounting-treasurer)$/, 'Accounting: Overview', 'phone', 'ruled', 'S5', 'who has paid and what is waiting'),
  R(/^admin-accounting-(teams|team|team-pill|team-closed|allocate|allocations|allocation|allocation-bill|allocation-new|online-payments|payouts-view)$/, 'Accounting: teams, allocations, payouts', 'fine', 'ruled', 'S5', 'teams and payouts in Accounting'),
  R(/^admin-accounting-setup/, 'Accounting: Setup', 'fine', 'proposed', 'S5'),
  // families and people
  R(/^admin-(families-duplicates|families-duplicates-children|family-child-split)$/, 'Families: duplicates', 'desk', 'ruled', 'S3', 'merging duplicates'),
  R(/^admin-(families|families-show|family|family-child)$/, 'Families: look up a family', 'phone', 'ruled', 'S3', 'look up a family and message them'),
  R(/^admin-people-(document-types|setup|setup-window)$/, 'People: document types and rules', 'desk', 'proposed', 'S3'),
  R(/^admin-(people|people-documents)$/, 'People and their documents', 'phone', 'proposed', 'S3'),
  R(/^admin-sponsorships/, 'Sponsorships', 'fine', 'ruled', 'S4', 'sponsors'),
  R(/^admin-(events-sign-ups|event-camp-signups|event-whos-coming)$/, 'Events and camps: sign-ups and who is coming', 'phone', 'proposed', 'S4'),
  R(/^admin-(events|events-add|events-add-camp|events-add-session|event-camp-staff-add)$/, 'Events and camps: set up', 'fine', 'proposed', 'S4'),
  R(/^admin-(club-emails|club-email-families-window)$/, 'Communications: send', 'phone', 'ruled', 'S4', 'look up a family and message them'),
  // public site
  R(/^admin-(public-site-look|public-site-look-ask|t-branding-look-club)$/, 'Public site: the look', 'desk', 'ruled', 'S4', "the public site's look"),
  R(/^admin-(public-site|public-site-lists|public-site-visibility|news-win|trophy-case|trophy-case-add|trophy-case-edit|trophy-case-import)$/, 'Public site: a notice, a photo, the trophy case', 'fine', 'ruled', 'S4', 'a notice or a photo on the public site'),
  // house league
  R(/^admin-(hl-registrations|hl-registrations-registrar)$/, 'House league: sign-ups', 'phone', 'ruled', 'S2', 'approve a sign-up'),
  R(/^admin-hl-schedule-generate$/, 'House league: generate the schedule', 'desk', 'ruled', 'S2', 'generating a schedule'),
  R(/^admin-hl-teams$/, 'House league: teams and the draft', 'desk', 'ruled', 'S2', 'the draft'),
  R(/^admin-(hl-schedule|hl-schedule-health|hl-schedule-add-game|hl-schedule-game-times)$/, 'House league: the schedule', 'phone', 'proposed', 'S2'),
  R(/^admin-(house-league|hl-season|hl-season-share-kit|hl-notifications|hl-standings)$/, 'House league: seasons, a season, standings', 'fine', 'proposed', 'S2'),
  R(/^admin-(hl-ledger)$/, "House league: the season's money", 'fine', 'proposed', 'S2'),
  R(/^admin-(hl-practice-time|hl-time|hl-time-own)$/, 'House league: field time', 'fine', 'proposed', 'S2'),
  R(/^admin-help/, 'Help', 'fine', 'proposed', 'S10'),
  // ── Tournament admin ──────────────────────────────────────────────────────────────────────────────────────────
  R(/^admin-t-dashboard$/, 'Dashboard', 'phone', 'proposed', 'S7'),
  R(/^admin-t-(check-in|staff-kit)$/, 'Check-in and the staff kit', 'phone', 'proposed', 'S7'),
  R(/^admin-t-results$/, 'Results and scores', 'phone', 'proposed', 'S7'),
  R(/^admin-t-communication$/, 'Messages', 'phone', 'proposed', 'S7'),
  R(/^admin-t-(registrations|manage)$/, 'Teams and registrations', 'phone', 'proposed', 'S7'),
  R(/^admin-t-schedule-(generator|playoff-generator)$/, 'Schedule: generate', 'desk', 'ruled', 'S7', 'generating a schedule'),
  R(/^admin-t-schedule-bracket-editor$/, 'Schedule: the bracket editor', 'desk', 'proposed', 'S7'),
  R(/^admin-t-(teams-import|schedule-import)$/, 'Imports', 'desk', 'proposed', 'S7'),
  R(/^admin-t-(schedule|schedule-add-game|schedule-add-game-order|schedule-move-order|schedule-rain-delay)$/, 'Schedule: read, move a game, rain delay', 'phone', 'proposed', 'S7'),
  R(/^admin-t-schedule-(health|timeline|playoff-timeline|bracket)$/, 'Schedule: health, timeline, bracket', 'fine', 'proposed', 'S7'),
  R(/^admin-t-settings-audit$/, 'Settings: Audit log', 'desk', 'ruled', 'S7', 'the audit log'),
  R(/^admin-t-settings-pdf$/, 'Settings: PDF settings', 'desk', 'ruled', 'S7', 'document templates'),
  R(/^admin-t-(branding-look)$/, 'The site: its look', 'desk', 'ruled', 'S7', "the public site's look"),
  R(/^admin-t-(settings-|branding|divisions|rules|venues|sponsors|sponsor-window|summary|preview)/, 'Set up: divisions, rules, venues, sponsors, settings, summary', 'fine', 'proposed', 'S7'),
  // ── Premium Coaches Portal ────────────────────────────────────────────────────────────────────────────────────
  R(/^coach-(overview|team-hub|team-hub-more|team-hub-switcher|notifications)$/, 'Overview, the bar, notifications', 'phone', 'proposed', 'S1'),
  R(/^coach-(help|help-drawer)$/, 'Help', 'fine', 'proposed', 'S10'),
  R(/^coach-(schedule|attendance|game-console)/, 'Schedule, attendance, the game console', 'phone', 'proposed', 'S9'),
  R(/^coach-(roster|depth-chart|player)/, 'Roster and the player page', 'phone', 'proposed', 'S9'),
  R(/^coach-(lineups|lineup-)/, 'Lineups', 'phone', 'proposed', 'S9'),
  R(/^coach-(practice-|finished-practices)/, 'Practice plans and run mode', 'phone', 'proposed', 'S9'),
  R(/^coach-(development|player-development)/, 'Skills and goals', 'phone', 'proposed', 'S9'),
  R(/^coach-(dues)/, 'Money: dues', 'phone', 'proposed', 'S9'),
  R(/^coach-(budget|budget-vs-actual|bva-activity|bva-months|budget-period)$/, 'Money: Budget and Budget vs. Actual', 'desk', 'ruled', 'S9', 'building a budget; Budget vs. Actual by line (D1 rules rows for reading them)'),
  R(/^coach-(ledger-bank)$/, 'Money: Ledger and Bank', 'desk', 'ruled', 'S9', 'the ledger'),
  R(/^coach-(accounting|transactions|payables|payables-schedule|payees|payee|commitment|fundraisers|fundraiser|sponsor|sponsors-list|club|club-bill|settings-money)$/, 'Money: record, payables, fundraising, the club', 'fine', 'proposed', 'S9'),
  R(/^coach-(announcements)$/, 'Email families', 'phone', 'proposed', 'S9'),
  R(/^coach-(documents)$/, 'Documents', 'fine', 'proposed', 'S9'),
  R(/^coach-(tryouts|tryouts-share-kit)$/, 'Tryouts', 'phone', 'proposed', 'S9'),
  R(/^coach-(history|opponent)/, 'Insights', 'fine', 'proposed', 'S9'),
  R(/^coach-(staff|settings|settings-lineups|settings-tags|billing)$/, 'Staff, settings, plan', 'fine', 'proposed', 'S9'),
  R(/^coach-(season-end|finished-)/, 'A closed season', 'fine', 'proposed', 'S9'),
  // ── Free Coaches Portal ───────────────────────────────────────────────────────────────────────────────────────
  R(/^free-coach-(overview|overview-more|roster|schedule|tournaments|all-tournaments|notifications|teams)$/, 'Overview, roster, schedule, tournaments', 'phone', 'proposed', 'S9'),
  R(/^free-coach-help$/, 'Help', 'fine', 'proposed', 'S10'),
  R(/^free-coach-/, 'Fees, announcements, explore', 'fine', 'proposed', 'S9'),
  // ── Game-day volunteers ───────────────────────────────────────────────────────────────────────────────────────
  R(/^guest-scorekeeper/, 'Scorekeeper', 'phone', 'proposed', 'S8'),
  R(/^guest-check-in/, 'Gate', 'phone', 'proposed', 'S8'),
];

export function sortScreen(id) {
  for (const r of RULES) if (r.re.test(id)) return r;
  return null;
}

export const PORTAL = (row) => {
  const f = row.id.split('-')[0];
  if (f === 'coach') return 'Premium Coaches Portal';
  if (f === 'free') return 'Free Coaches Portal';
  if (f === 'guest') return 'Game-day volunteers';
  if (f === 'admin') return /^repClub/.test(row.session) ? 'Club admin' : 'Tournament admin';
  return null;
};
