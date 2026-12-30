/**
 * What kind of email a send is (Support console Stage 5, owner Q8 2026-10-26: a kind is required on every send call,
 * build-enforced by tests/unit/support-console-stage5-guard.test.ts, section 2). The ONE home of the kinds and of the label
 * the console shows for each logged kind (owner G1 2026-10-26: approved as listed).
 *
 * Which kinds are logged (Q6, G2):
 *   account       an email about a person's FieldLogicHQ account: sign-up, sign-in, invites, access, plan and billing,
 *                 feedback. Logged.
 *   registration  a tournament's email to the address a team registered with. Logged (Q6 "registration emails appear on
 *                 the Emails tab").
 *   team          a team's or club's business sent to its coaches and staff (notifications, a club's asks, practice
 *                 plans). Not logged in Stage 5 (G2).
 *   family        a club's or team's email to its families. Never logged here: the club's own Families › Emails is that
 *                 record, and each email lands in exactly one log.
 *   inbox / alert / test   our own admin inbox, the error alert and a template test. Never logged.
 *
 * ⚠ A logged row keeps the LABEL, never the subject line: subjects carry club and team names, and family subjects a
 * child's (threat T13). A label is fixed words; it never takes a name.
 */

export type EmailClass = 'account' | 'registration' | 'team' | 'family' | 'inbox' | 'alert' | 'test';

type KindEntry = { readonly klass: EmailClass; readonly label: string; readonly story?: true };

