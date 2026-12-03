#!/usr/bin/env node
/**
 * seed-event-refund-walk.mjs — the start state for the browser walk of money going back on a paid club event (Board Ready
 * Stage 5 Part 4 Session 4A, mig 584). DEV ONLY (Supabase project npgnrxaitgbtbtvvykto) and Stripe TEST MODE ONLY (`sk_test_`),
 * and only Dev Club Org (`dev-club-org`, payouts connected in Stripe test mode, card and bank debit on).
 *
 *   node scripts/seed-event-refund-walk.mjs            (prints the walk's links)
 *   node scripts/seed-event-refund-walk.mjs --json     (the same, plus one final line "JSON: {...}" for a probe)
 *
 * Each run makes ONE new Everyone event, "Refund walk banquet {time}" — taxable, Adult $40.00 / Child $15.00, 60 spots,
 * sign-ups on, starting 30 days out at 6:00 p.m. — with six sign-ups (the sixth has an open Ask to withdraw), so every refund door has something to act on:
 *   1 · Walk Family One   CARD PAID, the family paid the fee (the full set of book lines: Refunded, Processing fee refunded, HST back)
 *   2 · Walk Family Two   CARD PAID, the club pays the fee (the club's own setting) — for Cancel
 *   3 · Walk Family Three PAID TO THE CLUB (recorded e-transfer) — Cancel makes it a Refund by hand
 *   4 · Walk Family Four  HELD, unpaid (recorded)
 *   5 · Walk Family Five  BANK DEBIT CLEARING (no Stripe object — nothing to refund yet)
 * The two card payments are REAL Stripe test payments on the club's connected test account (direct charge, the card 4242), so
 * Refund and take off and Cancel refund against Stripe for real. No emails are sent by this script. An earlier run's events (and
 * any money on them) are left exactly as they are. It never edits the club's refund policy, payouts, fee setting or tax settings.
 */
import { readFileSync } from 'node:fs';
import { createHmac, randomBytes } from 'node:crypto';
import { parseEnv } from 'node:util';
import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';
import { stripeKeyIsTest } from '../lib/stripe-mode.ts';

const DEV_REF = 'npgnrxaitgbtbtvvykto';
const ORG_SLUG = 'dev-club-org';
const ORIGIN = 'http://localhost:3000';
const AS_JSON = process.argv.includes('--json');

const env = parseEnv(readFileSync(new URL('../.env.local', import.meta.url), 'utf8'));
const url = env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const ref = (() => { try { return new URL(url).hostname.split('.')[0]; } catch { return ''; } })();
if (ref !== DEV_REF || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error(`Refusing to run: .env.local names "${ref || 'no project'}", not the dev project ${DEV_REF} (or has no service key).`);
  process.exit(1);
}
// Live or test is decided in one place (lib/stripe-mode.ts), never by a prefix test of a script's own.
if (!stripeKeyIsTest(env.STRIPE_SECRET_KEY)) {
  console.error('Refusing to run: STRIPE_SECRET_KEY is not a Stripe TEST key.');
  process.exit(1);
}
const secret = (env.PAY_LINK_SECRET ?? '').trim();
if (secret.length < 32) { console.error('Refusing to run: PAY_LINK_SECRET is missing or shorter than 32 characters (no Your sign-up links).'); process.exit(1); }

const db = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const stripe = new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: '2026-04-22.dahlia' });
const must = ({ data, error }, what) => { if (error) throw new Error(`${what}: ${error.message}`); return data; };
const rpc = async (fn, args) => must(await db.rpc(fn, args), fn);

