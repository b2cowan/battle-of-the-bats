/**
 * seed-a2-walk.mjs — the tournament the "Tournament follow-up A2 · a cancelled pool game counts as done" walk (§611) starts from.
 * DEV ONLY (refuses production). Re-runnable: every run deletes the event it made and builds it again from scratch.
 *
 *   node --env-file=.env.local scripts/seed-a2-walk.mjs             # tear down, then build
 *   node --env-file=.env.local scripts/seed-a2-walk.mjs --teardown  # tear down only (the walk's "Clean up")
 *
 * Touches ONE event in UAT Test Org (`uat-test-org`, Tournament Plus: alerts and the rain delay are on):
 *   "A2 Walk Classic <year>" (/uat-test-org/a2-walk-classic), today and tomorrow. Four divisions, four teams each. In each,
 *   five round-robin games are FINAL today and the sixth is still to play tomorrow at 9:00 a.m.; the semifinals read
 *   "Seed #1 v Seed #4" and "Seed #2 v Seed #3" with no teams, and the Final reads "Winner SF1 v Winner SF2".
 *   - U11 · published · the drawing's teams. Cancelling Halton Storm v Oakville Hawks seeds Burlington Bolts, Milton
 *     Thunder, Halton Storm, Oakville Hawks (Storm 3rd on run difference). Scored later, Hawks 8–1, it seeds Hawks 3rd.
 *   - U13 · published · the coin toss is its only tie-breaker. Cancelling or deleting Acton Owls v Georgetown Jays leaves
 *     the two tied at 2–0 with no game between them, so a coin toss is owed.
 *   - U9 · NOT published · the rain delay's division.
 *   - U8 · NOT published · rained out whole: its five games are CANCELLED, not final, so nothing was ever decided.
 * Diamonds: each division keeps to its own typed place ("A2 Walk Park · Diamond 1–4"), so no write is refused.
 */
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('✗ Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. Run with --env-file=.env.local'); process.exit(1); }
if (url.includes('qcttcboqysynwcdyghil')) { console.error('✗ Refusing to run: that is the PRODUCTION project.'); process.exit(1); }

const db = createClient(url, key, { auth: { persistSession: false } });
const die = (what, error) => { if (error) { console.error(`✗ ${what}: ${error.message}`); process.exit(1); } };
const one = async (what, q) => { const { data, error } = await q; die(what, error); return data; };

const ORG = 'uat-test-org';
const SLUG = 'a2-walk-classic';
const dayIn = n => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date(Date.now() + n * 86_400_000));
const D1 = dayIn(0), D2 = dayIn(1);
const Y = Number(D1.slice(0, 4));

// Each division: its teams (a–d), five final games [away, home, awayScore, homeScore], and the last game [away, home].
const DIVISIONS = [
  {
    name: 'U11', published: true, playoffConfig: null, diamond: 1,
    teams: { a: 'Burlington Bolts', b: 'Milton Thunder', c: 'Halton Storm', d: 'Oakville Hawks' },
    // Bolts 3–0, Thunder 2–1, Storm 0–2 (run difference −5), Hawks 0–2 (−13).
    played: [['a', 'd', 7, 2], ['b', 'c', 5, 4], ['a', 'b', 8, 6], ['a', 'c', 6, 2], ['b', 'd', 9, 1]],
    last: ['c', 'd'],
  },
  {
    name: 'U13', published: true, playoffConfig: { tieBreakers: ['coin'] }, diamond: 2,
    teams: { a: 'Acton Owls', b: 'Georgetown Jays', c: 'Campbellville Rays', d: 'Guelph Royals' },
    // Owls 2–0, Jays 2–0 (never met), Rays 1–2, Royals 0–3.
    played: [['a', 'c', 6, 3], ['a', 'd', 7, 1], ['b', 'c', 5, 2], ['b', 'd', 8, 4], ['c', 'd', 4, 3]],
    last: ['a', 'b'],
  },
  {
    name: 'U9', published: false, playoffConfig: null, diamond: 3,
    teams: { a: 'Erin Eagles', b: 'Caledon Cubs', c: 'Bolton Bears', d: 'Orangeville Otters' },
    played: [['a', 'd', 9, 2], ['b', 'c', 6, 5], ['a', 'b', 7, 4], ['a', 'c', 5, 1], ['b', 'd', 8, 3]],
    last: ['c', 'd'],
  },
  {
    name: 'U8', published: false, playoffConfig: null, diamond: 4, rainedOut: true,
    teams: { a: 'Mono Mustangs', b: 'Alton Arrows', c: 'Inglewood Ibis', d: 'Belfountain Bats' },
    played: [['a', 'd', 0, 0], ['b', 'c', 0, 0], ['a', 'b', 0, 0], ['a', 'c', 0, 0], ['b', 'd', 0, 0]],
    last: ['c', 'd'],
  },
];
const D1_TIMES = ['09:00:00', '10:45:00', '12:30:00', '14:15:00', '16:00:00'];

