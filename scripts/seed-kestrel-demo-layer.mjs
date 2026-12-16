/**
 * seed-kestrel-demo-layer.mjs — what the five-minute scheduling demo needs, layered onto Kestrel Bay AFTER the base seed
 * (Scheduling simplicity pass, stage 6 session 6-1; plan docs/projects/active/SCHEDULING_SIMPLICITY_PASS_PLAN.md §6e, the
 * paper walk's "What Kestrel Bay must hold" tab). The base seed and the on-sale pictures' chain are untouched: this is its
 * own layer, run last.
 *
 *   1. A dome in the Venue library: "Kestrel Bay Indoor Dome", Fields 1 to 6 (beat 1 types the permit on it).
 *   2. Eight rep teams, each on a running season with a head coach (no-mail address) and a small roster. The pictures'
 *      "Kestrel Bay U13 Ospreys" and rep.coach@kestrel-bay.example.test are reused when the extras made them, made here
 *      when they did not. New schedule ticks every unarchived rep team with a draft or active season, so it ticks these 8.
 *   3. The coach seat: rep.coach, head coach of the Ospreys (a head coach holds every right, the schedule's included).
 *   4. Trade and give: NOT set here. They are per schedule (no club default) and New schedule has no tick for them; they are
 *      switched on afterwards in the schedule's Tools › Coach trades. Beat 2 makes that schedule live, so it is a run-sheet
 *      step, not data.
 *   5. U9: its accepted children placed on its four teams (the base seed's snake draft) and its teams published through the
 *      product's own publish function; the family emails that publish records are marked sent as history (nothing is mailed,
 *      as the base seed does for U11 and U15). No games, a 90-minute game length, none of house league's time used.
 *   6. The parent: a U9 family whose only house league child is on U9 (owner, 2026-12-13: not Lachance, whose Owen on U11
 *      would make a third card), with a sibling added to the Ospreys' roster. Connected as two accepted invitations would
 *      connect it: the placement invitation (U9 child, first parent, registration match) and the coach's rep invitation (the
 *      rep child, email match), each issued through the product's issue function, then claimed, linked verified and given
 *      its consent record, in the same words the accept page shows. Terms acceptance by the fixture helper. No email.
 *      The U9 child's fee recorded as received the way the admin's "Mark received" records it (the product's money function
 *      writes the ledger line; owner, 2026-12-13, 6-2 ask 1), so Your family's sign-up row reads "Paid", not "$120.00 to pay".
 *   7. The one-time "Permit added…" line: Kestrel Bay's `club_time_pointer_shown` audit line removed, on every run.
 *   8. No permit, no club schedule but the base seed's "{YEAR} field time": added by nothing here; --reset-run removes what a
 *      demo run left.
 *
 * Run (dev only, after the base seed, with or without the pictures' extras):
 *   node --env-file=.env.local scripts/seed-kestrel-demo-layer.mjs [--demo-day=YYYY-MM-DD] [--counts] [--reset-run] [--teardown]
 *     (no flag)     build what is missing, then print the counts
 *     --counts      print the counts only (today / needed / OK); writes nothing
 *     --reset-run   put back what one demo run leaves, then build and count (U9's games, once made, need the reseed)
 *     --teardown    remove what this layer made (its fixed ids, the parent's two connections, the U9 fee it recorded, undone
 *                   through the money function's Undo, the dome's marker) and put U9 back
 *                   as the base seed leaves it. It does not undo what it adopted: the pictures' Ospreys keep rep.coach and an
 *                   active season. Run --reset-run first when a demo run left a permit or schedule (the dome stays until then).
 *     --demo-day    the coming Sundays are counted from this day (default today, America/Toronto)
 * Exit code: 0 every counts row OK, 2 a row is not ready, 1 an error.
 *
 * ⚠ DEV ONLY. Refuses any database but the dev project, any organization but `kestrel-bay`, and one whose internal_notes lack
 * [ON_SALE_PICTURES]. Every write is scoped by that organization's id. A password is set ONLY when an account is first made
 * (the fixture helper with resetPassword false): a run never signs a seat out. Nothing calls the mailer.
 */
import crypto from 'node:crypto';
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { ensureFixtureUser, findUserByEmail } from './lib/fixture-user.mjs';
import { addDays, onOrAfter, snakeDraft } from './lib/prospect-demo-world.mjs';
import cfg from './on-sale-pictures.kestrel.config.mjs';
// ⚠ Not imported from ./lib/prospect-demo-rep.mjs: that module runs the product's send-and-bill step, and a build guard
// (tests/unit/club-scheduler-guard.test.ts) keeps it to the base seed. Its two small helpers are repeated here instead.

/** The app's pure TypeScript modules, through the unit tests' resolver (as prospect-demo-rep.mjs loads them). */
let resolverOn = false;
async function appModule(rel) {
  if (!resolverOn) { register(new URL('../tests/ts-resolver-hooks.mjs', import.meta.url), pathToFileURL('./')); resolverOn = true; }
  return import(new URL(`../${rel}`, import.meta.url).href);
}

const DEV_REF = 'npgnrxaitgbtbtvvykto';
const PROD_REF = 'qcttcboqysynwcdyghil';
const SLUG = cfg.slug;
const NOTES_MARKER = '[ON_SALE_PICTURES]';
const D = 'kestrel-bay.example.test';
const FAMILY_DOMAIN = cfg.world.familyDomain;
const PASSWORD = cfg.password;
const TZ = 'America/Toronto';
const POINTER_ACTION = 'club_time_pointer_shown';
const BASE_SCHEDULE = cfg.schedule.name;               // the base seed's house league schedule: kept by --reset-run
const LAYER_MARK = '[KESTREL_DEMO_LAYER]';
const DOME = { name: 'Kestrel Bay Indoor Dome', address: '500 Quarry Rd, Kestrel Bay', fields: ['Field 1', 'Field 2', 'Field 3', 'Field 4', 'Field 5', 'Field 6'],
  notes: `Indoor dome. Rep teams on winter Sundays. ${LAYER_MARK}` };
const GAME_MINUTES = 90;
/** How the parent's U9 fee is recorded (6-2 ask 1); teardown undoes the lines carrying this note. */
const FEE = { method: 'etransfer', note: 'Paid by e-transfer' };
const REP_COACH = { email: `rep.coach@${D}`, name: 'Nadia Kowalczyk' };
const GAME_TYPES = ['league_game', 'tournament_game', 'scrimmage', 'external_tournament'];

