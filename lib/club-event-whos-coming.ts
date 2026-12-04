/**
 * WHO'S COMING — what the club's card and its files say, shaped once (Board Ready Stage 5 Part 3 Session 3B; ruling 5,
 * drawing tab 7). PURE and client-safe, so the card, the export and the unit tests read one statement of:
 *   · the names line under a sign-up's contact: first names, adults then children ("Daniel, Ngozi (adults), Ada, Tobi
 *     (children)"). Full names are in the sign-up's window and the files. (The drawing's first row shows "Priya Shah";
 *     every other row shows first names, so first names it is — said out loud in the plan.)
 *   · the answer columns: up to three of the club's own questions that aren't about health, in the form's order (house
 *     league's rule); a For each person answer reads the coming people's answers with repeats counted ("2 Fish, 2 Kids’
 *     pasta").
 *   · the files: one row per person coming, a Once per sign-up answer on each of its people's rows.
 * A health answer is never in anything here unless the caller passes the ones `./health` gave it.
 */
import { answerKey } from './club-event-signup';
import { ANSWER_COLUMNS_MAX } from './club-form-staff-words';
import { EVENTS_WORDS } from './club-events-words';
import type { ClubSignup, WhosComing } from './club-event-signup-server';

const W = EVENTS_WORDS.whosComing;

export type WhosComingQuestion = WhosComing['questions'][number];

/** The table's answer columns: up to three of the club's questions that aren't about health, in the form's order. */
export const answerColumns = (questions: readonly WhosComingQuestion[]): WhosComingQuestion[] =>
  questions.filter(q => !q.health).slice(0, ANSWER_COLUMNS_MAX);

export const comingPeople = (s: Pick<ClubSignup, 'state' | 'people'>) => (s.state === 'coming' ? s.people.filter(p => p.coming) : []);

/** "Priya (adult), Maya (child)": the people a sign-up names, first names, adults then children. */
export function namesLine(people: readonly { firstName: string; child: boolean }[]): string {
  return W.names(people.filter(p => !p.child).map(p => p.firstName), people.filter(p => p.child).map(p => p.firstName));
}

/** One answer column's cell for a sign-up. For each person: the coming people's answers, repeats counted. */
export function answerCell(q: WhosComingQuestion, s: Pick<ClubSignup, 'state' | 'people' | 'answers'>): string {
  if (q.asked === 'once') return s.answers[answerKey(null, q.id)] ?? '';
  const counts = new Map<string, number>();
  for (const p of comingPeople(s)) {
    const a = s.answers[answerKey(p.position, q.id)];
    if (a) counts.set(a, (counts.get(a) ?? 0) + 1);
  }
  return [...counts].map(([a, n]) => (n > 1 ? `${n} ${a}` : a)).join(', ');
}

export type ExportPersonRow = Record<string, string>;

/**
 * The files' rows: one per person coming, with their sign-up's contact and reference, and an answer column per question
 * (`health`: the health answers the logged route returned, keyed by sign-up; absent = no health column has a value).
 */
export function exportPersonRows(data: Pick<WhosComing, 'signups' | 'questions'>, signedUpDay: (iso: string) => string,
  health: Record<string, Record<string, string>> = {}): ExportPersonRow[] {
  // A family still on the payment page has not signed up yet: it is on the list, never in a file.
  return data.signups.filter(s => s.state === 'coming' && !s.paying).flatMap(s => comingPeople(s).map(p => ({
    firstName: p.firstName,
    lastName: p.lastName,
    adultOrChild: p.child ? W.window.child : W.window.adult,
    signup: s.contactName,
    contactEmail: s.contactEmail,
    signedUp: signedUpDay(s.createdAt),
    reference: s.ref,
    ...Object.fromEntries(data.questions.map(q => {
      const key = answerKey(q.asked === 'once' ? null : p.position, q.id);
      return [`a:${q.id}`, (q.health ? health[s.id]?.[key] : s.answers[key]) ?? ''];
    })),
  })));
}
