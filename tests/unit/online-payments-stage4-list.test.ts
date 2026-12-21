import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  LISTED_STATES, PROGRAM_OF, STATUS_ORDER, STATUS_TONE, bandOf, paymentMatches, paymentStatusKey, refundedOf,
  type OnlinePaymentRow, type StatusFacts,
} from '../../lib/online-payments-list-shape.ts';
import { ONLINE_PAYMENTS_WORDS as W, DISPUTE_WORDS, TEAM_ROW_WORDS } from '../../lib/online-payment-words.ts';
import { accountingTabs } from '../../lib/admin-kit-nav.ts';
import { ledgerAskedLine, ledgerLineHref } from '../../lib/club-ledger.ts';
import { readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ONLINE PAYMENTS, ONE STANDARD — STAGE 4 SESSION B, THE ONLINE PAYMENTS LIST AND THE PAYMENT WINDOW (plan
 * ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md §2 Stage 4; drawing tabs 2 and 3, ruled 2026-12-14 all A).
 *   B1 — Accounting's Payouts tab is "Online payments", Payments · Payouts views; its id and address stay `payouts`.
 *   B2 — one read over `online_payments`, all four programs, behind the tab's own gate; named by the Payouts list's rule;
 *        an event payment never carries a person.
 *   B3 — the list: the band follows the dates and the program, never Search or Status; one status chip, said once.
 *   B4 — the payment window: read only, no refund door; its payouts from Stripe; its book lines from the bank check's index.
 *   B5 — an opened payout's line opens the payment.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const facts = (over: Partial<StatusFacts>): StatusFacts => ({
  state: 'paid', rail: 'card', landed: true, landError: null, dispute: null, refundFailed: false, refundPending: false, ...over,
});

const row = (over: Partial<OnlinePaymentRow>): OnlinePaymentRow => ({
  id: 'p', program: 'tournaments', at: '2026-12-09T23:42:00.000Z', day: '2026-12-09', payer: 'Oakville Owls U15',
  forName: 'Winter Classic 2027', rail: 'card', amount: 475, refunded: 0, refunds: 0, fee: 14.08, feePayer: 'club', feeBack: 0,
  state: 'paid', status: 'paid', receiptNo: 1045, ...over,
});

