import { roleLabel, MEMBER_PROGRAMS } from './member-access';
import type { Capability } from './roles';
import { volunteerJobOf, type VolunteerJob } from './volunteer-jobs';
import { HELPING_WITH } from './volunteer-words';
import { joinWithAnd } from './utils';
import { CLEAR_DETAILS_WORDS } from './registration-words';
import { STAFF_WORDS } from './club-camp-staff-words';
import { money } from './club-event-price';
import { inviteChoice } from './invite-choices';

/**
 * THE BOARD'S HISTORY, AS SENTENCES (Club Tier Stage 1, specimen 11): "Invited as Admin",
 * "Role changed: Staff → Admin", "Access changed: Families turned on". Client-safe; the audit route
 * writes the sentence, the screen shows it.
 *
 * The log records what it records today — member changes, nothing wider (specimen 11: no filters,
 * no search, no logins, money or settings; widening what it logs is a separate decision). One widening
 * was ruled: the two-step switches (Board Ready, owner 2026-11-10), because they decide who may sign in. A second:
 * a team's pay link emailed, replaced or stopped (Board Ready P8c, owner 2026-11-19). A third: the club's privacy-policy
 * link added, changed or removed (Board Ready 4.P, owner 2026-11-21).
 */

/** The member changes the board's log shows (the route's `?scope=members`). */
export const MEMBER_AUDIT_ACTIONS = [
  'member_invited',
  'member_removed',
  'role_changed',
  'capabilities_changed',
  'member_suspended',
  'member_reinstated',
  'rep_group_scope_changed',
  // Two-step sign-in (Board Ready, Part 3; owner ruling 2026-11-10: every switch change is a club audit line).
  'two_step_reset',
  'two_step_requirement_on',
  'two_step_requirement_off',
] as const;

/**
 * A team's pay link emailed, replaced or stopped (Board Ready leftover 8 writes them; owner ruling 2026-11-19, P8c:
 * "Owner only, as recommended" — they show on the owner's log, who reads it is unchanged). Not member changes, so a
 * list of their own; the log shows both in ONE list (specimen 11: no filters). Their "To" is the team and its
 * tournament, named by the route at read time (the row holds only ids, never an address).
 */
export const PAY_LINK_AUDIT_ACTIONS = ['pay_link_emailed', 'pay_link_replaced', 'pay_link_stopped'] as const;

/**
 * A tournament team's personal details cleared (Online payments Stage 3 Session B2, P2): the same ids-only payload as a
 * pay-link row ({ tournamentId, teamId }) and the same "To" ({team}, {tournament}), never a cleared value or a count.
 */
export const TEAM_DETAILS_CLEARED_ACTION = 'team_details_cleared';

/** Every row whose "To" is a tournament team and its tournament (the route names them from the payload's two ids). */
export const TOURNAMENT_TEAM_AUDIT_ACTIONS = [...PAY_LINK_AUDIT_ACTIONS, TEAM_DETAILS_CLEARED_ACTION] as const;

/**
 * A family's file opened by the club, and the one export that carries health answers (Board Ready Stage 4 Part 3,
 * rulings 6 and 13). The row holds ids only — the registration and the file's id, or the season — never a file's name or
 * an answer; the route names the child and the season at read time, inside this organization.
 */
export const FILE_OPENED_ACTION = 'club_form_file_opened';
export const HEALTH_EXPORT_ACTION = 'club_form_health_exported';
export const FORM_AUDIT_ACTIONS = [FILE_OPENED_ACTION, HEALTH_EXPORT_ACTION] as const;

export const isFormAuditAction = (action: string): boolean =>
  (FORM_AUDIT_ACTIONS as readonly string[]).includes(action);

/**
 * PEOPLE (Board Ready Stage 3): the people who help run the club, and their documents. Every row holds IDS ONLY (the person's
 * id as the target, the document's id in the payload), never a person's name, a document's name, a file's name or its content
 * (/legal B4); the route names the person at read time, inside this organization, and "Deleted person" once they are gone.
 * Opening a file is written BEFORE its link is made. "Opened", never "viewed": a link lasts an hour and can be passed on.
 * Session 1's join answers are here too: they were written and never listed.
 */
export const PEOPLE_FILE_OPENED_ACTION = 'people_file_opened';
/** Session 3: "Send {name} reminders" switched (`{ on }`), and "Email everyone who needs a document" sent (`{ sendId, count,
 *  reached, failed }`; the send's own record, in Communications, holds who). */