async function teardown(orgId) {
  const t = await one('find event', db.from('tournaments').select('id').eq('org_id', orgId).eq('slug', SLUG).maybeSingle());
  if (!t) return;
  die('games', (await db.from('games').delete().eq('tournament_id', t.id)).error);
  die('teams', (await db.from('teams').delete().eq('tournament_id', t.id)).error);
  die('divisions', (await db.from('divisions').delete().eq('tournament_id', t.id)).error);
  die('event', (await db.from('tournaments').delete().eq('id', t.id)).error);
  console.log('✓ removed the A2 walk event');
}

const org = await one('find org', db.from('organizations').select('id, name, plan_id').eq('slug', ORG).maybeSingle());
if (!org) { console.error(`✗ ${ORG} is missing`); process.exit(1); }
await teardown(org.id);
if (process.argv.includes('--teardown')) process.exit(0);

const t = await one('add event', db.from('tournaments').insert({
  org_id: org.id, slug: SLUG, year: Y, name: `A2 Walk Classic ${Y}`, status: 'active', is_active: true,
  start_date: D1, end_date: D2, sport: 'baseball', list_in_directory: false, settings: {},
}).select('id').single());

for (const [i, d] of DIVISIONS.entries()) {
  const div = await one(`add ${d.name}`, db.from('divisions').insert({
    tournament_id: t.id, name: d.name, display_order: i, capacity: 4,
    schedule_visibility: d.published ? 'published' : 'unpublished', playoff_config: d.playoffConfig,
  }).select('id').single());
  const teams = await one(`teams of ${d.name}`, db.from('teams').insert(
    Object.values(d.teams).map(name => ({ tournament_id: t.id, division_id: div.id, name, status: 'accepted' })),
  ).select('id, name'));
  const id = k => teams.find(x => x.name === d.teams[k]).id;
  const where = `A2 Walk Park · Diamond ${d.diamond}`;
  // A multi-row insert sends every key for every row: the NOT NULL flags are set on all of them.
  const base = { tournament_id: t.id, division_id: div.id, duration_minutes: 90, location: where, is_playoff: false, generator_locked: false };
  const rows = [
    ...d.played.map(([away, home, as, hs], n) => ({
      ...base, away_team_id: id(away), home_team_id: id(home), game_date: D1, game_time: D1_TIMES[n],
      ...(d.rainedOut ? { status: 'cancelled' } : { status: 'completed', away_score: as, home_score: hs }),
    })),
    { ...base, away_team_id: id(d.last[0]), home_team_id: id(d.last[1]), game_date: D2, game_time: '09:00:00', status: 'scheduled' },
    { ...base, is_playoff: true, bracket_code: 'SF1', away_placeholder: 'Seed #1', home_placeholder: 'Seed #4', game_date: D2, game_time: '12:00:00', status: 'scheduled' },
    { ...base, is_playoff: true, bracket_code: 'SF2', away_placeholder: 'Seed #2', home_placeholder: 'Seed #3', game_date: D2, game_time: '13:45:00', status: 'scheduled' },
    { ...base, is_playoff: true, bracket_code: 'FIN', away_placeholder: 'Winner SF1', home_placeholder: 'Winner SF2', game_date: D2, game_time: '16:00:00', status: 'scheduled' },
  ];
  die(`games of ${d.name}`, (await db.from('games').insert(rows)).error);
  console.log(`✓ ${d.name} · ${d.published ? 'published' : 'not published'} · last game ${d.teams[d.last[0]]} vs ${d.teams[d.last[1]]}, ${D2} 9:00 a.m.`);
}
console.log(`✓ ${org.name} (${org.plan_id}): "A2 Walk Classic ${Y}" · ${D1} to ${D2} · /${ORG}/admin/tournaments/schedule (pick the event)`);
console.log('  Clean up: node --env-file=.env.local scripts/seed-a2-walk.mjs --teardown');
