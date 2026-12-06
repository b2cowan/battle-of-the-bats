// The support console's ONE RULEBOOK (Support console Stage 2, owner rulings 2026-10-25; drawings Ub7fXLh29SC34Zp4oqKUx1,
// "One rulebook"). Who may do what, written once, BY POWER — and the menu, the pages and every console API read it.
//
// PURE + client-safe: this module has no server-only runtime imports (the only import is a type, which is erased at
// build), so the server guards, the pages and the client menu share one source of truth.
//
// ⚖ WHY BY POWER. Until Stage 2 two tables decided: this file worked by PAGE (view/write roles per area) and
// `lib/platform-auth.ts` worked by PERMISSION (`ROLE_PERMISSIONS`). They were written at different times and drifted —
// the page table said nobody edits a club while support, billing and product all did, so the read-only eye never
// showed on Organizations, not even for a read-only account. Now:
//   • POWERS say what a role may DO (`PLATFORM_POWERS`); every console API checks one as its first step
//     (`requirePlatformPower` / `requireAnyPlatformPower` / `requirePlatformAreaApi`);
//   • AREAS say who may OPEN a page (`viewRoles`) and which powers that page uses (`powers`). "Write" an area = hold any
//     power its page uses; the eye shows when a role can open a page but holds none of them.
// `tests/unit/support-console-stage2-guard.test.ts` fails the build if a console route reads a role any other way.
// ⚠ Do not add a third table. A new action is a new power (or an existing one) here, and a route that checks it.
//
// super_admin holds every power and opens every area.

import type { PlatformRole } from './platform-auth';

export type PlatformPower =
  /** Open Today, Clubs & portals, People and the Audit log; use Find. */
  | 'view_console'
  /** Email the owner from a record (opens your own mail). */
  | 'email_owner'
  /** A club's notes, name, web name, owner and own web address. */
  | 'club_support'
  /** Act on a person: reset link, confirm email, sign out everywhere, ban, change email or name, notes. */
  | 'person_support'
  /** A club's plan, limits and overrides; cancel its subscription. */
  | 'club_billing'
  /** A club's section access (the add-on modules). */
  | 'club_sections'
  /** Delete a club or a person. */
  | 'delete_records'
  /** Bulk changes: plan and status. */
  | 'bulk_plan_status'
  /** Bulk changes: sections. */
  | 'bulk_sections'
  /** Retention: extend and process. */
  | 'retention'
  /** Errors: triage. */
  | 'errors_triage'
  /** Feedback: triage and escalate. */
  | 'feedback_triage'
  /** Plans & pricing, the Approval queue, Email templates: every write. */
  | 'catalog'
  /** Leads, Campaigns, Pitch decks: every write. */
  | 'growth'
  /** A metric snapshot on Business numbers (a product decision log). */
  | 'metric_snapshot'
  /** Staff and roles. */
  | 'staff'
  /** Read the trail of records opened, in the Audit log (owner A3: Super admin only). */
  | 'records_opened'
  /** Find's Stripe group (owner A2): whole customer, subscription and family-payment numbers. */
  | 'find_stripe'
  /** Run a scheduled job by hand, and sweep the error store. */
  | 'run_jobs'
  /**
   * Refund a club's subscription charge from its Money tab (Support console Stage 3, owner Q1 2026-10-26): Super admin
   * and Billing. Support reads Stripe (`find_stripe`) and hands a refund on. Billing's older-than-6-months and
   * sixth-in-24-hours limits are the refund route's, not this list's.
   */
  | 'refund'
  /**
   * Reply to a feedback item by email (Support console Stage 5, owner Q5 2026-10-26): Super admin and Support. Billing
   * and Product keep triage and have no Reply door. No reason asked (a console work tool).
   */
  | 'reply'
  /**
   * Read the sent-email log (Stage 5, owner Q3): a person's Emails tab, Health › Sent emails, Find's Sent emails group
   * and the Story's email rows. Super admin, Support and Billing; absent for the rest. Emails to staff accounts read for
   * Super admin only (the readers filter them in the query).
   */
  | 'sent_log'
  /**
   * Give, change and end free time on a Coaches Portal (Support console Stage 4b, owner Q3 2026-10-27): Super admin,
   * Billing and Support. The door is the person record's Coaches Portal tab (a free coach has no club record); the
   * portal's Access list reads the same line. Product, Growth and Read only see the tab and the record, never a door
   * (R6). The give route holds the caps (90 days, 6 months for Super admin, from the first give), the second-give and
   * sixth-in-a-week Super admin rules; this list says only who may.
   */
  | 'portal_free_time'
  /**
   * Replay one Stripe billing event through our own handler, from Health › Watching Stripe (Plans & pricing Stage 2, owner
   * ruling 2026-11-06): Super admin only (the drawings' matrix gives tab 10 "may" to Super admin alone), with a required
   * reason and a change-log row. The only write on that page; the page itself only reads.
   */
  | 'replay_events'
  /**
   * Record, by hand, a fee Stripe returned that the automatic path could not read (Board Ready Stage 5 Part 4 Session 6; owner
   * 2026-12-06): Super admin only. The one write on Our fee record; it reads Stripe, records only what Stripe shows, and asks why.
   */
  | 'fee_record'
  /** The dev-only seed console (and only where NEXT_PUBLIC_ENABLE_DEV_TOOLS is on). */
  | 'dev_tools';

