/**
 * seed-club-seats-stage4.mjs — dev fixtures for Club seats Stage 4 (hand-offs): what the Stage 3 fixtures lack.
 *
 * ADDS to the standing `uat-rep-club` fixture (scripts/seed-club-fixture.mjs) and runs AFTER
 * scripts/seed-club-seats-stage3.mjs, which it never touches. Idempotent: every row is found first and put back as drawn, so
 * a re-run changes nothing harmful. It only sets a password on a NEW login of its own (ensureFixtureUser skips the reset when
 * the password already works; Terms are recorded there too) and never signs an existing user out.
 *
 *   node --env-file=.env.local scripts/seed-club-seats-stage3.mjs
 *   node --env-file=.env.local scripts/seed-club-seats-stage4.mjs
 *
 * What it adds, org `uat-rep-club` (all `UATPassword2026!`):
 *   uat-club-admin-nofamilies@uat-rep-club.local   Jordan Pike — an ADMIN with Families switched off (the wall's main case,
 *                                                  4A). Everything else Dana Kowalski (uat-club-admin@) opens.
 *   "Stage 4 walk league 2027"                      a house league season, registration OPEN, no field time given (no club
 *                                                  schedule, no own time) — for Ask for time (4B) and the tell-families
 *                                                  card (4C). One division, no sign-ups.
 *   The treasurer (uat-club-treasurer@, Avery Chen) holds no tournament control; the club's active tournament
 *   "UAT Rep Club Invitational 2026" is active, and any tournament page is the link they open (4A's tournament wall). Its access is put back to
 *   the role default (no override for module_tournaments or any control) so the wall shows.
 *   Any open asks for access in the club are cleared, so each walk starts with none.
 *
 * ⚠ DEV ONLY: refuses to run unless the Supabase URL is the DEV project (and always refuses the production one).
 */
import { createClient } from '@supabase/supabase-js';
import { ensureFixtureUser } from './lib/fixture-user.mjs';

const PROD_REF = 'qcttcboqysynwcdyghil';
const DEV_REF = 'npgnrxaitgbtbtvvykto';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('✗ Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. Run with --env-file=.env.local'); process.exit(1); }
if (url.includes(PROD_REF)) { console.error('✗ Refusing to run: that is the PRODUCTION project.'); process.exit(1); }
if (!url.includes(DEV_REF)) { console.error('✗ Refusing to run: the Supabase URL is not the known DEV project.'); process.exit(1); }

const db = createClient(url, key, { auth: { persistSession: false } });
const PASSWORD = 'UATPassword2026!';
const ORG_SLUG = 'uat-rep-club';
const nowIso = new Date().toISOString();

const die = (label, error) => { if (error) { console.error(`✗ ${label}: ${error.message}`); process.exit(1); } };
const ok = (m) => console.log(`  ✓ ${m}`);
const head = (m) => console.log(`\n── ${m} ${'─'.repeat(Math.max(0, 74 - m.length))}`);
async function one(label, q) { const { data, error } = await q; die(label, error); return data; }

const org = await one('org', db.from('organizations').select('id, name').eq('slug', ORG_SLUG).maybeSingle());
if (!org) { console.error(`✗ ${ORG_SLUG} does not exist on dev. Build it first: node --env-file=.env.local scripts/seed-club-fixture.mjs`); process.exit(1); }
const orgId = org.id;
head(`Club seats Stage 4 fixtures on ${org.name} (${orgId})`);

// ── An admin with Families switched off (Families is an explicit grant, never an admin default) ─────────────────────
head('An admin with Families switched off');
{
  const email = 'uat-club-admin-nofamilies@uat-rep-club.local';
  const name = 'Jordan Pike';
  const { user, created } = await ensureFixtureUser(db, { email, password: PASSWORD, userMetadata: { full_name: name } });
  const row = {
    role: 'admin', status: 'active', display_name: name, title: 'Vice-president', accepted_at: nowIso,
    capabilities: { module_families: false, module_rep_teams: true, module_accounting: true, module_public_site: true, module_house_league: true },
  };
  const member = await one('member', db.from('organization_members').select('id').eq('organization_id', orgId).eq('user_id', user.id).maybeSingle());
  if (!member) {
    die('insert member', (await db.from('organization_members').insert({
      organization_id: orgId, user_id: user.id, invited_at: nowIso, limited_to_levels: false, runs_rep_groups: false, ...row,
    })).error);
  } else {
    die('update member', (await db.from('organization_members').update(row).eq('id', member.id)).error);
  }
  ok(`${email} — admin "${name}", Families off${created ? ' [login created]' : ''}`);
}

