#!/usr/bin/env node
/**
 * THE "TELL CONNECTED FAMILIES" WALK FIXTURE — Scheduling simplicity pass §6b (stage 4 follow-up, owner 2026-12-11).
 * Dev Supabase + Stripe TEST only (the walk fixtures' shared host refusal, `scripts/lib/billing-walk-fixture.mjs`).
 *
 * Team: 15U AAA on the Lakeshore Lynx club fixture (org `uat-rep-club`, head coach uat-club-coach-15aaa@uat-rep-club.local).
 * The drawing had to invent both of these in the browser; the walk needs them real:
 *
 *   setup     adds, on typed places (no club venue, so the club's time never asks or refuses a change):
 *               "Walk practice to put back"  the coach's OWN practice, already Cancelled, 5 days away, 6:00 to 7:30 p.m.
 *                                            (the Put it back steps)
 *               "Walk series"                a weekly run of 4 OWN practices the coach made, from 8 days away, 7:00 to
 *                                            8:30 p.m. (the which-practices choice, and the series edit)
 *             and on 15U AA (uat-club-coach-15aa@uat-rep-club.local), a team with no family connected yet:
 *               "Walk practice (no families)" an own practice 6 days away, 6:00 to 7:30 p.m. (the no-tick case; the
 *                                            closed-schedule case is the same team with its schedule set to staff only)
 *             Safe to run twice: it removes its own earlier rows first (ids in .probe/tell-families-walk-fixture.json, and
 *             the two names on this team as a fallback). Re-run setup after a walk to start clean.
 *   status    prints what is in place, the team's schedule visibility, and the connected families the walk reads the bell of.
 *   teardown  deletes exactly these rows.
 *
 *   node --env-file=.env.local scripts/seed-tell-families-walk-fixture.mjs setup | status | teardown
 */
import { createClient } from '@supabase/supabase-js';
import { existsSync, mkdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { refusal } from './lib/billing-walk-fixture.mjs';

const ORG_SLUG = 'uat-rep-club';
const TEAM_SLUG = '15u-aaa';
const CANCELLED_NAME = 'Walk practice to put back';
const SERIES_NAME = 'Walk series';
const NO_FAMILY_NAME = 'Walk practice (no families)';
const NO_FAMILY_TEAM_SLUG = '15u-aa';
const STATE_FILE = '.probe/tell-families-walk-fixture.json';
const ZONE = 'America/Toronto';
const DAY = 24 * 3600e3;

const [command] = process.argv.slice(2);
if (!['setup', 'status', 'teardown'].includes(command ?? '')) {
  console.error('Usage: node --env-file=.env.local scripts/seed-tell-families-walk-fixture.mjs setup | status | teardown');
  process.exit(2);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const refused = refusal({ stripeKey: process.env.STRIPE_SECRET_KEY, supabaseUrl: url });
if (refused) { console.error(refused); process.exit(2); }
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const ok = msg => console.log(`  ✓ ${msg}`);
const die = (what, error) => { if (error) { console.error(`  ✗ ${what}: ${error.message ?? error}`); process.exit(1); } };
const one = async (what, q) => { const { data, error } = await q; die(what, error); if (!data) die(what, 'not found'); return data; };

const org = await one('org', db.from('organizations').select('id').eq('slug', ORG_SLUG).single());
const team = await one('team', db.from('rep_teams').select('id, name, schedule_visibility').eq('org_id', org.id).eq('slug', TEAM_SLUG).single());
const year = await one('live season', db.from('rep_program_years').select('id, name').eq('team_id', team.id).eq('status', 'active').single());
const quiet = await one('15U AA', db.from('rep_teams').select('id, name, schedule_visibility').eq('org_id', org.id).eq('slug', NO_FAMILY_TEAM_SLUG).single());
const quietYear = await one('15U AA live season', db.from('rep_program_years').select('id').eq('team_id', quiet.id).eq('status', 'active').single());

/** The org's day (YYYY-MM-DD) for an instant, and a wall clock on a day as a UTC instant (the club's zone, DST included). */
const dayIn = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
function wallToUtc(day, hhmm) {
  const guess = Date.parse(`${day}T${hhmm}:00Z`);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(guess)).map(x => [x.type, x.value]));
  const seen = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
  return new Date(guess - (seen - guess)).toISOString();
}

const readState = () => (existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, 'utf8')) : { ids: [] });
const writeState = (s) => { mkdirSync('.probe', { recursive: true }); writeFileSync(STATE_FILE, JSON.stringify(s, null, 2)); };

async function clearOwn() {
  const { ids } = readState();
  // Children first (they point at the anchor), then everything else this fixture made.
  const { data: named, error } = await db.from('rep_team_events').select('id, recurrence_parent_id')
    .in('team_id', [team.id, quiet.id]).in('name', [CANCELLED_NAME, SERIES_NAME, NO_FAMILY_NAME]);
  die('find earlier rows', error);
  const all = [...new Set([...ids, ...(named ?? []).map(r => r.id)])];
  if (!all.length) return 0;
  const children = (named ?? []).filter(r => r.recurrence_parent_id).map(r => r.id);
  if (children.length) die('clear series dates', (await db.from('rep_team_events').delete().in('id', children)).error);
  die('clear earlier rows', (await db.from('rep_team_events').delete().in('id', all)).error);
  return all.length;
}

