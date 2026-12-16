/**
 * REFUND WORDING PER SOURCE (owner ruling 2026-11-30; build prompt BOARD_READY_REFUND_WORDING_BUILD_PROMPT.md; mig 580).
 * Behaviour over a fake database and a fake Stripe, with the real routes:
 *   1. the one rule for which words apply (lib/refund-words.ts) — blank, a lost source, a tournament plan, no club policy
 *      (events CLOSED is proved by paid-events-switch-guard.test.ts, which opens nothing);
 *   2. every checkout — changed words come back to be read and nothing opens; a match keeps the SERVER's text on the
 *      payment; an open page is reused only with the same words, a lost race included;
 *   3. receipts and dispute facts quote the payment's own words, and say nothing for one that kept none;
 *   4. the kept words are frozen in the database (mig 580; proved on dev by tests/sql/refund-words-fixture.sql).
 */
import './_paid-events-open-for-test.ts';
import './_sponsorships-open-for-test.ts';
import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { readdirSync } from 'node:fs';
import { billingTestLoader } from './_billing-test-loader.ts';
import { readCode } from './_source-code.ts';
import {
  REFUND_PAY_WORDS, REFUND_SOURCES, ownWordsLine, refundCardShows, refundSourceShows, refundSourcesShown, refundWordsFor,
} from '../../lib/refund-words.ts';
import { disputeFactsText } from '../../lib/online-payment-words.ts';

const org = (planId: 'tournament' | 'tournament_plus' | 'team' | 'league' | 'club' | 'club_large') =>
  ({ id: 'org-1', slug: 'club', name: 'UAT Rep Club', planId, subscriptionStatus: 'active' as const, enabledAddons: [] as never[] });
const OWN = { tournament: 'T words.', league: 'L words.', sponsorship: 'S words.', event: 'E words.' };

describe('which words apply', () => {
  it('a source with its own words uses them; a blank one uses the club policy', () => {
    for (const source of REFUND_SOURCES) {
      assert.equal(refundWordsFor(org('club'), source, 'Club words.', OWN), OWN[source], source);
      assert.equal(refundWordsFor(org('club'), source, 'Club words.', {}), 'Club words.', source);
      assert.equal(refundWordsFor(org('club'), source, 'Club words.', { [source]: '   ' }), 'Club words.', source);
    }
  });
  it('no club policy, no words at all: a source’s words never open a payment on their own', () => {
    for (const blank of [null, undefined, '', '  ']) assert.equal(refundWordsFor(org('club'), 'league', blank, OWN), null);
  });
  it('a club that loses a source reads the club policy (its saved words are kept, not used)', () => {
    // League Plus carries no rep teams but every payment source; a plan without a module loses that source.
    assert.equal(refundSourceShows({ ...org('league'), subscriptionStatus: 'canceled' }, 'league'), false);
    assert.equal(refundWordsFor({ ...org('league'), subscriptionStatus: 'canceled' }, 'league', 'Club words.', OWN), 'Club words.');
  });
  it('a tournament plan (and the Premium Coaches Portal) has no card: one policy, whatever is saved', () => {
    for (const planId of ['tournament', 'tournament_plus', 'team'] as const) {
      assert.equal(refundCardShows(org(planId)), false, planId);
      assert.deepEqual(refundSourcesShown(org(planId)), [], planId);
      assert.equal(refundWordsFor(org(planId), 'tournament', 'Club words.', OWN), 'Club words.', planId);
    }
  });
  it('League and Club have the card, with all four sources while paid events are open', () => {
    for (const planId of ['league', 'club', 'club_large'] as const) {
      assert.equal(refundCardShows(org(planId)), true, planId);
      assert.deepEqual(refundSourcesShown(org(planId)), ['tournament', 'league', 'sponsorship', 'event'], planId);
    }
  });
  it('a payment’s source is what is being paid; a sponsor deal on a tournament is sponsorship', () => {
    assert.match(readCode('lib/sponsor-card-server.ts'), /readRefundWords\(org, 'sponsorship', account\.refundPolicy\)/);
    for (const [source, view, route] of [
      ['tournament', 'lib/team-pay-view.ts', 'app/api/pay/team/[token]/route.ts'],
      ['league', 'lib/league-pay-view.ts', 'app/api/pay/league/[token]/route.ts'],
    ]) {
      assert.ok(readCode(view).includes(`readRefundWords(f.org, '${source}', f.account?.refundPolicy)`), view);
      assert.ok(readCode(route).includes(`readRefundWords(facts.org, '${source}', facts.account?.refundPolicy)`), route);
    }
    // Receipts and emails load the pay facts: a failed read of the source words must never reach them.
    for (const facts of ['lib/team-pay-facts.ts', 'lib/league-pay-facts.ts']) assert.doesNotMatch(readCode(facts), /refund-words/);
  });
  it('the lines read as drawn', () => {
    assert.equal(REFUND_PAY_WORDS.accept('UAT Rep Club'), 'By paying, you accept UAT Rep Club’s refund policy above.');
    assert.equal(REFUND_PAY_WORDS.changed('UAT Rep Club'), 'UAT Rep Club changed its refund policy. Read it, then press Pay again.');
    assert.equal(ownWordsLine(['league', 'sponsorship']), 'House league and Sponsorships have their own words.');
    assert.equal(ownWordsLine(['event']), 'Club events has its own words.');
    assert.equal(ownWordsLine([]), null);
  });
});