// ── The money rules, worked as lib/club-event-card.ts + lib/online-payment-fee.ts + lib/plan-config.ts work them ──
const RATES = { card: { pctBps: 350, flatCents: 150 }, bank_debit: { pctBps: 250, flatCents: 100 } };
const STRIPE_COST = { card: { pctBps: 290, flatCents: 30, capCents: null }, bank_debit: { pctBps: 100, flatCents: 40, capCents: 500 } };
const taxInside = (total, bp) => (!bp || total <= 0 ? 0 : Math.floor((2 * total * bp + (10000 + bp)) / (2 * (10000 + bp))));
function charge(ticketsCents, ticketsTaxCents, taxBp, feePayer, rail) {
  const { pctBps, flatCents } = RATES[rail];
  const feeCents = Math.floor((ticketsCents * pctBps + 5000) / 10000) + flatCents;
  const chargeCents = feePayer === 'family' ? ticketsCents + feeCents : ticketsCents;
  const s = STRIPE_COST[rail];
  const cost = Math.floor((chargeCents * s.pctBps + 5000) / 10000) + s.flatCents;
  const stripeCost = s.capCents === null ? cost : Math.min(cost, s.capCents);
  return { rail, feePayer, feeCents, chargeCents, applicationFeeCents: feeCents - stripeCost, pctBps, flatCents,
    feeTaxCents: feePayer === 'family' && taxBp ? taxInside(chargeCents, taxBp) - ticketsTaxCents : 0 };
}
// lib/club-event-signup-link.ts, version 0 (a sign-up's first link): token = id.sig (base64url)
const token = signupId => {
  const id = Buffer.from(signupId.replace(/-/g, ''), 'hex').toString('base64url');
  const sig = createHmac('sha256', secret).update(`event-signup:${signupId.toLowerCase()}`).digest().subarray(0, 16).toString('base64url');
  return `${id}.${sig}`;
};
const newRef = () => 'W' + [...randomBytes(7)].map(b => 'ABCDEFGHJKMNPQRSTVWXYZ23456789'[b % 30]).join('');
const dollars = c => c / 100;

// ── The club ──
const org = must(await db.from('organizations').select('id, name').eq('slug', ORG_SLUG).single(), 'the club');

// ── --free (event page Session 1, mig 586): ONE free Everyone event, "Free walk social {time}", 30 days out, 40 spots, with four
//    sign-ups — Free Family One (2), Two (3), Three (1, said Can't come anymore), Four (2) — and nothing else. No Stripe, no email.
if (process.argv.includes('--free')) {
  const venue = must(await db.from('org_venues').select('id, name, address').eq('org_id', org.id).eq('is_active', true).order('name').limit(1).maybeSingle(), 'a venue');
  if (!venue) { console.error('Dev Club Org has no venue. Nothing was made.'); process.exit(1); }
  const now = new Date();
  const clock = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit', hour12: true }).format(now)
    .replace(/\s?a\.?m\.?/i, ' a.m.').replace(/\s?p\.?m\.?/i, ' p.m.').replace(/ /g, ' ');
  const today = new Date(now.toLocaleString('en-US', { timeZone: 'America/Toronto' }));
  const day = new Date(today.getTime() + 30 * 86_400_000).toISOString().slice(0, 10);
  const ev = must(await db.from('club_events').insert({
    org_id: org.id, name: `Free walk social ${clock}`, kind: 'other', starts_on: day, ends_on: day, all_day: false, start_time: '18:00',
    end_time: '21:00', org_venue_id: venue.id, location: venue.name, location_address: venue.address, shown_to: 'everyone',
    signups_on: true, signup_spots: 40,
  }).select('id, name').single(), 'the free event');
  const person = (first, last, child = false) => ({ firstName: first, lastName: last, child });
  const families = [
    ['One', [person('Nia', 'Kowalski'), person('Olu', 'Kowalski', true)]],
    ['Two', [person('Pam', 'Rossi'), person('Quin', 'Rossi'), person('Rae', 'Rossi', true)]],
    ['Three', [person('Sol', 'Haddad')]],
    ['Four', [person('Tam', 'Okafor'), person('Uma', 'Okafor', true)]],
  ];
  const ids = {};
  for (const [i, [word, people]] of families.entries()) {
    ids[word] = await rpc('club_event_signup_place', {
      p_org: org.id, p_event: ev.id, p_ref: newRef(), p_contact: { name: `Free Family ${word}`, email: `walk.free+${i + 1}@example.com` },
      p_people: people, p_answers: [],
    });
  }
  await rpc('club_event_signup_end', { p_org: org.id, p_signup: ids.Three, p_version: 0, p_by: 'family' });
  console.log(`Made "${ev.name}" (free, starting ${day}, 6:00 p.m., ${venue.name}): Free Family One, Two, Three (said Can't come anymore), Four.`);
  console.log(`  Admin:  ${ORIGIN}/${ORG_SLUG}/admin/events/${ev.id}`);
  process.exit(0);
}
const [acct, policy, site, gst, venue] = await Promise.all([
  db.from('org_payment_accounts').select('stripe_account_id, card_payments_status, bank_debit_status, fee_payer, disconnected_at, livemode').eq('org_id', org.id).maybeSingle(),
  db.from('club_refund_policies').select('policy').eq('org_id', org.id).maybeSingle(),
  db.from('org_public_site_content').select('mailing_address').eq('org_id', org.id).maybeSingle(),
  db.from('club_sponsorship_settings').select('gst_hst_registered').eq('org_id', org.id).maybeSingle(),
  db.from('org_venues').select('id, name, address').eq('org_id', org.id).eq('is_active', true).order('name').limit(1).maybeSingle(),
]);
const a = acct.data;
const ready = [
  ['Payouts connected, test mode', !!a?.stripe_account_id && !a.disconnected_at && a.livemode === false],
  ['Card payments on', a?.card_payments_status === 'active'],
  ['Bank debit on', a?.bank_debit_status === 'active'],
  ['A refund policy', !!policy.data?.policy],
  ['A mailing address on the public site', !!site.data?.mailing_address?.trim()],
  ['GST/HST registered', gst.data?.gst_hst_registered === true],
  ['A venue', !!venue.data],
];
if (!AS_JSON) for (const [what, ok] of ready) console.log(`${ok ? '✓' : '✗'} ${what}`);
if (ready.some(([, ok]) => !ok)) { console.error('Dev Club Org is not ready for this walk. Nothing was made.', ready.filter(([, ok]) => !ok).map(([w]) => w)); process.exit(1); }
const clubPays = a.fee_payer === 'club' ? 'club' : 'family';

