import 'server-only';
/**
 * A TEAM'S LIST FOR A CLUB EVENT — the reads and writes (Board Ready Stage 5 Part 5, Session 2: the club's own teams, a free
 * event; mig 625). Server only: supabaseAdmin bypasses row security, so every query is scoped by the caller's proved org.
 *
 * Rulings (BOARD_READY_PLAN.md Stage 5, 34-49 and 50-66, all A; drawing BOARD_READY_STAGE5_P5_DRAWINGS.html tabs 2, 3, 6, 9):
 *   · 51 — the rep teams the event is listed on ("Also on these schedules") ARE the teams it is offered to, while teams sign up.
 *     House league seasons are listed, never offered. A team taken off the listing keeps a list it already sent (read only).
 *   · 35 — one notice per offered team to its head coaches, the first time it is offered (when the club finishes editing:
 *     the window saves as you go, so the window says when it's done); Remind the coach sends it again, once a day at most.
 *   · 36, 40 — the list: roster players (child), each player's family contact and the team's staff (adult), anyone by name (an
 *     adult by full name; a child by first name and last initial, /legal S9). The event's pick-one per-person questions as an
 *     optional chip; NO health question ever. A family contact shows only to staff who see it on the roster (/legal S13), and the
 *     saved row keeps the name and "adult", never the child.
 *   · 37, 54 — any staff with the roster builds; only a head coach sends, answers "not coming", or changes a SENT list.
 *   · 41, 57 — a team list is a sign-up row; the club reads it once sent (never a saved draft's names); the both-lists warning
 *     matches by name only and never merges.
 *   · 63 — team lists ride the event's 90-day clean-up (mig 569's sweep removes every sign-up of the event, drafts included).
 * Session 2 was free events only. Session 3 part 1 (mig 628, rulings 38, 47, 55): a PRICED event takes team lists too, and the
 * head coach's SEND makes the team's bill inside the database call (counts by kind, the event's prices, the tax of that day, the
 * club's refund words). This file only hands the call what the database cannot know (the tax rate, whether the event's own
 * refund words apply). Showing and paying the bill is part 2.
 * Part 3 (mig 638, rulings 76-81): a SENT list on a priced event changes as a DRAFT (any staff with the roster ticks; the ticks
 * wait), then a head coach's Send the changes: adds reissue the bill (version n+1, the same due day), take-offs ASK the club
 * (one open request; the names stay on the list and the bill until it answers). The club answers yes (the bill is lowered: a
 * credit note on a taxable bill, money held above it goes on Refund by hand) or no; its Remove a name lowers the bill the same
 * way. The team's head coach and money people get one email for each answer (ruling 80).
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { isUuid } from './utils';
import { teamsSignUp, emailWhen, eventWhenStamp, type ClubEvent } from './club-events';
import { paidPlaceArgs, readClubPaidFacts } from './club-event-money-server';
import { isPriced, listTotal, money, unitPrices } from './club-event-price';
import { readRefundWords } from './refund-words-server';
import { tournamentToday } from './timezone';
import { readTeamBills } from './club-event-team-bill-server';
import { paidEventsOpen } from './paid-events-open';
import { refundSourceShows } from './refund-words';
import { TEAM_BILL_WORDS as BW } from './club-event-team-bill-words';
import type { EntitlementOrg } from './module-entitlements';
import { readClubEvent, readClubEvents, readEventListings, readEventMoves } from './club-events-server';
import { movesAfterSend, teamMovePromised, type EventMove } from './club-event-move';
import { readClubTeams } from './club-schedule-server';
import { readEventSignupForm } from './club-event-signup-server';
import { familyActsUntil, signupByDay, signupClosesAt } from './club-event-signup';
import { isTeamMoneyMember, listActiveHeadCoachesForTeams, listActiveStaffForTeams, resolveMembershipCapabilities } from './coach-membership';
import { eventNoticeHref, eventTeamMoneyPeople } from './money-notice-people';
import { moneySectionHref } from './coach-money-links';
import { teamNoteForEmail } from './club-event-receipt-server';
import { staffKindWord, type CoachCapabilities } from './coach-capabilities';
import { getActiveRepProgramYear, getRepRosterPlayers, hasRecentNotification, resolveCoachUserIdentities } from './db';
import { clubPublicContact } from './club-email-context';
import { familyReplyPlan } from './email-club-identity';
import { formatShortWeekdayDate, formatStoredDate, orgDayKey } from './timezone';
import { escapeHtml, sendEmail, wrap, SITE_URL } from './email';
import { warmEmailButton, warmEmailParagraph, warmEmailSmall } from './email-envelope-warm';
import { notify } from './notify';
import { noticeReach, type NoticeReach } from './notice-email-choice';
import { TEAM_SIGNUP_WORDS as T, listSenderWords, listShutWords } from './club-event-team-words';
import type { SignupQuestion } from './club-form-signup';
import type { TeamListAnswer } from './club-event-team-row';

/** "Apr 12": the day a list was sent (the drawing's "Sent Apr 12"; the club's Teams view formats it the same way). */
const sentDayOf = (iso: string): string => formatStoredDate(iso, { withYear: false });

// ── Who is offered ────────────────────────────────────────────────────────────────────────────────────────────────────

/** Does this event take team lists now? A priced event does too (Session 3, mig 628: sending bills the team). */
export const takesTeamLists = (e: Pick<ClubEvent, 'signup' | 'cancelledAt'>): boolean => teamsSignUp(e.signup);

export type OfferedTeam = { id: string; name: string; groupId: string | null };

/** The rep teams an event is offered to: its listing's rep teams with a running season (all of them for "All"), while it takes
 *  team lists. A team the listing dropped is not offered (its sent list stays, read only). */
export async function offeredTeams(orgId: string, event: ClubEvent): Promise<OfferedTeam[]> {
  if (!takesTeamLists(event)) return [];
  const [listings, all] = await Promise.all([readEventListings(orgId, [event.id]), readClubTeams(orgId, { repTeams: true })]);
  const listing = listings.get(event.id);
  if (!listing || listing.repTeams === null) return [];
  const teams = all.filter(t => !t.program && t.season);
  const picked = listing.repTeams === 'all' ? teams : teams.filter(t => (listing.repTeams as string[]).includes(t.id));
  return picked.map(t => ({ id: t.id, name: t.name, groupId: t.groupId }));
}

/** Each team's active head coaches, with names (head coaches first by when they joined). */
async function headCoachesOf(orgId: string, teamIds: readonly string[]): Promise<Map<string, { userId: string; name: string | null; email: string | null }[]>> {
  const heads = await listActiveHeadCoachesForTeams(teamIds);
  const ids = await resolveCoachUserIdentities(orgId, [...new Set(heads.map(m => m.userId))]);
  const out = new Map<string, { userId: string; name: string | null; email: string | null }[]>(teamIds.map(id => [id, []]));
  for (const m of heads) out.get(m.teamId)?.push({ userId: m.userId, name: ids.get(m.userId)?.displayName ?? null, email: ids.get(m.userId)?.email ?? null });
  return out;
}

// ── The rows a team list is stored in ─────────────────────────────────────────────────────────────────────────────────

type TeamSignupRow = {
  id: string; event_id: string; rep_team_id: string | null; team_name: string; state: 'saved' | 'coming' | 'not_coming' | string;
  sent_at: string | null; sent_by_name: string | null; updated_at: string;
  /** Part 3 (mig 638): sent on a priced event (changes go through Send the changes), and the draft's stamp. */
  team_priced: boolean; team_draft_at: string | null;
  /** Part 4 (mig 641): when the cancel ended a sent list (state 'ended'). */
  ended_at: string | null;
};
const TEAM_COLUMNS = 'id, event_id, rep_team_id, team_name, state, sent_at, sent_by_name, updated_at, team_priced, team_draft_at, ended_at';
/** A team row's answer: the one reading the coach's chip and the club's Teams view share. */
const answerOf = (r: TeamSignupRow | null | undefined): TeamListAnswer['answer'] =>
  !r ? 'none' : r.state === 'coming' ? 'sent' : r.state === 'not_coming' ? 'not_coming' : r.state === 'saved' ? 'saved' : 'none';
type TeamPersonRow = {
  id: string; signup_id: string; position: number; first_name: string; last_name: string; is_child: boolean; coming: boolean;
  source: 'player' | 'contact' | 'staff' | 'added'; roster_player_id: string | null; staff_user_id: string | null; list_key: string;
  taken_off_at: string | null;
  /** Part 3 (mig 638): 'add' = in the draft, not coming yet; 'off' = unticked in the draft, still coming. The request it is on. */
  pending: 'add' | 'off' | null; asked_off_at: string | null; request_id: string | null;
};
const TEAM_PERSON_COLUMNS = 'id, signup_id, position, first_name, last_name, is_child, coming, source, roster_player_id, staff_user_id, list_key, taken_off_at, pending, asked_off_at, request_id';

type OpenRequest = { id: string; signup_id: string; whole: boolean; asked_at: string; asked_by_name: string };
/** The open take-off request of each list (one per list at most). */
async function openRequestsOf(signupIds: readonly string[]): Promise<Map<string, OpenRequest>> {
  const rows = await fetchAllIn<OpenRequest>([...signupIds], (chunk, a, b) => supabaseAdmin.from('club_event_team_requests')
    .select('id, signup_id, whole, asked_at, asked_by_name').in('signup_id', chunk).eq('state', 'open').order('id').range(a, b));
  return new Map(rows.map(r => [r.signup_id, r]));
}

const readTeamPeople = (signupIds: readonly string[]) => fetchAllIn<TeamPersonRow>([...signupIds], (chunk, a, b) =>
  supabaseAdmin.from('club_event_signup_people').select(TEAM_PERSON_COLUMNS).in('signup_id', chunk).order('signup_id').order('position').range(a, b));

/** The pick-one per-person questions a team list may answer (ruling 36: optional; ruling 40: never a health question). */
export const teamListQuestions = (questions: readonly SignupQuestion[]) =>
  questions.filter(q => q.asked === 'per_subject' && q.type === 'one_choice' && !q.health && q.choices.length > 0);

