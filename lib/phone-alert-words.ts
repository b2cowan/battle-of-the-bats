/**
 * lib/phone-alert-words.ts — what a staff or family notice says on the STORE APP's phone alert (One App, Android session 2)
 *
 * Google can read an app alert's title and body (a browser's web push is encrypted end to end; this road is not). So a
 * notice that can carry a person's name, contact details, words someone typed, or a person's money shows a plain line on
 * the phone instead, and the detail stays behind sign-in (owner ruling 2026-12-16). The bell, email and browser alerts keep
 * the notice's own words.
 *
 * `null` = the notice's own words are safe on the phone: only club, team, event, schedule and division names, dates,
 * counts, places, fixed words and team money.
 *
 * EVERY kind of notice has an entry (the Record type fails the build otherwise). Unsure = give it a plain line.
 * Followers' alerts (lib/fan-notify.ts) do not come through here: they carry only what the public pages already show.
 */
import type { NotificationEventType } from './types';

export const PHONE_ALERT_BODY = 'Open the app to see it.';

const NEW_NOTICE = 'New notice';

export const PHONE_ALERT_TITLE: Record<NotificationEventType, string | null> = {
  // Sign-ups and tournaments
  registration_new: null,
  registration_status_changed: null,
  team_no_show: null,
  playoffs_set: null,
  champions_crowned: null,
  trophy_finish_asked: null,
  tournament_announcement: 'New announcement',
  score_submitted: 'A score was submitted', // names who entered it
  house_league_registration_new: 'New sign-up',
  house_league_withdraw_request: 'New withdrawal request',
  house_league_time_given: null,
  house_league_time_asked: null,
  access_asked: 'Someone asked for access to a page', // names the asker (Club seats Stage 4, /legal)
  access_given: null, // names only the page
  team_time_asked: 'Someone asked for field time for a team', // names the asker (Club seats Stage 4, /legal)
  event_withdraw_request: 'New withdrawal request',
  event_team_take_off_request: 'A coach asked you to take people off',

  // Chat
  chat_message: 'New chat message',
  chat_mention: 'You were mentioned in a chat',

  // Teams, coaches and families
  family_game_update: null,
  family_availability_reminder: 'An availability question is waiting',
  family_availability_response: 'A family replied',
  practice_plan_sent: 'A practice plan was sent to you',
  coach_insights_digest: 'Your team insights are ready',
  assistant_coach_joined: 'A coach invite was accepted',
  assistant_coach_approval_requested: 'A coach invite needs your approval',
  club_coach_joined: 'A coach accepted your invitation',
  club_coach_declined: 'A coach declined your invitation',
  club_coach_listed: null,
  member_invite_declined: 'An invitation was declined',
  team_move_requested: 'A team asked to join your club',
  team_move_answered: 'A coach answered about a team move',
  club_season_changed: null,
  club_guardians_asked: null,

  // Club money
  payment_received: 'Payment received',
  payment_failed: null,
  club_money_received: 'Club money received',
  club_money_undone: 'A club money entry was undone',
  club_request_approved: 'A money request was approved',
  club_request_declined: 'A money request was declined',
  club_request_reversed: 'A money request was reversed',
  team_money_sent: 'A team says they sent money',
  team_request_filed: 'A team filed a money request',
  team_request_holding_payout: null,
  club_payment_handed_off: 'A family payment reached the club',
  club_payment_not_received: 'A family payment has not arrived',

  // Online payments
  payouts_need_attention: null,
  payments_terms_changed: null,
  payments_ending: null,
  online_payment_over: null,
  online_payment_not_recorded: 'A card payment could not be recorded',
  card_refund_failed: 'A card refund did not go through',
  card_refund_whose: 'A card refund needs a decision',
  card_refund_still_enrolled: 'A fee was refunded in Stripe',
  card_refund_unmatched: 'A refund was recorded in Stripe', // one payer's amount
  sponsor_refund_to_finish: 'A sponsor refund needs finishing',
  sponsor_refund_twice: 'A sponsor was paid back twice',
  event_late_refund: 'A late payment was refunded', // one family's amount
  event_refund: 'A refund was recorded',
  debit_returned: 'A bank payment did not go through',
  debit_reversed: 'A bank payment was returned',
  card_disputed: 'A card payment is disputed',
  card_dispute_lost: 'A payment dispute was lost',

  // Club events and schedules
  club_event_team_list: null,
  club_event_team_answer: null,
  club_event_team_moved: null,
  club_event_team_cancelled: null,
  club_schedule_league_changes: null,
  club_schedule_review: null,
  club_schedule_final: null,
  club_schedule_changes: null,
  club_bill_arrived: null,
  club_schedule_reply: 'A schedule reply is waiting',
  club_schedule_handed_back: null,
  club_schedule_taken_back: null,
  club_schedule_traded: null,
  club_schedule_trade_offered: null,
  club_schedule_trade_sent: 'A practice trade was offered',
  club_schedule_trade_accepted: 'A practice trade was made',
  club_schedule_trade_declined: null,
  club_schedule_trade_withdrawn: null,
  club_schedule_trade_ended: null,
  club_schedule_trade_owed: null,
  club_hand_back_asked: null,
  club_hand_back_withdrawn: null,
  club_hand_back_answered: 'The club answered your hand-back',
  club_hand_back_lapsed: null,
  club_hand_back_unasked: 'A team handed back practices',

  // Kinds with no phone sender today: plain until someone decides otherwise.
  roster_change_requested: NEW_NOTICE,
  score_disputed: NEW_NOTICE,
  registration_deadline_approaching: NEW_NOTICE,
  waitlist_opened: NEW_NOTICE,
  coach_access_requested: NEW_NOTICE,
  tryout_offer_response: NEW_NOTICE,
  team_coach_registered: NEW_NOTICE,
  team_coach_accepted: NEW_NOTICE,
  team_coach_declined: NEW_NOTICE,
  team_coach_payment_recorded: NEW_NOTICE,
  team_coach_payment_reminder: NEW_NOTICE,
  team_coach_schedule_published: NEW_NOTICE,
  team_coach_game_changed: NEW_NOTICE,
  team_coach_announcement: NEW_NOTICE,
  team_coach_results_posted: NEW_NOTICE,
  team_coach_invitation: NEW_NOTICE,
};

/** The title and body a phone alert shows for this kind of notice. */
export function phoneAlertWords(eventType: NotificationEventType, title: string, body: string | undefined): { title: string; body?: string } {
  // `?? NEW_NOTICE` covers a kind the type does not know (an untyped caller): plain, never the notice's own words.
  const plain = eventType in PHONE_ALERT_TITLE ? PHONE_ALERT_TITLE[eventType] : NEW_NOTICE;
  return plain === null ? { title, body } : { title: plain, body: PHONE_ALERT_BODY };
}
