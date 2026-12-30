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
 *   Session 4B — "Stage 4 Walk Park", Diamond 1: a permit on Tuesdays and Thursdays, 6:00 to 9:00 p.m., Jan 12 to Mar 25, 2027,
 *   and a DRAFT schedule "Stage 4 walk practices" that gives 15U AA the Thursdays at 6:00 p.m. (built again on every run, so
 *   Finalize and send is always there to press). 15U AA has no time there until it is sent: Sam Whitford (uat-club-coach-15aa@)
 *   reads "hasn't given" on a Tuesday. The club's "who can book the club's time" switch is put back ON (told, the default).
 *   Any open asks for field time in the club are cleared.
 *   Session 4C — the walk league opens for sign-ups again at the moment of the run and closes Apr 30, 2027, so no email has followed it.
 *   Every OTHER open season is put as opened Dec 1, 2026, and one every-family email dated Dec 2 stands in the log for them (subject
 *   "Winter sign-ups are open (walk fixture)", a record only: nothing is sent), so the website volunteer's card names the walk league alone.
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
  // Session 4C: registration opened now, so nothing has told families yet; the club's other open seasons were told on Dec 2.
  die('opened now', (await db.from('league_seasons').update({
    registration_open_at: '2026-12-20T08:00:00Z', registration_close_at: '2027-04-30T23:59:00Z', registration_opened_at: new Date().toISOString(),
  }).eq('id', season.id)).error);
  // Birth years, so registration can be closed and reopened (the checklist Reopen meets).
  die('birth years', (await db.from('league_divisions').update({ born_from_year: 2017, born_to_year: 2018 }).eq('season_id', season.id).eq('name', 'U10')).error);
  die('others opened', (await db.from('league_seasons').update({ registration_opened_at: '2026-12-01T14:00:00Z' })
    .eq('org_id', orgId).eq('status', 'registration_open').neq('id', season.id)).error);
  const SUBJECT = 'Winter sign-ups are open (walk fixture)';
  const told = await one('fixture email', db.from('family_email_sends').select('id').eq('org_id', orgId).eq('subject', SUBJECT).limit(1));
  if (!told.length) {
    const sender = await one('sender', db.from('organization_members').select('user_id').eq('organization_id', orgId).eq('role', 'owner').order('invited_at').limit(1));
    die('insert fixture email', (await db.from('family_email_sends').insert({
      org_id: orgId, sent_by: sender[0].user_id, audience_kind: 'every', audience_label: 'Every family', subject: SUBJECT, body: 'A walk fixture: nothing was sent.',
      status: 'done', sent_at: '2026-12-02T14:00:00Z', family_count: 1, reached_count: 1,
    })).error);
  }
  ok('registration opened just now, closes Apr 30, 2027; the other open seasons were told on Dec 2');
  // parts-ok: only none vs some matters, and an added part has a sent parent.
  const blocks = await one('time blocks', db.from('club_schedules').select('id').eq('org_id', orgId).eq('league_season_id', season.id));
  if (blocks?.length) console.warn(`  ⚠ ${blocks.length} schedule(s) already hand this season time; a walk made them. Delete them for a clean "no time" start.`);
}

