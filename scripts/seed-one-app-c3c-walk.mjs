/**
 * seed-one-app-c3c-walk.mjs  (DEV ONLY)
 *
 * The fixture for the walk of One app Session C3-C ("Today and Following tell the truth"): three fans whose Today is in a
 * state the standing logins are not in. All three sign in with the standard walk password.
 *
 *   · uat-visitor-h@uat-walk.local  follows "Walk Badgers": a 6:00 a.m. game every day for two weeks from the run, never
 *                                   scored, so from mid-morning today's game is over with no score and tomorrow's is next
 *   · uat-visitor-j@uat-walk.local  follows "Walk Cranes": one game, a Saturday five to six weeks out, nothing before it
 *   · uat-visitor-k@uat-walk.local  a parent: follows only the rep club's 15U AAA
 *
 * The tournament is "Walk Winter Cup" at UAT Test Org, not listed in Discover. Idempotent: a run replaces what the last one
 * made (the accounts are kept), so run it again when the two weeks are up.
 * Remove:  node --env-file=.env.local scripts/seed-one-app-c3c-walk.mjs --remove   (the tournament and the three accounts)
 * Run:     node --env-file=.env.local scripts/seed-one-app-c3c-walk.mjs
 */
import { createClient } from '@supabase/supabase-js';
import { ensureFixtureUser, findUserByEmail } from './lib/fixture-user.mjs';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('✗ Run it with --env-file=.env.local.'); process.exit(1); }
if (url.includes('qcttcboqysynwcdyghil')) { console.error('✗ Refusing to run: that is the PRODUCTION project.'); process.exit(1); }
const db = createClient(url, key, { auth: { persistSession: false } });
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

const SLUG = 'walk-winter-cup';
const PASSWORD = 'UATPassword2026!';
const FANS = { badgers: 'uat-visitor-h@uat-walk.local', cranes: 'uat-visitor-j@uat-walk.local', parent: 'uat-visitor-k@uat-walk.local' };
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date());
const plus = n => { const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d; };
const day = d => d.toISOString().slice(0, 10);

const org = ok(await db.from('organizations').select('id').eq('slug', 'uat-test-org').single());
const club = ok(await db.from('organizations').select('id').eq('slug', 'uat-rep-club').single());
const repTeam = ok(await db.from('rep_teams').select('id').eq('org_id', club.id).eq('slug', '15u-aaa').single());

const existing = {};
for (const [k, email] of Object.entries(FANS)) existing[k] = await findUserByEmail(db, email);

// What the last run made. The tournament's teams, division and games go with it.
const old = ok(await db.from('tournaments').select('id').eq('org_id', org.id).eq('slug', SLUG));
for (const t of old) {
  ok(await db.from('games').delete().eq('tournament_id', t.id));
  ok(await db.from('teams').delete().eq('tournament_id', t.id));
  ok(await db.from('divisions').delete().eq('tournament_id', t.id));
  ok(await db.from('tournaments').delete().eq('id', t.id));
}
for (const u of Object.values(existing)) if (u) ok(await db.from('fan_follows').delete().eq('user_id', u.id));
if (process.argv.includes('--remove')) {
  for (const u of Object.values(existing)) if (u) { const { error } = await db.auth.admin.deleteUser(u.id); if (error) throw error; }
  console.log('Removed.');
  process.exit(0);
}

const fan = {};
for (const [k, email] of Object.entries(FANS)) {
  fan[k] = (await ensureFixtureUser(db, { email, password: PASSWORD })).user.id;
}

// The first Saturday at least five weeks out: past the week AND past the first step of the look beyond it (four weeks).
let far = 35;
while (plus(far).getUTCDay() !== 6) far++;
const cup = ok(await db.from('tournaments').insert({
  org_id: org.id, name: 'Walk Winter Cup', slug: SLUG, year: plus(0).getUTCFullYear(), status: 'active', is_active: true,
  start_date: today, end_date: day(plus(far)), sport: 'softball', list_in_directory: false,
}).select('id').single());
const division = ok(await db.from('divisions').insert({ tournament_id: cup.id, name: 'U15', display_order: 1, schedule_visibility: 'published' }).select('id').single());
const teams = Object.fromEntries(ok(await db.from('teams').insert(
  ['Walk Badgers', 'Walk Otters', 'Walk Cranes'].map(name => ({ tournament_id: cup.id, division_id: division.id, name, status: 'accepted' })),
).select('id, name')).map(t => [t.name, t.id]));
const game = (home, away, date, time) => ({
  tournament_id: cup.id, division_id: division.id, home_team_id: teams[home], away_team_id: teams[away],
  game_date: date, game_time: time, duration_minutes: 60, status: 'scheduled', location: 'Walk Park, Field 1',
});
ok(await db.from('games').insert([
  ...Array.from({ length: 14 }, (_, i) => game('Walk Badgers', 'Walk Otters', day(plus(i)), '06:00')),
  game('Walk Cranes', 'Walk Otters', day(plus(far)), '10:00'),
]));
ok(await db.from('fan_follows').insert([
  { user_id: fan.badgers, entity_type: 'team', entity_id: teams['Walk Badgers'], source: 'manual' },
  { user_id: fan.cranes, entity_type: 'team', entity_id: teams['Walk Cranes'], source: 'manual' },
  { user_id: fan.parent, entity_type: 'rep_team', entity_id: repTeam.id, source: 'manual' },
]));
console.log(`Walk Winter Cup: Badgers daily at 6:00 a.m. from ${today} to ${day(plus(13))}; Cranes on ${day(plus(far))} at 10:00 a.m.`);