export const PEOPLE_REMINDERS_SET_ACTION = 'people_reminders_set';
export const PEOPLE_EMAILED_ACTION = 'people_emailed';
/** "Under 18" turned on or off for a person (`{ under18 }`): it moves their address between their own and a parent's. */
export const PEOPLE_UNDER_18_SET_ACTION = 'people_under_18_set';
export const PEOPLE_AUDIT_ACTIONS = [
  PEOPLE_FILE_OPENED_ACTION, 'people_file_added', 'people_file_deleted', 'people_deleted', 'people_exported',
  'people_joined', 'people_join_undone', 'people_not_same', PEOPLE_REMINDERS_SET_ACTION, PEOPLE_EMAILED_ACTION, PEOPLE_UNDER_18_SET_ACTION,
] as const;
export const isPeopleAuditAction = (action: string): boolean =>
  (PEOPLE_AUDIT_ACTIONS as readonly string[]).includes(action);

/**
 * A camp's instructors and helpers (Board Ready Stage 7 Session 5, C12c, C24): a health answer opened (`{ eventId, signupRef,
 * sessionId, session, as }`, the lasting record of who read it: never a child's name or an answer), a guardian's phone shown
 * (`{ eventId, sessionId, staffId }`), a person put on or taken off a camp (`{ eventId, staffId, kind }`). The target is the
 * camp, never a person. The constants are the writers' own (lib/club-camp-*-server.ts and mig 671's function).
 */
/** "An instructor may see this answer" turned on or off on a camp question (owner 2026-12-22): `{ eventId, questionId,
 *  question, on, answers }`, the question's label as it was and how many answers it held then. Written by
 *  lib/club-form-editor.ts `patchQuestion`, only for a camp's form, only when the switch changes. */
export const CAMP_QUESTION_INSTRUCTOR_ACTION = 'camp_question_instructor_set';
export const CAMP_STAFF_AUDIT_ACTIONS = ['camp_health_opened', 'camp_guardian_phone_opened', 'camp_staff_added', 'camp_staff_removed', CAMP_QUESTION_INSTRUCTOR_ACTION, 'camp_staff_sessions_changed'] as const;
/**
 * Sessions 3 and 4's camp lines (second half, 2026-12-23: written since 2026-12-19 and never listed). The writers'
 * payloads hold ids only (`{ eventId, row | signup, session?, cents?, method?, ... }`): the "To" is the camp, and no sentence
 * names a child or a family. Written in lib/club-camp-admin-server.ts, -money-server.ts and -refund-server.ts.
 */
export const CAMP_SIGNUP_AUDIT_ACTIONS = [
  'camp_signup_approve', 'camp_signup_decline', 'camp_signup_decline_all', 'camp_photo_recorded', 'camp_signup_waitlist', 'camp_signup_offer', 'camp_signup_more_time', 'camp_signup_take_back', 'camp_signup_take_off',
  'camp_signup_move', 'camp_signup_add', 'camp_signup_send_link', 'camp_session_cancel', 'camp_session_put_back',
  'camp_payment_received', 'camp_payment_undone', 'camp_withdraw_yes', 'camp_refund', 'camp_withdraw_no', 'camp_refund_marked',
  // C21 (lib/club-camp-reminder-server.ts): `{ eventId, families, failed }`.
  'camp_rest_reminder_sent',
] as const;
export const CAMP_AUDIT_ACTIONS = [...CAMP_STAFF_AUDIT_ACTIONS, ...CAMP_SIGNUP_AUDIT_ACTIONS] as const;
/** Any camp line (staff, sign-ups, money): the target is the camp, never a person. */
export const isCampAuditAction = (action: string): boolean =>
  (CAMP_AUDIT_ACTIONS as readonly string[]).includes(action);
/** The "To" of a camp line: the camp, and for a health opening its session and the sign-up's reference (no child). */
export function campStaffAuditTarget(action: string, payload: Record<string, unknown> | null, campName: string | null): string {
  const camp = campName ?? 'Deleted event';
  if (action === CAMP_QUESTION_INSTRUCTOR_ACTION) {
    const answers = typeof payload?.answers === 'number' ? payload.answers : 0;
    return [camp, asText(payload?.question), answers > 0 ? STAFF_WORDS.audit.answersGiven(answers) : null].filter(Boolean).join(', ');
  }
  if (action !== 'camp_health_opened') return camp;
  return [camp, asText(payload?.session), asText(payload?.signupRef) ? `sign-up ${asText(payload?.signupRef)}` : null].filter(Boolean).join(', ');
}