/** The answers of these people to the team-list questions: person id → question id → choice id. */
async function readTeamAnswers(personIds: readonly string[], questionIds: readonly string[]): Promise<Map<string, Record<string, string>>> {
  const out = new Map<string, Record<string, string>>();
  if (!personIds.length || !questionIds.length) return out;
  const rows = await fetchAllIn<{ subject_id: string; question_id: string; value_choice_ids: string[] | null }>([...personIds], (chunk, a, b) =>
    supabaseAdmin.from('club_form_answers').select('subject_id, question_id, value_choice_ids')
      .eq('subject_table', 'club_event_signup_people').in('subject_id', chunk).in('question_id', [...questionIds]).order('id').range(a, b));
  for (const r of rows) {
    const choice = r.value_choice_ids?.[0];
    if (!choice) continue;
    (out.get(r.subject_id) ?? out.set(r.subject_id, {}).get(r.subject_id)!)[r.question_id] = choice;
  }
  return out;
}

// ── The team's schedule row (the answer chip and the sheet) ───────────────────────────────────────────────────────────

/**
 * The answer chip of each listed event that a team is offered, or that the team has a list for (a list stays readable after
 * the listing drops the team). Events neither offered nor answered are absent: their row reads as before.
 */
export async function readTeamListStates(orgId: string, teamId: string, eventIds: readonly string[], now = new Date().toISOString()):
  Promise<Map<string, TeamListAnswer>> {
  const ids = new Set([...eventIds].filter(isUuid));
  const out = new Map<string, TeamListAnswer>();
  if (!ids.size || !isUuid(teamId)) return out;
  // One read of the club's events (tens, not thousands) rather than one per listed row.
  const [all, rows, listed] = await Promise.all([
    readClubEvents(orgId),
    fetchAll<TeamSignupRow>((a, b) => supabaseAdmin.from('club_event_signups').select(TEAM_COLUMNS)
      .eq('org_id', orgId).eq('kind', 'team').eq('rep_team_id', teamId).in('event_id', [...ids]).order('id').range(a, b)),
    readEventListings(orgId, [...ids]),
  ]);
  const people = await readTeamPeople(rows.filter(r => r.state === 'coming').map(r => r.id));
  const counts = new Map<string, number>();
  for (const p of people) if (p.coming) counts.set(p.signup_id, (counts.get(p.signup_id) ?? 0) + 1);
  for (const e of all) {
    if (!ids.has(e.id)) continue;
    const row = rows.find(r => r.event_id === e.id);
    const state = teamStateOf(e, teamId, row, listed.get(e.id)?.repTeams ?? null, row ? counts.get(row.id) ?? 0 : 0, now);
    if (state) out.set(e.id, state);
  }
  return out;
}

/** One event's answer for one team, or null when the event is neither offered to the team nor answered by it. */
function teamStateOf(e: ClubEvent, teamId: string, row: TeamSignupRow | null | undefined, reps: 'all' | string[] | null, people: number, now: string): TeamListAnswer | null {
  const offered = takesTeamLists(e) && reps !== null && (reps === 'all' || reps.includes(teamId));
  if (!offered && !row) return null;
  const open = offered && !e.cancelledAt && now < signupClosesAt(e);
  const answer = answerOf(row);
  return {
    answer, people: row ? people : 0,
    sentDay: answer === 'not_coming' && row ? sentDayOf(row.updated_at) : answer === 'sent' && row?.sent_at ? sentDayOf(row.sent_at) : null,
    sendByDay: open ? formatShortWeekdayDate(signupByDay(e)) : null,
    open,
  };
}

// ── The coach's list (drawing tab 3's window and phone) ───────────────────────────────────────────────────────────────

export type ListPerson = {
  key: string; first: string; last: string; child: boolean; ticked: boolean;
  /** The club took this name off (it stays, unticked). */
  takenOff: boolean;
  /** Under the name: "Child", "Ava Chen’s family contact", "Head coach", "Adult". */
  sub: string;
  /** question id → choice id. */
  answers: Record<string, string>;
  /** Part 3, a billed list's draft: 'new' (added, not sent), 'off' (unticked, taking off asks the club), 'asked' (on the open
   *  request; shown unticked, call 1). Null: as sent. */
  mark: 'new' | 'off' | 'asked' | null;
  /** "May 17": the day an asked name was asked off. */
  askedDay: string | null;
};
/** Part 3: what a sent list on a priced event changes against (drawing tabs 1 and 2). */
export type TeamListChange = {
  /** The draft's stamp, sent back with Send the changes ("Someone changed this list", ES072). */
  draftAt: string | null;
  /** The event's day, time and place as a stamp (a move meanwhile refuses the send, ES016). */
  whenStamp: string;
  /** The open request: who asked, when, how many. */
  request: { askedDay: string; askedBy: string; count: number; whole: boolean } | null;
  /** The bill the adds join, at its own prices; null when the first send came to $0 (an add that costs makes it: `sendBill`). */
  bill: {
    totalCents: number; version: number; dueDay: string; owedCents: number;
    /** Part 4: what the club holds of it (a take-off's share then comes back by hand). */
    paidCents: number;
    /** What the version in force bills, less what its credit notes took off (the next version starts here). */
    adults: number; children: number; adultCents: number; childCents: number;
    tax: { name: 'GST' | 'HST'; bp: number } | null;
    /** The club moved the event's price since the bill: an add is refused (ES069). */
    priceMoved: boolean;
  } | null;
};
export type CoachTeamListView = {
  event: { name: string; when: string; where: string };
  club: string;
  /** The contact the food note points at; null = Send waits (/legal M1). */
  foodContact: string | null;
  /** "Fri, Jun 11": the day sign-ups close (the food note's day); null closes at the event's start. */
  closesDay: string | null;
  answer: TeamListAnswer['answer'];
  sentDay: string | null;
  sentByName: string | null;
  /** 'not_offered' | 'closed' | 'cancelled' | null (open). */
  shut: 'not_offered' | 'closed' | 'cancelled' | null;
  /** This person may tick and untick (staff with the roster; a SENT list only a head coach). */
  canEdit: boolean;
  /** This person is a head coach of the team: Send, We're not coming. */
  canSend: boolean;
  headCoaches: string[];
  /** Spots this list may hold (the event's spots less everyone else coming), or null for no limit. */
  spotsForList: number | null;
  players: ListPerson[];
  /** Null: this person can't see family contacts on the roster (/legal S13); `contactsTicked` says how many are on the list. */
  contacts: ListPerson[] | null;
  contactsTicked: number;
  staff: ListPerson[];
  added: ListPerson[];
  questions: { id: string; label: string; choices: { id: string; label: string }[] }[];
  /** Part 2a: a priced event's prices, so the foot and the send question can show what the list comes to. Null: free, or paid
   *  events are off. */
  price: { adultCents: number; childCents: number; one: boolean } | null;
  /** Part 2a: this team's bill, once its first send made one. A billed list doesn't change until part 3 (ES067). */
  billed: { totalCents: number; dueDay: string } | null;
  /** Part 2a (asks 70, 71): what a head coach's Send shows before it bills, and the stamps it sends back so a price, a policy
   *  or a day that moved meanwhile is refused (ES014, ES015, ES016), never billed. Only for a head coach, before the bill. */
  sendBill: TeamSendBill | null;
  /** Part 3: a sent list on a priced event, changing as a draft. Null otherwise. */
  change: TeamListChange | null;
  /** Part 4: sign-ups closed, but the club moved the event after this list was sent, so people can only be taken off, until
   *  `until` ("Jun 18", the new day). Null otherwise. */
  takeOffOnly: { until: string } | null;
  /** Part 5 (mig 648): a move after this list was sent promised a full refund (ticked, or the bill's old "cancels or moves" line),
   *  so a take-off is the club's to carry out, not to decide, whether sign-ups are still open or not (the bill's own read, so the
   *  coach, the room and the club's answer window agree). */
  movePromised: boolean;
};

/** The send question's bill (drawing tab 3). The figures are worked on the page from the ticks and checked again in the lock. */
export type TeamSendBill = {
  team: string;
  /** The tax inside the total, when the club is registered today and the event is taxable. */
  tax: { name: 'GST' | 'HST'; bp: number } | null;
  /** The refund words the bill will keep (the event's own where the club shows them); null = the club has none (ES013). */
  policy: string | null;
  fixedLine: string;
  /** "Fri, Jun 11": Teams pay by, else Sign up by, else the event's first day (ask 72). */
  dueDay: string;
  howToPay: string;
  whenStamp: string;
};

const splitName = (full: string): { first: string; last: string } => {
  const words = full.trim().replace(/\s+/g, ' ').split(' ').filter(Boolean);
  if (words.length === 0) return { first: '–', last: '–' };
  if (words.length === 1) return { first: words[0].slice(0, 60), last: '–' };
  return { first: words.slice(0, -1).join(' ').slice(0, 60), last: words[words.length - 1].slice(0, 60) };
};
/** A name part as the list stores it: trimmed, at most 60 (the column's limit), never empty. */
const namePart = (s: string | null | undefined) => (s ?? '').trim().slice(0, 60) || '–';
const contactKey = (first: string, last: string) => `c:${first.trim().toLowerCase()}|${last.trim().toLowerCase()}`.slice(0, 140);

type Team = { id: string; name: string };

/** Everything the team's list draws, for this staff member. Null when the event isn't this club's, isn't on the team's
 *  schedule (offered now, or answered before), or the team has no live season. */
export async function readCoachTeamList(p: ListInput): Promise<CoachTeamListView | null> {
  return (await readList(p))?.view ?? null;
}

type ListInput = {
  orgId: string; org: EntitlementOrg; clubName: string; team: Team; eventId: string; capabilities: CoachCapabilities; now?: string;
  /** Build the head coach's send question's bill (several reads): the GET, a send, and a send refused. Never on a save tick. */
  withSendBill?: boolean;
};

/** The head coach's send question's bill (asks 70 to 72), read as mig 629 will work it: the club's refund policy (the event's own
 *  words where the club shows them), the tax of today, the bill's due day. */
async function readSendBill(p: ListInput, event: ClubEvent): Promise<TeamSendBill> {
  // The family's check step reads the same facts (lib/club-event-money-server.ts readPublicPaidTerms).
  const club = await readClubPaidFacts(p.orgId, tournamentToday());
  const policy = await readRefundWords({ ...p.org, id: p.orgId }, 'event', club.policy);
  const rate = event.paid.taxClass === 'taxable' ? club.rate : null;
  const due = event.paid.teamsPayBy ?? event.signup.closesOn ?? event.startsOn;
  return {
    team: p.team.name, tax: rate, policy, fixedLine: BW.send.fixedLine(p.clubName), dueDay: formatShortWeekdayDate(due),
    howToPay: (event.paid.howToPay ?? '').trim(), whenStamp: eventWhenStamp(event),
  };
}
/** The view, plus what a save checks against: every family contact (even for a member the view hides them from) and the
 *  stored rows by key. */