describe('B3 · one status, said once (the Stage 2 words)', () => {
  it('a late event payment never lands, and reads as FieldLogicHQ’s refund, never "couldn’t be recorded"', () => {
    const late = { state: 'paid', rail: 'card' as const, landed: false, landError: 'late_payment: the spots were gone', dispute: null, refundFailed: false, refundPending: true };
    assert.equal(paymentStatusKey(late), 'refund_on_its_way');
    assert.equal(paymentStatusKey({ ...late, refundPending: false, refundFailed: true }), 'refund_failed_card');
    assert.equal(paymentStatusKey({ ...late, landError: null }), 'not_recorded', 'an unlanded payment that is not late still says so');
  });
  it('a plain payment is Paid; each state reads its own word', () => {
    assert.equal(paymentStatusKey(facts({})), 'paid');
    assert.equal(paymentStatusKey(facts({ state: 'clearing', rail: 'bank_debit', landed: false })), 'clearing');
    assert.equal(paymentStatusKey(facts({ state: 'partly_refunded' })), 'partly_refunded');
    assert.equal(paymentStatusKey(facts({ state: 'refunded' })), 'refunded');
    assert.equal(paymentStatusKey(facts({ refundPending: true })), 'refund_on_its_way');
  });
  it('money taken back reads by its rail: a debit returned, a card lost to a dispute', () => {
    assert.equal(paymentStatusKey(facts({ state: 'reversed', rail: 'bank_debit' })), 'returned_by_bank');
    assert.equal(paymentStatusKey(facts({ state: 'reversed', rail: 'card' })), 'taken_back');
  });
  it('a dispute outranks a refund; a bank only asking reads "Bank asking"', () => {
    assert.equal(paymentStatusKey(facts({ dispute: 'dispute', refundPending: true })), 'disputed');
    assert.equal(paymentStatusKey(facts({ dispute: 'inquiry' })), 'bank_asking');
  });
  it('a payment our records missed says so first; a late event payment (refunded by us) never does', () => {
    assert.equal(paymentStatusKey(facts({ landed: false, dispute: 'dispute' })), 'not_recorded');
    assert.equal(paymentStatusKey(facts({ landError: 'Not recorded for 1 of 2 children' })), 'not_recorded');
    assert.equal(paymentStatusKey(facts({ landError: 'late_payment: cancelled', refundPending: true })), 'refund_on_its_way');
    assert.equal(paymentStatusKey(facts({ state: 'refunded', landError: 'Not recorded for 1 of 2 children' })), 'refunded', 'refunded: nothing left to record');
  });
  it('a refund that failed reads by its rail', () => {
    assert.equal(paymentStatusKey(facts({ refundFailed: true })), 'refund_failed_card');
    assert.equal(paymentStatusKey(facts({ refundFailed: true, rail: 'bank_debit' })), 'refund_failed_bank');
  });
  it('every key has a word, a tone and a place in the Status pill; the words are the shipped ones', () => {
    for (const k of STATUS_ORDER) { assert.ok(W.status[k], k); assert.ok(STATUS_TONE[k], k); }
    assert.equal(W.status.clearing, TEAM_ROW_WORDS.clearing);
    assert.equal(W.status.disputed, DISPUTE_WORDS.chip.disputed);
    assert.equal(W.status.bank_asking, DISPUTE_WORDS.chip.inquiry);
    assert.equal(W.status.refund_failed_card, TEAM_ROW_WORDS.refundFailed(false));
    assert.equal(W.status.partly_refunded, 'Partly refunded', '/marketing 2026-12-14: the club side’s one word');
  });
});

