/**
 * lib/export/catalog.ts
 * Central registry of every export surface in FieldLogicHQ.
 *
 * EXPORT STANDARD: Every admin page that displays a filterable table of
 * records with five or more columns — or where the data is intended to flow
 * outside the platform — must have an entry here. Either the entry describes
 * a live ExportMenu, or it sets `omittedReason` explaining why export is not
 * appropriate. A table page with no ExportMenu and no catalog entry is a bug.
 *
 * This file is the source of truth for:
 *   - Help documentation availability tables
 *   - Plan-feature audit (pricing accuracy)
 *   - Coverage gap detection (CI can check: every catalogued surface without
 *     omittedReason must have an ExportMenu in its page file)
 */

export interface ExportCatalogEntry {
  /** Stable unique ID — kebab-case, never reused */
  id: string;
  /** Human-readable label shown in help documentation */
  label: string;
  /** Module this export belongs to */
  module:
    | 'tournaments'
    | 'house_league'
    | 'rep_teams'
    | 'accounting'
    | 'families'
    | 'coaches'
    | 'org'
    | 'platform_admin';
  /** Brief description of the page */
  page: string;
  /** Source file path (relative to repo root) */
  file: string;
  /** Formats available on this surface */
  formats: ('xlsx' | 'csv' | 'ics' | 'pdf' | 'json')[];
  /** The format an export leads with — a primary click where the surface has one, the first row of the
   *  admin's one-button menu (2026-10-01). 'pdf' is a ruled exception:
   *  the coaches tryout report defaults to the board-safe PDF so the safe-to-share variant is
   *  the path of least resistance (Tryout Insights ruling R1, 2026-08-02). */
  defaultFormat: 'xlsx' | 'csv' | 'pdf';
  /** Minimum plan required for this export. Absent = no plan gate. */
  minPlan?: 'tournament' | 'tournament_plus' | 'league' | 'club';
  /** Module-level feature gate key (from lib/plan-features.ts), if applicable */
  moduleGate?: string;
  /** Who can reach this export surface */
  audiences: ('org_admin' | 'coach' | 'treasurer' | 'platform_admin' | 'public')[];
  /**
   * Specific capabilities required beyond the plan gate.
   * Enables granular role control when plan-level gates are too coarse.
   */
  requiredCapabilities?: string[];
  /** Whether any ExportColumnDef in this export is marked sensitive: true */
  includesSensitiveFields: boolean;
  /**
   * 'excluded_by_default'  — sensitive columns appear only in opt-in variant
   * 'opt_in_required'      — user must take a deliberate action (same as above, explicit label)
   * 'included_justified'   — sensitive in base export; justification must be written here
   */
  sensitiveFieldPolicy?: 'excluded_by_default' | 'opt_in_required' | 'included_justified';
  /**
   * Required when sensitiveFieldPolicy = 'included_justified'.
   * Must name the specific role, export name, and use-case justification.
   */
  sensitiveFieldJustification?: string;
  /** Does the export reflect the user's current on-screen filters? */
  respectsCurrentFilters: boolean;
  /** Is data fetched server-side for full-dataset export? */
  serverSide: boolean;
  /** One-sentence description for the help documentation availability table */
  helpSummary: string;
  /**
   * Set when a table page intentionally has no export — replaces ExportMenu.
   * Valid reasons: data too sensitive to export, configuration surface not data
   * surface, module not yet in scope, legacy route being deprecated.
   * A table page with no ExportMenu and no omittedReason is a bug.
   */
  omittedReason?: string;
  /**
   * Implementation phase. Present on entries that are planned but not yet built.
   *
   * ⚠ IT MEANS THE WHOLE SURFACE, NOT ONE FORMAT. Two entries used it to mean "a PDF is coming
   * later" while the screen exported happily in three other formats — and to anything reading the
   * schema (this registry's gate, the operator page, the help table) that says the export does not
   * exist at all. `formats` already records which formats are live. Remove this when the export
   * ships; never use it to park a format.
   */
  plannedPhase?: string;
  /**
   * CAN THE PRODUCT READ THIS FILE BACK? The path of the importer that does, or absent for a
   * one-way export.
   *
   * ⚠⚠ THIS IS LOAD-BEARING IN TWO DIRECTIONS, which is why it is recorded rather than remembered.
   *
   * Outward, it is a real capability a club asks about before buying — *can we get our data out,
   * and can we fix it in Excel and put it back?* — and until now nothing in the product recorded
   * the answer.
   *
   * Inward, it decides whether the file may carry a MASTHEAD. A round-trip file has to start on
   * its column row, because the importer reads the first non-empty row as the headings. On
   * 2026-09-05 two separate changes nearly put a title block on one — the second was
   * **Coaches → Team Schedule**, whose importer is written to read the export's own column
   * spellings while nothing on that screen says so. It looks exactly like a harmless dataset.
   * `tests/unit/export-masthead-guard.test.ts` refuses it now; this field is how a human finds
   * out before the build does.
   */
  roundTrip?: string;
  /**
   * The test that PROVES the round trip — the file built from the exporter, read back by the reader.
   *
   * ⚠⚠ REQUIRED WHENEVER `roundTrip` IS SET, AND THIS FIELD EXISTS BECAUSE THE CLAIM WAS FALSE FOR
   * A WEEK (2026-09-10). `roundTrip` is published to the platform-admin Export Registry and to the
   * customer help system — it is the product telling a coach "edit this file and bring it back" —
   * and the gate behind it verified only that the named reader FILE EXISTED. Meanwhile the Budget
   * plan's own file came back with no amounts (its money column was renamed `Planned` on 2026-09-02
   * and the reader's alias list was never told), with every cost line silently dropped (the line
   * marker went with the sub-rows on 2026-09-09), and with every money-in line re-read as a new
   * cost. Three defects, eight days, one green gate.
   *
   * ⚠ THE TEST MUST BUILD ITS FIXTURE FROM THE EXPORTER'S OWN COLUMN DEFINITIONS, never from
   * hand-typed headers — a test that spells the headings out cannot see a rename, and a rename was
   * two of those three defects. That is the whole technique; copy it rather than inventing another.
   */
  roundTripTest?: string;
  /**
   * Why a `roundTrip` claim has no test yet — the exception register, in this repo's usual shape.
   *
   * A claim with neither a test nor a stated gap fails the build. This field is deliberately
   * uncomfortable to write: it records a promise the product is making to a coach with nothing
   * standing behind it, and it should read that way to whoever finds it.
   */
  roundTripTestGap?: string;
  /**
   * A file whose columns happen to match an importer's aliases without being designed to — a
   * coach could reasonably try it and get a wrong result. Recorded so the answer to "can I
   * re-upload this?" is never a shrug.
   */
  roundTripCaveat?: string;
}

// ---------------------------------------------------------------------------
// Existing export surfaces (Phase A1) — migrated from inline CSV to ExportMenu
// in Phase C. These entries reflect the PLANNED state after Phase C ships.
// ---------------------------------------------------------------------------