/**
 * The club's privacy-policy link added, changed or removed (Board Ready 4.P; owner ruling 2026-11-21, "Show it on the
 * log"): it decides what families are told at sign-up. The row holds `{ change }` only, never the address; no target.
 */
export const PRIVACY_LINK_AUDIT_ACTION = 'privacy_policy_link_changed';

/** Walk §603 call 2 (owner 2026-11-30): a GST/HST registration change is on the owner's log, from either door that changes the
 *  one fact (Settings › GST/HST, and Sponsorships' Invoice details). `{ change }` only — registered, unregistered or changed (the
 *  number or the day it took effect); never the number itself. */
export const GST_HST_AUDIT_ACTION = 'gst_hst_registration_changed';

/** Scheduling simplicity pass, Session A (mig 613): the club's switch for booking club time it hasn't given, from Settings.
 *  No payload. (`club_time_pointer_shown`, the one-time note's bookkeeping, is not on the log.) */
export const CLUB_TIME_AUDIT_ACTIONS = ['club_time_open_on', 'club_time_open_off'] as const;

/**
 * Team Structure Stage 1, walk §623 call 4 (owner 2026-12-04, "add now"): the club's levels, age groups and labels —
 * they decide how every team is named and which age group it is read into. The routes already wrote these rows; this lists
 * them. `target_id` holds the level, age group or label's own id (never a person), so the route names a row by what it was
 * about (`teamStructureAuditTarget`) and never looks that id up as a user.
 */
export const TEAM_STRUCTURE_AUDIT_ACTIONS = [
  'rep_level_created', 'rep_level_changed', 'rep_level_deleted', 'rep_levels_reordered',
  'rep_age_group_created', 'rep_age_group_changed', 'rep_age_group_deleted', 'rep_age_groups_checked',
  'rep_label_created', 'rep_label_renamed', 'rep_label_deleted', 'rep_labels_reordered',
] as const;

export const isTeamStructureAuditAction = (action: string): boolean =>
  (TEAM_STRUCTURE_AUDIT_ACTIONS as readonly string[]).includes(action);

/** The "To" column for a team-structure row: which of the three lists it changed. */
export function teamStructureAuditTarget(action: string): string {
  if (action.startsWith('rep_level')) return 'Levels';
  if (action.startsWith('rep_age_group')) return 'Age groups';
  return 'Labels';
}

/**
 * Team Structure Stage 2a, ruling z (owner 2026-12-04): EVERY club-side change to a team, by anyone — the owner, an admin,
 * or someone who runs the team's level. Written by `auditClubTeam` (lib/club-team-audit.ts). `target_id` is the TEAM's id
 * (never a person), and the payload's `team` is its name at the time, which is the row's "To" (`clubTeamAuditTarget`).
 */
export const CLUB_TEAM_AUDIT_ACTIONS = [
  'club_team_added', 'club_team_details_changed', 'club_team_archived', 'club_team_restored',
  'club_team_season_started', 'club_team_season_changed', 'club_team_season_closed', 'club_team_season_reopened',
  'club_team_coach_invited', 'club_team_coach_removed', 'club_team_invite_resent', 'club_team_invite_withdrawn',
  'club_team_assistant_approved', 'club_team_assistant_declined',
  'club_team_tryout_added', 'club_team_tryout_changed', 'club_team_tryout_contact_changed',
  'club_team_document_added', 'club_team_document_removed',
  'club_team_template_added', 'club_team_template_changed', 'club_team_template_removed',
  // Club Website Stage 8 follow-ups B (/legal flag, 2026-12-08): a tournament entry linked to the team, or unlinked. A link opens
  // the entry (its coach's name and email, a roster with birth dates) to the team's staff, so who made it is kept.
  'club_team_tournament_linked', 'club_team_tournament_unlinked',
] as const;
export type ClubTeamAuditAction = typeof CLUB_TEAM_AUDIT_ACTIONS[number];

export const isClubTeamAuditAction = (action: string): boolean =>
  (CLUB_TEAM_AUDIT_ACTIONS as readonly string[]).includes(action);

/** The "To" column for a club team row: the team, by the name it had; a club-wide template names no team. */
export function clubTeamAuditTarget(payload: Record<string, unknown> | null): string {
  return asText(payload?.team) ?? 'Every team';
}

