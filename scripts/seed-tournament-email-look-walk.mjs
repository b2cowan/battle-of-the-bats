#!/usr/bin/env node
/**
 * PUBLIC TOURNAMENT PAGES · ASK 12 PART 3 — the three events the owner walk sends real emails from ("a tournament's emails
 * wear its page's look"). Dev only (refuses production). Additive and re-runnable; it touches only the three events it
 * names, never an organization's settings, a person or a password.
 *
 *   node --env-file=.env.local scripts/seed-tournament-email-look-walk.mjs seed
 *     One upcoming event (starts in 3 weeks, registration open, one U13 division) in each of:
 *       · UAT Rep Club (Club plan)        "Email Look Club Cup"     its own pink colours → the event's own band
 *       · UAT Test Org (Tournament Plus)  "Email Look Plus Classic" no colours           → the page's navy band
 *       · UAT Sponsors Free Org (free)    "Email Look Free Open"    no colours           → the plain card
 *     Each starts as the walk needs it: no contact member chosen (the owner, the dropdown's default), no older typed
 *     address, "Communication with coaches" and "Show on public site" on. Re-running puts those four back.
 *     The free org comes from `seed-tournament-sponsors-walk.mjs free`; run that first if it is missing.
 *   node --env-file=.env.local scripts/seed-tournament-email-look-walk.mjs remove
 *     Deletes the three events (and their teams and divisions). Nothing else.
 *
 * Logins (UATPassword2026!): uat-club-owner@uat-rep-club.local · uat-owner@uat-test-org.local ·
 * uat-sponsors-free-owner@uat-test-org.local
 */
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('✗ Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. Run with --env-file=.env.local'); process.exit(1); }
if (url.includes('qcttcboqysynwcdyghil')) { console.error('✗ Refusing to run: that is the PRODUCTION project.'); process.exit(1); }

const db = createClient(url, key, { auth: { persistSession: false } });
const die = (what, error) => { if (error) { console.error(`✗ ${what}: ${error.message}`); process.exit(1); } };
const one = async (what, q) => { const { data, error } = await q; die(what, error); return data; };
const command = process.argv[2];

// The org's day (Toronto), as the app's is.
const dayIn = n => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date(Date.now() + n * 86_400_000));
const start = dayIn(21);
const Y = Number(start.slice(0, 4));

const EVENTS = [
  { org: 'uat-rep-club', slug: 'email-look-club-cup', name: 'Email Look Club Cup', colours: { theme_primary: '#E0457B', theme_accent: '#FFD1E0' } },
  { org: 'uat-test-org', slug: 'email-look-plus-classic', name: 'Email Look Plus Classic', colours: { theme_primary: null, theme_accent: null } },
  { org: 'uat-sponsors-free', slug: 'email-look-free-open', name: 'Email Look Free Open', colours: { theme_primary: null, theme_accent: null } },
];
// What every event starts the walk with (the walk changes these itself).
const CONTACT = { default_contact_member_id: null, contact_email: null, contact_show_to_coaches: true, contact_show_on_public: true };

async function orgOf(slug) {
  const org = await one(`find ${slug}`, db.from('organizations').select('id, name, plan_id').eq('slug', slug).maybeSingle());
  if (!org) {
    console.error(`✗ ${slug} is missing.${slug === 'uat-sponsors-free' ? ' Run: node --env-file=.env.local scripts/seed-tournament-sponsors-walk.mjs free' : ''}`);
    process.exit(1);
  }
  return org;
}

if (command === 'seed') {
  for (const e of EVENTS) {
    const org = await orgOf(e.org);
    const row = {
      year: Y, name: `${e.name} ${Y}`, status: 'active', is_active: true, start_date: start, end_date: dayIn(22),
      sport: 'baseball', list_in_directory: false, theme_preset: null, ...e.colours, ...CONTACT,
    };
    let t = await one('find event', db.from('tournaments').select('id').eq('org_id', org.id).eq('slug', e.slug).maybeSingle());
    if (t) die(`reset ${e.slug}`, (await db.from('tournaments').update(row).eq('id', t.id)).error);
    else t = await one(`add ${e.slug}`, db.from('tournaments').insert({ org_id: org.id, slug: e.slug, settings: {}, ...row }).select('id').single());
    const div = await one('find division', db.from('divisions').select('id').eq('tournament_id', t.id).eq('name', 'U13').maybeSingle());
    if (!div) die('add division', (await db.from('divisions').insert({ tournament_id: t.id, name: 'U13', display_order: 0, capacity: 8 })).error);
    else die('open division', (await db.from('divisions').update({ is_closed: false }).eq('id', div.id)).error);
    console.log(`✓ ${org.name} (${org.plan_id}): "${e.name} ${Y}" → /${e.org}/${e.slug} · starts ${start} · U13 open · owner is the contact · coaches switch on`);
  }
  console.log('  Undo: node --env-file=.env.local scripts/seed-tournament-email-look-walk.mjs remove');
} else if (command === 'remove') {
  for (const e of EVENTS) {
    const org = await orgOf(e.org);
    const t = await one('find event', db.from('tournaments').select('id').eq('org_id', org.id).eq('slug', e.slug).maybeSingle());
    if (!t) continue;
    die(`teams of ${e.slug}`, (await db.from('teams').delete().eq('tournament_id', t.id)).error);
    die(`divisions of ${e.slug}`, (await db.from('divisions').delete().eq('tournament_id', t.id)).error);
    die(`remove ${e.slug}`, (await db.from('tournaments').delete().eq('id', t.id)).error);
    console.log(`✓ removed ${e.slug}`);
  }
} else {
  console.error('Usage: seed-tournament-email-look-walk.mjs seed | remove');
  process.exit(2);
}