type ListRead = { view: CoachTeamListView; contacts: ListPerson[]; stored: Map<string, TeamPersonRow> };

async function readList(p: ListInput): Promise<ListRead | null> {
  const now = p.now ?? new Date().toISOString();
  const [event, year] = await Promise.all([readClubEvent(p.orgId, p.eventId), getActiveRepProgramYear(p.team.id)]);
  if (!event || !year) return null;

  const units = paidEventsOpen() && isPriced(event.paid) ? unitPrices(event.paid) : null;
  const [rowRes, listings, roster, staffRows, form, bills, contact, coming] = await Promise.all([
    supabaseAdmin.from('club_event_signups').select(TEAM_COLUMNS).eq('org_id', p.orgId).eq('event_id', event.id)
      .eq('kind', 'team').eq('rep_team_id', p.team.id).maybeSingle(),
    readEventListings(p.orgId, [event.id]),
    getRepRosterPlayers(year.id),
    listActiveStaffForTeams([p.team.id]),
    readEventSignupForm(event.id),
    // Part 2a: this team's bill, once its first send made one (a priced event, while paid events are open).
    units ? readTeamBills(p.orgId, { eventId: event.id, teamId: p.team.id }) : Promise.resolve([]),
    clubPublicContact(p.orgId),
    supabaseAdmin.rpc('club_event_people_coming', { p_event: event.id }),
  ]);
  if (rowRes.error) throw rowRes.error;
  if (coming.error) throw coming.error;
  const row = rowRes.data as TeamSignupRow | null;
  const [people, openReqs] = row ? await Promise.all([readTeamPeople([row.id]), openRequestsOf([row.id])]) : [[], new Map<string, OpenRequest>()];
  const openReq = row ? openReqs.get(row.id) ?? null : null;
  const state = teamStateOf(event, p.team.id, row, listings.get(event.id)?.repTeams ?? null, people.filter(x => x.coming).length, now);
  if (!state) return null;
  const questions = teamListQuestions(form.questions);
  const [answers, ids] = await Promise.all([
    readTeamAnswers(people.map(x => x.id), questions.map(q => q.id)),
    resolveCoachUserIdentities(p.orgId, staffRows.map(m => m.userId)),
  ]);
  const byKey = new Map(people.map(x => [x.list_key, x]));
  const asked = (x: TeamPersonRow | undefined) => !!x && !!openReq && x.request_id === openReq.id && x.coming && !x.taken_off_at;
  const markOf = (key: string): Pick<ListPerson, 'mark' | 'askedDay'> => {
    const x = byKey.get(key);
    if (!x) return { mark: null, askedDay: null };
    if (asked(x)) return { mark: 'asked', askedDay: x.asked_off_at ? sentDayOf(x.asked_off_at) : null };
    return { mark: x.pending === 'add' ? 'new' : x.pending === 'off' ? 'off' : null, askedDay: null };
  };
  // Part 3: the draft's ticks — a new name ticked, a name being taken off or asked off unticked (call 1).
  const ticked = (key: string) => { const x = byKey.get(key); return !!x && (x.pending === 'add' || (x.coming && x.pending !== 'off' && !asked(x))); };
  const takenOff = (key: string) => !!byKey.get(key)?.taken_off_at;
  const answersOf = (key: string) => { const x = byKey.get(key); return x ? answers.get(x.id) ?? {} : {}; };
  /** A person as the list stored them (someone who left the roster or staff, a contact no longer on it, a name typed in). */
  const stored = (x: TeamPersonRow): ListPerson => ({
    key: x.list_key, first: x.first_name, last: x.last_name, child: x.is_child, ticked: ticked(x.list_key), takenOff: !!x.taken_off_at,
    sub: x.is_child ? T.list.child : T.list.adult, answers: answersOf(x.list_key), ...markOf(x.list_key),
  });

  const active = roster.filter(r => r.status === 'active');
  const players: ListPerson[] = active.map(r => {
    const key = `p:${r.id}`;
    return { key, first: namePart(r.playerFirstName), last: namePart(r.playerLastName), child: true, ticked: ticked(key), takenOff: takenOff(key), sub: T.list.child, answers: answersOf(key), ...markOf(key) };
  });
  // Family contacts: one per name (siblings share one), named by the roster's guardian fields.
  const contactMap = new Map<string, ListPerson>();
  const kidsOf = new Map<string, string[]>();
  for (const r of active) {
    const first = r.guardianFirstName?.trim(); const last = r.guardianLastName?.trim();
    if (!first || !last) continue;
    const key = contactKey(first, last);
    const kids = [...(kidsOf.get(key) ?? []), r.playerFirstName];
    kidsOf.set(key, kids);
    contactMap.set(key, { key, first: namePart(first), last: namePart(last), child: false, ticked: ticked(key), takenOff: takenOff(key), sub: T.list.contactOf(kids), answers: answersOf(key), ...markOf(key) });
  }
  // A contact on the list who isn't on the roster any more still shows (nobody vanishes).
  for (const x of people.filter(y => y.source === 'contact' && !contactMap.has(y.list_key))) contactMap.set(x.list_key, stored(x));
  const contacts = [...contactMap.values()];
  // /legal re-check: a staff member is listed by the name on their account, never by their email address; one with no name
  // isn't offered (the team adds them by name).
  const staff: ListPerson[] = staffRows.filter(m => !!ids.get(m.userId)?.displayName?.trim()).map(m => {
    const key = `s:${m.userId}`;
    const n = splitName(ids.get(m.userId)!.displayName!);
    return { key, ...n, child: false, ticked: ticked(key), takenOff: takenOff(key), sub: staffKindWord(resolveMembershipCapabilities(m), m.staffKind), answers: answersOf(key), ...markOf(key) };
  });
  // Players and staff who left still show while they are on the list.
  for (const x of people.filter(y => (y.source === 'player' || y.source === 'staff') && !players.some(q => q.key === y.list_key) && !staff.some(q => q.key === y.list_key))) {
    (x.source === 'player' ? players : staff).push(stored(x));
  }
  const added = people.filter(x => x.source === 'added').map(stored);
  const headCoaches = staffRows.filter(m => m.coachRole === 'head_coach')
    .map(m => ids.get(m.userId)?.displayName ?? null).filter((n): n is string => !!n);

  const sent = state.answer === 'sent';
  // A bill the cancel ended is not this list's bill any more: after Put it back the head coach sends again and it bills as the next
  // version (86A; club_event_team_bill_make's 'again' branch). While the event stays cancelled the window is shut either way.
  const bill = bills[0] && !bills[0].cancelledOn ? bills[0] : null;
  const closedShut: CoachTeamListView['shut'] = event.cancelledAt ? 'cancelled' : !takesTeamLists(event) || !state.open && now < signupClosesAt(event) ? 'not_offered' : !state.open ? 'closed' : null;
  const canSend = p.capabilities.isHeadCoach;
  const mine = people.filter(x => x.coming).length;
  const others = Number(coming.data ?? 0) - (sent ? mine : 0);
  // Part 3: a sent list on a priced event changes as a draft until sign-ups close (any staff ticks; a head coach sends).
  const changing = sent && (!!bill || !!row?.team_priced);
  // Part 4 (S3P4 drawing tab 3; ruling 4B-2): the club moved the event after this list was sent, so after sign-ups close it stays
  // open for TAKE-OFFS only, until the new day (club_event_team_list_set / _change keep the same window; an add is refused, ES061).
  const movedAt = closedShut === 'closed' && changing && row ? afterMove(await movesOf(event.id), row.sent_at) : null;
  const takeOffOnly = !!movedAt && now < familyActsUntil(event);
  const shut: CoachTeamListView['shut'] = takeOffOnly ? null : closedShut;
  const change: TeamListChange | null = changing ? {
    draftAt: row?.team_draft_at ?? null,
    whenStamp: eventWhenStamp(event),
    request: openReq ? {
      askedDay: sentDayOf(openReq.asked_at), askedBy: openReq.asked_by_name, whole: openReq.whole,
      count: people.filter(x => asked(x)).length,
    } : null,
    bill: bill ? (() => {
      const kind = (k: 'adult' | 'child' | 'person') => bill.lines.find(l => l.kind === k);
      const one = bill.lines.find(l => l.kind === 'person');
      const noted = bill.notes.filter(n => n.version === bill.version);
      const notedA = noted.reduce((n, x) => n + x.offAdults, 0); const notedC = noted.reduce((n, x) => n + x.offChildren, 0);
      const adultCents = one?.eachCents ?? kind('adult')?.eachCents ?? (units?.adult ?? 0);
      const childCents = one?.eachCents ?? kind('child')?.eachCents ?? (units?.child ?? 0);
      // The version's counts: "one price" bills hold everyone under adults/children by who they are, at one price.
      const v = bill.versions.find(x => x.version === bill.version);
      return {
        totalCents: bill.totalCents, version: bill.version, dueDay: formatShortWeekdayDate(bill.dueOn), owedCents: bill.owedCents,
        paidCents: bill.paidCents,
        adults: Math.max((v?.adults ?? 0) - notedA, 0), children: Math.max((v?.children ?? 0) - notedC, 0),
        adultCents, childCents,
        tax: bill.taxName && bill.taxRateBp != null ? { name: bill.taxName, bp: bill.taxRateBp } : null,
        priceMoved: !units || (event.paid.kind === 'one') !== !!one || units.adult !== adultCents || units.child !== childCents,
      };
    })() : null,
  } : null;
  const view: CoachTeamListView = {
    event: { name: event.name, when: emailWhen(event), where: event.location },
    club: p.clubName,
    foodContact: contact,
    closesDay: event.signup.closesOn ? formatShortWeekdayDate(event.signup.closesOn) : null,
    answer: state.answer, sentDay: state.sentDay, sentByName: row?.sent_by_name ?? null,
    shut,
    // Ruling 37: a sent list, and a "not coming" answer, change only at a head coach's hand.
    // Part 2a: a billed list stays as it is until part 3 (ES067 refuses a change; the window says so instead of failing a save).
    // Part 3: a billed list's draft is any staff's to tick (the send is a head coach's).
    canEdit: !shut && (changing || (!bill && ((!sent && state.answer !== 'not_coming') || canSend))),
    canSend,
    headCoaches,
    spotsForList: event.signup.spots == null ? null : Math.max(0, event.signup.spots - others),
    players,
    contacts: p.capabilities.rosterPii ? contacts : null,
    contactsTicked: contacts.filter(c => c.ticked).length,
    staff, added,
    questions: questions.map(q => ({ id: q.id, label: q.label, choices: q.choices })),
    price: units ? { adultCents: units.adult, childCents: units.child, one: event.paid.kind === 'one' } : null,
    billed: bill ? { totalCents: bill.totalCents, dueDay: formatShortWeekdayDate(bill.dueOn) } : null,
    sendBill: units && canSend && !bill && !shut && p.withSendBill ? await readSendBill(p, event) : null,
    change,
    takeOffOnly: takeOffOnly ? { until: formatStoredDate(event.startsOn, { withYear: false }) } : null,
    movePromised: !!bill?.moved?.promised,
  };
  return { view, contacts, stored: byKey };
}