const ALL_ROLES: PlatformRole[] = ['super_admin', 'billing', 'support', 'product', 'growth', 'read_only'];

/**
 * THE POWERS — the drawings' rulebook table, owner A1 applied: Billing does NOT hold Support's club and person powers
 * (`club_support`, `person_support`), and keeps feedback triage (F3, 2026-06-14) and Email the owner. super_admin is
 * listed for readability; `hasPlatformPower` lets it through regardless.
 */
export const PLATFORM_POWERS: Record<PlatformPower, readonly PlatformRole[]> = {
  view_console:     ALL_ROLES,
  email_owner:      ['super_admin', 'support', 'billing'],
  club_support:     ['super_admin', 'support'],
  person_support:   ['super_admin', 'support'],
  club_billing:     ['super_admin', 'billing'],
  club_sections:    ['super_admin', 'product'],
  delete_records:   ['super_admin'],
  bulk_plan_status: ['super_admin', 'billing'],
  bulk_sections:    ['super_admin', 'product'],
  retention:        ['super_admin', 'billing'],
  errors_triage:    ['super_admin', 'product'],
  feedback_triage:  ['super_admin', 'support', 'billing', 'product'],
  catalog:          ['super_admin', 'product'],
  growth:           ['super_admin', 'product', 'growth'],
  metric_snapshot:  ['super_admin', 'product'],
  staff:            ['super_admin'],
  records_opened:   ['super_admin'],
  find_stripe:      ['super_admin', 'billing', 'support'],
  refund:           ['super_admin', 'billing'],
  reply:            ['super_admin', 'support'],
  sent_log:         ['super_admin', 'support', 'billing'],
  portal_free_time: ['super_admin', 'billing', 'support'],
  run_jobs:         ['super_admin'],
  replay_events:    ['super_admin'],
  fee_record:       ['super_admin'],
  dev_tools:        ['super_admin'],
};

export function hasPlatformPower(role: PlatformRole, power: PlatformPower): boolean {
  if (role === 'super_admin') return true;
  return PLATFORM_POWERS[power].includes(role);
}

