/**
 * seed-one-app-c7a-walk.mjs  (DEV ONLY)
 *
 * A club of its own for One app C7-A ("the save tells the truth"): two volunteers scoring the same games and working the same
 * gate, and a finished tournament one of them is still assigned to. Its own club because `uat-plus-org` is shared by the layout
 * sweep, and a finished event shows on Field scores only to a volunteer ASSIGNED to it, which would limit the shared login.
 *
 *   UAT Signal Club · uat-signal-club · Tournament Plus
 *     signal-owner@uat-signal.local    the organizer
 *     signal-vol1@uat-signal.local     volunteer, both events (score and gate)
 *     signal-vol2@uat-signal.local     volunteer, the live event only
 *   UAT Signal Cup     · active for a week, scores reviewed · 8 teams, 6 games today, a semifinal feeding a final
 *   UAT Signal Finished · completed · 2 games today: one final, one never scored
 *
 * Password for all three: UATPassword2026! Nothing here can reach a real person: every address is `.local` or `example.test`.
 * Every run starts both events again on TODAY's date (Toronto), or on `--day=2026-12-31`. `--remove` deletes the club and its logins.
 * Run:  node --env-file=.env.local scripts/seed-one-app-c7a-walk.mjs [--day=YYYY-MM-DD] [--remove]
 */
import { createClient } from '@supabase/supabase-js';
import { ensureFixtureUser, findUserByEmail } from './lib/fixture-user.mjs';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('✗ Run it with --env-file=.env.local.'); process.exit(1); }
if (!url.includes('npgnrxaitgbtbtvvykto')) { console.error('✗ Refusing to run: that is not the DEV project.'); process.exit(1); }
const db = createClient(url, key, { auth: { persistSession: false } });
const ok = async q => { const { data, error } = await q; if (error) throw new Error(error.message); return data; };

const SLUG = 'uat-signal-club';
const PASSWORD = 'UATPassword2026!';
const PEOPLE = [['signal-owner', 'owner', 'Sam Organizer'], ['signal-vol1', 'official', 'Robin Scorer'], ['signal-vol2', 'official', 'Jo Gate']];
const mail = who => `${who}@uat-signal.local`;

let org = await ok(db.from('organizations').select('id').eq('slug', SLUG).maybeSingle());
if (org) await ok(db.from('tournaments').delete().eq('org_id', org.id));
if (process.argv.includes('--remove')) {
  if (org) {
    await ok(db.from('organization_members').delete().eq('organization_id', org.id));
    await ok(db.from('organizations').delete().eq('id', org.id));
  }
  for (const [who] of PEOPLE) { const u = await findUserByEmail(db, mail(who)); if (u) await db.auth.admin.deleteUser(u.id); }
  console.log('Removed.');
  process.exit(0);
}
org ??= await ok(db.from('organizations').insert({
  name: 'UAT Signal Club', slug: SLUG, plan_id: 'tournament_plus', subscription_status: 'active', is_test_organization: true,
  is_discoverable: false, internal_notes: 'One app C7-A walk (scripts/seed-one-app-c7a-walk.mjs). Safe to remove after the walk.',
}).select('id').single());

const member = {};
for (const [who, role, name] of PEOPLE) {
  const { user } = await ensureFixtureUser(db, { email: mail(who), password: PASSWORD, userMetadata: { full_name: name } });
  const had = await ok(db.from('organization_members').select('id').eq('organization_id', org.id).eq('user_id', user.id).maybeSingle());
  member[who] = had?.id ?? (await ok(db.from('organization_members').insert({
    organization_id: org.id, user_id: user.id, role, status: 'active', accepted_at: new Date().toISOString(),
  }).select('id').single())).id;
}