// ── Saving and sending ────────────────────────────────────────────────────────────────────────────────────────────────

export type ListAct = 'save' | 'send' | 'not_coming';
type InPerson = { key?: unknown; first?: unknown; last?: unknown; child?: unknown };
const ADDED_KEY = /^a:[a-z0-9]{6,20}$/;
const NAME_MAX = 60;

export type SaveListResult =
  | { ok: true; view: CoachTeamListView }
  | { ok: false; status: number; error: string; spotsLeft?: number; view?: CoachTeamListView };

/**
 * Write the team's list: `people` are the TICKED keys in list order (names for an added person); `answers` key → question id →
 * choice id. Names for players, contacts and staff are read here, never taken from the page. A member who can't see family
 * contacts keeps the contacts already on the list as they are (they can't see them to keep them).
 */
export async function saveCoachTeamList(p: {
  orgId: string; org: EntitlementOrg; orgSlug: string; clubName: string; team: Team; eventId: string; capabilities: CoachCapabilities; userId: string; userName: string | null;
  act: ListAct; people: unknown; answers: unknown;
  /** Part 2a: what the send question showed (total, tax, policy, the event's stamp); checked in the lock. */
  expect?: unknown;
}): Promise<SaveListResult> {
  const read = await readList({ orgId: p.orgId, org: p.org, clubName: p.clubName, team: p.team, eventId: p.eventId, capabilities: p.capabilities, withSendBill: p.act === 'send' });
  if (!read) return { ok: false, status: 404, error: T.list.say.gone };
  const { view } = read;
  const shut = view.shut === 'closed' && view.billed ? BW.change.closed(view.closesDay, p.clubName) : listShutWords(view.shut, view.closesDay, p.clubName);
  if (shut) return { ok: false, status: 409, error: shut };
  const sent = view.answer === 'sent';
  // Part 3: a billed list's draft is any staff's to save; sending it, and every other change to a sent list, a head coach's.
  if ((p.act !== 'save' || (sent && !view.change) || view.answer === 'not_coming') && !p.capabilities.isHeadCoach) {
    return { ok: false, status: 403, error: listSenderWords(view.headCoaches) };
  }
  if (p.act === 'send' && !view.foodContact) return { ok: false, status: 409, error: T.list.noContact(p.clubName) };

  const known = new Map<string, ListPerson & { source: 'player' | 'contact' | 'staff'; playerId?: string; staffUserId?: string }>();
  for (const x of view.players) known.set(x.key, { ...x, source: 'player', playerId: x.key.slice(2) });
  for (const x of view.contacts ?? []) known.set(x.key, { ...x, source: 'contact' });
  for (const x of view.staff) known.set(x.key, { ...x, source: 'staff', staffUserId: x.key.slice(2) });
  const out: { key: string; first: string; last: string; child: boolean; source: string; playerId?: string; staffUserId?: string }[] = [];
  const seen = new Set<string>();
  const list = p.act === 'not_coming' ? [] : Array.isArray(p.people) ? (p.people as InPerson[]).slice(0, 200) : [];
  for (const raw of list) {
    const key = typeof raw?.key === 'string' ? raw.key : '';
    if (!key || seen.has(key)) continue;
    seen.add(key);
    // Call 5: a name the club took off stays off (unticked, marked) — the team can't put it back, whoever it is.
    if (read.stored.get(key)?.taken_off_at) continue;
    const k = known.get(key);
    if (k) {
      const had = read.stored.get(key);
      const playerId = had ? had.roster_player_id : k.playerId;
      const staffUserId = had ? had.staff_user_id : k.staffUserId;
      out.push({ key, first: k.first, last: k.last, child: k.child, source: k.source,
        ...(playerId && isUuid(playerId) ? { playerId } : {}), ...(staffUserId && isUuid(staffUserId) ? { staffUserId } : {}) });
      continue;
    }
    if (!ADDED_KEY.test(key)) continue;
    const first = typeof raw.first === 'string' ? raw.first.trim().replace(/\s+/g, ' ') : '';
    const child = raw.child === true;
    let last = typeof raw.last === 'string' ? raw.last.trim().replace(/\s+/g, ' ') : '';
    // /legal S9: a child typed by name is first name and last initial.
    if (child) last = last.replace(/\.$/, '').slice(0, 1).toUpperCase();
    if (!first || !last || first.length > NAME_MAX || last.length > NAME_MAX) continue;
    out.push({ key, first, last, child, source: 'added' });
  }
  // A member who can't see contacts keeps every contact the list already has ticked.
  if (!view.contacts && p.act !== 'not_coming') {
    for (const c of read.contacts) if (c.ticked && !seen.has(c.key)) out.push({ key: c.key, first: c.first, last: c.last, child: false, source: 'contact' });
  }
  if (out.length > 150) return { ok: false, status: 400, error: T.list.say.tooLong };
  // Part 4: after sign-ups close on a moved event, a name can only come off: one not already coming is refused (the database too).
  if (view.takeOffOnly && out.some(o => { const had = read.stored.get(o.key); return !had || !had.coming || had.pending === 'add'; })) {
    return { ok: false, status: 409, error: T.list.closed(view.closesDay, p.clubName) };
  }
  // A billed list unticked to nobody asks the club to take everyone off (the database makes it one whole request).
  if (p.act === 'send' && out.length === 0 && !view.change) return { ok: false, status: 409, error: T.list.nothingTicked };
  // Part 3: who the send takes off (sent, still coming, not already asked) — the club is told of the request once it lands.
  const outKeys = new Set(out.map(o => o.key));
  const asksClub = !!view.change?.bill && (p.act === 'not_coming'
    || (p.act === 'send' && [...read.stored.values()].some(x => x.coming && !x.taken_off_at && x.pending !== 'add'
      && !outKeys.has(x.list_key) && !(view.change?.request && x.request_id && x.asked_off_at))));

  // Answers: only the team-list questions, one offered choice each, only for people on the list.
  const qs = new Map(view.questions.map(q => [q.id, new Set(q.choices.map(c => c.id))]));
  const onList = new Set(out.map(o => o.key));
  const answers: Record<string, Record<string, string[]>> = {};
  if (p.answers && typeof p.answers === 'object') {
    for (const [key, byQ] of Object.entries(p.answers as Record<string, unknown>)) {
      if (!onList.has(key) || !byQ || typeof byQ !== 'object') continue;
      for (const [qid, choice] of Object.entries(byQ as Record<string, unknown>)) {
        if (typeof choice === 'string' && qs.get(qid)?.has(choice)) (answers[key] ??= {})[qid] = [choice];
      }
    }
  }

  // Part 1 of Session 3 (mig 628): a SEND on a priced event makes the team's bill inside the database call. What the database
  // cannot know travels with the send: the club's tax rate today, whether the event's own refund words apply, and the fixed
  // cancel-or-move line. A free event ignores all of it.
  // Part 2a (asks 70, 71): what the question showed travels too, so a price, tax, policy or day that moved is refused, not billed.
  const stamps = sendExpect(p.expect);
  // /accounting 2a: a priced send always carries what its question showed; one without (an old page, a direct call) is refused
  // as a price that moved, and the question redraws with the bill.
  if (p.act === 'send' && view.sendBill && !view.change?.bill && !('expectTotal' in stamps && 'expectWhen' in stamps)) {
    return { ok: false, status: 409, error: changedWords('ES014', view, p.clubName, out), view };
  }
  // The send's tax rate is the one its question showed (read once); a free event carries none and the database ignores it.
  const taxArgs = view.sendBill ? (view.sendBill.tax ? { taxRateBp: view.sendBill.tax.bp, taxName: view.sendBill.tax.name } : {}) : await paidPlaceArgs(p.orgId);
  const bill = p.act === 'send' || (p.act === 'not_coming' && view.change)
    ? { ...taxArgs, useEventWords: refundSourceShows(p.org, 'event'), fixedLine: BW.send.fixedLine(p.clubName), ...stamps }
    : null;
  const { error } = await supabaseAdmin.rpc('club_event_team_list_set', {
    p_org: p.orgId, p_event: p.eventId, p_team: p.team.id, p_team_name: p.team.name.trim().slice(0, 120), p_act: p.act,
    p_people: out, p_answers: answers, p_by: p.userId, p_by_name: (p.userName ?? '').trim().slice(0, 100) || 'A head coach',
    p_head: p.capabilities.isHeadCoach, ...(bill ? { p_bill: bill } : {}),
  });
  if (error) {
    if (error.code === 'ES063') {
      const left = Number(error.details) || 0;
      return { ok: false, status: 409, error: T.list.overSpots(left, Math.max(1, out.length - left), p.clubName), spotsLeft: left };
    }
    if (error.code === 'ES062') return { ok: false, status: 409, error: T.list.nothingTicked };
    if (error.code === 'ES061') return { ok: false, status: 409, error: T.list.closed(view.closesDay, p.clubName) };
    if (error.code === 'ES064') return { ok: false, status: 400, error: T.list.say.tooLong };
    // A head coach sent the list (or said "not coming") while this save was on its way.
    if (error.code === 'ES066') return { ok: false, status: 403, error: listSenderWords(view.headCoaches) };
    // Part 1 of Session 3 (mig 628): the list was already sent and billed; the event isn't ready to bill; the price moved.
    if (error.code === 'ES067') return { ok: false, status: 409, error: BW.change.closed(view.closesDay, p.clubName) };
    // Part 3 (tab 7): another head coach sent it first; two people edited at once; the club moved the price since the bill.
    if (error.code === 'ES073') return { ok: false, status: 409, error: BW.change.justSent(error.details || null) };
    if (error.code === 'ES072') return { ok: false, status: 409, error: BW.change.crossed };
    if (error.code === 'ES069') return { ok: false, status: 409, error: BW.change.priceMoved(p.clubName) };
    if (error.code === 'ES013') return { ok: false, status: 409, error: BW.notReady(p.clubName) };
    // Part 2a: something the question showed moved meanwhile. Nothing was sent; the question redraws with the new view.
    if (error.code === 'ES014' || error.code === 'ES015' || error.code === 'ES016') {
      const fresh = await readCoachTeamList({ orgId: p.orgId, org: p.org, clubName: p.clubName, team: p.team, eventId: p.eventId, capabilities: p.capabilities, withSendBill: true });
      return { ok: false, status: 409, error: changedWords(error.code, fresh, p.clubName, out), ...(fresh ? { view: fresh } : {}) };
    }
    throw error;
  }
  // Part 3: a take-off request opened or joined is the club's to answer (Needs attention, until it answers).
  if (asksClub) await tellClubOfRequest({ id: p.orgId, name: p.clubName, slug: p.orgSlug }, p.eventId, p.team, p.userId);
  // A save tick doesn't rebuild the send question's bill (the window keeps the one it has); a send or "not coming" does.
  const next = await readCoachTeamList({ orgId: p.orgId, org: p.org, clubName: p.clubName, team: p.team, eventId: p.eventId, capabilities: p.capabilities, withSendBill: p.act !== 'save' });
  return next ? { ok: true, view: next } : { ok: false, status: 404, error: T.list.say.gone };
}

