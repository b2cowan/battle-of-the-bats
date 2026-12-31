/**
 * What the Audit log lists, in words — the "What's listed here" window's whole content (owner 2026-12-23: the scope
 * note was a paragraph pinned above the table; it is now a button and a short, grouped list).
 *
 * ⚠ EVERY kind the screen reads (`AUDIT_LOG_ACTIONS`, lib/member-audit.ts) belongs to exactly one line below, and a guard
 * test (tests/unit/audit-log-scope-guard.test.ts) fails when a kind has no line. The old paragraph drifted for weeks
 * behind the log (teams, seasons, camps and GST/HST were all listed on screen and named nowhere); a new kind now has to
 * say here what the owner will find. Wording notes: docs/agents/legal/AUDIT_LOG_SCOPE_WORDING.md (re-verify when a kind
 * is added or removed). Never claim "every export" is recorded: only the exports named here are.
 */
export interface AuditScopeLine { text: string; actions: readonly string[] }
export interface AuditScopeGroup { title: string; lines: readonly AuditScopeLine[] }

export const AUDIT_SCOPE_WORDS = {
  button: 'What’s listed here',
  title: 'What the audit log lists',
  lead: 'Each line shows who did it, when, and who or what it was about. Only the owner can open this page.',
  notListedTitle: 'Not listed here',
  notListed: 'Schedule and score edits, payments and refunds, changes to family records, other exports and sign-ins.',
  done: 'Done',
} as const;

export const AUDIT_SCOPE_GROUPS: readonly AuditScopeGroup[] = [
  {
    title: 'Who has access',
    lines: [
      { text: 'Invites, with what the person was invited to do (and which level, for a head of a level)', actions: ['member_invited'] },
      { text: 'Removals, suspensions and reinstatements, and an owner who left the club', actions: ['member_removed', 'member_suspended', 'member_reinstated'] },
      { text: 'Role, access and Rep teams group changes, co-owners made and owners who stepped down', actions: ['role_changed', 'capabilities_changed', 'rep_group_scope_changed'] },
      { text: 'Two-step sign-in settings', actions: ['two_step_reset', 'two_step_requirement_on', 'two_step_requirement_off'] },
    ],
  },
  {
    title: 'Teams and seasons',
    lines: [
      { text: 'Levels, age groups and labels added, changed, reordered or deleted', actions: [
        'rep_level_created', 'rep_level_changed', 'rep_level_deleted', 'rep_levels_reordered',
        'rep_age_group_created', 'rep_age_group_changed', 'rep_age_group_deleted', 'rep_age_groups_checked',
        'rep_label_created', 'rep_label_renamed', 'rep_label_deleted', 'rep_labels_reordered',
      ] },
      { text: 'Teams added, changed, archived or brought back', actions: [
        'club_team_added', 'club_team_details_changed', 'club_team_archived', 'club_team_restored',
      ] },
      { text: 'Seasons started, changed, closed or reopened', actions: [
        'club_team_season_started', 'club_team_season_changed', 'club_team_season_closed', 'club_team_season_reopened',
      ] },
      { text: 'Coaches invited or removed, and assistants approved or declined', actions: [
        'club_team_coach_invited', 'club_team_coach_removed', 'club_team_invite_resent', 'club_team_invite_withdrawn',
        'club_team_assistant_approved', 'club_team_assistant_declined',
      ] },
      { text: 'Tryouts, documents and templates changed', actions: [
        'club_team_tryout_added', 'club_team_tryout_changed', 'club_team_tryout_contact_changed',
        'club_team_document_added', 'club_team_document_removed',
        'club_team_template_added', 'club_team_template_changed', 'club_team_template_removed',
      ] },
      { text: 'A tournament entry linked to a team, or unlinked', actions: ['club_team_tournament_linked', 'club_team_tournament_unlinked'] },
    ],
  },
  {
    title: 'Families and tournament teams',
    lines: [
      { text: 'A family’s file opened', actions: ['club_form_file_opened'] },
      { text: 'An export that carries health answers', actions: ['club_form_health_exported'] },
      { text: 'A team’s pay link emailed, replaced or stopped', actions: ['pay_link_emailed', 'pay_link_replaced', 'pay_link_stopped'] },
      { text: 'A tournament team’s personal details cleared', actions: ['team_details_cleared'] },
    ],
  },
  {
    title: 'People who help the club',
    lines: [
      { text: 'A document file opened, added or deleted (by hand, or when its time runs out)', actions: [
        'people_file_opened', 'people_file_added', 'people_file_deleted',
      ] },
      { text: 'Two people joined, split again or kept apart', actions: ['people_joined', 'people_join_undone', 'people_not_same'] },
      { text: 'A person deleted or exported', actions: ['people_deleted', 'people_exported'] },
      { text: 'Document reminders turned on or off, and people emailed about their documents', actions: ['people_reminders_set', 'people_emailed'] },
      { text: 'Under 18 turned on or off for a person', actions: ['people_under_18_set'] },
    ],
  },
  {
    title: 'Camps',
    lines: [
      { text: 'An instructor or helper put on or taken off a camp, or given other sessions', actions: ['camp_staff_added', 'camp_staff_removed', 'camp_staff_sessions_changed'] },
      { text: 'A child or a whole sign-up accepted, declined, waitlisted, offered a spot, moved or taken off; an offer given more time or taken back', actions: [
        'camp_signup_approve', 'camp_signup_decline', 'camp_signup_decline_all', 'camp_signup_waitlist', 'camp_signup_offer', 'camp_signup_more_time',
        'camp_signup_take_back', 'camp_signup_take_off', 'camp_signup_move',
      ] },
      { text: 'A sign-up added by hand, or its link sent again', actions: ['camp_signup_add', 'camp_signup_send_link'] },
      { text: 'A session cancelled or put back', actions: ['camp_session_cancel', 'camp_session_put_back'] },
      { text: 'A payment marked received or undone, or a reminder sent to families still owing', actions: ['camp_payment_received', 'camp_payment_undone', 'camp_rest_reminder_sent'] },
      { text: 'A refund, a request to withdraw answered, or a refund marked sent', actions: [
        'camp_refund', 'camp_withdraw_yes', 'camp_withdraw_no', 'camp_refund_marked',
      ] },
      { text: 'A child’s health answers or a guardian’s phone number opened', actions: ['camp_health_opened', 'camp_guardian_phone_opened'] },
      { text: 'A guardian’s written photo answer recorded', actions: ['camp_photo_recorded'] },
      { text: 'A question’s answers made readable by instructors, or no longer', actions: ['camp_question_instructor_set'] },
    ],
  },
  {
    title: 'Club settings',
    lines: [
      { text: 'The privacy policy link changed', actions: ['privacy_policy_link_changed'] },
      { text: 'GST/HST registration changed', actions: ['gst_hst_registration_changed'] },
      { text: 'Booking club time the club hasn’t given, switched on or off', actions: ['club_time_open_on', 'club_time_open_off'] },
    ],
  },
];
