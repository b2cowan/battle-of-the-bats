import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync } from 'node:fs';
import { functionBody, readCode, readSource } from './_source-code.ts';
import {
  DISPUTE_WORDS, ONLINE_EMAIL_WORDS, ONLINE_PAYMENTS_WORDS, PAYOUTS_WORDS, PAY_STATE_WORDS, PAY_WORDS, REFUND_BLOCK_WORDS, TEAM_ROW_WORDS, money, payerQuestions,
} from '../../lib/online-payment-words.ts';
import { TEAM_PAYMENT_WORDS } from '../../lib/registration-words.ts';
import { CARD_REFUND_WORDS, END_WORDS, MONEY_PAGE_WORDS, RECV_WORDS, paymentMethodWord } from '../../lib/house-league-money-words.ts';
import { REFUND_WORDS as EVENT_REFUND_WORDS, WITHDRAW_WORDS, questionsLine } from '../../lib/club-event-refund-words.ts';
import { PAID_WORDS } from '../../lib/club-event-paid-words.ts';
import { LEAGUE_PAY_WORDS, SIGNUP_LINK_WORDS } from '../../lib/league-pay-words.ts';
import { CAMP_MONEY_WORDS } from '../../lib/club-camp-money-words.ts';
import { DEAL_WORDS } from '../../lib/club-sponsorship-deal-words.ts';
import { staffPaymentHow, type DealPayment } from '../../lib/club-sponsor-invoice.ts';

/**
 * ONE STANDARD ON EVERY PAY PATH — the parity test (Online payments, one standard, Stage 5 C3; plan §3.5, §2 Stage 5).
 *
 * One table: the PATHS (every kind of payment `online_payments` accepts) against the ROWS (plan §3.5's D1 to D29, Stage 5's
 * shared pieces, and the "different on purpose" list). Each cell is one of:
 *   kept      — cheap probes that the path has the kept form (a file holds the call, a word file holds the kept word);
 *   exempt    — the row does not apply to the path, or the path differs ON PURPOSE (ruled), with the reason;
 *   accepted  — a gap the owner ruled to leave, on this path as on the others;
 *   gap       — found and put to the owner, not yet ruled: its probe shows the gap is still there, so the day it is closed
 *               this test asks for the cell to become `kept`.
 *
 * The paths are DISCOVERED, not typed: the flows the database's check constraint accepts (the schema snapshots and the newest
 * migration that sets it). A new kind of payment (camps, clinics) fails this test, row by row, until it has a cell for each
 * one: that is the point. Adding a path is one new key in every row's `cells`.
 */

type Flow = string;
interface Probe { file: string; fn?: string; re: RegExp }
interface Value { value: () => unknown; is: string }
type Check = Probe | Value;
type Cell = { kept: Check[] } | { exempt: string } | { accepted: string } | { gap: string; shows: Probe } | { gap: string; absent: Probe };
interface Row { what: string; kept: string; where: string; cells: Record<Flow, Cell> }

const L = 'lib/online-payment-landing.ts';
const P = 'lib/money-notice-people.ts';
const ER = 'lib/club-event-refund-server.ts';
const EC = 'lib/club-event-card-server.ts';
const SD = 'lib/club-sponsorship-deal-words.ts';
const FIG = 'lib/club-money-figures.ts';
const CM = 'lib/club-camp-money-server.ts';
const CR = 'lib/club-camp-refund-server.ts';
const CW = 'lib/club-camp-money-words.ts';
const LED = 'lib/club-ledger.ts';
const p = (file: string, re: RegExp, fn?: string): Probe => ({ file, re, ...(fn ? { fn } : {}) });

// ─── The paths ────────────────────────────────────────────────────────────────────────────────────────────────────────

const FLOW_LIST = /flow = ANY \(ARRAY\[([^\]]+)\]\)/;
/** The five this table was written for (camps joined it in Board Ready Stage 7 Session 4): discovery must find each of them, so a broken reading fails instead of falling back. */
const NAMED: Flow[] = ['tournament_team', 'league_signup', 'event', 'camp', 'sponsorship'];
const sources = { snapshots: 0, migration: false };
function discoveredFlows(): Flow[] {
  const out = new Set<Flow>();
  const dumps = JSON.parse(readSource('docs/agents/db/schema-snapshots/schema_dumps.json')) as Record<string, { rls?: Array<{ table_name: string; detail: string; check_clause: string }> }>;
  for (const env of Object.values(dumps)) {
    const chk = (env.rls ?? []).find(c => c.table_name === 'online_payments' && c.detail === 'online_payments_flow_chk');
    if (chk) sources.snapshots++;
    for (const m of chk?.check_clause.match(FLOW_LIST)?.[1].matchAll(/'([a-z_]+)'::text/g) ?? []) out.add(m[1]);
  }
  // A migration not yet in the snapshots (the snapshot check catches that too; this reads it first).
  const migs = readdirMigrations().filter(f => /ADD CONSTRAINT online_payments_flow_chk CHECK \(flow IN \(/.test(readSource(f)));
  const newest = migs.at(-1);
  const list = newest ? /ADD CONSTRAINT online_payments_flow_chk CHECK \(flow IN \(([^)]+)\)\)/.exec(readSource(newest))?.[1] : null;
  if (list) sources.migration = true;
  for (const m of list?.matchAll(/'([a-z_]+)'/g) ?? []) out.add(m[1]);
  return [...out];
}
function readdirMigrations(): string[] {
  return readdirSync('supabase/migrations').filter(f => /^\d+_.*\.sql$/.test(f)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10)).map(f => `supabase/migrations/${f}`);
}

// ─── The rows ─────────────────────────────────────────────────────────────────────────────────────────────────────────

