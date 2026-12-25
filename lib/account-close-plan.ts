/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * WHAT CLOSING AN ACCOUNT DOES TO EVERY LINK FROM IT — Close my account, Stage 1 (CLOSE_MY_ACCOUNT_PLAN.md §5).
 *
 * An account is `auth.users` plus the rows that point at it. This file gives EVERY one of those links exactly one verdict,
 * so the close engine (Stage 2, lib/account-close.ts) and the nightly wipe (Stage 6) act from one decision and a new link
 * cannot slip past them: tests/unit/account-close-plan.test.ts reads the committed schema snapshots and fails the build on
 * a foreign key to an account that is not classified here, on a verdict for a key that no longer exists, and on a
 * person-shaped column with no foreign key that is not listed in NO_KEY_PERSON_COLUMNS.
 *
 * The two moments (§4): CLOSE (at once, reversible for 14 days: suspend, ban, end sessions, drop alert addresses) and WIPE
 * (day 14, for good). At wipe the account takes one of two END STATES (§6.4, ruled C, the hybrid: "tombstone where records
 * name them, delete where none do"). "A record names them" is END_STATE_LINKS: the `keep-as-who` links — the existing
 * question `accountHasRecords` (lib/member-account-keep-server.ts) asks, over the same ACCOUNT_RECORD_LINKS +
 * ACCOUNT_GUARDED_LINKS this file reuses rather than restates — PLUS the `keeps-account` links (money records and the
 * season's coaching record, which the database would let blank but ruling C counts as naming them; review 2026-12-14):
 *   · deleted      — nothing names them: the account is deleted; CASCADE keys go, SET NULL keys blank.
 *   · kept_as_who  — a record names them: the account stays as a banned placeholder with only a display name, so no key
 *                    fires; the verdicts below say what the engine removes or clears BY HAND in that case.
 *
 * PURE: no database. ⚠ A migration that adds a link to auth.users adds its verdict here in the same change, or the build fails.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

import { ACCOUNT_GUARDED_LINKS, ACCOUNT_RECORD_LINKS } from './member-account-keep.ts';

/**
 * What closing does to one link (§5):
 *   sign-in              the sign-in itself: identities, sessions, two-step. Sessions end at close; the rest goes at wipe
 *                        (deleted with the account, or removed by hand from a kept placeholder).
 *   suspend-then-delete  a seat or connection: its status flips at close (recorded in the snapshot, so undo restores it) and
 *                        the row is deleted at wipe, in BOTH end states.
 *   delete-at-close      gone at close, not restored by undo: alert addresses and outstanding invitations — things that
 *                        would keep reaching or acting for a closed person, and cost nothing to recreate.
 *   delete-at-wipe       personal settings, follows, drafts and bell items: kept through the 14 days so undo costs nothing
 *                        (senders skip a closed account meanwhile, Stage 2), deleted at wipe in BOTH end states.
 *   scrub                the row keeps a copy of the person's own contact details (SCRUB_COPIES): the copy is cleared at
 *                        wipe before the key blanks (deleted) or instead of it (kept).
 *   keep-as-who          a record names them as who did it, and the database refuses to lose it: these decide the end
 *                        state. Exactly ACCOUNT_RECORD_LINKS + ACCOUNT_GUARDED_LINKS (lib/member-account-keep.ts).
 *   keeps-account        a money record (or the season's record of who coached) names them; the database would let the
 *                        key blank (or cascade), but closing counts it as a record that names them, so it also decides the
 *                        end state: the account is kept and the record keeps its name. Close only: Remove member still
 *                        decides by keep-as-who alone.
 *   legal-record         a record kept by law (Privacy §9: acceptances, consents, waiver ticks, payment terms), its copy of
 *                        the email included; the key blanks if the account is deleted and stays if it is kept.
 *   owner-seat           a paying coach team's owner or billing owner: blanked at wipe in BOTH end states, so no team
 *                        answers to a placeholder (ruling 6: the head coach acts as owner, else support; Stage 3).
 *   blank                a "who did it" on a non-financial record: blanks on delete (today's behaviour of staff "Delete
 *                        this person"); on a kept account it stays and shows the kept display name.
 *   goes-with-account    a row that is deleted WITH a deleted account (CASCADE) and stays on a kept one; nothing at close.
 */
export type CloseVerdict =
  | 'sign-in'
  | 'suspend-then-delete'
  | 'delete-at-close'
  | 'delete-at-wipe'
  | 'scrub'
  | 'keep-as-who'
  | 'keeps-account'
  | 'legal-record'
  | 'owner-seat'
  | 'blank'
  | 'goes-with-account';

/** `table.column` of a link to `auth.users`. */
export type LinkKey = `${string}.${string}`;

const key = ([t, c]: readonly [string, string]): LinkKey => `${t}.${c}`;
/** A link's table and column, the reverse of `key`. */
export const splitKey = (k: LinkKey): [string, string] => {
  const dot = k.indexOf('.');
  return [k.slice(0, dot), k.slice(dot + 1)];
};

/** Every `public` foreign key to `auth.users` that is NOT a keep-as-who link, with its verdict. Alphabetical by table. */
export const CLASSIFIED_LINKS: Readonly<Record<LinkKey, Exclude<CloseVerdict, 'keep-as-who'>>> = {
  // ── CASCADE today (28) ────────────────────────────────────────────────────────────────────────────────────────────────
  'assistant_invite_tokens.invited_by_user_id': 'delete-at-close', // a closed person's outstanding invitations stop working
  'rep_team_time_asks.asked_by': 'delete-at-close', // the same for a team's ask for field time (mig 681)
  'org_access_asks.asked_by': 'delete-at-close', // an open ask must not keep reaching the owners for a closed person (Club seats Stage 4, mig 675)
  'bank_check_drafts.user_id': 'delete-at-wipe',
  'basic_coach_team_users.user_id': 'suspend-then-delete', // → removed; a solo free team goes with it at wipe
  'billing_locations.user_id': 'delete-at-wipe',
  'chat_message_reactions.user_id': 'delete-at-wipe',
  'chat_message_reports.reporter_user_id': 'goes-with-account', // an abuse report stays for the organizers on a kept account (NOT NULL CASCADE: it goes only with a deleted one)
  'chat_poll_votes.user_id': 'delete-at-wipe',
  'chat_room_members.user_id': 'suspend-then-delete',
  'family_calendar_feeds.user_id': 'delete-at-close', // a live feed of a child's schedule must stop serving at close
  'fan_alert_prefs.user_id': 'delete-at-wipe',
  'fan_follows.user_id': 'delete-at-wipe',
  'follower_alerts.user_id': 'delete-at-wipe', // a follower's kept alerts go "with its notifications" (Privacy §9), mig 661
  'notification_preferences.user_id': 'delete-at-wipe',
  'notifications.user_id': 'delete-at-wipe',
  'organization_members.user_id': 'suspend-then-delete', // → suspended; the sole-owner rule runs first (§6.1)
  'platform_user_notes.user_id': 'delete-at-wipe', // our staff's notes about them; /legal §11 (d)
  'policy_notice_sends.user_id': 'delete-at-wipe',
  'push_subscriptions.user_id': 'delete-at-close', // ruled: alert addresses go at once (§4, §9.3)
  'native_push_devices.user_id': 'delete-at-close', // the store app's phones: the same rule (mig 649, One App session 2)
  'rep_team_coaches.user_id': 'keeps-account', // the season's record of who coached; access ends with the seat (revoked)
  'rep_team_staff_memberships.user_id': 'suspend-then-delete', // → revoked
  'tournament_notification_preferences.user_id': 'delete-at-wipe',
  'two_step_backup_codes.user_id': 'sign-in',
  'two_step_code_uses.user_id': 'sign-in',
  'two_step_grace.user_id': 'sign-in',
  'two_step_owner_resets.user_id': 'sign-in',
  'user_hidden_workspaces.user_id': 'delete-at-wipe',
  'user_marketing_opt_outs.user_id': 'delete-at-wipe',
  'user_notification_settings.user_id': 'delete-at-wipe',
  'user_preferences.user_id': 'delete-at-wipe',

  // ── SET NULL today (209, of which 4 are keep-as-who and come from ACCOUNT_GUARDED_LINKS) ─────────────────────────────
  'bank_account_books.moved_by': 'keeps-account',
  'bank_accounts.created_by': 'keeps-account',
  'bank_check_waiting.added_by': 'keeps-account',
  'bank_checks.corrected_by': 'keeps-account',
  'bank_checks.created_by': 'keeps-account',
  'bank_checks.deleted_by': 'keeps-account',
  'basic_coach_team_registrations.linked_by_user_id': 'blank',
  'billing_retention_intents.created_by': 'blank',
  'chat_message_reports.resolved_by_user_id': 'blank',
  'chat_messages.deleted_by_user_id': 'blank',
  'chat_messages.pinned_by_user_id': 'blank',
  'chat_messages.sender_user_id': 'blank',
  'chat_rooms.created_by_user_id': 'blank',
  'child_match_rejections.rejected_by': 'blank',
  'club_camp_child_sessions.decided_by': 'blank',
  // Board Ready Stage 7 Session 4 (mig 668): who recorded or refunded a camp payment is the money record's, as a club event's is.
  'club_camp_payments.by_user': 'keeps-account',
  'club_camp_refunds.by_user': 'keeps-account',
  'club_camp_signups.added_by_user_id': 'blank',
  'club_camp_withdraw_requests.answered_by': 'blank',
  // Board Ready Stage 7 Session 5 (mig 671): a camp's instructors and helpers. The opening record keeps the opener's name as typed
  // (opened_by_name), as the club's audit log keeps its actor; the account link itself blanks.
  'club_camp_health_openings.opened_by': 'blank',
  'club_camp_here.set_by': 'blank',
  'club_camp_staff.added_by': 'blank',
  'club_camp_staff.club_age_by': 'blank',
  'club_camp_staff.invited_by': 'blank',
  'club_camp_staff.removed_by': 'blank',
  'club_camp_staff.user_id': 'blank',
  'club_document_types.created_by': 'blank',
  'club_event_moves.moved_by': 'blank',
  'club_event_payment_marks.by_user': 'keeps-account',
  'club_event_payments.team_sent_by': 'keeps-account',
  'club_event_refunds.marked_by': 'keeps-account',
  'club_event_refunds.started_by': 'keeps-account',
  'club_event_signup_people.staff_user_id': 'blank',
  'club_event_signups.sent_by': 'blank',
  'club_event_team_bill_pays.sent_by': 'keeps-account',
  'club_event_team_requests.answered_by': 'blank',
  'club_event_team_requests.asked_by': 'blank',
  'club_event_withdraw_requests.answered_by': 'blank',
  'club_events.created_by': 'blank',
  'club_form_document_versions.created_by': 'blank',
  'club_form_documents.created_by': 'blank',
  'club_form_questions.created_by': 'blank',
  'club_form_ticks.user_id': 'legal-record', // a waiver/consent tick with its guardian_email: evidence, kept
  'club_helper_documents.recorded_by': 'blank',
  'club_helper_match_rejections.rejected_by': 'blank',
  'club_helper_role_names.created_by': 'blank',
  'club_helper_roles.created_by': 'blank',
  'club_helper_roles.ended_by': 'blank',
  'club_helpers.created_by': 'blank',
  'club_helpers.joined_by': 'blank',
  'club_helpers.user_id': 'scrub', // only where the row is their own record; a club-typed row is the club's (/legal §11 a)
  'club_people_settings.updated_by': 'blank',
  'club_refund_policies.updated_by': 'blank',
  'club_refund_source_words.updated_by': 'blank',
  'club_schedule_hand_backs.asked_by': 'blank',
  'club_schedule_hand_backs.closed_by': 'blank',
  'club_schedule_replies.replied_by': 'blank',
  'club_schedule_sends.sent_by': 'blank',
  'club_schedule_slots.handed_back_by': 'blank',
  'club_schedule_trades.closed_by': 'blank',
  'club_schedule_trades.offered_by': 'blank',
  'club_schedules.bill_dismissed_by': 'blank',
  'club_schedules.created_by': 'blank',
  'club_schedules.finalized_by': 'blank',
  'club_schedules.sent_by': 'blank',
  'club_schedules.updated_by': 'blank',
  'club_sponsor_deal_items.done_by': 'blank',
  'club_sponsor_deal_payments.recorded_by': 'keeps-account',
  'club_sponsor_deal_payments.voided_by': 'keeps-account',
  'club_sponsor_deal_refunds.created_by': 'keeps-account',
  'club_sponsor_deal_refunds.finished_by': 'keeps-account',
  'club_sponsor_deals.offered_by': 'blank',
  'club_sponsor_deals.withdrawn_by': 'blank',
  'club_sponsor_offer_stops.stopped_by': 'blank',
  'club_sponsor_offers.sent_by': 'blank',
  'club_sponsors.created_by': 'blank',
  'club_sponsorship_packages.created_by': 'blank',
  'club_sponsorship_settings.updated_by': 'blank',
  'club_trophies.confirmed_by': 'blank',
  'club_trophies.created_by': 'blank',
  'club_trophies.edited_by': 'blank',
  'club_trophies.hidden_by': 'blank',
  'club_trophies.names_player_confirmed_by': 'blank',
  'club_trophy_offer_skips.skipped_by': 'blank',
  'club_trophy_reports.answered_by': 'blank',
  'club_trophy_reports.closed_by': 'blank',
  'club_trophy_reports.club_reminded_by': 'blank',
  'event_availability_reminders.reminded_by_user_id': 'blank',
  'family_coach_asks.sent_by': 'blank',
  'family_consents.user_id': 'legal-record', // the consent ledger (CASL proof; guardian_email is NOT NULL): kept as is
  'family_email_sends.sent_by': 'blank',
  'family_invitations.sent_by_user_id': 'blank',
  'family_invitations.used_by_user_id': 'scrub', // email
  'family_links.approved_by_user_id': 'blank',
  'family_links.invited_by_user_id': 'blank',
  'family_links.user_id': 'suspend-then-delete', // → revoked (own side only); deleted at wipe, never blanked: a null strands the link (F-A5-10)
  'family_messages.sent_by': 'blank',
  'family_notes.created_by': 'blank',
  'family_payment_handoffs.resolved_by': 'keeps-account',
  'family_payment_handoffs.sent_by': 'keeps-account',
  'games.score_submitted_by_user_id': 'scrub', // score_submitted_by_email is a copy of their address
  'league_divisions.schedule_published_by': 'blank',
  'league_friend_requests.decided_by': 'blank',
  'league_friend_requests.kept_apart_by': 'blank',
  'league_game_scores.checked_by': 'blank',
  'league_game_scores.corrected_by': 'blank',
  'league_game_scores.entered_by': 'blank',
  'league_game_scores.reported_by': 'blank',
  'league_practice_rules.updated_by': 'blank',
  'league_practice_time.updated_by': 'blank',
  'league_rainouts.created_by': 'blank',
  'league_rainouts.put_back_by': 'blank',
  'league_registration_price_changes.changed_by': 'keeps-account',
  'league_season_notices.created_by': 'blank',
  'league_season_time_asks.asked_by': 'blank',
  'league_slot_uses.created_by': 'blank',
  'league_team_coaches.user_id': 'blank', // the club's coach list keeps its own name/email copy (/legal §11 a)
  'legal_acceptances.user_id': 'legal-record',
  'news_posts.created_by': 'blank',
  'news_posts.edited_by': 'blank',
  'news_posts.names_player_confirmed_by': 'blank',
  'news_posts.posted_by': 'blank',
  'news_posts.taken_down_by': 'blank',
  'news_settings.updated_by': 'blank',
  'online_payment_clear_decisions.decided_by': 'keeps-account',
  'online_payment_refunds.created_by': 'keeps-account',
  'online_payment_refunds.family_answer_by': 'blank', // a family's answer on a refund: the refund is keyed to the payment, not the account
  'online_payments.over_kept_by': 'keeps-account',
  'online_refunds_unassigned.assigned_by': 'keeps-account',
  'org_fiscal_year_reopenings.reopened_by': 'keeps-account',
  'org_fiscal_year_reopenings.was_closed_by': 'keeps-account',
  'org_payment_accounts.connected_by': 'keeps-account',
  'org_payment_accounts.disconnected_by': 'keeps-account',
  'org_payment_accounts.terms_agreed_by': 'legal-record', // payment terms agreed; terms_agreed_by_email stays (dictionary)
  'org_permits.created_by': 'blank',
  'org_permits.updated_by': 'blank',
  'org_person_match_rejections.rejected_by': 'blank',
  'org_person_merges.merged_by': 'blank',
  'org_place_closures.closed_by': 'blank',
  'org_place_closures.reopened_by': 'blank',
  'organization_previews.claimed_by': 'blank',
  'organization_previews.made_by': 'blank',
  'photo_answers.recorded_by_user_id': 'blank',
  'photo_placements.chosen_by': 'blank',
  'photo_placements.taken_down_by': 'blank',
  'photo_placements.taken_off_by': 'blank',
  'photo_send_refusals.seen_by': 'blank',
  'photo_send_refusals.user_id': 'blank', // a coach's send refused on a full photo shelf: no contact copy (§5 listed it as scrub)
  'photo_staff_requests.club_settled_by': 'blank',
  'photo_subjects.added_by': 'blank',
  'photo_subjects.unticked_by': 'blank',
  'photos.decided_by': 'blank',
  'photos.no_one_recognizable_by': 'blank',
  'photos.removed_by': 'blank',
  'photos.sent_by_user_id': 'blank',
  'preview_claim_records.user_id': 'legal-record',
  'rep_allocation_credits.created_by': 'keeps-account',
  'rep_allocation_installments.sent_by': 'keeps-account',
  'rep_allocation_installments.undone_by': 'keeps-account',
  'rep_allocation_reminder_waves.sent_by': 'blank',
  'rep_development_goal_reviews.created_by': 'blank',
  'rep_dues_payments.created_by': 'keeps-account',
  'rep_dues_payouts.created_by': 'keeps-account',
  'rep_evaluation_not_assessed.created_by': 'blank',
  'rep_payable_payments.created_by': 'keeps-account',
  'rep_player_awards.created_by': 'blank',
  'rep_player_continuity_links.carry_decided_by': 'blank',
  'rep_player_continuity_links.decided_by': 'blank',
  'rep_player_development_goals.created_by': 'blank',
  'rep_player_measurables.corrected_by': 'blank',
  'rep_player_measurables.created_by': 'blank',
  'rep_player_notes.created_by': 'blank',
  'rep_player_observations.created_by': 'blank',
  'rep_player_tryout_baselines.seeded_by': 'blank',
  'rep_roster_players.health_confirmed_by': 'blank',
  'rep_season_refund_adjustments.created_by': 'keeps-account',
  'rep_sponsor_invoices.created_by': 'keeps-account',
  'rep_team_award_types.created_by': 'blank',
  'rep_team_call_up_appearances.created_by': 'blank',
  'rep_team_circuits.created_by': 'blank',
  'rep_team_drills.created_by': 'blank',
  'rep_team_evaluation_sessions.created_by': 'blank',
  'rep_team_event_attendance.family_note_by_user_id': 'blank',
  'rep_team_event_attendance.previous_by_user_id': 'blank',
  'rep_team_event_attendance.set_by_user_id': 'blank',
  'rep_team_event_attendance.updated_by': 'blank',
  'rep_team_events.family_shared_by': 'blank',
  'rep_team_events.practice_plan_sent_by': 'blank',
  'rep_team_game_moments.created_by': 'blank',
  'rep_team_import_events.created_by': 'blank',
  'rep_team_lineup_templates.created_by': 'blank',
  'rep_team_lineups.ready_by': 'blank',
  'rep_team_lineups.updated_by': 'blank',
  'rep_team_measurable_types.created_by': 'blank',
  'rep_team_money_in.created_by': 'keeps-account',
  'rep_team_opponent_observations.created_by': 'blank',
  'rep_team_opponents.updated_by': 'blank',
  'rep_team_payment_requests.reversed_by': 'keeps-account',
  'rep_team_places.created_by': 'blank',
  'rep_team_plan_templates.created_by': 'blank',
  'rep_team_staff_memberships.revoked_by': 'blank',
  'rep_team_tags.created_by': 'blank',
  'rep_team_tags.user_id': 'blank',
  'rep_team_tournament_registrations.linked_by_user_id': 'blank',
  'rep_team_tryout_contacts.reset_by': 'blank',
  'team_org_links.approved_by_org_user_id': 'blank',
  'team_org_links.approved_by_team_user_id': 'blank',
  'team_org_links.requested_by_user_id': 'blank',
  'team_workspace_claims.claimed_by_user_id': 'blank',
  'team_workspaces.billing_owner_user_id': 'owner-seat',
  'team_workspaces.primary_owner_user_id': 'owner-seat',
  'teams.contact_cleared_by': 'blank',
  'teams.fee_changed_by': 'keeps-account',
  'tournament_archives.taken_off_by': 'blank',
  'tournament_team_payment_refunds.created_by': 'keeps-account',
  'tournament_team_payment_refunds.removed_by': 'keeps-account',
  'tournament_team_payments.created_by': 'keeps-account',
  'tournament_team_payments.removed_by': 'keeps-account',
  'tournaments.chat_reminder_last_sent_by': 'blank',
};

/** The keep-as-who links, reused from the member-removal decision (§6.4, ruled C) — never restated here. */
export const KEEP_AS_WHO_LINKS: ReadonlyArray<LinkKey> = [...ACCOUNT_RECORD_LINKS, ...ACCOUNT_GUARDED_LINKS].map(key);

/** Every `public` link to `auth.users` with its verdict: the guard test holds this equal to the schema snapshots. */
export const ACCOUNT_LINK_VERDICTS: Readonly<Record<LinkKey, CloseVerdict>> = {
  ...CLASSIFIED_LINKS,
  ...Object.fromEntries(KEEP_AS_WHO_LINKS.map(k => [k, 'keep-as-who' as const])),
};

/**
 * "A record names them" at wipe (§6.4, ruled C): the keep-as-who links plus the keeps-account links. Stage 2 counts these
 * the way `accountHasRecords` counts its two lists (a failed or empty count throws: a doubt never deletes).
 */
export const END_STATE_LINKS: ReadonlyArray<LinkKey> = [...KEEP_AS_WHO_LINKS, ...(Object.keys(CLASSIFIED_LINKS) as LinkKey[]).filter(k => CLASSIFIED_LINKS[k] === 'keeps-account')].sort();

/**
 * The sign-in service's own links (schema `auth`, read on dev 2026-12-14; the snapshots hold only `public`, so no test can
 * see a new one: re-read with the census query in the plan §3 when the service is upgraded). All `sign-in`: they go with a
 * deleted account; a kept placeholder has its identities, factors and sessions removed by hand (§6.4 answer).
 */
export const AUTH_SCHEMA_LINKS: Readonly<Record<string, 'CASCADE' | 'SET NULL'>> = {
  'auth.identities.user_id': 'CASCADE',
  'auth.mfa_factors.user_id': 'CASCADE',
  'auth.mfa_recovery_code_sets.user_id': 'CASCADE',
  'auth.oauth_authorizations.user_id': 'CASCADE',
  'auth.oauth_consents.user_id': 'CASCADE',
  'auth.one_time_tokens.user_id': 'CASCADE',
  'auth.scim_users.user_id': 'SET NULL',
  'auth.sessions.user_id': 'CASCADE',
  'auth.webauthn_challenges.user_id': 'CASCADE',
  'auth.webauthn_credentials.user_id': 'CASCADE',
};

/**
 * What a person-shaped uuid with NO foreign key does (§3 "dangling uuids"): nothing blanks it, so each is decided here.
 *   keep         names who did, sent or received a record; the bare id stays (no name, no contact detail rides with it).
 *   legal-record a tax or terms record kept by law; the bare id stays.
 * Nothing here is a preference or a feed today, so no `delete` entry exists yet; a new one would add that verdict.
 */
export type NoKeyVerdict = 'keep' | 'legal-record';

export const NO_KEY_PERSON_COLUMNS: Readonly<Record<LinkKey, NoKeyVerdict>> = {
  'account_closures.user_id': 'keep', // the closure's own dated record (mig 645): outlives the account by design
  'basic_coach_team_announcements.created_by_user_id': 'keep',
  'basic_coach_team_events.created_by_user_id': 'keep',
  'basic_coach_team_fees.created_by_user_id': 'keep',
  'basic_coach_team_players.created_by_user_id': 'keep',
  'club_group_email_recipients.user_id': 'keep', // the club's record of who a group email reached
  'club_group_email_sends.sent_by': 'keep',
  'error_events.user_id': 'keep', // raw rows (with user_email, ip_address) delete themselves at 30 days: nothing to scrub
  'family_payment_handoffs.sent_to': 'keep', // uuid[]: the head coaches it went to
  'feedback_submissions.user_id': 'keep', // its user_email / submitter_name copies are SCRUB_COPIES entries
  'import_batches.actor_user_id': 'keep',
  'league_divisions.teams_published_by': 'keep',
  'league_placement_emails.created_by': 'keep',
  'league_player_ratings.rated_by': 'keep',
  'league_team_coaches.created_by': 'keep',
  'league_team_coaches.invited_by': 'keep',
  'org_audit_log.actor_id': 'keep',
  'org_audit_log.target_id': 'keep',
  'org_custom_domains.created_by_user_id': 'keep',
  'org_deletion_requests.requested_by': 'keep', // with requester_email, the Ask 5 exception to the wipe
  'org_site_notices.posted_by_user_id': 'keep',
  'payments_terms_agreements.user_id': 'legal-record',
  'platform_account_emails.asked_by_user_id': 'keep',
  'platform_admin_visits.actor_user_id': 'keep',
  'platform_charge_tax_records.user_id': 'legal-record',
  'platform_credit_note_tax_records.user_id': 'legal-record',
  'platform_events.actor_user_id': 'keep',
  'platform_feedback_replies.staff_user_id': 'keep',
  'platform_record_opens.actor_user_id': 'keep',
  'platform_sent_email_searches.actor_user_id': 'keep',
  'rep_team_announcements.created_by': 'keep',
  'rep_team_events.practice_plan_sent_to': 'keep', // uuid[]: the staff it went to
  'rep_tryouts.scores_locked_by': 'keep',
  'teams.checked_in_by_user_id': 'keep', // its checked_in_by_name is the club's own record of the desk
  'tournament_roster_players.created_by_user_id': 'keep',
};

/**
 * The column-name shape the guard test treats as "points at a person". A uuid (or uuid[]) column of this shape with no
 * foreign key must be in NO_KEY_PERSON_COLUMNS or NOT_A_PERSON.
 */
export const PERSON_COLUMN_SHAPE = /(^|_)(user_id|user_ids|by|by_user|by_user_id|by_org_user_id|actor_id|actor_user_id|staff_user_id|to|to_ids|sent_to|recipient_id|recipient_ids|reviewer_id|approver_id|owner_user_id)$|^(created_by|updated_by)/;

/** Columns of that shape that do not hold an account id (so the guard does not ask for a verdict). Empty today. */
export const NOT_A_PERSON: ReadonlyArray<LinkKey> = [];

/**
 * Copies of the closing person's OWN contact details that survive the key going null, cleared at wipe (§3, §5 `scrub`).
 * ⚖ Only rows that are the person's own: a club's list of people it manages (league_team_coaches, a club-typed
 * club_helpers row, teams.coach_email) is the club's record and is NOT scrubbed — recommended default, /legal §11 (a).
 * The legal records (legal_acceptances, preview_claim_records, payments_terms_agreements, family_consents, club_form_ticks,
 * org_payment_accounts.terms_agreed_by_email) keep their email by law. error_events purges itself at 30 days.
 */
/**
 * How a copy is cleared (Stage 2): null, unless the column is NOT NULL — then a required email takes the account's own
 * placeholder address (`closed-<id>@closed.invalid`: lower-case, non-empty and unique per person, so the address CHECKs and
 * `(org_id, email)` unique indexes hold) and a required name takes ''. The guard test holds `required` equal to the
 * snapshot's NOT NULL columns. `onlyWhereNull`: the row is scrubbed only when that column is null (the person's own row).
 */
export type ScrubCopy = {
  table: string; columns: readonly string[]; byColumn: string; note: string;
  required?: Readonly<Record<string, 'placeholder' | 'empty'>>;
  onlyWhereNull?: string;
};

export const SCRUB_COPIES: ReadonlyArray<ScrubCopy> = [
  { table: 'family_links', columns: ['invited_email', 'claimed_email'], byColumn: 'user_id', note: 'the row itself is deleted at wipe (suspend-then-delete)', required: { invited_email: 'placeholder' } },
  { table: 'family_invitations', columns: ['email'], byColumn: 'used_by_user_id', note: 'an invitation they claimed', required: { email: 'placeholder' } },
  // `email` is nullable since mig 670 (a person under 18 has none) but the table's CHECK keeps an adult's filled, and only a row
  // with an account is reached here, so it takes the placeholder. A parent's address (`parent_email`) is the club's record on a
  // person who has no account: never scrubbed here, removed with the person (/legal PEOPLE_UNDER_18_REVIEW.md).
  { table: 'club_helpers', columns: ['email', 'first_name', 'last_name'], byColumn: 'user_id', note: 'only a row the person made themselves (created_by null); a club-typed row is the club\'s', required: { email: 'placeholder', first_name: 'empty', last_name: 'empty' }, onlyWhereNull: 'created_by' },
  { table: 'feedback_submissions', columns: ['user_email', 'submitter_name'], byColumn: 'user_id', note: 'their feedback to us keeps its words, not who sent it' },
  { table: 'games', columns: ['score_submitted_by_email'], byColumn: 'score_submitted_by_user_id', note: 'the scorekeeper\'s address copied onto the game' },
];

// ── Alert addresses (§9.3) ─────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Every table holding an address that alerts reach a person's device through, keyed by the account: ALL of a person's rows
 * go at close (removeAccountAlertAddresses, lib/account-alert-addresses.ts), and at sign-out only this device's.
 * One App session 2 added the native ones (an FCM token, a Firebase installation id: native_push_devices) together with
 * Firebase's server-side installation delete (lib/account-alert-addresses.ts); tests/unit/account-alert-addresses.test.ts fails the build on a table with an
 * alert-address-shaped column (endpoint, device, installation, fcm, apns, a raw token) that is not named here or below.
 */
export const ACCOUNT_ALERT_ADDRESS_TABLES: ReadonlyArray<{ table: string; byColumn: string }> = [
  { table: 'push_subscriptions', byColumn: 'user_id' }, // web push, signed-in people (mig 474's sign-out removes this device's)
  { table: 'native_push_devices', byColumn: 'user_id' }, // the store app's phones (mig 649; Firebase's installation delete runs with it)
];

/** Tables with an alert-address-shaped column that is NOT an account's alert address, each with its reason. */
export const NOT_ACCOUNT_ALERT_ADDRESSES: Readonly<Record<string, string>> = {
  fan_push_subscriptions: 'a follower with no account: the address lives on the phone, no account column (§4.1)',
};

// ── The snapshot the closure row holds (account_closures.snapshot, mig 645) ────────────────────────────────────────────

/** Tables whose rows a close suspends; their previous status is what undo restores. */
export type SuspendedTable = 'organization_members' | 'rep_team_staff_memberships' | 'basic_coach_team_users' | 'family_links' | 'chat_room_members';

/** The status each table takes at close (all already allowed by its CHECK, so no column changes; plan §7). */
export const STATUS_AT_CLOSE: Readonly<Record<SuspendedTable, string>> = {
  organization_members: 'suspended',
  rep_team_staff_memberships: 'revoked',
  basic_coach_team_users: 'removed',
  family_links: 'revoked',
  chat_room_members: 'removed',
};

export interface AccountClosureSnapshot {
  /** Every row the close changed, with the status it had before. */
  rows: Array<{ table: SuspendedTable; id: string; status: string; revokedAt?: string | null }>;
  /**
   * Every paid coach team whose plan the close set not to renew (§2 ruling 6, §6.2): undo runs "Keep my plan" on each
   * (the plan page's own path, `keepEnding` in lib/plan-ending.ts, by the team's workspace organization id).
   * `byPayer` (Stage 4, owner 2026-12-15): a plan on the closer's card for a team they did not alone own; its owners were
   * told it won't renew, so an undo that keeps it tells them it renews again. Absent = a plan the closer alone owned.
   */
  plansSetNotToRenew: Array<{ orgId: string; paidThrough: string | null; byPayer?: boolean }>;
  /**
   * Close my account Stage 3 C: each coach team the person alone owned whose longest-serving head coach was made its owner
   * (S3-3), with the owner column as it was. A close that rolls back takes the promotion back; undo puts only the column back
   * and leaves the head coach an owner (S3-2). Absent on a closure recorded before Stage 3.
   */
  ownersStepIn?: StepIn[];
  /**
   * Close my account Stage 6 (S6-3): the paid coach teams the wipe could not delete yet because money was still moving (an
   * open dispute, a debit clearing). The person's seats that found them are gone after the first run, so the closure keeps
   * them and stays open; each night's run tries them again. Absent = none waiting.
   */
  teamsWaiting?: string[];
}

/** One head coach made a coach team's owner by a close (Stage 3 C). */
export type StepIn = { orgId: string; userId: string; membershipId: string; previousPrimaryOwnerUserId: string | null };

/** The suspend-then-delete links, as the tables the snapshot names. */
export const SUSPENDED_TABLES = Object.keys(STATUS_AT_CLOSE) as SuspendedTable[];

// ── The end-state decision (§6.4, ruled C) ─────────────────────────────────────────────────────────────────────────────

export type WipeEndState = 'deleted' | 'kept_as_who';

/**
 * The account's end state at wipe. `hasRecords` = a row in any END_STATE_LINKS names them (Stage 2 counts them as
 * `accountHasRecords` counts its lists, throwing rather than answering on a failed count: a doubt never deletes). Never
 * deletes an account a record names.
 */
export function wipeEndState(hasRecords: boolean): WipeEndState {
  return hasRecords ? 'kept_as_who' : 'deleted';
}

/** The links of one verdict, sorted (for the engine and the tests). */
export function linksWithVerdict(verdict: CloseVerdict): LinkKey[] {
  return (Object.keys(ACCOUNT_LINK_VERDICTS) as LinkKey[]).filter(k => ACCOUNT_LINK_VERDICTS[k] === verdict).sort();
}