export const EMAIL_KINDS = {
  // ── account: sign-up and sign-in ────────────────────────────────────────────
  password_reset:                       { klass: 'account', label: 'Password reset link', story: true },
  signup_verification:                  { klass: 'account', label: 'Email confirmation link', story: true },
  coach_access_reminder:                { klass: 'account', label: 'Team sign-in link', story: true },
  // ── account: invites ───────────────────────────────────────────────────────
  org_invite:                           { klass: 'account', label: 'Invitation to a club', story: true },
  staff_invite:                         { klass: 'account', label: "Invitation to a team's staff", story: true },
  club_coach_invite:                    { klass: 'account', label: 'Invitation to coach a club team', story: true },
  house_league_coach_invite:            { klass: 'account', label: 'Invitation to coach a house league team', story: true },
  // Board Ready Stage 7 C12b (ruled 2026-12-17): the house-league coach's invite, for a camp's instructor.
  camp_instructor_invite:               { klass: 'account', label: 'Invitation to instruct a camp', story: true },
  team_invitation:                      { klass: 'account', label: 'Invitation to claim a tournament team', story: true },
  // ── account: access ────────────────────────────────────────────────────────
  // No longer sent (trust close-out 13 P2b, 2026-11-18: nobody is added to a club without accepting). Kept so the email
  // log still names the ones sent before.
  org_member_added:                     { klass: 'account', label: 'Added to a club' },
  org_member_removed:                   { klass: 'account', label: 'Access removed' },
  org_member_suspended:                 { klass: 'account', label: 'Access suspended' },
  org_member_access_changed:            { klass: 'account', label: 'Access changed' },
  // Close my account, Stage 3 A (email 13c): an owner made this admin a co-owner.
  org_co_owner_made:                    { klass: 'account', label: 'Made a co-owner' },
  // Stage 3 S3-5: every other owner hears of a new co-owner. Stage 3 B and C: a coach team changes owner.
  org_co_owner_notice:                  { klass: 'account', label: 'A new co-owner (to the other owners)' },
  // Club seats Stage 3, rulings 5 and 6: the emailed code for a person with no two-step, and an owner stepping down (the
  // other owners, and the copy to the one who stepped down).
  step_code:                            { klass: 'account', label: 'A code to confirm a step', story: true },
  org_owner_stepped_down:               { klass: 'account', label: 'An owner stepped down' },
  team_handed_over_to_you:              { klass: 'account', label: 'A team handed over to you' },
  team_handed_over_by_you:              { klass: 'account', label: 'You handed a team over' },
  team_owner_stepped_in:                { klass: 'account', label: 'You own a team its owner left' },
  team_plan_stopped_by_payer:           { klass: 'account', label: 'A team plan set not to renew by its payer' },
  team_plan_renews_again:               { klass: 'account', label: 'A team plan renewing again on its payer’s card' },
  // Close my account, Stage 4 (email 13a): the closed email, the only carrier of the 14-day undo link.
  account_closed:                       { klass: 'account', label: 'Account closed (with the undo link)', story: true },
  // Stage 6 (email 13b, S6-1): the day-14 email, sent once just before the nightly wipe. No button.
  account_closed_final:                 { klass: 'account', label: 'Account closed: the last email before the wipe', story: true },
  // Stage 5 (S5-2, ruled 2026-12-15): the public page's emailed link to the confirm page. Sent only to a reachable account.
  account_close_request:                { klass: 'account', label: 'Close my account: the emailed link', story: true },
  // ── account: two-step sign-in (Board Ready, Part 3) ─────────────────────────
  two_step_reset:                       { klass: 'account', label: 'Two-step sign-in reset' },
  two_step_requirement_off:             { klass: 'account', label: 'Two-step requirement turned off' },
  two_step_owner_reset_confirm:         { klass: 'account', label: 'Owner two-step reset: confirm', story: true },
  two_step_owner_reset_notice:          { klass: 'account', label: 'Owner two-step reset: club notice' },
  // Part 4: the grace emails (no link) and the account alarms (owner ruling 2026-11-12).
  two_step_grace_started:               { klass: 'account', label: 'Two-step required: the grace period starts' },
  two_step_grace_reminder:              { klass: 'account', label: 'Two-step required: a few days left' },
  two_step_turned_on:                   { klass: 'account', label: 'Two-step sign-in turned on' },
  two_step_turned_off:                  { klass: 'account', label: 'Two-step sign-in turned off' },
  password_changed:                     { klass: 'account', label: 'Password changed' },
  // ── account: plan and billing ──────────────────────────────────────────────
  basic_team_welcome:                   { klass: 'account', label: 'Team page ready' },
  team_workspace_welcome:               { klass: 'account', label: 'Coaches Portal welcome' },
  team_workspace_cancelled:             { klass: 'account', label: 'Premium ended' },
  cancellation_confirmation:            { klass: 'account', label: 'Plan ended' },
  // Settings in both workspaces Session 1 (L-B, 2026-11-20): the acknowledgement of a deletion request, to every active owner.
  org_deletion_request_received:        { klass: 'account', label: 'Deletion request received' },
  // Plans end at the renewal date (Stage 1 Part C, G6): a cancel that waits, its reminder, and Keep {Plan}.
  plan_ends_on:                         { klass: 'account', label: 'Plan ends on a date' },
  plan_ending_reminder:                 { klass: 'account', label: 'Plan ending reminder' },
  plan_kept:                            { klass: 'account', label: 'Plan kept' },
  team_workspace_ends_on:               { klass: 'account', label: 'Coaches Portal Premium ends on a date' },
  team_workspace_ending_reminder:       { klass: 'account', label: 'Coaches Portal Premium ending reminder' },
  team_workspace_kept:                  { klass: 'account', label: 'Coaches Portal Premium kept' },
  // Stage 2 Part C: a move to the free plan that waits — scheduled, its reminder (the date's own email is plan_downgraded).
  plan_downgrade_scheduled:             { klass: 'account', label: 'Move to the free plan scheduled' },
  plan_downgrade_reminder:              { klass: 'account', label: 'Move to the free plan reminder' },
  welcome_back:                         { klass: 'account', label: 'Welcome back' },
  trial_ending:                         { klass: 'account', label: 'Trial ending' },
  // GST/HST Stage 6 step 6.4 (owner rulings 2026-11-13): the details of a purchase, and the yearly plan's 30-day notice.
  purchase_details:                     { klass: 'account', label: 'Purchase details' },
  yearly_renewal_reminder:              { klass: 'account', label: 'Yearly renewal reminder' },
  portal_free_time_ending:              { klass: 'account', label: 'Free time ending' },
  // Free time same rules (owner 2026-11-19): a club's free time ending, 14 and 3 days before, to every active owner.
  club_free_time_ending:                { klass: 'account', label: 'Club free time ending' },
  plan_downgraded:                      { klass: 'account', label: 'Plan downgraded' },
  billing_retention_warning:            { klass: 'account', label: 'Records retention notice' },
  org_closed:                           { klass: 'account', label: 'Account closed' },
  club_domain_notice:                   { klass: 'account', label: 'Web address update' },
  // ── account: feedback ──────────────────────────────────────────────────────
  feedback_receipt:                     { klass: 'account', label: 'Feedback received' },
  feedback_reply:                       { klass: 'account', label: 'Reply to their feedback', story: true },
  // ── account: a prospect we met (Club Website Track P, Session P4, T13): the one email with a preview's link. Logged, so
  // the send is on our own record beside the consent record (CASL s. 13); orgId null (a preview never sends, T1).
  preview_link:                         { klass: 'account', label: 'A preview’s link, after a meeting' },
  // ── account: our policies change (Club Website Stage 3 Session 3A2, Privacy §13): "Send the notice" in platform admin, once
  // per account per notice. Logged, so each account's notice is on our own record; orgId null (FieldLogicHQ's own mail).
  policy_notice:                        { klass: 'account', label: 'Policy change notice' },
  // ── registration: a tournament's email to a registered team ───────────────
  tournament_registration_confirmation: { klass: 'registration', label: 'Tournament registration received' },
  tournament_registration_waitlist:     { klass: 'registration', label: 'Tournament waitlist' },
  tournament_team_registered:           { klass: 'registration', label: 'Team registered for a tournament' },
  tournament_registration_accepted:     { klass: 'registration', label: 'Tournament registration accepted' },
  tournament_registration_rejected:     { klass: 'registration', label: 'Tournament registration not accepted' },
  tournament_payment_recorded:          { klass: 'registration', label: 'Tournament payment recorded' },
  tournament_payment_reminder:          { klass: 'registration', label: 'Tournament payment reminder' },
  schedule_published:                   { klass: 'registration', label: 'Tournament schedule published' },
  tournament_results_finalized:         { klass: 'registration', label: 'Tournament results posted' },
  tournament_announcement:              { klass: 'registration', label: 'Tournament announcement' },
  team_payment_receipt:                 { klass: 'registration', label: 'Team fee receipt' },
  team_payment_refund:                  { klass: 'registration', label: 'Team fee refund' },
  team_pay_link:                        { klass: 'registration', label: 'Team fee payment link' },
  // ── team: a team's or club's business to its coaches and staff (not logged, G2) ─
  registration_admin_alert:             { klass: 'team', label: 'New registration alert' },
  notification:                         { klass: 'team', label: 'App notification' },
  practice_plan_staff:                  { klass: 'team', label: 'Practice plan' },
  club_money_reminder_coach:            { klass: 'team', label: 'Club money reminder' },
  club_schedule_coach:                  { klass: 'team', label: 'Club schedule' },
  // Board Ready Stage 5 Part 5 Session 2: a club event offered to a team, to its head coaches (and Remind the coach).
  club_event_team_offered:              { klass: 'team', label: 'Club event offered to a team' },
  club_event_team_answer:               { klass: 'team', label: 'Club answered a team list change' },
  club_event_team_moved:                { klass: 'team', label: 'Club moved an event a team sent a list to' },
  club_event_team_cancelled:            { klass: 'team', label: 'Club cancelled an event a team sent a list to' },
  // 11b Part 5: Send the changes tells a house-league team's coaches when the club moved or cancelled its practices.
  club_schedule_league_coach:           { klass: 'team', label: 'Club schedule, house league' },
  // Club Website Stage 2 (K10, K11): a closed place's rep game, to the team's head coach (or its other coaches); Reopen's line.
  place_closure_coach:                  { klass: 'team', label: 'Place closed' },
  club_guardian_email_ask:              { klass: 'team', label: 'Guardian email request' },
  family_email_coach_copy:              { klass: 'team', label: 'Copy of a family email' },
  // Club Communications Stage 1: the club's email to its coaches and its board (colleague mail), and the club-inbox copy (R4).
  club_coach_email:                     { klass: 'team', label: 'Club email to coaches' },
  club_board_email:                     { klass: 'team', label: 'Club email to the board' },
  club_inbox_copy:                      { klass: 'team', label: "Copy for the club's inbox" },
  // Board Ready Stage 3 Session 3: a People document reminder (ruling 10), and "Email everyone who needs a document".
  people_reminder:                      { klass: 'team', label: 'Document reminder' },
  club_people_email:                    { klass: 'team', label: 'Club email about documents' },
  // House League 9d-3 Part 5: a team's coaches get one copy the first time its families are told their practice times.
  house_league_practice_coach_copy:     { klass: 'team', label: 'House league practice times, coach copy' },
  club_payment_handoff_coach:           { klass: 'team', label: 'Club payment hand-off' },
  // 12d-1: the club's own business to the one person who can answer it (the logged list is the owner's G1 37; unchanged).
  card_dispute_opened:                  { klass: 'team', label: 'Card dispute opened' },
  card_dispute_reminder:                { klass: 'team', label: 'Card dispute due soon' },
  // 12d-2 (the daily job, owner ruling 4): FieldLogicHQ to the club's owners.
  payments_terms_changed:               { klass: 'team', label: 'New payments terms' },
  payments_terms_reminder:              { klass: 'team', label: 'New payments terms reminder' },
  payments_ending_warning:              { klass: 'team', label: 'Online payments stopping' },
  // ── family: never logged here ──────────────────────────────────────────────
  family_announcement:                  { klass: 'family', label: 'Team announcement' },
  family_game_update:                   { klass: 'family', label: 'Game update' },
  family_availability_reminder:         { klass: 'family', label: 'Is your player coming?' },
  family_message:                       { klass: 'family', label: 'Message to a family' },
  family_club_email:                    { klass: 'family', label: 'Club email to families' },
  club_sponsorship_offer:               { klass: 'family', label: 'Sponsorship offer to a business' },
  // Board Ready Stage 6 Part 3a: the invoice for a deal the business agreed to, and its "Paid in full" (not offers: no stop holds them).
  club_sponsorship_invoice:             { klass: 'family', label: 'Sponsorship invoice to a business' },
  club_sponsorship_receipt:             { klass: 'family', label: 'Sponsorship receipt to a business' },
  // Part 3b: a refund to the card on a deal (not an offer either: a transaction's own message).
  club_sponsorship_refund:              { klass: 'family', label: 'Sponsorship refund to a business' },
  // Club Website Stage 9 (9B): the ONE email a visitor asked for on a club's page ("Email me when it opens"). Never logged:
  // the club's own count ("Sent to 38 on …") is its record, and the address must not land in a second store (q4, MUST 11).
  club_opening_email:                   { klass: 'family', label: 'Registration or tryouts are open' },
  house_league_placement:               { klass: 'family', label: 'House league placement' },
  house_league_practice_change:         { klass: 'family', label: 'House league practice change' },
  // House League 9d-2b Part 4: Publish schedule's email and a division's Changes to send (service notices, as above).
  house_league_schedule_published:      { klass: 'family', label: 'House league schedule published' },
  house_league_games_changed:           { klass: 'family', label: 'House league games changed' },
  // House League 9d-3: a league admin tells a division's families their practice times (first, or a change).
  house_league_practice_times:          { klass: 'family', label: 'House league practice times' },
  basic_coach_announcement:             { klass: 'family', label: 'Coach announcement' },
  dues_reminder:                        { klass: 'family', label: 'Dues reminder' },
  league_payment_receipt:               { klass: 'family', label: 'League payment receipt' },
  league_pay_link:                      { klass: 'family', label: 'League payment link' },
  // Signed-in family accounts Stage 1: "Email me my link" (a family asked for their Your sign-up link).
  league_signup_link:                   { klass: 'family', label: 'League sign-up link' },
  // …and the club's "Send a new link" (the old one stopped for the whole sign-up).
  league_signup_link_replaced:          { klass: 'family', label: 'League sign-up link, replaced' },
  // Signed-in family accounts Stage 4a: a rep coach's Send invitation (the placement invitation rides the placement email).
  family_invitation:                    { klass: 'family', label: 'Family invitation' },
  league_payment_refund:                { klass: 'family', label: 'League refund' },
  league_bank_debit_started:            { klass: 'family', label: 'Bank debit started' },
  league_bank_debit_returned:           { klass: 'family', label: 'Bank debit returned' },
  league_bank_debit_reversed:           { klass: 'family', label: 'Bank debit reversed' },
  league_signup:                        { klass: 'family', label: 'League sign-up' },
  // Board Ready Stage 5 Part 3 (ruling 5): a club event's free sign-up confirmation, the Your sign-up link only.
  club_event_signup:                    { klass: 'family', label: 'Club event sign-up' },
  // Session 3B (ruling 11): the notice each sign-up still coming gets when the club cancels the event, or puts it back.
  club_event_cancelled:                 { klass: 'family', label: 'Club event cancelled' },
  club_event_back_on:                   { klass: 'family', label: 'Club event back on' },
  // Board Ready Stage 5 Part 4 Session 4B Session 2 (ruling 1; /legal 4B M1): Move this event — one email to each sign-up still
  // holding spots, in the wording its money takes; and "Email me my link" (ruling 6), the same link, to the address on the sign-up.
  club_event_moved:                     { klass: 'family', label: 'Club event moved' },
  club_event_signup_link:               { klass: 'family', label: 'Club event sign-up link' },
  // Board Ready Stage 7 Session 3 (C7, C8, C9, C22, C3; mig 666): a camp sign-up's emails. Each carries the Your sign-up link only
  // and never names a child (/legal MUST 1).
  club_camp_signup:                     { klass: 'family', label: 'Camp sign-up' },
  club_camp_accepted:                   { klass: 'family', label: 'Camp child accepted' },
  club_camp_declined:                   { klass: 'family', label: 'Camp child not accepted' },
  club_camp_offer:                      { klass: 'family', label: 'Camp spot offered' },
  club_camp_offer_lapsed:               { klass: 'family', label: 'Camp offer ended' },
  club_camp_session_moved:              { klass: 'family', label: 'Camp session moved' },
  club_camp_session_cancelled:          { klass: 'family', label: 'Camp session cancelled' },
  club_camp_session_back_on:            { klass: 'family', label: 'Camp session back on' },
  club_camp_cancelled:                  { klass: 'family', label: 'Camp cancelled' },
  club_camp_back_on:                    { klass: 'family', label: 'Camp back on' },
  club_camp_signup_link:                { klass: 'family', label: 'Camp sign-up link' },
  // Owner 2026-12-25: Move to another session and Put on the waitlist, when the club leaves "Email the family" ticked.
  club_camp_child_moved:                { klass: 'family', label: 'Camp child moved to another session' },
  club_camp_waitlisted:                 { klass: 'family', label: 'Camp child put on the waitlist' },
  club_camp_taken_off:                  { klass: 'family', label: 'Camp child taken off a session' },
  // Session 4: a camp's money.
  club_camp_payment_received:           { klass: 'family', label: 'Camp payment received' },
  club_camp_payment_clearing:           { klass: 'family', label: 'Camp bank payment clearing' },
  club_camp_payment_returned:           { klass: 'family', label: 'Camp bank payment didn’t go through' },
  club_camp_payment_taken_back:         { klass: 'family', label: 'Camp bank payment returned after it cleared' },
  club_camp_refund:                     { klass: 'family', label: 'Camp refund' },
  club_camp_refund_didnt_reach:         { klass: 'family', label: 'Camp refund didn’t reach the family' },
  club_camp_refund_recorded:            { klass: 'family', label: 'Camp refund sent by the club' },
  club_camp_withdraw_answer:            { klass: 'family', label: 'Answer to a camp withdrawal request' },
  club_camp_receipts_link:              { klass: 'family', label: 'Camp receipts link' },
  // Session 5 second half (C21): Send a reminder, to each family still owing the rest; the Your sign-up link only.
  club_camp_rest_reminder:              { klass: 'family', label: 'Camp fee reminder' },
  // Board Ready Stage 5 Part 4 Session 2 (rulings 7 and 27): a paid sign-up's spots held (the family's copy, standing alone), and
  // the one email when unpaid spots are released.
  club_event_spots_held:                { klass: 'family', label: 'Club event spots held' },
  club_event_spots_released:            { klass: 'family', label: 'Club event spots released' },
  // Board Ready Stage 5 Part 4 Session 3 (ruling 27; owner ruling 2026-12-01): paid at the press, by card or bank debit — the
  // family's copy (paid, or clearing), the one line when a debit clears, a debit that didn't go through, and a late payment
  // FieldLogicHQ refunded in full.
  club_event_signed_up_paid:            { klass: 'family', label: 'Club event signed up and paid' },
  club_event_signed_up_clearing:        { klass: 'family', label: 'Club event signed up, payment clearing' },
  club_event_payment_cleared:           { klass: 'family', label: 'Club event payment cleared' },
  club_event_bank_payment_failed:       { klass: 'family', label: 'Club event bank payment didn’t go through' },
  club_event_late_payment_refunded:     { klass: 'family', label: 'Club event late payment refunded' },
  // Board Ready Stage 5 Part 4 Session 4A (rulings 8, 9, 4A-2/3/9/11): money going back — taken off the list (refunded, or with
  // nothing to refund), a refund that didn't reach the family, a refund the club made in Stripe, a bank payment taken back after
  // it cleared, and the credit note that follows a refund still on its way. A paid cancel and its put-back keep the two above.
  club_event_taken_off:                 { klass: 'family', label: 'Club event taken off the list' },
  club_event_refund_didnt_reach:        { klass: 'family', label: 'Club event refund didn’t reach you' },
  club_event_refunded_in_stripe:        { klass: 'family', label: 'Club event refunded by the club' },
  club_event_payment_taken_back:        { klass: 'family', label: 'Club event payment taken back' },
  club_event_credit_note:               { klass: 'family', label: 'Club event credit note' },
  club_event_withdraw_answer:           { klass: 'family', label: 'Club event withdrawal answer' },
  club_event_refund_recorded:           { klass: 'family', label: 'Club event refund recorded' },
  club_event_receipt:                   { klass: 'family', label: 'Club event receipt' },
  league_waitlist_promoted:             { klass: 'family', label: 'Waitlist spot opened' },
  league_registration_approved:         { klass: 'family', label: 'League registration accepted' },
  league_registration_waitlisted:       { klass: 'family', label: 'League waitlist' },
  league_spot_released:                 { klass: 'family', label: 'League spot released' },
  league_registration_declined:         { klass: 'family', label: 'League registration declined' },
  league_registration_withdrawn:        { klass: 'family', label: 'League registration withdrawn' },
  tryout_application_received:          { klass: 'family', label: 'Tryout application received' },
  // ── our own mail: never logged ─────────────────────────────────────────────
  feedback_received:                    { klass: 'inbox', label: 'New feedback' },
  org_deletion_request:                 { klass: 'inbox', label: 'Deletion request' },
  // Plans & pricing Stage 0, Part 4: a dispute opened or closed, or a refund, on one of our subscription charges.
  subscription_charge_alert:            { klass: 'inbox', label: 'Subscription charge disputed or refunded' },
  // Part 5: a subscription on a Stripe price no plan slot has ever used (at most once a day per subscription).
  unrecognised_price_alert:             { klass: 'inbox', label: 'Subscription on a price we do not know' },
  // GST/HST Stage 2 Part 6b Part 3: the club's name could not be put back on its Stripe customer after Checkout (once per session).
  buyer_name_alert:                     { klass: 'inbox', label: 'Club name not put back on its Stripe customer' },
  // On-sale pages S4 Part 4 (call 45): a second paying subscription slipped through on one customer (once per stray subscription).
  second_subscription_alert:            { klass: 'inbox', label: 'A second subscription slipped through' },
  // GST/HST Stage 3 Part 1: an invoice's or credit note's tax record could not be written (once per document; the daily job retries).
  tax_record_alert:                     { klass: 'inbox', label: 'A tax record could not be written' },
  // Part 11: the daily comparison with Stripe found a difference, or could not compare (at most once a day per outcome).
  billing_drift_alert:                  { klass: 'inbox', label: 'Stripe and our billing records disagree' },
  // Part 10: after every bulk change and Production price switch (the run that asked for the password again).
  staff_change_alert:                   { klass: 'inbox', label: 'Bulk change or Production price switch' },
  ops_alert:                            { klass: 'alert', label: 'Error alert' },
  template_test:                        { klass: 'test', label: 'Template test' },
} as const satisfies Record<string, KindEntry>;