/** The send question's stamps, as mig 629 reads them: only well-formed ones travel (a missing one is simply not checked). */
function sendExpect(raw: unknown): Record<string, number | string> {
  if (!raw || typeof raw !== 'object') return {};
  const e = raw as Record<string, unknown>;
  const cents = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1_000_000_000 ? v : null); // 150 people at the $10,000 price cap is 150,000,000
  const total = cents(e.total); const tax = cents(e.tax);
  return {
    ...(total != null && tax != null ? { expectTotal: total, expectTax: tax } : {}),
    ...(typeof e.policy === 'string' ? { expectPolicy: e.policy.slice(0, 10_000) } : {}),
    ...(typeof e.when === 'string' ? { expectWhen: e.when.slice(0, 200) } : {}),
    // Part 3: the page knew the list was sent (a send-changes question) or not (a first send): a second head coach's crossing.
    ...(typeof e.sent === 'boolean' ? { expectSent: e.sent ? 'true' : 'false' } : {}),
    ...(typeof e.draft === 'string' ? { expectDraft: e.draft.slice(0, 60) } : e.draft === null ? { expectDraft: '' } : {}),
  };
}

/** The amber line for a send refused because something moved (drawing tab 3's four cases). */
function changedWords(code: string, fresh: CoachTeamListView | null, club: string, people: readonly { child: boolean }[]): string {
  const C = BW.send.changed;
  if (code === 'ES015') return C.policy(club);
  if (code === 'ES016') return C.moved(club, fresh?.event.when ?? '');
  if (!fresh?.price) return C.free;
  const children = people.filter(x => x.child).length;
  const rate = fresh.sendBill?.tax ?? null;
  const { total, tax } = listTotal(fresh.price, people.length - children, children, rate?.bp ?? null);
  return C.price(money(total), rate && tax > 0 ? `${money(tax)} ${rate.name}` : null);
}

// ── The head coach's notice (ruling 35; /legal S12) ───────────────────────────────────────────────────────────────────

type Org = { id: string; name: string; slug: string };
type ReplyPlan = ReturnType<typeof familyReplyPlan>;

/** /legal S12: "Reply to tell the club" only when a reply reaches the club; the house reply plan decides both halves. */
const replyPlanOf = async (org: Org): Promise<ReplyPlan> =>
  familyReplyPlan({ kind: 'system', clubName: org.name, clubContact: await clubPublicContact(org.id) });

function noticeHtml(org: Org, event: ClubEvent, team: OfferedTeam, byDay: string | null, remind: boolean, replyLine: string): { subject: string; html: string } {
  const p = (t: string) => warmEmailParagraph(escapeHtml(t));
  const link = `${SITE_URL}/${org.slug}/coaches/teams/${team.id}/schedule`;
  const html = wrap([
    p(T.notice.greeting),
    p(T.notice.body(org.name, event.name, emailWhen(event), event.location)),
    p(T.notice.howTo(team.name, byDay)),
    warmEmailButton(escapeHtml(T.notice.link), escapeHtml(link)),
    warmEmailSmall(escapeHtml(`${T.notice.because(org.name, team.name)} ${replyLine}`)),
  ].join(''));
  return { subject: remind ? T.notice.remindSubject(event.name, team.name) : T.notice.subject(event.name, team.name), html };
}

/** Tell one team's head coaches: a bell, and an email to each who hasn't turned it off. Best-effort (the club's save has landed). True when anyone was told. */
async function tellTeam(org: Org, event: ClubEvent, team: OfferedTeam, heads: { userId: string; email: string | null }[], actorUserId: string | null, remind: boolean, reply: ReplyPlan,
  /** Read once by the caller, before it claims: a second read could disagree with the claim. */
  reach: (userId: string, notice: 'club_event_team_list') => NoticeReach): Promise<boolean> {
  if (!heads.length) return false;
  const byDay = formatShortWeekdayDate(signupByDay(event));
  const replyLine = reply.replyTo ? T.notice.replyTell(org.name) : reply.line;
  try {
    await notify({
      orgId: org.id, eventType: 'club_event_team_list',
      title: remind ? T.notice.remindTitle(org.name, event.name) : T.notice.bellTitle(org.name, event.name),
      body: T.notice.bellBody(team.name, byDay),
      userIds: heads.map(h => h.userId), excludeUserIds: actorUserId ? [actorUserId] : [],
      link: `/${org.slug}/coaches/teams/${team.id}/schedule`,
      metadata: { teamId: team.id, eventId: event.id },
    });
  } catch (e) {
    console.error('[club-event-team-list] the bell failed (the event saved):', e);
  }
  const { subject, html } = noticeHtml(org, event, team, byDay, remind, replyLine);
  for (const h of heads) {
    if (!h.email || reach(h.userId, 'club_event_team_list') !== 'email') continue;
    try {
      await sendEmail(h.email, subject, html, { kind: 'club_event_team_offered', orgId: org.id, replyTo: reply.replyTo });
    } catch (e) {
      console.error('[club-event-team-list] an email failed (the event saved):', e);
    }
  }
  return true;
}

/**
 * Ruling 35: when the club finishes editing (the window's Done editing or its close; an event's add), each team newly offered is
 * told once. A team told before is never told again by a save; a team with no head coach yet (or whose head coaches all paused
 * notifications) is told when it gets one and the club next finishes editing. Never for a cancelled or past event. Returns the number of teams told.
 */
export async function tellOfferedTeams(org: Org, eventId: string, actorUserId: string | null, now = new Date().toISOString()): Promise<number> {
  const event = await readClubEvent(org.id, eventId);
  if (!event || event.cancelledAt || now >= signupClosesAt(event)) return 0;
  const teams = await offeredTeams(org.id, event);
  if (!teams.length) return 0;
  const { data, error } = await supabaseAdmin.from('club_event_team_notices').select('rep_team_id').eq('event_id', eventId);
  if (error) throw error;
  const told = new Set(((data ?? []) as { rep_team_id: string }[]).map(r => r.rep_team_id));
  const fresh = teams.filter(t => !told.has(t.id));
  if (!fresh.length) return 0;
  const [heads, reply] = await Promise.all([headCoachesOf(org.id, fresh.map(t => t.id)), replyPlanOf(org)]);
  const reach = await noticeReach(org.id, fresh.flatMap(t => (heads.get(t.id) ?? []).map(h => h.userId)));
  let n = 0;
  for (const t of fresh) {
    const mine = heads.get(t.id) ?? [];
    if (mine.every(h => reach(h.userId, 'club_event_team_list') === 'held')) continue;
    // Claim first (a second Done editing at the same moment tells nobody twice), then tell.
    const { error: claim } = await supabaseAdmin.from('club_event_team_notices')
      .insert({ event_id: eventId, rep_team_id: t.id, org_id: org.id });
    if (claim) { if (claim.code === '23505') continue; throw claim; }
    if (await tellTeam(org, event, t, mine, actorUserId, false, reply, reach)) n += 1;
  }
  return n;
}

export type RemindResult = { ok: true } | { ok: false; status: number; error: string };

/** Remind the coach: the same notice again to one offered team's head coaches, at most once a club day. `levels`: a
 *  level-limited member's levels (ruling 54) — a team outside them reads as not found. */
export async function remindTeam(org: Org, eventId: string, teamId: string, actorUserId: string | null, levels: readonly string[] | null, now = new Date().toISOString()): Promise<RemindResult> {
  const event = await readClubEvent(org.id, eventId);
  if (!event) return { ok: false, status: 404, error: 'Not found' };
  const team = (await offeredTeams(org.id, event)).find(t => t.id === teamId);
  if (team && levels && !(team.groupId && levels.includes(team.groupId))) return { ok: false, status: 404, error: 'Not found' };
  if (!team || event.cancelledAt || now >= signupClosesAt(event)) return { ok: false, status: 409, error: T.list.closed(null, org.name) };
  const [byTeam, { data, error }, reply] = await Promise.all([
    headCoachesOf(org.id, [teamId]),
    supabaseAdmin.from('club_event_team_notices').select('reminded_at, told_at').eq('event_id', eventId).eq('rep_team_id', teamId).maybeSingle(),
    replyPlanOf(org),
  ]);
  const heads = byTeam.get(teamId) ?? [];
  if (!heads.length) return { ok: false, status: 409, error: T.whos.remindNobody };
  if (error) throw error;
  const last = (data as { reminded_at: string | null } | null)?.reminded_at ?? null;
  if (last && orgDayKey(last) === orgDayKey(now)) return { ok: false, status: 409, error: T.whos.remindedToday };
  // Every head coach paused notifications: nothing would arrive, so nothing is claimed and the club is told to reach them itself.
  const reach = await noticeReach(org.id, heads.map(h => h.userId));
  if (heads.every(h => reach(h.userId, 'club_event_team_list') === 'held')) return { ok: false, status: 409, error: T.whos.remindHeld };
  // Claimed before anything sends: the write lands only on the reminder just read, so of two presses in the same moment one sends
  // (the camp reminder's rule, mig 677). A team never told has no row yet; its key refuses the second insert.
  if (data) {
    const claim = supabaseAdmin.from('club_event_team_notices').update({ reminded_at: now }).eq('event_id', eventId).eq('rep_team_id', teamId);
    const { data: mine, error: up } = await (last ? claim.eq('reminded_at', last) : claim.is('reminded_at', null)).select('rep_team_id');
    if (up) throw up;
    if (!mine?.length) return { ok: false, status: 409, error: T.whos.remindedToday };
  } else {
    const { error: up } = await supabaseAdmin.from('club_event_team_notices')
      .insert({ event_id: eventId, rep_team_id: teamId, org_id: org.id, told_at: now, reminded_at: now });
    if (up?.code === '23505') return { ok: false, status: 409, error: T.whos.remindedToday };
    if (up) throw up;
  }
  await tellTeam(org, event, team, heads, actorUserId, true, reply, reach);
  return { ok: true };
}

