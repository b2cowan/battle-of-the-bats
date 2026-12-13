/**
 * seed-changes-to-send-walk.mjs: the data the "Scheduling simplicity pass · Stage 4d · House league practice changes wait in
 * Changes to send" walk starts from. DEV ONLY. Re-runnable: every run tears its own rows down first, then builds them again.
 *
 *   node --env-file=.env.local scripts/seed-changes-to-send-walk.mjs             # tear down, build, tell, read back
 *   node --env-file=.env.local scripts/seed-changes-to-send-walk.mjs --teardown  # tear down only (the walk's "Clean up")
 *   node --env-file=.env.local scripts/seed-changes-to-send-walk.mjs --counts    # read back only
 *
 * Touches ONE club (UAT Rep Club, `uat-rep-club`) and only its own season "Changes to send walk league" (slug below):
 *   - division "U11 Walk", teams Blues, Reds, Greens, teams published and the game schedule PUBLISHED;
 *   - a Venue library place "Walk Park" with Fields 1 to 4 (the product refuses a typed place for a league scheduler, so every
 *     game and practice here stands at a picked field, as a real club's do);
 *   - four games on the next four Saturdays at Walk Park, Field 1, so a game is ready to move;
 *   - practices: Blues Tuesdays 6:00 to 7:00 p.m. and Reds Thursdays 6:30 to 7:30 p.m. (a weekly run of 4
 *     each, from next week), Greens Wednesdays 5:30 to 6:30 p.m.;
 *   - one coach a team (fixture addresses, no sign-in), so the foot's "The 2 teams’ coaches get a copy." has someone to name;
 *   - families: Blues 3 children, Reds 3, Greens 2. The Patel household has a child on Blues AND one on Reds (one address),
 *     so Blues and Reds reach 5 households;
 *   - Blues and Reds TOLD their practice times through the product's own Tell press (the league admin signs in without a
 *     browser and presses it on the dev server, which must be running at http://localhost:3000). Greens' practices are added
 *     only after that press, so Greens has never been told and keeps the "Tell the families their practice times" reminder.
 * Dev's email transport sends nothing (a practice row counts as reached), so the families' addresses are fixture addresses.
 * It never touches production (host guard below) and never writes a password: the sign-in uses the standing fixture login's
 * password from UAT_PASSWORD, else the documented fixture default.
 */
