/**
 * seed-generate-walk.mjs — the data the "Scheduling end to end · Stage 3 · Generate games asks the real questions" walk starts from.
 * DEV ONLY. Re-runnable: every run tears its own rows down first, then builds them again (owner 2026-11-28: "a seed step of
 * its own", so U9 Rookie keeps what the Stage 2 and dates-off walks use).
 *
 *   node --env-file=.env.local scripts/seed-generate-walk.mjs             # tear down, then build, then read back
 *   node --env-file=.env.local scripts/seed-generate-walk.mjs --teardown  # tear down only (the walk's "Clean up")
 *   node --env-file=.env.local scripts/seed-generate-walk.mjs --counts    # read back only
 *
 * Touches ONE club (UAT Rep Club, `uat-rep-club`) and only rows this script made or the walk made from them:
 *   - a venue "Generate Walk Park": Diamond 1 and Diamond 2;
 *   - a house-league permit through the product's own save (`org_permit_save`): Tuesdays and Thursdays 6:00 to 9:00 p.m. on
 *     both diamonds, Wednesdays 6:00 to 7:30 p.m. on Diamond 1, Jul 5 to Aug 29, 2027;
 *   - a FINAL, sent, house-league-only club schedule "Generate walk · house league" on it, 90-minute slots: Tuesdays are
 *     U12's game time (32 slots), Thursdays U10's (32), Wednesdays (8) not given to any division yet;
 *   - a house-league season "Generate walk league 2027" (teams published in each division):
 *       U12 — Hawks, Jays, Owls, Ravens, Wrens: five teams, no games (Generate games, an odd division);
 *       U10 — Bears, Elks, Lynx, Wolves: once through on the first three Thursdays, Elks vs Wolves postponed, Bears vs
 *             Wolves cancelled, and a plan of 6 games each (Generate the rest: a move, a make-up and new match-ups);
 *       U8  — Ants, Bees, Crickets: three draft games at a typed place, the first played (5 to 3), and two practices
 *             (Start over, and its scores line; after it, Generate games gives it Wednesday's time).
 * It never touches production (host guard below), never writes a password, never signs anyone in or out.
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
const VENUE = 'Generate Walk Park';
const MARK = '[generate walk fixture] Scheduling end to end Stage 3 walk (scripts/seed-generate-walk.mjs)';
const PERMIT = 'Generate walk · house league time';
const SCHEDULE = 'Generate walk · house league';
const SEASON_SLUG = 'generate-walk-league-2027';
const SEASON_NAME = 'Generate walk league 2027';

const die = (label, error) => { if (error) { console.error(`✗ ${label}: ${error.message ?? error}`); process.exit(1); } };
const ok = (m) => console.log(`  ✓ ${m}`);
async function one(label, q) { const { data, error } = await q; die(label, error); return data; }

const org = await one('the club', db.from('organizations').select('id, name').eq('slug', ORG_SLUG).single());
const ORG = org.id;

// ── Read back ───────────────────────────────────────────────────────────────────────────────────────
async function counts() {
  const out = {};
  // parts-ok: a dev walk-fixture read-back, by the fixture's own name and permit; it never lists schedules for a person.
  const sched = await one('schedule', db.from('club_schedules').select('id, state').eq('org_id', ORG).eq('name', SCHEDULE).maybeSingle());
  out.schedule = sched ? sched.state : null;
  if (sched) {
    const slots = await one('slots', db.from('club_schedule_slots').select('id').eq('schedule_id', sched.id).is('removed_at', null));
    out.slots = (slots ?? []).length;
    const uses = await one('uses', db.from('league_slot_uses').select('kind').in('slot_id', (slots ?? []).map(s => s.id)));
    out.uses = (uses ?? []).length;
  }
  const season = await one('season', db.from('league_seasons').select('id, status').eq('org_id', ORG).eq('slug', SEASON_SLUG).maybeSingle());
  out.season = season ? season.status : null;
  if (season) {
    const divs = await one('divisions', db.from('league_divisions').select('id, name, games_per_team, schedule_published_at').eq('season_id', season.id).order('sort_order'));
    for (const d of divs ?? []) {
      const games = await one(`${d.name} games`, db.from('league_games').select('status, home_score').eq('division_id', d.id));
      const practices = await one(`${d.name} practices`, db.from('league_practices').select('id').eq('division_id', d.id));
      const by = (games ?? []).reduce((m, g) => ({ ...m, [g.status]: (m[g.status] ?? 0) + 1 }), {});
      out[d.name] = `${(games ?? []).length} games ${JSON.stringify(by)}, ${(games ?? []).filter(g => g.home_score != null).length} scored, `
        + `${(practices ?? []).length} practices, plan ${d.games_per_team ?? '—'}, ${d.schedule_published_at ? 'published' : 'draft'}`;
    }
  }
  return out;
}

// ── Teardown (children first; the venue last) ─────────────────────────────────────────────────────────
async function teardown() {
  console.log('\n── Tear down ─────────────────────────────────────────────────────────');
  const season = await one('season', db.from('league_seasons').select('id').eq('org_id', ORG).eq('slug', SEASON_SLUG).maybeSingle());
  const venue = await one('venue', db.from('org_venues').select('id').eq('org_id', ORG).eq('name', VENUE).maybeSingle());
  const permits = await one('permits', db.from('org_permits').select('id').eq('org_id', ORG).eq('notes', MARK));
  const permitIds = (permits ?? []).map(p => p.id);
  // parts-ok: the two reads below only collect the fixture's own rows to remove them; a part the walk made is meant to go too.
  const named = await one('schedules by name', db.from('club_schedules').select('id').eq('org_id', ORG).like('name', 'Generate walk%'));
  const fromPermit = permitIds.length ? await one('schedules by permit', db.from('club_schedules').select('id').eq('org_id', ORG).in('started_from_permit_id', permitIds)) : [];
  const scheduleIds = [...new Set([...(named ?? []), ...(fromPermit ?? [])].map(s => s.id))];
  const slotIds = scheduleIds.length ? (await one('slots', db.from('club_schedule_slots').select('id').in('schedule_id', scheduleIds))).map(s => s.id) : [];
  if (season) {
    die('league practices', (await db.from('league_practices').delete().eq('season_id', season.id)).error);
    die('league games', (await db.from('league_games').delete().eq('season_id', season.id)).error);
    die('practice rules', (await db.from('league_practice_rules').delete().eq('season_id', season.id)).error);
    die('practice time', (await db.from('league_practice_time').delete().eq('season_id', season.id)).error);
  }
  for (let i = 0; i < slotIds.length; i += 200) {
    const chunk = slotIds.slice(i, i + 200);
    die('league slot uses', (await db.from('league_slot_uses').delete().in('slot_id', chunk)).error);
    die('coach events made from the slots', (await db.from('rep_team_events').delete().in('club_schedule_slot_id', chunk)).error);
  }
  if (season) die('season', (await db.from('league_seasons').delete().eq('id', season.id)).error);
  for (const id of scheduleIds) die(`schedule ${id}`, (await db.from('club_schedules').delete().eq('id', id)).error);
  ok(`${scheduleIds.length} schedule(s), ${slotIds.length} slot(s), the season and its games and practices removed`);
  if (venue) die('blocks', (await db.from('org_time_blocks').delete().eq('org_venue_id', venue.id)).error);
  for (const id of permitIds) die(`permit ${id}`, (await db.from('org_permits').delete().eq('id', id)).error);
  if (venue) {
    die('facilities', (await db.from('org_venue_facilities').delete().eq('org_venue_id', venue.id)).error);
    die('venue', (await db.from('org_venues').delete().eq('id', venue.id)).error);
  }
  ok(`${permitIds.length} permit(s) and ${venue ? 'the venue' : 'no venue'} removed`);
}

if (ARGS.has('--counts')) { console.log(JSON.stringify(await counts(), null, 2)); process.exit(0); }
await teardown();
if (ARGS.has('--teardown')) { console.log(JSON.stringify(await counts(), null, 2)); process.exit(0); }

// ── Build ───────────────────────────────────────────────────────────────────────────────────────────
console.log('\n── Build ─────────────────────────────────────────────────────────────');
// Mon Jul 5, 2027 (Apr 5 + 13 weeks). Eight weeks, to Sun Aug 29. Weekday 2 = Tuesday, 3 = Wednesday, 4 = Thursday.
const MON = '2027-07-05';
const LAST = addDays(MON, 7 * 8 - 1);
const weeks = (first) => Array.from({ length: 8 }, (_, i) => addDays(first, 7 * i));
const TUESDAYS = weeks(addDays(MON, 1)), WEDNESDAYS = weeks(addDays(MON, 2)), THURSDAYS = weeks(addDays(MON, 3));
const TIMES = [['18:00', '19:30'], ['19:30', '21:00']];

// 1. The venue and its two diamonds.
const venue = await one('venue', db.from('org_venues').insert({ org_id: ORG, name: VENUE, address: '1 Generate Way', notes: MARK, is_active: true }).select('id').single());
const facRows = await one('facilities', db.from('org_venue_facilities').insert(
  ['Diamond 1', 'Diamond 2'].map((name, i) => ({ org_id: ORG, org_venue_id: venue.id, name, facility_type: 'field', display_order: i, sections: 1 })),
).select('id, name'));
const F = Object.fromEntries(facRows.map(f => [f.name, f.id]));
ok(`venue "${VENUE}": ${facRows.map(f => f.name).join(', ')}`);

// 2. The permit, through the product's own save.
await one(PERMIT, db.rpc('org_permit_save', { p_org: ORG, p_permit: null, p_actor: null, p_data: {
  notes: MARK, name: PERMIT, issuerName: VENUE, heldFor: 'club', startsOn: MON, endsOn: LAST, cost: 1600, budgetLineId: null, datesOff: [],
  blocks: [
    { venueId: venue.id, facilityIds: [F['Diamond 1'], F['Diamond 2']], weekdays: [2, 4], startTime: '18:00', endTime: '21:00' },
    { venueId: venue.id, facilityIds: [F['Diamond 1']], weekdays: [3], startTime: '18:00', endTime: '19:30' },
  ],
} }));
const permit = await one('permit id', db.from('org_permits').select('id').eq('org_id', ORG).eq('name', PERMIT).eq('notes', MARK).single());
ok(`permit "${PERMIT}": Tue and Thu 6:00 to 9:00 p.m. on both diamonds, Wed 6:00 to 7:30 p.m. on Diamond 1`);

// 3. The season: three divisions, teams published.
const season = await one('season', db.from('league_seasons').insert({
  org_id: ORG, name: SEASON_NAME, slug: SEASON_SLUG, sport: 'baseball', status: 'registration_open',
  registration_fee: 0, season_start_date: MON, season_end_date: LAST,
}).select('id').single());
const published = new Date().toISOString();
const DIVS = [
  ['U12', ['Hawks', 'Jays', 'Owls', 'Ravens', 'Wrens'], null],
  ['U10', ['Bears', 'Elks', 'Lynx', 'Wolves'], 6],
  ['U8', ['Ants', 'Bees', 'Crickets'], null],
];
const division = {}, team = {};
for (const [i, [name, teams, plan]] of DIVS.entries()) {
  const d = await one(`division ${name}`, db.from('league_divisions').insert({
    season_id: season.id, name, capacity: 20, sort_order: i, teams_published_at: published, games_per_team: plan,
  }).select('id').single());
  division[name] = d.id;
  const rows = await one(`teams ${name}`, db.from('league_teams').insert(teams.map((t, j) => ({ season_id: season.id, division_id: d.id, name: t, sort_order: j }))).select('id, name'));
  for (const r of rows) team[r.name] = r.id;
}
ok(`season "${SEASON_NAME}": ${DIVS.map(([n, t]) => `${n} (${t.join(', ')})`).join('; ')}, teams published; U10's plan 6 games each`);

// 4. The club's house-league-only schedule: FINAL and sent (the shape Stage 2's and the same-time fixtures write).
const now = new Date().toISOString();
const sched = await one('schedule', db.from('club_schedules').insert({
  org_id: ORG, name: SCHEDULE, state: 'final', starts_on: MON, ends_on: LAST, started_from_permit_id: permit.id, sent_at: now, finalized_at: now,
  settings: {
    v: 2, prime: null, rules: { daysOff: [], sharing: [], windows: [], fieldsBy: [], maxPerDay: 1, maxPerWeek: null, noBackToBack: false, avoidBookings: true, avoidGameDays: true },
    split: { method: 'even', values: {} }, teamIds: ['house_league'], timeMode: 'same', slotMinutes: 90, teamsAtOnce: 1, changeoverMinutes: 0,
  },
}).select('id').single());
const blocks = await one('blocks', db.from('org_time_blocks').insert([
  { org_id: ORG, schedule_id: sched.id, org_venue_id: venue.id, from_permit_id: permit.id, weekdays: [2, 4], start_time: '18:00', end_time: '21:00', sort_order: 0 },
  { org_id: ORG, schedule_id: sched.id, org_venue_id: venue.id, from_permit_id: permit.id, weekdays: [3], start_time: '18:00', end_time: '19:30', sort_order: 1 },
]).select('id, weekdays'));
const evenings = blocks.find(b => b.weekdays.length === 2).id, wed = blocks.find(b => b.weekdays[0] === 3).id;
die('block fields', (await db.from('org_time_block_facilities').insert([
  { org_id: ORG, block_id: evenings, facility_id: F['Diamond 1'], section_mask: 0 },
  { org_id: ORG, block_id: evenings, facility_id: F['Diamond 2'], section_mask: 0 },
  { org_id: ORG, block_id: wed, facility_id: F['Diamond 1'], section_mask: 0 },
])).error);
const slot = (day, [from, to], block, facility, use) => ({
  org_id: ORG, schedule_id: sched.id, org_venue_id: venue.id, facility_id: facility, block_id: block,
  starts_at: torontoInstant(day, from), ends_at: torontoInstant(day, to), section_mask: 0, _use: use,
});
const slotRows = [
  ...TUESDAYS.flatMap(d => TIMES.flatMap(t => [slot(d, t, evenings, F['Diamond 1'], 'U12'), slot(d, t, evenings, F['Diamond 2'], 'U12')])),
  ...THURSDAYS.flatMap(d => TIMES.flatMap(t => [slot(d, t, evenings, F['Diamond 1'], 'U10'), slot(d, t, evenings, F['Diamond 2'], 'U10')])),
  ...WEDNESDAYS.map(d => slot(d, TIMES[0], wed, F['Diamond 1'], null)),
];
const made = await one('slots', db.from('club_schedule_slots').insert(slotRows.map(({ _use, ...r }) => r)).select('id, facility_id, starts_at, ends_at'));
// The insert answers in no promised order: pair each slot with its use by facility and start.
const keyOf = (facility, startsAt) => `${facility}|${Date.parse(startsAt)}`;
const useBy = new Map(slotRows.map(r => [keyOf(r.facility_id, r.starts_at), r._use]));
const slotAt = new Map(made.map(s => [keyOf(s.facility_id, s.starts_at), s]));
die('programs', (await db.from('club_schedule_slot_programs').insert(made.map(s => ({ org_id: ORG, slot_id: s.id, program: 'house_league' })))).error);
const given = made.filter(s => useBy.get(keyOf(s.facility_id, s.starts_at)));
die('uses', (await db.from('league_slot_uses').insert(given.map(s => ({
  org_id: ORG, slot_id: s.id, season_id: season.id, division_id: division[useBy.get(keyOf(s.facility_id, s.starts_at))], kind: 'games',
})))).error);
ok(`schedule "${SCHEDULE}" (final): ${made.length} slots; U12's game time Tuesdays (32), U10's Thursdays (32), Wednesdays (8) not given yet`);

// 5. U10: once through on the first three Thursdays at 6:00 p.m., one game a diamond; week 2's second game postponed (it keeps
//    its old date), week 3's first cancelled.
const u10 = [
  [0, 'Diamond 1', 'Bears', 'Elks', 'scheduled'], [0, 'Diamond 2', 'Lynx', 'Wolves', 'scheduled'],
  [1, 'Diamond 1', 'Bears', 'Lynx', 'scheduled'], [1, 'Diamond 2', 'Elks', 'Wolves', 'postponed'],
  [2, 'Diamond 1', 'Wolves', 'Bears', 'cancelled'], [2, 'Diamond 2', 'Lynx', 'Elks', 'scheduled'],
];
die('U10 games', (await db.from('league_games').insert(u10.map(([w, fac, home, away, status]) => {
  const s = slotAt.get(keyOf(F[fac], torontoInstant(THURSDAYS[w], '18:00')));
  return {
    org_id: ORG, season_id: season.id, division_id: division.U10, home_team_id: team[home], away_team_id: team[away],
    scheduled_at: s.starts_at, ends_at: s.ends_at, status, org_venue_id: venue.id, org_venue_facility_id: F[fac], section_mask: 0,
    location: `${VENUE}, ${fac}`, slot_use_id: s.id,
  };
}))).error);
ok('U10: 6 games on the first three Thursdays, Elks vs Wolves postponed, Wolves vs Bears cancelled');

// 6. U8: three games at a typed place on the first three Wednesdays at 7:30 p.m. (not on the club's time), the first played
//    5 to 3; and two practices.
const u8 = [[0, 'Ants', 'Bees', 'completed', 5, 3], [1, 'Bees', 'Crickets', 'scheduled', null, null], [2, 'Crickets', 'Ants', 'scheduled', null, null]];
die('U8 games', (await db.from('league_games').insert(u8.map(([w, home, away, status, hs, as]) => ({
  org_id: ORG, season_id: season.id, division_id: division.U8, home_team_id: team[home], away_team_id: team[away],
  scheduled_at: torontoInstant(WEDNESDAYS[w], '19:30'), ends_at: torontoInstant(WEDNESDAYS[w], '21:00'), status,
  home_score: hs, away_score: as, location: 'Generate Walk Park, the back field',
})))).error);
die('U8 practices', (await db.from('league_practices').insert(['Ants', 'Bees'].map(t => ({
  org_id: ORG, season_id: season.id, division_id: division.U8, team_id: team[t], status: 'scheduled',
  scheduled_at: torontoInstant(MON, '18:00'), ends_at: torontoInstant(MON, '19:00'), location: 'Generate Walk Park, the back field',
})))).error);
ok('U8: 3 games (Ants 5, Bees 3 played), 2 practices');

console.log('\n── Read back ─────────────────────────────────────────────────────────');
console.log(JSON.stringify(await counts(), null, 2));