// ── The club's side: Who's coming (drawing tab 6, ruling 57) ──────────────────────────────────────────────────────────

export type ClubTeamPerson = {
  id: string; first: string; last: string; child: boolean; coming: boolean; takenOff: boolean; answers: Record<string, string>;
  /** Part 3: on the team's open take-off request (still coming until the club answers). */
  asked: boolean;
};
/** Part 3: a team's open request to take people off its billed list (tab 4). */
export type ClubTeamRequest = {
  id: string; askedAt: string; askedBy: string; whole: boolean;
  people: { id: string; name: string; child: boolean; cents: number }[];
  /** What a yes lowers the bill by (never more than it still asks). */
  loweredCents: number;
  /** Whether the person reading may answer it: false for a level-limited member whose levels don't include the team (ruling 54).
   *  Answering such a request is refused, so the screen draws no call for attention and no button for it. */
  canAnswer: boolean;
  /** Part 4 (mig 641): when the club last moved the event after this list was sent (ISO); else null. */
  afterMove: string | null;
  /** Part 5 (mig 648): a move promised a full refund (ticked, or the bill's old "cancels or moves" line), so a yes is the only
   *  answer. After an unticked move the club answers yes or no, knowing the event moved. */
  promised: boolean;
};
/** Part 2a, 2b, 3: what the club's Teams view and its windows need of a team's bill. Never a hold day. */
export type ClubTeamBill = {
  id: string; totalCents: number; dueOn: string; sent: boolean; receivedOn: string | null;
  version: number; owedCents: number; paidCents: number; waitingCents: number; uncoveredCents: number; backOwedCents: number;
  /** The amount the team said it sent and the club hasn't confirmed, and who said so when. */
  sentCents: number | null; sentOn: string | null; sentBy: string | null;
  adultCents: number; childCents: number;
  taxName: 'GST' | 'HST' | null; taxRateBp: number | null;
  policy: string | null; nextNoteNumber: string | null;
  /** Part 4: given back so far; the day the cancel ended this bill and the credit note it issued (84A, the cancelled page). */
  backGivenCents: number; cancelledOn: string | null;
};
export type ClubTeamList = {
  teamId: string | null; teamName: string;
  headCoaches: string[];
  answer: TeamListAnswer['answer'];
  signupId: string | null;
  sentAt: string | null; sentByName: string | null;
  /** When it said "Not coming as a team" (its last change); null otherwise. */
  notComingAt: string | null;
  /** Part 4 (mig 641, ask 84): when the event's cancel ended this sent list. Its people and bill stay on the cancelled event's one list
   *  until the clean-up (ruling 63); null otherwise. */
  endedAt: string | null;
  /** Still offered (on the listing while teams sign up). */
  offered: boolean;
  /** Last Remind the coach, if any. */
  remindedAt: string | null;
  /** The people of a SENT list (a saved draft's names never reach the club). Answers are choice words by question id. */
  people: ClubTeamPerson[];
  /** Part 2a (mig 629): the team's bill for this event, when a priced send made one and paid events are open. */
  bill: ClubTeamBill | null;
  /** Part 3: its open take-off request. */
  request: ClubTeamRequest | null;
};
export type ClubTeamSide = {
  /** Every offered team, and every team with a list (answered or not). Empty when the event takes no team lists and has none. */
  teams: ClubTeamList[];
  /** People coming on sent team lists. */
  onTeamLists: number;
  /** The pick-one questions a team answers, for the window and the export. */
  questions: { id: string; label: string }[];
};

/** The club's read of an event's team lists (any reader of Events; the route asks). */
export async function readClubTeamSide(orgId: string, event: ClubEvent, levels: readonly string[] | null = null): Promise<ClubTeamSide> {
  const [offered, rows, form] = await Promise.all([
    offeredTeams(orgId, event),
    fetchAll<TeamSignupRow>((a, b) => supabaseAdmin.from('club_event_signups').select(TEAM_COLUMNS)
      .eq('org_id', orgId).eq('event_id', event.id).eq('kind', 'team').order('created_at').order('id').range(a, b)),
    readEventSignupForm(event.id),
  ]);
  if (!offered.length && !rows.length) return { teams: [], onTeamLists: 0, questions: [] };
  const teamIds = [...new Set([...offered.map(t => t.id), ...rows.map(r => r.rep_team_id).filter((x): x is string => !!x)])];
  // A list the cancel ended keeps its people on the cancelled event's list (ask 84) until the clean-up.
  const sentIds = rows.filter(r => r.state === 'coming' || r.state === 'ended').map(r => r.id);
  const questions = teamListQuestions(form.questions);
  const [heads, peopleAll, notices, bills, openReqs, moves] = await Promise.all([
    headCoachesOf(orgId, teamIds),
    readTeamPeople(sentIds),
    supabaseAdmin.from('club_event_team_notices').select('rep_team_id, reminded_at').eq('event_id', event.id),
    paidEventsOpen() ? readTeamBills(orgId, { eventId: event.id }) : Promise.resolve([]),
    openRequestsOf(sentIds),
    movesOf(event.id),
  ]);
  // Part 3: a name in the team's draft (not sent) never reaches the club.
  const people = peopleAll.filter(x => x.pending !== 'add');
  // A team's bill belongs to its team (the list may change hands, never the bill): by team, else by the name it was sent under.
  const teamBillOf = (teamId: string | null, name: string) =>
    bills.find(x => (teamId ? x.teamId === teamId : x.teamId === null && x.teamName === name));
  const clubBillOf = (b: NonNullable<ReturnType<typeof teamBillOf>>): ClubTeamBill => {
    const one = b.lines.find(l => l.kind === 'person');
    const bill: ClubTeamBill = {
      id: b.id, totalCents: b.totalCents, dueOn: b.dueOn, sent: !!b.sent, receivedOn: b.received?.on ?? null,
      version: b.version, owedCents: b.owedCents, paidCents: b.paidCents, waitingCents: b.waitingCents, uncoveredCents: b.uncoveredCents,
      backOwedCents: b.backOwedCents, sentCents: b.sent?.amountCents ?? null, sentOn: b.sent?.on ?? null, sentBy: b.sent?.byName ?? null,
      adultCents: one?.eachCents ?? b.lines.find(l => l.kind === 'adult')?.eachCents ?? 0,
      childCents: one?.eachCents ?? b.lines.find(l => l.kind === 'child')?.eachCents ?? 0,
      taxName: b.taxName, taxRateBp: b.taxRateBp, policy: b.policy, nextNoteNumber: b.nextNoteNumber,
      backGivenCents: b.backGivenCents, cancelledOn: b.cancelledOn,
    };
    return bill;
  };
  if (notices.error) throw notices.error;
  const answers = await readTeamAnswers(people.map(x => x.id), questions.map(q => q.id));
  const choiceLabel = new Map(questions.flatMap(q => q.choices.map(c => [`${q.id}:${c.id}`, c.label] as const)));
  const reminded = new Map(((notices.data ?? []) as { rep_team_id: string; reminded_at: string | null }[]).map(n => [n.rep_team_id, n.reminded_at]));
  const offeredIds = new Set(offered.map(t => t.id));
  const nameOf = new Map(offered.map(t => [t.id, t.name]));
  const listOf = (r: TeamSignupRow | undefined, teamId: string | null): ClubTeamList => ({
    teamId, teamName: (teamId && nameOf.get(teamId)) || r?.team_name || '',
    headCoaches: teamId ? (heads.get(teamId) ?? []).map(h => h.name).filter((n): n is string => !!n) : [],
    answer: answerOf(r),
    // The club acts on a SENT list only (Remove a name); a draft's id never reaches it.
    signupId: r?.state === 'coming' ? r.id : null, sentAt: r?.sent_at ?? null, sentByName: r?.sent_by_name ?? null,
    notComingAt: r?.state === 'not_coming' ? r.updated_at : null,
    endedAt: r?.state === 'ended' ? r.ended_at ?? r.updated_at : null,
    offered: !!teamId && offeredIds.has(teamId), remindedAt: teamId ? reminded.get(teamId) ?? null : null,
    people: r && (r.state === 'coming' || r.state === 'ended') ? people.filter(x => x.signup_id === r.id).map(x => ({
      id: x.id, first: x.first_name, last: x.last_name, child: x.is_child, coming: x.coming, takenOff: !!x.taken_off_at,
      answers: Object.fromEntries(Object.entries(answers.get(x.id) ?? {}).map(([q, c]) => [q, choiceLabel.get(`${q}:${c}`) ?? ''])),
      asked: !!openReqs.get(r.id) && x.request_id === openReqs.get(r.id)!.id && x.coming && !x.taken_off_at,
    })) : [],
    ...(() => {
      const raw = teamBillOf(teamId, (teamId && nameOf.get(teamId)) || r?.team_name || '');
      const bill = raw ? clubBillOf(raw) : null;
      const q = r ? openReqs.get(r.id) : undefined;
      if (!q || !bill || r?.state !== 'coming') return { bill, request: null };
      const on = people.filter(x => x.signup_id === r.id && x.request_id === q.id && x.coming && !x.taken_off_at)
        .map(x => ({ id: x.id, name: `${x.first_name} ${x.last_name}`.trim(), child: x.is_child, cents: x.is_child ? bill.childCents : bill.adultCents }));
      return { bill, request: on.length ? {
        id: q.id, askedAt: q.asked_at, askedBy: q.asked_by_name, whole: q.whole, people: on,
        loweredCents: Math.min(on.reduce((n, x) => n + x.cents, 0), bill.owedCents), canAnswer: true,
        afterMove: afterMove(moves, r.sent_at),
        // The bill's own read (mig 648's rule, from its stored fixed line), so the answer window and the team's room agree.
        promised: !!raw?.moved?.promised,
      } : null };
    })(),
  });
  const teams: ClubTeamList[] = [
    ...offered.map(t => listOf(rows.find(r => r.rep_team_id === t.id), t.id)),
    // A list from a team no longer offered (or deleted) stays: nobody vanishes.
    ...rows.filter(r => !r.rep_team_id || !offeredIds.has(r.rep_team_id)).map(r => listOf(r, r.rep_team_id)),
  ];
  // A level-limited member answers only the teams in their levels (the rule answerTeamRequest enforces): the rest read as a fact
  // on the list, with no button and no call for attention.
  if (levels && teams.some(t => t.request)) {
    const inLevels = new Set((await readClubTeams(orgId, { repTeams: true })).filter(t => !!t.groupId && levels.includes(t.groupId)).map(t => t.id));
    for (const t of teams) if (t.request) t.request.canAnswer = !!t.teamId && inLevels.has(t.teamId);
  }
  return {
    teams,
    onTeamLists: teams.reduce((n, t) => n + (t.answer === 'sent' ? t.people.filter(x => x.coming).length : 0), 0),
    questions: questions.map(q => ({ id: q.id, label: q.label })),
  };
}