// ── The event ──
const now = new Date();
const clock = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit', hour12: true }).format(now)
  .replace(/\s?a\.?m\.?/i, ' a.m.').replace(/\s?p\.?m\.?/i, ' p.m.').replace(/ /g, ' ');
const baseName = `Refund walk banquet ${clock}`;
const { data: same } = await db.from('club_events').select('name').eq('org_id', org.id).like('name', `${baseName}%`);
const name = (same ?? []).length ? `${baseName} (${(same ?? []).length + 1})` : baseName;
const today = new Date(now.toLocaleString('en-US', { timeZone: 'America/Toronto' }));
const day = new Date(today.getTime() + 30 * 86_400_000).toISOString().slice(0, 10);
const v = venue.data;
const ev = must(await db.from('club_events').insert({
  org_id: org.id, name, kind: 'banquet', starts_on: day, ends_on: day, all_day: false, start_time: '18:00', end_time: '21:00',
  org_venue_id: v.id, location: v.name, location_address: v.address, shown_to: 'everyone', signups_on: true, signup_spots: 60,
  price_kind: 'adult_child', price_adult_cents: 4000, price_child_cents: 1500, tax_class: 'taxable', hold_days: 7,
  how_to_pay: 'E-transfer to the treasurer.',
}).select('id, name').single(), 'the event');
await db.rpc('club_event_money_word', { p_org: org.id }); // the books heading (its error, if any, is the landing's to meet)
const addr = must(await db.from('club_event_addresses').select('slug').eq('event_id', ev.id).maybeSingle(), 'its address');

// ── The sign-ups ──
const TAX_BP = 1300;
const day0 = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(now); // today (Toronto), yyyy-mm-dd
const adult = (first, last) => ({ firstName: first, lastName: last, child: false });
const kid = (first, last) => ({ firstName: first, lastName: last, child: true });
const contactOf = (n, word) => ({ name: `Walk Family ${word}`, email: `walk.refund+${n}@example.com` });
const ticketsOf = people => people.reduce((s, p) => s + (p.child ? 1500 : 4000), 0);
const line = people => {
  const ad = people.filter(p => !p.child).length, ch = people.length - ad;
  return `${name}: ${[ad ? `${ad} ${ad === 1 ? 'adult' : 'adults'}` : '', ch ? `${ch} ${ch === 1 ? 'child' : 'children'}` : ''].filter(Boolean).join(', ')}`;
};
const out = { org: ORG_SLUG, eventId: ev.id, eventName: ev.name, adminUrl: `${ORIGIN}/${ORG_SLUG}/admin/events/${ev.id}`,
  publicUrl: addr?.slug ? `${ORIGIN}/${ORG_SLUG}/events/${addr.slug}` : null, families: {} };
const link = (id) => addr?.slug ? `${ORIGIN}/${ORG_SLUG}/events/${addr.slug}/your-sign-up/${token(id)}` : null;