describe('B3 · the band: Received · Refunded · Processing fees · Net to the club', () => {
  it('counts money the club got: a clearing debit and one the bank took back are not received', () => {
    const b = bandOf([
      row({ id: 'a' }),
      row({ id: 'b', state: 'partly_refunded', amount: 475, refunded: 125, refunds: 1 }),
      row({ id: 'c', state: 'clearing', amount: 340, fee: 3.4 }),
      row({ id: 'd', state: 'reversed', amount: 90, fee: 2.91 }),
      row({ id: 'e', amount: 340, fee: 3.4, feePayer: 'family' }),
    ]);
    assert.equal(b.received, 1290);
    assert.equal(b.payments, 3);
    assert.equal(b.refunded, 125);
    assert.equal(b.refunds, 1);
    assert.equal(b.clubFees, 14.08 + 14.08 + 2.91, 'the club carried the fee on a taken-back payment too');
    assert.equal(b.payerFees, 3.4);
    assert.equal(b.net, Math.round((1290 - 125 - b.clubFees) * 100) / 100, 'Net = Received − Refunded − the club’s fees');
  });
  it('a payer’s fee given back with a refund is the club’s from then on (Stripe kept it), as the books post it', () => {
    // A family-fee event payment of $125 + $5.88, refunded in full with the fee: the books show −$5.88, and so does Net.
    const b = bandOf([row({ id: 'f', program: 'events', state: 'refunded', amount: 125, refunded: 125, refunds: 1, fee: 5.88, feePayer: 'family', feeBack: 5.88 })]);
    assert.equal(b.clubFees, 5.88);
    assert.equal(b.payerFees, 0);
    assert.equal(b.net, -5.88);
  });
  it('a refund never counts more than the payment, and a fee given back is not the payment’s money', () => {
    assert.equal(refundedOf(340, [340.4]), 340);
    assert.equal(refundedOf(475, [100, 25]), 125);
  });
  it('the screen adds the band over the Date and Program pills only, never Search or Status', () => {
    const src = readCode('components/admin/kit/club/money/PaymentsList.tsx');
    assert.match(src, /const inProgram = useMemo\(\(\) => \(rows \?\? \[\]\)\.filter\(r => !programs\.size \|\| programs\.has\(r\.program\)\)/);
    assert.match(src, /const band = useMemo\(\(\) => bandOf\(inProgram\), \[inProgram\]\);/);
    assert.doesNotMatch(src, /bandOf\(shown\)/);
  });
});

describe('B3 · Search finds a payer, an item, a whole receipt number or an amount', () => {
  it('matches', () => {
    const r = row({});
    assert.ok(paymentMatches(r, 'owls'));
    assert.ok(paymentMatches(r, 'winter classic'));
    assert.ok(paymentMatches(r, '1045'));
    assert.ok(!paymentMatches(r, '104'), 'a receipt is matched whole');
    assert.ok(paymentMatches(r, '$475.00'));
    assert.ok(!paymentMatches(r, 'thunder'));
  });
});

describe('B2 · the read: every program, behind the tab’s gate, never a person on an event', () => {
  it('five programs, and the listed states are the ones that took (or are taking) money', () => {
    assert.deepEqual(Object.keys(PROGRAM_OF).sort(), ['camp', 'event', 'league_signup', 'sponsorship', 'tournament_team']);
    assert.deepEqual([...LISTED_STATES], ['clearing', 'paid', 'partly_refunded', 'refunded', 'reversed']);
    const read = readCode('lib/online-payments-list.ts');
    assert.doesNotMatch(read, /\.eq\('flow'/, 'no program is left out of the read');
    assert.match(read, /\.in\('status', \[\.\.\.LISTED_STATES\]\)/);
  });
  it('an event refund’s own states read as the others: waiting is on its way, put back is called off, by hand never reads refunded', () => {
    const read = readCode('lib/online-payments-list.ts');
    assert.match(read, /pending: 'pending', succeeded: 'succeeded', failed: 'failed', canceled: 'canceled', waiting: 'pending', void: 'canceled', by_hand: 'failed',/);
    assert.match(read, /status: EVENT_STATUS\[r\.status\] \?\? 'pending'/);
  });
  it('the export never hands a spreadsheet a live formula from a name typed outside the club', () => {
    assert.match(readCode('components/admin/kit/club/money/PaymentsList.tsx'), /formulaSafe\(r\.payer\), W\.program\[r\.program\], formulaSafe\(r\.forName\)/);
  });
  it('an event payment is its sign-up’s count, never a name: the read never selects a contact or a payer’s email', () => {
    assert.equal(W.eventPayer('2 adults, 1 child'), 'Sign-up (2 adults, 1 child)');
    const names = readCode('lib/online-payment-names.ts');
    assert.match(names, /payer = ONLINE_PAYMENTS_WORDS\.eventPayer\(e \? eventPeople\(e\.adult_count, e\.child_count, e\.price_kind === 'one'\) : null\);/);
    assert.doesNotMatch(names, /club_event_payments'\)\.select\('[^']*contact_(name|email)/);
    assert.doesNotMatch(readCode('lib/online-payments-list.ts'), /payer_email|contact_name|contact_email/);
  });
  it('a camp payment is named by its camp and its payer is "Sign-up", never a child or a contact (the read never reaches the record\'s lines or contact)', () => {
    assert.equal(W.eventPayer(null), 'Sign-up');
    assert.equal(W.program.camps, 'Camps and clinics');
    const names = readCode('lib/online-payment-names.ts');
    assert.match(names, /\} else if \(r\.flow === 'camp'\) \{[\s\S]*?payer = ONLINE_PAYMENTS_WORDS\.eventPayer\(null\);[\s\S]*?forName = c\?\.camp_name \|\| r\.description;/);
    assert.match(names, /select\('id, club_camp_records\(event_id, signup_id, camp_name\)'\)/);
    assert.doesNotMatch(names, /club_camp_(records|record_lines)[^\n]*(contact_|child_name)/);
    assert.doesNotMatch(names, /club_camp_record_lines/);
  });
  it('one "who" rule: the Payouts list and the Payments list both name through `namePayments`', () => {
    const src = readCode('lib/online-payouts.ts');
    assert.match(src, /const names = await namePayments\(orgId, list\);/, 'the payout lines');
    assert.match(readCode('lib/online-payments-list.ts'), /namePayments\(orgId, pays\)/, 'the Payments list');
  });
  it('every route of the view is read only and asks the one gate: Accounting, a club that connected payouts', () => {
    const gate = readCode('lib/online-payments-route.ts');
    assert.match(gate, /resolveClubMoney\(req, \{ scope: 'books', write: false \}\)/);
    assert.match(gate, /if \(!\(await clubHasPayouts\(gate\.ctx\.org\.id\)\)\)/);
    for (const f of [
      'app/api/admin/accounting/online-payments/route.ts',
      'app/api/admin/accounting/online-payments/[paymentId]/route.ts',
      'app/api/admin/accounting/online-payments/[paymentId]/payouts/route.ts',
    ]) {
      const src = readCode(f);
      assert.match(src, /const gate = await resolveOnlinePayments\(req\);\s*if \('error' in gate\) return gate\.error;/, f);
      assert.doesNotMatch(src, /export const (POST|PATCH|PUT|DELETE)/, f);
    }
  });
  it('the export’s payout dates come from Stripe or not at all: Stripe not answering is a 502, never a blank date', () => {
    const src = readCode('app/api/admin/accounting/online-payments/route.ts');
    assert.match(src, /return NextResponse\.json\(\{ error: 'stripe' \}, \{ status: 502 \}\);/);
    // The screen already holds the rows: the export reads only their days, then Stripe once over them.
    assert.match(src, /const days = await readPaymentDays\(ctx\.org\.id, from, to\);/);
    assert.match(readCode('components/admin/kit/club/money/PaymentsList.tsx'), /res\?\.status === 502 \? W\.export\.stripeFailed : W\.export\.failed/);
  });
});

describe('B4 · the payment window: read only, its payouts and its book lines', () => {
  it('no refund door for anyone; it says where refunds are made', () => {
    const src = readCode('components/admin/kit/club/money/PaymentWindow.tsx');
    assert.doesNotMatch(src, /\/refund|RefundWindow|method: 'POST'/);
    assert.match(src, /footerStart=\{r \? <span className=\{s\.say\}>\{W\.window\.footnote\[r\.program\]\}<\/span> : undefined\}/);
    for (const p of ['tournaments', 'house_league', 'events', 'sponsorships'] as const) assert.ok(W.window.footnote[p]);
  });
  it('the dispute block is read only for the treasurer (no copy; Answer in Stripe stays the payouts owner’s)', () => {
    const src = readCode('app/api/admin/accounting/online-payments/[paymentId]/route.ts');
    assert.match(src, /readDisputes\(\{ orgId: ctx\.org\.id, onlinePaymentIds: \[paymentId\], viewer: \{ userId: ctx\.user\.id, canCopy: false \} \}\)/);
    // The answerer's copy carries the payer's contact details: never on this surface, even for the person who answers (/legal).
    assert.match(src, /\{ \.\.\.d, canCopy: false, factsList: '', factsText: '', wordsNotKept: false \}/);
  });
  it('"Open the …" only for someone who can open that record', () => {
    const src = readCode('app/api/admin/accounting/online-payments/[paymentId]/route.ts');
    assert.match(src, /if \(!canOpenModule\(ctx, ctx\.org, 'module_tournaments'\)\) return null;/, 'the team page’s own gate');
    assert.match(src, /if \(!isUuid\(paymentId\)\) return NextResponse\.json\(\{ error: 'Not found\.' \}, \{ status: 404 \}\);/);
    assert.match(src, /assignedTournamentIds !== null && !scoped\.assignedTournamentIds\.includes\(rec\.tournamentId\)/);
    assert.match(src, /if \(!canHouseLeague\(member, ctx\.org, 'read'\)\) return null;/);
    assert.match(src, /opensEvents\(member, ctx\.org\)/);
    assert.match(src, /opensSponsorships\(\{ \.\.\.member, limited: !!ctx\.repGroupIds \}, ctx\.org\)/);
  });
  it('its book lines are the bank check’s index asked by payment, never a second copy of it', () => {
    const src = readCode('lib/online-payouts.ts');
    assert.match(src, /export async function paymentEntryIds\(orgId: string, paymentId: string\)/);
    assert.match(src, /const ix = await entryIndex\(orgId, \[p\], refundIds, disputeIds, \[\]\);/);
    assert.match(readCode('lib/online-payments-list.ts'), /const ids = await paymentEntryIds\(orgId, paymentId\);/);
  });
  it('each book line opens the Ledger at that line, and the Ledger reads the door once', () => {
    assert.match(readCode('app/api/admin/accounting/online-payments/[paymentId]/route.ts'), /href: ledgerLineHref\(accounting, l\.bookId, l\.date, l\.id\)/);
    // One home for the door's shape: the writer and the Ledger's reader sit side by side.
    assert.equal(ledgerLineHref('/c/admin/accounting', 'B', '2026-12-01', 'L'), '/c/admin/accounting/ledger?book=B&from=2026-12-01&to=2026-12-01&line=L');
    assert.equal(ledgerAskedLine(new URLSearchParams('book=B&line=L')), 'L');
    const ledger = readCode('app/[orgSlug]/admin/accounting/ledger/page.tsx');
    assert.match(ledger, /const askedLine = ledgerAskedLine\(search\);/);
    assert.match(ledger, /params\.delete\('line'\);/);
  });
});

describe('B1 · B5 · the tab, its two views, and the doors back', () => {
  it('the tab reads "Online payments"; its id and address stay payouts', () => {
    const tabs = accountingTabs('/club/admin', { runsRepTeams: true, hasPayouts: true });
    // Second-last since Club seats Stage 2 (Setup is last, ruling 1).
    const tab = tabs[tabs.length - 2];
    assert.deepEqual([tab.id, tab.label, tab.href], ['payouts', W.tab, '/club/admin/accounting/payouts']);
  });
  it('Payments first; Payouts is today’s list, opened by `?view=payouts` (the bank check’s door)', () => {
    const tab = readCode('components/admin/kit/club/money/OnlinePayments.tsx');
    assert.match(tab, /const view: View = search\.get\('view'\) === 'payouts' \? 'payouts' : 'payments';/);
    assert.match(tab, /views=\{\[\{ id: 'payments', label: W\.views\.payments \}, \{ id: 'payouts', label: W\.views\.payouts \}\]\}/);
    assert.match(readCode('components/admin/kit/club/money/bank/BankCheckForm.tsx'), /payoutsHref=\{`\/\$\{orgSlug\}\/admin\/accounting\/payouts\?view=payouts`\}/);
  });
  it('an opened payout’s line that is one of our payments opens it (the payout line knows its payment)', () => {
    assert.match(readCode('lib/online-payouts-map.ts'), /paymentId: p\?\.id \?\? null,/);
    const list = readCode('components/admin/kit/club/money/PayoutsList.tsx');
    assert.match(list, /const opens = \(l: PayoutLine\) => \(onOpenPayment && l\.paymentId \? \(\) => onOpenPayment\(l\.paymentId!\) : undefined\);/);
    assert.match(list, /onClick=\{e => \{ e\.stopPropagation\(\); open\(\); \}\}/);
  });
});