/** Part 4, part 5: the presses of Move this event, oldest first, each with its full-refund tick (club_event_moves). */
async function movesOf(eventId: string): Promise<EventMove[]> {
  return (await readEventMoves([eventId])).get(eventId) ?? [];
}

/** Mig 648's club_event_team_move_promised for one sent list: its bill's stored fixed line read here (a free list has none). */
async function teamPromisedAt(signupId: string, sentAt: string | null, moves: readonly EventMove[]): Promise<boolean> {
  if (!movesAfterSend(moves, sentAt).length) return false;
  const { data, error } = await supabaseAdmin.from('club_event_payments').select('refund_fixed_line')
    .eq('signup_id', signupId).not('team_name', 'is', null).maybeSingle();
  if (error) throw error;
  return teamMovePromised(moves, sentAt, data ? { line: (data as { refund_fixed_line: string | null }).refund_fixed_line } : null);
}

/** The latest move after a list was sent (club_event_team_after_move's rule): a team that sent after the move knew the new day. */
const afterMove = (moves: readonly EventMove[], sentAt: string | null): string | null =>
  movesAfterSend(moves, sentAt).pop()?.at ?? null;

/** Part 4 (review): an event a team sent a list for cancels through the paid door even with no money on it (a free event, a $0
 *  list), so club_event_team_cancel ends each list and each team is told. */
