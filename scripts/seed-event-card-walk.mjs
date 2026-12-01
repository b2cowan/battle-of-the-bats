#!/usr/bin/env node
/**
 * seed-event-card-walk.mjs — the start state for the browser walk of paid club events paid by card or bank debit (Board Ready
 * Stage 5 Part 4 Session 3, mig 581). DEV ONLY, and only Dev Club Org (`dev-club-org`, payouts connected in Stripe test mode,
 * card and bank debit on, "Your club pays the processing fee").
 *
 *   node scripts/seed-event-card-walk.mjs
 *
 * Each run makes two Everyone events with sign-ups on, starting 30 days from today at 6:00 p.m. at the club's first venue:
 *   · "Card walk banquet N" — Adult $40.00, Child $15.00, Taxable, 20 spots (the card, bank and leave steps);
 *   · "Card walk small N"   — One price $20.00, 1 spot (the "Full for now" step).
 * N counts up, so an earlier run's events (and any money on them) are left exactly as they are. It never edits the club's
 * refund policy, payouts or tax settings (walk §607 uses this club too): it only reports whether each is ready.
 * No Stripe calls, no users, no email.
 */
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { createClient } from '@supabase/supabase-js';

const DEV_REF = 'npgnrxaitgbtbtvvykto';
const ORG_SLUG = 'dev-club-org';
const ORIGIN = 'http://localhost:3000';

const env = parseEnv(readFileSync(new URL('../.env.local', import.meta.url), 'utf8'));
const url = env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const ref = (() => { try { return new URL(url).hostname.split('.')[0]; } catch { return ''; } })();
if (ref !== DEV_REF || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error(`Refusing to run: .env.local names "${ref || 'no project'}", not the dev project ${DEV_REF} (or has no service key).`);
  process.exit(1);
}
const db = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const must = ({ data, error }, what) => { if (error) throw new Error(`${what}: ${error.message}`); return data; };

const org = must(await db.from('organizations').select('id, name').eq('slug', ORG_SLUG).single(), 'the club');
const [acct, policy, site, gst, venue] = await Promise.all([
  db.from('org_payment_accounts').select('card_payments_status, bank_debit_status, fee_payer, disconnected_at, livemode').eq('org_id', org.id).maybeSingle(),
  db.from('club_refund_policies').select('policy').eq('org_id', org.id).maybeSingle(),
  db.from('org_public_site_content').select('mailing_address').eq('org_id', org.id).maybeSingle(),
  db.from('club_sponsorship_settings').select('gst_hst_registered, gst_hst_registered_from').eq('org_id', org.id).maybeSingle(),
  db.from('org_venues').select('id, name, address').eq('org_id', org.id).eq('is_active', true).order('name').limit(1).maybeSingle(),
]);
const a = acct.data;
// An event needs a venue from the club's library: a club with none gets one, once.
if (!venue.data) {
  venue.data = must(await db.from('org_venues').insert({ org_id: org.id, name: 'Walk hall', address: '120 King St, Toronto ON', is_active: true })
    .select('id, name, address').single(), 'the venue');
  console.log('+ Added the venue "Walk hall" (the club had none)');
}
const ready = [
  ['Payouts connected, test mode', !!a && !a.disconnected_at && a.livemode === false],
  ['Card payments on', a?.card_payments_status === 'active'],
  ['Bank debit on', a?.bank_debit_status === 'active'],
  ['A refund policy', !!policy.data?.policy],
  ['A mailing address on the public site', !!site.data?.mailing_address?.trim()],
  ['A venue', !!venue.data],
];
for (const [what, ok] of ready) console.log(`${ok ? '✓' : '✗'} ${what}`);
console.log(`  Who pays the processing fee: ${a?.fee_payer === 'family' ? 'families' : 'the club'}; GST/HST registered: ${gst.data?.gst_hst_registered ? 'yes' : 'no'}`);
if (ready.some(([, ok]) => !ok)) { console.error('Dev Club Org is not ready for this walk (above). Nothing was made.'); process.exit(1); }

const today = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Toronto' }));
const day = new Date(today.getTime() + 30 * 86_400_000).toISOString().slice(0, 10);
const { data: existing } = await db.from('club_events').select('name').eq('org_id', org.id).like('name', 'Card walk banquet%');
const n = (existing ?? []).length + 1;
const v = venue.data;
const base = {
  org_id: org.id, kind: 'banquet', starts_on: day, ends_on: day, all_day: false, start_time: '18:00', end_time: '21:00',
  org_venue_id: v.id, location: v.name, location_address: v.address, shown_to: 'everyone', signups_on: true, tax_class: 'taxable', hold_days: 7,
};
const made = [];
for (const e of [
  { ...base, name: `Card walk banquet ${n}`, signup_spots: 20, price_kind: 'adult_child', price_adult_cents: 4000, price_child_cents: 1500 },
  { ...base, name: `Card walk small ${n}`, signup_spots: 1, price_kind: 'one', price_cents: 2000 },
]) {
  const row = must(await db.from('club_events').insert(e).select('id, name').single(), e.name);
  const addr = must(await db.from('club_event_addresses').select('slug').eq('event_id', row.id).maybeSingle(), 'its address');
  made.push({ name: row.name, href: addr?.slug ? `${ORIGIN}/${ORG_SLUG}/events/${addr.slug}` : '(no public address: open it from the club site)' });
}
const { error: wordErr } = await db.rpc('club_event_money_word', { p_org: org.id });
if (wordErr) console.error('The Club events heading was not made:', wordErr.message);
console.log(`\nMade (starting ${day}, 6:00 p.m., ${v.name}):`);
for (const m of made) console.log(`  ${m.name}: ${m.href}`);
