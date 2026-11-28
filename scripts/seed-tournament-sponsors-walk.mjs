#!/usr/bin/env node
/**
 * PUBLIC TOURNAMENT PAGES · SPONSORS PART 4 — the two shapes the owner walk needs that the Part 1 and Part 3 fixtures
 * don't carry. Dev only (refuses production). Additive and re-runnable; it touches only what it names.
 *
 *   node --env-file=.env.local scripts/seed-tournament-sponsors-walk.mjs fill
 *     UAT Rep Club's `UAT Rep Club Invitational {year}` gets typed "Walk Sponsor N" businesses until exactly 20 sponsors
 *     show on it (its strip's limit, §7a ruling 6), so the walk's next add is the 21st. Run the Part 1 fixture first
 *     (`seed-club-fixture.mjs --tournament-sponsors`).
 *   node --env-file=.env.local scripts/seed-tournament-sponsors-walk.mjs unfill
 *     Removes every "Walk Sponsor N" business (their places go with them). Nothing else.
 *   node --env-file=.env.local scripts/seed-tournament-sponsors-walk.mjs free
 *     A FREE (Tournament plan) organization, "UAT Sponsors Free Org" (`uat-sponsors-free`), with one tournament, for the
 *     section's lock line (§7a ruling 4). Owner: uat-sponsors-free-owner@uat-test-org.local / UATPassword2026!
 */
import { createClient } from '@supabase/supabase-js';
import { ensureFixtureUser } from './lib/fixture-user.mjs';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('✗ Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. Run with --env-file=.env.local'); process.exit(1); }
if (url.includes('qcttcboqysynwcdyghil')) { console.error('✗ Refusing to run: that is the PRODUCTION project.'); process.exit(1); }

const db = createClient(url, key, { auth: { persistSession: false } });
const die = (what, error) => { if (error) { console.error(`✗ ${what}: ${error.message}`); process.exit(1); } };
const one = async (what, q) => { const { data, error } = await q; die(what, error); return data; };
const PASSWORD = 'UATPassword2026!';
const STRIP_MAX = 20;
const FILLER = /^Walk Sponsor \d+$/;
const command = process.argv[2];

// The org's day (Toronto), as the app's last day is.
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date());
const Y = Number(today.slice(0, 4));

async function repClub() {
  const org = await one('find UAT Rep Club', db.from('organizations').select('id').eq('slug', 'uat-rep-club').single());
  const tourn = await one('find the Invitational', db.from('tournaments').select('id, name').eq('org_id', org.id).eq('slug', `uat-rep-club-invitational-${Y}`).single());
  return { org, tourn };
}

async function fillers(orgId) {
  const all = await one('the list', db.from('club_sponsors').select('id, name').eq('org_id', orgId));
  return all.filter(s => FILLER.test(s.name));
}

if (command === 'fill') {
  const { org, tourn } = await repClub();
  const places = await one('its places', db.from('club_sponsor_places').select('sponsor_id, ends_on').eq('org_id', org.id).eq('kind', 'tournament').eq('target_id', tourn.id));
  const showing = new Set(places.filter(p => !p.ends_on || p.ends_on >= today).map(p => p.sponsor_id));
  if (showing.size >= STRIP_MAX) { console.log(`✓ ${tourn.name} already shows ${showing.size}: nothing added`); process.exit(0); }
  const last = await one('last position', db.from('club_sponsors').select('position').eq('org_id', org.id).order('position', { ascending: false }).limit(1).maybeSingle());
  let position = last?.position ?? 0;
  const taken = new Set((await fillers(org.id)).map(s => s.name));
  let n = 0;
  for (let i = 1; showing.size < STRIP_MAX; i++) {
    const name = `Walk Sponsor ${i}`;
    if (taken.has(name)) continue;
    const sp = await one(`add ${name}`, db.from('club_sponsors').insert({ org_id: org.id, name, link: null, logo_url: null, position: ++position }).select('id').single());
    die(`place ${name}`, (await db.from('club_sponsor_places').insert({ org_id: org.id, sponsor_id: sp.id, kind: 'tournament', target_id: tourn.id, ends_on: null, source: 'typed' })).error);
    showing.add(sp.id);
    n++;
  }
  console.log(`✓ ${tourn.name}: added ${n} "Walk Sponsor" businesses; ${showing.size} now show (the limit). The next add is the 21st.`);
  console.log('  Undo: node --env-file=.env.local scripts/seed-tournament-sponsors-walk.mjs unfill');
} else if (command === 'unfill') {
  const { org } = await repClub();
  const rows = await fillers(org.id);
  if (rows.length) die('remove the fillers', (await db.from('club_sponsors').delete().eq('org_id', org.id).in('id', rows.map(s => s.id))).error);
  console.log(`✓ removed ${rows.length} "Walk Sponsor" businesses`);
} else if (command === 'free') {
  const SLUG = 'uat-sponsors-free';
  const EMAIL = 'uat-sponsors-free-owner@uat-test-org.local';
  const { user } = await ensureFixtureUser(db, { email: EMAIL, password: PASSWORD, userMetadata: { full_name: 'Free Plan Owner' } });
  let org = await one('find org', db.from('organizations').select('id').eq('slug', SLUG).maybeSingle());
  if (!org) {
    org = await one('add org', db.from('organizations').insert({
      name: 'UAT Sponsors Free Org', slug: SLUG, plan_id: 'tournament', subscription_status: 'active', account_kind: 'organization',
      is_public: false, is_discoverable: false, theme_preset: 'platform', tournament_limit: 1, onboarding_completed_at: new Date().toISOString(),
    }).select('id').single());
  } else {
    die('keep it free', (await db.from('organizations').update({ plan_id: 'tournament', subscription_status: 'active' }).eq('id', org.id)).error);
  }
  const member = await one('owner seat', db.from('organization_members').select('id').eq('organization_id', org.id).eq('user_id', user.id).maybeSingle());
  if (!member) {
    const now = new Date().toISOString();
    die('owner', (await db.from('organization_members').insert({
      organization_id: org.id, user_id: user.id, role: 'owner', status: 'active', display_name: 'Free Plan Owner', invited_at: now, accepted_at: now,
    })).error);
  }
  const slug = 'free-spring-cup';
  const t = await one('find tournament', db.from('tournaments').select('id').eq('org_id', org.id).eq('slug', slug).maybeSingle());
  if (!t) {
    die('add tournament', (await db.from('tournaments').insert({
      org_id: org.id, year: Y + 1, name: `Free Spring Cup ${Y + 1}`, slug, status: 'active', is_active: true,
      start_date: `${Y + 1}-05-15`, end_date: `${Y + 1}-05-17`, sport: 'baseball', list_in_directory: false, settings: {},
    })).error);
  }
  console.log(`✓ ${SLUG} on the free Tournament plan, with "Free Spring Cup ${Y + 1}"`);
  console.log(`  Sign in as ${EMAIL} / ${PASSWORD} → /${SLUG}/admin/tournaments/branding`);
} else {
  console.error('Usage: seed-tournament-sponsors-walk.mjs fill | unfill | free');
  process.exit(2);
}