export type EmailKind = keyof typeof EMAIL_KINDS;

type LoggedClass = 'account' | 'registration';
export type LoggedEmailKind = { [K in EmailKind]: (typeof EMAIL_KINDS)[K]['klass'] extends LoggedClass ? K : never }[EmailKind];
export type UnloggedEmailKind = Exclude<EmailKind, LoggedEmailKind>;

export function isEmailKind(value: unknown): value is EmailKind {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(EMAIL_KINDS, value);
}

export function isLoggedKind(kind: EmailKind): kind is LoggedEmailKind {
  const klass = EMAIL_KINDS[kind].klass;
  return klass === 'account' || klass === 'registration';
}

/** The console's fixed label for a logged kind; an unknown stored value reads as a plain "Email" (never the raw key). */
export function emailKindLabel(kind: string): string {
  return isEmailKind(kind) ? EMAIL_KINDS[kind].label : 'Email';
}

/** Whether a kind earns a row on a person's Story (Q6: sign-up, sign-in, reset links, invites, our replies). */
export function isStoryKind(kind: string): boolean {
  return isEmailKind(kind) && (EMAIL_KINDS[kind] as KindEntry).story === true;
}

export const STORY_EMAIL_KINDS: readonly EmailKind[] = (Object.keys(EMAIL_KINDS) as EmailKind[]).filter(isStoryKind);

export const LOGGED_EMAIL_KINDS: readonly LoggedEmailKind[] =
  (Object.keys(EMAIL_KINDS) as EmailKind[]).filter(isLoggedKind);
