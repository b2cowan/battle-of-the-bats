#!/usr/bin/env node
/**
 * seed-refund-words-walk.mjs — the start state for the browser walk of "refund wording per source" (mig 580).
 * DEV ONLY, and only Dev Club Org (`dev-club-org`).
 *
 *   node scripts/seed-refund-words-walk.mjs
 *
 * Each run puts back the same start:
 *   · the club's refund policy = POLICY below, and no source has its own words;
 *   · tournament: "Pay Page Pay Me" (stripe-walk-invitational) accepted and owing, no open card page;
 *   · house league: one accepted, unpaid child "Walk Child" (guardian walk.guardian@example.com) in dev-league-2026,
 *     fee $150.00, no open card page;
 *   · sponsorship: "Probe 542 Bakery" invoiced and owing, no open card page;
 * then prints the three signed links (localhost) and, when a local server answers, reads each page.
 *
 * It never deletes or edits a money row. A team or child the walk has PAID is reported and left as it is (exit 1):
 * the tournament one is reset by seed-stripe-walk-tournament.mjs --reset, which also removes that tournament's disputed
 * payment, so run it only when that record is no longer wanted.
 * No Stripe calls: "expired" is our row only (a Stripe tab left open from an earlier run should be closed, not paid).
 * No users, no passwords, no email.
 */
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { createClient } from '@supabase/supabase-js';

const DEV_REF = 'npgnrxaitgbtbtvvykto';
const ORG_SLUG = 'dev-club-org';
const ORIGIN = 'http://localhost:3000';
const POLICY = 'Full refund until 14 days before it starts. After that, ask us.';
const TOURNAMENT_SLUG = 'stripe-walk-invitational';
const TEAM_NAME = 'Pay Page Pay Me';
const SEASON_SLUG = 'dev-league-2026';
const CHILD = { first: 'Walk', last: 'Child', guardianFirst: 'Walk', guardianLast: 'Guardian', email: 'walk.guardian@example.com', fee: 150 };
const DEAL_ID = '123addad-3fec-4066-bc7d-d09158869182'; // Probe 542 Bakery

// ── Environment: .env.local only (it overrides anything already in the shell), dev only ──
const env = parseEnv(readFileSync(new URL('../.env.local', import.meta.url), 'utf8'));
Object.assign(process.env, env);
const url = env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const ref = (() => { try { return new URL(url).hostname.split('.')[0]; } catch { return ''; } })();
if (ref !== DEV_REF || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error(`Refusing to run: .env.local names "${ref || 'no project'}", not the dev project ${DEV_REF} (or has no service key).`);
  process.exit(1);
}

await import('../tests/ts-resolver.mjs'); // lets the app's .ts link signers load
const { payLinkSecret, signTeamPayToken, teamPayPath } = await import('../lib/team-pay-link.ts');
const { signLeaguePayToken, leaguePayPath } = await import('../lib/league-pay-link.ts');
const { sponsorDealUrl } = await import('../lib/sponsor-deal-link.ts');
const secret = payLinkSecret();
if (!secret) { console.error('PAY_LINK_SECRET is missing or under 32 characters in .env.local.'); process.exit(1); }

const db = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const must = ({ data, error }, what) => { if (error) throw new Error(`${what}: ${error.message}`); return data; };
const money = (n) => `$${Number(n).toFixed(2)}`;
const did = [];
const problems = [];

const org = must(await db.from('organizations').select('id, name').eq('slug', ORG_SLUG).single(), 'the club');

// Everything is looked up before the first write, so a missing fixture changes nothing.
const account = must(await db.from('org_payment_accounts')
  .select('refund_policy, card_payments_status, disconnected_at').eq('org_id', org.id).single(), 'the payouts account');
const tournament = must(await db.from('tournaments').select('id, status, total_fee_amount')
  .eq('org_id', org.id).eq('slug', TOURNAMENT_SLUG).neq('status', 'archived').single(), 'the tournament');
const team = must(await db.from('teams').select('id, status, payment_status, deposit_paid, total_paid, link_version')
  .eq('tournament_id', tournament.id).eq('name', TEAM_NAME).single(), `team "${TEAM_NAME}"`);
const season = must(await db.from('league_seasons').select('id').eq('org_id', org.id).eq('slug', SEASON_SLUG).single(), 'the season');
const division = must(await db.from('league_divisions').select('id, name').eq('season_id', season.id)
  .order('sort_order').order('name').limit(1).single(), 'a division');