/** Everything the owner's log lists (the route's `?scope=members`): the member changes, the pay-link and the form actions,
 *  the club's privacy link, its GST/HST registration, its levels, age groups and labels, and every club-side team change. */
export const AUDIT_LOG_ACTIONS = [...MEMBER_AUDIT_ACTIONS, ...PAY_LINK_AUDIT_ACTIONS, ...FORM_AUDIT_ACTIONS, PRIVACY_LINK_AUDIT_ACTION, GST_HST_AUDIT_ACTION, ...CLUB_TIME_AUDIT_ACTIONS, ...TEAM_STRUCTURE_AUDIT_ACTIONS, ...CLUB_TEAM_AUDIT_ACTIONS, ...PEOPLE_AUDIT_ACTIONS, TEAM_DETAILS_CLEARED_ACTION, ...CAMP_AUDIT_ACTIONS] as const;

const asText = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const CS = STAFF_WORDS.audit.signup;
/** A camp line's amount, "$40.00"; null when the payload has none (or nothing back). */
const centsOf = (v: unknown): string | null => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? money(v) : null);
const asAge = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const agesText = (young: number | null, old: number | null): string | null =>
  young === null || old === null ? null : young === old ? `age ${young}` : `ages ${young}–${old}`;
const quoted = (name: string | null): string => (name ? ` ${name}` : '');

/** An age group's change in words: its name, its ages, or both. */
function ageGroupChange(p: Record<string, unknown>): string {
  const b = (p.before ?? {}) as Record<string, unknown>;
  const a = (p.after ?? {}) as Record<string, unknown>;
  const bn = asText(b.name);
  const an = asText(a.name);
  const parts: string[] = [];
  if (bn && an && bn !== an) parts.push(`renamed ${bn} → ${an}`);
  const bAges = agesText(asAge(b.youngestAge), asAge(b.oldestAge));
  const aAges = agesText(asAge(a.youngestAge), asAge(a.oldestAge));
  if (bAges && aAges && bAges !== aAges) parts.push(`${an ?? bn ?? 'age group'}: ${bAges} → ${aAges}`);
  return parts.length ? `Age group ${parts.join('; ')}` : `Age group${quoted(an ?? bn)} changed`;
}

const orderText = (v: unknown): string => (Array.isArray(v) ? v.filter(x => typeof x === 'string').join(', ') : '');

/** A team's details, in the order Team details lists them (the payload's `changed` keys). */
const TEAM_DETAIL_WORDS: Record<string, string> = {
  name: 'name', level: 'level', label: 'label', sport: 'sport', description: 'description', colour: 'colour',
};
const listText = joinWithAnd;

/** A season's own changes (program-years PATCH), in words. */
const SEASON_CHANGE_WORDS: Record<string, string> = {
  name: 'name', teamNameThatSeason: 'team name that season', birthYears: 'birth years', tryoutsOpen: 'tryouts open or closed', tryoutBlurb: 'tryout description',
};

/** A tryout sign-up's new status, as Tryouts shows it. */
const TRYOUT_STATUS_WORDS: Record<string, string> = {
  offered: 'offered a place', waitlisted: 'waitlisted', declined: 'declined', withdrawn: 'withdrawn',
  accepted: 'accepted onto the roster',
};

