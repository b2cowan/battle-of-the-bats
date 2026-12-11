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
 * refund words apply). Showing and paying the bill is part 2; changing a billed list is part 3 (until then ES067 refuses it).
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
import { readClubEvent, readClubEvents, readEventListings } from './club-events-server';
import { readClubTeams } from './club-schedule-server';
import { readEventSignupForm } from './club-event-signup-server';
import { signupByDay, signupClosesAt } from './club-event-signup';
import { listActiveHeadCoachesForTeams, listActiveStaffForTeams, resolveMembershipCapabilities } from './coach-membership';
import { staffKindWord, type CoachCapabilities } from './coach-capabilities';
import { getActiveRepProgramYear, getRepRosterPlayers, resolveCoachUserIdentities } from './db';
import { clubPublicContact } from './club-email-context';
import { familyReplyPlan } from './email-club-identity';
import { formatShortWeekdayDate, formatStoredDate, orgDayKey } from './timezone';
import { escapeHtml, sendEmail, wrap, SITE_URL } from './email';
import { warmEmailButton, warmEmailParagraph, warmEmailSmall } from './email-envelope-warm';
import { notify } from './notify';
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
};
const TEAM_COLUMNS = 'id, event_id, rep_team_id, team_name, state, sent_at, sent_by_name, updated_at';
/** A team row's answer: the one reading the coach's chip and the club's Teams view share. */
const answerOf = (r: TeamSignupRow | null | undefined): TeamListAnswer['answer'] =>
  !r ? 'none' : r.state === 'coming' ? 'sent' : r.state === 'not_coming' ? 'not_coming' : r.state === 'saved' ? 'saved' : 'none';