const deal = must(await db.from('club_sponsor_deals').select('id, business_name, state, total, link_version')
  .eq('org_id', org.id).eq('id', DEAL_ID).single(), 'the sponsorship deal');
if (account.disconnected_at || account.card_payments_status !== 'active') {
  problems.push('The club\'s payouts account is not taking cards: no pay button will show.');
}

/** Mark open card pages expired (the one status change the database allows on a plain update). */
async function expire(ids, label) {
  if (!ids.length) return;
  const rows = must(await db.from('online_payments').update({ status: 'expired', updated_at: new Date().toISOString() })
    .eq('org_id', org.id).eq('status', 'open').in('id', ids).select('id'), `expire ${label} pages`);
  if (rows.length) did.push(`expired ${rows.length} open card page(s): ${label}`);
}
/** Anything that keeps a pay button off and that this script does not undo. */
function blockers(payments, label) {
  if (payments.some(p => p.status === 'clearing')) problems.push(`${label}: a bank debit is clearing.`);
  if (payments.some(p => p.status === 'paid' && !p.landed_at)) problems.push(`${label}: a card payment was taken and never recorded.`);
}

// ── 1 · The club policy; no source words ──
if (account.refund_policy !== POLICY) {
  must(await db.from('org_payment_accounts').update({ refund_policy: POLICY }).eq('org_id', org.id), 'set the policy');
  did.push(`refund policy was "${account.refund_policy ?? '(none)'}", now the walk's`);
}
const gone = must(await db.from('club_refund_source_words').delete().eq('org_id', org.id).select('source'), 'delete source words');
if (gone.length) did.push(`deleted own words for: ${gone.map(g => g.source).join(', ')}`);
const mirror = must(await db.from('club_refund_policies').select('policy').eq('org_id', org.id).single(), 'the mirrored policy');
if (mirror.policy !== POLICY) problems.push(`club_refund_policies did not mirror the policy (reads "${mirror.policy}").`);

// ── 2 · Tournament team ──
const teamPays = () => db.from('online_payments').select('id, status, landed_at').eq('org_id', org.id).eq('team_id', team.id);
let payments = must(await teamPays(), 'team payments');
await expire(payments.filter(p => p.status === 'open').map(p => p.id), TEAM_NAME);
blockers(payments, TEAM_NAME);
if (Number(team.total_paid) > 0 || Number(team.deposit_paid) > 0) {
  problems.push(`${TEAM_NAME} has ${money(team.total_paid)} paid; left as is (see the script header).`);
} else if (team.status !== 'accepted' || team.payment_status !== 'pending') {
  must(await db.from('teams').update({ status: 'accepted', payment_status: 'pending', waitlist_position: null }).eq('id', team.id), 'reset team');
  did.push(`${TEAM_NAME} was ${team.status}/${team.payment_status}, now accepted/pending`);
}
if (['completed', 'archived'].includes(tournament.status)) problems.push('The tournament is over: no pay button will show.');
const teamOwing = Number(tournament.total_fee_amount) - Number(team.total_paid);

// ── 3 · House-league child ──
const COLS = 'id, status, division_id, fee_amount, link_version, signup_ref';
const mine = must(await db.from('league_registrations').select(COLS).eq('org_id', org.id).eq('season_id', season.id)
  .eq('guardian_email', CHILD.email).order('registered_at'), 'walk children');
if (mine.length > 1) problems.push(`${mine.length} registrations carry ${CHILD.email}; only the first is reset.`);
const childShape = {
  division_id: division.id, status: 'active', fee_amount: CHILD.fee, signup_ref: null,
  player_first_name: CHILD.first, player_last_name: CHILD.last,
  guardian_first_name: CHILD.guardianFirst, guardian_last_name: CHILD.guardianLast,
  waitlist_position: null, ended_at: null, spot_released: false, end_money: null, end_money_reason: null,
};
let child = mine[0] ?? null;
let received = 0;
if (!child) {
  child = must(await db.from('league_registrations').insert({
    ...childShape, org_id: org.id, season_id: season.id, guardian_email: CHILD.email, source: 'admin_manual',
  }).select(COLS).single(), 'add the child');
  did.push(`added ${CHILD.first} ${CHILD.last} to ${division.name}`);
} else {
  payments = (must(await db.from('online_payment_items').select('online_payments!inner(id, status, landed_at)')
    .eq('org_id', org.id).eq('registration_id', child.id), 'child payments')).map(i => [i.online_payments].flat()[0]);
  await expire(payments.filter(p => p.status === 'open').map(p => p.id), `${CHILD.first} ${CHILD.last}`);
  blockers(payments, `${CHILD.first} ${CHILD.last}`);
  received = Number(must(await db.rpc('league_reg_received', { p_registration: child.id }), 'money received'));
  if (received > 0) {
    problems.push(`${CHILD.first} ${CHILD.last} has ${money(received)} received; left as is (take it back on the record's money, then re-run).`);
  } else {
    child = must(await db.from('league_registrations').update(childShape).eq('id', child.id).select(COLS).single(), 'reset the child');
    did.push(`reused ${CHILD.first} ${CHILD.last} (accepted, ${money(CHILD.fee)})`);
  }
}