function clubTeamSentence(action: string, p: Record<string, unknown>): string | null {
  const season = asText(p.season);
  const changed = Array.isArray(p.changed) ? p.changed.filter((x): x is string => typeof x === 'string') : [];
  switch (action) {
    case 'club_team_added': return 'Added the team';
    case 'club_team_details_changed': {
      const from = asText(p.renamedFrom);
      const to = asText(p.team);
      const others = changed.filter(c => c !== 'name').map(c => TEAM_DETAIL_WORDS[c] ?? c);
      const renamed = from && to && from !== to
        ? `Renamed the team ${from} → ${to}${p.fixedPast === true ? `, and the past seasons that showed ${from}` : ''}` : null;
      if (renamed && others.length) return `${renamed}; changed its ${listText(others)}`;
      if (renamed) return renamed;
      return others.length ? `Changed the team’s ${listText(others)}` : 'Changed the team’s details';
    }
    case 'club_team_archived': return 'Archived the team';
    case 'club_team_restored': return 'Brought the team back';
    case 'club_team_season_started': return season ? `Started the ${season}` : 'Started a season';
    case 'club_team_season_changed': {
      const words = changed.map(c => SEASON_CHANGE_WORDS[c] ?? c);
      return `Changed the ${season ?? 'season'}${words.length ? `: ${listText(words)}` : ''}`;
    }
    case 'club_team_season_closed': return season ? `Closed the ${season}` : 'Closed the season';
    case 'club_team_season_reopened': return season ? `Reopened the ${season}` : 'Reopened a season';
    case 'club_team_coach_invited':
      return p.coachRole === 'head_coach' ? 'Invited a head coach' : 'Invited an assistant coach';
    case 'club_team_coach_removed': {
      const coach = asText(p.coach);
      return coach ? `Removed ${coach} as a coach` : 'Removed a coach';
    }
    case 'club_team_invite_resent': return 'Sent a coach’s invitation again';
    case 'club_team_invite_withdrawn': return 'Cancelled a coach’s invitation';
    case 'club_team_assistant_approved': return 'Approved an assistant coach';
    case 'club_team_assistant_declined': return 'Declined an assistant coach';
    case 'club_team_tryout_added': return 'Added a tryout sign-up';
    case 'club_team_tryout_changed': {
      const status = typeof p.status === 'string' ? TRYOUT_STATUS_WORDS[p.status] : undefined;
      return status ? `Tryout sign-up ${status}` : 'Changed a tryout sign-up’s notes';
    }
    case 'club_team_tryout_contact_changed':
      return p.change === 'restored' ? 'Tryout contact set back to the coach’s' : 'Tryout contact set to the club’s address';
    case 'club_team_document_added': return 'Added a player’s document';
    case 'club_team_document_removed': return 'Removed a player’s document';
    case 'club_team_template_added': return `Added the document template${quoted(asText(p.template))}`;
    case 'club_team_template_changed': return `Changed the document template${quoted(asText(p.template))}`;
    case 'club_team_template_removed': return `Removed the document template${quoted(asText(p.template))}`;
    case 'club_team_tournament_linked':
    case 'club_team_tournament_unlinked': {
      const tournament = asText(p.tournament);
      const entry = asText(p.entry);
      const what = `${tournament ? `${tournament} ` : ''}entry${quoted(entry)}`;
      const done = action === 'club_team_tournament_linked' ? `Linked the ${what} to the team` : `Unlinked the ${what} from the team`;
      return p.afterFinish === true ? `${done}, after the tournament finished` : done;
    }
    default: return null;
  }
}

export const isPayLinkAuditAction = (action: string): boolean =>
  (PAY_LINK_AUDIT_ACTIONS as readonly string[]).includes(action);

export const isTournamentTeamAuditAction = (action: string): boolean =>
  (TOURNAMENT_TEAM_AUDIT_ACTIONS as readonly string[]).includes(action);

/** A pay-link email that went while a stop or replace landed (`linkWorks: false`): its link never worked. */
const DEAD_ON_ARRIVAL = '(stopped at the same moment, so it doesn’t work)';

const PROGRAM_LABEL: Partial<Record<string, string>> = Object.fromEntries(
  MEMBER_PROGRAMS.map(p => [p.module, p.label]),
);
// The one non-tournament power Manage offers (it folds under Members) — named, never lumped in with
// "tournament controls" (/review 2026-09-26).
PROGRAM_LABEL.manage_members = 'Managing members';
// Club seats Stage 3 (owner 2026-12-21): two more non-tournament keys Manage sets, named as Manage names them, so the owner's
// Audit log never files them under "tournament controls" (the walk trace found it did).
PROGRAM_LABEL.people_files = 'Open saved files';
PROGRAM_LABEL.runs_every_level = 'Run the teams at every level';

type Overrides = Record<string, boolean> | null | undefined;

/**
 * What an override change DID, program by program: "Families turned on", "Accounting turned off",
 * "Rep Teams back to the role's default". The tournament fine-grained controls are one phrase —
 * they fold under Tournaments on the screen, and the log follows the screen. `boardWord`: what this organization calls the
 * switch over its board (`membersLabel`).
 */
export function describeOverrideChange(before: Overrides, after: Overrides, boardWord = 'Members'): string[] {
  const b = before ?? {};
  const a = after ?? {};
  const keys = [...new Set([...Object.keys(b), ...Object.keys(a)])];
  const phrases: string[] = [];
  let tournamentControls = false;
  // Programs in the Members screen's order, then anything else.
  const order = (k: string) => {
    const i = MEMBER_PROGRAMS.findIndex(p => p.module === k);
    return i === -1 ? 99 : i;
  };
  for (const key of keys.sort((x, y) => order(x) - order(y))) {
    if (b[key] === a[key]) continue;
    const label = key === 'module_members' ? boardWord : PROGRAM_LABEL[key as Capability];
    if (!label) { tournamentControls = true; continue; }
    if (a[key] === true) phrases.push(`${label} turned on`);
    else if (a[key] === false) phrases.push(`${label} turned off`);
    else phrases.push(`${label} back to the role’s default`);
  }
  if (tournamentControls) phrases.push('tournament controls changed');
  return phrases;
}