// ── The checkouts ─────────────────────────────────────────────────────────────────────────────────

type Row = Record<string, unknown>;

/** A fake of the few query shapes the openers use. `refuseInsert`: another press recorded its page first. */
function fakeDb(open: Row | null, opts: { refuseInsert?: Row } = {}) {
  const inserts: Row[] = [];
  const updates: Row[] = [];
  const rpcs: Array<{ name: string; args: Row }> = [];
  let current = open;
  const from = (table: string) => {
    let op = 'select';
    let payload: Row = {};
    const run = () => {
      if (op === 'insert') {
        if (opts.refuseInsert) { current = opts.refuseInsert; return { data: null, error: { message: 'duplicate' } }; }
        inserts.push(payload);
        return { data: null, error: null };
      }
      if (op === 'update') { updates.push(payload); if (payload.status === 'expired') current = null; return { data: null, error: null }; }
      if (table === 'online_payments') {
        // `unrecordedCardPayment` asks for a paid payment that never landed: there is none here.
        return { data: wantsPaid ? null : current, error: null };
      }
      return { data: null, error: null };
    };
    let wantsPaid = false;
    const q: Record<string, unknown> = {};
    Object.assign(q, {
      select: () => q, order: () => q, limit: () => q, is: () => q, not: () => q, in: () => q,
      eq: (c: string, v: unknown) => { if (c === 'status' && v === 'paid') wantsPaid = true; return q; },
      insert: (p: Row) => { op = 'insert'; payload = p; return q; },
      update: (p: Row) => { op = 'update'; payload = p; return q; },
      maybeSingle: async () => run(),
      then: (ok: (v: unknown) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve(run()).then(ok, bad),
    });
    return q;
  };
  const rpc = async (name: string, args: Row) => {
    rpcs.push({ name, args });
    if (opts.refuseInsert) { current = opts.refuseInsert; return { data: null, error: { message: 'already open' } }; }
    return { data: null, error: null };
  };
  return { supabaseAdmin: { from, rpc }, inserts, updates, rpcs };
}

let stripe: string[];
const stripeStub = {
  createCheckout: async () => { stripe.push('create'); return { id: 'cs_new', url: 'https://stripe.test/new' }; },
  retrieveCheckout: async (_a: string, id: string) => ({ id, status: stripe.includes(`expire:${id}`) ? 'expired' : 'open', url: `https://stripe.test/${id}` }),
  // Online payments Stage 5 (C4): the one close reads a page's state without the landing's expansion, and trusts Stripe's
  // own answer to the close.
  retrieveCheckoutState: async (_a: string, id: string) => ({ status: stripe.includes(`expire:${id}`) ? 'expired' : 'open', payment_status: 'unpaid', url: `https://stripe.test/${id}` }),
  expireCheckout: async (_a: string, id: string) => { stripe.push(`expire:${id}`); return true; },
};
beforeEach(() => { stripe = []; });

const WORDS = 'Refunded until the first game, less $25.';
const FEE = { baseCents: 16500, feeCents: 728, applicationFeeCents: 200, totalCents: 17228, feePayer: 'family', pctBps: 350, flatCents: 150 };
const ACCOUNT = { stripeAccountId: 'acct_1', livemode: false, refundPolicy: WORDS };
const openRow = (words: string | null): Row => ({
  id: 'op-open', scope: 'full', rail: 'card', total_amount: 172.28, stripe_checkout_session_id: 'cs_open',
  created_at: new Date().toISOString(), stripe_account_id: 'acct_1', refund_policy: words, sponsor_invoice: null,
});
const stubs = (db: ReturnType<typeof fakeDb>) => ({
  '@/lib/supabase-admin': { supabaseAdmin: db.supabaseAdmin },
  './supabase-admin': { supabaseAdmin: db.supabaseAdmin },
  '@/lib/observability': { withObservability: (h: unknown) => h },
  '@/lib/app-origin': { resolveTrustedAppOrigin: () => 'http://localhost' },
  '@/lib/online-payments-switch': { onlinePaymentsOn: () => true },
  './online-payments-switch': { onlinePaymentsOn: () => true },
  '@/lib/public-form-throttle': { throttlePublicForm: () => null, throttleSponsorPay: () => null, throttleSponsorPoll: () => null },
  '@/lib/preview-write-refusal': { previewWriteRefusal: () => null },
  '@/lib/stripe-connect': stripeStub,
  './stripe-connect': stripeStub,
});
const post = (body: Row) => new Request('http://localhost/pay', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const params = { params: Promise.resolve({ token: 't' }) };
type Handlers = { POST: (req: Request, ctx: typeof params) => Promise<Response> };

function teamRoute(db: ReturnType<typeof fakeDb>) {
  const facts = {
    org: org('club'), account: ACCOUNT, teamName: 'U11', teamEmail: 'c@example.com',
    tournament: { id: 'tn', slug: 'tn', name: 'Cup' }, options: { choices: [{ scope: 'full', fee: FEE, bankFee: null }] },
  };
  return billingTestLoader({
    ...stubs(db),
    '@/lib/team-pay-facts': { loadTeamPayFacts: async () => facts },
    '@/lib/team-pay-view': { teamFromPayToken: async () => 'team-1', refusalMessage: () => null },
    '@/lib/team-pay-link': { teamPayPath: () => '/pay' },
  })('app/api/pay/team/[token]/route.ts') as Handlers;
}

function leagueRoute(db: ReturnType<typeof fakeDb>) {
  const facts = {
    org: org('club'), account: ACCOUNT, refusal: null, fee: FEE, bankFee: null, signupKey: 'SIGN', guardianEmail: null,
    season: { id: 'se', slug: 'se', name: '2027' }, children: [{ registrationId: 'r1', firstName: 'Maya', divisionName: 'U11' }],
    shares: [{ registrationId: 'r1', description: 'Maya O · U11', amountCents: 16500, feeShareCents: 728 }], bankShares: [],
  };
  return billingTestLoader({
    ...stubs(db),
    '@/lib/league-pay-facts': { loadLeaguePayFacts: async () => facts, leagueRefusalMessage: () => null },
    '@/lib/league-signup-link': { openSignupLink: async () => ({ ok: true, registrationId: 'r1' }) },
    '@/lib/league-pay-link': { leaguePayPath: () => '/status' },
    '@/lib/club-page-meta': { getClubSiteContent: async () => null },
  })('app/api/pay/league/[token]/route.ts') as Handlers;
}

const FLOWS = [
  { name: 'a tournament team', route: teamRoute, body: { scope: 'full', rail: 'card', totalCents: FEE.totalCents }, kept: (db: ReturnType<typeof fakeDb>) => db.inserts[0]?.refund_policy },
  { name: 'a house-league family', route: leagueRoute, body: { rail: 'card', totalCents: FEE.totalCents }, kept: (db: ReturnType<typeof fakeDb>) => db.rpcs[0]?.args.p_refund_policy },
] as const;

for (const flow of FLOWS) {
  describe(`${flow.name} pays`, () => {
    it('words that changed while the page was open: the new ones come back, and nothing opens', async () => {
      for (const shown of ['Old words.', undefined]) {
        const db = fakeDb(null);
        const res = await flow.route(db).POST(post({ ...flow.body, refundWords: shown }), params);
        assert.equal(res.status, 409);
        assert.deepEqual(await res.json(), { error: REFUND_PAY_WORDS.changed('UAT Rep Club'), changed: true, refundWords: WORDS });
        assert.deepEqual(stripe, []);
        assert.equal(db.inserts.length + db.rpcs.length, 0);
      }
    });
    it('a match opens the page and keeps the server’s own text on the payment', async () => {
      const db = fakeDb(null);
      const res = await flow.route(db).POST(post({ ...flow.body, refundWords: WORDS }), params);
      assert.deepEqual(await res.json(), { url: 'https://stripe.test/new' });
      assert.equal(flow.kept(db), WORDS);
    });
    it('an open page is handed back only when it keeps these words', async () => {
      const same = fakeDb(openRow(WORDS));
      assert.deepEqual(await (await flow.route(same).POST(post({ ...flow.body, refundWords: WORDS }), params)).json(), { url: 'https://stripe.test/cs_open' });
      assert.deepEqual(stripe, []);
      for (const kept of ['Old words.', null]) {
        stripe = [];
        const other = fakeDb(openRow(kept));
        assert.deepEqual(await (await flow.route(other).POST(post({ ...flow.body, refundWords: WORDS }), params)).json(), { url: 'https://stripe.test/new' });
        assert.deepEqual(stripe, ['expire:cs_open', 'create']);
        assert.equal(flow.kept(other), WORDS);
      }
    });
    it('a lost race never hands back a page keeping other words', async () => {
      const db = fakeDb(null, { refuseInsert: openRow('Old words.') });
      const res = await flow.route(db).POST(post({ ...flow.body, refundWords: WORDS }), params);
      assert.equal(res.status, 409);
      assert.doesNotMatch(JSON.stringify(await res.json()), /cs_open/);
    });
  });
}

describe('a sponsor pays', () => {
  const sponsorFee = { owingCents: 113000, baseCents: 113000, feeCents: 0, feeTaxCents: 0, applicationFeeCents: 100, totalCents: 113000, feePayer: 'club', pctBps: 350, flatCents: 150 };
  const opener = (db: ReturnType<typeof fakeDb>) => (billingTestLoader(stubs(db))('lib/sponsor-card-server.ts') as {
    openSponsorCheckout: (p: Row) => Promise<{ ok: boolean; url?: string }>;
  }).openSponsorCheckout;
  const args = { origin: 'http://localhost', orgId: 'org-1', orgSlug: 'club', token: 't', dealId: 'd1', facts: { account: ACCOUNT, feePayer: 'club', refundPolicy: WORDS }, fee: sponsorFee, plan: null, taxKind: null, lineName: 'Deal', email: null };

  it('the payment keeps the words, and an open page is reused only with the same ones (a lost race included)', async () => {
    const fresh = fakeDb(null);
    assert.equal((await opener(fresh)(args)).url, 'https://stripe.test/new');
    assert.equal(fresh.inserts[0].refund_policy, WORDS);
    stripe = [];
    const row = (words: string) => ({ ...openRow(words), total_amount: 1130 });
    assert.equal((await opener(fakeDb(row(WORDS)))(args)).url, 'https://stripe.test/cs_open');
    assert.deepEqual(stripe, []);
    assert.equal((await opener(fakeDb(row('Old words.')))(args)).url, 'https://stripe.test/new');
    assert.deepEqual(stripe, ['expire:cs_open', 'create']);
    stripe = [];
    const raced = await opener(fakeDb(null, { refuseInsert: row('Old words.') }))(args);
    assert.notEqual(raced.url, 'https://stripe.test/cs_open');
  });

  it('paying an invoice: changed words come back before any page opens', async () => {
    const db = fakeDb(null);
    let opened = 0;
    const route = billingTestLoader({
      ...stubs(db),
      '@/lib/sponsor-link-route': { dealForLink: async () => ({ org: org('club'), deal: { id: 'd1', state: 'invoiced', invoice: { total: 1130 } } }) },
      '@/lib/sponsor-deal-view': { dealFromLinkToken: async () => null },
      '@/lib/online-payment-landing': { landCheckoutSession: async () => 'unknown' },
      '@/lib/club-sponsor-invoice': { invoiceStanding: () => ({ owing: 1130 }) },
      '@/lib/club-sponsorship-deals-server': { readDealPayments: async () => [], readDealBusiness: async () => null },
      '@/lib/sponsor-card-server': { sponsorCardFacts: async () => args.facts, sponsorFeeFor: () => sponsorFee, openSponsorCheckout: async () => { opened += 1; return { ok: true, url: 'u' }; } },
    })('app/api/public/sponsorship/[token]/pay/route.ts') as Handlers;
    const res = await route.POST(post({ expectedTotal: 1130, refundWords: 'Old words.' }), params);
    assert.equal(res.status, 409);
    assert.deepEqual(await res.json(), { error: REFUND_PAY_WORDS.changed('UAT Rep Club'), changed: true, refundWords: WORDS });
    assert.equal(opened, 0);
  });

  it('the business’s form checks the words before anything is kept, as it checks the price', () => {
    const route = readCode('app/api/public/sponsorship/[token]/route.ts');
    const check = route.indexOf('body.refundWords !== card.refundPolicy');
    assert.ok(check > 0 && check < route.indexOf("rpc('club_sponsor_deal_receive'"));
    assert.match(route, /code: 'refund_changed', view: await fresh\(\)/);
    // The page shows it in place, with what was typed still on it, and sends what it showed.
    const page = readCode('components/public/SponsorDealContent.tsx');
    assert.match(page, /\.\.\.\(pressed === 'card' && card \? \{ refundWords: card\.refundPolicy \} : \{\}\)/);
    assert.match(page, /if \(data\.code === 'refund_changed'\) setWordsChanged\(data\.error \?\? null\);/);
  });
});

describe('the pay pages show the words open, above the buttons', () => {
  for (const [file, button] of [['components/public/TeamPayContent.tsx', '<PayButtons'], ['components/public/LeaguePayBlock.tsx', '<PayButtons']] as const) {
    it(file, () => {
      const src = readCode(file);
      assert.ok(src.indexOf('<RefundWords') > 0 && src.indexOf('<RefundWords') < src.indexOf(button));
      assert.match(src, /refundWords: refund\.words/);
      // Changed words are shown in place: the page is not reloaded for them.
      assert.match(src, /if \('policyChanged' in r\) \{ refund\.changed\(r\.policyChanged\); setOpening\(null\); return; \}/);
    });
  }
  it('no pay page hides them behind a link any more', () => {
    assert.doesNotMatch(readCode('components/public/PayBlock.tsx'), /showPolicy|refundPolicyLink/);
  });
});

// ── Receipts, disputes, the event sign-up, the database ───────────────────────────────────────────

describe('receipts and dispute facts quote the payment’s own words', () => {
  it('the facts quote kept words, and carry no refund line for a payment that kept none', () => {
    const base = {
      test: false, receiptNo: '7', amount: '$10.00', paidDay: 'Oct 2, 2026', cardLast4: null, payerName: null, payerEmail: null,
      forLine: 'Rockets', registeredDay: null, registeredBy: null, receiptEmailedDay: null, club: 'Northfield', contactEmail: null,
    };
    assert.match(disputeFactsText({ ...base, refundPolicy: WORDS }), /^Refund policy shown on the pay page before payment: “Refunded until the first game, less \$25\.”$/m);
    assert.doesNotMatch(disputeFactsText({ ...base, refundPolicy: null }), /refund/i);
  });
  it('the dispute read takes them from the payment, never from today’s policy', () => {
    const read = readCode('lib/online-dispute-read.ts');
    assert.match(read, /const policy = op\.refund_policy\?\.trim\(\) \|\| null;/);
    assert.match(read, /wordsKept = !!policy;/);
    assert.match(read, /wordsNotKept: canCopy && !wordsKept,/);
    assert.doesNotMatch(read, /org_payment_accounts|club_refund_policies/);
  });
  it('a sponsor’s receipt carries them only on the paid email of a card payment that kept them', () => {
    const { invoiceEmailHtml } = billingTestLoader({ './supabase-admin': { supabaseAdmin: {} } })('lib/sponsor-invoice-email.ts') as {
      invoiceEmailHtml: (e: Row) => string;
    };
    const email = { moment: 'paid', club: 'Club', business: 'Shop', number: 'S-1', total: 10, dueOn: '2027-01-01', paidOn: '2027-01-01', etransferTo: null, chequesPayableTo: 'Club', mailingAddress: '1 St', url: 'https://x', contactName: null, contactEmail: 'c@x.ca' };
    assert.match(invoiceEmailHtml({ ...email, refundWords: WORDS }), /<strong>Refund policy:<\/strong> Refunded until the first game/);
    assert.doesNotMatch(invoiceEmailHtml({ ...email, refundWords: null }), /Refund policy/);
    assert.doesNotMatch(invoiceEmailHtml({ ...email, moment: 'issued', refundWords: WORDS }), /Refund policy/);
  });
  it('a sponsor’s receipt goes to the address typed on the card page when the deal’s link has none (walk §607 call 1, case 2)', () => {
    const mail = readCode('lib/sponsor-invoice-email.ts');
    assert.match(mail, /\(moment === 'paid' \? cardEmail\?\.trim\(\) : null\)/, 'the card-page address serves the receipt only, never an invoice');
    assert.match(mail, /business\?\.email\?\.trim\(\) \|\|/, 'the deal’s own address still comes first');
    const landing = readCode('lib/online-payment-landing.ts');
    assert.match(landing, /session\.customer_details\?\.email[\s\S]*?\.update\(\{ payer_email: typedEmail \}\)\.eq\('id', op\.id\)\.is\('payer_email', null\)[\s\S]*?rpc\('club_sponsor_card_land'/,
      'kept once, never over an address we hold, and before the landing so a replay still has it');
    assert.match(landing, /emailDealInvoice\(orgId, org\.slug, dealId, 'paid', \(op\.payer_email as string \| null\) \?\? null\)/);
  });
  it('the team and house-league receipts read the payment’s words', () => {
    const src = readCode('lib/online-payment-receipt.ts');
    assert.match(src, /const words = op\.refund_policy\?\.trim\(\);/);
    assert.equal((src.match(/refundWordsLine\(op\),/g) ?? []).length, 2);
  });
});

describe('a paid event sign-up compares the words and keeps them with the fixed line', () => {
  const server = readCode('lib/club-event-signup-server.ts');
  it('the press compares what the check step showed, then again inside the lock', () => {
    assert.match(server, /const wordsMoved = !check\.free && body\.refundWords !== check\.policy;/);
    assert.match(server, /useEventWords: refundSourceShows\(org, 'event'\), fixedLine: fixedRefundLine\(org\.name\),/);
    assert.match(server, /\.\.\.\(check\.free \? \{\} : \{ expectPolicy: check\.policy \}\),/);
    assert.match(server, /if \(error\.code === 'ES014' \|\| error\.code === 'ES015' \|\| error\.code === 'ES016'\)/); // Session 5 (mig 594) adds ES016, the moved event
  });
  it('the form sends the words it showed and says when they changed', () => {
    const form = readCode('components/public/ClubEventSignupForm.tsx');
    assert.match(form, /refundWords: check\.policy/);
    // Part 4 Session 3: the changed line names the button the family pressed (Hold my spots, or Sign up and pay) — /legal M2.
    assert.match(form, /if \(data\.refundChanged\) setWordsNote\(fresh\.pay \? PW\.online\.check\.changed\(p\.clubName\) : REFUND_PAY_WORDS\.changedHold\(p\.clubName\)\);/);
  });
});

describe('the kept words are frozen in the database', () => {
  const dir = 'supabase/migrations';
  it('the latest online-payment guard refuses a change to them', () => {
    const guards = readdirSync(dir).filter(f => f.endsWith('.sql') && /CREATE OR REPLACE FUNCTION public\.online_payments_guard\(\)/i.test(readCode(`${dir}/${f}`))).sort();
    const latest = readCode(`${dir}/${guards.at(-1)}`);
    assert.match(latest, /OR NEW\.refund_policy IS DISTINCT FROM OLD\.refund_policy/, guards.at(-1));
  });
  it('the house-league open keeps them, and older code’s call still resolves', () => {
    const mig = readCode(`${dir}/580_refund_words_by_source.sql`);
    assert.match(mig, /p_refund_policy text DEFAULT NULL/);
    // The old signature goes: with both there, the live 16-argument call is ambiguous.
    assert.match(mig, /DROP FUNCTION IF EXISTS public\.online_payment_league_open\(/i);
    assert.match(mig, /stripe_checkout_session_id, rail, refund_policy\)/);
    assert.match(mig, /ADD COLUMN IF NOT EXISTS refund_policy text;|add column if not exists refund_policy text;/i);
  });
});
