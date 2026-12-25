import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE TEAM MOVE LEAVES NOTHING BEHIND — THE BUILD GATE (Club Tier Stage 2, B04 / Ask 2; owner
 * ruling 2026-09-28: "the move carries every table the team owns … a build gate keeps that list
 * complete").
 *
 * Migration 067's move was written for ~17 tables and never revised. By 2026-09 it left ~48 team
 * tables and the staff memberships behind, and nobody noticed for a year because nothing compared
 * the list to the schema. THIS does: every table in the schema snapshot that carries `org_id` must
 * be
 *   - MOVED        — listed in the move function's `c_moves` (every row the coach's org holds moves);
 *   - PARTLY MOVED — listed in `c_moves_some` (only the team's part; each has its own statement);
 *   - or STAYS     — listed below, WITH A REASON a reviewer can argue with.
 * A table in none of them fails the build, by name. That is the decision point: a new table that
 * carries `org_id` is either the team's (add it to the move — a new migration re-creating the
 * function) or it isn't (add it to STAYS and say why).
 *
 * ⚠ Why EVERY org_id table and not only `rep_*`: the team's data also lives in tables without the
 * prefix — the staff chat room, the family portal links, the families' consents and email opt-outs,
 * budget categories, payees, pending staff invites. A `rep_*`-only gate would have missed exactly
 * the rows whose loss hurts most (an opt-out left behind lets the club email a family who asked
 * not to be contacted).
 *
 * Reads: the committed snapshots (the live schema — AGENCY_RULES: decide from the snapshots, never
 * from migration files) and the NEWEST migration that defines `move_team_into_club`.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const REPO = path.join(import.meta.dirname, '..', '..');
const SNAPSHOTS = [
  'docs/agents/db/schema-snapshots/schema-dump-columns-dev.json',
  'docs/agents/db/schema-snapshots/schema-dump-columns-prod.json',
];
const MIGRATIONS = 'supabase/migrations';
const FUNCTION_NAME = 'move_team_into_club';

/**
 * The tables that carry `org_id` and stay with the coach's own org, each with its reason.
 * Grouped so a reviewer reads the argument once per group.
 */