// ── Field time a team can ask for (Session 4B) ──────────────────────────────────────────────────────────────────────
head('Field time a team can ask for');
{
  const MARK = 'club-seats-stage4b';
  const PARK = 'Stage 4 Walk Park';
  const SCHEDULE = 'Stage 4 walk practices';
  const FROM = '2027-01-12', TO = '2027-03-25';
  die('the switch', (await db.from('organizations').update({ is_club_time_open: true }).eq('id', orgId)).error);

  let park = await one('park', db.from('org_venues').select('id').eq('org_id', orgId).eq('name', PARK).maybeSingle());
  if (!park) park = await one('add park', db.from('org_venues').insert({ org_id: orgId, name: PARK, address: '4 Walk Way', is_active: true }).select('id').single());
  let field = await one('diamond', db.from('org_venue_facilities').select('id').eq('org_venue_id', park.id).eq('name', 'Diamond 1').maybeSingle());
  if (!field) field = await one('add diamond', db.from('org_venue_facilities').insert({ org_id: orgId, org_venue_id: park.id, name: 'Diamond 1', facility_type: 'diamond' }).select('id').single());

  // The earlier run's rows: what a sent schedule put on the team's calendar, then the schedule, then the permit.
  die('clear practices', (await db.from('rep_team_events').delete().eq('org_id', orgId).eq('org_venue_id', park.id)).error);
  for (const s of await one('earlier schedules', db.from('club_schedules').select('id').eq('org_id', orgId).eq('name', SCHEDULE))) {
    die('clear blocks', (await db.from('org_time_blocks').delete().eq('org_id', orgId).eq('schedule_id', s.id)).error);
    die('clear schedule', (await db.from('club_schedules').delete().eq('id', s.id)).error);
  }
  die('clear permit', (await db.from('org_permits').delete().eq('org_id', orgId).eq('notes', MARK)).error);

  die('permit', (await db.rpc('org_permit_save', { p_org: orgId, p_permit: null, p_actor: null, p_data: {
    notes: MARK, name: 'Stage 4 walk permit', issuerName: 'Town of Milton', heldFor: 'club', startsOn: FROM, endsOn: TO, cost: null, budgetLineId: null,
    blocks: [{ venueId: park.id, facilityIds: [field.id], weekdays: [2, 4], startTime: '18:00', endTime: '21:00' }], datesOff: [],
  } })).error);
  const permit = await one('the permit', db.from('org_permits').select('id').eq('org_id', orgId).eq('notes', MARK).single());
  const team = await one('15U AA', db.from('rep_teams').select('id').eq('org_id', orgId).eq('name', '15U AA').single());
  const sched = await one('schedule', db.from('club_schedules').insert({
    org_id: orgId, name: SCHEDULE, starts_on: FROM, ends_on: TO, state: 'draft', started_from_permit_id: permit.id,
    settings: {
      v: 2, slotMinutes: 90, changeoverMinutes: 0, teamsAtOnce: 1, teamIds: [team.id], split: { method: 'even', values: {} }, timeMode: 'same', prime: null,
      rules: { windows: [], maxPerDay: null, maxPerWeek: null, avoidGameDays: true, avoidBookings: true, noBackToBack: false, daysOff: [], fieldsBy: [], sharing: [] },
    },
  }).select('id').single());
  const block = await one('block', db.from('org_time_blocks').insert({
    org_id: orgId, schedule_id: sched.id, org_venue_id: park.id, from_permit_id: permit.id, weekdays: [4], start_time: '18:00', end_time: '21:00', sort_order: 0,
  }).select('id').single());
  die('block diamond', (await db.from('org_time_block_facilities').insert({ org_id: orgId, block_id: block.id, facility_id: field.id })).error);
  // Every Thursday, 6:00 and 7:30 p.m. (Toronto is UTC−5 until Mar 14, UTC−4 after).
  const at = (day, clock) => new Date(`${day}T${clock}:00${day < '2027-03-14' ? '-05:00' : '-04:00'}`).toISOString();
  const thursdays = [];
  for (let d = new Date('2027-01-14T12:00:00Z'); d <= new Date(`${TO}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 7)) thursdays.push(d.toISOString().slice(0, 10));
  const slots = await one('slots', db.from('club_schedule_slots').insert(thursdays.flatMap(day => [['18:00', '19:30'], ['19:30', '21:00']].map(([a, b]) => ({
    org_id: orgId, schedule_id: sched.id, org_venue_id: park.id, facility_id: field.id, block_id: block.id, starts_at: at(day, a), ends_at: at(day, b),
  })))).select('id, starts_at'));
  const first = new Set(thursdays.map(d => Date.parse(at(d, '18:00'))));
  die('slot teams', (await db.from('club_schedule_slot_teams').insert(slots.filter(s => first.has(Date.parse(s.starts_at))).map(s => ({ org_id: orgId, slot_id: s.id, team_id: team.id })))).error);
  ok(`${PARK}, Diamond 1: the club holds Tuesdays and Thursdays, 6:00 to 9:00 p.m.; the draft "${SCHEDULE}" gives 15U AA ${thursdays.length} Thursdays`);

  const asks = await one('time asks', db.from('rep_team_time_asks').select('team_id').eq('org_id', orgId));
  if (asks.length) die('clear time asks', (await db.from('rep_team_time_asks').delete().eq('org_id', orgId)).error);
  die('clear time notices', (await db.from('notifications').delete().eq('org_id', orgId).eq('event_type', 'team_time_asked')).error);
  ok(`${asks.length} ask(s) for field time cleared, with their notices; the club's switch is on (told, not refused)`);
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
