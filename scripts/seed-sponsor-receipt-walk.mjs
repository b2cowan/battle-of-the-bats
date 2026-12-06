#!/usr/bin/env node
/**
 * seed-sponsor-receipt-walk.mjs — the start state for the browser walk of "a sponsor's receipt goes to the address typed on
 * the card page" (walk §607, walk F). DEV ONLY, and only Dev Club Org (`dev-club-org`).
 *
 *   node scripts/seed-sponsor-receipt-walk.mjs            # take the email off the walk's sponsor deal, print its link
 *   node scripts/seed-sponsor-receipt-walk.mjs --restore  # put the emails back
 *
 * It changes only the contact email of the deal "Probe 542 Bakery" and of the sponsor row that deal points at (the two
 * places a deal's address is read from), after writing the old values to .probe/sponsor-receipt-walk-originals.json (kept
 * from the FIRST run; a second run never overwrites it). It marks any open card page of that deal expired (our row only),
 * reports what stops a pay button or the receipt (a payment already taken, a club without a mailing address or sponsor
 * contact), and never touches a money row otherwise. No Stripe calls, no users, no email.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { createClient } from '@supabase/supabase-js';

const DEV_REF = 'npgnrxaitgbtbtvvykto';
const ORG_SLUG = 'dev-club-org';
const ORIGIN = 'http://localhost:3000';
const DEAL_ID = '123addad-3fec-4066-bc7d-d09158869182'; // Probe 542 Bakery
const KEEP = new URL('../.probe/sponsor-receipt-walk-originals.json', import.meta.url);

const env = parseEnv(readFileSync(new URL('../.env.local', import.meta.url), 'utf8'));
Object.assign(process.env, env);
const url = env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const ref = (() => { try { return new URL(url).hostname.split('.')[0]; } catch { return ''; } })();
if (ref !== DEV_REF || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error(`Refusing to run: .env.local names "${ref || 'no project'}", not the dev project ${DEV_REF} (or has no service key).`);
  process.exit(1);
}
await import('../tests/ts-resolver.mjs');
const { payLinkSecret } = await import('../lib/team-pay-link.ts');
const { sponsorDealUrl } = await import('../lib/sponsor-deal-link.ts');

const db = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const must = ({ data, error }, what) => { if (error) throw new Error(`${what}: ${error.message}`); return data; };
const restore = process.argv.includes('--restore');

const org = must(await db.from('organizations').select('id').eq('slug', ORG_SLUG).single(), 'the club');
const deal = must(await db.from('club_sponsor_deals').select('id, business_name, state, total, link_version, contact_email, sponsor_id')
  .eq('org_id', org.id).eq('id', DEAL_ID).single(), 'the sponsorship deal');
const sponsor = deal.sponsor_id
  ? must(await db.from('club_sponsors').select('id, contact_email').eq('org_id', org.id).eq('id', deal.sponsor_id).single(), 'the sponsor')
  : null;

if (restore) {
  if (!existsSync(KEEP)) { console.error('Nothing to restore: no originals file.'); process.exit(1); }
  const was = JSON.parse(readFileSync(KEEP, 'utf8'));
  must(await db.from('club_sponsor_deals').update({ contact_email: was.dealEmail }).eq('org_id', org.id).eq('id', DEAL_ID), 'restore the deal email');
  if (sponsor) must(await db.from('club_sponsors').update({ contact_email: was.sponsorEmail }).eq('org_id', org.id).eq('id', sponsor.id), 'restore the sponsor email');
  console.log('Restored the deal and sponsor emails.');
  process.exit(0);
}

const problems = [];
if (deal.state !== 'invoiced') problems.push(`The deal is "${deal.state}", not invoiced: there is no card button to press (a paid one needs the walk's own reset).`);
const settings = must(await db.from('club_sponsorship_settings').select('sponsor_contact_email').eq('org_id', org.id).maybeSingle(), 'sponsorship settings');
const site = must(await db.from('org_public_site_content').select('mailing_address').eq('org_id', org.id).maybeSingle(), 'the mailing address');
if (!site?.mailing_address?.trim()) problems.push('The club has no mailing address: no receipt can go (set one in the club’s sponsorship settings).');
if (!settings?.sponsor_contact_email?.trim()) problems.push('No Contact for sponsors is set: the receipt needs it or the club’s public contact email.');

if (!existsSync(KEEP)) {
  mkdirSync(new URL('../.probe/', import.meta.url), { recursive: true });
  writeFileSync(KEEP, JSON.stringify({ dealEmail: deal.contact_email, sponsorEmail: sponsor?.contact_email ?? null }, null, 2));
  console.log('Kept the old emails in .probe/sponsor-receipt-walk-originals.json');
}
must(await db.from('club_sponsor_deals').update({ contact_email: null }).eq('org_id', org.id).eq('id', DEAL_ID), 'clear the deal email');
if (sponsor) must(await db.from('club_sponsors').update({ contact_email: null }).eq('org_id', org.id).eq('id', sponsor.id), 'clear the sponsor email');
const expired = must(await db.from('online_payments').update({ status: 'expired', updated_at: new Date().toISOString() })
  .eq('org_id', org.id).eq('flow', 'sponsorship').eq('sponsor_deal_id', DEAL_ID).eq('status', 'open').select('id'), 'expire open card pages');
if (expired.length) console.log(`Expired ${expired.length} open card page(s) of the deal (close any Stripe tab left open).`);

const secret = payLinkSecret();
if (!secret) { console.error('PAY_LINK_SECRET is missing or under 32 characters in .env.local.'); process.exit(1); }
console.log(`\nThe sponsor's link (no email on it, ${deal.business_name}, $${Number(deal.total).toFixed(2)}):`);
console.log(sponsorDealUrl(ORIGIN, { orgSlug: ORG_SLUG, dealId: deal.id, version: Number(deal.link_version) }, secret));
if (problems.length) { console.log('\nStops:'); problems.forEach(p => console.log(`  - ${p}`)); process.exit(1); }
console.log('\nPut the emails back afterwards: node scripts/seed-sponsor-receipt-walk.mjs --restore');