const asked = process.argv.find(a => a.startsWith('--day='))?.slice(6);
if (asked && !/^\d{4}-\d{2}-\d{2}$/.test(asked)) { console.error('✗ --day takes a date like 2026-12-31.'); process.exit(1); }
const day = asked ?? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const next = new Date(`${day}T12:00:00Z`); next.setUTCDate(next.getUTCDate() + 7);

async function event(name, slug, fields) {
  const t = await ok(db.from('tournaments').insert({
    org_id: org.id, name, slug, year: Number(day.slice(0, 4)), start_date: day, end_date: next.toISOString().slice(0, 10),
    contact_email: mail('signal-owner'), is_active: false, total_fee_amount: 475, settings: {}, ...fields,
  }).select('id').single());
  const d = await ok(db.from('divisions').insert({ tournament_id: t.id, name: 'U11', display_order: 1, schedule_visibility: 'published' }).select('id').single());
  return { t: t.id, d: d.id };
}
const teamsIn = async (e, names) => {
  const rows = await ok(db.from('teams').insert(names.map(name => ({
    tournament_id: e.t, division_id: e.d, name, coach: 'Test Coach', email: `${name.toLowerCase().replace(/\W+/g, '-')}@example.test`,
    status: 'accepted', payment_status: 'pending', total_paid: 0,
  }))).select('id, name'));
  return Object.fromEntries(rows.map(r => [r.name, r.id]));
};
const game = (e, at, home, away, more = {}) => ({
  tournament_id: e.t, division_id: e.d, game_date: day, game_time: at, location: 'Rink 1', is_playoff: false, bracket_code: null, home_placeholder: null, home_score: null, away_score: null, home_team_id: home ?? null, away_team_id: away ?? null, status: 'scheduled', ...more,
});

const cup = await event('UAT Signal Cup', 'uat-signal-cup', { status: 'active', require_score_finalization: true });
const T = await teamsIn(cup, ['Freeze', 'North Stars', 'Comets', 'Rockets', 'Wolves', 'Royals', 'Blazers', 'Hawks']);
await ok(db.from('games').insert([
  game(cup, '09:00', T.Freeze, T['North Stars']), game(cup, '10:00', T.Comets, T.Rockets), game(cup, '11:00', T.Wolves, T.Royals),
  game(cup, '12:00', T.Blazers, T.Hawks), game(cup, '13:00', T.Freeze, T.Comets), game(cup, '14:00', T['North Stars'], T.Rockets),
  game(cup, '16:00', T.Wolves, T.Blazers, { is_playoff: true, bracket_code: 'SF1' }),
  game(cup, '18:00', null, T.Hawks, { is_playoff: true, bracket_code: 'F', home_placeholder: 'Winner SF1' }),
]));
const player = (team, name, n, source) => ({ org_id: org.id, tournament_id: cup.t, team_id: team, name, jersey_number: String(n), source });
await ok(db.from('tournament_roster_players').insert(['Alex Stone', 'Bo Lake', 'Casey Hill'].map((n, i) => player(T.Freeze, n, i + 4, 'coach'))));

const done = await event('UAT Signal Finished', 'uat-signal-finished', { status: 'completed', require_score_finalization: true });
const F = await teamsIn(done, ['Otters', 'Falcons', 'Bears', 'Lynx']);
await ok(db.from('games').insert([
  game(done, '09:30', F.Otters, F.Falcons, { status: 'completed', home_score: 3, away_score: 2 }), game(done, '10:30', F.Bears, F.Lynx),
]));
const assign = (who, ...events) => events.map(e => ({ org_member_id: member[who], tournament_id: e.t }));
await ok(db.from('org_member_tournament_assignments').insert([...assign('signal-vol1', cup, done), ...assign('signal-vol2', cup)]));

console.log(`✓ UAT Signal Club, ${day}. Password for all: ${PASSWORD}
  Field scores  /${SLUG}/scorekeeper      Gate  /${SLUG}/check-in
  Organizer     /${SLUG}/admin/tournaments/results?tournamentId=${cup.t}`);
