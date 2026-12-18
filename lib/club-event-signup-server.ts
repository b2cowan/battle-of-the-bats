import 'server-only';
/**
 * A CLUB EVENT'S FREE SIGN-UP — the server's one door (Board Ready Stage 5 Part 3 Session 3; rulings 5, 6 and 11, all A
 * 2026-11-28; Session 3's calls 2026-11-29). Every read and write of `club_event_signups` / `club_event_signup_people` goes
 * through here (mig 569's functions do the writes; this file proves the request first). The public callers reach the event
 * only through `lib/club-event-public-server.ts` (the page rule and an Everyone event), so a Club staff event, a plan without
 * Events and the hold never get this far.
 *
 *   · ruling 5 — no account: a signed link (`lib/club-event-signup-link.ts`) is the family's only key, and the email carries
 *     only it. Spots are counted live and checked again inside the event's row lock on the press.
 *   · ruling 5 — Your sign-up shows first names only; the family can change answers while it is open, and say Can't come
 *     anymore until the event starts. The link stops 30 days after the event.
 *   · ruling 6 — the clean-up (`club_event_signup_sweep`) runs in the shipped six-hourly job.
 *   · Session 3 call 1 — the bot check is the throttles plus a hidden trap field (the routes), no outside service.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { escapeHtml } from './email';
import { sendTransactionalEmail } from './platform-email-templates';
import { readClubEmailOrg, systemMailFace } from './club-email-context';
import { warmEmailButton, warmEmailDocument, warmEmailHeading, warmEmailParagraph, warmEmailSmall } from './email-envelope-warm';
import { familySenderName } from './email-club-identity';
import { sendFamilyServiceBatch } from './family-email';
import { emptySignupFormView, eventFormId, readChoices, signupFormView } from './club-form-server';
import { answerCellText } from './club-form-staff-words';
import { accountNoticeFootnoteHtml } from './family-mail-footer';
import { checkAnswers, type AnswerOut, type SignupFormView, type SignupQuestion } from './club-form-signup';
import { eventSignupPath, eventSignupToken, payLinkSecret, readEventSignupToken } from './club-event-signup-link';
import {
  EVENT_SIGNUP_WORDS as SW, answerDisplay, answerKey, checkSignupPeople, signupBox, SIGNUP_PEOPLE_MAX, eventStillEmails, familyActsUntil, signupClosesAt, signupEmailSmall, signupLinkWorks, signupSendAgainRefusal, type SignupBox, type SignupDraftErrors,
} from './club-event-signup';
import { emailWhen, eventWhenLine, eventWhenStamp } from './club-events';
import { formatGstNumber } from './club-sponsorships';
import { readClubEvent, readEndTimeChangedAt } from './club-events-server';
import { EVENTS_WORDS } from './club-events-words';
import type { ClubEvent } from './club-events';
import { formatShortWeekdayDate, tournamentToday } from './timezone';
import { endSentence } from './utils';
import { paidEventsOpen } from './paid-events-open';
import { refundSourceShows } from './refund-words';
import { readRefundWords } from './refund-words-server';
import type { EntitlementOrg } from './module-entitlements';
import { heldUntilDay, holdDay, isPriced, taxInside } from './club-event-price';
import { PAID_WORDS as PW, fixedRefundLine, keptFixedRefundLine, linePromisesMoveRefund } from './club-event-paid-words';
import { EVENT_LINK_WORDS, MOVE_WORDS } from './club-event-move-words';
import { questionsLine } from './club-event-refund-words';
import { markReleaseEmailed, readClubMailingAddress, releaseRunOutHolds, paidPlaceArgs, readBoxPricing, readPayingNow, readPublicPaidTerms, readSignupMoney, type PublicPaidTerms, type SignupMoney } from './club-event-money-server';
import { eventCharge, type EventCharge, type PayRail } from './club-event-card';
import { openEventPage, readEventCardClub } from './club-event-card-server';
import { randomBytes } from 'crypto';
import { canonicalAppOrigin } from './app-origin';
import { placeSignup, type SignupStatus, type SignupStoredState, type SignupView } from './club-event-signup-views';
import { refundAmountCents } from './club-event-refund';
import type { DisputeRecord } from './online-payment-dispute';

/** Asked lazily, as house league's pages do: the landing (and Stripe) stay out of this module's graph until a debit is clearing. */
async function settleOverdueDebits(at: { eventId: string }): Promise<void> {
  await (await import('./bank-debit-overdue')).settleOverdueDebits(at);
}

type Org ={ id: string; name: string; slug: string };
const CW = EVENTS_WORDS.whosComing.say;

/** People coming on an event (mig 569 `club_event_people_coming`): the one count spots, the box and the club read. */
export async function readPeopleComing(eventId: string): Promise<number> {
  const { data, error } = await supabaseAdmin.rpc('club_event_people_coming', { p_event: eventId });
  if (error) throw error;
  return Number(data ?? 0);
}

/** People coming on many events in ONE read (mig 659 `club_event_people_coming_many`, which wraps the count above), for a
 *  page that shows a box per event (the club home's Open now; Lighter page loads Stage 3). Counted at this request. */
export async function readPeopleComingMany(eventIds: readonly string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (eventIds.length === 0) return out;
  const { data, error } = await supabaseAdmin.rpc('club_event_people_coming_many', { p_events: eventIds });
  if (error) throw error;
  for (const row of (data ?? []) as { event_id: string; coming: number }[]) out.set(row.event_id, Number(row.coming ?? 0));
  return out;
}