import { createClient } from '@supabase/supabase-js';
import { torontoInstant, addDays } from './lib/prospect-demo-world.mjs';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DEV_REF = 'npgnrxaitgbtbtvvykto';
const PROD_REF = 'qcttcboqysynwcdyghil';
if (!url.includes(DEV_REF) || url.includes(PROD_REF) || !key) {
  console.error(`✗ Refusing to run: NEXT_PUBLIC_SUPABASE_URL must be the DEV project (${DEV_REF}) and the service key must be set. Run with --env-file=.env.local.`);
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const ARGS = new Set(process.argv.slice(2));

const ORG_SLUG = 'uat-rep-club';
const SEASON_SLUG = 'changes-to-send-walk-league';
const SEASON_NAME = 'Changes to send walk league';
const DIVISION = 'U11 Walk';
const VENUE = 'Walk Park';
const MARK = '[changes-to-send walk fixture] Scheduling simplicity pass Stage 4d walk (scripts/seed-changes-to-send-walk.mjs)';
const BASE = process.env.UAT_BASE_URL ?? 'http://localhost:3000';
const ADMIN = 'uat-club-league-admin@uat-rep-club.local';
const PASSWORD = process.env.UAT_PASSWORD ?? ['UAT', 'Password', '2026!'].join('');
const MAIL = (who) => `walk4d.${who}@uat-rep-club.local`;

const die = (label, error) => { if (error) { console.error(`✗ ${label}: ${error.message ?? error}`); process.exit(1); } };
const ok = (m) => console.log(`  ✓ ${m}`);
async function one(label, q) { const { data, error } = await q; die(label, error); return data; }

const org = await one('the club', db.from('organizations').select('id, slug').eq('slug', ORG_SLUG).single());
const ORG = org.id;

// ── Read back ───────────────────────────────────────────────────────────────────────────────────────
async function counts() {
  const season = await one('season', db.from('league_seasons').select('id').eq('org_id', ORG).eq('slug', SEASON_SLUG).maybeSingle());
  if (!season) return { season: null };
  const teams = await one('teams', db.from('league_teams').select('id, name').eq('season_id', season.id).order('sort_order'));
  const told = await one('told', db.from('league_team_practices_told').select('team_id, told_at').eq('season_id', season.id));
  const toldBy = new Map((told ?? []).map(t => [t.team_id, t.told_at]));
  const out = { season: SEASON_NAME };
  for (const t of teams ?? []) {
    const regs = await one(`${t.name} families`, db.from('league_registrations').select('guardian_email').eq('team_id', t.id).eq('status', 'active'));
    const practices = await one(`${t.name} practices`, db.from('league_practices').select('id').eq('team_id', t.id).neq('status', 'cancelled'));
    out[t.name] = `${(regs ?? []).length} children, ${new Set((regs ?? []).map(r => r.guardian_email)).size} households, `
      + `${(practices ?? []).length} practices, ${toldBy.has(t.id) ? 'TOLD' : 'never told'}`;
  }
  const games = await one('games', db.from('league_games').select('id').eq('season_id', season.id));
  const held = await one('held', db.from('league_game_changes').select('id').eq('season_id', season.id));
  const notices = await one('notices', db.from('league_season_notices').select('kind').eq('season_id', season.id));
  out.games = (games ?? []).length;
  out.heldGameChanges = (held ?? []).length;
  out.emailHistory = (notices ?? []).map(n => n.kind);
  return out;
}

// ── Teardown (the season cascades its teams, registrations, practices, games, told rows and notices) ──────
async function teardown() {
  console.log('\n── Tear down ─────────────────────────────────────────────────────────');
  const season = await one('season', db.from('league_seasons').select('id').eq('org_id', ORG).eq('slug', SEASON_SLUG).maybeSingle());
  if (!season) { await teardownVenue(); ok('nothing else to remove'); return; }
  for (const table of ['league_practice_emails', 'league_practice_tells', 'league_team_practices_told', 'league_schedule_emails',
    'league_game_changes', 'league_practices', 'league_team_coaches', 'league_games', 'league_registrations', 'league_season_notices']) {
    die(table, (await db.from(table).delete().eq('season_id', season.id)).error);
  }
  die('season', (await db.from('league_seasons').delete().eq('id', season.id)).error);
  ok('the walk season and everything in it removed');
  await teardownVenue();
}
// The walk's own venue, by its mark: a walk that left no season still leaves no venue behind.
async function teardownVenue() {
  const venue = await one('venue', db.from('org_venues').select('id').eq('org_id', ORG).eq('name', VENUE).eq('notes', MARK).maybeSingle());
  if (!venue) return;
  die('facilities', (await db.from('org_venue_facilities').delete().eq('org_venue_id', venue.id)).error);
  die('venue', (await db.from('org_venues').delete().eq('id', venue.id)).error);
  ok(`the walk venue "${VENUE}" removed`);
}

if (ARGS.has('--counts')) { console.log(JSON.stringify(await counts(), null, 2)); process.exit(0); }
await teardown();
if (ARGS.has('--teardown')) process.exit(0);

// ── Build ───────────────────────────────────────────────────────────────────────────────────────────
console.log('\n── Build ─────────────────────────────────────────────────────────────');
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
const nextMonday = addDays(today, ((8 - weekday) % 7) || 7);
const END = addDays(nextMonday, 7 * 6);
const weekly = (first, n = 4) => Array.from({ length: n }, (_, i) => addDays(first, 7 * i));

// A picked place: the venue and its four fields (nothing is booked on them, so no club time applies).
const venue = await one('venue', db.from('org_venues').insert({ org_id: ORG, name: VENUE, address: '1 Walk Way', notes: MARK, is_active: true }).select('id').single());
const facilityRows = await one('fields', db.from('org_venue_facilities').insert(
  [1, 2, 3, 4].map((n, i) => ({ org_id: ORG, org_venue_id: venue.id, name: `Field ${n}`, facility_type: 'field', display_order: i, sections: 1 })),
).select('id, name'));
const FIELD = Object.fromEntries(facilityRows.map(f => [f.name, f.id]));
const at = (field) => ({ org_venue_id: venue.id, org_venue_facility_id: FIELD[field], location: `${VENUE}, ${field}` });

const season = await one('season', db.from('league_seasons').insert({
  org_id: ORG, name: SEASON_NAME, slug: SEASON_SLUG, sport: 'baseball', status: 'registration_open',
  registration_fee: 0, season_start_date: nextMonday, season_end_date: END,
}).select('id').single());
const published = new Date().toISOString();
const division = await one('division', db.from('league_divisions').insert({
  season_id: season.id, name: DIVISION, capacity: 20, sort_order: 0, teams_published_at: published,
}).select('id').single());
const teamRows = await one('teams', db.from('league_teams').insert(['Blues', 'Reds', 'Greens'].map((name, i) => ({
  season_id: season.id, division_id: division.id, name, sort_order: i,
}))).select('id, name'));
const team = Object.fromEntries(teamRows.map(t => [t.name, t.id]));
die('coaches', (await db.from('league_team_coaches').insert([['Blues', 'Dana', 'Reyes'], ['Reds', 'Tom', 'Okafor'], ['Greens', 'Kai', 'Lund']].map(([t, first, last]) => ({
  org_id: ORG, season_id: season.id, team_id: team[t], name: `${first} ${last}`, first_name: first, last_name: last, email: MAIL(`coach.${t.toLowerCase()}`),
})))).error);
ok(`season "${SEASON_NAME}", division ${DIVISION}: Blues, Reds, Greens (teams published), a coach on each`);

// Families. [child first, child last, guardian first, team, household]
const KIDS = [
  ['Maya', 'Patel', 'Priya', 'Blues', 'patel'], ['Arjun', 'Patel', 'Priya', 'Reds', 'patel'],
  ['Leo', 'Brooks', 'Sam', 'Blues', 'brooks'], ['Ava', 'Nguyen', 'Linh', 'Blues', 'nguyen'],
  ['Noah', 'Kim', 'Grace', 'Reds', 'kim'], ['Ella', 'Silva', 'Marco', 'Reds', 'silva'],
  ['Owen', 'Hart', 'Jess', 'Greens', 'hart'], ['Zoe', 'Ford', 'Chris', 'Greens', 'ford'],
];
die('families', (await db.from('league_registrations').insert(KIDS.map(([first, last, gFirst, t, home]) => ({
  org_id: ORG, season_id: season.id, division_id: division.id, team_id: team[t], status: 'active', source: 'admin_manual',
  player_first_name: first, player_last_name: last, guardian_first_name: gFirst, guardian_last_name: last, guardian_email: MAIL(home),
  fee_amount: 0, accepted_at: published, team_locked_at: published, told_team_id: team[t], told_at: published,
})))).error);
ok('families: Blues 3, Reds 3, Greens 2; the Patels have Maya on Blues and Arjun on Reds (one address)');

// Games: the next four Saturdays at 10:00 a.m., a typed place.
const saturdays = weekly(addDays(nextMonday, 5));
const PAIRS = [['Blues', 'Reds'], ['Greens', 'Blues'], ['Reds', 'Greens'], ['Blues', 'Greens']];
die('games', (await db.from('league_games').insert(PAIRS.map(([home, away], i) => ({
  org_id: ORG, season_id: season.id, division_id: division.id, home_team_id: team[home], away_team_id: team[away],
  scheduled_at: torontoInstant(saturdays[i], '10:00'), ends_at: torontoInstant(saturdays[i], '11:30'), status: 'scheduled', ...at('Field 1'), section_mask: 0,
})))).error);
// Published only now, as the product's Publish does after the games exist: a game written into a published division is a
// change that waits (the trigger), so the walk would start with four "added" games waiting.
die('publish the schedule', (await db.from('league_divisions').update({ schedule_published_at: published }).eq('id', division.id)).error);
ok(`4 games on Saturdays from ${saturdays[0]} at 10:00 a.m., ${VENUE}, Field 1 (a picked place)`);

const series = (t, firstDay, from, to, where) => {
  const group = crypto.randomUUID();
  return weekly(firstDay).map(d => ({
    org_id: ORG, season_id: season.id, division_id: division.id, team_id: team[t], status: 'scheduled', recurrence_group_id: group,
    scheduled_at: torontoInstant(d, from), ends_at: torontoInstant(d, to), ...at(where),
  }));
};
die('Blues and Reds practices', (await db.from('league_practices').insert([
  ...series('Blues', addDays(nextMonday, 1), '18:00', '19:00', 'Field 2'),
  ...series('Reds', addDays(nextMonday, 3), '18:30', '19:30', 'Field 3'),
])).error);
ok('practices: Blues Tuesdays 6:00 to 7:00 p.m. (Field 2), Reds Thursdays 6:30 to 7:30 p.m. (Field 3), 4 weeks each');

// ── Tell Blues and Reds through the product's own press ──────────────────────────────────────────────
console.log('\n── Tell Blues and Reds (the league admin, on the dev server) ─────────');
const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: signIn, error: signInError } = await anon.auth.signInWithPassword({ email: ADMIN, password: PASSWORD });
die(`sign in as ${ADMIN}`, signInError);
const cookieName = `sb-${DEV_REF}-auth-token`;
const cookieValue = 'base64-' + Buffer.from(JSON.stringify(signIn.session)).toString('base64url');
const Cookie = cookieValue.length <= 3180 ? `${cookieName}=${cookieValue}`
  : Array.from({ length: Math.ceil(cookieValue.length / 3180) }, (_, i) => `${cookieName}.${i}=${cookieValue.slice(i * 3180, (i + 1) * 3180)}`).join('; ');