const ROWS: Record<string, Row> = {
  // ── Alerts to staff (Stage 1) ──
  D1: {
    what: 'A payment arrives', kept: 'a quiet "Payment received" notice to the people who run that part of the club (A5)', where: `${L} tellPaymentReceived`,
    cells: {
      tournament_team: { kept: [p(L, /eventType: 'payment_received',\s*title: W\.receivedTitle\(name\)/, 'tellPaymentReceived'), p(L, /if \(fresh\) await tellPaymentReceived\(op\)/, 'landCheckoutSessionInner')] },
      league_signup: { kept: [p(L, /const userIds = await leagueRefundPeople\(org\);\s*if \(!userIds\.length\) return;\s*await notify\(\{\s*orgId: org\.id, userIds, eventType: 'payment_received'/, 'tellPaymentReceived'), p(L, /if \(!result\?\.unrecorded\?\.length\) await tellPaymentReceived\(op\);/, 'landLeague')] },
      event: { kept: [p(L, /if \(op\.flow === 'event'\) \{[\s\S]*?moneyNoticePeople\(org, 'event'\)[\s\S]*?eventType: 'payment_received'/, 'tellPaymentReceived'), p(L, /if \(!res\.already\) await tellPaymentReceived\(op\)/, 'landEvent')] },
      sponsorship: { exempt: 'A5 ruled the notice for events. A sponsor\'s payment turns its deal Paid on the deal page and sends the sponsor a receipt; no bell was asked for.' },
      camp: { kept: [p(L, /rpc\('club_camp_online_land'/, 'landCamp'), p(L, /CAMP_MONEY_WORDS\.notice\.paid\(/, 'tellPaymentReceived')] },
    },
  },
  D2: {
    what: 'A bank debit bounces', kept: 'a pinned item to act on', where: `${L} raiseDebitNotice / raiseEventDebitReturned; 'act' in lib/notification-labels.ts`,
    cells: {
      tournament_team: { kept: [p(L, /if \(op\.flow === 'tournament_team' && op\.team_id\)[\s\S]*?userIds: await refundPeople\(org\), eventType/, 'raiseDebitNotice'), p('lib/notification-labels.ts', /debit_returned:\s+'act'/)] },
      league_signup: { kept: [p(L, /userIds: await leagueRefundPeople\(org\), eventType, subjectKey: 'onlinePaymentId'/, 'raiseDebitNotice')] },
      event: { kept: [p(L, /userIds: await moneyNoticePeople\(org, 'event'\), eventType: 'debit_returned'/, 'raiseEventDebitReturned'), p(L, /await raiseEventDebitReturned\(opId, emailed\)/, 'markReturned')] },
      sponsorship: { exempt: 'A sponsor pays by card only (the online_payments check: a sponsorship\'s rail is card), so no debit can bounce.' },
      camp: { kept: [p(CM, /rpc\('club_camp_online_returned'/), p(L, /CAMP_MONEY_WORDS\.notice\.returned\.title\(/)] },
    },
  },
  D3: {
    what: 'A refund does not reach the card', kept: 'pinned on every path', where: `'card_refund_failed' ('act' in lib/notification-labels.ts) through each path's people`,
    cells: {
      tournament_team: { kept: [p(L, /userIds: await refundPeople\(org\), eventType: 'card_refund_failed'/, 'refundFailed'), p('lib/notification-labels.ts', /card_refund_failed:\s+'act'/)] },
      league_signup: { kept: [p(L, /userIds: await leagueRefundPeople\(org\), eventType: 'card_refund_failed'/, 'leagueRefundFailed')] },
      event: { kept: [p(ER, /const userIds = await eventMoneyPeople\(org\.id\);[\s\S]*eventType: pinned \? 'card_refund_failed' : 'event_refund'/, 'notifyEventPeople'), p(EC, /eventType: accepted \? 'event_late_refund' : 'card_refund_failed'/, 'notifyEventGroup')] },
      sponsorship: { kept: [p(L, /userIds: await sponsorshipPeople\(org\), eventType: 'card_refund_failed'/, 'raiseSponsorRefundFailed')] },
      camp: { kept: [p(CR, /campRefundPartId/), p(CR, /MW\.notice\.failed\.title\(/)] },
    },
  },
  D4: {
    what: 'A dispute opens', kept: 'an item, an email, a 3-day reminder and a desk copy', where: `${L} afterDisputeApplied, raiseDisputed, sendDisputeReminders`,
    cells: {
      tournament_team: { kept: [p(L, /await raiseDisputed\(org, op, d\);\s*if \(!d\.opened_emailed_at\) await sendDisputeOpenedEmail\(org, op, d\)/, 'afterDisputeApplied'), p(L, /const who = ev \? null : await disputeWho\(op\);[\s\S]*disputeReminderEmailHtml\(/, 'sendDisputeReminders')] },
      league_signup: { kept: [p(L, /moneyNoticePeople\(org, op\.flow === 'tournament_team' \? 'tournament_team' : 'league_signup'\)[\s\S]*userIds: desk, eventType: 'card_disputed'/, 'raiseDisputed'), p(L, /await raiseDisputed\(org, op, d\);\s*if \(!d\.opened_emailed_at\) await sendDisputeOpenedEmail\(org, op, d\)/, 'afterDisputeApplied'), p(L, /const who = ev \? null : await disputeWho\(op\);[\s\S]*disputeReminderEmailHtml\(/, 'sendDisputeReminders')] },
      event: { kept: [p(L, /if \(op\.flow === 'event' \|\| op\.flow === 'camp'\) \{ await afterEventDispute\(org, op, d\); return; \}/, 'afterDisputeApplied'), p(L, /eventType: 'card_disputed'[\s\S]*if \(!d\.opened_emailed_at\) await sendDisputeOpenedEmail\(org, op, d\)/, 'afterEventDispute'), p(L, /const ev = op\.flow === 'event' \|\| op\.flow === 'camp' \? await eventDisputeFacts\(org, op\) : null/, 'sendDisputeReminders')] },
      sponsorship: { exempt: 'Owner ruling 2026-12-16 (Session C call 4): a sponsor\'s dispute raises the item on the deal and no email or 3-day reminder; a sponsor is a business and the deal page is enough.' },
      camp: { kept: [p(L, /op\.flow === 'event' \|\| op\.flow === 'camp'/, 'afterDisputeApplied'), p(L, /op\.flow === 'event' \|\| op\.flow === 'camp'/, 'sendDisputeReminders'), p(CW, /dispute: \(camp: string\) => `A card payment for \$\{camp\} is disputed`/)] },
    },
  },
  D5: {
    what: 'Where an alert opens', kept: 'the row it is about', where: `${L} recordHref, dealHref; ${P} eventNoticeHref`,
    cells: {
      tournament_team: { kept: [p(L, /return op\.team_id \? `\$\{base\}&team=\$\{op\.team_id\}` : base;/, 'recordHref'), p(L, /team_id: team \? \(op\.team_id as string\) : null,/, 'teamRefundFailedWords'), p(L, /link: recordHref\(org, \{ tournament_id: data\.tournament_id, season_id: null, team_id: data\.team_id \}\)/, 'refundFailed'), p(L, /link: recordHref\(org, \{ tournament_id: op\.tournament_id, season_id: null, team_id: op\.team_id \}\)/, 'teamPartRefundFailed')] },
      league_signup: { kept: [p(L, /link: recordHref\(org, \{ tournament_id: null, season_id: \(op\.season_id as string \| null\) \?\? null \},\s*\{ regId: \(item\?\.registration_id as string \| null\) \?\? null, at: 'card' \}\)/, 'leagueRefundFailed')] },
      event: { kept: [p(P, /signupId \? `\/\$\{orgSlug\}\/admin\/events\/\$\{eventId\}\?signup=\$\{signupId\}`/, 'eventNoticeHref'), p(ER, /link: eventNoticeHref\(org\.slug, m\?\.event_id \?\? null, m\?\.signup_id \?\? null\)/, 'notifyEventPeople')] },
      sponsorship: { kept: [p(L, /link: dealHref\(org, r\.deal_id as string\)/, 'raiseSponsorRefundFailed'), p(L, /const link = dealHref\(org, dealId\);/, 'afterSponsorDispute')] },
      camp: { kept: [p('app/api/admin/accounting/online-payments/[paymentId]/route.ts', /\/admin\/events\/sign-ups\?camp=\$\{rec\.eventId\}&signup=\$\{rec\.signupId\}/, 'doorFor')] },
    },
  },
  D6: {
    what: 'Who is told', kept: 'whoever runs that part of the club, and the owners (A1)', where: `${P} moneyNoticePeople`,
    cells: {
      tournament_team: { kept: [p(L, /const refundPeople = \(org: Organization\): Promise<string\[\]> => moneyNoticePeople\(org, 'tournament_team'\);/)] },
      league_signup: { kept: [p(L, /const leagueRefundPeople = \(org: Organization\): Promise<string\[\]> => moneyNoticePeople\(org, 'league_signup'\);/)] },
      event: { kept: [p(P, /return await moneyNoticePeople\(org, 'event'\)/, 'eventMoneyPeople')] },
      sponsorship: { kept: [p(L, /const sponsorshipPeople = \(org: Organization\): Promise<string\[\]> => moneyNoticePeople\(org, 'sponsorship'\);/)] },
      camp: { kept: [p(P, /return await moneyNoticePeople\(org, 'event'\)/, 'eventMoneyPeople'), p(CM, /eventMoneyPeople\(/)] },
    },
  },
  // ── Words (Stage 2; plan "Stage 2 kept sentences"). Sponsorships were not a column of §3.5 and Stage 2 ruled them for D12 and
  //    D14 only; the owner ruled the deal's words in on 2026-12-16 (Session C call 5), chosen by /marketing and built in the Stage 5 follow-up Session B.
  D7: {
    what: 'A refund in progress', kept: '"Refund on its way"', where: 'PAY_STATE_WORDS.refundOnItsWay in lib/online-payment-words.ts',
    cells: {
      tournament_team: { kept: [{ value: () => ONLINE_PAYMENTS_WORDS.status.refund_on_its_way, is: PAY_STATE_WORDS.refundOnItsWay }, { value: () => TEAM_ROW_WORDS.refundPending(false), is: 'Refund on its way to the card' }] },
      league_signup: { kept: [{ value: () => CARD_REFUND_WORDS.record.pill.pending, is: PAY_STATE_WORDS.refundOnItsWay }] },
      event: { kept: [{ value: () => EVENT_REFUND_WORDS.club.pills.onItsWay, is: PAY_STATE_WORDS.refundOnItsWay }] },
      sponsorship: { kept: [{ value: () => DEAL_WORDS.card.chipPending, is: PAY_STATE_WORDS.refundOnItsWay }, { value: () => DEAL_WORDS.card.lineRefundPending(50), is: 'Refund of $50.00 on its way' }] },
      camp: { kept: [{ value: () => CAMP_MONEY_WORDS.record.refundGoing, is: PAY_STATE_WORDS.refundOnItsWay }, { value: () => CAMP_MONEY_WORDS.child.going, is: PAY_STATE_WORDS.refundOnItsWay }] },
    },
  },
  D8: {
    what: 'The bank took the money back', kept: '"Returned by the bank" for a debit, "Taken back by the bank" for a lost dispute', where: 'PAY_STATE_WORDS.returnedByBank / takenBack',
    cells: {
      tournament_team: { kept: [{ value: () => TEAM_ROW_WORDS.debitReversed('Dec 1'), is: 'Returned by the bank, Dec 1' }, { value: () => DISPUTE_WORDS.teamRowLost('Dec 1'), is: 'Taken back by the bank, Dec 1' }] },
      league_signup: { kept: [{ value: () => MONEY_PAGE_WORDS.what.returned('1042', ''), is: 'Returned by the bank · receipt 1042' }, { value: () => DISPUTE_WORDS.moneyHow, is: PAY_STATE_WORDS.takenBack }] },
      event: { kept: [{ value: () => EVENT_REFUND_WORDS.club.pills.takenBack('bank_debit'), is: PAY_STATE_WORDS.returnedByBank }, { value: () => EVENT_REFUND_WORDS.club.pills.takenBack('card'), is: PAY_STATE_WORDS.takenBack }] },
      sponsorship: { kept: [{ value: () => DEAL_WORDS.card.chipTakenBack, is: PAY_STATE_WORDS.takenBack }] },
      camp: { kept: [p(CW, /returned: 'Returned by the bank',\s*reversed: 'Taken back by the bank',/)] },
    },
  },
  D9: {
    what: 'Recording a hand payment', kept: '"Mark received", "Date received", "How"', where: 'TEAM_PAYMENT_WORDS (lib/registration-words.ts)',
    cells: {
      tournament_team: { kept: [{ value: () => [TEAM_PAYMENT_WORDS.record, TEAM_PAYMENT_WORDS.paidOn, TEAM_PAYMENT_WORDS.how].join(' | '), is: 'Mark received | Date received | How' }] },
      league_signup: { kept: [{ value: () => [RECV_WORDS.submit, RECV_WORDS.dateLabel, RECV_WORDS.howLabel].join(' | '), is: 'Mark received | Date received | How' }] },
      event: { kept: [{ value: () => [PAID_WORDS.receive.go, PAID_WORDS.receive.day, PAID_WORDS.receive.how].join(' | '), is: 'Mark received | Date received | How' }] },
      sponsorship: { kept: [{ value: () => [DEAL_WORDS.deal.record, DEAL_WORDS.deal.recordDate, DEAL_WORDS.deal.recordHow].join(' | '), is: 'Mark received | Date received | How' }, { value: () => [DEAL_WORDS.deal.recordTitle, DEAL_WORDS.deal.recordButton].join(' | '), is: 'Mark a payment received | Mark received' }] },
      camp: { kept: [p(CW, /on: 'Date received',/), p(CW, /how: 'How',/), p(CW, /markReceived: 'Mark received',/)] },
    },
  },
  D10: {
    what: 'Money still owed', kept: '"Still owing" ("Held, unpaid" stays for held spots)', where: 'PAY_STATE_WORDS.stillOwing',
    cells: {
      tournament_team: { kept: [{ value: () => TEAM_PAYMENT_WORDS.stillDue, is: PAY_STATE_WORDS.stillOwing }] },
      league_signup: { kept: [{ value: () => MONEY_PAGE_WORDS.tabs.owing, is: PAY_STATE_WORDS.stillOwing }] },
      event: { kept: [p('lib/club-event-team-bill-words.ts', /outstanding: 'Still owing'/)] },
      sponsorship: { kept: [{ value: () => DEAL_WORDS.deal.figOwing, is: PAY_STATE_WORDS.stillOwing }] },
      camp: { kept: [p(CW, /owed: 'Still owing',/)] },
    },
  },
  D11: {
    what: 'An online payment on a staff row', kept: '"Online, card" and "Online, bank debit"', where: 'PAY_STATE_WORDS.onlineCard / onlineBankDebit',
    cells: {
      tournament_team: { kept: [{ value: () => [TEAM_PAYMENT_WORDS.methods.online_card, TEAM_PAYMENT_WORDS.methods.online_bank].join(' | '), is: 'Online, card | Online, bank debit' }] },
      league_signup: { kept: [{ value: () => [paymentMethodWord('online_card'), paymentMethodWord('online_bank')].join(' | '), is: 'Online, card | Online, bank debit' }] },
      event: { kept: [{ value: () => [PAID_WORDS.whosComing.howCell.card, PAID_WORDS.whosComing.howCell.bank_debit].join(' | '), is: 'Online, card | Online, bank debit' }] },
      // The invoice the sponsor files keeps "Card, Visa •••• 4242" (paymentHow); the staff rows say the shared word, and the payment's
      // window names the card (the row's day and how already make the two items a dot may join).
      sponsorship: { kept: [{ value: () => staffPaymentHow({ method: 'card', reference: null, card: { brand: 'visa', last4: '4242' } as DealPayment['card'] }), is: PAY_STATE_WORDS.onlineCard }, { value: () => staffPaymentHow({ method: 'cheque', reference: '004417' }), is: 'Cheque 004417' }, p('components/admin/kit/club/sponsorships/DealPaymentWindows.tsx', /const how = staffPaymentHow\(p\);/), p('components/admin/kit/club/sponsorships/DealScreen.tsx', /paymentMethodInSentence\(staffPaymentHow\(lastIn\)\)/), p('lib/club-sponsorship-deals-server.ts', /last\.card \? PAY_STATE_WORDS\.onlineCard : DUES_PAYMENT_METHOD_LABEL\[last\.method\]/)] },
      camp: { kept: [p(CW, /\. Online, \$\{HOW\[m\]\}`/)] },
    },
  },
  D12: {
    what: 'How long a card refund takes', kept: '"Your card company decides when it shows" (A8)', where: 'REFUND_BLOCK_WORDS.arrives',
    cells: {
      tournament_team: { kept: [{ value: () => REFUND_BLOCK_WORDS.arrives(false), is: 'Your card company decides when it shows.' }] },
      league_signup: { kept: [{ value: () => END_WORDS.cardArrives, is: 'The family’s card company decides when it shows' }] },
      event: { kept: [p('lib/club-event-paid-words.ts', /Your card company decides when it shows\./)] },
      sponsorship: { kept: [{ value: () => DEAL_WORDS.card.reachedSub, is: 'The sponsor’s card company decides when it shows.' }] },
      // A camp's refund words take the club event's own clause (`backTo`), so the two say it the same way.
      camp: { kept: [p('lib/club-event-refund-words.ts', /Your card company decides when it shows\./), p(CW, /import \{[^}]*\bbackTo\b[^}]*\} from '\.\/club-event-refund-words'/)] },
    },
  },
  D13: {
    what: 'The questions line', kept: 'the events form, "Questions? Write to {contact}."', where: 'payerQuestions in lib/online-payment-words.ts',
    cells: {
      tournament_team: { kept: [{ value: () => payerQuestions('Acme', 'a@b.ca'), is: 'Questions? Write to a@b.ca.' }] },
      league_signup: { kept: [{ value: () => SIGNUP_LINK_WORDS.finishedQuestions('Acme', 'a@b.ca'), is: 'Questions? Write to a@b.ca.' }] },
      event: { kept: [{ value: () => questionsLine('a@b.ca', 'Acme'), is: 'Questions? Write to a@b.ca.' }] },
      // A sponsor's email keeps "Reply to this email": its Reply-To is the club's contact (a business answers by email), then the kept "write to".
      sponsorship: { kept: [{ value: () => DEAL_WORDS.email.questions('Pat Lee', 'pat@club.ca'), is: 'Questions? Reply to this email, or write to Pat Lee at pat@club.ca.' }, { value: () => DEAL_WORDS.email.questions(null, 'pat@club.ca'), is: 'Questions? Reply to this email, or write to pat@club.ca.' }] },
      camp: { kept: [{ value: () => CAMP_MONEY_WORDS.email.questions('a@b.ca', 'Acme'), is: 'Questions? Write to a@b.ca.' }] },
    },
  },
  D14: {
    what: 'A dead link', kept: '"This link no longer works."', where: 'PAY_WORDS.error.linkInvalid',
    cells: {
      tournament_team: { kept: [{ value: () => PAY_WORDS.error.linkInvalid, is: 'This link no longer works. Ask the organizer to email you a new one.' }] },
      league_signup: { kept: [{ value: () => SIGNUP_LINK_WORDS.replacedTitle, is: 'This link no longer works' }] },
      event: { kept: [{ value: () => WITHDRAW_WORDS.mine.say.gone, is: 'This link no longer works.' }] },
      sponsorship: { kept: [{ value: () => DEAL_WORDS.page.notFound, is: 'This link no longer works. Ask the club for a new one.' }] },
      camp: { kept: [p('lib/club-camp-signup.ts', /noLonger: 'This link no longer works\.',/)] },
    },
  },
  D15: {
    what: 'The umbrella word', kept: '"online payments", since bank debit exists', where: 'PAY_WORDS.error.clubNotTaking',
    cells: {
      tournament_team: { kept: [{ value: () => PAY_WORDS.error.clubNotTaking('Acme'), is: 'Acme isn’t taking online payments right now.' }] },
      league_signup: { kept: [{ value: () => LEAGUE_PAY_WORDS.mail.payLineOnly, is: 'Pay online.' }] },
      event: { kept: [{ value: () => EVENT_REFUND_WORDS.club.say.switchOff, is: 'Online payments aren’t available right now. Refund it in Stripe.' }] },
      sponsorship: { exempt: 'Stage 2 left a sponsor\'s card lines as they are: a sponsor pays by card only, so "card" is the true word.' },
      camp: { kept: [p(CW, /paused: \(club: string\) => `\$\{club\} isn’t taking online payments right now\./)] },
    },
  },
  D16: {
    what: 'The fee setting\'s label', kept: '"Who pays the processing fee"', where: 'PAYOUTS_WORDS.before.whoLabel / record.feeEditLabel',
    cells: {
      tournament_team: { kept: [{ value: () => [PAYOUTS_WORDS.before.whoLabel, PAYOUTS_WORDS.record.feeEditLabel].join(' | '), is: 'Who pays the processing fee | Who pays the processing fee' }] },
      league_signup: { kept: [{ value: () => PAYOUTS_WORDS.before.whoLabel, is: 'Who pays the processing fee' }] },
      event: { kept: [{ value: () => PAYOUTS_WORDS.before.whoLabel, is: 'Who pays the processing fee' }] },
      sponsorship: { exempt: 'A sponsor\'s fee is its own row on the same Payouts card ("Processing fee on sponsorships": the sponsor pays it, or the club), one setting for the club, not the families\' one.' },
      camp: { kept: [{ value: () => PAYOUTS_WORDS.before.whoLabel, is: 'Who pays the processing fee' }] },
    },
  },
  D17: {
    what: 'The button in a pay-link email', kept: '"Pay now" for a team; "Your sign-up" for house league (W1)', where: 'ONLINE_EMAIL_WORDS.payNow; SIGNUP_LINK_WORDS.mail.button',
    cells: {
      tournament_team: { kept: [{ value: () => ONLINE_EMAIL_WORDS.payNow, is: 'Pay now' }] },
      league_signup: { kept: [{ value: () => SIGNUP_LINK_WORDS.mail.button, is: 'Your sign-up' }] },
      event: { exempt: 'Events have no pay link: a family pays at sign-up (different on purpose, §3.5).' },
      sponsorship: { exempt: 'A sponsor\'s email opens the invoice, where the sponsor may pay by cheque, e-transfer or card: not a pay-link email.' },
      camp: { kept: [p('lib/club-camp-signup.ts', /button: 'Your sign-up',/)] },
    },
  },
  // ── Formats ──
  D18: {
    what: 'Money', kept: 'cents wherever the amount is a record of money', where: 'money() in lib/online-payment-words.ts; formatLeagueMoney(…, { record: true }); lib/club-event-price.ts money()',
    cells: {
      tournament_team: { kept: [{ value: () => money(450), is: '$450.00' }] },
      league_signup: { kept: [p('lib/league-money.ts', /const whole = c % 100 === 0 && !opts\.record;/)] },
      event: { kept: [p('lib/club-event-price.ts', /minimumFractionDigits: 2, maximumFractionDigits: 2/)] },
      sponsorship: { kept: [{ value: () => DEAL_WORDS.deal.recordOwing(150), is: 'Still owing $150.00' }] },
      camp: { kept: [p(CW, /import \{ money, ratePct \} from '\.\/club-event-price';/)] },
    },
  },
  D19: {
    what: 'Paid and refund days', kept: 'a record carries the year when it is not this year (W3, formatRecordDay)', where: 'formatRecordDay in lib/timezone.ts',
    cells: {
      tournament_team: { kept: [p('lib/team-payments.ts', /return paidOn \? formatRecordDay\(paidOn, today\) : earlier;/)] },
      league_signup: { kept: [p('lib/league-registration-state.ts', /return formatRecordDay\(v\.slice\(0, 10\), today, timeZone\);/)] },
      event: { kept: [p('components/admin/kit/club/events/WhosComing.tsx', /const day = \(value: string\) => formatRecordDay\(value\);/)] },
      // A due day is a deadline, not a record day: it stays "Apr 2". The sponsor's page and papers keep the year always (filed by a business).
      sponsorship: { kept: [{ value: () => DEAL_WORDS.deal.paymentVoided('2025-03-01', 'Pat', 'typo'), is: 'Voided Mar 1, 2025 by Pat: typo' }, { value: () => DEAL_WORDS.deal.figDue('2025-04-02'), is: 'due Apr 2' }, p(SD, /const day = \(d: string\) => formatRecordDay\(d\);/), p('components/admin/kit/club/sponsorships/DealPaymentWindows.tsx', /\$\{formatRecordDay\(p\.receivedOn\)\} · \$\{how\}/)] },
      camp: { kept: [p(CW, /paid: \(d: string, m: CampMethod\) => `Paid \$\{formatRecordDay\(d\)\}, \$\{HOW\[m\]\}`/), p(CW, /refunded: \(d: string\) => `Refunded \$\{formatRecordDay\(d\)\}`/)] },
    },
  },
  // ── Behaviour (Stages 0 and 4) ──
  D20: {
    what: 'How long Stripe\'s page stays open', kept: '2 hours for a team and house league (A7); 32 minutes for events, where spots are held (ruled)', where: 'PAY_PAGE_LIFE_MS in lib/online-pay-pages.ts',
    cells: {
      tournament_team: { kept: [p('lib/online-pay-pages.ts', /export const PAY_PAGE_LIFE_MS = 2 \* 60 \* 60 \* 1000;/), p('app/api/pay/team/[token]/route.ts', /expiresAt: payPageExpiresAt\(\),/)] },
      league_signup: { kept: [p('app/api/pay/league/[token]/route.ts', /expiresAt: payPageExpiresAt\(\),/)] },
      event: { exempt: 'Ruled (D20): 32 minutes, the spots are held while the page is open.' },
      sponsorship: { exempt: 'Ruled (D20): Stripe\'s own 24 hours, a page reused for 23 (an invoice, nothing is held).' },
      camp: { kept: [p(CM, /32 \* 60/)] },
    },
  },
  D21: {
    what: 'The payer sees a part refund', kept: 'yes on every path (B11)', where: 'the receipt card on each payer page',
    cells: {
      tournament_team: { kept: [p('components/public/TeamPayContent.tsx', /refunds=\{r\.refunds\} refundedWhole=\{r\.refunded\}/)] },
      league_signup: { kept: [p('components/public/LeaguePayBlock.tsx', /refunds=\{r\.refunds\} refundedWhole=\{r\.refunded\}/)] },
      event: { kept: [p('components/public/YourEventSignup.tsx', /WD\.mine\.refunded\(l\.amountCents, formatRecordDay\(l\.day\), l\.standsCents\)/)] },
      sponsorship: { kept: [p('components/public/SponsorDealContent.tsx', /view\.refunds\.filter\(r => r\.creditNumber\)\.map\(r => \(/)] },
      camp: { kept: [p(CW, /refunded: \(d: string\) => `Refunded \$\{formatRecordDay\(d\)\}`/), p(CW, /going: 'Refund on its way',/)] },
    },
  },
  D22: {
    what: 'A refund is held back during a dispute', kept: 'yes on every path (B7)', where: `refuseWhileDisputed in ${L}`,
    cells: {
      tournament_team: { kept: [p(L, /await refuseWhileDisputed\(p\.onlinePaymentId\);/, 'refundOnlinePayment')] },
      league_signup: { kept: [p(L, /await refuseWhileDisputed\(onlinePaymentId\);/, 'refundLeagueToCard')] },
      event: { kept: [p(ER, /if \(!cancel && \(await disputedPayments\(ids\)\)\.size\) return \{ ok: false, status: 409, error: S\.disputed \};/, 'onlineRefundRefusal')] },
      sponsorship: { kept: [p(L, /refundBlockedByDispute\(await listDisputes\(online\.stripe_account_id, online\.stripe_payment_intent_id\)\)/, 'refundSponsorCard')] },
      camp: { kept: [p('supabase/migrations/669_a_camp_gives_money_back.sql', /online_payment_disputes d where d\.online_payment_id = v_op and d\.closed_at is null\)\s+then 'waiting' else 'pending'/), p(CW, /disputed: 'Their bank is disputing this payment\./)] },
    },
  },
  D23: {
    what: 'A refund while the switch is off', kept: 'refused on every path (A3)', where: 'onlinePaymentsOn() at each refund door',
    cells: {
      tournament_team: { kept: [p('app/api/admin/tournaments/[tournamentId]/registrations/online-payments/route.ts', /if \(!onlinePaymentsOn\(\)\) return json\(\{ error: ONLINE_PAYMENTS_OFF_ERROR \}, 404\);/)] },
      league_signup: { kept: [p('app/api/admin/house-league/seasons/[seasonId]/registrations/[regId]/route.ts', /if \(!onlinePaymentsOn\(\)\) return \{ refundedCents: 0, error: /, 'refundChildToCard')] },
      event: { kept: [p(ER, /if \(!onlinePaymentsOn\(\)\) return \{ ok: false, status: 409, error: cancel \? S\.switchOffCancel : S\.switchOff \};/, 'onlineRefundRefusal')] },
      sponsorship: { kept: [p('app/api/admin/sponsorships/deals/[dealId]/payments/[paymentId]/refund/route.ts', /if \(!onlinePaymentsOn\(\)\) return refused\(C\.errRefundOff, 409, 'switch_off'\);/)] },
      camp: { kept: [p(CR, /if \(!onlinePaymentsOn\(\)\) return no\(409, MW\.check\.switchOff\);/, 'onlineRefusal'), p(CW, /switchOff: 'Online payments are off right now, so this can’t be refunded yet\.',/)] },
    },
  },
  D24: {
    what: 'When a refund reaches the books', kept: 'ruled per path (fine)', where: `applyStripeRefund in ${L}`,
    cells: {
      tournament_team: { exempt: 'Ruled: a part refund books when Stripe accepts it, a whole refund when it succeeds.' },
      league_signup: { exempt: 'Ruled: it books when Stripe accepts it.' },
      event: { exempt: 'Ruled: it books when it succeeds (the database books only a succeeded answer).' },
      sponsorship: { exempt: 'Its own rule, as events: it books when it succeeds; a pending one only keeps Stripe\'s id.' },
      camp: { exempt: 'Ruled with the others (mig 669): a part books when it is settled (club_camp_refund_part_done), a succeeded answer from Stripe or the club\'s Mark refunded; a pending part books nothing.' },
    },
  },
  D25: {
    what: 'What a refund does to the figures', kept: 'lowers Collected (A4)', where: 'isFeeRefund in lib/club-money-figures.ts',
    cells: {
      tournament_team: { kept: [p(FIG, /case 'online_payment': return l\.category != null && TOURNAMENT_REFUND_KEYS\.includes\(l\.category\);/, 'isFeeRefund')] },
      league_signup: { kept: [p(FIG, /case 'league_registration': return true;/, 'isFeeRefund')] },
      event: { kept: [p(FIG, /case 'club_event': return l\.category === 'event_tickets';/, 'isFeeRefund')] },
      sponsorship: { kept: [p(FIG, /case 'sponsorship_deal': return l\.category === 'club_sponsorship';/, 'isFeeRefund')] },
      camp: { kept: [p(FIG, /case 'club_camp': return l\.category === 'camp_fees';/, 'isFeeRefund')] },
    },
  },
  D26: {
    what: 'The Type filter in the ledger', kept: 'a refund sits with its receipt; events get their own type', where: 'lineType in lib/club-ledger.ts',
    cells: {
      tournament_team: { kept: [p(LED, /if \(bookKind === 'tournament'\) return 'tournament_fees';/, 'lineType')] },
      league_signup: { kept: [p(LED, /if \(l\.sourceModule === SOURCE_MODULE\.leagueFee\) return 'house_league_fees';/, 'lineType')] },
      event: { kept: [p(LED, /if \(l\.sourceModule === SOURCE_MODULE\.clubEvent\) return 'event_tickets';/, 'lineType')] },
      sponsorship: { kept: [p(LED, /if \(l\.sourceModule === SOURCE_MODULE\.sponsorshipDeal\) return 'sponsorships';/, 'lineType')] },
      camp: { kept: [p(LED, /if \(l\.sourceModule === SOURCE_MODULE\.clubCamp\) return 'camp_fees';/, 'lineType')] },
    },
  },
  D27: {
    what: 'A hand refund dated in a closed year', kept: 'one behaviour, and it says what it did', where: 'ClosedYearRefundNote',
    cells: {
      tournament_team: { kept: [p('app/[orgSlug]/admin/tournaments/registrations/components/HandRefundWindow.tsx', /<ClosedYearRefundNote day=\{sentOn\} fiscal=\{fiscal\} record="payment" \/>/)] },
      league_signup: { kept: [p('components/admin/kit/club/league/registrations/EndWindow.tsx', /<ClosedYearRefundNote id="regs-end-closed" day=\{day\} fiscal=\{fiscal\} record="registration" \/>/)] },
      event: { kept: [p('components/admin/kit/club/events/RefundByHand.tsx', /<ClosedYearRefundNote [^>]*record=\{team \? 'payment' : 'signup'\} \/>/)] },
      sponsorship: { exempt: 'A sponsor\'s refund goes to the card through Stripe and books today; there is no hand-refund window (money sent another way is typed in the Ledger, which refuses a closed day).' },
      camp: { kept: [p('components/admin/kit/club/events/CampMoneyWindows.tsx', /<ClosedYearRefundNote id="camp-sent-closed"/)] },
    },
  },
  D28: {
    what: 'A pointer to Payouts on the working screen', kept: 'on the Teams, Money and Events screens', where: 'PayoutsStatusLine',
    cells: {
      tournament_team: { kept: [p('app/[orgSlug]/admin/tournaments/registrations/page.tsx', /<PayoutsStatusLine orgSlug=\{currentOrg\.slug\} planId=\{currentOrg\.planId\} home=/)] },
      league_signup: { kept: [p('app/[orgSlug]/admin/house-league/seasons/[seasonId]/money/page.tsx', /<PayoutsStatusLine orgSlug=\{currentOrg\.slug\} planId=\{currentOrg\.planId\} home="club" program="league" \/>/)] },
      event: { kept: [p('components/admin/kit/club/events/EventsScreen.tsx', /<PayoutsStatusLine orgSlug=\{currentOrg\.slug\} planId=\{currentOrg\.planId\} home="club" treasurerLine=\{false\} program="event" \/>/)] },
      sponsorship: { exempt: 'Owner ruling 2026-12-16 (Session C call 6): no Payouts pointer on the Sponsorships screens; the card button is simply absent when payouts are off.' },
      camp: { kept: [p('components/admin/kit/club/events/EventsScreen.tsx', /<PayoutsStatusLine orgSlug=\{currentOrg\.slug\} planId=\{currentOrg\.planId\} home="club" treasurerLine=\{false\} program="event" \/>/)] },
    },
  },
  D29: {
    what: 'After a payment fails to record', kept: 'a team and a family cannot pay again (B6); events refund in full automatically (stay)', where: 'the unrecorded_payment refusal',
    cells: {
      tournament_team: { kept: [p('lib/team-pay-facts.ts', /else if \(\(unrecordedRows \?\? \[\]\)\.length > 0\) refusal = 'unrecorded_payment';/)] },
      league_signup: { kept: [p('lib/league-pay-facts.ts', /else if \(unrecorded\) refusal = 'unrecorded_payment';/)] },
      event: { kept: [p(L, /rpc\('club_event_online_refund_unrecorded', \{ p_online_payment: op\.id \}\);[\s\S]*?await refundLatePayment\(refundId as string,/, 'landEvent')] },
      sponsorship: { kept: [p('lib/sponsor-card-server.ts', /if \(await unrecordedCardPayment\(p\.orgId, p\.dealId\)\) return \{ ok: false, error: C\.errReceived, status: 409, code: 'paid' \};/, 'openSponsorCheckout')] },
      camp: { kept: [p(L, /notice\.unrecorded\(/, 'landCamp'), p(CM, /campPaidUnrecorded\(record\.id\)/)] },
    },
  },
  // ── Stage 5: the shared pieces ──
  S1: {
    what: 'The one gate (can this club take payments now)', kept: 'each path asks clubCanTakePayments', where: 'lib/club-takes-payments.ts',
    cells: {
      tournament_team: { kept: [p('lib/team-pay-facts.ts', /clubCanTakePayments\(org, account, \{ plan: false \}\)/)] },
      league_signup: { kept: [p('lib/league-pay-facts.ts', /clubCanTakePayments\(org, account, \{ plan: false \}\)/)] },
      event: { kept: [p(EC, /clubCanTakePayments\(door, facts, \{ termsAgreed: eventTermsAgreed\(row\.terms_version\) \}\)/)] },
      sponsorship: { kept: [p('lib/sponsor-card-server.ts', /clubCanTakePayments\(org, account, \{ feature: false \}\)/, 'sponsorCardFacts')] },
      camp: { kept: [p(CM, /readEventCardClub\(p\.org\.id\)/)] },
    },
  },
  S2: {
    what: 'One close of Stripe\'s page', kept: 'closeOpenPage / settleOpenPage', where: 'lib/stripe-page-close.ts',
    cells: {
      tournament_team: { kept: [p('app/api/pay/team/[token]/route.ts', /const page = await settleOpenPage\(open,/, 'openSessionFor')] },
      league_signup: { kept: [p('app/api/pay/league/[token]/route.ts', /const page = await settleOpenPage\(open,/, 'openSessionFor')] },
      event: { kept: [p(EC, /if \(await closeOpenPage\(op\.stripe_account_id as string, op\.stripe_checkout_session_id as string\) !== 'closed'\) return false;/, 'leaveEventPage')] },
      sponsorship: { kept: [p('lib/sponsor-card-server.ts', /const page = await settleOpenPage\(data,/, 'openPageFor')] },
      camp: { kept: [p(CM, /closeOpenPage\(|settleOpenPage\(/)] },
    },
  },
  S3: {
    what: 'One return from Stripe\'s page', kept: 'confirmReturnedPayment', where: 'lib/pay-return.ts',
    cells: {
      tournament_team: { kept: [p('app/api/pay/team/[token]/status/route.ts', /await confirmReturnedPayment\(op, sessionId\)/)] },
      league_signup: { kept: [p('app/api/pay/league/[token]/status/route.ts', /await confirmReturnedPayment\(op, sessionId\)/)] },
      event: { exempt: 'Its return is a page, not a poll: the your-sign-up page lands the session at once and reads its own record (Session A).' },
      sponsorship: { exempt: 'Its poll re-lands a paid payment that never landed, at most once a minute (owner walk 2026-11-24): kept apart on purpose.' },
      camp: { exempt: 'Its return is a page, not a poll, as events: Your sign-up lands the session at once and reads its own record.' },
    },
  },
  S4: {
    what: 'A refund left on its way is settled by the daily job', kept: 'a never-asked refund is asked again, and an accepted one still pending a day on is read again from Stripe', where: 'app/api/platform-admin/stripe-fees-daily/route.ts',
    cells: {
      tournament_team: { kept: [p(L, /\.in\('online_payments\.flow', \['tournament_team', 'league_signup'\]\)\.order\('created_at'\)\.limit\(50\);\s*if \(error\) throw error;/, 'sweepStuckCardRefunds'), p(L, /const refund = await retrieveRefund\(op\.stripe_account_id, s\.stripe_refund_id\);/, 'sweepStuckCardRefunds')] },
      league_signup: { kept: [p(L, /if \(op\.flow === 'league_signup'\) await leagueRefundFailed\(row\.id, null, message\);/, 'sweepStuckCardRefunds')] },
      event: { kept: [p(ER, /const a = await makeClubRefund\(r\.id\);/, 'sweepClubRefunds'), p(ER, /const s = await retrieveRefund\(op\.stripe_account_id as string, r\.stripe_refund_id\);/, 'sweepClubRefunds')] },
      sponsorship: { kept: [p(L, /\.eq\('origin', 'app'\)\.eq\('status', 'pending'\)\.not\('stripe_refund_id', 'is', null\)\.lt\('created_at', dayAgo\)\.order\('created_at'\)\.limit\(50\);/, 'sweepStuckSponsorRefunds'), p(L, /const refund = await retrieveRefund\(op\.stripe_account_id, s\.stripe_refund_id\);\s*if \(refund\.status !== 'pending'\) \{ await settleSponsorRefund\(s\.org_id, s\.id, refund\); reread\+\+; \}/, 'sweepStuckSponsorRefunds')] },
      camp: { kept: [p(CR, /await retrieveRefund\(op\.stripe_account_id as string, p\.stripe_refund_id\)/, 'runCampRefundSweep')] },
    },
  },
  S5: {
    what: 'A refund the daily job asks again still waits on the switch and an open dispute', kept: 'not re-sent while the switch is off or a dispute is open (S0-4, B7)', where: `sweepStuckCardRefunds in ${L}`,
    cells: {
      tournament_team: { kept: [p(L, /if \(!asking \|\| \(await disputedPayments\(\[op\.id\]\)\)\.size\) \{ waiting\+\+; continue; \}/, 'sweepStuckCardRefunds')] },
      league_signup: { kept: [p(L, /if \(!asking \|\| \(await disputedPayments\(\[op\.id\]\)\)\.size\) \{ waiting\+\+; continue; \}/, 'sweepStuckCardRefunds')] },
      event: { kept: [p(ER, /if \(!onlinePaymentsOn\(\) \|\| \(await disputedPayments\(\[r\.online_payment_id\]\)\)\.size\) return null;/, 'makeClubRefund')] },
      sponsorship: { kept: [p(L, /const asking = onlinePaymentsOn\(\);/, 'sweepStuckSponsorRefunds'), p(L, /if \(!asking \|\| \(await disputedPayments\(\[op\.id\]\)\)\.size\) \{ waiting\+\+; continue; \}\s*try \{\s*refund = await refundToCard\(/, 'sweepStuckSponsorRefunds')] },
      camp: { kept: [p(CR, /if \(!onlinePaymentsOn\(\) \|\| \(await disputedPayments\(\[part\.online_payment_id\]\)\)\.size\) return 'none';/, 'askStripe')] },
    },
  },
  S6: {
    what: 'A refund made in Stripe before the payment landed is read back after it lands', kept: 'reconcileDashboardRefunds after a fresh landing (C7)', where: `reconcileDashboardRefunds in ${L}`,
    cells: {
      tournament_team: { kept: [p(L, /if \(!\(landed as \{ already\?: boolean \} \| null\)\?\.already\) await reconcileDashboardRefunds\(stripeAccountId, op\.id\)\.catch\(reconcileFailed\(op\.id\)\);/, 'landCheckoutSessionInner')] },
      league_signup: { kept: [p(L, /await reconcileDashboardRefunds\(op\.stripe_account_id, op\.id\)\.catch\(reconcileFailed\(op\.id\)\);/, 'landLeague')] },
      event: { kept: [p(L, /if \(!res\.already\) await reconcileDashboardRefunds\(op\.stripe_account_id, op\.id\)/, 'landEvent')] },
      sponsorship: { kept: [p(L, /if \(!landed\.already\) await reconcileDashboardRefunds\(op\.stripe_account_id, op\.id\)/, 'landSponsorship')] },
      camp: { kept: [p(L, /if \(!res\.already\) await reconcileDashboardRefunds\(op\.stripe_account_id, op\.id\)/, 'landCamp')] },
    },
  },
  S7: {
    what: 'Those refunds are read in the order the club made them', kept: 'oldest first where each is booked against what was left', where: `reconcileDashboardRefunds in ${L}`,
    cells: {
      tournament_team: { exempt: 'Each refund made in Stripe books as its own part refund against what is left; the total is the same in any order, so the order changes nothing booked.' },
      league_signup: { exempt: 'Each refund made in Stripe is pinned to a child (or the desk is asked whose it was) and books one child at a time; the order changes nothing booked.' },
      event: { kept: [p(L, /data\?\.flow === 'sponsorship' \|\| data\?\.flow === 'event' \|\| data\?\.flow === 'camp' \? \[\.\.\.refunds\]\.sort\(\(a, b\) => a\.created - b\.created\)/, 'reconcileDashboardRefunds')] },
      sponsorship: { kept: [p(L, /data\?\.flow === 'sponsorship' \|\| data\?\.flow === 'event' \|\| data\?\.flow === 'camp' \? \[\.\.\.refunds\]\.sort\(\(a, b\) => a\.created - b\.created\)/, 'reconcileDashboardRefunds')] },
      camp: { kept: [p(L, /data\?\.flow === 'camp'/, 'reconcileDashboardRefunds')] },
    },
  },
  S8: {
    what: 'A crash after a payment lands but before the read-back', kept: 'left on every path (owner ruling 2026-12-16): the "refund matches no payment" notice holds', where: 'plan §2 Stage 5, C7',
    cells: Object.fromEntries(['tournament_team', 'league_signup', 'event', 'camp', 'sponsorship'].map(f => [f, { accepted: 'Owner ruling 2026-12-16: a replay of a landed payment returns before the read-back; closing it would mean a Stripe read on every return-page visit. The unmatched notice stands for a person.' }])),
  },
  S9: {
    what: 'A paid page we opened with no record of ours', kept: 'reported to platform staff, ids only (owner ruling 2026-12-16)', where: 'lib/paid-page-no-record.ts and the Connect webhook',
    cells: Object.fromEntries(['tournament_team', 'league_signup', 'event', 'camp', 'sponsorship'].map(f => [f, { kept: [p('app/api/payments/connect-webhook/route.ts', /const lost = outcome === 'unknown' \? paidPageWithNoRecord\(session, account\) : null;/), p(f === 'event' ? EC : f === 'camp' ? CM : f === 'sponsorship' ? 'lib/sponsor-card-server.ts' : f === 'tournament_team' ? 'app/api/pay/team/[token]/route.ts' : 'app/api/pay/league/[token]/route.ts', /metadata: \{ online_payment_id: id,/)] }])),
  },
  // ── Different on purpose (plan §3.5 "leave"): each path says where it stands. ──
  P1: {
    what: 'The button that takes the money', kept: 'events read "Sign up and pay" (the same press signs the family up)', where: 'plan §3.5 different on purpose',
    cells: { tournament_team: { exempt: 'A team pays a fee it already owes: "Pay now".' }, league_signup: { exempt: 'A family pays a fee it already owes: "Pay now".' }, event: { exempt: 'Different on purpose: the press signs the family up and pays.' }, camp: { exempt: 'A family pays a deposit or the rest it already owes on Your sign-up: "Pay $50.00 by card" (CAMP_MONEY_WORDS.pay.go).' }, sponsorship: { exempt: 'A sponsor pays an invoice it already owes.' } },
  },
  P2: {
    what: 'A pay link and a part payment', kept: 'events have neither: a family pays at sign-up; spots go back if the payment fails', where: 'plan §3.5 different on purpose',
    cells: { tournament_team: { exempt: 'Has both (a deposit step, a pay link).' }, league_signup: { exempt: 'Has a pay link (the sign-up page), the whole fee.' }, event: { exempt: 'Different on purpose: no pay link, no part payment.' }, camp: { exempt: 'Different on purpose: a part payment (a deposit, then the rest), and no pay-link email: Your sign-up page is the pay page.' }, sponsorship: { exempt: 'The invoice link is its pay page; whole invoice by card.' } },
  },
  P3: {
    what: 'The words "receipt" and "Stripe" in emails', kept: 'event emails avoid both (/legal\'s rules for ticket sales)', where: 'plan §3.5 different on purpose',
    cells: { tournament_team: { exempt: 'Sends a receipt.' }, league_signup: { exempt: 'Sends a receipt.' }, event: { exempt: 'Different on purpose (/legal): ticket-sale emails say neither.' }, camp: { exempt: 'Different on purpose (C15, /legal MUST 5): a camp issues a receipt per child, and a credit note when taxable; a family email never names Stripe.' }, sponsorship: { exempt: 'Sends a tax invoice and credit notes, the sponsor\'s records.' } },
  },
  P4: {
    what: 'Who the money is for', kept: 'tournaments say "organizer"; the others say "club"', where: 'plan §3.5 different on purpose',
    cells: { tournament_team: { exempt: 'Different on purpose: a tournament host is not always a club.' }, league_signup: { exempt: 'Says "club".' }, event: { exempt: 'Says "club".' }, camp: { exempt: 'Says "club".' }, sponsorship: { exempt: 'Says "club".' } },
  },
  P5: {
    what: 'Which book the money goes in', kept: 'three books: the tournament\'s, the season\'s, the general ledger', where: 'plan §3.5 different on purpose',
    cells: { tournament_team: { exempt: 'The tournament\'s book.' }, league_signup: { exempt: 'The season\'s book.' }, event: { exempt: 'The general ledger.' }, camp: { exempt: 'The general ledger, under its own heading "Camps and clinics".' }, sponsorship: { exempt: 'The general ledger, on the deal.' } },
  },
  P6: {
    what: 'Tax on the payment', kept: 'events show GST/HST and book a family-paid fee both ways when the sign-up is taxable', where: 'plan §3.5 different on purpose',
    cells: { tournament_team: { exempt: 'A registration fee: no tax line.' }, league_signup: { exempt: 'A registration fee: no tax line.' }, event: { exempt: 'Different on purpose: ticket sales carry tax.' }, camp: { exempt: 'Different on purpose: a taxable camp carries GST/HST on its fees and on a passed-on fee, and a credit note when a refund goes back.' }, sponsorship: { exempt: 'A sponsorship invoice carries its own tax and the fee\'s.' } },
  },
  P7: {
    what: 'Who can refund', kept: 'it follows the module (owner ruling); never the treasurer', where: 'plan §3.5 different on purpose',
    cells: { tournament_team: { exempt: 'Tournament staff.' }, league_signup: { exempt: 'The registration desk.' }, event: { exempt: 'Events staff.' }, camp: { exempt: 'Events staff, as events.' }, sponsorship: { exempt: 'Whoever runs Sponsorships.' } },
  },
  P8: {
    what: 'Who a payout line names', kept: 'the team or the children, never a person for an event (/legal)', where: 'plan §3.5 different on purpose',
    cells: { tournament_team: { exempt: 'Names the team.' }, league_signup: { exempt: 'Names the children.' }, event: { exempt: 'Different on purpose (/legal): never a person.' }, camp: { exempt: 'Different on purpose (/legal): the camp\'s name, never a child or a contact (namePayments).' }, sponsorship: { exempt: 'Names the sponsor, a business.' } },
  },
  P9: {
    what: 'Whether the family\'s fee goes back with a refund', kept: 'ruled per path and by who ended it', where: 'plan §3.5 different on purpose; Fact 7',
    cells: { tournament_team: { exempt: 'Ruled per path (Fact 7).' }, league_signup: { exempt: 'Ruled per path (Fact 7).' }, event: { exempt: 'Ruled per path (Fact 7).' }, camp: { exempt: 'Ruled per path (mig 669): our fee is kept; the family\'s card fee goes back only when the club cancelled.' }, sponsorship: { exempt: 'The sponsorship goes back first and the fee last (mig 542).' } },
  },
  P10: {
    what: 'The plan\'s online payments feature', kept: 'every path needs it but a sponsor\'s card payment (owner ruling 2026-12-16)', where: 'clubCanTakePayments option feature',
    cells: { tournament_team: { exempt: 'Needs it (the gate\'s plan step, read last).' }, league_signup: { exempt: 'Needs it (the gate\'s plan step, read last).' }, event: { exempt: 'Needs it (the gate\'s plan step).' }, camp: { exempt: 'Needs it (the gate\'s plan step), as events.' }, sponsorship: { exempt: 'Different on purpose (owner ruling 2026-12-16): the sponsorship module alone opens it.' } },
  },
};

// ─── The test ─────────────────────────────────────────────────────────────────────────────────────────────────────────

const HERE = 'tests/unit/online-payments-parity.test.ts';
/** A function's own body: to its closing brace at column 0 (an exported function's `functionBody` runs on into the next one). */
function bodyOf(code: string, fn: string): string {
  const at = code.indexOf(`function ${fn}(`);
  if (at < 0) return functionBody(code, fn); // throws "gone", naming it
  const end = code.indexOf('\n}\n', at);
  return end > 0 && code.lastIndexOf('\n', at) >= 0 && code[code.lastIndexOf('\n', at) + 1] !== ' ' ? code.slice(at, end) : functionBody(code, fn);
}
const codeOf = (pr: Probe) => (pr.fn ? bodyOf(readCode(pr.file), pr.fn) : readCode(pr.file));
const isProbe = (c: Check): c is Probe => 'file' in c;

describe('the parity test: every pay path against every row of the one standard', () => {
  const flows = discoveredFlows();

  it('the paths are read from the database\'s own list of payment kinds', () => {
    assert.equal(sources.snapshots, 2, 'the flow check was read from both schema snapshots (dev and prod)');
    assert.ok(sources.migration, 'and from the newest migration that sets it');
    for (const f of NAMED) assert.ok(flows.includes(f), `discovery found ${f} (read: ${flows.join(', ')})`);
  });

  for (const [id, row] of Object.entries(ROWS)) {
    describe(`${id} — ${row.what}`, () => {
      it('every path has a cell', () => {
        const missing = flows.filter(f => !(f in row.cells));
        assert.deepEqual(missing, [], missing.map(f =>
          `Path "${f}" has no entry for ${id} (${row.what}). Its kept form is: ${row.kept} (see ${row.where}). In ${HERE}, add ` +
          `ROWS.${id}.cells.${f}: { kept: [probes that show it] }, or { exempt: 'why this path differs on purpose' }.`).join('\n'));
      });
      for (const [flow, cell] of Object.entries(row.cells)) {
        it(flow, () => {
          if ('exempt' in cell) { assert.ok(cell.exempt.trim().length >= 10, `${id} × ${flow}: an exemption says why`); return; }
          if ('accepted' in cell) { assert.ok(cell.accepted.length > 20, `${id} × ${flow}: an accepted gap names its ruling`); return; }
          if ('gap' in cell) {
            const closed = `${id} × ${flow}: the gap below looks closed. Make the cell { kept: [...] } now.\n  ${cell.gap}`;
            if ('shows' in cell) assert.match(codeOf(cell.shows), cell.shows.re, closed);
            else assert.doesNotMatch(codeOf(cell.absent), cell.absent.re, closed);
            return;
          }
          for (const c of cell.kept) {
            if (isProbe(c)) {
              assert.match(codeOf(c), c.re, `${id} (${row.what}) × ${flow}: the kept form is gone from ${c.file}${c.fn ? ` ${c.fn}()` : ''}. Kept: ${row.kept} (see ${row.where}).`);
            } else {
              assert.equal(c.value(), c.is, `${id} (${row.what}) × ${flow}: the word drifted. Kept: ${row.kept} (see ${row.where}).`);
            }
          }
        });
      }
    });
  }
});