// ── 4 · Sponsorship deal ──
const dealPays = must(await db.from('online_payments').select('id, status, landed_at')
  .eq('org_id', org.id).eq('flow', 'sponsorship').eq('sponsor_deal_id', deal.id), 'deal payments');
await expire(dealPays.filter(p => p.status === 'open').map(p => p.id), deal.business_name ?? 'the deal');
blockers(dealPays, 'The sponsorship deal');
const recorded = must(await db.from('club_sponsor_deal_payments').select('amount, voided_at, returned_at')
  .eq('org_id', org.id).eq('deal_id', deal.id), 'deal money');
const dealOwing = (Math.round(Number(deal.total) * 100)
  - recorded.filter(p => !p.voided_at && !p.returned_at).reduce((s, p) => s + Math.round(Number(p.amount) * 100), 0)) / 100;
if (deal.state !== 'invoiced' || dealOwing <= 0) problems.push(`The deal is ${deal.state}, owing ${money(dealOwing)}: no card button will show.`);

// ── 5 · Links, then read them ──
const pages = [
  {
    label: 'Tournament', who: `${TEAM_NAME} owes ${money(teamOwing)} (deposit or full)`, amount: teamOwing,
    link: `${ORIGIN}${teamPayPath(ORG_SLUG, TOURNAMENT_SLUG, signTeamPayToken(team.id, secret, Number(team.link_version)))}`,
  },
  {
    label: 'House league', who: `${CHILD.first} ${CHILD.last} (${division.name}) owes ${money(Math.max(0, Number(child.fee_amount) - received))}`,
    amount: Math.max(0, Number(child.fee_amount) - received),
    link: `${ORIGIN}${leaguePayPath(ORG_SLUG, SEASON_SLUG, signLeaguePayToken(child.id, secret, Number(child.link_version)))}`,
  },
  {
    label: 'Sponsorship', who: `${deal.business_name ?? 'Probe 542 Bakery'} owes ${money(dealOwing)}`, amount: dealOwing,
    link: sponsorDealUrl(ORIGIN, { orgSlug: ORG_SLUG, dealId: deal.id, version: Number(deal.link_version) }, secret),
  },
];

console.log(`\n${org.name}: refund policy "${POLICY}"`);
console.log('Reset:', did.length ? `\n  - ${did.join('\n  - ')}` : 'nothing needed changing');
for (const p of pages) console.log(`\n${p.label}: ${p.who}\n  ${p.link}`);

/** The words a reader sees in the server's HTML (scripts, which carry the page's data, are dropped first). */
const visible = (html) => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ')
  .replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

console.log('\nPage check (server HTML):');
for (const p of pages) {
  try {
    const res = await fetch(p.link, { signal: AbortSignal.timeout(120_000) });
    const html = await res.text();
    const text = visible(html);
    const accept = text.match(/By paying, you accept [^.]*\./)?.[0] ?? null;
    const amount = Number(p.amount).toLocaleString('en-CA', { minimumFractionDigits: 2 });
    console.log(`  ${p.label}: HTTP ${res.status} · policy ${text.includes(POLICY) ? 'shown' : html.includes(POLICY) ? 'in page data only' : 'NOT FOUND'}`
      + ` · accept line ${accept ? `"${accept}"` : 'NOT FOUND'} · $${amount} ${text.includes(`$${amount}`) ? 'shown' : 'not found'}`);
  } catch (e) {
    console.log(`  ${p.label}: no answer from ${ORIGIN} (${e.cause?.code ?? e.name})`);
  }
}

if (problems.length) { console.log(`\nNOT READY:\n  - ${problems.join('\n  - ')}`); process.exitCode = 1; }