async function report() {
  const { data: rows, error } = await db.from('rep_team_events').select('name, starts_at, ends_at, status, recurrence_parent_id')
    .eq('team_id', team.id).in('name', [CANCELLED_NAME, SERIES_NAME]).order('starts_at');
  die('read rows', error);
  const clock = (iso) => new Date(iso).toLocaleString('en-CA', { timeZone: ZONE, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  console.log(`\n  ${team.name} · ${year.name} · schedule visibility: ${team.schedule_visibility ?? '(default)'}`);
  for (const r of rows ?? []) console.log(`    ${r.name.padEnd(26)} ${clock(r.starts_at)}  ${r.status}`);
  if (!rows?.length) console.log('    (none: run setup)');
  // The walk reads a connected family's bell. Verified links on this team's live roster (dev fixture accounts only).
  const { data: roster } = await db.from('rep_roster_players').select('child_id').eq('team_id', team.id).neq('status', 'callup');
  const childIds = [...new Set((roster ?? []).map(r => r.child_id).filter(Boolean))];
  const { data: links } = childIds.length
    ? await db.from('family_links').select('invited_email, user_id').in('child_id', childIds).eq('status', 'verified')
    : { data: [] };
  const emails = [...new Set((links ?? []).map(l => l.invited_email))];
  console.log(`  Verified family links reaching the team: ${emails.length}${emails.length ? ` (${emails.join(', ')})` : ' — the walk cannot read what a family was told'}`);
  console.log('  (The window\'s count is the team\'s connected families; coaches who follow the team are in the bell list too.)');
  // A parent has NO bell screen (only the coach and club-admin screens mount one), but every tell still writes a notice row for
  // each parent. The walk reads those rows here: "notices held" is what a parent's bell would say, so a step compares the number.
  const byEmail = new Map();
  for (const l of links ?? []) if (l.user_id) byEmail.set(l.invited_email, l.user_id);
  for (const [email, userId] of byEmail) {
    const { data: held, error: heldErr } = await db.from('notifications').select('title, created_at')
      .eq('user_id', userId).eq('org_id', org.id).eq('event_type', 'family_game_update').order('created_at', { ascending: false });
    die('read notices', heldErr);
    const last = held?.[0];
    console.log(`    ${email.padEnd(28)} notices held: ${held?.length ?? 0}${last ? `   (latest: "${last.title}")` : ''}`);
  }
  if (!byEmail.size) console.log('    (no linked parent has signed in yet, so no notices can be counted)');
  const { data: q } = await db.from('rep_team_events').select('starts_at, status').eq('team_id', quiet.id).eq('name', NO_FAMILY_NAME);
  console.log(`  ${quiet.name} · schedule visibility: ${quiet.schedule_visibility ?? '(default)'} · "${NO_FAMILY_NAME}": ${q?.length ? clock(q[0].starts_at) : 'none (run setup)'}\n`);
}

if (command === 'status') { await report(); process.exit(0); }

if (command === 'teardown') {
  const n = await clearOwn();
  ok(n ? `deleted ${n} fixture row(s)` : 'nothing to delete');
  if (existsSync(STATE_FILE)) unlinkSync(STATE_FILE);
  process.exit(0);
}

// setup
const cleared = await clearOwn();
if (cleared) ok(`removed ${cleared} earlier fixture row(s)`);
const base = {
  program_year_id: year.id, team_id: team.id, org_id: org.id, event_type: 'practice',
  location: 'Riverside Park', location_address: '25 Riverside Dr, Oakville, ON', field_number: null,
  place_id: null, org_venue_id: null, org_venue_facility_id: null, is_scrimmage: false,
};

const cancelledDay = dayIn(Date.now() + 5 * DAY);
const cancelled = await one('the cancelled practice', db.from('rep_team_events').insert({
  ...base, name: CANCELLED_NAME, status: 'cancelled', is_recurring: false,
  starts_at: wallToUtc(cancelledDay, '18:00'), ends_at: wallToUtc(cancelledDay, '19:30'),
}).select('id').single());
ok(`added "${CANCELLED_NAME}" on ${cancelledDay}, 6:00 to 7:30 p.m., Cancelled (Put it back steps)`);

const firstDay = dayIn(Date.now() + 8 * DAY);
const days = [0, 7, 14, 21].map(d => dayIn(Date.parse(`${firstDay}T12:00:00Z`) + d * DAY));
const anchorId = randomUUID();
const rule = { dayOfWeek: String(new Date(`${firstDay}T12:00:00Z`).getUTCDay()), startDate: days[0], endDate: days[3], startTime: '19:00', endTime: '20:30' };
const seriesRows = days.map((d, i) => ({
  ...base, ...(i === 0 ? { id: anchorId } : {}), name: SERIES_NAME, status: 'scheduled', is_recurring: true,
  recurrence_rule: rule, recurrence_parent_id: i === 0 ? null : anchorId,
  starts_at: wallToUtc(d, '19:00'), ends_at: wallToUtc(d, '20:30'),
}));
die('series anchor', (await db.from('rep_team_events').insert(seriesRows[0])).error);
const { data: kids, error: kidsErr } = await db.from('rep_team_events').insert(seriesRows.slice(1)).select('id');
die('series dates', kidsErr);
ok(`added "${SERIES_NAME}": ${days.join(', ')}, 7:00 to 8:30 p.m. (the which-practices choice and the series edit)`);

const quietDay = dayIn(Date.now() + 6 * DAY);
const quietRow = await one('the 15U AA practice', db.from('rep_team_events').insert({
  ...base, program_year_id: quietYear.id, team_id: quiet.id, name: NO_FAMILY_NAME, status: 'scheduled', is_recurring: false,
  starts_at: wallToUtc(quietDay, '18:00'), ends_at: wallToUtc(quietDay, '19:30'),
}).select('id').single());
ok(`added "${NO_FAMILY_NAME}" on ${quiet.name}, ${quietDay}, 6:00 to 7:30 p.m. (the no-tick case)`);

writeState({ ids: [cancelled.id, anchorId, ...(kids ?? []).map(k => k.id), quietRow.id] });
await report();