const STAYS: Record<string, string> = {
  // ── The coach's org as an ACCOUNT — its record, its billing, its settings ──────────────────────
  org_audit_log: 'each org keeps its own audit history; the move writes a row into both',
  org_internal_notes: 'FieldLogicHQ operator notes about the account',
  org_overrides: 'the account’s billing/comp overrides (old comp_period rows, a waiver)',
  organization_billing_facts: 'the account’s billing record',
  organization_previews: 'a preview club’s record (Track P, mig 535): a preview has no teams or people to move, and a claimed club keeps its record',
  billing_locations: 'the account’s own billing address (GST/HST Stage 1, mig 433): who pays, never the team’s data — and a coach buys Premium as a person, so a coach portal’s address is a user row, not an org row',
  billing_retained_records: 'the account’s data-retention lifecycle',
  billing_retention_intents: 'the account’s data-retention lifecycle',
  // Online payments (Club Tier Stage 12a, mig 358): the account's OWN Stripe account and the money taken on it. A coach
  // org is the Premium Coaches Portal, which online payments exclude (`online_payments` gate), so it holds none — and a
  // payment belongs to the Stripe account it was taken on, never to a team.
  org_payment_accounts: 'the account’s own Stripe connected account (online payments exclude the coach portal)',
  online_payments: 'money taken on the account’s own Stripe account (online payments exclude the coach portal)',
  online_payment_refunds: 'refunds on the account’s own Stripe account (online payments exclude the coach portal)',
  online_payment_items: 'the children a house-league card payment covered (house league and online payments exclude the coach portal)',
  // Club Tier 12c (mig 382, 384): both follow online payments, which exclude the coach portal.
  online_refunds_unassigned: 'a refund made in Stripe on a house-league payment, waiting for "whose was it?" (house league and online payments exclude the coach portal)',
  tournament_team_entry_adjustments: 'a tournament team’s entry lowered by a part refund of its card payment (online payments exclude the coach portal)',
  online_payment_clear_decisions: 'what happens to a club’s clearing bank debit when it clears, answered at an ending (online payments exclude the coach portal)',
  // Club Tier 12d-1 (mig 390): both follow online payments, which exclude the coach portal.
  online_payment_disputes: 'a card dispute on a payment taken on the account’s own Stripe account (online payments exclude the coach portal)',
  // Our fee record (mig 604): FieldLogicHQ's own record of the fee it took on a payment, with the tax inside it.
  online_payment_fee_records: 'our own record of the fee on a payment taken on the account’s own Stripe account (online payments exclude the coach portal); it stays with the account that paid it',
  online_payment_fee_credit_records: 'our own record of a fee given back on such a payment (online payments exclude the coach portal); it stays with the account that paid it',
  stripe_connect_events: 'a log of Stripe’s events, kept for audit; its org_id is a plain label with no foreign key',
  // Support console (mig 380, 389): FieldLogicHQ's own records about the account, read only in the console.
  platform_refunds: 'a refund FieldLogicHQ staff made on the account’s own subscription charge (Support console Stage 3)',
  platform_charge_tax_records: 'FieldLogicHQ’s own tax record of an invoice it issued to the account (GST/HST Stage 3, mig 451): kept six years as it stood, never the team’s data, never re-pointed',
  platform_credit_note_tax_records: 'FieldLogicHQ’s own tax record of a credit note on the account’s invoice (GST/HST Stage 3, mig 451): kept six years, never re-pointed',
  payments_terms_agreements: 'the evidence of which organization agreed to the payments terms (Club Stage 12, mig 497): append-only, kept six years as written, so it is never re-pointed to another organization',
  early_access_lead_dismissed_offers: 'FieldLogicHQ’s own sales-pipeline record that a lead is not this club (Support console leads, mig 398): platform data about a lead, never a team’s',
  platform_account_emails:'FieldLogicHQ’s log of an account email it sent, kept 90 days as it happened (Support console Stage 5)',
  team_entitlements: 'the old portal’s own plan — the move cancels it, and it stays as that portal’s record',
  org_public_site_content: 'the coach org’s own public-site page, not the team',
  org_site_notices: 'the club notice on an org’s own public site (Club Tier Stage 4c-1) — the org’s words, never a team’s',
  org_custom_domains: 'the org’s own web address (Club Tier Stage 4e) — one per org, held against the org’s name at the host; a team that moves is not the org’s address',
  notifications: 'bell messages already delivered, addressed to the old portal’s pages',
  notification_preferences: 'a person’s settings for the old portal; the club’s defaults apply in the club',
  rep_allocation_reminder_waves: 'a CLUB’s record of its allocation reminders (mig 315); a coach’s own org never bills a team, so it has none to move',
  feedback_submissions: 'telemetry',
  platform_events: 'telemetry',
  platform_audit_log: 'telemetry',
  error_events: 'telemetry',
  request_metrics_raw: 'telemetry',
  request_metrics_rollup: 'telemetry',
  // ── Owner ruling 2026-11-26: all nine of these stay (none has a team column) ──────────────────
  club_schedule_bill_rates: 'the rate each permit behind a club schedule’s bill was billed at (mig 489); a Coaches Portal holds no schedule or permit',
  club_sponsor_deal_refunds: 'refunds on the club’s sponsorship deals, with their ledger lines and credit notes (mig 530); the club’s books, never a team’s',
  league_season_time_asks: 'house league (a season’s ask for club time, mig 486)',
  rep_team_time_asks: 'a team’s ask to its club for field time (mig 681); the club that would answer it is the one it leaves, so the ask means nothing there',
  org_access_asks: 'a club member’s ask for access to a page (mig 675); club-side, a coach workspace has no member access to ask for',
  online_payment_stripe_fee_lines: 'Stripe’s own fees on the account’s Stripe balance (mig 501); online payments exclude the coach portal',
  org_deletion_requests: 'an owner’s ask that we delete THIS organization (mig 514): about that account and kept as its record. The move does not look for an open one (a known gap, its own work)',
  platform_charge_tax_looks: 'FieldLogicHQ staff’s mark on a sale of its own (mig 452): append-only, kept beside the tax records, never re-pointed',
  preview_claim_records: 'the append-only record of who claimed a preview club (mig 540): about that club, never re-pointed',
  preview_claim_tries: 'wrong claim codes tried against a preview club, cleared after a day (mig 540); a preview has no team to move',
  preview_email_consents: 'the consent record for a preview’s one email (mig 547, CASL): FieldLogicHQ’s evidence about that preview, never a team’s',
  // ── Person records: re-derived IN THE CLUB by families_attach_people (mig 252), not moved ─────
  org_people: 'a person is org-scoped by design (mig 251); the moved rows are re-attached to the club’s people',
  org_person_emails: 'the org’s address book for its people — re-derived in the club',
  org_person_match_rejections: 'the org’s duplicate-review decisions about its own people',
  org_person_merges: 'the org’s merge history about its own people',
  org_person_reattachments: 'the org’s duplicate-review proposals about its own people (mig 333) — the club’s own attach makes its own',
  family_messages: 'the org’s Message this family dates about its own people (mig 334) — a coach portal has no Families area (League and Club bands only), so none exist to move',
  family_coach_asks: 'the club’s own Ask the coaches log (mig 335) — sent from Families, which a coach portal does not have (League and Club bands only), so none exist to move',
  family_email_sends: 'the club’s own Email families log (mig 347) — sent from Families, which a coach portal does not have (League and Club bands only), so none exist to move',
  family_email_recipients: 'each family a club email was going to (Club Tier 9d-1, mig 385) — rows of family_email_sends, which a coach portal never writes, so none exist to move',
  club_group_email_sends: 'the club’s own email to its coaches and its board (Club Communications Stage 1, mig 492) — sent from the club portal, which a coach portal does not have, so none exist to move',
  club_group_email_bodies: 'the words of a club_group_email_sends row (mig 492) — none exist on a coach portal, so none to move',
  club_group_email_recipients: 'who a club coach or board email went to (mig 492) — rows of club_group_email_sends, which a coach portal never writes, so none exist to move',
  family_notes: 'the club’s own notes about its own people (mig 338) — written in Families, which a coach portal does not have, so none exist to move',
  family_payment_handoffs: 'a payment the CLUB received and passed to one of its teams (mig 338) — sent from Families, which a coach portal does not have, so none exist to move',
  // ── The coach's OWN tournament (a Premium portal includes one) — the org's, not the team's ────
  tournaments: 'the coach org’s hosted tournament does not move (an open one refuses the move)',
  tournament_fee_book_settings: 'the filing word belongs to the coach org’s hosted tournament, which stays with that org',
  tournament_team_payments: 'a payment toward a hosted tournament’s entry fee belongs to that tournament’s org (and its ledger line), which stays; a team that moves is a coach team, not a registration in the hosted event',
  tournament_team_payment_refunds: 'a hand refund of one of those payments (mig 647) follows its payment: the hosted tournament’s org keeps both, with their ledger lines',
  tournament_archives: 'belongs to the coach org’s tournament',
  tournament_registration_fields: 'belongs to the coach org’s tournament',
  tournament_roster_players: 'a tournament’s roster, in the tournament’s org',
  game_change_notices: 'a tournament game’s notices, in the tournament’s org',
  follower_alerts: 'a follower’s kept alerts about a tournament’s games (mig 661), in the tournament’s org',
  import_batches: 'the tournament admin’s registration imports',
  rep_team_tournament_registrations: 'links a registration in the coach org’s OWN tournament to the team; both must share an org, and the tournament stays',
  // ── House league — a Coaches Portal runs none ───────────────────────────────────────────────
  league_seasons: 'house league (a Coaches Portal runs none)',
  league_games: 'house league',
  league_practices: 'house league',
  league_registrations: 'house league',
  second_parent_stops: 'a second parent’s stop on a club’s house-league sign-ups (mig 448) — a coach portal runs no house league, so none exist to move',
  family_invitations: 'an invitation to join a child’s team (mig 453) lives 30 days; after a move the accept page answers that it no longer works and the coach sends again from the club, so an open one is not carried',
  family_invite_stops: 'a “don’t send me invitations” asked of the coach team’s own org (mig 453) — NOT carried yet: a stop asked of a standalone team should follow it into its club (open follow-up in the Stage 4a build prompt’s Progress block, for the next change to move_team_into_club)',
  league_registration_price_changes: 'house league (a registration’s price history, mig 368)',
  league_season_fee_words: 'house league (a season’s budget word, mig 371)',
  league_email_log: 'house league',
  league_player_ratings: 'house league (a player’s rating, Club Tier 9c mig 377)',
  league_team_coaches: 'house league (a house-league team’s coaches, mig 377)',
  league_placement_emails: 'house league (a family’s placement email, mig 377)',
  league_season_notices: 'house league (an automatic notice to a season’s families, Club Tier 9d-1 mig 385)',
  league_game_changes: 'house league (a published game’s change waiting to be sent, 9d-2b mig 409)',
  league_schedule_emails: 'house league (a family’s schedule email, 9d-2b mig 409)',
  league_rainouts: 'house league (one press of the Rainout, 9e-2 mig 427; since Club Website Stage 2 one per closed place, season and day, mig 539)',
  org_place_closures: 'a CLUB’s closed place (Club Website Stage 2, mig 539) — closed from the Venue library, which a coach portal does not have (League Plus and up), so none exist to move',
  rep_event_closure_marks: 'a club closure’s mark beside a rep game (mig 539) — written only by a club’s Close a place, which a coach portal cannot press, so none exist to move',
  league_game_scores: 'house league (who entered, reported, checked or corrected a game’s score, 9e-3 mig 428)',
  league_team_practices_told: 'house league (what a team’s families were told of its practices, 9d-3 mig 415)',
  league_practice_tells: 'house league (what one practice-times send told a team, 9d-3 mig 415)',
  league_practice_emails: 'house league (a household’s practice-times email, 9d-3 mig 415)',
  league_friend_requests: 'house league (a family’s friend request for one season’s sign-up, Board Ready Stage 1 mig 461)',
  // A club form belongs to its owner (a house-league season now; a camp or a sponsorship package later), never a team.
  club_forms: 'a club’s sign-up form, owned by a house-league season (Board Ready Stage 4 mig 513)',
  club_form_questions: 'a club form’s own questions (Board Ready Stage 4 mig 513)',
  club_form_documents: 'a club form’s documents to read (Board Ready Stage 4 mig 513)',
  club_form_document_versions: 'a club form document’s versions (Board Ready Stage 4 mig 513)',
  club_form_submissions: 'one family’s sign-up through a club form (Board Ready Stage 4 mig 513)',
  club_form_answers: 'a family’s answers on a club form, on the season’s registration (Board Ready Stage 4 mig 513)',
  club_form_ticks: 'a family’s document ticks on a club form, on the season’s registration (Board Ready Stage 4 mig 513)',
  club_form_files: 'files a family attaches on a club form (Board Ready Stage 4 mig 513)',
  club_form_answer_clears: 'a health answer a family cleared on a club form, on the season’s registration (Board Ready Stage 4 mig 518)',
  club_form_storage_removals: 'stored club form files still to delete; a path, never moved (Board Ready Stage 4 mig 518)',
  // The club's sponsorships (Board Ready Stage 6 mig 525) are the CLUB's: a team's own sponsors stay in the Coaches
  // Portal's books (2026-11-06), and rep teams are never a place (F8). Nothing here belongs to a team.
  club_sponsors: 'the club’s sponsors, kept once (Board Ready Stage 6 mig 525); a team’s own sponsors are the portal’s',
  club_sponsor_places: 'where a club sponsor shows: the club, a division, a team or a tournament, never a rep team (Board Ready Stage 6 mig 525)',
  club_sponsor_counts: 'how many times a club sponsor was counted on the club’s public pages, kept with the sponsor (Club Website Stage 5 mig 591)',
  club_sponsor_counting: 'the day the club’s sponsor counting began (Club Website Stage 5 mig 591)',
  club_sponsorship_packages: 'the club’s sponsorship packages (Board Ready Stage 6 mig 525)',
  club_sponsorship_settings: 'the club’s invoice details for sponsorships (Board Ready Stage 6 mig 525)',
  club_events: 'the club’s own events — a banquet, an AGM — the club’s, never a team’s (Board Ready Stage 5 mig 556)',
  club_helpers: 'the club’s People list, one row a person (Board Ready Stage 3 mig 626); a coach’s team workspace never opens People, so it holds none to move',
  club_helper_roles: 'the roles on the club’s People list (mig 626): copies of the club’s seats and the roles the club adds; a team workspace holds none',
  club_helper_role_names: 'the club’s own role names for People (mig 626); the club’s words, never a team’s',
  club_helper_match_rejections: 'two People rows the club said are not the same person (mig 626); the club’s answer, kept with its list',
  club_people_settings: 'the club’s People settings: the renewal window, reminders, how long files are kept (mig 626)',
  club_document_types: 'the club’s own document types for the people who help (mig 639); the club’s words, and a team workspace never opens People, so it holds none to move',
  club_helper_documents: 'a document a person who helps the club holds, with its optional saved file (mig 639); the club’s record about its own people, never a team’s',
  club_helper_file_removals: 'saved People files still to delete from storage (mig 639); the club’s own clean-up queue, never a team’s',
  club_helper_reminders: 'which People document reminders went (mig 642); hangs off the club’s own documents, never a team’s',
  club_event_listings: 'which team schedules a club event is listed on (Board Ready Stage 5 Part 2, mig 565); a Coaches Portal has no club events',
  club_event_addresses: 'a club event\'s public page address (Board Ready Stage 5 Part 3, mig 568); a Coaches Portal has no club events',
  club_event_signups: 'a family\'s sign-up for a club event (Board Ready Stage 5 Part 3, mig 569); a Coaches Portal has no club events',
  club_event_signup_people: 'the people on a club event sign-up (Board Ready Stage 5 Part 3, mig 569); a Coaches Portal has no club events',
  club_event_payments: 'a paid club event sign-up\'s money record (Board Ready Stage 5 Part 4, mig 578); a Coaches Portal has no club events',
  club_event_payment_marks: 'each Mark received on a paid club event sign-up and its undo (Board Ready Stage 5 Part 4, mig 578); a Coaches Portal has no club events',
  club_event_sessions: 'a camp or clinic\'s sessions (Board Ready Stage 7, mig 660); a Coaches Portal has no club events',
  club_camp_signups: 'a family\'s sign-up for a club camp or clinic (Board Ready Stage 7 Session 3, mig 666); a Coaches Portal has no club events',
  club_camp_children: 'the children on a camp sign-up (Board Ready Stage 7 Session 3, mig 666); a Coaches Portal has no club events',
  club_camp_child_sessions: 'each camp child\'s state in each session (Board Ready Stage 7 Session 3, mig 666); a Coaches Portal has no club events',
  club_camp_records: 'a priced camp sign-up\'s money record (Board Ready Stage 7 Session 4, mig 668); a Coaches Portal has no club events',
  club_camp_record_lines: 'one line per camp child per session money has touched (Board Ready Stage 7 Session 4, mig 668); a Coaches Portal has no club events',
  club_camp_payments: 'each payment on a camp sign-up (Board Ready Stage 7 Session 4, mig 668); a Coaches Portal has no club events',
  club_camp_payment_shares: 'what of a camp payment each child holds (Board Ready Stage 7 Session 4, mig 668); a Coaches Portal has no club events',
  club_camp_withdraw_requests: 'a camp family asking to withdraw a paid child (Board Ready Stage 7 Session 4, mig 668); a Coaches Portal has no club events',
  club_camp_refunds: 'a refund on a camp sign-up (Board Ready Stage 7 Session 4, mig 668); a Coaches Portal has no club events',
  club_camp_refund_parts: 'the payment each camp refund comes off (Board Ready Stage 7 Session 4, mig 668); a Coaches Portal has no club events',
  club_camp_refund_shares: 'what of a camp refund each child holds (Board Ready Stage 7 Session 4, mig 668); a Coaches Portal has no club events',
  club_camp_receipts: 'each version of a camp child\'s receipt (Board Ready Stage 7 Session 4, mig 668); a Coaches Portal has no club events',
  club_camp_money_words: 'the club\'s "Camps and clinics" books heading (Board Ready Stage 7 Session 4, mig 668); a Coaches Portal has no club events',
  club_camp_staff: 'a camp\'s instructors and helpers (Board Ready Stage 7 Session 5, mig 671); a Coaches Portal has no club events',
  club_camp_staff_sessions: 'the sessions a camp instructor or helper is on (mig 671); club events only',
  club_camp_here: 'a camp child\'s Here ticks (mig 671); club events only',
  club_camp_health_openings: 'who opened a camp sign-up\'s health answers (mig 671); club events only',
  club_event_money_words: 'the club\'s Club events books heading (Board Ready Stage 5 Part 4, mig 578); a Coaches Portal has no club events',
  club_event_refunds: 'a refund of a paid club event payment, ours or the club\'s (Board Ready Stage 5 Part 4, migs 581 and 584); the club\'s books, never a team\'s',
  club_event_credit_notes: 'a credit note for a refund of a taxable club event sign-up (Board Ready Stage 5 Part 4 Session 4A, mig 584); the club\'s books, never a team\'s',
  club_event_team_notices: 'when a club told a team\'s head coaches about a club event (Board Ready Stage 5 Part 5, mig 625); a Coaches Portal has no club events',
  club_event_team_requests: 'a team\'s request to take people off its billed list for a club event (Board Ready Stage 5 Part 5 Session 3 part 3, mig 638); a Coaches Portal has no club events',
  club_event_team_bill_versions: 'each version of a team\'s bill for a club event (Board Ready Stage 5 Part 5 Session 3 part 3, mig 638); the club\'s books, never a team\'s',
  club_event_team_bill_pays: 'one payment toward a team\'s bill for a club event (Board Ready Stage 5 Part 5 Session 3 part 3, mig 638); the club\'s record, a Coaches Portal has no club events',
  club_event_withdraw_requests: 'a family\'s request to withdraw from a paid club event (Board Ready Stage 5 Part 4 Session 4B, mig 589); the club\'s event records, never a team\'s',
  club_event_receipts: 'a later version of a paid club event sign-up\'s receipt (Board Ready Stage 5 Part 4 Session 4B, mig 589); the club\'s books, never a team\'s',
  club_event_moves: 'each Move this event on a club event with priced sign-ups (Board Ready Stage 5 Part 4 Session 4B Session 2, mig 592); the club\'s event records, never a team\'s',
  club_refund_policies: 'the club\'s one refund policy (Board Ready Stage 5 Part 4, mig 578); a coach keeps its own on its payouts row',
  club_refund_source_words: 'the club\'s own refund words per source (mig 580): tournaments, house league, sponsorships, club events; a Coaches Portal takes none of them',
  club_sponsor_deals: 'a deal the club offered a business, its invoice and its link (Board Ready Stage 6 mig 526)',
  club_sponsor_deal_items: 'a club deal’s delivery checklist ticks (Board Ready Stage 6 mig 526)',
  club_sponsor_deal_places: 'where a club deal shows, one row per place (Sponsorship deals on several places, mig 599); the club’s deal, never a team’s',
  club_sponsor_offers: 'the club’s CASL record of every offer it emailed, insert-only (Board Ready Stage 6 mig 526)',
  club_sponsor_offer_stops: 'addresses that asked the club to stop sponsorship offers, insert-only (Board Ready Stage 6 mig 526)',
  club_opening_email_signups: 'a visitor’s yes to one email when a club season’s registration or a club team’s tryout sign-ups open (Club Website Stage 9 mig 656); a Coaches Portal has no "Email me" (q9), so it holds none, and a yes to ONE club never moves to another',
  club_opening_email_stops: 'addresses a club’s "Email me when it opens" list must never email again, insert-only (Club Website Stage 9 mig 656); the club’s, never a team’s',
  club_sponsor_invoice_counters: 'the club’s sponsorship invoice numbers, never reused (Board Ready Stage 6 mig 526)',
  club_sponsor_deal_payments: 'the payments a club recorded on its sponsorship deals, and their General-ledger lines (Board Ready Stage 6 mig 528)',
  // The club's photo shelf (Club Website Stage 3 mig 559) rides module_public_site, which no Coaches Portal plan carries, so a
  // coach's org holds none of these rows; and an answer is a family's Yes or No to ONE club's question ("{Club} may show
  // photos…"), so it must never travel to another org even if a row existed.
  photos: 'the club’s photo shelf (Club Website Stage 3 mig 559); a Coaches Portal has no public site, so it holds none',
  photo_subjects: 'who is in a club photo (Club Website Stage 3 mig 559); follows its photo, which stays',
  photo_placements: 'where a club photo shows on the club’s site (Club Website Stage 3 mig 559); follows its photo, which stays',
  photo_answers: 'a family’s answer to ONE club’s photo question (Club Website Stage 3 mig 559); consent to one club never moves to another',
  photo_storage_removals: 'club photo files still to delete; a path, never moved (Club Website Stage 3 mig 559)',
  photo_send_refusals: 'a club’s record that a coach’s send met its full photo shelf (Club Website Stage 3 mig 563); a Coaches Portal has no photo shelf, so it holds none',
  photo_staff_requests: 'our staff’s photo take-down on a club’s public site (Club Website Stage 3 mig 566); a Coaches Portal has no public site, so it holds none',
  news_posts: 'a club’s News on its public site (Club Website Stage 4 mig 585); a Coaches Portal has no public site, so it holds none',
  news_instagram_staff_requests: 'our staff’s switch-off of an Instagram post a club shows on its News (Club Website Stage 4 add-on mig 601); a Coaches Portal has no public site or News, so it holds none',
  club_trophies: 'a club’s trophy case on its public site (Club Website Stage 8 mig 609); each row is a saved copy of the team’s name, so a move takes nothing; a Coaches Portal has no public site, so it holds none',
  club_site_staff_requests: 'our staff’s request to take a News post or a trophy off a club’s public site (Club Website Stage 8 follow-ups mig 623); it is about the club’s site, never a team’s data, and a Coaches Portal has no public site, so it holds none',
  club_trophy_offer_skips: 'a club’s decision not to be offered one of its own results again (Club Website Stage 8B mig 612); a Coaches Portal has no trophy case, so it holds none',
  club_trophy_line_dismissals: 'the hosting club dismissed its trophy case’s line about one of its own finished tournaments (Stage 8 follow-ups B1, mig 627); a Coaches Portal has no trophy case, so it holds none',
  news_settings: 'a club’s News switches (Club Website Stage 4 mig 585); a Coaches Portal has no public site, so it holds none',
  // ── Org-level setup a Coaches Portal does not use ────────────────────────────────────────────
  org_budget_lines: 'the club-side org budget (a Coaches Portal has none); moved rows that pointed at one are cleared',
  org_fiscal_years: 'the club’s fiscal years (mig 318) — the years its own plan and books are closed by; a team’s money runs on seasons, never fiscal years, so a Coaches Portal has none to move',
  org_fiscal_year_reopenings: 'the history of the club’s own closes (mig 318), kept with its fiscal years',
  org_venues: 'the org venue library; a Coaches Portal keeps its places in rep_team_places, which moves',
  org_venue_facilities: 'the org venue library',
  // Club Tier Stage 10a (mig 322): the time a CLUB holds at its library venues. Permits ride the Venue library's plans
  // (League Plus and both Club bands); a Coaches Portal has no library and holds none, so there is nothing to move.
  org_permits: 'a club’s permits — the time it holds at its library venues (Club Tier 10a); a Coaches Portal holds none',
  org_time_blocks: 'a club permit’s weekly blocks (the one model of the club’s time); a Coaches Portal holds none',
  org_time_block_facilities: 'the facilities a club permit’s block covers; a Coaches Portal holds none',
  org_permit_facility_shares: 'what each field costs in a club permit; a Coaches Portal holds none',
  org_time_dates_off: 'a club permit’s or a club schedule’s dates off; a Coaches Portal holds none',
  // A schedule on several permits, Session B (mig 488): the parks one of a club schedule's dates off closes.
  org_time_date_off_venues: 'the parks a club schedule’s date off closes; a Coaches Portal holds no schedule',
  // Club Tier Stage 11a (mig 326): the club's schedules — the club handing out the time it holds at its library venues
  // (League Plus and both Club bands). A Coaches Portal has no library, no schedule and no club practices, so nothing moves.
  club_schedules: 'a club’s schedules — the club handing out its venues’ time (Club Tier 11a); a Coaches Portal holds none',
  club_schedule_slots: 'a club schedule’s slots; a Coaches Portal holds none',
  club_schedule_slot_teams: 'which teams have a club schedule’s slot; a Coaches Portal holds none',
  club_schedule_replies: 'a head coach’s answer to a club schedule’s review round; a Coaches Portal holds none',
  club_schedule_sends: 'a club schedule’s send log; a Coaches Portal holds none',
  club_schedule_hand_backs: 'a team’s hand-back of a club schedule’s practices, and its ask for money back (Club Tier 11d); a Coaches Portal holds none',
  club_schedule_hand_back_slots: 'the slots a club schedule hand-back reached; a Coaches Portal holds none',
  club_schedule_trades: 'two teams’ trade of practices on a club schedule (Club schedules Stage 4, mig 567); a Coaches Portal holds none',
  club_schedule_trade_slots: 'the practices a club schedule trade moves; a Coaches Portal holds none',
  // Club Tier Stage 11b (migs 392–393): house league as a holder of the club's time. A Coaches Portal has no club
  // schedule and no house league, so nothing moves.
  club_schedule_slot_programs: 'which club schedule slots house league holds (Club Tier 11b); a Coaches Portal holds none',
  club_schedule_slot_events: 'which club schedule slots a club event holds (Board Ready Stage 5 Part 2, mig 562); a Coaches Portal holds none',
  league_slot_uses: 'how a league admin divided house league’s club time (Club Tier 11b); a Coaches Portal has no house league',
  league_practice_time: 'a house-league division’s Practice time settings (Club Tier 11b); a Coaches Portal has no house league',
  league_practice_rules: 'a house-league season’s same-time rules (Club schedules Stage 3, mig 560); a Coaches Portal has no house league',
  rep_allocation_credits: 'a CLUB’s credit on a team’s bill (Club Tier 11d); a coach’s own org never bills a team, so it has none to move',
  rep_allocation_credit_parts: 'how a club’s credit was applied to a bill’s payments; a coach’s own org has none',
  rep_team_groups: 'the org’s own groups; the club files the team under its groups (the team’s group is cleared)',
  rep_age_groups: 'the CLUB’s age list (Team Structure Stage 1, mig 596); a coach’s own org has none, and the team’s age group is read from its birth years against the club’s list',
  rep_team_labels: 'the CLUB’s labels (mig 596); a coach’s own team never carries one, so it arrives with none and the club picks one',
};