export type PlatformArea =
  | 'overview'
  | 'organizations'
  | 'customer_users'
  | 'retention'
  | 'early_access'
  | 'email'
  | 'pitch_deck_studio'
  | 'change_requests'
  | 'plans_pricing'
  | 'bulk_operations'
  | 'free_time'
  | 'renewals'
  | 'platform_users'
  | 'audit'
  | 'status'
  | 'observability'
  | 'feedback'
  | 'sent_emails'
  | 'online_payments'
  | 'watching_stripe'
  | 'email_templates'
  | 'help'
  | 'export_registry'
  | 'policy_notice'
  | 'dev_tools';

/** Who may open the page, and the powers its page uses (none = a page with nothing to change: never the eye). */
type AreaAccess = { viewRoles: readonly PlatformRole[]; powers: readonly PlatformPower[] };

/**
 * THE PAGES. Who opens each one is unchanged by Stage 2 (owner: "every role keeps the same pages it has now"); what
 * changed is that each page's write side is now the powers its own controls use, so the eye tells the truth — Growth
 * and Read only see it on Clubs & portals and People, Support on Retention and Errors, Billing on Plans & pricing, the
 * Approval queue and (after A1) People.
 */
export const PLATFORM_AREAS: Record<PlatformArea, AreaAccess> = {
  // Today, and the two customer lists — every role opens them (the Find row of the rulebook)
  overview:        { viewRoles: ALL_ROLES, powers: [] },
  organizations:   { viewRoles: ALL_ROLES, powers: ['club_support', 'club_billing', 'club_sections', 'delete_records', 'portal_free_time'] },
  // Stage 4b: a person's Coaches Portal tab gives free time, so Billing's eye on People went with it (it can now act there).
  customer_users:  { viewRoles: ALL_ROLES, powers: ['person_support', 'delete_records', 'portal_free_time'] },
  audit:           { viewRoles: ALL_ROLES, powers: [] },
  help:            { viewRoles: ALL_ROLES, powers: [] },

  retention:       { viewRoles: ['super_admin', 'billing', 'support'], powers: ['retention'] },
  bulk_operations: { viewRoles: ['super_admin', 'billing', 'product'], powers: ['bulk_plan_status', 'bulk_sections'] },
  /* Free time (Support console Stage 4): everyone with staff-given free time running, in one list.
     ⚠ NO WRITES, DELIBERATELY: nothing on the list acts (no bulk end, no bulk extend). Free time is given, changed and ended on a club's record, by the plan-and-billing
     power (owner ruling Q2), so that is the write side the eye reads. SUPPORT sees it because "when does my free time end" is a support question;
     PRODUCT because "did they choose a plan?" is a roadmap question before it is a billing one. */
  free_time: { viewRoles: ['super_admin', 'billing', 'support', 'product'], powers: ['club_billing'] },
  /* Customers › Renewals (Plans & pricing Stage 2 Part 4; owner ruling 2, 2026-11-07): what renews or ends, and the unpaid
     bills, across every club. The roles that read a club's Stripe records (Online payments' readers), held equal to that
     power: a cross-club list of what customers owe is the find_stripe roles' and nobody else's. Nothing on it writes, so
     no role sees the eye. */
  renewals: { viewRoles: PLATFORM_POWERS.find_stripe, powers: [] },

  plans_pricing:   { viewRoles: ['super_admin', 'product', 'billing'], powers: ['catalog'] },
  change_requests: { viewRoles: ['super_admin', 'product', 'billing'], powers: ['catalog'] },
  email_templates: { viewRoles: ['super_admin', 'product'], powers: ['catalog'] },
  /* Every way data leaves the product — read-only, and no writes exist: the list is generated
     from the code and proven against it on every build, so there is nothing here to edit.
     SUPPORT can see it because "can this customer export X?" is a support question before it
     is a product one. */
  export_registry: { viewRoles: ['super_admin', 'product', 'billing', 'support'], powers: [] },

  early_access:    { viewRoles: ['super_admin', 'product', 'growth'], powers: ['growth'] },
  email:           { viewRoles: ['super_admin', 'product', 'growth'], powers: ['growth'] },
  // The pitch slide library + deck composition. Company-owned material aimed at people who are
  // not customers yet, so it sits with the other Growth rooms. ⚠ Writes are COMPOSITION ONLY —
  // which slides each public page pulls (pitch_page_pulls, stage B) and each deck's running
  // order/name/purpose incl. prospect decks with unlisted links (pitch_decks, stages C+D). A
  // slide's words and picture stay code and are never editable from here (owner ruling 1,
  // 2026-08-21).
  pitch_deck_studio: { viewRoles: ['super_admin', 'product', 'growth'], powers: ['growth'] },

  platform_users:  { viewRoles: ['super_admin'], powers: ['staff'] },
  // Records › Policy notice (Club Website Stage 3 Session 3A2, Privacy §13): the one email to every account holder about a new
  // policy version. It emails everyone, so Super admin only, behind run_jobs and a fresh sign-in; never automatic.
  policy_notice:   { viewRoles: ['super_admin'], powers: ['run_jobs'] },
  // Errors — triage stays product's (engineering signal); support reads them.
  // Status (Stage 5, owner Q3): verdicts and counts about the platform, nothing about any customer — every role reads it.
  status:          { viewRoles: ALL_ROLES, powers: [] },
  observability:   { viewRoles: ['super_admin', 'product', 'support'], powers: ['errors_triage'] },
  // Customer-feedback triage — distinct from error triage. Support, billing and product triage it (F3, 2026-06-14);
  // ⚠ it is its own power, so Billing keeps it although A1 took Support's account powers away. Reply (Stage 5) is a
  // second power on the same page: Super admin and Support.
  feedback:        { viewRoles: ['super_admin', 'product', 'support', 'billing'], powers: ['feedback_triage', 'reply'] },
  // Health › Sent emails (Stage 5): opening it IS the sent_log power, so its view roles are that power's roles
  // (support-console-stage5-powers-guard.test.ts holds them equal). Nothing on it changes anything.
  sent_emails:     { viewRoles: ['super_admin', 'support', 'billing'], powers: [] },
  // Health › Online payments and a club's Online payments tab (Club Tier 12d-2; ask 7, read only; owner ruling 3,
  // 2026-10-27): the roles that already read a club's Stripe records, held equal to that power — one rulebook, never a
  // second list. Nothing on either page writes. (Our fee record's one door, `fee_record`, is gated by its POWER on its own route and
  // drawn by its own page check, not through this area: listing it here would put the eye on the Health list, which has no write.)
  online_payments: { viewRoles: PLATFORM_POWERS.find_stripe, powers: [] },
  // Health › Watching Stripe (Plans & pricing Stage 2; drawings tab 10 and the roles matrix): Super admin "may", Billing,
  // Support and Product read, Growth and Read only none. The page reads; its one write is the replay of an event
  // (Super admin only), so Billing, Support and Product see the eye.
  watching_stripe: { viewRoles: ['super_admin', 'billing', 'support', 'product'], powers: ['replay_events'] },
  dev_tools:      { viewRoles: ['super_admin'], powers: ['dev_tools'] },
};

export function canViewPlatformArea(role: PlatformRole, area: PlatformArea): boolean {
  if (role === 'super_admin') return true;
  return PLATFORM_AREAS[area].viewRoles.includes(role);
}

/** The role holds at least one power the area's page uses. */
export function canWritePlatformArea(role: PlatformRole, area: PlatformArea): boolean {
  return PLATFORM_AREAS[area].powers.some(power => hasPlatformPower(role, power));
}

/** The eye: the role can open the page, the page has controls, and the role holds none of their powers. */
export function isPlatformAreaReadOnly(role: PlatformRole, area: PlatformArea): boolean {
  return (
    canViewPlatformArea(role, area) &&
    PLATFORM_AREAS[area].powers.length > 0 &&
    !canWritePlatformArea(role, area)
  );
}