// ── The treasurer holds no tournament control (the tournament wall) ─────────────────────────────────────────────────
head('The treasurer and a tournament by link');
{
  const tre = await one('treasurer', db.from('organization_members').select('id, user_id, capabilities').eq('organization_id', orgId).eq('role', 'treasurer'));
  const CONTROLS = ['module_tournaments', 'create_tournaments', 'manage_registrations', 'manage_schedule_structure', 'update_schedule', 'submit_scores',
    'check_in_teams', 'manage_contacts', 'post_announcements', 'post_rules', 'send_communications', 'seal_tournaments', 'manage_branding'];
  for (const t of tre) {
    const caps = { ...(t.capabilities ?? {}) };
    let changed = false;
    for (const c of CONTROLS) if (c in caps) { delete caps[c]; changed = true; }
    if (changed) die('treasurer caps', (await db.from('organization_members').update({ capabilities: Object.keys(caps).length ? caps : null }).eq('id', t.id)).error);
  }
  const tour = await one('tournament', db.from('tournaments').select('id, name, slug').eq('org_id', orgId).eq('slug', 'uat-rep-club-invitational-2026').maybeSingle());
  if (!tour) { console.error('✗ "UAT Rep Club Invitational 2026" is missing; rebuild the club fixture.'); process.exit(1); }
  ok(`treasurer access back to the role default (no tournament override) — ${tre.length} row(s)`);
  // Admin tournament pages choose the event by a remembered choice, not the address: any page of them is "a link".
  ok(`the links: /${ORG_SLUG}/admin/tournaments/schedule and /${ORG_SLUG}/admin/tournaments/dashboard (the club has ${tour.name} running)`);
}

// ── A house league season with registration open and no field time ─────────────────────────────────────────────────
head('A season with registration open and no field time');
{
  const SLUG = 'stage4-walk-league-2027';
  const NAME = 'Stage 4 walk league 2027';
  let season = await one('season', db.from('league_seasons').select('id').eq('org_id', orgId).eq('slug', SLUG).maybeSingle());
  if (!season) {
    season = await one('insert season', db.from('league_seasons').insert({
      org_id: orgId, name: NAME, slug: SLUG, sport: 'baseball', status: 'registration_open',
      registration_fee: 0, season_start_date: '2027-05-03', season_end_date: '2027-08-27',
    }).select('id').single());
    die('division', (await db.from('league_divisions').insert({ season_id: season.id, name: 'U10', capacity: 20, sort_order: 0 })).error);
    ok(`season "${NAME}" created (${season.id})`);
  } else {
    die('season status', (await db.from('league_seasons').update({ status: 'registration_open' }).eq('id', season.id)).error);
    ok(`season "${NAME}" already there (${season.id}) — registration left open`);
  }
  const blocks = await one('time blocks', db.from('club_schedules').select('id').eq('org_id', orgId).eq('league_season_id', season.id));
  if (blocks?.length) console.warn(`  ⚠ ${blocks.length} schedule(s) already hand this season time; a walk made them. Delete them for a clean "no time" start.`);
}

// ── No open asks: every walk starts with none ───────────────────────────────────────────────────────────────────────
head('Open asks for access');
{
  const rows = await one('asks', db.from('org_access_asks').select('asked_by').eq('org_id', orgId));
  if (rows.length) {
    die('clear asks', (await db.from('org_access_asks').delete().eq('org_id', orgId)).error);
    die('clear notices', (await db.from('notifications').delete().eq('org_id', orgId).in('event_type', ['access_asked', 'access_given'])).error);
  }
  ok(`${rows.length} ask(s) cleared, with their notices`);
}

head('Done');