export const EXPORT_CATALOG: ExportCatalogEntry[] = [
  // ── Tournament: Registrations ────────────────────────────────────────────
  {
    id: 'tournament-registrations',
    label: 'Tournament Registrations',
    module: 'tournaments',
    page: 'Teams & Registrations',
    file: 'app/[orgSlug]/admin/tournaments/registrations/page.tsx',
    formats: ['xlsx', 'csv', 'pdf'],
    defaultFormat: 'xlsx',
    minPlan: 'tournament_plus',
    moduleGate: 'registration_export',
    audiences: ['org_admin'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'excluded_by_default',
    respectsCurrentFilters: true,
    serverSide: true,
    helpSummary:
      // The "(PDF coming in Phase F3)" this sentence used to carry outlived the PDF's arrival by
      // months — the same stale-claim class this whole export-quality programme exists to kill.
      // Found while writing the Working-sheets prompt; fixed in passing 2026-08-24.
      'Export the registered team list with coach names, emails, division, payment status, and slot assignments. The PDF prints a division-grouped register of the registered teams.',
  },
  /* ⚰ THE THREE `*-legacy` ENTRIES ARE GONE (2026-09-06). They described the old top-level
     `/admin/teams`, `/admin/schedule` and `/admin/results` routes, which were deleted at some
     point without their entries — so the registry went on listing three exports nobody could
     reach, each carrying an "Open Decision" note asking whether the route was still user-visible.
     The answer had been no for long enough that the files were gone. An entry describing a page
     that does not exist is not a record, it is a rumour, and `check:export-catalog` now refuses
     one. */

  // ── Tournament: Schedule ─────────────────────────────────────────────────
  {
    id: 'tournament-schedule',
    label: 'Tournament Schedule',
    module: 'tournaments',
    page: 'Schedule Management',
    file: 'app/[orgSlug]/admin/tournaments/schedule/page.tsx',
    formats: ['xlsx', 'csv', 'ics', 'pdf'],
    defaultFormat: 'xlsx',
    // xlsx/CSV/iCal: free — PDF: tournament_plus (handled per-format in ExportMenu)
    minPlan: 'tournament',
    audiences: ['org_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary:
      'Export the game schedule with date, time, division, teams, venue, and status. iCal format adds games directly to Google Calendar, Apple Calendar, or Outlook. The PDF is a wall copy — one section per day, so a parent can find one game at a glance.',
  },

  // ── Tournament: Results ──────────────────────────────────────────────────
  {
    id: 'tournament-results',
    label: 'Tournament Results & Scoring',
    module: 'tournaments',
    page: 'Results & Scoring',
    file: 'app/[orgSlug]/admin/tournaments/results/page.tsx',
    formats: ['xlsx', 'csv', 'pdf'],
    defaultFormat: 'xlsx',
    // xlsx/CSV: free — PDF: tournament_plus
    minPlan: 'tournament',
    audiences: ['org_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary:
      'Export game results with scores, division, and status. The PDF is the printed register — one section per division, landscape. It deliberately OMITS the three score-audit columns (submitted by / at / source), which are working data and stay in xlsx and csv.',
  },
  // ── Accounting (Club Tier Stage 3a: one page with tabs) ────────────────────
  {
    // Club Accounting · Teams (Ask 1, 2026-10-16): the Overview's teams table moved to its own tab, with its own Export.
    id: 'accounting-teams',
    label: 'Accounting Teams',
    module: 'accounting',
    page: 'Accounting › Teams',
    file: 'app/[orgSlug]/admin/accounting/teams/page.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['org_admin', 'treasurer'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary:
      "Export the teams on screen for the fiscal year on the Year pill (narrowed by Level, when one is picked), in the order on screen: each team's level, its age group once your club has checked its age groups, allocated, collected, outstanding and overdue, its requests waiting, and its cash on hand held by the team, then the club's totals and the teams' cash on a row of its own.",
  },
  {
    // Club seats Stage 4 (ruling 8): the list behind the "Owed to the club" tile.
    id: 'accounting-owed',
    label: 'Owed to the Club',
    module: 'accounting',
    page: 'Accounting › Owed to the club',
    file: 'app/[orgSlug]/admin/accounting/owed/page.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['org_admin', 'treasurer'],
    includesSensitiveFields: false,
    respectsCurrentFilters: false,
    serverSide: false,
    helpSummary:
      'Export who owes the club today: each rep team that owes and each live house league season still owing, largest first, with what is overdue or how many players owe, then the total. No player or family is named.',
  },
  {
    id: 'accounting-ledger',
    label: 'Accounting Ledger',
    module: 'accounting',
    page: 'Accounting › Ledger',
    file: 'app/[orgSlug]/admin/accounting/ledger/page.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['org_admin', 'treasurer'],
    includesSensitiveFields: false,
    respectsCurrentFilters: false,
    serverSide: true,
    helpSummary:
      'Export every entry on the book for the period on screen — not just the lines loaded — oldest first, with one signed Amount column (money out is negative). A void line is kept and marked VOID, a pending one PENDING, and neither counts in the totals at the foot.',
  },
  {
    id: 'accounting-allocations',
    label: 'Accounting Allocations',
    module: 'accounting',
    page: 'Accounting › Allocations',
    file: 'app/[orgSlug]/admin/accounting/allocations/page.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['org_admin', 'treasurer'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary:
      "Export the view on screen: By allocation (each allocation with its teams, allocated, collected, outstanding and overdue) or Coming due (each team's installment, its due date and how late it is).",
  },
  {
    id: 'accounting-allocation',
    label: 'An Allocation',
    module: 'accounting',
    // Stage 3d: an allocation is a WINDOW (opened from every door), and its Export sits in the window's foot.
    page: 'Accounting › an allocation’s window',
    file: 'components/admin/kit/club/money/AllocationRecordWindow.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['org_admin', 'treasurer'],
    includesSensitiveFields: false,
    respectsCurrentFilters: false,
    serverSide: false,
    helpSummary:
      'Export one row per team installment: the team, the amount and due date, its state, and once received the day, how it came, the reference and who recorded it.',
  },
  {
    id: 'accounting-payment-requests',
    label: 'Payment Requests',
    module: 'accounting',
    page: 'Accounting › Payment requests',
    file: 'app/[orgSlug]/admin/accounting/payment-requests/page.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['org_admin', 'treasurer'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary:
      "Export the teams' payment requests on screen — waiting and decided — with each one's direction, how the coach filed it, the amount, the decision, how it was paid and any reason given.",
  },
  {
    id: 'accounting-team-account',
    label: "A Team's Account with the Club",
    module: 'accounting',
    page: 'Accounting › Teams › a team',
    file: 'app/[orgSlug]/admin/accounting/teams/[teamId]/page.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['org_admin', 'treasurer'],
    includesSensitiveFields: false,
    respectsCurrentFilters: false,
    serverSide: false,
    helpSummary:
      "Export the team's statement with the club, season by season: what the club billed, what it collected, what it paid the team on request, and what is still outstanding after each line.",
  },

  // ── Platform Admin: Early Access Leads ──────────────────────────────────
  {
    id: 'platform-admin-bookkeeping-expenses',
    label: 'Proprietor expense detail',
    module: 'platform_admin',
    page: 'Private Bookkeeping',
    file: 'app/platform-admin/bookkeeping/BookkeepingClient.tsx',
    formats: ['csv'],
    defaultFormat: 'csv',
    audiences: ['platform_admin'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'included_justified',
    sensitiveFieldJustification: 'Only the named proprietor can reach this export after an exact-email platform-session check. Original amounts, notes, correction reasons and receipt references are needed for accountant review.',
    respectsCurrentFilters: true,
    serverSide: true,
    helpSummary: 'Owner-only CSV of selected expenses and all their revisions, with private receipt download references.',
  },
  {
    id: 'platform-admin-bookkeeping-gst-worksheet',
    label: 'GST/HST return worksheet',
    module: 'platform_admin',
    page: 'Private Bookkeeping',
    file: 'app/platform-admin/bookkeeping/ReportsGstReturn.tsx',
    formats: ['csv'],
    defaultFormat: 'csv',
    audiences: ['platform_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Owner-only CSV of the GST/HST return lines 101 to 109 for the chosen dates, with a note on any line that is partial, calculated or not available. An aid for filing, not the return.',
  },
  {
    id: 'platform-admin-bookkeeping-gst-return-detail',
    label: 'GST/HST return line detail',
    module: 'platform_admin',
    page: 'Private Bookkeeping',
    file: 'app/platform-admin/bookkeeping/GstReturnWindows.tsx',
    formats: ['csv'],
    defaultFormat: 'csv',
    audiences: ['platform_admin'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'included_justified',
    sensitiveFieldJustification: 'Only the named proprietor can reach this export after an exact-email platform-session check. The invoices behind lines 101 and 103 name the buying club (an individual coach appears only as "Coach"), and line 106 names each supplier, because the accountant checks the return against them.',
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Owner-only CSV of what stands behind one return line: the invoices on lines 101 and 103, or the expenses and their credits on line 106.',
  },
  {
    // Plans & pricing Stage 2 Part 4d (drawings 2026-11-07, "Export registry, three entries").
    id: 'platform-admin-bookkeeping-sales-by-month',
    label: 'Sales by month',
    module: 'platform_admin',
    page: 'Private Bookkeeping',
    file: 'app/platform-admin/bookkeeping/ReportsSales.tsx',
    formats: ['csv'],
    defaultFormat: 'csv',
    audiences: ['platform_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Owner-only CSV of sales by month for the chosen dates: invoiced, voided, credit notes, net sales, GST/HST, collected and written off, in CAD, with the period total and how it differs from line 101 of the GST/HST return. Totals only: no buyer is named.',
  },
  {
    // The accountant package (one ZIP). Plans & pricing Stage 2 Part 4e and the owner ruling of 2026-11-08 added its ONE invoice
    // file (invoices-and-credit-notes.csv, shared with GST/HST Stage 4b Session D); privacy limits per /legal
    // STAFF_CROSS_CLUB_BILLING_LISTS.md Recommendation 3.
    id: 'platform-admin-bookkeeping-accountant-package',
    label: 'Accountant package',
    module: 'platform_admin',
    page: 'Private Bookkeeping',
    file: 'app/api/platform-admin/bookkeeping/package/route.ts',
    formats: ['csv'],
    defaultFormat: 'csv',
    audiences: ['platform_admin'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'included_justified',
    sensitiveFieldJustification: 'Only the named proprietor can reach this export after an exact-email platform-session check. The expense files name each supplier and keep receipts and correction reasons. The invoice file names the buying club for each invoice and credit note (an individual coach appears only as "Coach"), because the accountant checks the books and the GST/HST return against them. The GST/HST files (worksheet, credits, and the returns marked filed) hold only the return\'s figures, invoice and credit note numbers, and supplier names. No person’s name, email, billing address or postal code is in it.',
    respectsCurrentFilters: true,
    serverSide: true,
    helpSummary: 'Owner-only ZIP for the accountant: expenses with their receipts, owner transfers, and every invoice and credit note in the chosen dates with its sales and GST/HST figures in CAD, the GST/HST return worksheet for those dates with the credits behind line 106 and any return marked filed, plus a note of what the package does and does not hold.',
  },
  {
    // Plans & pricing Stage 2 Part 4 (owner rulings 2026-11-07); justification as /legal wrote it
    // (docs/agents/legal/STAFF_CROSS_CLUB_BILLING_LISTS.md, Recommendation 1).
    id: 'platform-admin-renewals-coming-up',
    label: 'Renewals · Coming up',
    module: 'platform_admin',
    page: 'Renewals',
    file: 'app/platform-admin/renewals/RenewalsClient.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    audiences: ['platform_admin'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'included_justified',
    sensitiveFieldJustification:
      'Super admin, Billing and Support (need-to-know, billing follow-up). Includes Coaches Portals bought by one coach: the team’s name with its plan and what it owes is that coach’s personal information. No person name, email, address or card details. Audited before the file is sent.',
    respectsCurrentFilters: true,
    serverSide: true,
    helpSummary:
      'Every plan that renews or ends in the dates picked (and the trials still marked trial after their date): date, what happens, club or portal, plan, and the price on file before tax in its own currency. From our records, no Stripe call. Supports format=xlsx|csv.',
  },
  {
    id: 'platform-admin-renewals-unpaid',
    label: 'Renewals · Unpaid bills',
    module: 'platform_admin',
    page: 'Renewals',
    file: 'app/platform-admin/renewals/RenewalsClient.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    audiences: ['platform_admin'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'included_justified',
    sensitiveFieldJustification:
      'Super admin, Billing and Support (need-to-know, billing follow-up). Includes Coaches Portals bought by one coach: the team’s name with its plan and what it owes is that coach’s personal information. No person name, email, address or card details. Audited before the file is sent.',
    respectsCurrentFilters: true,
    serverSide: true,
    helpSummary:
      'Every open (or written-off) bill in our own invoice record, in the site’s Stripe mode: issued, club or portal, bill, before tax, tax and total in the bill’s currency with CAD beside it, and the past-due clubs with no bill in our record. Supports format=xlsx|csv.',
  },
  {
    id: 'platform-admin-early-access',
    label: 'Early Access Leads',
    module: 'platform_admin',
    page: 'Leads',
    file: 'app/platform-admin/early-access/LeadsScreen.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    audiences: ['platform_admin'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'included_justified',
    sensitiveFieldJustification:
      'Super admin, Product and Growth only (the growth power; Support console Stage 7, owner build gate 2026-10-27). Leads are prospective customers whose contact data is the export’s purpose. Server-side, every row, audited before the file is sent (nothing is sent if the entry cannot be written), formula-safe in every column, and a lead who asked not to be contacted has an empty email cell.',
    respectsCurrentFilters: true,
    serverSide: true,
    helpSummary:
      'Every lead in the list on screen (its scope and filter): contact, interest, step and why it was lost, source, page, consent, next action, follow-up and sign-up. Staff notes are not in the file. Supports format=xlsx|csv.',
  },

  {
    // The PDF is the printed REGISTER (Phase 2 Registers pass): division sections with their
    // own counts, and player / registered / status / fee paid. It deliberately carries none of
    // the sensitive columns the spreadsheets do — a printed page gets left on tables.
    id: 'house-league-season-registrations',
    label: 'House league Season Registrations',
    module: 'house_league',
    page: 'Season Registrations',
    file: 'app/[orgSlug]/admin/house-league/seasons/[seasonId]/registrations/page.tsx',
    formats: ['xlsx', 'csv', 'pdf'],
    defaultFormat: 'xlsx',
    minPlan: 'league',
    moduleGate: 'league_exports',
    audiences: ['org_admin'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'excluded_by_default',
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary:
      'Export season registrations with player info, guardian contacts, division, status, and preferences. The PDF prints a division-grouped register with counts — names, dates and fees only, no contact details.',
  },
  {
    // Club Tier 9b-2 Part 4: the season's Money page is its book — every fee in, every refund out, every corrected price.
    id: 'house-league-season-money',
    label: 'House league Season Money',
    module: 'house_league',
    page: 'Season Money',
    file: 'app/[orgSlug]/admin/house-league/seasons/[seasonId]/money/page.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'league',
    moduleGate: 'league_exports',
    audiences: ['org_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: false,
    serverSide: false,
    helpSummary:
      'Export the season’s book: every registration fee received, every refund, and every corrected price, with the date, the player and how it was paid.',
  },
  {
    // Catalog true-up 2026-08-02 (Tryout Insights Phase 1): this export shipped in Phase D1 but
    // the entry still claimed "not yet implemented" and pointed at a page that never existed.
    id: 'rep-teams-tryout-registrations',
    label: 'Rep teams Tryout Registrations',
    module: 'rep_teams',
    // Club Tier Stage 2: the team's Tryouts page, on the team's live season (the season page is gone).
    page: 'Team — Tryouts',
    file: 'app/[orgSlug]/admin/rep-teams/teams/[teamId]/tryouts/page.tsx',
    // The PDF is the printed REGISTER (Phase 2 Registers pass): status sections with counts, and
    // the consent record. No contact details, no notes, no consent IP — those stay in the sheets.
    formats: ['xlsx', 'csv', 'pdf'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['org_admin'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'excluded_by_default',
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary:
      'Export tryout applicants with player info, guardian contacts, consent audit columns, and application status. The PDF prints a status-grouped register with counts and the consent record — no contact details.',
  },
  {
    id: 'coaches-tryout-check-in',
    label: 'Coaches Portal — Tryout Check-in Sheet',
    module: 'coaches',
    page: 'Tryouts — Tryout day (Check-in)',
    file: 'app/[orgSlug]/coaches/teams/[teamId]/tryouts/page.tsx',
    formats: ['pdf'],
    defaultFormat: 'pdf',
    // ⚠ NOT an Export menu — a "Print sheet" button on the check-in face, because it is the
    // paper equivalent of the screen beside it rather than a data extract. Catalogued anyway:
    // it is a document a customer produces, and it was the only one missing from the list that
    // tells customers what this product prints (Working-sheets pass, owner-approved 2026-08-24).
    //
    // ⚠ NO PLAN GATE, and that is a statement of fact, not an aspiration. The button has been
    // ungated since it shipped; adding `pdf_exports` here would be a claim the code does not
    // make, and enforcing it would take a working sheet away from teams that print one today.
    // A packaging call, not this pass's.
    audiences: ['coach'],
    requiredCapabilities: ['tryouts'],
    // Bib, first/last name and age. No date of birth, no guardian, no contact details — the
    // same privacy floor as the two tryout registers.
    includesSensitiveFields: false,
    respectsCurrentFilters: false,
    serverSide: false,
    helpSummary:
      'Print the day-of check-in sheet: every candidate with their bib number and age, a box to tick as each one arrives, and room for a note. Named for the session it is for, on your team’s paper. In a blind tryout it prints bib numbers only and says so.',
  },
  {
    id: 'coaches-tryout-report',
    label: 'Coaches Portal — Tryout Report',
    module: 'coaches',
    page: 'Tryouts — Build your team (Tryout report)',
    file: 'app/[orgSlug]/coaches/teams/[teamId]/tryouts/page.tsx',
    formats: ['xlsx', 'pdf'],
    // Ruled exception to the xlsx-primary standard (R1, 2026-08-02): the board-safe PDF —
    // aggregates and roster names only — is the default so the shareable variant is the easy one.
    // Full detail (names × scores × decisions) exists only behind an explicit staff-only confirm,
    // and not at all while blind evaluation is on.
    // NOTE for any future coverage check: this surface deliberately uses a bespoke menu (mockup-
    // bound, R1) rather than components/admin/ExportMenu — a "catalogued file must import
    // ExportMenu" assertion needs a carve-out here. PDF variants gate on the pdf_exports plan
    // feature (same as every PDF export); Excel is ungated.
    defaultFormat: 'pdf',
    audiences: ['coach'],
    requiredCapabilities: ['tryouts'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'opt_in_required',
    respectsCurrentFilters: false,
    serverSide: false,
    helpSummary:
      'Tryout report exports: a board-safe summary PDF (turnout, funnel, class profile, fairness receipt, roster) and a full-detail PDF/Excel of every candidate with scores and decisions, behind a deliberate coaching-staff-only confirmation.',
  },
  {
    id: 'coaches-roster',
    roundTripCaveat: 'Several columns alias-match the bulk-add importer (#, first/last name, position, DOB, guardian email/phone, notes), so a coach may reasonably try to re-upload this. It is NOT a round trip: the combined "Guardian Name" column has no matching alias, Status and Secondary Position are not read, and the importer is add-only — re-uploading duplicates every player rather than updating them.',
    label: 'Coaches Portal — Team Roster',
    module: 'coaches',
    page: 'Team Roster',
    file: 'app/[orgSlug]/coaches/teams/[teamId]/roster/page.tsx',
    formats: ['xlsx', 'csv', 'pdf'],
    defaultFormat: 'xlsx',
    // ⚠ NO PLAN GATE, AND THAT IS THE RULING — not an omission.
    // This entry asserted `minPlan: 'club'` / `moduleGate: 'club_exports'` for months while the
    // product never behaved that way: the PDF takes the generic `pdf_exports` key (which the
    // standalone Premium Coaches Portal clears by explicit grant) and xlsx/csv take no plan check
    // at all. Owner ruling 2026-08-23 (`BUSINESS_DECISIONS.md`): **roster export is an inclusion
    // of the Premium Coaches Portal** — a coach's own roster is the coach's own data, and
    // enforcing the stale claim would have TAKEN Excel away from paying standalone coaches.
    // The real gate is architectural, not a feature key: a coaches-portal roster exists only for
    // a Premium or club-owned team, so there is no open door to close. Do not add one.
    //
    // ⚠⚠ `minPlan`/`moduleGate` ARE DESCRIPTIVE ONLY — nothing reads them at runtime. That is
    // precisely how this drifted. Never infer a plan's inclusions from this file;
    // `lib/plan-features.ts` and the surface's own guard are the truth.
    audiences: ['coach'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'excluded_by_default',
    respectsCurrentFilters: true,
    serverSide: false,
    // Catalog true-up 2026-08-23 (PDF Export Quality, Phase 2 Rosters pass): all three formats
    // have shipped for a long time — the "not yet implemented" note below was stale, and the
    // "travel/insurance sheet" sentence described the ONE roster PDF that used to exist. There
    // are now TWO documents behind the PDF option (owner ruling, decided on rendered paper):
    // the wall copy is the default and carries nothing private; the contacts sheet is a second
    // document row, offered only to a coach cleared for family contacts.
    helpSummary:
      'Export team roster to Excel or CSV, or as two PDFs: the team roster (names, numbers and positions — safe to pin up) and, for coaches cleared for family contacts, a roster with contacts adding dates of birth and guardian details for league or insurance submissions.',
  },
  {
    id: 'coaches-player-dues',
    label: 'Coaches Portal — Player dues',
    module: 'coaches',
    page: 'Player dues',
    file: 'app/[orgSlug]/coaches/teams/[teamId]/accounting/dues/panel.tsx',
    formats: ['xlsx', 'csv', 'pdf'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['coach'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary:
      'Export player dues summary with total fee, amount paid, outstanding balance, and installment status. It is a TEAM SHEET — one row per player, every balance on one page — so it is a coach document, not something to hand a family.',
  },
  {
    id: 'coaches-family-dues-statement',
    label: 'Coaches Portal — Family Dues Statement',
    module: 'coaches',
    page: 'Player dues',
    file: 'app/[orgSlug]/coaches/teams/[teamId]/accounting/dues/panel.tsx',
    formats: ['pdf'],
    defaultFormat: 'pdf',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['coach'],
    includesSensitiveFields: false,
    respectsCurrentFilters: false,
    serverSide: false,
    helpSummary:
      'The dues document a coach can HAND ONE FAMILY: what that household was billed, payments received (with a thank-you), credits earned, what is left, and when the next payment falls due. Siblings share one statement; no other family appears. Two doors: a single family from the player’s drawer, or one PDF with every family on its own page for handing out.',
  },
  {
    id: 'families-family-file',
    label: 'Families — Family file',
    module: 'families',
    page: 'Families › a family',
    // A family is a record over the Families list since Club Tier Stage 5b: its Export lives in the record window.
    file: 'components/admin/kit/club/families/FamilyRecordWindow.tsx',
    // ⚖ PDF FIRST (Club Tier Stage 5a, Ask 11 — a named exception to the admin Export's "Excel first", recorded in
    // TABLE_EXCEPTION_REGISTER.md): a family's file is a document a parent reads, then a structured file for a request to
    // move the data elsewhere. No spreadsheet — it is not a table.
    formats: ['pdf', 'json'],
    defaultFormat: 'pdf',
    minPlan: 'league',
    audiences: ['org_admin'],
    requiredCapabilities: ['module_families'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'included_justified',
    sensitiveFieldJustification:
      'Families › a family › Export, for a member holding Families (off by default for every role; never a member limited to a group of teams): the club’s administrative file on ONE family, made to answer that family’s request for what the club holds about them — so it carries their contact details, the children’s birth dates, medical notes and emergency contacts, payments and consents by design. One family per file; client-side PDF, never a shareable link; every export goes to the club’s audit log.',
    respectsCurrentFilters: false,
    serverSide: true,
    helpSummary:
      'Everything the club’s records hold about one family, as a PDF a parent can read and a JSON file for a data transfer, when a family asks to move their data to another system. It holds contact and every address used, the club-email setting and how it was recorded, each child’s registrations with birth date, medical notes and emergency contact, tryout applications and their consent, every dues line and payment, documents, waivers and consents, the dates the club messaged them, and records joined. It says what it does not hold: coaching records stay with each team.',
  },
  {
    id: 'coaches-development-handout',
    label: 'Coaches Portal — Development Handout',
    module: 'coaches',
    page: 'Preview development handout',
    file: 'components/coaches/DevelopmentHandoutPreview.tsx',
    formats: ['pdf'],
    defaultFormat: 'pdf',
    // NO PLAN GATE: development rides the coach capabilities (results on any record duty; goals and
    // observations on Internal notes), and the handout applies the same gates as the screens.
    audiences: ['coach'],
    includesSensitiveFields: false,
    respectsCurrentFilters: false,
    serverSide: false,
    helpSummary:
      'The handout a coach can HAND ONE PLAYER for a development conversation: the goals the coach chose ("What we’re working on"), a recent observation, selected test results with the attempts behind them, a coach-written next step, and — on request — the full dated result log as an appendix. Current season only; no tryout material, no other players’ figures, no internal notes, no link, nothing sent. Was "Print summary (PDF)".',
  },
  {
    id: 'accounting-budget-vs-actual',
    label: 'Budget vs. Actual',
    module: 'accounting',
    page: 'Budget vs. Actual',
    file: 'app/[orgSlug]/admin/accounting/budget-vs-actual/page.tsx',
    formats: ['xlsx', 'csv', 'pdf'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['org_admin', 'treasurer'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary:
      'Export budget vs. actual report by category and line item. The PDF prints one section per category, so it carries no Category column — the heading is the category.',
  },

  // ── Coaches Portal: the Money hub's Export ▾ menu ────────────────────────
  // Five datasets behind one hub-wide menu (owner ruling 2026-08-13; the coach picks WHAT and
  // WHICH FORMAT on one level). Player dues and budget vs. actual are the same column contracts
  // their own screens ship — catalogued above and unchanged. The three below did not exist on
  // any surface before that pass, which is what made the ruling's "in and out travel together"
  // rule false on the very screen that triggered it.
  //
  // ⚠ ALL THREE ARE SPREADSHEET-ONLY BY DESIGN, and that is what removes them from a phone
  // (rule 11 keys off what an export PRODUCES, never off which screen it sits on).
  {
    /* ⚠ THE CATALOG ID IS UNCHANGED (budget tab revamp, 2026-09-02) — same stable-key reasoning
       as `coaches-expenses-payables` below. The FILE it names was rebuilt under the owner's
       export rider: grouped exactly as the screen is grouped (statement shape from the List,
       month/quarter columns from the By-period view, BvA's own date-header format), with a PDF
       added — the flat one-row-per-line dataset it described is gone. */
    id: 'coaches-budget-lines',
    /* ⚠⚠ THIS CLAIM WAS FALSE FOR A WEEK AND THE GATE COULD NOT SEE IT (2026-09-10). `check:export-
       catalog` verifies only that the named reader FILE EXISTS — so "round trip" stood here while
       the plan's own file came back with no amounts (the money column was renamed `Planned`
       2026-09-02 and the reader's aliases were never told), with every cost line dropped (a word's
       row lost its line marker 2026-09-09), and with every money-in line re-read as a new cost.
       The claim now names its proof in `roundTripTest`, and `check:export-catalog` ENFORCES it.
       This comment used to end "do not let this entry outlive that test" — a note asking a human to
       remember something a gate can simply check, which is the shape of every rule in this file
       that has ever gone stale. */
    roundTrip: 'lib/coach-budget-import.ts',
    roundTripTest: 'tests/unit/coach-budget-plan-round-trip.test.ts',
    label: 'Coaches Portal — Budget',
    module: 'coaches',
    page: 'Money → Export ▾',
    file: 'app/[orgSlug]/coaches/teams/[teamId]/accounting/budget/panel.tsx',
    formats: ['xlsx', 'csv', 'pdf'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['coach'],
    // Carries the coach's own planning note on each line ("3 × $1000"), unlike the expenses
    // export below which drops its notes. The asymmetry is deliberate: a budget-line note is
    // written ABOUT A PLANNED COST, whereas an expense note is free text against a real
    // transaction and can end up holding anything.
    includesSensitiveFields: false,
    // Built from the plan the coach is looking at, in the view they are reading it.
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary:
      'Export the season budget, grouped exactly as the screen shows it — categories, summed items, each line’s schedule and notes, and the money-in sections; the By-period view exports its month or quarter columns. PDF prints the statement.',
  },
  {
    /* ⚠ THE CATALOG ID IS UNCHANGED (Money split P1, 2026-08-16). It is a stable key the help
       system and the plan-gating tests address this dataset by; the SCREEN it names has split, and
       the label and summary follow the screen. The downloaded files keep their own dataset
       segments (`expenses`, `payables`, `payment-schedule`) for the same reason — a coach's
       downloads folder already holds a season of them.
       ⚠ `money-in` IS NO LONGER ONE OF THEM (money redesign P3). That list held income AND refunds,
       so the file did too; the register splits them into two filters, and the two files that come
       out — `income` and `refund` — each finally mean what their heading says. `register` is the
       whole book, balance column and all. */
    id: 'coaches-expenses-payables',
    roundTripCaveat: 'The Payment Schedule view shares Due date / What / Amount with the bills importer by alias coincidence only; Payee, Category, Deposit and Balance would come back empty. Not a designed round trip.',
    label: 'Coaches Portal — Transactions & payables',
    module: 'coaches',
    page: 'Money → Export ▾',
    file: 'app/[orgSlug]/coaches/teams/[teamId]/accounting/expenses/panel.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['coach'],
    // Expense NOTES are deliberately excluded from the column set — free text a coach may have
    // used for anything, so keeping it out leaves this dataset with no sensitive-field policy.
    includesSensitiveFields: false,
    // ⚠ TRUE, and it is the whole reason Export sits on the tab rather than in the hub header
    // (owner ruling 2026-08-13): this export follows the SUB-TAB the coach is on and the money-tag
    // filter beside it.
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary:
      'Export what is on screen on Transactions or Payables — the whole dated register with its running balance, or just one kind of it (expenses, income, refunds, dues, fundraising, club), plus your commitments and the payment schedule. Honours every filter you have set.',
  },
  {
    id: 'coaches-fundraisers',
    label: 'Coaches Portal — Fundraisers',
    module: 'coaches',
    page: 'Money → Export ▾',
    file: 'app/[orgSlug]/coaches/teams/[teamId]/accounting/fundraisers/panel.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['coach'],
    // ⚠ PER-FUNDRAISER TOTALS ONLY — never the per-player breakdown, which names children
    // beside the money they raised and stays on the fundraiser's own page.
    includesSensitiveFields: false,
    respectsCurrentFilters: false,
    serverSide: false,
    helpSummary:
      'Export each fundraiser with its rebate, dates, total raised, player credits, the team’s net, and how many players took part.',
  },

  // ── Planned: Phase D2 (P1 new table exports) ────────────────────────────
  {
    id: 'coaches-schedule',
    roundTrip: 'lib/coach-schedule-import.ts',
    /* ⚠ FOUND BY THE SAME `/simplify` PASS THAT ADDED `roundTripTest` (2026-09-10), and it is the
       Budget plan's own defect sitting one file away: this export's column labels are hand-typed on
       the screen (`SCHEDULE_EXPORT_COLS`) and the reader's aliases are hand-typed in
       `coach-schedule-import.ts` — two lists that must agree with nothing tying them together — and
       **no test anywhere calls `rowsFromScheduleFile`**. So this claim has LESS standing behind it
       than the Budget plan's had on the morning its three defects were found.
       It is recorded as a gap rather than quietly accepted. The fix is a round-trip test built from
       `SCHEDULE_EXPORT_COLS`, copying `coach-budget-plan-round-trip.test.ts`, and it belongs to
       whoever owns the schedule importer. ⚠ Do NOT close this by deleting the `roundTrip` claim: the
       product does tell coaches this file reads back, so that promise is either true or it is a
       defect, and deleting the claim would hide the question rather than answer it. */
    /* ⚠ ONE LINE, SINGLE-QUOTED, DELIBERATELY. The gate reads this file as TEXT with a regex (it
       would otherwise need the whole app's module graph to resolve four fields), so a value split
       across lines or built by concatenation is INVISIBLE to it — and an invisible gap reads exactly
       like a missing one. Found on this field's first run. */
    roundTripTestGap: 'No test calls rowsFromScheduleFile. The export column labels are hand-typed on the screen and the reader aliases are hand-typed in the importer, with nothing tying them together — the same shape as the Budget plan rename defect of 2026-09-02. Needs a round-trip test built from SCHEDULE_EXPORT_COLS.',
    label: 'Coaches Portal — Team Schedule',
    module: 'coaches',
    page: 'Team Schedule',
    file: 'app/[orgSlug]/coaches/teams/[teamId]/schedule/page.tsx',
    formats: ['xlsx', 'csv', 'ics'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['coach'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    // Club Tier 6d (2026-10-11): the calendar file speaks the feed's words and carries tryout days and the organizer's
    // games; Subscribe (behind this Export) is the copy that stays current.
    helpSummary:
      'Export team schedule with date, time, arrival time, event type, opponent, location and uniform. The calendar file (iCal) is a copy of the season as it stands, tryout days and the organizer’s games included; Subscribe in your calendar app keeps your own calendar up to date instead.',
    // ⚠ A PDF is OWED here and is deliberately not built yet. Decision 6's floor rule — "a document
    // that is read, handed, or pinned gets a PDF" — plainly covers a team's season on a fridge, and
    // the owner agreed (2026-08-25, Schedules pass checkpoint 1) that it gets one in its OWN pass:
    // it is a new document with its own column decisions, not a variant of the tournament schedule.
    // See PDF_EXPORT_QUALITY_PLAN.md §4.
  },
  {
    id: 'house-league-season-schedule',
    label: 'House league Season Schedule',
    module: 'house_league',
    page: 'Season Schedule',
    file: 'app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx',
    formats: ['xlsx', 'csv', 'ics'],
    defaultFormat: 'xlsx',
    minPlan: 'league',
    moduleGate: 'league_exports',
    audiences: ['org_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Export season schedule with date, time, teams, venue, status and score.',
    // A PDF is owed here too, behind the coach one — a league season is pinned in a clubhouse
    // rather than on a fridge (owner, 2026-08-25).
  },
  {
    id: 'house-league-season-standings',
    label: 'House league Season Standings',
    module: 'house_league',
    page: 'Season Standings',
    file: 'app/[orgSlug]/admin/house-league/seasons/[seasonId]/standings/page.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'league',
    moduleGate: 'league_exports',
    audiences: ['org_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Export a division’s standings by team: place (T-3 for a shared place), W, L, T, points, the sport’s for, against and differential (RF, RA and RD for ball), and who a shared place is level with.',
  },
  {
    id: 'house-league-season-teams',
    label: 'House league Season Teams',
    module: 'house_league',
    page: 'Season Teams',
    file: 'app/[orgSlug]/admin/house-league/seasons/[seasonId]/teams/page.tsx',
    // Club Tier 9c: one row a player (team, coach); a Rating column only for the people who run the league (9c·2a).
    formats: ['xlsx'],
    defaultFormat: 'xlsx',
    minPlan: 'league',
    moduleGate: 'league_exports',
    audiences: ['org_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Export a division’s players with their team and coach. The people who run the league also get each player’s rating; the registrar’s file has none.',
  },
  {
    id: 'accounting-budget-plan',
    label: 'Budget',
    module: 'accounting',
    page: 'Accounting › Budget',
    file: 'app/[orgSlug]/admin/accounting/budget/page.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['org_admin', 'treasurer'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Export the budget by category and line with total, allocated, and collected amounts.',
  },
  {
    // Catalog true-up 2026-08-22 (PDF Export Quality Phase 1): the xlsx/csv exports have been
    // live on this page all along — the entry wrongly claimed the whole export was unbuilt,
    // and pointed at a path that never existed. The PDF stub (an info modal promising org
    // branding no org had ever printed) came OUT of the menu (decision 2). The real rep roster
    // PDF shipped in the Phase 2 Rosters pass (2026-08-23) and joins `formats` here with it.
    id: 'rep-teams-roster-admin',
    label: 'Rep teams Roster (admin view)',
    module: 'rep_teams',
    // Club Tier Stage 2: the team's Roster page, on the team's live season (the season page is gone).
    page: 'Team — Roster',
    file: 'app/[orgSlug]/admin/rep-teams/teams/[teamId]/roster/page.tsx',
    formats: ['xlsx', 'csv', 'pdf'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'club_exports',
    audiences: ['org_admin'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'excluded_by_default',
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary:
      'Export rep team roster with player names, numbers, DOB, and status. The PDF prints on the club’s paper, grouped by each player’s standing with a count on every heading — names, numbers and positions only, with no dates of birth or guardian contacts.',
  },

  // ── Planned: Phase D3 (P2 new table exports) ────────────────────────────
  {
    // Club Tier Stage 6b (Ask 7): the club calendar's one Export — what the page shows (the range and its filters),
    // Excel first, then CSV, then a Calendar file. No PDF week. A subscribable link is ruled (Stage 6d, Ask 4 — personal,
    // what the calendar shows that person, four weeks back to six months ahead) and DEFERRED from 6d's first build.
    id: 'club-calendar',
    label: 'Club Calendar',
    module: 'org',
    page: 'Calendar',
    file: 'app/[orgSlug]/admin/calendar/page.tsx',
    formats: ['xlsx', 'csv', 'ics'],
    defaultFormat: 'xlsx',
    minPlan: 'league',
    audiences: ['org_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    // Club Tier 6c (Ask 9): a cancelled booking and a postponed league game are in the file with their Status; the
    // calendar file marks a cancelled one cancelled and never writes a postponed game at its old time.
    helpSummary: 'Export the club’s bookings for the week or month on screen, as filtered, with each booking’s time, status, program, team, venue, facility and clash. Calendar adds them to your calendar, a cancelled booking marked cancelled.',
  },
  {
    id: 'org-members',
    label: 'The board',
    module: 'org',
    page: 'The board',
    file: 'components/admin/kit/club/MembersKit.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'tournament_plus',
    audiences: ['org_admin'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'excluded_by_default',
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Export everyone on the board with name, email, role, status, and last sign-in.',
  },
  {
    id: 'org-member-audit',
    label: 'Member Audit Log',
    module: 'org',
    page: 'Member Audit',
    file: 'components/admin/kit/club/AuditLogKit.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    audiences: ['org_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Export the audit log: who changed what, when, and to whom. It covers access, teams and seasons, family files and exports, people’s documents, camps and club settings, the same lines the page shows (the page’s What’s listed here button names each one).',
  },
  {
    // The id is the entry's key and keeps its name; the list moved to the Permits place (Club Tier 13c, C1 = A).
    id: 'org-venues',
    label: 'Permits',
    module: 'org',
    page: 'Permits',
    file: 'app/[orgSlug]/admin/permits/page.tsx',
    formats: ['xlsx'],
    defaultFormat: 'xlsx',
    minPlan: 'league',
    audiences: ['org_admin', 'treasurer'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    // ⚖ Club Tier Stage 10a (hub Stages 10 + 11, specimen 1): the Venue library still has no Export (its venues are
    // configuration; their bookings export from the club calendar); the PERMITS list exports the permits that start in the
    // fiscal year on screen, in the house format (Ask 26). The Cost column is there only for a reader who holds the club's
    // Accounting (owner, 10a build — a permit's money is Accounting's).
    helpSummary: 'Export the club’s permits for the fiscal year on screen — where each holds time, its dates, the hours it holds a week and in all, how much is booked, and (for those who hold the club’s accounting) its cost.',
  },
  {
    // Club seats Stage 1 Session 1B: a venue's own page prints its This week, every booking at that venue for the week on
    // screen, one section a day (Time, Facility, Booking). The masks come from the server read the page draws: a team
    // outside a level-limited reader's levels prints as "A team", a club event as "A club event" (legal review
    // CLUB_SEATS_STAGE1B_THIS_WEEK_REVIEW.md; owner 2026-12-18). No contact, head coach or permit reference is on the sheet.
    id: 'venue-week',
    label: 'A venue’s week',
    module: 'org',
    page: 'Venues — a venue’s page',
    file: 'app/[orgSlug]/admin/permits/venues/[venueId]/page.tsx',
    formats: ['pdf'],
    defaultFormat: 'pdf',
    minPlan: 'league',
    audiences: ['org_admin', 'treasurer'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Print the week on screen at one venue: each day’s bookings with their time, facility and who has them. A team outside the levels you look after reads A team.',
  },
  {
    id: 'permit-use',
    label: 'A permit’s use',
    module: 'org',
    page: 'Permits — a permit’s window',
    file: 'components/admin/kit/club/PermitWindows.tsx',
    formats: ['xlsx'],
    defaultFormat: 'xlsx',
    minPlan: 'league',
    audiences: ['org_admin', 'treasurer'],
    includesSensitiveFields: false,
    respectsCurrentFilters: false,
    serverSide: false,
    // Club Tier Stage 10a (hub specimen 15, Ask 26): the number a facilities person takes to the town or the dome at
    // renewal. Two sheets — Use (by field), By date — read from every program's bookings (no "Outside the permit" sheet:
    // owner 2026-10-11, lib/permit-time.ts §3).
    helpSummary: 'Export one permit’s use for the town or the dome: the hours it holds on each field, how many were booked and by whom, what went unused, and each date.',
  },
  {
    id: 'club-schedule',
    label: 'A club schedule',
    module: 'org',
    page: 'Schedules — a schedule’s page, and New schedule’s drafts',
    file: 'app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx',
    formats: ['xlsx', 'pdf', 'ics'],
    defaultFormat: 'xlsx',
    minPlan: 'league',
    audiences: ['org_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: false,
    serverSide: false,
    // Club Tier Stage 11a part B (hub specimens 5, 8, 15; Ask 26, §6b — the house format): Excel (the schedule a row per
    // slot, By team, By field — a money reader's file adds each slot's cost and each team's bill), the PDF (a section per
    // day, the facilities across, the club's band and crest), and a Calendar file once the schedule is SENT (a draft is on
    // nobody's calendar). New schedule's step 2 exports the chosen draft before anything is kept, its name and "a draft"
    // on the file. One writer for both: lib/export/club-schedule-export.ts.
    helpSummary: 'Export a club schedule: Excel lists every slot (and each team’s slots and each field’s), the PDF prints a section per day with the facilities across, and once it is sent the Calendar file adds every slot to a calendar. A draft can be exported before it is kept.',
  },
  {
    id: 'platform-admin-orgs',
    label: 'Support console — Clubs & portals',
    module: 'platform_admin',
    page: 'Clubs & portals',
    file: 'app/platform-admin/orgs/OrgsClient.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    audiences: ['platform_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Export filtered org list with name, slug, plan, subscription status, and created date.',
  },
  {
    id: 'platform-admin-customer-users',
    label: 'Support console — People',
    module: 'platform_admin',
    page: 'People',
    file: 'app/platform-admin/customer-users/PeopleClient.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    audiences: ['platform_admin'],
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'included_justified',
    sensitiveFieldJustification:
      'Platform admin role requires contact data for support operations; this is internal tooling not exposed to customers.',
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Export the page of people on screen (the current search and filter) with email, display name, user ID, sign-in status, last sign-in, and club memberships.',
  },
  {
    id: 'platform-admin-audit-log',
    label: 'Platform Admin — Audit Log',
    module: 'platform_admin',
    page: 'Audit Log',
    file: 'app/platform-admin/audit/AuditExportClient.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    audiences: ['platform_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: true,
    helpSummary: 'Server-side export of filtered platform audit log entries via the API route. Supports xlsx and csv format parameters.',
  },

  /* ── Surfaces that were exporting without an entry (added 2026-09-06) ──────────────────────
     Five screens shipped an export and never joined the registry. None of them was hidden — they
     are on live nav — so the registry was simply not kept. That is what `check:export-catalog`
     now prevents: a screen cannot gain an Export button without gaining a row here. */

  // ── Coaches: Budget vs. Actual ───────────────────────────────────────────
  {
    id: 'coaches-budget-vs-actual',
    label: 'Coach Budget vs. Actual',
    module: 'coaches',
    page: 'Money → Budget vs. Actual',
    file: 'app/[orgSlug]/coaches/teams/[teamId]/accounting/budget-vs-actual/panel.tsx',
    formats: ['xlsx', 'csv', 'pdf'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'coach_money',
    audiences: ['coach'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary:
      'Export the team\'s budget against what actually happened, in whichever shape is on screen — the Statement, By activity, or a column per month. The file opens on a header naming the team, the season, the reading it was cut on and the day it was true, and closes with the notes explaining what the figures mean.',
  },

  // ── Coaches: Club money ──────────────────────────────────────────────────
  {
    id: 'coaches-club-money',
    label: 'Club Money (allocations & requests)',
    module: 'coaches',
    page: 'Money → Club',
    file: 'app/[orgSlug]/coaches/teams/[teamId]/accounting/club/panel.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'club',
    moduleGate: 'coach_money',
    audiences: ['coach'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Export what the club has billed the team and what the team has asked the club to cover, with each item\'s status.',
  },

  // ── Tournaments: Venues ──────────────────────────────────────────────────
  {
    id: 'tournament-venues',
    label: 'Tournament Venues',
    module: 'tournaments',
    page: 'Venues & Facilities',
    file: 'app/[orgSlug]/admin/tournaments/venues/page.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    minPlan: 'tournament',
    audiences: ['org_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: false,
    helpSummary: 'Export the venue and facility list with addresses and field names.',
  },

  // ── Platform: Feedback queue ─────────────────────────────────────────────
  {
    id: 'platform-admin-feedback',
    label: 'Feedback Queue',
    module: 'platform_admin',
    page: 'Support & Diagnostics → Feedback',
    file: 'app/platform-admin/feedback/FeedbackExportClient.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    audiences: ['platform_admin'],
    /* In-app feedback carries whatever a customer typed and the account it came from. Internal
       surface, platform staff only — but it is customer content, so it is marked as such. */
    includesSensitiveFields: true,
    sensitiveFieldPolicy: 'included_justified',
    sensitiveFieldJustification:
      'Platform admin only, never reachable by a customer. Triage requires the submitter and the message together — an anonymised feedback queue cannot be answered or followed up.',
    respectsCurrentFilters: true,
    serverSide: true,
    helpSummary: 'Export the in-app feedback queue for triage. Platform staff only.',
  },

  // ── Platform: Observability issues ───────────────────────────────────────
  {
    id: 'platform-admin-observability-issues',
    label: 'Observability Issues',
    module: 'platform_admin',
    page: 'Support & Diagnostics → Observability',
    file: 'app/platform-admin/observability/IssuesExportClient.tsx',
    formats: ['xlsx', 'csv'],
    defaultFormat: 'xlsx',
    audiences: ['platform_admin'],
    includesSensitiveFields: false,
    respectsCurrentFilters: true,
    serverSide: true,
    helpSummary: 'Export the error and issue list for a period, to work through outside the console. Platform staff only.',
  },
];

/**
 * Look up a catalog entry by its stable ID.
 */
export function getCatalogEntry(id: string): ExportCatalogEntry | undefined {
  return EXPORT_CATALOG.find((e) => e.id === id);
}

/**
 * All catalog entries that have a live ExportMenu (no omittedReason, no plannedPhase).
 */
export function getLiveExports(): ExportCatalogEntry[] {
  return EXPORT_CATALOG.filter((e) => !e.omittedReason && !e.plannedPhase);
}

/**
 * All catalog entries for a given module.
 */
export function getExportsByModule(
  module: ExportCatalogEntry['module'],
): ExportCatalogEntry[] {
  return EXPORT_CATALOG.filter((e) => e.module === module);
}