/** The two keys a volunteer's job is made of (lib/volunteer-jobs.ts) — the log has no other name for them. */
const VOLUNTEER_JOB_KEYS = new Set(['submit_scores', 'check_in_teams']);

const isVolunteerJob = (v: unknown): v is VolunteerJob =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(HELPING_WITH.option, v);

/**
 * A volunteer's job change in the words Manage used to make it — "Helping with: Both → The gate" — or
 * null when it isn't one: the member is not a volunteer (`role`, written since 2026-10-08), or the change
 * touched more than the two job keys. Without this the two keys have no program label and read as
 * "tournament controls changed", which is not what the organizer did.
 */
function volunteerJobChange(p: Record<string, unknown>): string | null {
  if (p.role !== 'official') return null;
  const b = (p.before as Overrides) ?? {};
  const a = (p.after as Overrides) ?? {};
  const changed = [...new Set([...Object.keys(b), ...Object.keys(a)])].filter(k => b[k] !== a[k]);
  if (changed.length === 0 || changed.some(k => !VOLUNTEER_JOB_KEYS.has(k))) return null;
  const from = volunteerJobOf(b);
  const to = volunteerJobOf(a);
  if (!from || !to || from === to) return null;
  return `${HELPING_WITH.label}: ${HELPING_WITH.option[from]} → ${HELPING_WITH.option[to]}`;
}