export async function eventHasTeamLists(orgId: string, eventId: string): Promise<boolean> {
  if (!isUuid(eventId)) return false;
  const { count, error } = await supabaseAdmin.from('club_event_signups').select('id', { count: 'exact', head: true })
    .eq('org_id', orgId).eq('event_id', eventId).eq('kind', 'team').in('state', ['coming', 'ended']);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/** Move this event's window (part 4, drawing tab 2): offered teams that haven't sent a list see the new day on their schedule. */
export async function readMoveTeams(orgId: string, event: ClubEvent): Promise<string[]> {
  // Only the offered teams and their rows: the whole team side (people, bills, requests) is not needed for a list of names.
  const [offered, rows] = await Promise.all([
    offeredTeams(orgId, event),
    fetchAll<TeamSignupRow>((a, b) => supabaseAdmin.from('club_event_signups').select(TEAM_COLUMNS)
      .eq('org_id', orgId).eq('event_id', event.id).eq('kind', 'team').order('created_at').order('id').range(a, b)),
  ]);
  const rowOf = new Map(rows.filter(r => r.rep_team_id).map(r => [r.rep_team_id!, r]));
  return offered.filter(t => { const a = answerOf(rowOf.get(t.id)); return a === 'none' || a === 'saved'; }).map(t => t.name);
}

/** `notTold`: the act landed, and everyone on the team has notifications paused. */
export type ClubTeamAct = { ok: true; notTold?: boolean } | { ok: false; status: number; error: string };
type Actor = { id: string | null; name: string };

/** A team in a level-limited member's levels (ruling 54), or any team for a member without levels. */
async function teamInLevels(orgId: string, teamId: string | null, levels: readonly string[] | null): Promise<boolean> {
  if (!levels) return true;
  if (!teamId) return false;
  const team = (await readClubTeams(orgId, { repTeams: true })).find(t => t.id === teamId);
  return !!team?.groupId && levels.includes(team.groupId);
}

/** What a window said a change comes to, in cents, or null when it sent none (the database then skips the ES070 check). */
function expectedCents(v: unknown): number | null {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : null;
}

/**
 * Remove a name (Session 2 drawing tab 6; part 3 tab 5, ask 78): the club takes one person off a sent team list. The name stays on
 * the team's list, unticked and marked; its answers go. On a BILLED list the bill is lowered as a yes to a request would lower it
 * (a credit note on a taxable bill; money held above it on Refund by hand), and the team's head coach and money people get one
 * email (as drawn). `expectCents`: what the question said the bill goes down by (a name taken off meanwhile refuses, ES070).
 */
export async function takeTeamPersonOff(org: Org, actor: Actor, eventId: string, signupId: string, personId: string,
  levels: readonly string[] | null, expectCents?: unknown): Promise<ClubTeamAct> {
  const gone: ClubTeamAct = { ok: false, status: 404, error: T.list.say.gone };
  if (!isUuid(eventId) || !isUuid(signupId) || !isUuid(personId)) return gone;
  const { data: s, error: sErr } = await supabaseAdmin.from('club_event_signups').select('rep_team_id')
    .eq('org_id', org.id).eq('event_id', eventId).eq('id', signupId).eq('kind', 'team').maybeSingle();
  if (sErr) throw sErr;
  if (!s || !(await teamInLevels(org.id, (s as { rep_team_id: string | null }).rep_team_id, levels))) return gone;
  const { data, error } = await supabaseAdmin.rpc('club_event_team_person_off', {
    p_org: org.id, p_event: eventId, p_signup: signupId, p_person: personId, p_actor: actor.id, p_actor_name: actor.name,
    p_expect: expectedCents(expectCents),
  });
  if (error?.code === 'ES070') return { ok: false, status: 409, error: BW.answer.moved };
  if (error) throw error;
  const out = data as { ok: boolean; teamId?: string | null; billed?: boolean; paymentId?: string | null; amountCents?: number; creditNote?: string | null; refundCents?: number } | null;
  if (!out?.ok) return gone;
  let notTold = false;
  if (out.teamId) {
    const event = await readClubEvent(org.id, eventId);
    if (event) {
      notTold = !await tellTeamAnswer(org, event, out.teamId, out.paymentId ?? null, 'off', {
        loweredCents: out.billed ? out.amountCents ?? 0 : 0, note: out.creditNote ?? null, refundCents: out.refundCents ?? 0, count: 1,
      }, actor.id);
    }
  }
  return { ok: true, notTold };
}

/** The club answers a team's take-off request (tab 4; rulings 56, 79, 80). `expectCents`: what the window said a yes lowers the
 *  bill by. One email to the team's head coach and money people with the answer. */
export async function answerTeamRequest(org: Org, actor: Actor, eventId: string, requestId: string, yes: boolean,
  levels: readonly string[] | null, expectCents?: unknown): Promise<ClubTeamAct> {
  const gone: ClubTeamAct = { ok: false, status: 409, error: BW.answer.gone };
  if (!isUuid(eventId) || !isUuid(requestId)) return gone;
  const { data: r, error: rErr } = await supabaseAdmin.from('club_event_team_requests').select('signup_id, club_event_signups ( rep_team_id )')
    .eq('org_id', org.id).eq('event_id', eventId).eq('id', requestId).maybeSingle();
  if (rErr) throw rErr;
  const teamId = (r as { club_event_signups: { rep_team_id: string | null } | null } | null)?.club_event_signups?.rep_team_id ?? null;
  if (!r || !(await teamInLevels(org.id, teamId, levels))) return gone;
  const { data, error } = await supabaseAdmin.rpc('club_event_team_request_answer', {
    p_org: org.id, p_request: requestId, p_yes: yes, p_actor: actor.id, p_actor_name: actor.name,
    p_expect: expectedCents(expectCents),
  });
  if (error?.code === 'ES071') return gone;
  if (error?.code === 'ES070') return { ok: false, status: 409, error: BW.answer.moved };
  // Part 4 (mig 641): the club moved the event after this list was sent, so a no is refused (Part 4 Session 4B ruling 2).
  if (error?.code === 'ES074') return { ok: false, status: 409, error: BW.moved.refused };
  if (error) {
    if ((error.message ?? '').startsWith('year_closed:')) return { ok: false, status: 409, error: BW.answer.moved };
    throw error;
  }
  const out = data as { gone?: true; teamId: string | null; paymentId: string | null; offAdults: number; offChildren: number; amountCents?: number; creditNote?: string | null; refundCents?: number };
  // Nothing was left on the request: the database closed it (Needs attention clears) and there is nothing to answer.
  if (out.gone) return gone;
  const event = await readClubEvent(org.id, eventId);
  let notTold = false;
  if (event && out.teamId) {
    notTold = !await tellTeamAnswer(org, event, out.teamId, out.paymentId, yes ? 'yes' : 'no', {
      loweredCents: yes ? out.amountCents ?? 0 : 0, note: yes ? out.creditNote ?? null : null, refundCents: yes ? out.refundCents ?? 0 : 0,
      count: out.offAdults + out.offChildren,
    }, actor.id);
  }
  return { ok: true, notTold };
}

/** Take the request back (ruling 79): a head coach of the team; the names stay on the list and the bill. */
export async function takeBackTeamRequest(orgId: string, eventId: string, teamId: string): Promise<ClubTeamAct> {
  if (!isUuid(eventId) || !isUuid(teamId)) return { ok: false, status: 404, error: T.list.say.gone };
  const { data, error } = await supabaseAdmin.rpc('club_event_team_request_take_back', { p_org: orgId, p_event: eventId, p_team: teamId });
  if (error) throw error;
  return (data as { ok: boolean } | null)?.ok ? { ok: true } : { ok: false, status: 409, error: BW.answer.gone };
}

/** The club's Needs attention: a team asked to take people off its billed list (until the club answers, or it is taken back). */
async function tellClubOfRequest(org: Org, eventId: string, team: Team, actorUserId: string | null): Promise<void> {
  try {
    const { data: s } = await supabaseAdmin.from('club_event_signups').select('id, sent_at')
      .eq('org_id', org.id).eq('event_id', eventId).eq('kind', 'team').eq('rep_team_id', team.id).maybeSingle();
    if (!s) return;
    const signup = s as { id: string; sent_at: string | null };
    const open = (await openRequestsOf([signup.id])).values().next().value as OpenRequest | undefined;
    if (!open) return;
    const { data: teamRow } = await supabaseAdmin.from('rep_teams').select('group_id').eq('org_id', org.id).eq('id', team.id).maybeSingle();
    // C5 (§668 call 9): only the people who can answer this team's level hear it.
    const [event, userIds, moves] = await Promise.all([
      readClubEvent(org.id, eventId),
      eventTeamMoneyPeople(org.id, (teamRow as { group_id: string | null } | null)?.group_id ?? null),
      movesOf(eventId),
    ]);
    if (!event || !userIds.length) return;
    // One notice per request: a later take-off joining the same request doesn't ring again.
    if (await hasRecentNotification(org.id, 'event_team_take_off_request', { requestId: open.id }, new Date(0).toISOString())) return;
    // Part 4 (drawing tab 2): on a list the club moved after it was sent, the notice says the club takes them off (no Say no).
    // Part 5 (mig 648): only when the move promised it; after an unticked move the request is an ordinary one.
    let body = BW.notice.body(team.name, open.asked_by_name);
    if (await teamPromisedAt(signup.id, signup.sent_at, moves)) {
      const { count } = await supabaseAdmin.from('club_event_signup_people').select('id', { count: 'exact', head: true })
        .eq('request_id', open.id).eq('coming', true).is('taken_off_at', null);
      body = BW.notice.bodyMoved(team.name, open.asked_by_name, count ?? 0, formatShortWeekdayDate(orgDayKey(open.asked_at)));
    }
    await notify({
      orgId: org.id, userIds, excludeUserIds: actorUserId ? [actorUserId] : [], eventType: 'event_team_take_off_request',
      title: BW.notice.title(event.name), body,
      link: eventNoticeHref(org.slug, eventId), metadata: { requestId: open.id, eventId, teamId: team.id },
    });
  } catch (e) {
    console.error('[club-event-team-list] the request notice did not go (the send landed):', e instanceof Error ? e.message : String(e));
  }
}

/**
 * Part 4's one reminder (drawing tab 2; the families' rule, Session 4B ruling 2): a team's take-off request on a list the club moved
 * after it was sent, still open 7 days after the move (or the ask, if later), puts ONE item in Needs attention for the people who can
 * answer that team. The database claims each request once (`reminded_at`); a reminder that did not go gives its claim back, so the
 * next daily run tries again. Never an email to the team.
 */
export async function remindMovedTeamRequests(now = new Date()): Promise<{ reminded: number }> {
  const { data, error } = await supabaseAdmin.rpc('club_event_team_reminders_due', { p_now: now.toISOString() });
  if (error) throw error;
  const due = (data ?? []) as { request_id: string; org_id: string; event_id: string; signup_id: string }[];
  const giveBack = (id: string) => supabaseAdmin.from('club_event_team_requests').update({ reminded_at: null }).eq('id', id)
    .then(r => { if (r.error) console.error('[club-event-team-list] a reminder claim was not released:', r.error.message); });
  let reminded = 0;
  for (const d of due) {
    try {
      const [{ data: org }, ev, { data: s }, { data: q }, { count }] = await Promise.all([
        supabaseAdmin.from('organizations').select('slug').eq('id', d.org_id).maybeSingle(),
        readClubEvent(d.org_id, d.event_id),
        supabaseAdmin.from('club_event_signups').select('team_name, rep_team_id, sent_at').eq('id', d.signup_id).eq('kind', 'team').maybeSingle(),
        supabaseAdmin.from('club_event_team_requests').select('asked_at, asked_by_name').eq('id', d.request_id).maybeSingle(),
        supabaseAdmin.from('club_event_signup_people').select('id', { count: 'exact', head: true })
          .eq('request_id', d.request_id).eq('coming', true).is('taken_off_at', null),
      ]);
      const sig = s as { team_name: string | null; rep_team_id: string | null; sent_at: string | null } | null;
      const req = q as { asked_at: string; asked_by_name: string | null } | null;
      if (!org || !ev || !sig || !req) { await giveBack(d.request_id); continue; }
      const { data: teamRow } = sig.rep_team_id
        ? await supabaseAdmin.from('rep_teams').select('group_id').eq('org_id', d.org_id).eq('id', sig.rep_team_id).maybeSingle()
        : { data: null };
      const userIds = await eventTeamMoneyPeople(d.org_id, (teamRow as { group_id: string | null } | null)?.group_id ?? null);
      if (!userIds.length) { await giveBack(d.request_id); continue; }
      // /legal S2: every request after a move is reminded; "can't be refused" only when a move promised a refund (mig 648).
      const promised = await teamPromisedAt(d.signup_id, sig.sent_at, await movesOf(ev.id));
      // The request's own kind of notice, so answering it clears this one too (Needs attention's resolver reads `requestId`).
      await notify({
        orgId: d.org_id, userIds, eventType: 'event_team_take_off_request',
        title: BW.notice.reminderTitle(ev.name),
        body: BW.notice.reminderBody(sig.team_name ?? '', (req.asked_by_name ?? '').trim() || 'A head coach', count ?? 0,
          formatShortWeekdayDate(orgDayKey(req.asked_at)), emailWhen(ev), ev.allDay, promised),
        link: eventNoticeHref(org.slug as string, ev.id), metadata: { requestId: d.request_id, eventId: ev.id, teamId: sig.rep_team_id, reminder: true },
      });
      reminded += 1;
    } catch (e) {
      console.error('[club-event-team-list] a team reminder did not go:', e instanceof Error ? e.message : String(e));
      await giveBack(d.request_id);
    }
  }
  return { reminded };
}

/**
 * The team's one email (and bell) when the club answers its request or takes a name off its billed list (ruling 80; /legal S12:
 * who sent it and why, a reply reaches a person; no names). To the team's head coaches and money people. Best-effort: the
 * club's answer has landed. False when everyone on the team has notifications paused, so the club can tell them itself. A credit note goes whole underneath (/accounting M1: the team's tax record of the lowered bill).
 */
async function tellTeamAnswer(org: Org, event: ClubEvent, teamId: string, paymentId: string | null, kind: 'yes' | 'no' | 'off',
  f: { loweredCents: number; note: string | null; refundCents: number; count: number }, actorUserId: string | null): Promise<boolean> {
  try {
    const [staff, reply, teamRow, policyRow] = await Promise.all([
      listActiveStaffForTeams([teamId]),
      replyPlanOf(org),
      supabaseAdmin.from('rep_teams').select('name').eq('org_id', org.id).eq('id', teamId).maybeSingle(),
      paymentId ? supabaseAdmin.from('club_event_payments').select('refund_policy').eq('id', paymentId).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    const people = staff.filter(isTeamMoneyMember);
    if (!people.length) return true;
    const team = (teamRow.data as { name: string } | null)?.name ?? '';
    const who = await resolveCoachUserIdentities(org.id, people.map(m => m.userId));
    const W = BW.told;
    const policy = ((policyRow.data as { refund_policy: string | null } | null)?.refund_policy ?? '').trim();
    const noteLines = kind !== 'no' && f.note && paymentId ? await teamNoteForEmail(org.id, paymentId, f.note) : null;
    const subject = kind === 'yes' ? W.yesSubject(org.name, event.name) : kind === 'no' ? W.noSubject(org.name, event.name) : W.offSubject(org.name, event.name);
    const lead = kind === 'yes' ? W.yesBody(org.name, f.count, event.name, team) : kind === 'no' ? W.noBody(org.name, f.count, event.name, team) : W.offBody(org.name, event.name, team);
    const link = `${SITE_URL}${moneySectionHref(`/${org.slug}/coaches/teams/${teamId}`, 'club')}`;
    const para = (t: string) => warmEmailParagraph(escapeHtml(t));
    const replyLine = reply.replyTo ? T.notice.replyTell(org.name) : reply.line;
    const html = wrap([
      para(T.notice.greeting),
      para(lead),
      ...(f.loweredCents > 0 ? [para(W.lowered(money(f.loweredCents), noteLines ? f.note : null))] : []),
      ...(f.refundCents > 0 ? [para(W.giveBack(org.name, money(f.refundCents)))] : []),
      ...(kind === 'no' && policy ? [para(W.policy(policy))] : []),
      ...(noteLines ? [warmEmailParagraph(noteLines.map(escapeHtml).join('<br>'))] : []),
      warmEmailButton(escapeHtml(W.link), escapeHtml(link)),
      warmEmailSmall(escapeHtml(`${W.because(org.name, team)} ${replyLine}`)),
    ].join(''));
    await notify({
      orgId: org.id, eventType: 'club_event_team_answer',
      title: kind === 'yes' ? W.bellYes(org.name) : kind === 'no' ? W.bellNo(org.name) : W.bellOff(org.name),
      body: W.bellBody(event.name), userIds: people.map(m => m.userId), excludeUserIds: actorUserId ? [actorUserId] : [],
      link: moneySectionHref(`/${org.slug}/coaches/teams/${teamId}`, 'club'),
      metadata: { teamId, eventId: event.id, paymentId },
    }).catch(e => console.error('[club-event-team-list] the answer bell failed (the answer landed):', e));
    const reach = await noticeReach(org.id, people.map(m => m.userId));
    await Promise.all(people.flatMap(m => {
      const email = who.get(m.userId)?.email;
      return email && reach(m.userId, 'club_event_team_answer') === 'email' ? [sendEmail(email, subject, html, { kind: 'club_event_team_answer', orgId: org.id, replyTo: reply.replyTo })
        .catch(e => console.error('[club-event-team-list] an answer email failed (the answer landed):', e))] : [];
    }));
    return people.some(m => reach(m.userId, 'club_event_team_answer') !== 'held');
  } catch (e) {
    console.error('[club-event-team-list] telling the team failed (the answer landed):', e instanceof Error ? e.message : String(e));
    return true;
  }
}

export { bothListNames } from './club-event-team-match';