async function placeCard(n, word, people, feePayer) {
  const tickets = ticketsOf(people);
  const tax = taxInside(tickets, TAX_BP);
  const c = charge(tickets, tax, TAX_BP, feePayer, 'card');
  const signupId = await rpc('club_event_signup_place', {
    p_org: org.id, p_event: ev.id, p_ref: newRef(), p_contact: contactOf(n, word), p_people: people, p_answers: [],
    p_paid: { taxRateBp: TAX_BP, taxName: 'HST', rail: 'card', feePayer, feeCents: c.feeCents, expectCharge: c.chargeCents, expectTotal: tickets, expectTax: tax },
  });
  const rec = must(await db.from('club_event_payments').select('id').eq('signup_id', signupId).single(), 'its record');
  // A real Stripe TEST payment on the club's connected account (a direct charge; ids only in the metadata).
  const pi = await stripe.paymentIntents.create({
    amount: c.chargeCents, currency: 'cad', payment_method: 'pm_card_visa', confirm: true,
    automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
    application_fee_amount: c.applicationFeeCents, description: line(people),
    metadata: { club_event_payment_id: rec.id, org_id: org.id, flow: 'event', rail: 'card', walk: 'refund' },
  }, { stripeAccount: a.stripe_account_id });
  if (pi.status !== 'succeeded' || !pi.latest_charge) throw new Error(`The Stripe test payment did not succeed (${pi.status}).`);
  const opId = crypto.randomUUID();
  await rpc('club_event_online_open', {
    p_id: opId, p_org: org.id, p_payment: rec.id, p_stripe_account: a.stripe_account_id, p_description: line(people),
    p_payer_email: contactOf(n, word).email, p_application_fee: dollars(c.applicationFeeCents), p_fee_pct: c.pctBps / 100,
    p_fee_flat: dollars(c.flatCents), p_livemode: false, p_session: `cs_walk_${randomBytes(8).toString('hex')}`,
  });
  const landed = await rpc('club_event_online_land', {
    p_online_payment: opId, p_paid_at: new Date().toISOString(), p_payment_intent: pi.id, p_charge: pi.latest_charge, p_brand: 'visa', p_last4: '4242',
  });
  if (landed?.late) throw new Error(`The payment landed late: ${JSON.stringify(landed)}`);
  return { signupId, paymentId: rec.id, onlinePaymentId: opId, paymentIntent: pi.id, charge: pi.latest_charge, chargeCents: c.chargeCents,
    ticketsCents: tickets, taxCents: tax, feeCents: c.feeCents, feePayer, applicationFeeCents: c.applicationFeeCents };
}
async function placeRecorded(n, word, people) {
  const tickets = ticketsOf(people);
  const signupId = await rpc('club_event_signup_place', {
    p_org: org.id, p_event: ev.id, p_ref: newRef(), p_contact: contactOf(n, word), p_people: people, p_answers: [],
    p_paid: { taxRateBp: TAX_BP, taxName: 'HST', expectTotal: tickets, expectTax: taxInside(tickets, TAX_BP) },
  });
  const rec = must(await db.from('club_event_payments').select('id').eq('signup_id', signupId).single(), 'its record');
  return { signupId, paymentId: rec.id, ticketsCents: tickets, taxCents: taxInside(tickets, TAX_BP) };
}

const f1 = await placeCard(1, 'One', [adult('Ada', 'One'), adult('Bo', 'One'), kid('Cy', 'One'), kid('Di', 'One'), kid('Ed', 'One')], 'family');
out.families.cardRefundTakeOff = { ...f1, name: 'Walk Family One', email: 'walk.refund+1@example.com', link: link(f1.signupId), what: 'CARD PAID, family paid the fee: for Refund and take off' };
const f2 = await placeCard(2, 'Two', [adult('Fay', 'Two'), kid('Gus', 'Two')], clubPays);
out.families.cardCancel = { ...f2, name: 'Walk Family Two', email: 'walk.refund+2@example.com', link: link(f2.signupId), what: `CARD PAID, ${clubPays} pays the fee: for Cancel` };

const f3 = await placeRecorded(3, 'Three', [adult('Hal', 'Three'), kid('Ivy', 'Three')]);
await rpc('club_event_payment_received', {
  p_org: org.id, p_payment: f3.paymentId, p_on: day0, p_method: 'etransfer', p_reference: null, p_actor: null, p_actor_name: 'Walk Treasurer',
});
out.families.paidToClub = { ...f3, name: 'Walk Family Three', email: 'walk.refund+3@example.com', link: link(f3.signupId), what: 'PAID TO THE CLUB (e-transfer, recorded)' };