export function auditChangeSentence(action: string, payload: Record<string, unknown> | null, boardWord?: string): string {
  const p = payload ?? {};
  switch (action) {
    case 'member_invited':
      if (typeof p.role !== 'string') return 'Invited';
      // A volunteer's invite carries the job chosen under Helping with (`purpose`, officials only).
      // Club seats Stage 3 (3B): an invite by one of the four new choices says it, and the level for a level head ("Invited
      // as Staff — Head of a level: Senior"). A choice named as its role says nothing more.
      {
        const choice = inviteChoice(p.choice);
        if (choice && choice.name !== roleLabel(p.role) && !isVolunteerJob(p.purpose)) {
          const level = typeof p.levelName === 'string' && p.levelName.trim() ? `: ${p.levelName.trim()}` : '';
          return `Invited as ${roleLabel(p.role)} — ${choice.name}${level}`;
        }
      }
      return isVolunteerJob(p.purpose)
        ? `Invited as ${roleLabel(p.role)} — ${HELPING_WITH.label}: ${HELPING_WITH.option[p.purpose]}`
        : `Invited as ${roleLabel(p.role)}`;
    case 'member_removed':
      // A withdrawn invitation (trust close-out 13 and P2b) is not a removal: the person never held the role. One the
      // nightly sweep removed after it ran out (P2c) was withdrawn by nobody, and says so.
      if (p.pendingInvite === true) return p.lapsed === true ? 'Invitation removed after it ran out' : 'Invitation cancelled';
      // Club seats Stage 3C: an owner who stepped down and chose Leave the club (written before the change, by them).
      if (p.steppedDown === true) return 'Stepped down as owner and left the club';
      return 'Removed';
    case 'role_changed':
      // An owner made an admin a co-owner (Close my account, Stage 3 A): nobody was demoted, so it says what was done.
      if (p.coOwner === true) return 'Made a co-owner';
      // Club seats Stage 3C: Step down as owner, and the rare put-back when another owner stepped down at the same moment.
      if (p.steppedDown === true) return p.leaveUnfinished === true
        ? 'Stepped down as owner: now an Admin (leaving the club didn’t finish)'
        : 'Stepped down as owner: now an Admin';
      if (p.stepDownPutBack === true) return p.notCounted === true
        ? 'Step-down put back: the club’s owners couldn’t be counted'
        : 'Step-down put back: another owner stepped down at the same moment';
      if (p.stepDownNotDone === true) return 'Step-down didn’t happen: nothing changed';
      return typeof p.before === 'string' && typeof p.after === 'string'
        ? `Role changed: ${roleLabel(p.before)} → ${roleLabel(p.after)}`
        : 'Role changed';
    case 'capabilities_changed': {
      const job = volunteerJobChange(p);
      if (job) return job;
      const phrases = describeOverrideChange(p.before as Overrides, p.after as Overrides, boardWord);
      if (phrases.length === 0) return 'Access changed';
      const first = phrases[0].charAt(0).toUpperCase() + phrases[0].slice(1);
      return `Access changed: ${[first, ...phrases.slice(1)].join(', ')}`;
    }
    case 'member_suspended':
      return 'Suspended';
    case 'member_reinstated':
      return 'Reinstated';
    case 'rep_group_scope_changed': {
      // Team Structure Stage 2a: the levels by name and the Run choice, when the row carries them (rows before it don't).
      const levels = Array.isArray(p.levels) ? p.levels.filter((x): x is string => typeof x === 'string') : null;
      if (!levels) return 'Levels limit changed';
      if (levels.length === 0) return 'No longer limited to some levels';
      return `Limited to ${listText(levels)}, ${p.runs === true ? 'runs the teams' : 'looks only'}`;
    }
    case 'two_step_reset':
      return 'Reset two-step sign-in';
    case 'two_step_requirement_on':
      return p.which === 'coaches' ? 'Two-step sign-in required for coaches' : 'Two-step sign-in required for the board';
    case 'two_step_requirement_off':
      return p.which === 'coaches' ? 'Two-step sign-in no longer required for coaches' : 'Two-step sign-in no longer required for the board';
    case 'pay_link_emailed':
      return p.linkWorks === false ? `Emailed the pay link ${DEAD_ON_ARRIVAL}` : 'Emailed the pay link';
    case 'pay_link_replaced':
      return p.linkWorks === false ? `Sent a new pay link ${DEAD_ON_ARRIVAL}` : 'Sent a new pay link (the old one stopped)';
    case 'pay_link_stopped':
      // `asked: 'send'` = a "Send a new link" whose new link did not go: recorded as what it was.
      return p.asked === 'send' ? 'Stopped the pay link (the new one didn’t go out)' : 'Stopped the pay link';
    case TEAM_DETAILS_CLEARED_ACTION:
      return CLEAR_DETAILS_WORDS.auditSentence;
    case FILE_OPENED_ACTION:
      return 'Opened a file a family attached';
    case PEOPLE_FILE_OPENED_ACTION:
      return 'Opened a document file';
    case 'people_file_added':
      return 'Saved a document file';
    case 'people_file_deleted':
      return p.by === 'clock' ? 'A document file was deleted when its time ran out' : 'Deleted a document file';
    case 'people_deleted':
      return 'Deleted a person and their files';
    case 'people_exported':
      return p.person ? 'Exported what the club holds about a person' : 'Exported who is missing a document';
    case 'people_joined':
      return 'Joined two people as one';
    case 'people_join_undone':
      return 'Undid a join';
    case 'people_not_same':
      return 'Said two people are not the same person';
    case PEOPLE_REMINDERS_SET_ACTION:
      return p.on === false ? 'Turned a person’s document reminders off' : 'Turned a person’s document reminders on';
    case PEOPLE_EMAILED_ACTION:
      return 'Emailed people about their documents';
    case PEOPLE_UNDER_18_SET_ACTION:
      return p.under18 === false ? 'Took “Under 18” off a person' : 'Marked a person as under 18';
    case 'camp_health_opened':
      return p.as === 'club' ? STAFF_WORDS.audit.healthOpenedClub : STAFF_WORDS.audit.healthOpened;
    case 'camp_guardian_phone_opened':
      return STAFF_WORDS.audit.phoneOpened;
    case 'camp_staff_added':
      return STAFF_WORDS.audit.staffAdded(p.kind === 'helper' ? 'helper' : 'instructor');
    case 'camp_staff_removed':
      return STAFF_WORDS.audit.staffRemoved(p.kind === 'helper' ? 'helper' : 'instructor');
    case CAMP_QUESTION_INSTRUCTOR_ACTION:
      return p.on === false ? STAFF_WORDS.audit.instructorOff : STAFF_WORDS.audit.instructorOn;
    case 'camp_staff_sessions_changed':
      return STAFF_WORDS.audit.staffSessions(p.kind === 'helper' ? 'helper' : 'instructor');
    case 'camp_signup_approve': return CS.approve;
    case 'camp_signup_decline': return CS.decline;
    case 'camp_signup_decline_all': return CS.declineAll;
    case 'camp_photo_recorded': return CS.photo(p.answer === 'yes');
    case 'camp_signup_waitlist': return CS.waitlist;
    case 'camp_signup_offer': return CS.offer;
    case 'camp_signup_more_time': return CS.more_time;
    case 'camp_signup_take_back': return CS.take_back;
    case 'camp_signup_take_off': return CS.take_off;
    case 'camp_signup_move': return CS.move;
    case 'camp_signup_add': return CS.add;
    case 'camp_signup_send_link': return CS.sendLink;
    case 'camp_session_cancel': return CS.sessionCancel;
    case 'camp_session_put_back': return CS.sessionPutBack;
    case 'camp_payment_received': return CS.received(centsOf(p.cents));
    case 'camp_payment_undone': return CS.undone;
    case 'camp_withdraw_yes': return CS.withdrawYes(centsOf(p.cents));
    case 'camp_refund': return p.keptCents ? CS.kept(centsOf(p.keptCents)) : CS.refund(centsOf(p.cents));
    case 'camp_withdraw_no': return CS.withdrawNo;
    case 'camp_refund_marked': return CS.refundMarked;
    case 'camp_rest_reminder_sent': return CS.restReminder(Number(p.families) || 0);
    case HEALTH_EXPORT_ACTION:
      // Board Ready Stage 5 Part 3 Session 3B: the same log line for an event's sign-ups (`{ eventId }`).
      return p.eventId ? 'Exported an event’s sign-ups with health answers' : 'Exported registrations with health answers';
    case PRIVACY_LINK_AUDIT_ACTION:
      return p.change === 'removed' ? 'Privacy policy link removed'
        : p.change === 'added' ? 'Privacy policy link added' : 'Privacy policy link changed';
    case GST_HST_AUDIT_ACTION:
      return p.change === 'registered' ? 'Registered for GST/HST'
        : p.change === 'unregistered' ? 'No longer registered for GST/HST' : 'GST/HST registration changed';
    case 'club_time_open_on':
      return 'Let coaches and house league book club time not given to them';
    case 'club_time_open_off':
      return 'Stopped coaches and house league from booking club time not given to them';
    case 'rep_level_created':
      return `Added level${quoted(asText(p.name))}`;
    case 'rep_level_changed': {
      const before = p.before as Record<string, unknown> | null;
      const after = p.after as Record<string, unknown> | null;
      const bn = asText(before?.name);
      const an = asText(after?.name);
      if (bn && an && bn !== an) return `Renamed level ${bn} → ${an}`;
      // Same name, different place in the order: say so rather than "changed".
      if (before?.displayOrder !== after?.displayOrder && before && after) return `Moved level${quoted(an ?? bn)} in the order`;
      return `Level${quoted(an ?? bn)} changed`;
    }
    case 'rep_level_deleted':
      return `Deleted level${quoted(asText(p.name))}`;
    case 'rep_levels_reordered': {
      const order = orderText(p.order);
      return order ? `Levels reordered: ${order}` : 'Levels reordered';
    }
    case 'rep_age_group_created': {
      const ages = agesText(asAge(p.youngestAge), asAge(p.oldestAge));
      return `Added age group${quoted(asText(p.name))}${ages ? ` (${ages})` : ''}`;
    }
    case 'rep_age_group_changed':
      return ageGroupChange(p);
    case 'rep_age_group_deleted': {
      const ages = agesText(asAge(p.youngestAge), asAge(p.oldestAge));
      return `Deleted age group${quoted(asText(p.name))}${ages ? ` (${ages})` : ''}`;
    }
    case 'rep_age_groups_checked': {
      const n = Array.isArray(p.ageGroups) ? p.ageGroups.length : null;
      return n === null ? 'Checked the club’s age groups' : `Checked the club’s age groups (${n})`;
    }
    case 'rep_label_created':
      return `Added label${quoted(asText(p.name))}`;
    case 'rep_label_renamed': {
      const from = asText(p.from);
      const to = asText(p.to);
      return from && to ? `Renamed label ${from} → ${to}` : 'Label renamed';
    }
    case 'rep_label_deleted':
      return `Deleted label${quoted(asText(p.name))}`;
    case 'rep_labels_reordered': {
      const order = orderText(p.order);
      return order ? `Labels reordered: ${order}` : 'Labels reordered';
    }
    default:
      return clubTeamSentence(action, p) ?? action;
  }
}