type TeamPersonRow = {
  id: string; signup_id: string; position: number; first_name: string; last_name: string; is_child: boolean; coming: boolean;
  source: 'player' | 'contact' | 'staff' | 'added'; roster_player_id: string | null; staff_user_id: string | null; list_key: string;
  taken_off_at: string | null;
};
const TEAM_PERSON_COLUMNS = 'id, signup_id, position, first_name, last_name, is_child, coming, source, roster_player_id, staff_user_id, list_key, taken_off_at';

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
  const people = row ? await readTeamPeople([row.id]) : [];
  const state = teamStateOf(event, p.team.id, row, listings.get(event.id)?.repTeams ?? null, people.filter(x => x.coming).length, now);
  if (!state) return null;
  const questions = teamListQuestions(form.questions);
  const [answers, ids] = await Promise.all([
    readTeamAnswers(people.map(x => x.id), questions.map(q => q.id)),
    resolveCoachUserIdentities(p.orgId, staffRows.map(m => m.userId)),
  ]);
  const byKey = new Map(people.map(x => [x.list_key, x]));
  const ticked = (key: string) => !!byKey.get(key)?.coming;
  const takenOff = (key: string) => !!byKey.get(key)?.taken_off_at;
  const answersOf = (key: string) => { const x = byKey.get(key); return x ? answers.get(x.id) ?? {} : {}; };
  /** A person as the list stored them (someone who left the roster or staff, a contact no longer on it, a name typed in). */
  const stored = (x: TeamPersonRow): ListPerson => ({
    key: x.list_key, first: x.first_name, last: x.last_name, child: x.is_child, ticked: x.coming, takenOff: !!x.taken_off_at,
    sub: x.is_child ? T.list.child : T.list.adult, answers: answersOf(x.list_key),
  });

  const active = roster.filter(r => r.status === 'active');
  const players: ListPerson[] = active.map(r => {
    const key = `p:${r.id}`;
    return { key, first: namePart(r.playerFirstName), last: namePart(r.playerLastName), child: true, ticked: ticked(key), takenOff: takenOff(key), sub: T.list.child, answers: answersOf(key) };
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
    contactMap.set(key, { key, first: namePart(first), last: namePart(last), child: false, ticked: ticked(key), takenOff: takenOff(key), sub: T.list.contactOf(kids), answers: answersOf(key) });
  }
  // A contact on the list who isn't on the roster any more still shows (nobody vanishes).
  for (const x of people.filter(y => y.source === 'contact' && !contactMap.has(y.list_key))) contactMap.set(x.list_key, stored(x));
  const contacts = [...contactMap.values()];
  // /legal re-check: a staff member is listed by the name on their account, never by their email address; one with no name
  // isn't offered (the team adds them by name).
  const staff: ListPerson[] = staffRows.filter(m => !!ids.get(m.userId)?.displayName?.trim()).map(m => {
    const key = `s:${m.userId}`;
    const n = splitName(ids.get(m.userId)!.displayName!);
    return { key, ...n, child: false, ticked: ticked(key), takenOff: takenOff(key), sub: staffKindWord(resolveMembershipCapabilities(m), m.staffKind), answers: answersOf(key) };
  });
  // Players and staff who left still show while they are on the list.
  for (const x of people.filter(y => (y.source === 'player' || y.source === 'staff') && !players.some(q => q.key === y.list_key) && !staff.some(q => q.key === y.list_key))) {
    (x.source === 'player' ? players : staff).push(stored(x));
  }
  const added = people.filter(x => x.source === 'added').map(stored);
  const headCoaches = staffRows.filter(m => m.coachRole === 'head_coach')
    .map(m => ids.get(m.userId)?.displayName ?? null).filter((n): n is string => !!n);

  const sent = state.answer === 'sent';
  const bill = bills[0] ?? null;
  const shut: CoachTeamListView['shut'] = event.cancelledAt ? 'cancelled' : !takesTeamLists(event) || !state.open && now < signupClosesAt(event) ? 'not_offered' : !state.open ? 'closed' : null;
  const canSend = p.capabilities.isHeadCoach;
  const mine = people.filter(x => x.coming).length;
  const others = Number(coming.data ?? 0) - (sent ? mine : 0);
  const view: CoachTeamListView = {
    event: { name: event.name, when: emailWhen(event), where: event.location },
    club: p.clubName,
    foodContact: contact,
    closesDay: event.signup.closesOn ? formatShortWeekdayDate(event.signup.closesOn) : null,
    answer: state.answer, sentDay: state.sentDay, sentByName: row?.sent_by_name ?? null,
    shut,
    // Ruling 37: a sent list, and a "not coming" answer, change only at a head coach's hand.
    // Part 2a: a billed list stays as it is until part 3 (ES067 refuses a change; the window says so instead of failing a save).
    canEdit: !shut && !bill && ((!sent && state.answer !== 'not_coming') || canSend),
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
  orgId: string; org: EntitlementOrg; clubName: string; team: Team; eventId: string; capabilities: CoachCapabilities; userId: string; userName: string | null;
  act: ListAct; people: unknown; answers: unknown;
  /** Part 2a: what the send question showed (total, tax, policy, the event's stamp); checked in the lock. */
  expect?: unknown;
}): Promise<SaveListResult> {
  const read = await readList({ orgId: p.orgId, org: p.org, clubName: p.clubName, team: p.team, eventId: p.eventId, capabilities: p.capabilities, withSendBill: p.act === 'send' });
  if (!read) return { ok: false, status: 404, error: T.list.say.gone };
  const { view } = read;
  const shut = listShutWords(view.shut, view.closesDay, p.clubName);
  if (shut) return { ok: false, status: 409, error: shut };
  const sent = view.answer === 'sent';
  if ((p.act !== 'save' || sent || view.answer === 'not_coming') && !p.capabilities.isHeadCoach) {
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
  if (p.act === 'send' && out.length === 0) return { ok: false, status: 409, error: T.list.nothingTicked };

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
  if (p.act === 'send' && view.sendBill && !('expectTotal' in stamps && 'expectWhen' in stamps)) {
    return { ok: false, status: 409, error: changedWords('ES014', view, p.clubName, out), view };
  }
  // The send's tax rate is the one its question showed (read once); a free event carries none and the database ignores it.
  const taxArgs = view.sendBill ? (view.sendBill.tax ? { taxRateBp: view.sendBill.tax.bp, taxName: view.sendBill.tax.name } : {}) : await paidPlaceArgs(p.orgId);
  const bill = p.act === 'send'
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
    if (error.code === 'ES067') return { ok: false, status: 409, error: BW.billed(p.clubName) };
    if (error.code === 'ES013') return { ok: false, status: 409, error: BW.notReady(p.clubName) };
    // Part 2a: something the question showed moved meanwhile. Nothing was sent; the question redraws with the new view.
    if (error.code === 'ES014' || error.code === 'ES015' || error.code === 'ES016') {
      const fresh = await readCoachTeamList({ orgId: p.orgId, org: p.org, clubName: p.clubName, team: p.team, eventId: p.eventId, capabilities: p.capabilities, withSendBill: true });
      return { ok: false, status: 409, error: changedWords(error.code, fresh, p.clubName, out), ...(fresh ? { view: fresh } : {}) };
    }
    throw error;
  }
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

/** Tell one team's head coaches: a bell and an email each. Best-effort (the club's save has landed). True when anyone was told. */
async function tellTeam(org: Org, event: ClubEvent, team: OfferedTeam, heads: { userId: string; email: string | null }[], actorUserId: string | null, remind: boolean, reply: ReplyPlan): Promise<boolean> {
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
    if (!h.email) continue;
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
 * told once. A team told before is never told again by a save; a team with no head coach yet is told when it gets one and the
 * club next finishes editing. Never for a cancelled or past event. Returns the number of teams told.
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
  let n = 0;
  for (const t of fresh) {
    const mine = heads.get(t.id) ?? [];
    if (!mine.length) continue;
    // Claim first (a second Done editing at the same moment tells nobody twice), then tell.
    const { error: claim } = await supabaseAdmin.from('club_event_team_notices')
      .insert({ event_id: eventId, rep_team_id: t.id, org_id: org.id });
    if (claim) { if (claim.code === '23505') continue; throw claim; }
    if (await tellTeam(org, event, t, mine, actorUserId, false, reply)) n += 1;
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
  const { error: up } = await supabaseAdmin.from('club_event_team_notices')
    .upsert({ event_id: eventId, rep_team_id: teamId, org_id: org.id, reminded_at: now, ...(data ? {} : { told_at: now }) }, { onConflict: 'event_id,rep_team_id' });
  if (up) throw up;
  await tellTeam(org, event, team, heads, actorUserId, true, reply);
  return { ok: true };
}

// ── The club's side: Who's coming (drawing tab 6, ruling 57) ──────────────────────────────────────────────────────────

export type ClubTeamPerson = { id: string; first: string; last: string; child: boolean; coming: boolean; takenOff: boolean; answers: Record<string, string> };
export type ClubTeamList = {
  teamId: string | null; teamName: string;
  headCoaches: string[];
  answer: TeamListAnswer['answer'];
  signupId: string | null;
  sentAt: string | null; sentByName: string | null;
  /** When it said "Not coming as a team" (its last change); null otherwise. */
  notComingAt: string | null;
  /** Still offered (on the listing while teams sign up). */
  offered: boolean;
  /** Last Remind the coach, if any. */
  remindedAt: string | null;
  /** The people of a SENT list (a saved draft's names never reach the club). Answers are choice words by question id. */
  people: ClubTeamPerson[];
  /** Part 2a (mig 629): the team's bill for this event, when a priced send made one and paid events are open. Never a hold day. */
  bill: { id: string; totalCents: number; dueOn: string; sent: boolean; receivedOn: string | null } | null;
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
export async function readClubTeamSide(orgId: string, event: ClubEvent): Promise<ClubTeamSide> {
  const [offered, rows, form] = await Promise.all([
    offeredTeams(orgId, event),
    fetchAll<TeamSignupRow>((a, b) => supabaseAdmin.from('club_event_signups').select(TEAM_COLUMNS)
      .eq('org_id', orgId).eq('event_id', event.id).eq('kind', 'team').order('created_at').order('id').range(a, b)),
    readEventSignupForm(event.id),
  ]);
  if (!offered.length && !rows.length) return { teams: [], onTeamLists: 0, questions: [] };
  const teamIds = [...new Set([...offered.map(t => t.id), ...rows.map(r => r.rep_team_id).filter((x): x is string => !!x)])];
  const sentIds = rows.filter(r => r.state === 'coming').map(r => r.id);
  const questions = teamListQuestions(form.questions);
  const [heads, people, notices, bills] = await Promise.all([
    headCoachesOf(orgId, teamIds),
    readTeamPeople(sentIds),
    supabaseAdmin.from('club_event_team_notices').select('rep_team_id, reminded_at').eq('event_id', event.id),
    paidEventsOpen() ? readTeamBills(orgId, { eventId: event.id }) : Promise.resolve([]),
  ]);
  // A team's bill belongs to its team (the list may change hands, never the bill): by team, else by the name it was sent under.
  const billOf = (teamId: string | null, name: string) => {
    const b = bills.find(x => (teamId ? x.teamId === teamId : x.teamId === null && x.teamName === name));
    return b ? { id: b.id, totalCents: b.totalCents, dueOn: b.dueOn, sent: !!b.sent, receivedOn: b.received?.on ?? null } : null;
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
    offered: !!teamId && offeredIds.has(teamId), remindedAt: teamId ? reminded.get(teamId) ?? null : null,
    people: r && r.state === 'coming' ? people.filter(x => x.signup_id === r.id).map(x => ({
      id: x.id, first: x.first_name, last: x.last_name, child: x.is_child, coming: x.coming, takenOff: !!x.taken_off_at,
      answers: Object.fromEntries(Object.entries(answers.get(x.id) ?? {}).map(([q, c]) => [q, choiceLabel.get(`${q}:${c}`) ?? ''])),
    })) : [],
    bill: billOf(teamId, (teamId && nameOf.get(teamId)) || r?.team_name || ''),
  });
  const teams: ClubTeamList[] = [
    ...offered.map(t => listOf(rows.find(r => r.rep_team_id === t.id), t.id)),
    // A list from a team no longer offered (or deleted) stays: nobody vanishes.
    ...rows.filter(r => !r.rep_team_id || !offeredIds.has(r.rep_team_id)).map(r => listOf(r, r.rep_team_id)),
  ];
  return {
    teams,
    onTeamLists: teams.reduce((n, t) => n + t.people.filter(x => x.coming).length, 0),
    questions: questions.map(q => ({ id: q.id, label: q.label })),
  };
}

/** Remove a name (drawing tab 6): the club takes one person off a sent team list. The name stays on the team's list, unticked and
 *  marked; its answers go. ⚠ Session 3 part 1 (mig 628): on a BILLED list the bill is NOT changed by this (part 3 brings the
 *  credit); the club chose the removal and the bill stays as sent until then. The send's row locks keep a removal crossing a send
 *  honest: it waits for the send, so the bill and the list can never disagree by a half-made write. */
export async function takeTeamPersonOff(orgId: string, eventId: string, signupId: string, personId: string): Promise<boolean> {
  if (!isUuid(eventId) || !isUuid(signupId) || !isUuid(personId)) return false;
  const { data: s, error: sErr } = await supabaseAdmin.from('club_event_signups').select('id')
    .eq('org_id', orgId).eq('event_id', eventId).eq('id', signupId).eq('kind', 'team').eq('state', 'coming').maybeSingle();
  if (sErr) throw sErr;
  if (!s) return false;
  const { data, error } = await supabaseAdmin.from('club_event_signup_people')
    .update({ coming: false, taken_off_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('signup_id', signupId).eq('id', personId).eq('coming', true).select('id');
  if (error) throw error;
  if (!data?.length) return false;
  const { error: aErr } = await supabaseAdmin.from('club_form_answers').delete().eq('subject_table', 'club_event_signup_people').eq('subject_id', personId);
  if (aErr) throw aErr;
  return true;
}

export { bothListNames } from './club-event-team-match';

