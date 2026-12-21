/**
 * Seed three SANDBOX logins on the DEV database: the owner's own accounts for day-to-day work, kept apart from every
 * UAT walk, fixture and layout sweep (owner request 2026-12-13).
 *
 * WHY THEY ARE SAFE TO USE FREELY. Each sits in its OWN space: nothing here is a member of uat-rep-club, uat-test-org or
 * any walk's organization, no walk or sweep signs in as them, and none of the walk fixtures reads them. The club is marked
 * [UAT_PROTECTED], so the dev "seed users" and "wipe" routes skip it (they act on every other organization).
 *
 *   sandbox-admin@sandbox.local   owner of "Sandbox Club" (/sandbox-club/admin), Club plan, no data in it
 *   sandbox-coach@sandbox.local   a FREE coach with their own empty team "Sandbox Free Team" (no club, no paid portal)
 *   sandbox-family@sandbox.local  a plain account: no organization, no team (a parent / fan)
 *
 * Password for all three: the house standard (UATPassword2026!), same as every fixture login.
 *
 *   node scripts/seed-sandbox-logins.mjs      # create or repair (idempotent; never resets a password that still works)
 *
 * ⚠ DEV ONLY. Hard-wired to the dev project ref; refuses any other host.
 */
import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { ensureFixtureUser } from './lib/fixture-user.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.join(here, '..', '.env.local'), quiet: true });

const DEV_PROJECT_REF = 'npgnrxaitgbtbtvvykto';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('✗ Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY.'); process.exit(1); }
const host = new URL(url).host;
console.log(`target Supabase host: ${host}`);
if (host !== `${DEV_PROJECT_REF}.supabase.co`) {
  console.error(`✗ Refusing to run: ${host} is not the DEV project (${DEV_PROJECT_REF}.supabase.co).`);
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false } });
const ok = (m) => console.log(`  ✓ ${m}`);
const die = (m, err) => { console.error(`✗ ${m}${err ? `: ${err.message ?? err}` : ''}`); process.exit(1); };

const PASSWORD = 'UATPassword2026!';
const ADMIN = { email: 'sandbox-admin@sandbox.local', first: 'Sandy', last: 'Adminson' };
const COACH = { email: 'sandbox-coach@sandbox.local', first: 'Corey', last: 'Coachman' };
const FAMILY = { email: 'sandbox-family@sandbox.local', first: 'Frankie', last: 'Famsworth' };
const ORG = { slug: 'sandbox-club', name: 'Sandbox Club' };
const TEAM_NAME = 'Sandbox Free Team';

const login = async ({ email, first, last }) => {
  const meta = { first_name: first, last_name: last, full_name: `${first} ${last}`, display_name: `${first} ${last}` };
  // resetPassword defaults to true in the helper, but it only resets when the password no longer signs in.
  const { user, created } = await ensureFixtureUser(db, { email, password: PASSWORD, userMetadata: meta });
  ok(`${created ? 'created' : 'found'} ${email}`);
  return user;
};

// ── 1. the club admin ────────────────────────────────────────────────────────
const admin = await login(ADMIN);
let { data: org, error: oErr } = await db.from('organizations').select('id, plan_id').eq('slug', ORG.slug).maybeSingle();
if (oErr) die('read organization', oErr);
if (!org) {
  const ins = await db.from('organizations').insert({
    name: ORG.name, slug: ORG.slug, plan_id: 'club', tournament_limit: 9999, subscription_status: 'active',
    is_public: false, enabled_addons: [], internal_notes: '[UAT_PROTECTED] Owner sandbox club: not part of any walk or sweep.',
  }).select('id, plan_id').single();
  if (ins.error) die('create organization', ins.error);
  org = ins.data;
  ok(`created organization ${ORG.slug} (Club plan)`);
} else ok(`organization ${ORG.slug} already present`);
const { data: mem, error: mErr } = await db.from('organization_members').select('id')
  .eq('organization_id', org.id).eq('user_id', admin.id).maybeSingle();
if (mErr) die('read membership', mErr);
if (!mem) {
  const ins = await db.from('organization_members').insert({
    organization_id: org.id, user_id: admin.id, role: 'owner', status: 'active', accepted_at: new Date().toISOString(),
  });
  if (ins.error) die('create owner membership', ins.error);
  ok(`linked ${ADMIN.email} as owner of ${ORG.slug}`);
} else ok('owner membership already present');

// ── 2. the free coach (own empty team, no club, no paid portal) ──────────────
const coach = await login(COACH);
const { data: tm, error: tErr } = await db.from('basic_coach_team_users').select('basic_coach_team_id, status').eq('user_id', coach.id);
if (tErr) die('read coach memberships', tErr);
if (!tm?.some(m => m.status === 'active')) {
  const now = new Date().toISOString();
  const { data: team, error } = await db.from('basic_coach_teams').insert({
    name: TEAM_NAME, normalized_name: TEAM_NAME.toLowerCase(), primary_coach_name: `${COACH.first} ${COACH.last}`,
    primary_coach_email: COACH.email, sport: 'Baseball', age_group: 'U13', source: 'coach_created',
    activated_features: ['roster', 'schedule', 'fees', 'announcements'], created_at: now, updated_at: now,
  }).select('id').single();
  if (error) die('create free team', error);
  const u = await db.from('basic_coach_team_users').insert({ basic_coach_team_id: team.id, user_id: coach.id, role: 'owner', status: 'active' });
  if (u.error) die('create coach membership', u.error);
  ok(`created free team "${TEAM_NAME}" with ${COACH.email} as owner`);
} else ok('free team already present');

// ── 3. the plain account ─────────────────────────────────────────────────────
await login(FAMILY);

console.log(`\n✓ Done. Password for all three: ${PASSWORD}`);
console.log(`  ${ADMIN.email}   → /${ORG.slug}/admin`);
console.log(`  ${COACH.email}  → the coaches portal (free)`);
console.log(`  ${FAMILY.email} → plain account`);