async function anySignup(eventId: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin.from('club_event_signups').select('id', { count: 'exact', head: true }).eq('event_id', eventId);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/** The event page's box, counted now (ruling 5: "spots computed live"). An event with no sign-up reads nothing. A priced event
 *  (Part 4) carries its price, or reads closed while paid events are closed or it isn't ready — never free.
 *  `counted`: the page's counts, read together at this request (`readPeopleComingMany`); without it the box reads its own. */
export async function readSignupBox(event: ClubEvent, orgId: string, now = new Date().toISOString(),
  counted?: ReadonlyMap<string, number>): Promise<SignupBox> {
  // Part 5 (ruling 34): an event only teams sign up for has no family box.
  if (event.shownTo !== 'everyone' || event.cancelledAt || event.signup.who === 'team') return { kind: 'none' };
  // Unticked, the box only says whether anyone ever signed up; ticked, it counts the people.
  if (!event.signup.on) return signupBox(event, 0, now, await anySignup(event.id));
  // Once closed, the count and the price change nothing: the club home asks this for every event on Open now.
  if (now >= signupClosesAt(event)) return signupBox(event, 0, now);
  const priced = isPriced(event.paid) && paidEventsOpen();
  const pricing = await readBoxPricing(orgId, event, priced ? await readEventCardClub(orgId) : { kind: 'records' });
  if (event.signup.spots == null) return signupBox(event, 0, now, false, pricing);
  // An event the page's read did not answer counts on its own: never a guessed 0 (that would read a full event as open).
  const coming = counted?.get(event.id) ?? await readPeopleComing(event.id);
  const box = signupBox(event, coming, now, undefined, pricing);
  // Session 3 (/legal MUST 7): full only while families are on the card page reads "Full for now", never "Sold out".
  if (box.kind === 'full' && priced && (await readPayingNow(orgId, event.id)).people > 0) return { ...box, forNow: true };
  return box;
}

/** The club's questions as the family meets them (no counts, no draft-board mark), or none before the form exists. */
export async function readEventSignupForm(eventId: string): Promise<SignupFormView> {
  const formId = await eventFormId(eventId);
  return formId ? signupFormView(formId) : emptySignupFormView();
}

/** A family's reference: eight characters they can read back, to quote to the club (it opens nothing). */
const newReference = (): string => randomBytes(4).toString('hex').toUpperCase();

/** `check`: a priced event's "Check your sign-up" press — everything is proved and the total said, nothing is placed.
 *  `expectTotal`: "Hold my spots" says the total the family read, so a price changed meanwhile is shown again, never charged. */
export type PlaceBody = { people?: unknown; contact?: unknown; answers?: unknown; stamp?: unknown; check?: unknown; expectTotal?: unknown; expectTax?: unknown;
  /** The refund words the check step showed (refund wording per source): different now = shown again, never held. */
  refundWords?: unknown;
  /** Session 3: the button pressed at a club that takes cards ("card" | "bank_debit"), and the cents it said. */
  rail?: unknown; expectCharge?: unknown;
  /** Part 4 Session 5: the day-and-place stamp the check step showed (`eventWhenStamp`); different now = the club moved the event while the page was open. */
  expectWhen?: unknown };

/** The check step (Part 4 drawing tab 3), worked on the server from the event as it is now. */
export type CheckView = {
  people: { firstName: string; child: boolean; cents: number }[];
  contact: { name: string; email: string };
  totalCents: number;
  taxCents: number;
  taxName: 'GST' | 'HST' | null;
  /** A $0.00 total is free (ruling 6): no hold, no policy, the button reads "Sign up". */
  free: boolean;
  /** Null when the club releases spots by hand (mig 644). */
  heldUntilDay: string | null;
  policy: string;
  /** Session 3: a club that takes cards — one button per way to pay, each with its own figures (ruling 3). Null: Hold my spots. */
  pay: null | { card: EventCharge; bank: EventCharge | null };
  /** Part 4 Session 5: the day and place as the family reads them now, and the stamp the press sends back (`eventWhenStamp`). */
  when: string; where: string; whenStamp: string;
};

/** After "Hold my spots" (drawing tab 3's last screen). */
export type HeldView = { people: number; totalCents: number; heldUntilDay: string | null; howToPay: string };

type AnswerRow = { question_id: string; subject_id: string | null; value_text: string | null; value_choice_ids: string[] | null; value_bool: boolean | null; value_date: string | null };

const readAnswerRows = (submissionId: string) => fetchAll<AnswerRow>((a, b) => supabaseAdmin
  .from('club_form_answers').select('question_id, subject_id, value_text, value_choice_ids, value_bool, value_date')
  .eq('submission_id', submissionId).order('id').range(a, b));

const answerValue = (a: AnswerRow) => ({
  ...(a.value_text != null ? { text: a.value_text } : {}), ...(a.value_choice_ids ? { choiceIds: a.value_choice_ids } : {}),
  ...(a.value_bool != null ? { bool: a.value_bool } : {}), ...(a.value_date ? { date: a.value_date } : {}),
});

type RawAnswer = { questionId: string; person?: number | null; text?: string; choiceIds?: string[]; bool?: boolean | null; date?: string };
const rawAnswers = (v: unknown): RawAnswer[] =>
  (Array.isArray(v) ? v.filter((a): a is RawAnswer => !!a && typeof a === 'object' && typeof (a as RawAnswer).questionId === 'string').slice(0, SIGNUP_PEOPLE_MAX * 200) : []);

/** Check the club's questions for each person and once (the shipped checker; the person's first name in its words).
 *  `kept` names the places where a stored health answer stands (Change your answers): the request isn't asked for them. */
function checkEventAnswers(questions: readonly SignupQuestion[], people: readonly { firstName: string; position: number }[], raw: RawAnswer[], kept: ReadonlySet<string> = new Set()):
  { answers: (AnswerOut & { person: number | null })[]; errors: Record<string, string> } {
  const asked = (person: number | null) => questions.filter(q => q.asked === (person == null ? 'once' : 'per_subject') && !kept.has(answerKey(person, q.id)));
  const out: (AnswerOut & { person: number | null })[] = [];
  let errors: Record<string, string> = {};
  for (const p of people) {
    const mine = raw.filter(a => a.person === p.position);
    const c = checkAnswers(asked(p.position), mine, p.firstName, qid => answerKey(p.position, qid));
    out.push(...c.answers.map(a => ({ ...a, person: p.position })));
    errors = { ...errors, ...c.errors };
  }
  const c = checkAnswers(asked(null), raw.filter(a => a.person == null), null, qid => answerKey(null, qid));
  out.push(...c.answers.map(a => ({ ...a, person: null })));
  return { answers: out, errors: { ...errors, ...c.errors } };
}

export type PlaceResult =
  | { ok: true; ref: string; firstNames: string[]; email: string; token: string | null; emailSent: boolean; held: HeldView | null }
  | { ok: 'check'; check: CheckView }
  /** Session 3: the spots are held and Stripe's page is open — the browser goes there. */
  /** `back`: the family's own sign-up page as Stripe's "back" link opens it (`?left=1`), where the store app sends a family
   *  that closes Stripe's tab (lib/leave-for-stripe.ts): the spots are held, so the form must not be offered again. */
  | { ok: 'pay'; url: string; back: string }
  | { ok: false; status: number; error: string; errors?: SignupDraftErrors & { answers?: Record<string, string> }; spotsLeft?: number; form?: Pick<SignupFormView, 'questions' | 'stamp'>; check?: CheckView;
    /** The refund words changed since the family read them (with `check`, which carries the new ones). */
    refundChanged?: boolean };

/**
 * A family's sign-up (the form's press). Proves the people, the contact and the club's questions; then the database places
 * it inside the event's row lock (closed and full are its answers, never this file's guess). The confirmation email is
 * awaited in its own try: a sign-up that saved is never refused because the email didn't go.
 */
export async function placeEventSignup(org: Org & EntitlementOrg, event: ClubEvent, eventSlug: string, body: PlaceBody,
  /** The per-recipient limit, asked once everything is proved: a refused press never spends one of the address's tries. */
  limit: (email: string) => Response | null,
  /** Session 3: where Stripe sends the family back (the browser's own trusted origin), for a club that takes cards. */
  origin: string | null = null): Promise<PlaceResult | { ok: 'limited'; response: Response }> {
  const people = checkSignupPeople(body.people, body.contact);
  const form = await readEventSignupForm(event.id);
  if (typeof body.stamp === 'string' && body.stamp !== form.stamp) return { ok: false, status: 409, error: 'form_changed', form: { questions: form.questions, stamp: form.stamp } };
  const placed = people.ok ? people.people.map((p, i) => ({ firstName: p.firstName, position: i + 1 })) : [];
  const answers = checkEventAnswers(form.questions, placed, rawAnswers(body.answers));
  if (!people.ok || Object.keys(answers.errors).length) {
    return { ok: false, status: 400, error: 'invalid', errors: { ...(people.ok ? {} : people.errors), answers: answers.errors } };
  }
  // Part 4: a priced event takes a sign-up only while paid events are open and it is ready (its terms read now); otherwise it
  // is closed — it never falls back to free (the database refuses the same, ES001 / ES013).
  const priced = isPriced(event.paid);
  // Session 3 (ruling 3): a club whose payouts are connected takes the money at the press; one that can't now is closed.
  const way = priced && paidEventsOpen() ? await readEventCardClub(org.id) : null;
  const terms = way ? await readPublicPaidTerms(org.id, event, way) : null;
  if (priced && !terms) return { ok: false, status: 409, error: SW.box.notOpen };
  // The refund words are the events' own where the club has them, else the club policy (lib/refund-words.ts).
  const check = terms ? checkView(event, terms, await eventWords(org, terms), people.people, people.contact) : null;
  if (check && body.check === true) return { ok: 'check', check };
  // Part 4 Session 5 (gap 1): the family read the event at one day and place; the club moved it since. Shown as it is now, never held at
  // a day the family did not read. (The database compares the same text again inside the event's lock.)
  if (check && typeof body.expectWhen === 'string' && body.expectWhen !== check.whenStamp) return { ok: false, status: 409, error: 'event_moved', check };
  // The button pressed: a card club offers only paying (one of its buttons); any other offers only Hold my spots.
  const rail: PayRail | null = body.rail === 'card' || body.rail === 'bank_debit' ? body.rail : null;
  const charge = check?.pay && rail ? (rail === 'card' ? check.pay.card : check.pay.bank) : null;
  if (check && !check.free && (check.pay ? !charge : rail !== null)) {
    return { ok: false, status: 409, error: 'price_changed', check };
  }
  // The total AND the tax the family read (/accounting: a Taxable-to-Exempt change leaves the total and moves the tax), and
  // the refund words it read (/legal M2; a $0.00 sign-up shows none); at a card club, the button's own charge too.
  if (check) {
    const priceMoved = body.expectTotal !== check.totalCents || body.expectTax !== check.taxCents
      || (!!charge && body.expectCharge !== charge.chargeCents);
    const wordsMoved = !check.free && body.refundWords !== check.policy;
    if (priceMoved || wordsMoved) {
      // "The club changed its refund policy" is said only to a family that was shown words (not one coming from a free step).
      const toldOfChange = wordsMoved && typeof body.refundWords === 'string';
      return { ok: false, status: 409, error: priceMoved ? 'price_changed' : 'refund_changed', check, ...(toldOfChange ? { refundChanged: true } : {}) };
    }
  }
  const limited = limit(people.contact.email);
  if (limited) return { ok: 'limited', response: limited };
  const ref = newReference();
  const args = {
    p_org: org.id, p_event: event.id, p_ref: ref,
    p_contact: people.contact,
    p_people: people.people.map(p => ({ firstName: p.firstName, lastName: p.lastName, child: p.child })),
    p_answers: answers.answers,
  };
  // The seven-argument form only while open (mig 578); the six-argument one refuses a priced event as closed.
  // The words are compared again inside the event's lock (mig 580, ES015) and kept with the fixed cancel-or-move line (M4).
  const paid = check ? {
    ...(await paidPlaceArgs(org.id)), expectTotal: check.totalCents, expectTax: check.taxCents,
    useEventWords: refundSourceShows(org, 'event'), fixedLine: fixedRefundLine(org.name),
    ...(check.free ? {} : { expectPolicy: check.policy }),
    // Session 3 (mig 581): the charge and the fee's tax are worked again inside the lock and frozen on the record.
    ...(charge && !check.free ? { rail: charge.rail, feePayer: charge.feePayer, feeCents: charge.feeCents, expectCharge: charge.chargeCents } : {}),
    // Part 4 Session 5 (mig 594): the day the family read, compared again inside the lock (ES016).
    ...(typeof body.expectWhen === 'string' ? { expectWhen: body.expectWhen } : {}),
  } : null;
  const { data, error } = await supabaseAdmin.rpc('club_event_signup_place', paid ? { ...args, p_paid: paid } : args);
  if (error) {
    if (error.code === 'ES001' || error.code === 'ES013') return { ok: false, status: 409, error: SW.form.nowClosed };
    // The price, the tax or the refund words changed between this read and the lock: the family sees them as they are now,
    // never holds at them unread.
    if (error.code === 'ES014' || error.code === 'ES015' || error.code === 'ES016') {
      const freshEvent = (await readClubEvent(org.id, event.id)) ?? event;
      const fresh = await readPublicPaidTerms(org.id, freshEvent, way ?? { kind: 'records' });
      if (!fresh) return { ok: false, status: 409, error: SW.box.notOpen };
      const now = checkView(freshEvent, fresh, await eventWords(org, fresh), people.people, people.contact);
      if (error.code === 'ES016') return { ok: false, status: 409, error: 'event_moved', check: now };
      const wordsMoved = !!check && !check.free && !now.free && now.policy !== check.policy;
      return {
        ok: false, status: 409, error: error.code === 'ES014' ? 'price_changed' : 'refund_changed', check: now,
        ...(wordsMoved || error.code === 'ES015' ? { refundChanged: true } : {}),
      };
    }
    if (error.code === 'ES002') {
      const left = Number(error.details) || 0;
      return { ok: false, status: 409, error: left > 0 ? SW.form.onlyLeft(left) : SW.box.full, spotsLeft: left };
    }
    if (error.code === 'CF001') return { ok: false, status: 409, error: 'form_changed', form: { questions: form.questions, stamp: form.stamp } };
    throw error;
  }
  const signupId = data as string;
  const token = eventSignupToken(signupId, 0);
  // Session 3: the spots are held (35 minutes); the page opens now. Nothing is emailed until Stripe says it is paid (card) or
  // the debit has started (bank): a family that never finishes gets nothing (/legal 1d). Any failure makes no sign-up.
  if (charge && !check?.free) {
    if (!token || !origin) {
      const { data: rec } = await supabaseAdmin.from('club_event_payments').select('id').eq('signup_id', signupId).maybeSingle();
      if (rec) await supabaseAdmin.rpc('club_event_online_unpaid', { p_org: org.id, p_payment: rec.id as string });
      return { ok: false, status: 503, error: PW.online.check.couldntOpen };
    }
    const page = await openEventPage({ org, eventSlug, signupId, token, origin });
    return page.ok ? { ok: 'pay', url: page.url, back: `${eventSignupPath(org.slug, eventSlug, token)}?left=1` } : { ok: false, status: 503, error: page.error };
  }
  // A sign-up that holds spots has a money record (mig 578); one that totals $0.00 is free and has none (ruling 6).
  const money = terms ? (await readSignupMoney(org.id, [signupId])).get(signupId) ?? null : null;
  let emailSent = false;
  try {
    emailSent = money
      ? await sendHeldEmail(org, event, money, { to: people.contact.email, ref, token, eventSlug })
      : await sendSignupConfirmation(org, event, { to: people.contact.email, ref, token, eventSlug });
  } catch (e) {
    console.error('[event-signup] the confirmation did not send:', e instanceof Error ? e.message : String(e));
  }
  const held: HeldView | null = money ? {
    people: money.adults + money.children, totalCents: money.totalCents, heldUntilDay: holdDay(money.heldUntil), howToPay: money.howToPay,
  } : null;
  return { ok: true, ref, firstNames: people.people.map(p => p.firstName), email: people.contact.email, token, emailSent, held };
}

/** The refund words a family reads for a club event now. `terms` is never given without a club policy. */
const eventWords = async (org: Org & EntitlementOrg, terms: PublicPaidTerms): Promise<string> =>
  (await readRefundWords(org, 'event', terms.policy)) ?? terms.policy;

/** The check step's figures: each person's price, the total and the tax worked once inside it (ruling 29), and the words. */
function checkView(event: ClubEvent, terms: PublicPaidTerms, policy: string, people: readonly { firstName: string; child: boolean }[], contact: { name: string; email: string }): CheckView {
  const rows = people.map(p => ({ firstName: p.firstName, child: p.child, cents: p.child ? terms.price.child : terms.price.adult }));
  const total = rows.reduce((n, r) => n + r.cents, 0);
  const tax = terms.tax ? taxInside(total, terms.tax.bp) : 0;
  const bp = terms.tax?.bp ?? null;
  // Session 3 (ruling 3): each way to pay with its own total; the fee's tax inside a family-paid fee (/accounting Q1).
  const pay = terms.pay && total > 0 ? {
    card: eventCharge(total, tax, bp, terms.pay.feePayer, 'card'),
    bank: terms.pay.bank ? eventCharge(total, tax, bp, terms.pay.feePayer, 'bank_debit') : null,
  } : null;
  return {
    people: rows, contact, totalCents: total,
    taxCents: tax, taxName: terms.tax?.name ?? null,
    free: total === 0, heldUntilDay: terms.heldUntilDay, policy, pay,
    // The sign-up page's own When line (so the header can take it), the venue's words, and the stamp the press sends back.
    when: eventWhenLine(event), where: event.location.trim(), whenStamp: eventWhenStamp(event),
  };
}

/**
 * "SPOTS HELD: {event}" — THE FAMILY'S COPY (ruling 27, /legal must-have 1; drawing tab 9). It stands alone: the event, the
 * lines as counts (never names), the total and the tax inside it, the hold and How to pay, the refund policy the family read
 * with its fixed line, and the seller in the foot. Reply-To is the club (the shipped family face).
 */
async function sendHeldEmail(org: Org, event: ClubEvent, m: SignupMoney, to: { to: string; ref: string; token: string | null; eventSlug: string }): Promise<boolean> {
  if (!to.token) return false;
  const [face, address] = await Promise.all([readClubEmailOrg(org.id).then(systemMailFace), readClubMailingAddress(org.id)]);
  const where = [event.location, event.locationAddress].filter(Boolean).join(', ');
  const HE = PW.heldEmail;
  const lines = m.priceKind === 'one'
    ? [HE.line(m.adults + m.children, 'person', m.adultCents)]
    : [m.adults ? HE.line(m.adults, 'adult', m.adultCents) : '', m.children ? HE.line(m.children, 'child', m.childCents) : ''].filter(Boolean);
  const href = `${canonicalAppOrigin().replace(/\/$/, '')}${eventSignupPath(org.slug, to.eventSlug, to.token)}`;
  const html = warmEmailDocument([
    warmEmailHeading(escapeHtml(PW.held.title)),
    warmEmailParagraph(`<strong>${escapeHtml(HE.keep)}</strong>`),
    // "Year-end banquet, Sat, Jun 26, 2027 at 6:00 p.m., Riverdale Legion Hall, 120 King St." (drawing tab 9).
    warmEmailParagraph(escapeHtml(endSentence(`${event.name}, ${emailWhen(event)}${where ? `, ${where}` : ''}`))),
    warmEmailParagraph([...lines.map(escapeHtml), `<strong>${escapeHtml(HE.total(m.totalCents, m.taxCents, m.taxName))}</strong>`].join('<br>')),
    warmEmailParagraph(`<strong>${escapeHtml(HE.heldUntil(m.adults + m.children, ((d) => (d === null ? null : formatShortWeekdayDate(d)))(holdDay(m.heldUntil))))}</strong> ${escapeHtml(HE.howToPay(m.howToPay))}`),
    // The words and the fixed line as this sign-up kept them (mig 580); one held before it reads the line as it is built.
    warmEmailParagraph(`<strong>${escapeHtml(HE.policy)}</strong> ${escapeHtml(m.refundPolicy)} ${escapeHtml(keptFixedRefundLine(m.refundFixedLine, m.sellerName))}`),
    warmEmailButton(SW.email.button, href),
    warmEmailSmall(escapeHtml(PW.form.keepLine(m.sellerName))),
    warmEmailSmall(escapeHtml([HE.foot(to.ref, m.sellerName, address), m.taxNumber ? HE.gstNumber(formatGstNumber(m.taxNumber)) : ''].filter(Boolean).join(' '))),
    accountNoticeFootnoteHtml({ clubName: org.name, reason: PW.releasedEmail.because, replyLine: face?.replyLine ?? null }),
  ].join('\n'), face?.club ?? null);
  const sent = await sendTransactionalEmail({
    key: 'club_event_spots_held', orgId: org.id, to: to.to,
    vars: { eventName: event.name },
    defaultSubject: HE.subject(event.name),
    defaultHtml: html,
    family: face ? { face, reason: PW.releasedEmail.because } : undefined,
    builtInOnly: true,
  });
  return !!sent && sent.status !== 'provider_error';
}



/**
 * THE CONFIRMATION (drawing tab 5). No secret, no link, no email: a link-less confirmation would promise what it can't give.
 * Send the link again sends this too, so its small print offers only what the page still does (`signupEmailSmall`).
 */
async function sendSignupConfirmation(org: Org, event: ClubEvent, m: { to: string; ref: string; token: string | null; eventSlug: string }): Promise<boolean> {
  if (!m.token) return false;
  const face = await systemMailFace(await readClubEmailOrg(org.id));
  const where = [event.location, event.locationAddress].filter(Boolean).join(', ');
  const subject = SW.email.subject(event.name);
  const sent = await sendTransactionalEmail({
    key: 'club_event_signup', orgId: org.id, to: m.to,
    vars: { eventName: event.name },
    defaultSubject: subject,
    defaultHtml: signupMailHtml(org, face, { ...m, token: m.token }, {
      heading: SW.done.title, body: SW.email.body(event.name, emailWhen(event), where), small: signupEmailSmall(event),
    }),
    family: face ? { face, reason: SW.email.because } : undefined,
    builtInOnly: true,
  });
  return !!sent && sent.status !== 'provider_error';
}

/**
 * Every email about one sign-up: an account notice like the house league's, in the club's band. It names no one and carries
 * ONLY the Your sign-up link (rulings 5 and 11). Built only: a customised template could add a name.
 */
function signupMailHtml(org: Org, face: Awaited<ReturnType<typeof systemMailFace>>,
  m: { ref: string; token: string; eventSlug: string }, w: { heading: string; body: string; small: string; extraHtml?: string }, because: string = SW.email.because): string {
  const href = `${canonicalAppOrigin().replace(/\/$/, '')}${eventSignupPath(org.slug, m.eventSlug, m.token)}`;
  return warmEmailDocument([
    warmEmailHeading(escapeHtml(w.heading)),
    warmEmailParagraph(escapeHtml(w.body)),
    // Session 4A (ruling 4A-2): a refunded sign-up's credit note, whole, built and escaped by lib/club-event-refund-server.ts.
    ...(w.extraHtml ? [w.extraHtml] : []),
    warmEmailButton(SW.email.button, href),
    warmEmailSmall(escapeHtml(w.small)),
    warmEmailSmall(escapeHtml(SW.email.reference(m.ref))),
    accountNoticeFootnoteHtml({ clubName: org.name, reason: because, replyLine: face?.replyLine ?? null }),
  ].join('\n'), face?.club ?? null);
}

// ─── Your sign-up ──────────────────────────────────────────────────────────────────────────────────────────────────

export type MySignupPerson = {
  position: number; firstName: string; child: boolean; coming: boolean;
  /** Session 4B (mig 589): the id Ask to withdraw ticks (no name in it); the club's yes took this person off; the club said no
   *  for this person, so the door stays closed for them (/legal 4B S2). */
  id: string; withdrawn: boolean; refused: boolean;
};
export type MySignup = {
  id: string; version: number; ref: string;
  /** `ended` (Session 4A, mig 584): its money went back on a cancel or a whole refund in Stripe, or the cancel ended its hold. */
  state: 'coming' | 'not_coming' | 'taken_off' | 'released' | 'ended';
  people: MySignupPerson[];
  /** Part 4: a paid sign-up's money as the family reads it (its own record; no staff names), or null for a free one. A hold
   *  past its time reads released at once (ruling 7). */
  money: (Pick<SignupMoney, 'state' | 'totalCents' | 'taxCents' | 'taxName' | 'heldUntil' | 'paidOn' | 'howToPay' | 'sellerName' | 'rail' | 'chargeCents' | 'startedAt' | 'reversedAt' | 'releasedAt' | 'receivedAgainAt' | 'refundPolicy' | 'refundFixedLine' | 'movedAt' | 'movePromisedAt'> & {
    /** Session 4A: the club's refund on it, without a staff name or Stripe's words (the page is a bearer link). */
    refund: Pick<NonNullable<SignupMoney['refund']>, 'status' | 'rail' | 'amountCents' | 'whole' | 'refundedOn' | 'waitsForDispute'> | null;
    /** Session 4B: each part refund (a withdrawal, a part refund the club made in Stripe) and the latest request, with no staff
     *  name; what is left of the payment. */
    parts: Pick<NonNullable<SignupMoney['refund']>, 'status' | 'rail' | 'amountCents' | 'refundedOn'>[];
    request: Pick<NonNullable<SignupMoney['request']>, 'id' | 'kind' | 'state' | 'everyone' | 'askedAt' | 'answeredAt' | 'people'> | null;
    leftCents: number;
  }) | null;
  /** The answers, keyed as the form keys them (`answerKey`). A health answer's words never reach this page, which needs no
   *  sign-in (/legal, as house league): it is only `hidden` ("Answered"), kept unless the family replaces or clears it. */
  answers: Record<string, { hidden?: true; text?: string; choiceIds?: string[]; bool?: boolean; date?: string }>;
  /** The answers naming a choice the club has since removed, keyed the same way (walk §599's call, ruled A 2026-11-30):
   *  the whole answer in the club's own words, and each removed choice on its own ("Pasta (no longer offered)"). For
   *  reading only: the form is never given a removed choice. */
  removedChoices: Record<string, { words: string; gone: string[] }>;
  /** Session 2 (mig 592): the day this event was on before the club last moved it after this sign-up was made ("Moved from Sat,
   *  Jun 26."), or null; and whether its end time changed since (/legal 4B S9: "The end time changed."). */
  movedFrom: string | null;
  endTimeChanged: boolean;
};
/** `form` rides beside the sign-up so the page doesn't read the club's questions twice. */
export type OpenedSignup = { ok: true; signup: MySignup; form: SignupFormView } | { ok: false };

/** `priced`: sign-ups still coming whose payment is held, clearing or paid: the DB's own rule for locking the day, start time and venue
 *  and for Move this event's door. `signups`: how many the move emails (priced ones, and a $0.00 sign-up on a priced event too). */
export type MoveStanding = {
  signups: number; priced: number; familyFee: boolean;
  /** Gap 3 (owner 2026-12-03): sign-ups on the card or bank page now. Not emailed by the move; if they pay they can ask to withdraw. */
  payingNow: number;
  /** Part 4 (mig 641): team lists sent (each team told by email and bell), and offered teams that haven't sent one (their schedule
   *  shows the new day). Filled by the route from the team side (`readMoveTeams`); 0 and none until then. */
  teams: number; teamsNotAnswered: string[];
  /** Mig 648 (/legal M4): family sign-ups a move would leave promised a full refund whatever the tick (an earlier ticked move, or
   *  a payment under the old "cancels or moves" line). The window says they keep it. */
  promised: number;
  /** The same for team lists (club_event_team_move_promised): a sent list whose bill keeps the old line, or that an earlier ticked
   *  move after its send promised. */
  teamsPromised: number;
};

/** Move this event (Session 4B Session 2, mig 592): how many sign-ups a move would tell (each still coming with spots held,
 *  clearing or paid), and whether any family paid a processing fee (the window's /legal M3 line names the fee only then). */
export async function readMoveStanding(eventId: string): Promise<MoveStanding> {
  // Every payment record, whatever its state: a sign-up with NO record (a $0.00 one) is told too (the database's told list, /legal M1).
  const [{ data, error }, { data: all, error: e0 }, { data: ticked, error: e1 }] = await Promise.all([
    supabaseAdmin.from('club_event_payments').select('signup_id, rail, fee_payer, state, team_name, refund_fixed_line, move_promised_at').eq('event_id', eventId),
    supabaseAdmin.from('club_event_signups').select('id, kind, sent_at').eq('event_id', eventId).eq('state', 'coming'),
    supabaseAdmin.from('club_event_moves').select('moved_at').eq('event_id', eventId).eq('refund_all', true),
  ]);
  if (error) throw error;
  if (e0) throw e0;
  if (e1) throw e1;
  const every = (data ?? []) as { signup_id: string | null; rail: string | null; fee_payer: string | null; state: string;
    team_name: string | null; refund_fixed_line: string | null; move_promised_at: string | null }[];
  const rows = every.filter(r => ['held', 'clearing', 'paid'].includes(r.state));
  const withRecord = new Set(every.map(r => r.signup_id).filter((x): x is string => !!x));
  const allComing = (all ?? []) as { id: string; kind: 'family' | 'team'; sent_at: string | null }[];
  // Part 4 (F1): the move emails FAMILIES. A team list has no email address; its head coaches and money people are told apart.
  const families = new Set(allComing.filter(x => x.kind === 'family').map(x => x.id));
  const noRecord = allComing.filter(x => x.kind === 'family' && !withRecord.has(x.id)).length;
  // A family still on the card page made no sign-up (Session 3): the guard counts it, the move tells it nothing.
  const ids = rows.filter(r => r.signup_id && !(r.rail && r.state === 'held')).map(r => r.signup_id as string);
  // `all` is every sign-up still coming, so it already says which of the payment records' sign-ups are.
  const comingIds = new Set(allComing.map(x => x.id));
  const coming = new Set(ids.filter(id => families.has(id)));
  // The database's own rule (club_event_priced_standing) also counts a family still on the card page: it locks the window, it is just not told.
  const priced = new Set(rows.filter(r => r.signup_id && comingIds.has(r.signup_id)).map(r => r.signup_id)).size;
  // Gap 3 (/accounting 2026-12-03 SHOULD 2): a family on the card or bank page is marked moved at the Move, so if it pays it may be
  // owed its processing fee share back too: the window's fee sentence counts it, and the window says how many are paying now.
  const paying = new Set(rows.filter(r => r.signup_id && comingIds.has(r.signup_id) && r.rail && r.state === 'held').map(r => r.signup_id));
  return {
    signups: coming.size + noRecord,
    priced,
    payingNow: paying.size,
    familyFee: rows.some(r => r.signup_id && comingIds.has(r.signup_id) && r.rail && r.fee_payer === 'family'),
    teams: allComing.filter(x => x.kind === 'team').length, teamsNotAnswered: [],
    // The records a move tells (paid, clearing, or held on the card or bank page), as club_event_move stamps them.
    promised: new Set(rows.filter(r => r.signup_id && families.has(r.signup_id) && r.team_name === null && (r.state !== 'held' || r.rail)
      && (r.move_promised_at || linePromisesMoveRefund(r.refund_fixed_line))).map(r => r.signup_id)).size,
    teamsPromised: allComing.filter(s => s.kind === 'team' && !!s.sent_at && (
      ((ticked ?? []) as { moved_at: string }[]).some(m => m.moved_at > s.sent_at!)
      || rows.some(r => r.signup_id === s.id && r.team_name !== null && linePromisesMoveRefund(r.refund_fixed_line)))).length,
  };
}

/** What changed about the event after a sign-up was made (mig 592): the day before the club's latest move, and the end time. */
async function readMovedSince(eventId: string, signedUpAt: string): Promise<{ movedFrom: string | null; endTimeChanged: boolean }> {
  const [moves, ended] = await Promise.all([
    supabaseAdmin.from('club_event_moves').select('from_starts_on, to_starts_on').eq('event_id', eventId).gt('moved_at', signedUpAt)
      .order('moved_at', { ascending: true }),
    readEndTimeChangedAt(eventId),
  ]);
  if (moves.error) throw moves.error;
  const since = (moves.data ?? []) as { from_starts_on: string; to_starts_on: string }[];
  const first = since[0] ?? null;
  const last = since[since.length - 1] ?? null;
  return {
    // The day the family signed up for (the first move's "from") against where the event stands now (the last move's "to"). A move
    // that kept the day (a new time or venue) adds nothing here: When already reads the new time and place.
    movedFrom: first && last && first.from_starts_on !== last.to_starts_on ? first.from_starts_on : null,
    endTimeChanged: !!ended && ended > signedUpAt,
  };
}

type SignupRow = { id: string; org_id: string; event_id: string; submission_id: string | null; ref: string; link_version: number; state: MySignup['state']; created_at: string };

/**
 * THE ONE DOOR A FAMILY'S LINK GOES THROUGH: the signature, the sign-up of THIS club's THIS event, the link's version, and the
 * 30 days after the event (ruling 5). Anything else is "This link no longer works." — the family cannot tell a mangled link
 * from an old one, which is the house league's rule too.
 */
export async function openEventSignup(token: string, at: { orgId: string; event: ClubEvent }, today = tournamentToday()): Promise<OpenedSignup> {
  const secret = payLinkSecret();
  const read = secret ? readEventSignupToken(token, secret) : null;
  if (!read) return { ok: false };
  if (!signupLinkWorks(at.event, today)) return { ok: false };
  const { data, error } = await supabaseAdmin.from('club_event_signups')
    .select('id, org_id, event_id, submission_id, ref, link_version, state, created_at').eq('id', read.signupId).maybeSingle();
  if (error) throw error;
  const row = data as SignupRow | null;
  if (!row || row.org_id !== at.orgId || row.event_id !== at.event.id || row.link_version !== read.version) return { ok: false };
  const [people, answers, form, moneyOf, since] = await Promise.all([
    fetchAll<{ id: string; position: number; first_name: string; is_child: boolean; coming: boolean; withdrawn_at: string | null; withdraw_request_id: string | null }>((a, b) => supabaseAdmin
      .from('club_event_signup_people').select('id, position, first_name, is_child, coming, withdrawn_at, withdraw_request_id').eq('signup_id', row.id).order('position').range(a, b)),
    row.submission_id ? readAnswerRows(row.submission_id) : Promise.resolve([] as AnswerRow[]),
    readEventSignupForm(at.event.id),
    readSignupMoney(at.orgId, [row.id]),
    readMovedSince(at.event.id, row.created_at),
  ]);
  let m = moneyOf.get(row.id) ?? null;
  // A bank debit still clearing past Stripe's window is asked about once the page is read (Session 4A; house league's rule).
  if (m?.state === 'clearing') {
    await settleOverdueDebits({ eventId: at.event.id });
    m = (await readSignupMoney(at.orgId, [row.id])).get(row.id) ?? null;
  }
  const questionOf = new Map(form.questions.map(q => [q.id, q]));
  const positionOf = new Map(people.map(p => [p.id, p.position]));
  const byKey: MySignup['answers'] = {};
  const removed: { key: string; questionId: string; stored: string[]; gone: string[] }[] = [];
  for (const a of answers) {
    const person = a.subject_id ? positionOf.get(a.subject_id) ?? null : null;
    if (a.subject_id && person == null) continue;
    // A question the club no longer asks isn't sent at all.
    const q = questionOf.get(a.question_id);
    if (!q) continue;
    if (q.health) { byKey[answerKey(person, q.id)] = { hidden: true }; continue; }
    const value = answerValue(a);
    // A choice the club no longer offers isn't sent to the form: it couldn't untick it, and every save would be refused.
    if (value.choiceIds) {
      const offered = value.choiceIds.filter(id => q.choices.some(c => c.id === id));
      if (offered.length) byKey[answerKey(person, q.id)] = { ...value, choiceIds: offered };
      const gone = value.choiceIds.filter(id => !offered.includes(id));
      if (gone.length) removed.push({ key: answerKey(person, q.id), questionId: q.id, stored: value.choiceIds, gone });
      continue;
    }
    byKey[answerKey(person, q.id)] = value;
  }
  const removedChoices: MySignup['removedChoices'] = {};
  if (removed.length) {
    const choices = await readAllChoices([...new Set(removed.map(r => r.questionId))]);
    for (const r of removed) {
      const say = (ids: string[]) => choiceWords(questionOf.get(r.questionId)!.type, ids, choices.get(r.questionId));
      const words = say(r.stored);
      if (words) removedChoices[r.key] = { words, gone: r.gone.map(id => say([id])).filter(Boolean) };
    }
  }
  return {
    ok: true,
    form,
    signup: {
      id: row.id, version: row.link_version, ref: row.ref,
      // A hold that has run out reads as ended the moment it does (ruling 7), before the job has released it.
      state: row.state === 'coming' && m?.state === 'released' ? 'released' : row.state,
      money: m ? {
        state: m.state, totalCents: m.totalCents, taxCents: m.taxCents, taxName: m.taxName, heldUntil: m.heldUntil, paidOn: m.paidOn,
        howToPay: m.howToPay, sellerName: m.sellerName,
        // Session 3: paid at the press — how, what was charged, when it started; never a card's last four (a bearer link).
        rail: m.rail, chargeCents: m.chargeCents, startedAt: m.startedAt, reversedAt: m.reversedAt, releasedAt: m.releasedAt,
        receivedAgainAt: m.receivedAgainAt, movedAt: m.movedAt, movePromisedAt: m.movePromisedAt,
        // Session 4B: the record's own refund words, frozen at payment (Ask to withdraw shows them).
        refundPolicy: m.refundPolicy, refundFixedLine: m.refundFixedLine,
        // A refund the club marked by hand went another way, whatever the payment's rail: never "back to the card" (/review).
        refund: m.refund ? { status: m.refund.status, rail: m.refund.marked ? null : m.refund.rail, amountCents: m.refund.amountCents, whole: m.refund.whole, refundedOn: m.refund.refundedOn,
          // Stage 1 Session B (O0-1): its refund waits for the payer's bank's dispute (the family's own, said in /legal's words).
          waitsForDispute: m.refund.waitsForDispute } : null,
        parts: m.parts.map(p => ({ status: p.status, rail: p.marked ? null : p.rail, amountCents: p.amountCents, refundedOn: p.refundedOn })),
        request: m.request ? { id: m.request.id, kind: m.request.kind, state: m.request.state, everyone: m.request.everyone,
          askedAt: m.request.askedAt, answeredAt: m.request.answeredAt, people: m.request.people } : null,
        leftCents: m.leftCents,
      } : null,
      // First names only, ever (ruling 5, /legal): the last name never leaves the server on the family's page. A sign-up the
      // club took off keeps its names for the club only (mig 586): the page says it was taken off and carries no one.
      people: row.state === 'taken_off' ? [] : people.map(p => ({
        position: p.position, firstName: p.first_name, child: p.is_child, coming: p.coming,
        id: p.id, withdrawn: !!p.withdrawn_at,
        refused: !!m?.refusedPeople.includes(p.id),
      })),
      answers: byKey,
      removedChoices,
      ...since,
    },
  };
}

export type ChangeResult = { ok: true; state: 'coming' | 'not_coming' }
  | { ok: false; status: number; error: string; errors?: { answers: Record<string, string> }; form?: Pick<SignupFormView, 'questions' | 'stamp'> };

/**
 * The stored answers a change leaves standing though the page couldn't send them back (the database replaces the whole set
 * of live questions), for the people still coming:
 *   · a health answer, whose words never went to the page: unless retyped, or cleared (an optional question only);
 *   · an answer naming a choice the club has since removed ("stays on the answers that chose it"): unless the family picked
 *     something else.
 */
async function keptAnswers(signupId: string, questions: readonly SignupQuestion[], coming: readonly number[], sent: RawAnswer[], clear: ReadonlySet<string>):
  Promise<{ keys: Set<string>; answers: RawAnswer[] }> {
  const kept = { keys: new Set<string>(), answers: [] as RawAnswer[] };
  const byId = new Map(questions.map(q => [q.id, q]));
  if (!byId.size) return kept;
  const { data, error } = await supabaseAdmin.from('club_event_signups').select('submission_id').eq('id', signupId).maybeSingle();
  if (error) throw error;
  const submissionId = data?.submission_id as string | null | undefined;
  if (!submissionId) return kept;
  const [rows, people] = await Promise.all([
    readAnswerRows(submissionId),
    fetchAll<{ id: string; position: number }>((a, b) => supabaseAdmin
      .from('club_event_signup_people').select('id, position').eq('signup_id', signupId).order('position').range(a, b)),
  ]);
  const positionOf = new Map(people.map(p => [p.id, p.position]));
  const retyped = new Map(sent.map(a => [answerKey(a.person ?? null, a.questionId), a]));
  for (const a of rows) {
    const q = byId.get(a.question_id);
    const person = a.subject_id ? positionOf.get(a.subject_id) ?? null : null;
    if (!q || (a.subject_id && (person == null || !coming.includes(person)))) continue;
    const key = answerKey(person, q.id);
    const typed = retyped.get(key);
    if (q.health) {
      if (typed || (clear.has(key) && !q.required)) continue;
    } else {
      const stored = a.value_choice_ids ?? [];
      const shown = stored.filter(id => q.choices.some(c => c.id === id));
      if (shown.length === stored.length) continue;
      // Untouched: nothing was shown and nothing sent, or exactly what was shown came back.
      const picked = typed?.choiceIds ?? [];
      if (picked.length !== shown.length || !shown.every(id => picked.includes(id))) continue;
    }
    kept.keys.add(key);
    kept.answers.push({ questionId: q.id, person, ...answerValue(a) });
  }
  return kept;
}

/** Change your answers (ruling 5): the positions still coming and their answers to the club's live questions. `clear` names
 *  the hidden health answers the family cleared. */
export async function changeEventSignup(org: Org, event: ClubEvent, mine: MySignup, body: { coming?: unknown; answers?: unknown; clear?: unknown; stamp?: unknown }): Promise<ChangeResult> {
  const form = await readEventSignupForm(event.id);
  const changed: ChangeResult = { ok: false, status: 409, error: 'form_changed', form: { questions: form.questions, stamp: form.stamp } };
  if (typeof body.stamp === 'string' && body.stamp !== form.stamp) return changed;
  const wanted = new Set((Array.isArray(body.coming) ? body.coming : []).filter((n): n is number => Number.isInteger(n)));
  const coming = mine.people.filter(p => p.coming && wanted.has(p.position));
  // The whole sign-up ends only with Can't come anymore (drawing tab 6), which asks first.
  if (!coming.length) return { ok: false, status: 409, error: SW.mine.keepOne };
  const sent = rawAnswers(body.answers);
  const clear = new Set((Array.isArray(body.clear) ? body.clear : []).filter((k): k is string => typeof k === 'string'));
  const kept = await keptAnswers(mine.id, form.questions, coming.map(p => p.position), sent, clear);
  const checked = checkEventAnswers(form.questions, coming, sent, kept.keys);
  if (Object.keys(checked.errors).length) return { ok: false, status: 400, error: 'invalid', errors: { answers: checked.errors } };
  const { data, error } = await supabaseAdmin.rpc('club_event_signup_change', {
    p_org: org.id, p_signup: mine.id, p_version: mine.version, p_coming: coming.map(p => p.position),
    p_answers: [...checked.answers, ...kept.answers],
  });
  if (error) return error.code === 'CF001' ? changed : refusal(error);
  return { ok: true, state: data === 'not_coming' ? 'not_coming' : 'coming' };
}

/** Can't come anymore (ruling 5): the whole sign-up ends at once, and the club sees it. */
export async function endEventSignupByFamily(org: Org, mine: MySignup): Promise<ChangeResult> {
  const { error } = await supabaseAdmin.rpc('club_event_signup_end', { p_org: org.id, p_signup: mine.id, p_version: mine.version, p_by: 'family' });
  if (error) return refusal(error);
  return { ok: true, state: 'not_coming' };
}

function refusal(error: { code?: string; message?: string }): ChangeResult {
  if (error.code === 'ES001') return { ok: false, status: 409, error: SW.form.nowClosed };
  if (error.code === 'ES003') return { ok: false, status: 410, error: SW.mine.noLonger };
  if (error.code === 'ES004') return { ok: false, status: 409, error: SW.form.nowClosed };
  if (error.code === 'ES005') return { ok: false, status: 409, error: SW.mine.keepOne };
  if (error.code === 'ES006') return { ok: false, status: 409, error: PW.mine.holdEnded };
  if (error.code === 'ES031') return { ok: false, status: 409, error: PW.mine.paidPeopleFixed };
  if (error.code === 'ES030') return { ok: false, status: 409, error: PW.mine.paidCantEnd };
  throw error;
}

// ─── The clean-up ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Ruling 6's clock (mig 569 `club_event_signup_sweep`): how many sign-ups it removed. */
export async function runEventSignupSweep(): Promise<number> {
  const { data, error } = await supabaseAdmin.rpc('club_event_signup_sweep');
  if (error) throw error;
  return Number(data ?? 0);
}

/** Mig 606 `club_event_unpaid_email_sweep`: how many unpaid payment pages' email addresses it emptied (90 days after the page opened). */
export async function runUnpaidEmailSweep(): Promise<number> {
  const { data, error } = await supabaseAdmin.rpc('club_event_unpaid_email_sweep');
  if (error) throw error;
  return Number(data ?? 0);
}

// ─── The club's side (Session 3B; drawing tab 7, rulings 5, 6 and 11) ─────────────────────────────────────────────────────
// For anyone who opens Events (the routes ask `requireEvents`). Health answers never ride the list: they open only for
// someone who also opens Registrations (the published Data Terms §12), read apart (`readSignupHealth`), and an export of
// them is logged first and refused when it can't be (the route).

export type ClubSignupPerson = {
  id: string; position: number; firstName: string; lastName: string; child: boolean; coming: boolean;
  /** Session 4B (mig 589): the club's yes to a withdraw request took this person off (their answers gone), and the request. */
  withdrawnAt: string | null; withdrawRequestId: string | null;
};
export type ClubSignup = {
  id: string; ref: string;
  /** released (Part 4 ruling 7): its hold ran out unpaid — read at once, before the job releases it. ended (Session 4A): its money
   *  went back on a cancel or a whole refund in Stripe, or the cancel ended its hold. taken_off (mig 586): the club took it off,
   *  its names kept until the clean-up, its answers gone. */
  state: 'coming' | 'not_coming' | 'released' | 'ended' | 'taken_off';
  /** Where it sits in the list's view pill and what its Status says, placed once here (`placeSignup`, rulings 2, 4 and 7 of
   *  2026-12-02): the card never re-derives a money rule. */
  view: SignupView;
  status: SignupStatus;
  /** Owner ruling 2026-12-04 (replaces ask 3 of 2026-12-01): a family on the card or bank page right now. Listed in Coming with a
   *  Paying pill, names and amount only, not opened, not in the Held figure or the files; it turns Paid or Clearing, or is gone. */
  paying: boolean;
  /** Who pressed the plain Take off the list (mig 586), the name as written then; null otherwise. */
  takenOffBy: string | null;
  /** Part 4: its money (a priced sign-up), with every Mark received and undo; null for a free one or while paid events are closed. */
  money: SignupMoney | null;
  /** Online payments Stage 3 Session B3 (Ask 1): the card dispute on its online payment, as this reader's record shows it (the shared
   *  dispute block and chip). Attached by the Who's coming route (`readSignupDisputes`); absent with none. */
  dispute?: DisputeRecord;
  contactName: string; contactEmail: string;
  createdAt: string; endedAt: string | null;
  people: ClubSignupPerson[];
  /** The club's own answers that aren't about health, in words, keyed as the form keys them (`answerKey`). */
  answers: Record<string, string>;
};
export type WhosComing = {
  coming: number;
  questions: Pick<SignupQuestion, 'id' | 'label' | 'asked' | 'health'>[];
  /** Every sign-up that still has names: coming, and every view off the list (one taken off before mig 586 has none, so it
   *  isn't here). A family on the card or bank page right now is listed too, `paying` (ruling 2026-12-04). */
  signups: ClubSignup[];
  /** A cancelled event's figures (ruling 5 of 2026-12-02), the one source for them: the people who signed up, what went back,
   *  and what is still to go back (Refund by hand, on its way, waiting on a debit), in cents. Null on a live event. */
  cancel: { signedUp: number; refundedCents: number; owedCents: number } | null;
  /** The clean-up's record once it ran (ruling 6: the club keeps the count). */
  removed: { count: number; on: string } | null;
  /** Part 4 (drawing tab 4): the figures' Paid and Held, unpaid, in cents, over the sign-ups coming; null with no priced one. */
  money: { paidCents: number; heldCents: number } | null;
  health: { asked: boolean; readable: boolean };
};

type ClubSignupRow = {
  id: string; ref: string; state: 'coming' | 'not_coming' | 'taken_off' | 'released' | 'ended'; contact_name: string | null; contact_email: string | null;
  submission_id: string | null; created_at: string; ended_at: string | null; link_version: number; taken_off_by_name: string | null;
};
type PersonRow = {
  id: string; signup_id: string; position: number; first_name: string; last_name: string; is_child: boolean; coming: boolean;
  withdrawn_at: string | null; withdraw_request_id: string | null;
};
const SIGNUP_COLUMNS = 'id, ref, state, contact_name, contact_email, submission_id, created_at, ended_at, link_version, taken_off_by_name';
const PERSON_COLUMNS = 'id, signup_id, position, first_name, last_name, is_child, coming, withdrawn_at, withdraw_request_id';

const readEventSignupRows = (eventId: string, signupId: string | null = null) => fetchAll<ClubSignupRow>((a, b) => {
  const all = supabaseAdmin.from('club_event_signups').select(SIGNUP_COLUMNS).eq('event_id', eventId);
  return (signupId ? all.eq('id', signupId) : all).order('created_at').order('id').range(a, b);
});

/** The club's view of its questions' choices: one it has since removed stays on the answers that chose it, so the list and
 *  the files never lose an answer (house league's rule and words, `answerCellText`). */
async function readAllChoices(questionIds: readonly string[]) {
  const rows = await fetchAllIn<{ id: string; choices: unknown }>([...questionIds], (chunk, a, b) => supabaseAdmin
    .from('club_form_questions').select('id, choices').in('id', chunk).order('id').range(a, b));
  return new Map(rows.map(r => [r.id, readChoices(r.choices)]));
}

/** A choice answer in words, a removed choice marked: one wording for the club's list and files and the family's page. */
const choiceWords = (type: SignupQuestion['type'], ids: readonly string[], choices: ReturnType<typeof readChoices> = []) =>
  answerCellText({ type, text: null, bool: null, date: null, file: false,
    choices: ids.map(id => choices.find(c => c.id === id) ?? { label: null, offered: false }) });

/** The answers of these sign-ups to the club's live questions of one kind (health or not), in words, by sign-up. */
async function readSignupAnswers(signups: readonly ClubSignupRow[], people: readonly PersonRow[], questions: readonly SignupQuestion[], health: boolean):
  Promise<Map<string, Record<string, string>>> {
  const asked = new Map(questions.filter(q => q.health === health).map(q => [q.id, q]));
  const out = new Map<string, Record<string, string>>();
  const bySubmission = new Map(signups.filter(s => s.submission_id).map(s => [s.submission_id!, s.id]));
  if (!asked.size || !bySubmission.size) return out;
  const [rows, choices] = await Promise.all([
    fetchAllIn<AnswerRow & { submission_id: string }>([...bySubmission.keys()], (chunk, a, b) => supabaseAdmin
      .from('club_form_answers').select('submission_id, question_id, subject_id, value_text, value_choice_ids, value_bool, value_date')
      .in('submission_id', chunk).in('question_id', [...asked.keys()]).order('id').range(a, b)),
    readAllChoices([...asked.values()].filter(q => q.type === 'one_choice' || q.type === 'many_choices').map(q => q.id)),
  ]);
  const positionOf = new Map(people.map(p => [p.id, p.position]));
  for (const a of rows) {
    const signupId = bySubmission.get(a.submission_id);
    const q = asked.get(a.question_id);
    if (!signupId || !q) continue;
    const person = a.subject_id ? positionOf.get(a.subject_id) ?? null : null;
    if (a.subject_id && person == null) continue;
    const words = a.value_choice_ids
      ? choiceWords(q.type, a.value_choice_ids, choices.get(q.id))
      : answerDisplay(q, answerValue(a));
    if (!words) continue;
    const mine = out.get(signupId) ?? {};
    mine[answerKey(person, q.id)] = words;
    out.set(signupId, mine);
  }
  return out;
}

/** Who's coming (drawing tab 7): the people coming, the club's questions, and every sign-up that still has names. */
export async function readWhosComing(event: ClubEvent, healthReadable: boolean, orgId: string): Promise<WhosComing> {
  // A bank debit still clearing past Stripe's window is asked about before the list is read (Session 4A; never throws).
  if (paidEventsOpen()) await settleOverdueDebits({ eventId: event.id });
  const [rows, form, coming, people] = await Promise.all([
    readEventSignupRows(event.id), readEventSignupForm(event.id), readPeopleComing(event.id),
    fetchAll<PersonRow>((a, b) => supabaseAdmin.from('club_event_signup_people')
      .select(PERSON_COLUMNS).eq('event_id', event.id).order('signup_id').order('position').range(a, b)),
  ]);
  // Mig 586: a sign-up the club took off keeps its names until the clean-up, and is listed under Refunded or Taken off. One taken
  // off before it has no contact, and isn't listed.
  const named = rows.filter(r => !!r.contact_email);
  // Part 4: the money on these sign-ups, only while paid events are open (closed, none can have been taken here).
  const moneyOf = paidEventsOpen() ? await readSignupMoney(orgId, named.map(r => r.id), true) : new Map<string, SignupMoney>();
  // Session 3 (owner ruling 2026-12-01 ask 3, CHANGED 2026-12-04): a family still on the card or bank page is counted in Spots left
  // and listed in Coming with a Paying pill (names and amount; no answers, no window, not in Held, not in the files). It turns
  // Paid or Clearing, or is gone if it leaves. A cancelled event lists none (its card pages end with it).
  const onThePage = (r: (typeof named)[number]) => { const m = moneyOf.get(r.id); return !!m?.rail && m.state === 'held'; };
  const payingNow = (r: (typeof named)[number]) => onThePage(r) && r.state === 'coming' && !event.cancelledAt;
  // `kept`: every sign-up that is not on a payment page (the figures and the answers read these). `listed`: the rows, which add
  // back the families paying now.
  const kept = named.filter(r => !onThePage(r));
  const listed = named.filter(r => !onThePage(r) || payingNow(r));
  const stateOf = (r: (typeof kept)[number]): ClubSignup['state'] => (r.state === 'coming' && moneyOf.get(r.id)?.state === 'released' ? 'released' : r.state);
  const isComing = (r: (typeof kept)[number]) => stateOf(r) === 'coming';
  // Held, unpaid also counts a bank debit still clearing: the club hasn't received it yet.
  const sum = (s: 'paid' | 'held') => kept.filter(isComing).reduce((n, r) => {
    const m = moneyOf.get(r.id);
    // Session 4A: money a club refund has begun on, or that the bank or card company took back, isn't the club's to count.
    if (!m || m.refund || (m.reversedAt && !m.receivedAgainAt)) return n;
    // Session 4B: what a part refund sent back of the tickets is no longer the club's.
    const back = m.parts.reduce((t, p) => t + p.ticketsCents, 0);
    return n + (m.state === s || (s === 'held' && m.state === 'clearing') ? Math.max(0, m.totalCents - back) : 0);
  }, 0);
  const peopleOf = new Map<string, ClubSignupPerson[]>();
  for (const p of people) {
    const mine = peopleOf.get(p.signup_id) ?? [];
    mine.push({ id: p.id, position: p.position, firstName: p.first_name, lastName: p.last_name, child: p.is_child, coming: p.coming,
      withdrawnAt: p.withdrawn_at, withdrawRequestId: p.withdraw_request_id });
    peopleOf.set(p.signup_id, mine);
  }
  // A sign-up off the list has no answers to read: they went when it came off (its submission with them).
  const answers = await readSignupAnswers(kept, people, form.questions, false);
  const at = { cancelled: !!event.cancelledAt, priced: moneyOf.size > 0 };
  const signups: ClubSignup[] = listed.map(r => {
    const money = moneyOf.get(r.id) ?? null;
    const state = stateOf(r);
    return {
      id: r.id, ref: r.ref, state, money, ...placeSignup({ state, money }, at), paying: payingNow(r),
      takenOffBy: r.state === 'taken_off' ? r.taken_off_by_name : null,
      // A family still paying may never sign up: the row carries its names and amount, never its email (nothing on the row uses it).
      contactName: r.contact_name ?? '', contactEmail: payingNow(r) ? '' : r.contact_email ?? '',
      createdAt: r.created_at, endedAt: r.ended_at,
      people: peopleOf.get(r.id) ?? [],
      answers: answers.get(r.id) ?? {},
    };
  });
  // Ruling 5 of 2026-12-02: a cancelled event's figures, read here once (the band never sums money itself on a cancel).
  const owedOf = (s: ClubSignup) => (s.money?.refund ? s.money.refund.amountCents : s.money ? refundAmountCents(s.money) : 0);
  // Session 4B: a part refund that went back before the cancel counts as refunded too.
  const partsBack = (s: ClubSignup) => (s.money?.parts ?? []).reduce((n, p) => n + (p.status === 'succeeded' ? p.amountCents : 0), 0);
  const cancel = at.cancelled ? {
    signedUp: signups.reduce((n, s) => n + s.people.length, 0),
    refundedCents: signups.reduce((n, s) => n + (s.status === 'refunded' && s.money?.refund ? s.money.refund.amountCents : 0) + partsBack(s), 0),
    owedCents: signups.reduce((n, s) => n + (s.view === 'owed' ? owedOf(s) : 0), 0),
  } : null;
  return {
    coming,
    questions: form.questions.map(q => ({ id: q.id, label: q.label, asked: q.asked, health: q.health })),
    signups,
    cancel,
    removed: event.signup.removedAt ? { count: event.signup.removedCount ?? 0, on: event.signup.removedAt } : null,
    money: moneyOf.size ? { paidCents: sum('paid'), heldCents: sum('held') } : null,
    health: { asked: form.questions.some(q => q.health), readable: healthReadable },
  };
}

/**
 * The health answers, ONLY for someone who also opens Registrations (the caller asks; the published Data Terms §12): one
 * sign-up's (its window) or every sign-up's (the export, which the route logs first). In words, keyed as the form keys them.
 */
export async function readSignupHealth(event: ClubEvent, signupId: string | null): Promise<Record<string, Record<string, string>>> {
  const [rows, form] = await Promise.all([readEventSignupRows(event.id, signupId), readEventSignupForm(event.id)]);
  const kept = rows.filter(r => r.state !== 'taken_off');
  if (!kept.length || !form.questions.some(q => q.health)) return {};
  const people = await fetchAllIn<PersonRow>(kept.map(r => r.id), (chunk, a, b) => supabaseAdmin.from('club_event_signup_people')
    .select(PERSON_COLUMNS).in('signup_id', chunk).order('id').range(a, b));
  return Object.fromEntries(await readSignupAnswers(kept, people, form.questions, true));
}

export type ClubSignupAct = { ok: true } | { ok: false; status: number; error: string };

/** Take off the list (ruling 5, drawing tab 7): the answers go at once; the people and the contact stay, under Taken off, until
 *  the clean-up, with who pressed it (mig 586, ruling 7 of 2026-12-02). The family's page says the club took it off. No email
 *  is sent. */
export async function takeSignupOff(orgId: string, eventId: string, signupId: string, byName: string): Promise<ClubSignupAct> {
  // A family's sign-up only: a team's list comes off one name at a time (Part 5, "Remove a name"), never whole.
  const { data, error: readError } = await supabaseAdmin.from('club_event_signups').select('id')
    .eq('id', signupId).eq('org_id', orgId).eq('event_id', eventId).eq('kind', 'family').maybeSingle();
  if (readError) throw readError;
  if (!data) return { ok: false, status: 404, error: CW.gone };
  const { error } = await supabaseAdmin.rpc('club_event_signup_end', { p_org: orgId, p_signup: signupId, p_version: null, p_by: 'club', p_actor_name: byName });
  if (error?.code === 'ES003') return { ok: false, status: 404, error: CW.gone };
  // Part 4 (mig 578 ES030): a sign-up marked paid stays until Session 4 builds "Refund and take off the list".
  if (error?.code === 'ES030') return { ok: false, status: 409, error: PW.refuse.takeOff };
  if (error) throw error;
  return { ok: true };
}

/** Send the link again (3B question 3, ruled A): the same confirmation to the same address with the same link, at the
 *  club's press only, while the link still opens the sign-up. */
export async function sendLinkAgain(org: Org, event: ClubEvent, signupId: string, today = tournamentToday()): Promise<ClubSignupAct> {
  const { data, error } = await supabaseAdmin.from('club_event_signups').select(SIGNUP_COLUMNS)
    .eq('id', signupId).eq('org_id', org.id).eq('event_id', event.id).eq('kind', 'family').maybeSingle();
  if (error) throw error;
  const row = data as ClubSignupRow | null;
  // Mig 586: a sign-up the club took off keeps its contact, and is never sent anything.
  if (!row || !row.contact_email || row.state === 'taken_off') return { ok: false, status: 404, error: CW.gone };
  const refused = signupSendAgainRefusal(event, row.state, today);
  if (refused === 'gone') return { ok: false, status: 404, error: CW.gone };
  if (refused) return { ok: false, status: 409, error: refused === 'cancelled' ? CW.cancelledNothing : CW.linkStopped };
  const slug = await eventAddress(org.id, event.id);
  const token = eventSignupToken(row.id, row.link_version);
  if (!slug || !token) return { ok: false, status: 503, error: CW.notSent };
  // A sign-up with spots held gets its own copy again (/legal SHOULD 4), never the free "You're signed up".
  const money = (await readSignupMoney(org.id, [row.id])).get(row.id) ?? null;
  // Session 3 (/review 2026-12-01 finding 10): a family still on the card page has no copy to send again (it gets its own once
  // Stripe answers); one paid or clearing online is sent its copy again through the card door, never the held email.
  if (money?.rail && money.state === 'held') return { ok: false, status: 409, error: CW.notSent };
  if (money?.rail && (money.state === 'paid' || money.state === 'clearing')) return { ok: false, status: 409, error: CW.notSent };
  const to = { to: row.contact_email, ref: row.ref, token, eventSlug: slug };
  const sent = await (money?.state === 'held' ? sendHeldEmail(org, event, money, to) : sendSignupConfirmation(org, event, to)).catch(() => false);
  return sent ? { ok: true } : { ok: false, status: 503, error: CW.notSent };
}

/**
 * EMAIL ME MY LINK (Board Ready Stage 5 Part 4 Session 4B, Session 2; 4B ruling 6; drawing tab 5; /legal 4B M9). Every sign-up for
 * THIS event under the address typed (a family the club took off is never sent anything, mig 586) gets its SAME link — never a new
 * one — in ONE email to that address only; a family with two sign-ups gets both in it. Once the links have stopped (30 days after
 * the event) the email says the event is over, with no button. Nothing comes back: the route answers the same either way.
 */
export async function sendEventLinks(org: Org, event: ClubEvent, email: string, today = tournamentToday()): Promise<void> {
  const pattern = email.replace(/[\\%_]/g, c => `\\${c}`);
  const { data, error } = await supabaseAdmin.from('club_event_signups').select('id, ref, link_version, state, contact_email')
    .eq('org_id', org.id).eq('event_id', event.id).ilike('contact_email', pattern).neq('state', 'taken_off').order('created_at');
  if (error) throw error;
  const rows = ((data ?? []) as { id: string; ref: string; link_version: number; state: string; contact_email: string | null }[])
    .filter(r => r.contact_email && r.contact_email.trim().toLowerCase() === email);
  if (!rows.length) return;
  const to = rows[0].contact_email!;
  const L = EVENT_LINK_WORDS.mail;
  const [slug, face] = await Promise.all([eventAddress(org.id, event.id), readClubEmailOrg(org.id).then(systemMailFace)]);
  const footnote = accountNoticeFootnoteHtml({ clubName: org.name, reason: SW.email.because, replyLine: face?.replyLine ?? null });
  let parts: string[];
  if (!signupLinkWorks(event, today) || !slug) {
    parts = [warmEmailHeading(escapeHtml(L.overHeading)), warmEmailParagraph(escapeHtml(L.over(event.name, org.name))),
      warmEmailParagraph(escapeHtml(questionsLine(face?.replyTo ?? null, org.name)))];
  } else {
    const origin = canonicalAppOrigin().replace(/\/$/, '');
    const links = rows.flatMap(r => {
      const token = eventSignupToken(r.id, r.link_version);
      return token ? [{ ref: r.ref, href: `${origin}${eventSignupPath(org.slug, slug, token)}` }] : [];
    });
    if (!links.length) return;
    parts = [
      warmEmailHeading(escapeHtml(L.heading)),
      warmEmailParagraph(escapeHtml(links.length === 1 ? L.body(event.name, emailWhen(event)) : L.bodyMany(event.name, emailWhen(event)))),
      ...links.flatMap(l => [
        ...(links.length > 1 ? [warmEmailParagraph(escapeHtml(L.reference(l.ref)))] : []),
        warmEmailButton(L.button, l.href),
      ]),
      warmEmailSmall(escapeHtml(L.notYou)),
      warmEmailSmall(escapeHtml(L.small)),
      ...(links.length === 1 ? [warmEmailSmall(escapeHtml(SW.email.reference(links[0].ref)))] : []),
    ];
  }
  await sendTransactionalEmail({
    key: 'club_event_signup_link', orgId: org.id, to, vars: { eventName: event.name },
    defaultSubject: L.subject(event.name),
    defaultHtml: warmEmailDocument([...parts, footnote].join('\n'), face?.club ?? null),
    family: face ? { face, reason: SW.email.because } : undefined,
    builtInOnly: true,
  });
}

async function eventAddress(orgId: string, eventId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from('club_event_addresses').select('slug').eq('org_id', orgId).eq('event_id', eventId).maybeSingle();
  if (error) throw error;
  return (data?.slug as string | undefined) ?? null;
}

/** Online payments Stage 1 Session B2: where a sign-up stands and since when (never its contact), for what a won dispute leaves to
 *  the club (lib/club-event-refund-server.ts tellWonUnrefunded). Null when it is gone. */
export async function signupStanding(signupId: string): Promise<{ state: SignupStoredState; endedAt: string | null } | null> {
  const { data, error } = await supabaseAdmin.from('club_event_signups').select('state, ended_at').eq('id', signupId).maybeSingle();
  if (error) throw error;
  return data ? { state: data.state as SignupStoredState, endedAt: (data.ended_at as string | null) ?? null } : null;
}

export type NoticeResult = { sent: number; failed: number };

/**
 * The cancel and put-back notices (ruling 11): one fixed email to each sign-up still coming, about their own sign-up — no
 * names, no message from the club, the Your sign-up link only — sent at the club's press, never by itself. The club reads
 * what went and what couldn't ("Sent to 84. 2 couldn't be sent."). Never for an event that has ended (/legal): tidying up
 * last month's banquet emails no one.
 */
export async function sendEventNotices(org: Org, event: ClubEvent, kind: 'cancelled' | 'back_on' | 'moved', today = tournamentToday(),
  /** Session 4A (ruling 9): a paid event's own body per sign-up, by what its money did — a refunded or ended one is told too,
   *  and a paid cancel always emails, whatever the day. A sign-up not in it (free, or held on Put it back) keeps the shipped words. */
  paid?: ReadonlyMap<string, { body: string; extraHtml?: string; heading?: string; subject?: string }>,
  /** Session 4A: `skip` — sign-ups whose refund Stripe hasn't answered (told by that answer, /legal N1); `only` — one late send. */
  to?: { skip?: ReadonlySet<string>; only?: ReadonlySet<string> }): Promise<NoticeResult & { sentTo?: string[] }> {
  if (!paid && !eventStillEmails(event, today)) return { sent: 0, failed: 0 };
  // Never a sign-up the club took off: since mig 586 it keeps its contact, so the state says so (a late send can follow a take-off).
  const coming = (await readEventSignupRows(event.id)).filter(r => r.state !== 'taken_off' && (r.state === 'coming' || !!paid?.has(r.id)) && r.contact_email
    && !to?.skip?.has(r.id) && (!to?.only || to.only.has(r.id)));
  if (!coming.length) return { sent: 0, failed: 0 };
  // Part 4 (/legal 2026-11-30 MUST-FIX 1): a sign-up with spots held, unpaid, is never told "There's nothing you need to do" —
  // its cancel notice says nothing is owed and to reply if it already paid. (A paid one can't be cancelled until Session 4.)
  const moneyOf = await readSignupMoney(org.id, coming.map(r => r.id));
  // Session 3 (/review finding 9, /legal 1d): a family still on the card page made no sign-up and is never emailed; if it pays
  // after the cancel, its payment is refunded in full as late.
  const rows = coming.filter(r => { const m = moneyOf.get(r.id); return !(m?.rail && m.state === 'held'); });
  if (!rows.length) return { sent: 0, failed: 0 };
  const [slug, face] = await Promise.all([eventAddress(org.id, event.id), readClubEmailOrg(org.id).then(systemMailFace)]);
  // Session 4B Session 2 (mig 592; /legal 4B M1): a move's notice carries its own body for every sign-up told (`paid`).
  const N = kind === 'moved' ? null : SW.notice[kind];
  // Once "Can't come anymore" has gone, the put-back notice offers only a look.
  const small = !N ? MOVE_WORDS.email.small : kind === 'back_on' && new Date().toISOString() >= familyActsUntil(event) ? SW.email.smallStarted : N.small;
  const words = N
    ? { heading: N.heading(event.name), body: N.body(org.name, event.name, emailWhen(event)), small }
    : { heading: MOVE_WORDS.email.heading(event.name), body: MOVE_WORDS.email.opening(org.name, event.name), small };
  const subject = N ? N.subject(event.name) : MOVE_WORDS.email.subject(event.name);
  const messages = rows.flatMap(r => {
    const token = slug ? eventSignupToken(r.id, r.link_version) : null;
    const held = kind === 'cancelled' && moneyOf.has(r.id) && moneyOf.get(r.id)!.state !== 'paid';
    const own = paid?.get(r.id);
    // Session B2: a paid body may carry its own heading and subject (a won dispute's refund after the event was put back on).
    const mine = own ? { ...words, ...own } : held ? { ...words, body: PW.cancelHeld(org.name, event.name, emailWhen(event)) } : words;
    return token && slug
      ? [{ to: r.contact_email!, subject: own?.subject ?? subject, html: signupMailHtml(org, face, { ref: r.ref, token, eventSlug: slug }, mine), signupId: r.id }]
      : [];
  });
  // The provider's batch door (a hundred to a request): one request each would meet its per-second limit partway through a
  // real list, and a cancelled event has no second press to reach the rest.
  const done = await sendFamilyServiceBatch({
    kind: kind === 'cancelled' ? 'club_event_cancelled' : kind === 'moved' ? 'club_event_moved' : 'club_event_back_on', orgId: org.id, messages,
    fromName: face ? familySenderName(face.club.name) : null, replyTo: face?.replyTo ?? null,
  });
  const sent = done.filter(d => d.status !== 'provider_error').length;
  const result: NoticeResult & { sentTo?: string[] } = { sent, failed: rows.length - sent };
  // Session 4A: which sign-ups were told, so a refund's credit note carried in the email is stamped as delivered.
  if (paid) result.sentTo = messages.filter((_, i) => done[i]?.status !== 'provider_error').map(m => m.signupId);
  if (result.failed) console.error('[event-signup] notices not sent', { eventId: event.id, kind, failed: result.failed });
  return result;
}

// ─── The release of unpaid spots (Part 4 ruling 7), in the shipped six-hourly job ────────────────────────────────────

/**
 * Every hold that has run out is released (mig 578 `club_event_holds_release`), and each gets its ONE email, "Spots released:
 * {event}", within hours (/legal: no Sign up again; the only link is Your sign-up). An email that didn't go is tried again on
 * the job's next runs for two days, then left (the family's page already reads released). Never for a cancelled event: that
 * family was told it is cancelled. Counts only come back (the job logs no name, no club).
 */
export async function runHeldSpotRelease(): Promise<{ released: number; emailed: number }> {
  const released = await releaseRunOutHolds();
  const since = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabaseAdmin.from('club_event_payments')
    .select('id, org_id, event_id, signup_id, contact_email, held_until')
    .eq('state', 'released').is('release_emailed_at', null).gte('released_at', since).limit(500);
  if (error) throw error;
  let emailed = 0;
  for (const r of (data ?? []) as { id: string; org_id: string; event_id: string | null; signup_id: string | null; contact_email: string | null; held_until: string }[]) {
    if (!r.event_id || !r.signup_id || !r.contact_email) continue;
    try {
      if (await sendReleasedEmail(r)) { await markReleaseEmailed(r.id); emailed += 1; }
    } catch (e) {
      console.error('[event-signup] a spots-released email did not send:', e instanceof Error ? e.message : String(e));
    }
  }
  return { released: released.length, emailed };
}

async function sendReleasedEmail(r: { id: string; org_id: string; event_id: string | null; signup_id: string | null; contact_email: string | null; held_until: string }): Promise<boolean> {
  if (!r.contact_email) return false;
  const { data: orgRow, error } = await supabaseAdmin.from('organizations').select('id, name, slug').eq('id', r.org_id).maybeSingle();
  if (error) throw error;
  const org = orgRow as Org | null;
  if (!org || !r.event_id || !r.signup_id) return false;
  const [event, slug, face, signup] = await Promise.all([
    readClubEvent(org.id, r.event_id), eventAddress(org.id, r.event_id), readClubEmailOrg(org.id).then(systemMailFace),
    supabaseAdmin.from('club_event_signups').select('ref, link_version, state').eq('id', r.signup_id).maybeSingle(),
  ]);
  if (signup.error) throw signup.error;
  const s = signup.data as { ref: string; link_version: number; state: string } | null;
  // Cancelled since, or put back by a late Mark received: nothing to say.
  if (!event || event.cancelledAt || !s || s.state !== 'released' || !slug) return false;
  const token = eventSignupToken(r.signup_id, s.link_version);
  if (!token) return false;
  const RE = PW.releasedEmail;
  const body = RE.body(event.name, formatShortWeekdayDate(event.startsOn), org.name, formatShortWeekdayDate(heldUntilDay(r.held_until)), face?.replyTo ?? null);
  const sent = await sendTransactionalEmail({
    key: 'club_event_spots_released', orgId: org.id, to: r.contact_email,
    vars: { eventName: event.name },
    defaultSubject: RE.subject(event.name),
    defaultHtml: signupMailHtml(org, face, { ref: s.ref, token, eventSlug: slug }, {
      heading: PW.mine.releasedTitle, body, small: SW.email.smallStarted,
    }, RE.because),
    family: face ? { face, reason: RE.because } : undefined,
    builtInOnly: true,
  });
  return !!sent && sent.status !== 'provider_error';
}

/**
 * Has anyone signed up for this event, or any money been recorded on it? A COUNT only, never a row or a contact (Board Ready
 * Stage 7: an event becomes a camp, or stops being one, only while neither is true; mig 660's `club_events_kind_guard` asks the
 * same and refuses ES081, so this is the window's early answer, never the only one).
 */
export async function eventHasSignupsOrMoney(eventId: string): Promise<boolean> {
  const [signups, payments] = await Promise.all([
    supabaseAdmin.from('club_event_signups').select('id', { count: 'exact', head: true }).eq('event_id', eventId),
    supabaseAdmin.from('club_event_payments').select('id', { count: 'exact', head: true }).eq('event_id', eventId),
  ]);
  if (signups.error) throw signups.error;
  if (payments.error) throw payments.error;
  return (signups.count ?? 0) + (payments.count ?? 0) > 0;
}