function snapshotOrgTables(): Set<string> {
  const out = new Set<string>();
  for (const rel of SNAPSHOTS) {
    const rows = JSON.parse(readFileSync(path.join(REPO, rel), 'utf8')) as Array<{ table_name: string; column_name: string }>;
    for (const r of rows) if (r.column_name === 'org_id') out.add(r.table_name);
  }
  return out;
}

function snapshotColumns(): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const rows = JSON.parse(readFileSync(path.join(REPO, SNAPSHOTS[0]), 'utf8')) as Array<{ table_name: string; column_name: string }>;
  for (const r of rows) {
    if (!out.has(r.table_name)) out.set(r.table_name, new Set());
    out.get(r.table_name)!.add(r.column_name);
  }
  return out;
}

/** The newest migration that (re)defines the move — the one the database runs. */
function latestMoveMigration(): { file: string; sql: string } {
  const files = readdirSync(path.join(REPO, MIGRATIONS)).filter(f => f.endsWith('.sql')).sort();
  let found: { file: string; sql: string } | null = null;
  for (const file of files) {
    const raw = readFileSync(path.join(REPO, MIGRATIONS, file), 'utf8').replace(/\r\n/g, '\n');
    if (new RegExp(`create\\s+or\\s+replace\\s+function\\s+public\\.${FUNCTION_NAME}\\s*\\(`, 'i').test(raw)) {
      found = { file, sql: raw };
    }
  }
  if (!found) throw new Error(`No migration defines public.${FUNCTION_NAME} — the move is gone, so the gate cannot read it.`);
  return found;
}