const f4 = await placeRecorded(4, 'Four', [adult('Jo', 'Four'), kid('Kit', 'Four')]);
out.families.held = { ...f4, name: 'Walk Family Four', email: 'walk.refund+4@example.com', link: link(f4.signupId), what: 'HELD, unpaid (recorded)' };

{ // BANK DEBIT CLEARING (no real Stripe object)
  const people = [adult('Lou', 'Five')];
  const tickets = ticketsOf(people);
  const tax = taxInside(tickets, TAX_BP);
  const c = charge(tickets, tax, TAX_BP, 'club', 'bank_debit');
  const signupId = await rpc('club_event_signup_place', {
    p_org: org.id, p_event: ev.id, p_ref: newRef(), p_contact: contactOf(5, 'Five'), p_people: people, p_answers: [],
    p_paid: { taxRateBp: TAX_BP, taxName: 'HST', rail: 'bank_debit', feePayer: 'club', feeCents: c.feeCents, expectCharge: c.chargeCents },
  });
  const rec = must(await db.from('club_event_payments').select('id').eq('signup_id', signupId).single(), 'its record');
  const opId = crypto.randomUUID();
  await rpc('club_event_online_open', {
    p_id: opId, p_org: org.id, p_payment: rec.id, p_stripe_account: a.stripe_account_id, p_description: line(people),
    p_payer_email: contactOf(5, 'Five').email, p_application_fee: dollars(c.applicationFeeCents), p_fee_pct: c.pctBps / 100,
    p_fee_flat: dollars(c.flatCents), p_livemode: false, p_session: `cs_walk_${randomBytes(8).toString('hex')}`,
  });
  await rpc('online_payment_clearing', { p_online_payment: opId, p_payment_intent: `pi_walk_${randomBytes(8).toString('hex')}`, p_bank_last4: '6789' });
  await rpc('club_event_online_clearing', { p_online_payment: opId });
  out.families.clearing = { signupId, paymentId: rec.id, onlinePaymentId: opId, name: 'Walk Family Five', email: 'walk.refund+5@example.com',
    link: link(signupId), what: 'BANK DEBIT CLEARING' };
}

{ // CARD PAID with an OPEN "Ask to withdraw" for one adult (Session 4B): for Answer the request, and for Move this event afterwards
  const f6 = await placeCard(6, 'Six', [adult('Mae', 'Six'), adult('Ned', 'Six'), kid('Ola', 'Six')], 'family');
  const sixPeople = must(await db.from('club_event_signup_people').select('id, first_name').eq('signup_id', f6.signupId).order('created_at'), 'its people');
  const ned = sixPeople.find(p => p.first_name === 'Ned');
  const sixRow = must(await db.from('club_event_signups').select('link_version').eq('id', f6.signupId).single(), 'its link version');
  // Through the family's own route when the dev server is up (it also puts the request on the club's bell); else straight in.
  let asked = false;
  try {
    const slug = addr?.slug;
    const r = slug ? await fetch(`${ORIGIN}/api/public/events/${ORG_SLUG}/${slug}/your-sign-up/${encodeURIComponent(token(f6.signupId))}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ORIGIN }, body: JSON.stringify({ action: 'withdraw', people: [ned.id] }) }) : null;
    asked = !!r?.ok;
  } catch { /* the server is not up */ }
  if (!asked) {
    await rpc('club_event_withdraw_ask', { p_org: org.id, p_signup: f6.signupId, p_version: sixRow.link_version, p_people: [ned.id] });
    if (!AS_JSON) console.log('(Walk Family Six’s request was made without the server, so it has no bell notice. Start npm run dev first for the full walk.)');
  }
  out.families.openRequest = { ...f6, name: 'Walk Family Six', email: 'walk.refund+6@example.com', link: link(f6.signupId),
    what: 'CARD PAID, family paid the fee, an OPEN request for Ned (Answer the request; Say no before a move, no Say no after)' };
}

if (AS_JSON) {
  console.log(`JSON: ${JSON.stringify(out)}`);
} else {
  console.log(`\nMade "${out.eventName}" (starting ${day}, 6:00 p.m., ${v.name}) — the club pays the card fee: ${clubPays === 'club' ? 'yes' : 'no (family)'}`);
  console.log(`  Admin:  ${out.adminUrl}`);
  console.log(`  Public: ${out.publicUrl ?? '(no public address)'}`);
  for (const f of Object.values(out.families)) console.log(`  ${f.name} — ${f.what}\n    ${f.link ?? '(no link)'}`);
}