// ── arguments ───────────────────────────────────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const flag = (f) => argv.includes(f);
const spaced = argv.indexOf('--demo-day');
const dayValue = argv.find(a => a.startsWith('--demo-day='))?.slice('--demo-day='.length) ?? (spaced >= 0 ? argv[spaced + 1] ?? '' : null);
for (const [i, a] of argv.entries()) {
  if (['--counts', '--reset-run', '--teardown', '--demo-day'].includes(a) || a.startsWith('--demo-day=') || (spaced >= 0 && i === spaced + 1)) continue;
  console.error(`✗ Unknown argument: ${a}`); process.exit(1);
}
const RESET_RUN = flag('--reset-run');
const TEARDOWN = flag('--teardown');
const COUNTS_ONLY = flag('--counts');
if ([RESET_RUN, TEARDOWN, COUNTS_ONLY].filter(Boolean).length > 1) { console.error('✗ --counts, --reset-run and --teardown are three different things: pick one.'); process.exit(1); }

// ── safety 1: the dev project only ──────────────────────────────────────────────────────────────────────────────
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('✗ Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. Run with --env-file=.env.local.'); process.exit(1); }
let host = '';
try { host = new URL(url).host; } catch { /* handled below */ }
if (url.includes(PROD_REF) || host !== `${DEV_REF}.supabase.co`) {
  console.error(`✗ Refusing to run: ${url.includes(PROD_REF) ? 'that is the PRODUCTION project' : 'the Supabase URL is not the dev project'}. This layer runs on dev only.`);
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const die = (label, error) => { if (error) { console.error(`✗ ${label}: ${error.message ?? error}`); process.exit(1); } };
const ok = (m) => console.log(`  ✓ ${m}`);
const warn = (m) => console.warn(`  ⚠ ${m}`);
const head = (m) => console.log(`\n── ${m} ${'─'.repeat(Math.max(0, 74 - m.length))}`);
async function one(label, q) { const { data, error } = await q; die(label, error); return data; }

// ── safety 2: only Kestrel Bay, only the pictures club ──────────────────────────────────────────────────────────
const org = await one('find org', db.from('organizations').select('id, name, internal_notes, is_club_time_open').eq('slug', SLUG).maybeSingle());
if (!org) { console.error(`✗ Refusing to run: no organization "${SLUG}". Run scripts/seed-prospect-demo.mjs --club=kestrel first.`); process.exit(1); }
if (!String(org.internal_notes ?? '').includes(NOTES_MARKER)) { console.error(`✗ Refusing to touch ${SLUG}: its internal_notes lack ${NOTES_MARKER}.`); process.exit(1); }
const ORG = org.id;
const seatOf = async (role) => (await one(`${role} seat`, db.from('organization_members').select('user_id').eq('organization_id', ORG).eq('role', role).eq('status', 'active').limit(1).maybeSingle()))?.user_id ?? null;
const OWNER = await seatOf('owner');
const ADMIN = (await seatOf('league_admin')) ?? OWNER;
if (!OWNER) { console.error('✗ The club has no active owner seat. Run seed-prospect-demo.mjs --club=kestrel first.'); process.exit(1); }

// ── clocks ──────────────────────────────────────────────────────────────────────────────────────────────────────
/** A UTC instant's date on the club's wall clock. */
const clubDate = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const TODAY = clubDate(Date.now());
const DEMO_DAY = dayValue ?? TODAY;
if (!/^\d{4}-\d{2}-\d{2}$/.test(DEMO_DAY) || Number.isNaN(Date.parse(`${DEMO_DAY}T12:00:00Z`))) { console.error('✗ --demo-day must be YYYY-MM-DD.'); process.exit(1); }
const YEAR = Number(TODAY.slice(0, 4));
/** The Sundays from the demo day (that day itself when it is a Sunday), eight of them. */
const SUNDAYS = Array.from({ length: 8 }, (_, k) => addDays(onOrAfter(DEMO_DAY, 0), 7 * k));

/** A fixed id for a row this layer makes, so a re-run finds it and --teardown removes exactly it (prospect-demo-rep's stableId recipe). */
function layerId(k) {
  const h = crypto.createHash('sha1').update(`${SLUG}:demo-layer:${k}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

// ── the eight rep teams ─────────────────────────────────────────────────────────────────────────────────────────
// [age, name, colour, head coach name, coach address local part]. The Ospreys and rep.coach are the pictures' (reused when
// there: every team is found by its slug, so the extras' Ospreys is adopted; --teardown removes only rows with this layer's ids).
const TEAMS = [
  ['U11', 'Falcons', '#1F5F6B', 'Tomas Reyes', 'tomas.reyes'],
  ['U11', 'Merlins', '#C9A227', 'Hannah Lund', 'hannah.lund'],
  ['U13', 'Ospreys', '#00695C', REP_COACH.name, 'rep.coach'],
  ['U13', 'Harriers', '#6D4C41', 'Ravi Sethi', 'ravi.sethi'],
  ['U15', 'Kites', '#283593', 'Colette Dubois', 'colette.dubois'],
  ['U15', 'Peregrines', '#AD1457', 'Marcus Bell', 'marcus.bell'],
  ['U17', 'Hawks', '#37474F', 'Ingrid Solberg', 'ingrid.solberg'],
  ['U17', 'Condors', '#E65100', 'Jonah Whitfield', 'jonah.whitfield'],
].map(([age, nick, color, coach, local]) => {
  const slug = `${age}-${nick}`.toLowerCase();
  const n = Number(age.slice(1));
  return { age, color, slug, name: `Kestrel Bay ${age} ${nick}`, coach: { name: coach, email: `${local}@${D}` },
    // The Ospreys' schedule is Public, as the pictures' extras make it (Club Website Stage 1's walk reads it); the rest keep the default.
    visibility: slug === 'u13-ospreys' ? { schedule_visibility: 'public_link' } : {},
    id: layerId(`team:${slug}`), pyId: layerId(`team:${slug}:${YEAR}`), bornFrom: YEAR - (n - 1), bornTo: YEAR - (n - 2), isOspreys: slug === 'u13-ospreys' };
});
const ROSTER_FIRST = ['Avery', 'Brooke', 'Callie', 'Daria', 'Eden', 'Fern', 'Gemma', 'Hollis', 'Ines', 'June', 'Kira', 'Lena'];
const ROSTER_LAST = ['Achterberg', 'Bancroft', 'Corriveau', 'Dunleavy', 'Ellery', 'Farquhar', 'Gallant', 'Holloway', 'Ibbotson', 'Jardine', 'Kingsley', 'Lafleur'];
const ROSTER_GUARDIANS = ['Alex', 'Robin', 'Jordan', 'Casey', 'Morgan', 'Taylor'];
const SIBLING = { first: 'Maeve', number: '8', primary: '2B', secondary: 'SS', id: layerId('family:rep-sibling') };

// ── shared reads ────────────────────────────────────────────────────────────────────────────────────────────────
async function houseLeague() {
  const season = await one('house league season', db.from('league_seasons').select('id, name, status').eq('org_id', ORG).eq('slug', cfg.season.slug).maybeSingle());
  const u9 = season ? await one('U9', db.from('league_divisions').select('id, name, teams_published_at, schedule_published_at, game_minutes').eq('season_id', season.id).eq('name', 'U9').maybeSingle()) : null;
  return { season, u9 };
}
const liveSeasons = async () => (await one('live seasons', db.from('league_seasons').select('id').eq('org_id', ORG).not('status', 'in', '(completed,archived)'))).map(s => s.id);
const u9HasGames = async (u9) => !!u9.schedule_published_at || (await one('U9 games', db.from('league_games').select('id').eq('division_id', u9.id).limit(1))).length > 0;

/** The demo family: a U9 sign-up whose address is on no other sign-up of a live season (one house league card). Null when none. */
async function demoFamily(u9) {
  if (!u9) return null;
  const regs = await one('live sign-ups', db.from('league_registrations')
    .select('id, child_id, division_id, status, player_first_name, player_last_name, guardian_first_name, guardian_last_name, guardian_email, guardian_email_2')
    .eq('org_id', ORG).in('season_id', await liveSeasons()).limit(5000));
  const seen = new Map();
  for (const r of regs) for (const e of [r.guardian_email, r.guardian_email_2]) if (e) seen.set(e.toLowerCase(), (seen.get(e.toLowerCase()) ?? 0) + 1);
  const pick = regs
    .filter(r => r.division_id === u9.id && r.status === 'active' && r.guardian_email && !r.guardian_email_2 && r.child_id
      && r.guardian_email.toLowerCase().endsWith(`@${FAMILY_DOMAIN}`) && seen.get(r.guardian_email.toLowerCase()) === 1)
    .sort((a, b) => a.guardian_email.localeCompare(b.guardian_email))[0];
  return pick ? { ...pick, email: pick.guardian_email.toLowerCase() } : null;
}

// ══ TEARDOWN ════════════════════════════════════════════════════════════════════════════════════════════════════
async function teardown() {
  head('Teardown — what this layer made, and U9 back to the base seed');
  const { season, u9 } = await houseLeague();
  // the parent's two connections (the links to the U9 child and the rep sibling, their consents, the two invitations); the
  // parent is the one the layer gave the sibling to, so a later sign-up cannot make teardown pick another family. The
  // account itself stays, as every seed keeps auth users.
  const sibRow = await one('rep sibling', db.from('rep_roster_players').select('child_id, guardian_email').eq('id', SIBLING.id).eq('org_id', ORG).maybeSingle());
  const famEmail = sibRow?.guardian_email?.toLowerCase() ?? (await demoFamily(u9))?.email ?? null;
  if (famEmail) {
    const u9Reg = u9 ? await one('U9 child', db.from('league_registrations').select('id, child_id').eq('org_id', ORG).eq('division_id', u9.id).ilike('guardian_email', famEmail).limit(1).maybeSingle()) : null;
    const u9Child = u9Reg?.child_id ?? null;
    // the U9 fee the layer recorded, undone through the same money function (its Undo), never deleted from the book
    const feeLines = u9Reg ? await one('U9 fee lines', db.from('accounting_entries').select('id').eq('source_module', 'league_registration').eq('source_entity_id', u9Reg.id)
      .eq('status', 'posted').eq('entry_type', 'income').eq('notes', FEE.note)) : [];
    for (const line of feeLines) {
      const res = await one('undo U9 fee', db.rpc('club_league_money', { p_org: ORG, p_season: season.id, p_registration: u9Reg.id, p_action: 'undo', p_amount: null,
        p_day: null, p_method: null, p_reason: null, p_actor: ADMIN, p_entry: line.id }));
      const r = Array.isArray(res) ? res[0] : res;
      if (r?.refusal) warn(`the U9 fee line stays (refused: ${r.refusal})`); else ok('the U9 fee the layer recorded undone');
    }
    const childIds = [u9Child, sibRow?.child_id].filter(Boolean);
    const links = childIds.length ? (await one('parent links', db.from('family_links').delete().eq('org_id', ORG).eq('invited_email', famEmail).in('child_id', childIds).select('id'))).map(l => l.id) : [];
    if (links.length) die('consents', (await db.from('family_consents').delete().eq('org_id', ORG).eq('source_table', 'family_links').in('source_id', links)).error);
    die('placement invitation', (await db.from('family_invitations').delete().eq('org_id', ORG).eq('email', famEmail).eq('source', 'placement')).error);
    die('rep invitation', (await db.from('family_invitations').delete().eq('org_id', ORG).eq('email', famEmail).eq('rep_player_id', SIBLING.id)).error);
    ok(`the demo parent's ${links.length} link(s), their consent records and the two invitations removed (the account ${famEmail} stays)`);
  }
  // the rep sibling on the Ospreys (its child record with it)
  const [sib] = await one('rep sibling', db.from('rep_roster_players').delete().eq('id', SIBLING.id).eq('org_id', ORG).select('child_id'));
  if (sib) {
    if (sib.child_id) { const { error } = await db.from('org_children').delete().eq('id', sib.child_id).eq('org_id', ORG); if (error) warn(`the rep sibling's child record kept (${error.message})`); }
    ok('the rep sibling removed from the Ospreys');
  }
  // the layer's rep teams (by fixed id: an Ospreys made by the pictures' extras has its own id and stays)
  for (const t of TEAMS) {
    if (!(await one(`team ${t.slug}`, db.from('rep_teams').select('id').eq('id', t.id).eq('org_id', ORG).maybeSingle()))) continue;
    const kids = (await one('roster', db.from('rep_roster_players').select('child_id').eq('team_id', t.id).eq('org_id', ORG))).map(r => r.child_id).filter(Boolean);
    for (const table of ['rep_roster_players', 'rep_team_events', 'rep_team_coaches', 'rep_team_staff_memberships', 'rep_program_years']) {
      die(`${table} ${t.slug}`, (await db.from(table).delete().eq('team_id', t.id).eq('org_id', ORG)).error);
    }
    die(`team ${t.slug}`, (await db.from('rep_teams').delete().eq('id', t.id).eq('org_id', ORG)).error);
    for (const id of kids) { const { error } = await db.from('org_children').delete().eq('id', id).eq('org_id', ORG); if (error) warn(`child ${id} kept (${error.message})`); }
    ok(`${t.name} removed`);
  }
  // the layer's coaches' club seats, when they coach nothing else here (the accounts stay, as every seed keeps auth users)
  for (const t of TEAMS.filter(x => !x.isOspreys)) {
    const u = await findUserByEmail(db, t.coach.email);
    if (!u) continue;
    const [rep, hl] = await Promise.all([
      one('other rep seats', db.from('rep_team_staff_memberships').select('id').eq('org_id', ORG).eq('user_id', u.id).limit(1)),
      one('house league seats', db.from('league_team_coaches').select('id').eq('org_id', ORG).eq('user_id', u.id).limit(1)),
    ]);
    if (rep.length || hl.length) continue;
    die('coach seat', (await db.from('organization_members').delete().eq('organization_id', ORG).eq('user_id', u.id).eq('role', 'coach')).error);
  }
  // U9 back to the base seed's state (unplaced, unpublished, no game length), only while it has no games (there is no unpublish
  // once games are published). On this demo club that state is the base seed's, whoever placed or published U9 since.
  if (u9) {
    const placed = (await one('U9 placed', db.from('league_registrations').select('id').eq('org_id', ORG).eq('division_id', u9.id).not('team_id', 'is', null).limit(1))).length > 0;
    if (await u9HasGames(u9)) warn('U9 has games: its publish cannot be put back cleanly. Reseed Kestrel Bay (base seed, then this layer).');
    else if (u9.teams_published_at || u9.game_minutes != null || placed) {
      die('U9 emails', (await db.from('league_placement_emails').delete().eq('org_id', ORG).eq('division_id', u9.id)).error);
      die('U9 notice', (await db.from('league_season_notices').delete().eq('org_id', ORG).eq('division_id', u9.id).eq('kind', 'teams_published')).error);
      die('U9 placements', (await db.from('league_registrations').update({ team_id: null, told_team_id: null, told_at: null }).eq('org_id', ORG).eq('division_id', u9.id)).error);
      die('U9 division', (await db.from('league_divisions').update({ teams_published_at: null, teams_published_by: null, game_minutes: null }).eq('id', u9.id).eq('season_id', season.id)).error);
      ok('U9 back to unplaced and unpublished, no game length (as the base seed leaves it)');
    }
  }
  // the dome — kept while a demo run's permit or schedule is still there (it names the dome's fields; deleting the fields
  // under it would strip the dome or blank the place on its bookings): --reset-run first
  const dome = await one('dome', db.from('org_venues').select('id, notes').eq('org_id', ORG).eq('name', DOME.name).maybeSingle());
  const [permitsLeft, schedulesLeft] = await Promise.all([
    one('permits', db.from('org_permits').select('id').eq('org_id', ORG).limit(1)),
    one('schedules', db.from('club_schedules').select('name').eq('org_id', ORG)), // parts-ok: any leftover row, part or not, keeps the dome
  ]);
  if (dome && (permitsLeft.length || schedulesLeft.some(s => s.name !== BASE_SCHEDULE))) warn(`${DOME.name} stays: a demo run's permit or schedule is still there. Run --reset-run, then --teardown.`);
  else if (dome && String(dome.notes ?? '').includes(LAYER_MARK)) {
    const f = await db.from('org_venue_facilities').delete().eq('org_venue_id', dome.id).eq('org_id', ORG);
    const v = f.error ? f : await db.from('org_venues').delete().eq('id', dome.id).eq('org_id', ORG);
    if (v.error) warn(`the dome stays (${v.error.message}): something still names it; run --reset-run first`);
    else ok(`${DOME.name} removed`);
  }
}

// ══ RESET A DEMO RUN ════════════════════════════════════════════════════════════════════════════════════════════
async function resetRun() {
  head('Reset — what one demo run leaves');
  // beat 2's schedule (every club schedule but the base seed's), the bookings it made on team schedules (beat 4's home game
  // included: it keeps its slot), any bill it sent; then beat 1's permit
  const schedules = await one('schedules', db.from('club_schedules').select('id, name, part_of_schedule_id, allocation_id').eq('org_id', ORG));
  // parts ("added time") before the schedule they belong to
  const extra = schedules.filter(s => s.name !== BASE_SCHEDULE).sort((a, b) => (b.part_of_schedule_id ? 1 : 0) - (a.part_of_schedule_id ? 1 : 0));
  for (const s of extra) {
    const slots = (await one('slots', db.from('club_schedule_slots').select('id').eq('schedule_id', s.id).eq('org_id', ORG).limit(10000))).map(r => r.id);
    for (let i = 0; i < slots.length; i += 200) {
      const part = slots.slice(i, i + 200);
      die('bookings', (await db.from('rep_team_events').delete().eq('org_id', ORG).in('club_schedule_slot_id', part)).error);
      die('house league practices', (await db.from('league_practices').delete().in('club_schedule_slot_id', part)).error);
    }
    const sends = await one('sends', db.from('club_schedule_sends').select('id, allocation_id').eq('schedule_id', s.id).eq('org_id', ORG));
    if (sends.length) die('bills', (await db.from('rep_team_payment_requests').delete().eq('org_id', ORG).in('club_schedule_send_id', sends.map(r => r.id))).error);
    die(`schedule ${s.name}`, (await db.from('club_schedules').delete().eq('id', s.id).eq('org_id', ORG)).error);
    // the club's bills: the schedule's own, and each correction's (corrections sit on the send log)
    const bills = [...new Set([s.allocation_id, ...sends.map(r => r.allocation_id)].filter(Boolean))];
    if (bills.length) {
      const { error } = await db.from('rep_cost_allocations').delete().eq('org_id', ORG).in('id', bills);
      if (error) warn(`the schedule's club bills stay (${error.message})`);
    }
    ok(`schedule "${s.name}" removed with its ${slots.length} slots, the bookings it made${bills.length ? ` and ${bills.length} club bill(s)` : ''}`);
  }
  const permits = await one('permits', db.from('org_permits').delete().eq('org_id', ORG).select('name'));
  if (permits.length) ok(`${permits.length} permit(s) removed: ${permits.map(p => `"${p.name}"`).join(', ')}`);
  // beat 3: U9's share of house league's time; beat 5: published games have no way back in the product
  const { u9 } = await houseLeague();
  if (u9) {
    const uses = await one('U9 uses', db.from('league_slot_uses').delete().eq('org_id', ORG).eq('division_id', u9.id).select('slot_id'));
    if (uses.length) ok(`${uses.length} of house league's slots no longer used for U9`);
    if (await u9HasGames(u9)) warn('U9 has games (beat 5 ran). They cannot be put back cleanly: the morning order stays "base seed, then this layer".');
  }
}

// ══ BUILD ═══════════════════════════════════════════════════════════════════════════════════════════════════════
/** Found or made; a password only on creation (never a reset: a seat stays signed in). */
async function account(email, name, meta = {}) {
  const [first, ...rest] = name.split(' ');
  return ensureFixtureUser(db, { email, password: PASSWORD, resetPassword: false, userMetadata: { full_name: name, first_name: first, last_name: rest.join(' '), ...meta } });
}

async function build() {
  const nowIso = new Date().toISOString();

  // 1. the dome
  head('1 · The dome');
  let dome = await one('dome', db.from('org_venues').select('id, is_active').eq('org_id', ORG).eq('name', DOME.name).maybeSingle());
  if (!dome) dome = await one('add dome', db.from('org_venues').insert({ org_id: ORG, name: DOME.name, address: DOME.address, notes: DOME.notes, is_active: true }).select('id, is_active').single());
  else if (!dome.is_active) die('bring back the dome', (await db.from('org_venues').update({ is_active: true, updated_at: nowIso }).eq('id', dome.id).eq('org_id', ORG)).error);
  const haveFields = new Set((await one('dome fields', db.from('org_venue_facilities').select('name').eq('org_venue_id', dome.id))).map(f => f.name));
  const newFields = DOME.fields.map((name, i) => ({ org_venue_id: dome.id, org_id: ORG, name, facility_type: 'field', display_order: i })).filter(f => !haveFields.has(f.name));
  if (newFields.length) die('dome fields', (await db.from('org_venue_facilities').insert(newFields)).error);
  ok(`${DOME.name} with ${DOME.fields.length} fields${newFields.length ? ` (${newFields.length} added)` : ' (already there)'}`);

  // 2–3. the eight rep teams, their coaches, their rosters
  head('2–3 · Eight rep teams and the coach seat');
  const members = new Set((await one('members', db.from('organization_members').select('user_id').eq('organization_id', ORG))).map(m => m.user_id));
  let made = 0;
  for (const [k0, t] of TEAMS.entries()) {
    const coach = (await account(t.coach.email, t.coach.name)).user;
    if (t.isOspreys) t.coachId = coach.id;
    if (!members.has(coach.id)) {
      die('coach seat', (await db.from('organization_members').insert({ organization_id: ORG, user_id: coach.id, role: 'coach', status: 'active', display_name: t.coach.name, invited_at: nowIso, accepted_at: nowIso })).error);
      members.add(coach.id);
    }
    let team = await one('team', db.from('rep_teams').select('id').eq('org_id', ORG).eq('slug', t.slug).maybeSingle());
    if (!team) {
      team = await one(`add ${t.name}`, db.from('rep_teams').insert({ id: t.id, org_id: ORG, name: t.name, slug: t.slug, sport: 'softball', color: t.color,
        is_archived: false, ...t.visibility }).select('id').single());
      made++;
    }
    t.liveId = team.id;
    // a running season (the newest draft-or-active year is the one New schedule reads; the trade doors need it active). A
    // team holds one season a year, so this year's is reused (and made active) whatever its state.
    let py = await one('season', db.from('rep_program_years').select('id, status').eq('team_id', team.id).eq('org_id', ORG).in('status', ['draft', 'active']).order('created_at', { ascending: false }).limit(1).maybeSingle())
      ?? await one('this year', db.from('rep_program_years').select('id, status').eq('team_id', team.id).eq('org_id', ORG).eq('year', YEAR).maybeSingle());
    if (!py) py = await one('add season', db.from('rep_program_years').insert({ id: team.id === t.id ? t.pyId : undefined, team_id: team.id, org_id: ORG, name: `${YEAR} Season`, year: YEAR, status: 'active',
      tryout_open: false, born_from_year: t.bornFrom, born_to_year: t.bornTo }).select('id, status').single());
    else if (py.status !== 'active') die('season active', (await db.from('rep_program_years').update({ status: 'active' }).eq('id', py.id).eq('org_id', ORG)).error);
    t.pySeason = py.id;
    // head coach: the staff seat and the season's projection
    const [staff, proj, players] = await Promise.all([
      one('staff', db.from('rep_team_staff_memberships').select('id').eq('team_id', team.id).eq('user_id', coach.id).eq('org_id', ORG).maybeSingle()),
      one('coach row', db.from('rep_team_coaches').select('id').eq('program_year_id', py.id).eq('user_id', coach.id).maybeSingle()),
      one('roster', db.from('rep_roster_players').select('id').eq('team_id', team.id).eq('program_year_id', py.id).neq('id', SIBLING.id).limit(1)),
    ]);
    if (!staff) die('staff seat', (await db.from('rep_team_staff_memberships').insert({ org_id: ORG, team_id: team.id, user_id: coach.id, coach_role: 'head_coach', status: 'active', staff_kind: null })).error);
    if (!proj) die('coach row', (await db.from('rep_team_coaches').insert({ program_year_id: py.id, team_id: team.id, org_id: ORG, user_id: coach.id, coach_role: 'head_coach' })).error);
    // a small roster, only on a team with none (the pictures' Ospreys keep their thirteen)
    if (!players.length) {
      die('roster', (await db.from('rep_roster_players').insert(ROSTER_GUARDIANS.map((g, k) => {
        const first = ROSTER_FIRST[(k0 * 5 + k) % ROSTER_FIRST.length], last = ROSTER_LAST[(k0 * 7 + k * 3) % ROSTER_LAST.length];
        return { id: layerId(`team:${t.slug}:player:${k}`), program_year_id: py.id, team_id: team.id, org_id: ORG, player_first_name: first, player_last_name: last,
          player_number: String(2 + k * 4 + k0), primary_position: ['P', 'C', '1B', 'SS', 'CF', 'LF'][k], status: 'active', source: 'admin_manual', display_order: k,
          guardian_first_name: g, guardian_last_name: last, guardian_email: `${g}.${last}@${FAMILY_DOMAIN}`.toLowerCase() };
      }))).error);
    }
  }
  ok(`${TEAMS.length} rep teams on a running "${YEAR} Season", each with a head coach on @${D} (${made === 0 ? 'all already there' : made === TEAMS.length ? `${made} made now` : `${made} made now, the rest already there`})`);
  ok(`coach seat: ${REP_COACH.email}, head coach of Kestrel Bay U13 Ospreys`);

  // 4. trade and give — nothing to write
  head('4 · Trade and give for coaches');
  ok('per schedule, no club default, no tick in New schedule: the run sheet switches them on in the sent schedule (Tools › Coach trades)');

  // 5. U9 placed and published, a game length, its time unused
  head('5 · U9 ready for beats 3 and 5');
  const { season, u9 } = await houseLeague();
  if (!season || !u9) die('house league', { message: `no ${cfg.season.slug} season with a U9: run seed-prospect-demo.mjs --club=kestrel first` });
  const teams = await one('U9 teams', db.from('league_teams').select('id, name, sort_order').eq('division_id', u9.id).order('sort_order'));
  if (teams.length !== 4) warn(`U9 has ${teams.length} teams, not four`);
  if (!u9.teams_published_at) {
    // every accepted child, placed or not (a run that stopped part-way is drafted again whole, never skewed)
    const unplaced = await one('U9 sign-ups', db.from('league_registrations').select('id, registered_at').eq('org_id', ORG).eq('division_id', u9.id).eq('status', 'active'));
    const ratings = new Map((await one('ratings', db.from('league_player_ratings').select('registration_id, rating').eq('season_id', season.id).in('registration_id', unplaced.map(r => r.id)))).map(r => [r.registration_id, Number(r.rating)]));
    // the base seed's snake draft (as U11 and U15 were drafted), then one update per team
    const draft = snakeDraft(unplaced.map(r => ({ key: r.id, rating: ratings.get(r.id), registeredAt: String(r.registered_at) })), teams.length);
    for (const [i, team] of teams.entries()) {
      const ids = [...draft].filter(([, col]) => col === i).map(([id]) => id);
      if (ids.length) die('place', (await db.from('league_registrations').update({ team_id: team.id }).eq('org_id', ORG).in('id', ids)).error);
    }
    const fp = await one('fingerprint', db.rpc('league_division_fingerprint', { p_division: u9.id }));
    const res = await one('publish U9', db.rpc('league_division_publish', { p_org: ORG, p_season: season.id, p_division: u9.id, p_actor: ADMIN, p_fingerprint: fp, p_coaches: [], p_hashes: [] }));
    const row = Array.isArray(res) ? res[0] : res;
    if (row?.refusal) die('publish U9', { message: `refused: ${row.refusal}` });
    ok(`${unplaced.length} accepted children placed on ${teams.map(t => t.name).join(', ')} (the base seed's snake draft) and U9's teams published through the product's publish`);
  } else ok('U9\'s teams already published');
  // what publish recorded to send: kept as sent history, as the base seed does for U11 and U15 (nothing is mailed). Outside the
  // publish branch, so a run that stopped between the publish and this step finishes it on the next run.
  const now = new Date().toISOString();
  const history = await one('U9 emails as history', db.from('league_placement_emails').update({ status: 'sent', sent_at: now, updated_at: now })
    .eq('org_id', ORG).eq('division_id', u9.id).eq('status', 'pending').select('id'));
  const notice = await one('U9 notice', db.from('league_season_notices').select('id, family_count, reached_count').eq('org_id', ORG).eq('division_id', u9.id).eq('kind', 'teams_published').maybeSingle());
  if (notice && notice.reached_count !== notice.family_count) die('U9 notice', (await db.from('league_season_notices').update({ reached_count: notice.family_count }).eq('id', notice.id)).error);
  if (history.length) ok(`publish recorded ${history.length} family email(s) and one "teams published" notice: kept as sent history; nothing was mailed (every address is @${FAMILY_DOMAIN})`);
  if (u9.game_minutes !== GAME_MINUTES) {
    die('game length', (await db.from('league_divisions').update({ game_minutes: GAME_MINUTES }).eq('id', u9.id).eq('season_id', season.id)).error);
    ok(`U9 game length ${GAME_MINUTES} minutes (as U11 and U15)`);
  } else ok(`U9 game length already ${GAME_MINUTES} minutes`);

  // 6. the parent
  head('6 · The parent');
  const fam = await demoFamily(u9);
  if (!fam) die('demo family', { message: 'no U9 family has its only house league child on U9' });
  const guardianName = `${fam.guardian_first_name} ${fam.guardian_last_name}`.trim();
  const { user: parent, created } = await account(fam.email, guardianName, { first_name: fam.guardian_first_name, last_name: fam.guardian_last_name, display_name: guardianName });
  ok(`${fam.email} — ${created ? 'created (the standing UAT password)' : 'already there (password untouched)'}; Terms acceptance recorded`);
  // the rep sibling on the coach's team, same guardian
  const ospreys = TEAMS.find(t => t.isOspreys);
  const SIB_COLUMNS = 'id, child_id, player_first_name';
  const sib = (await one('rep sibling', db.from('rep_roster_players').select(SIB_COLUMNS).eq('id', SIBLING.id).maybeSingle()))
    ?? await one('add rep sibling', db.from('rep_roster_players').insert({ id: SIBLING.id, program_year_id: ospreys.pySeason, team_id: ospreys.liveId, org_id: ORG,
      player_first_name: SIBLING.first, player_last_name: fam.player_last_name, player_number: SIBLING.number, primary_position: SIBLING.primary, secondary_position: SIBLING.secondary,
      status: 'active', source: 'admin_manual', display_order: 99, guardian_first_name: fam.guardian_first_name, guardian_last_name: fam.guardian_last_name, guardian_email: fam.email }).select(SIB_COLUMNS).single());
  // The accept page's words and the jurisdiction rule, from the product's own pure modules.
  const { beforeYouJoinWords, guardianConsentText } = await appModule('lib/family-guardian-consent.ts');
  const { consentJurisdiction } = await appModule('lib/family-invitation-rules.ts');
  const province = (await one('province', db.from('billing_locations').select('region_code').eq('org_id', ORG).order('confirmed_at', { ascending: false }).limit(1).maybeSingle()))?.region_code ?? null;
  /**
   * One accepted invitation: issued as the product issues it (family_invitation_issue), claimed, then the link and the consent
   * written as lib/family-invitation.ts acceptInvitation → writeVerifiedLink / recordConsent write them (copied: those are
   * server-only and gated on a token and a confirmed sign-in). Keep the two in step when the accept path changes.
   */
  async function accepted({ childId, firstName, source, repEntryId, repTeamId, sentBy, invitedAs }) {
    /** The consent record for a link; one per link (the database's unique key), so a second insert is the one already there. */
    const consent = async (linkId, at) => {
      const { error } = await db.from('family_consents').insert({ org_id: ORG, guardian_email: fam.email, user_id: parent.id, basis: 'express_link', basis_started_at: at, scope: 'child_data',
        source_table: 'family_links', source_id: linkId, consent_ip: null, consent_text: guardianConsentText(beforeYouJoinWords(org.name, [firstName], !!repEntryId)), jurisdiction: consentJurisdiction(province) });
      if (error && error.code !== '23505') die('consent', error);
    };
    // a live link only (the product upgrades a requested, invited or waiting one; an ended one stays history and a new one is made)
    const have = await one('link', db.from('family_links').select('id, status').eq('org_id', ORG).eq('child_id', childId).eq('invited_email', fam.email)
      .in('status', ['requested', 'invited', 'pending_approval', 'verified']).maybeSingle());
    if (have?.status === 'verified') { await consent(have.id, new Date().toISOString()); return false; }
    const token = crypto.randomBytes(32).toString('base64url');
    const invId = await one(`issue ${source}`, db.rpc('family_invitation_issue', { p_org: ORG, p_email: fam.email, p_source: source, p_rep_player: repEntryId, p_child: source === 'rep_coach' ? childId : null,
      p_sent_by: sentBy, p_token_hash: crypto.createHash('sha256').update(token).digest('hex'), p_days: 30, p_reconnects: false }));
    const now = new Date().toISOString();
    die('claim', (await db.from('family_invitations').update({ used_at: now, used_by_user_id: parent.id }).eq('id', invId).eq('org_id', ORG)).error);
    const common = { user_id: parent.id, status: 'verified', verified_via: repEntryId ? 'email_match' : 'registration_match', invited_as: invitedAs,
      approved_at: now, consent_recorded_at: now, consent_ip: null, claim_token_hash: null, updated_at: now };
    const link = have
      ? await one('upgrade link', db.from('family_links').update({ ...common, ...(repEntryId ? { player_id: repEntryId, rep_team_id: repTeamId } : {}) }).eq('id', have.id).select('id').single())
      : await one('link', db.from('family_links').insert({ ...common, org_id: ORG, role: 'guardian', child_id: childId, invited_email: fam.email, player_id: repEntryId, rep_team_id: repTeamId }).select('id').single());
    await consent(link.id, now);
    return true;
  }
  const a = await accepted({ childId: fam.child_id, firstName: fam.player_first_name, source: 'placement', repEntryId: null, repTeamId: null, sentBy: ADMIN, invitedAs: 'first_parent' });
  const b = await accepted({ childId: sib.child_id, firstName: sib.player_first_name, source: 'rep_coach', repEntryId: sib.id, repTeamId: ospreys.liveId, sentBy: ospreys.coachId, invitedAs: 'rep_coach' });
  ok(`placement invitation accepted (the U9 child): ${a ? 'connected now' : 'already connected'}`);
  ok(`the coach's rep invitation accepted (the Ospreys child): ${b ? 'connected now' : 'already connected'}`);
  // the U9 fee, recorded as received the way the admin's "Mark received" records it (owner, 2026-12-13, 6-2 ask 1): the
  // product's one money function writes the ledger line and works out "paid" from it; nothing is flipped by hand. Your family
  // then reads "Paid" on the sign-up row (the row stays: the product shows a sign-up while its season runs). "Mark received"
  // also closes the child's open online pay pages; this family never opens one, so one found here stops the run.
  const payItems = (await one('pay pages', db.from('online_payment_items').select('online_payment_id').eq('registration_id', fam.id))).map(i => i.online_payment_id);
  if (payItems.length && (await one('open pay pages', db.from('online_payments').select('id').eq('flow', 'league_signup').eq('status', 'open').in('id', payItems))).length) {
    die('U9 fee', { message: 'the demo family has an open online pay page; close it from the registration before recording the fee' });
  }
  const fee = await one('U9 fee', db.rpc('club_league_money', { p_org: ORG, p_season: season.id, p_registration: fam.id, p_action: 'receive', p_amount: null,
    p_day: TODAY, p_method: FEE.method, p_reason: FEE.note, p_actor: ADMIN, p_entry: null }));
  const feeRow = Array.isArray(fee) ? fee[0] : fee;
  if (feeRow?.refusal && feeRow.refusal !== 'already_received') die('U9 fee', { message: `refused: ${feeRow.refusal}` });
  ok(feeRow?.refusal ? 'the U9 fee already received' : `the U9 fee recorded as received today (${FEE.method}), as "Mark received" records it`);

  // 7. the permit line, on every run
  head('7 · The one-time permit line');
  const { data: lines, error } = await db.from('org_audit_log').delete().eq('org_id', ORG).eq('action', POINTER_ACTION).select('id');
  if (error) die('permit line', { message: `the audit log refused the delete (${error.message}). Not loosened: an owner question.` });
  ok(lines.length ? `"Permit added…" ready again (${lines.length} line removed)` : '"Permit added…" already ready (never shown on this club, or shown and reset)');
}

// ══ COUNTS ══════════════════════════════════════════════════════════════════════════════════════════════════════
/** Prints the table; returns whether every row is OK and the demo family (for the seats list). */
async function counts() {
  head(`Counts · demo day ${DEMO_DAY} · coming Sundays ${SUNDAYS[0]} to ${SUNDAYS.at(-1)}`);
  const rows = [];
  const row = (what, today, needed, good) => rows.push({ what, today, needed, ok: good ? 'OK' : '✗' });
  const [permits, dome, pointer, repTeams, seasons, heads, rosters, schedules, coachUser, hl] = await Promise.all([
    one('permits', db.from('org_permits').select('name').eq('org_id', ORG)),
    one('dome', db.from('org_venues').select('id, is_active, org_venue_facilities(id)').eq('org_id', ORG).eq('name', DOME.name).maybeSingle()),
    one('pointer', db.from('org_audit_log').select('id').eq('org_id', ORG).eq('action', POINTER_ACTION)),
    one('rep teams', db.from('rep_teams').select('id, name, slug').eq('org_id', ORG).eq('is_archived', false)),
    one('rep seasons', db.from('rep_program_years').select('id, team_id, status').eq('org_id', ORG).in('status', ['draft', 'active'])),
    one('head coaches', db.from('rep_team_coaches').select('team_id, program_year_id, user_id').eq('org_id', ORG).eq('coach_role', 'head_coach')),
    one('rosters', db.from('rep_roster_players').select('team_id').eq('org_id', ORG).eq('status', 'active')),
    one('schedules', db.from('club_schedules').select('name, state').eq('org_id', ORG)), // parts-ok: an added part means the demo is not at its start state
    findUserByEmail(db, REP_COACH.email),
    houseLeague(),
  ]);
  row('Permits', permits.length ? `${permits.length}: ${permits.map(p => p.name).join(', ')}` : 'none', 'none (beat 1 adds it)', permits.length === 0);
  const domeFields = dome?.org_venue_facilities?.length ?? 0;
  row('The dome', dome ? `${DOME.name}, ${domeFields} fields${dome.is_active ? '' : ', archived'}` : 'none', `${DOME.name}, ${DOME.fields.length} fields`, !!dome?.is_active && domeFields >= DOME.fields.length);
  const switchOn = org.is_club_time_open !== false;
  row('The one-time permit line', `${pointer.length ? 'spent' : 'ready'}; club time switch ${switchOn ? 'on (told)' : 'off'}`, 'ready; switch on', !pointer.length && switchOn);
  // the rep teams New schedule would tick
  const running = repTeams.filter(t => seasons.some(s => s.team_id === t.id));
  const wanted = new Set(TEAMS.map(t => t.name));
  const complete = running.filter(t => wanted.has(t.name) && seasons.some(s => s.team_id === t.id && s.status === 'active' && heads.some(h => h.program_year_id === s.id)) && rosters.some(r => r.team_id === t.id));
  row('Rep teams with a running season', `${running.length}: ${running.map(t => t.name.replace('Kestrel Bay ', '')).sort().join(', ') || '—'}`,
    'exactly the 8, each active with a head coach and a roster', running.length === 8 && complete.length === 8);
  row('Club schedules', schedules.map(s => `${s.name} (${s.state})`).join(', ') || 'none', `only "${BASE_SCHEDULE}"`, schedules.length === 1 && schedules[0].name === BASE_SCHEDULE);
  row('Trade and give for coaches', 'per schedule; no club default', 'switched on in beat 2 (Tools › Coach trades), a run-sheet step', true);
  // the coach seat and the coach's Sundays
  const ospreys = repTeams.find(t => t.slug === 'u13-ospreys');
  const ospSeason = ospreys ? seasons.find(s => s.team_id === ospreys.id && s.status === 'active') : null;
  const isHead = !!ospSeason && !!coachUser && heads.some(h => h.program_year_id === ospSeason.id && h.user_id === coachUser.id);
  const evs = ospreys ? await one('Ospreys events', db.from('rep_team_events').select('starts_at, event_type').eq('team_id', ospreys.id).eq('org_id', ORG).neq('status', 'cancelled')
    .gte('starts_at', new Date(Date.parse(`${SUNDAYS[0]}T00:00:00Z`) - 86400000).toISOString()).lte('starts_at', new Date(Date.parse(`${SUNDAYS.at(-1)}T23:59:59Z`) + 86400000).toISOString())) : [];
  const onSundays = evs.filter(e => SUNDAYS.includes(clubDate(Date.parse(e.starts_at))));
  row('The coach seat', isHead ? `${REP_COACH.email}: head coach of U13 Ospreys; ${onSundays.filter(e => GAME_TYPES.includes(e.event_type)).length} game(s), ${onSundays.length} event(s) on the coming Sundays` : 'missing',
    'head coach of U13 Ospreys; no game and no practice on the coming Sundays', isHead && onSundays.length === 0);
  // house league
  const { season, u9 } = hl;
  row('House league season', season ? `"${season.name}", ${season.status}` : 'none', 'as it is (open)', !!season && !['completed', 'archived'].includes(season.status));
  if (u9) {
    const [regs, games, uses, used, hlSlots] = await Promise.all([
      one('U9 sign-ups', db.from('league_registrations').select('team_id').eq('org_id', ORG).eq('division_id', u9.id).eq('status', 'active')),
      one('U9 games', db.from('league_games').select('id').eq('division_id', u9.id)),
      one('U9 uses', db.from('league_slot_uses').select('slot_id').eq('org_id', ORG).eq('division_id', u9.id)),
      one('used slots', db.from('league_slot_uses').select('slot_id').eq('org_id', ORG).limit(10000)),
      one('house league slots', db.from('club_schedule_slot_programs').select('slot_id, club_schedule_slots!inner(starts_at)').eq('org_id', ORG).eq('program', 'house_league')
        .gte('club_schedule_slots.starts_at', new Date(Math.max(Date.now(), Date.parse(`${DEMO_DAY}T05:00:00Z`))).toISOString()).limit(10000)),
    ]);
    const usedIds = new Set(used.map(r => r.slot_id));
    const open = hlSlots.filter(s => !usedIds.has(s.slot_id)).length;
    row('U9', `teams ${u9.teams_published_at ? 'published' : 'not published'} (${regs.filter(r => r.team_id).length} of ${regs.length} accepted placed); ${games.length} games; game length ${u9.game_minutes ?? 'the whole slot'}; ${uses.length} slot(s) used for U9`,
      `published, every accepted child placed; no games; ${GAME_MINUTES} minutes; none used`, !!u9.teams_published_at && regs.every(r => r.team_id) && games.length === 0 && u9.game_minutes === GAME_MINUTES && uses.length === 0);
    row('House league\'s unused time', `${open} upcoming slot(s) not used yet`, 'some, for beat 3', open > 0);
  } else row('U9', 'no U9', 'four teams', false);
  // the parent
  const fam = await demoFamily(u9);
  if (fam) {
    const [user, sib] = await Promise.all([findUserByEmail(db, fam.email), one('sibling', db.from('rep_roster_players').select('child_id, team_id').eq('id', SIBLING.id).maybeSingle())]);
    const links = user ? await one('links', db.from('family_links').select('child_id, rep_team_id').eq('org_id', ORG).eq('user_id', user.id).eq('status', 'verified')) : [];
    const toU9 = links.some(l => l.child_id === fam.child_id), toRep = !!sib && links.some(l => l.child_id === sib.child_id && l.rep_team_id === sib.team_id && sib.team_id === ospreys?.id);
    row('Parent account', user ? `${fam.email}: ${links.length} verified link(s)${toU9 ? ', U9 child' : ''}${toRep ? ', Ospreys child' : ''}` : `${fam.email}: no account`,
      'verified links: a U9 child, an Ospreys child', !!user && links.length === 2 && toU9 && toRep);
    // read only: the money function keeps this column in step with the ledger lines (Your family reads the lines)
    const paid = (await one('U9 fee', db.from('league_registrations').select('registration_fee_paid').eq('id', fam.id).maybeSingle()))?.registration_fee_paid === true;
    row('The parent\'s U9 fee', paid ? 'received (Your family reads "Paid")' : 'owing (Your family reads "… to pay")', 'received', paid);
  } else row('Parent account', 'no U9 family qualifies', 'one', false);
  // no-mail addresses
  const [regMail, repMail] = await Promise.all([
    one('addresses', db.from('league_registrations').select('guardian_email, guardian_email_2').eq('org_id', ORG).in('season_id', await liveSeasons()).limit(5000)),
    one('rep addresses', db.from('rep_roster_players').select('guardian_email').eq('org_id', ORG)),
  ]);
  // reserved names: none receives mail
  const mailable = [...regMail.flatMap(r => [r.guardian_email, r.guardian_email_2]), ...repMail.map(r => r.guardian_email)].filter(e => e && !/\.(test|example|invalid|local|localhost)$/i.test(e));
  row('Email addresses', mailable.length ? `${mailable.length} address(es) that could receive mail` : 'every family address on a reserved no-mail name', 'none that receives mail', mailable.length === 0);
  console.table(rows);
  const bad = rows.filter(r => r.ok !== 'OK');
  console.log(bad.length ? `\n  ✗ ${bad.length} row(s) not ready: ${bad.map(r => r.what).join(', ')}` : '\n  ✓ every row OK');
  return { allOk: bad.length === 0, fam };
}

// ══ RUN ═════════════════════════════════════════════════════════════════════════════════════════════════════════
head(`Kestrel Bay demo layer · ${org.name} · database ${host} (dev)${COUNTS_ONLY ? ' · counts only' : TEARDOWN ? ' · teardown' : RESET_RUN ? ' · reset a run, then build' : ''}`);
if (TEARDOWN) { await teardown(); process.exit(0); }
if (RESET_RUN) await resetRun();
if (!COUNTS_ONLY) await build();
const { allOk, fam } = await counts();
if (!COUNTS_ONLY) {
  head('Seats (the standing UAT password)');
  console.log(`  Club admin   ${cfg.people.owner.email}      /${SLUG}/admin`);
  console.log(`  Rep coach    ${REP_COACH.email}      /${SLUG}/coaches`);
  if (fam) console.log(`  Parent       ${fam.email}      /family`);
}
process.exit(allOk ? 0 : 2);