/** SQL with `--` comments removed, so a table named only in a comment never counts as moved. */
function stripSqlComments(sql: string): string {
  return sql.split('\n').map(line => line.replace(/--.*$/, '')).join('\n');
}

function arrayConstant(code: string, name: string): string[] {
  const m = code.match(new RegExp(`${name}\\s+constant\\s+text\\[\\]\\s*:=\\s*array\\[([\\s\\S]*?)\\];`, 'i'));
  if (!m) throw new Error(`The move function lost its ${name} array — the gate reads it.`);
  return [...m[1].matchAll(/'([a-z0-9_]+)'/g)].map(x => x[1]);
}

const migration = latestMoveMigration();
const code = stripSqlComments(migration.sql);
const MOVES = arrayConstant(code, 'c_moves');
const MOVES_SOME = arrayConstant(code, 'c_moves_some');
const LIBRARY = arrayConstant(code, 'c_team_library');

describe(`the team move carries every table that carries org_id (${migration.file})`, () => {
  it('every org_id table in the schema snapshot is moved, partly moved, or stays for a written reason', () => {
    const classified = new Set([...MOVES, ...MOVES_SOME, ...Object.keys(STAYS)]);
    const missing = [...snapshotOrgTables()].filter(t => !classified.has(t)).sort();
    assert.deepEqual(
      missing,
      [],
      `These tables carry org_id and the team move does not say what happens to them: ${missing.join(', ')}.\n` +
      'Decide for each: is it the TEAM\'s data (add it to c_moves or c_moves_some in a new migration that ' +
      're-creates move_team_into_club) or the coach org\'s own (add it to STAYS in this file, with the reason)?',
    );
  });

  it('no table is in two lists', () => {
    const seen = new Map<string, string>();
    const clash: string[] = [];
    for (const [list, tables] of [['c_moves', MOVES], ['c_moves_some', MOVES_SOME], ['STAYS', Object.keys(STAYS)]] as const) {
      for (const t of tables) {
        if (seen.has(t)) clash.push(`${t} (${seen.get(t)} and ${list})`);
        else seen.set(t, list);
      }
    }
    assert.deepEqual(clash, [], `Each table has one answer: ${clash.join('; ')}`);
  });

  it('every listed table still exists and still carries org_id (no typo, no dropped table)', () => {
    const orgTables = snapshotOrgTables();
    const stale = [...MOVES, ...MOVES_SOME, ...Object.keys(STAYS)].filter(t => !orgTables.has(t)).sort();
    assert.deepEqual(stale, [], `Listed, but not an org_id table in the snapshot: ${stale.join(', ')}`);
  });

  it('every STAYS entry carries a reason', () => {
    const bare = Object.entries(STAYS).filter(([, why]) => why.trim().length < 8).map(([t]) => t);
    assert.deepEqual(bare, [], `A stay needs its reason: ${bare.join(', ')}`);
  });

  it('the staff memberships — the access truth since mig 245 — move (067 left them behind)', () => {
    assert.ok(MOVES.includes('rep_team_staff_memberships'));
    assert.ok(MOVES.includes('rep_teams'));
  });

  it('each partly-moved table has its own statement in the function', () => {
    for (const t of MOVES_SOME) {
      assert.match(code, new RegExp(`update\\s+public\\.${t}\\b`, 'i'), `${t} is in c_moves_some but nothing moves it`);
    }
  });

  it('library rows the coach org held as "the org’s own" become the team’s, and every one of those tables moves', () => {
    const cols = snapshotColumns();
    for (const t of LIBRARY) {
      assert.ok(MOVES.includes(t), `${t} is re-owned to the team but never moved`);
      assert.ok(cols.get(t)?.has('team_id'), `${t} has no team_id to re-own`);
    }
    assert.match(code, /foreach v_table in array c_team_library loop\s*begin\s*execute format\('update public\.%I set team_id = \$1 where org_id = \$2 and team_id is null'/i);
    // A name clash refuses in words, naming the table — never a raw unique violation (/review 2026-09-29).
    assert.match(code, /exception when unique_violation then\s*raise exception 'team_move_library_name_clash: %', v_table;/i);
  });

  it('every row of the moved tables is moved by the org, in one loop', () => {
    assert.match(code, /foreach v_table in array c_moves loop\s*execute format\('update public\.%I set org_id = \$1 where org_id = \$2'/i);
  });
});

describe('the move keeps the safety the operator step gave, in the database', () => {
  it('"every row the coach org holds is the team’s" is guarded: a coach org with another team refuses', () => {
    assert.match(code, /select count\(\*\) from public\.rep_teams where org_id = v_ws\.id\) <> 1 then\s*raise exception 'team_move_workspace_holds_other_teams'/i);
  });

  it('an open tournament of the coach’s own refuses the move', () => {
    assert.match(code, /from public\.tournaments where org_id = v_ws\.id and status in \('draft', 'active'\)\) then\s*raise exception 'team_move_open_tournament'/i);
  });

  it('the team place is counted under the club’s row lock', () => {
    const lockAt = code.search(/select \* into v_club from public\.organizations where id = v_link\.linked_org_id for update/i);
    const countAt = code.search(/raise exception 'team_move_team_limit'/i);
    assert.ok(lockAt > 0 && countAt > lockAt, 'the cap check must come after the club is locked');
  });

  it('idempotent: a link already moved answers alreadyMoved, never a second move', () => {
    assert.match(code, /if v_link\.status = 'org_owned' then\s*return jsonb_build_object\(\s*'ok', true, 'alreadyMoved', true/i);
  });

  it('this side’s yes is recorded inside the move, and only when the OTHER side already said yes', () => {
    assert.match(code, /p_approving_side = 'club'\s*and \(v_link\.approved_by_team_user_id is null or v_link\.approved_by_org_user_id is not null\)/i);
    assert.match(code, /p_approving_side = 'coach'\s*and \(v_link\.approved_by_org_user_id is null or v_link\.approved_by_team_user_id is not null\)/i);
    assert.match(code, /update public\.team_org_links set approved_by_org_user_id = p_actor_user_id/i);
  });

  it('an existing real role in the club is never reinstated (067 set every conflicting row to active)', () => {
    assert.match(code, /when public\.organization_members\.role = 'coach' and public\.organization_members\.status <> 'suspended'\s*then 'active'\s*else public\.organization_members\.status/i);
  });

  it('the Stripe ids are cleared in the move, before the app cancels (so the webhook sends no "cancelled" email)', () => {
    assert.match(code, /stripe_customer_id = null, stripe_subscription_id = null,\s*subscription_status = 'active'/i);
  });

  it('guardians re-attach to the club’s people; nothing keeps pointing into the coach’s org', () => {
    for (const t of ['rep_roster_players', 'rep_tryout_registrations', 'family_links']) {
      assert.match(code, new RegExp(`update public\\.${t} set person_id = null where org_id = v_ws\\.id`, 'i'), t);
    }
    assert.match(code, /perform public\.families_attach_people\(v_club\.id\)/i);
  });

  it('one open request per team, held by the database (two clubs asking at once cannot both open one)', () => {
    assert.match(code, /create unique index if not exists team_org_links_one_open_request\s+on public\.team_org_links \(team_workspace_id\)\s+where status = 'ownership_pending'/i);
  });

  it('the coach’s subscription id is written durably in the move (the app cancels only after commit)', () => {
    assert.match(code, /'previousStripeSubscriptionId', coalesce\(v_workspace\.stripe_subscription_id, v_ws\.stripe_subscription_id\)\s*\)\);/i);
  });

  it('067’s partial move is dropped, and the new one is the service role’s alone', () => {
    assert.match(code, /drop function if exists public\.complete_team_workspace_ownership_transfer\(uuid, uuid, text, text\)/i);
    assert.match(code, /revoke all on function public\.move_team_into_club\(uuid, text, uuid, text, integer\) from public, anon, authenticated/i);
    assert.match(code, /grant execute on function public\.move_team_into_club\(uuid, text, uuid, text, integer\) to service_role/i);
  });
});