const api = `${BASE}/api/admin/house-league/seasons/${season.id}/practice-tell?orgSlug=${ORG_SLUG}`;
const headers = { Cookie, Origin: BASE, 'Content-Type': 'application/json' };
const readRes = await fetch(`${api}&divisionId=${division.id}`, { headers, signal: AbortSignal.timeout(120_000) });
const read = await readRes.json().catch(() => null);
if (!readRes.ok || !read) die('read the Tell step', `${readRes.status} ${JSON.stringify(read)}`);
if (read.tell.length !== 2) die('read the Tell step', `expected Blues and Reds to tell, got ${JSON.stringify(read.tell)}`);
const sendRes = await fetch(api, { method: 'POST', headers, body: JSON.stringify({ action: 'send', divisionId: division.id, saw: read.tell, families: read.households }), signal: AbortSignal.timeout(120_000) });
const sent = await sendRes.json().catch(() => null);
if (!sendRes.ok) die('press Tell', `${sendRes.status} ${JSON.stringify(sent)}`);
ok(`Tell pressed: ${read.households} households on Blues and Reds (${JSON.stringify(sent)})`);
await anon.auth.signOut().catch(() => {});

// Greens' practices only now, so Greens has never been told.
die('Greens practices', (await db.from('league_practices').insert(series('Greens', addDays(nextMonday, 2), '17:30', '18:30', 'Field 4'))).error);
ok('practices: Greens Wednesdays 5:30 to 6:30 p.m. (Field 4), 4 weeks, never told');

console.log('\n── Read back ─────────────────────────────────────────────────────────');
console.log(JSON.stringify(await counts(), null, 2));
