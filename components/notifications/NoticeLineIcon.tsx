import {
  AlertTriangle, ArrowLeftRight, AtSign, Ban, Banknote, BarChart3, Bell, CalendarCheck, CalendarClock, CalendarDays,
  Check, ClipboardCheck, ClipboardList, Clock, CreditCard, Crown, FileText, Flag, GitMerge, KeyRound, Landmark, LogOut,
  Mail, Megaphone, MessageCircle, Receipt, RefreshCw, Scale, Send, Trophy, Undo2, UserCheck, UserPlus, UserX, Users,
  type LucideIcon,
} from 'lucide-react';
import type { AppNotification, InboxEventType } from '@/lib/types';

/**
 * A NOTICE'S LINE ICON, ON A PHONE (One app C3-D, owner ruling 9 of 2026-12-23 and asks 1 and 2 of 2026-12-30): one icon
 * per kind of row, from the line icons the product already draws, in the olive tile. A computer keeps its emoji
 * (`iconFor`, lib/notification-view.ts), so this is a second table, not a replacement.
 *
 * ⚠ Typed over every kind on purpose: a new kind with no icon here fails the build. The bell is only for a kind the
 * database holds and this build has never heard of.
 *
 * One idea, one icon: a leaving is the door, money back is the turn-back arrow, a swap is the two arrows, a time is the
 * calendar with a clock, a "no" is the barred circle and a "yes" is the check.
 */
export const NOTICE_LINE_ICONS: Record<InboxEventType, LucideIcon> = {
  // Registrations
  registration_new:                   ClipboardList,
  registration_status_changed:        RefreshCw,
  registration_deadline_approaching:  Clock,
  waitlist_opened:                    ClipboardCheck,
  house_league_registration_new:      ClipboardList,
  house_league_withdraw_request:      LogOut,
  event_withdraw_request:             LogOut,
  event_team_take_off_request:        LogOut,
  tryout_offer_response:              UserCheck,
  // Money
  payment_received:                   CreditCard,
  payment_failed:                     AlertTriangle,
  club_money_received:                Banknote,
  club_money_undone:                  Undo2,
  club_payment_handed_off:            Banknote,
  club_payment_not_received:          AlertTriangle,
  club_bill_arrived:                  Receipt,
  team_money_sent:                    Send,
  team_request_filed:                 Receipt,
  team_request_holding_payout:        Clock,
  club_request_approved:              Check,
  club_request_declined:              Ban,
  club_request_reversed:              Undo2,
  payouts_need_attention:             AlertTriangle,
  online_payment_not_recorded:        AlertTriangle,
  online_payment_over:                Banknote,
  card_refund_failed:                 Undo2,
  card_refund_whose:                  Undo2,
  card_refund_still_enrolled:         Undo2,
  card_refund_unmatched:              Undo2,
  sponsor_refund_to_finish:           Undo2,
  sponsor_refund_twice:               Undo2,
  event_late_refund:                  Undo2,
  event_refund:                       Undo2,
  payments_terms_changed:             FileText,
  payments_ending:                    AlertTriangle,
  debit_returned:                     Landmark,
  debit_reversed:                     Landmark,
  card_disputed:                      Scale,
  card_dispute_lost:                  Scale,
  // People and access
  roster_change_requested:            Users,
  club_guardians_asked:               Users,
  coach_access_requested:             KeyRound,
  access_asked:                       KeyRound,
  access_given:                       KeyRound,
  assistant_coach_joined:             UserPlus,
  assistant_coach_approval_requested: UserPlus,
  club_coach_joined:                  UserPlus,
  club_coach_listed:                  UserCheck,
  club_coach_declined:                UserX,
  member_invite_declined:             UserX,
  team_move_requested:                Users,
  team_move_answered:                 Users,
  // Schedule and field time
  house_league_time_given:            CalendarClock,
  house_league_time_asked:            CalendarClock,
  team_time_asked:                    CalendarClock,
  club_season_changed:                CalendarDays,
  club_schedule_review:               CalendarDays,
  club_schedule_final:                CalendarCheck,
  club_schedule_changes:              CalendarClock,
  club_schedule_league_changes:       CalendarClock,
  club_schedule_reply:                MessageCircle,
  club_schedule_handed_back:          Undo2,
  club_schedule_taken_back:           CalendarCheck,
  club_hand_back_asked:               Undo2,
  club_hand_back_withdrawn:           Undo2,
  club_hand_back_answered:            Check,
  club_hand_back_lapsed:              Clock,
  club_hand_back_unasked:             Undo2,
  club_schedule_traded:               ArrowLeftRight,
  club_schedule_trade_offered:        ArrowLeftRight,
  club_schedule_trade_sent:           ArrowLeftRight,
  club_schedule_trade_accepted:       Check,
  club_schedule_trade_declined:       Ban,
  club_schedule_trade_withdrawn:      ArrowLeftRight,
  club_schedule_trade_ended:          Clock,
  club_schedule_trade_owed:           Banknote,
  family_game_update:                 CalendarClock,
  family_availability_reminder:       CalendarCheck,
  family_availability_response:       CalendarCheck,
  practice_plan_sent:                 ClipboardList,
  // Club events
  club_event_team_list:               CalendarDays,
  club_event_team_answer:             Users,
  club_event_team_moved:              CalendarClock,
  club_event_team_cancelled:          Ban,
  // Games and results
  score_submitted:                    Trophy,
  score_disputed:                     Flag,
  team_no_show:                       UserX,
  playoffs_set:                       GitMerge,
  champions_crowned:                  Crown,
  trophy_finish_asked:                Trophy,
  coach_insights_digest:              BarChart3,
  // Messages
  tournament_announcement:            Megaphone,
  chat_message:                       MessageCircle,
  chat_mention:                       AtSign,
  // A free coach's own notices
  team_coach_registered:              ClipboardList,
  team_coach_accepted:                Check,
  team_coach_declined:                Ban,
  team_coach_payment_recorded:        CreditCard,
  team_coach_payment_reminder:        Clock,
  team_coach_schedule_published:      CalendarDays,
  team_coach_game_changed:            CalendarClock,
  team_coach_announcement:            Megaphone,
  team_coach_results_posted:          Trophy,
  team_coach_invitation:              Mail,
  // A follower's alerts
  follower_score:                     Trophy,
  follower_schedule_change:           CalendarClock,
  follower_playoffs:                  GitMerge,
  follower_champions:                 Crown,
  follower_announcement:              Megaphone,
};

/** The kinds whose title FieldLogicHQ itself opens with a trophy ("🏆 15U playoffs are set"). */
const TITLE_OPENS_WITH_EMOJI: ReadonlySet<InboxEventType> = new Set([
  'playoffs_set', 'champions_crowned', 'follower_playoffs', 'follower_champions',
]);

/** A notice's title as a phone draws it: without that trophy, which the line icon beside it now says. A computer and the
 *  phone's own alert keep it, and an announcement is the organizer's words, so its emoji is never touched. */
export function phoneNoticeTitle(n: Pick<AppNotification, 'eventType' | 'title'>): string {
  return TITLE_OPENS_WITH_EMOJI.has(n.eventType) ? n.title.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '') : n.title;
}

/** A bundle carries its kind as a plain string, and an old row can hold a kind this build does not know: the bell. */
export default function NoticeLineIcon({ eventType, size = 18 }: { eventType: string; size?: number }) {
  const Icon = (NOTICE_LINE_ICONS as Record<string, LucideIcon | undefined>)[eventType] ?? Bell;
  return <Icon size={size} aria-hidden />;
}
