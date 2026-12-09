#!/usr/bin/env node
/**
 * seed-milton-followup-extras.mjs — layers the features released 2026-11-27 and 2026-12-01 onto the EXISTING Milton Bats demo
 * world (dev database, organization slug `milton-bats`) so a prospect who is emailed a link can SEE them. Additive and
 * idempotent: it never resets the world (that is `npm run demo:milton`), and a rerun deletes and recreates only the rows this
 * script made (fixed ids and marker words, listed per part below).
 *
 *   node scripts/seed-milton-followup-extras.mjs                       build or refresh everything (game day = today, Toronto)
 *   node scripts/seed-milton-followup-extras.mjs --dry-run             report what it would do; write nothing
 *   node scripts/seed-milton-followup-extras.mjs --game-day 2026-12-05 date the game-day games on that day
 *   node scripts/seed-milton-followup-extras.mjs --only=events,sponsors,photos,trades,schedule,closure,gameday   (a subset)
 *   node scripts/seed-milton-followup-extras.mjs --no-card             record the card-paid sponsor deal as a cheque instead
 *   node scripts/seed-milton-followup-extras.mjs --closure             ALSO close Kinsmen Park (a notice on the home page; off by default)
 *   node scripts/seed-milton-followup-extras.mjs --public-photos       accepted and does nothing: the team photo and banner go on the public pages by default
 *
 * ⏰ RE-RUN IT THE MORNING A LINK IS SENT. The game-day games are dated from the clock at the moment it runs (one live now, one
 * later today, one finished), and the closure and the schedule weeks are counted from today. Run it between about 5 a.m. and
 * 9 p.m. Toronto time, then send the link within the hour for "live now" to still read live.
 *
 * Parts (the letters are the owner's handout list):
 *   a  club events with free sign-ups: "Annual General Meeting" and "Year-End Banquet", on every rep team's schedule + the season
 *   b  sponsorships: 3 packages, last year's paid deals, this year's offers (Offer again), one deal paid by card, tournament strip
 *   c  club photos: free stock photos (no recognizable people; scripts/fixtures/milton-demo-photos, credits in CREDITS.md) sent by the
 *      rep coach, some chosen, a team photo on the U15 Rep Purple public page, a banner on the club home, one family's "No". A scene
 *      whose file is missing falls back to a drawn placeholder with a warning; if the team photo or the banner file is missing,
 *      nothing goes on a public page (drawings never do) and Milton's "test organization" mark goes back on.
 *   d  coach trades switched on for the winter dome schedule and one pending trade offer
 *   e  a draft schedule on part of a permit, a field split into two sides, a "teams at the same time" rule and a "never" rule
 *   f  a closed place (Kinsmen Park, no games there on those days, nobody emailed)
 *   g  game day on the public home page
 *   h  house-league scheduling is already in the world (nothing added)
 *
 * ⚠ DEV ONLY. Refuses any database that is not the dev project, any organization that is not Milton made by the prospect-demo
 * seed. Sends no email and no push: the CASL/offer records are written as history, the Stripe object is a TEST-mode payment on
 * the club's connected TEST account, and every address is a `.local` one.
 */
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdtempSync, writeFileSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import nextEnv from '@next/env';
import { createClient } from '@supabase/supabase-js';
import { findUserByEmail } from './lib/fixture-user.mjs';
import { addDays, onOrAfter, torontoInstant, minutesLater } from './lib/prospect-demo-world.mjs';
import cfg from './prospect-demo.milton.config.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const DEV_HOST = 'npgnrxaitgbtbtvvykto.supabase.co';
const SLUG = 'milton-bats';

// ── arguments ───────────────────────────────────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const DRY = argv.includes('--dry-run');
const NO_CARD = argv.includes('--no-card');
// Owner 2026-12-01: the home page's notices push the banner down, so the demo shows NO notices (no closed park, no club
// notice) until that layout is dealt with. `--closure` brings the closed-park notice back.
const SHOW_CLOSURE = argv.includes('--closure');
// Owner 2026-12-01: the drawn placeholder pictures must not show on Milton's public pages, and the real stock photos should.
// So the team photo and the banner go public whenever their files are in scripts/fixtures/milton-demo-photos (see partPhotos);
// `--public-photos` is still accepted (in `known` below) for old command lines and does nothing.
const PHOTO_DIR = join(ROOT, 'scripts', 'fixtures', 'milton-demo-photos');
const flagVal = (name) => { const i = argv.indexOf(name); if (i >= 0) return argv[i + 1]; const a = argv.find(x => x.startsWith(`${name}=`)); return a ? a.slice(name.length + 1) : null; };
const ALL = ['events', 'sponsors', 'photos', 'trades', 'schedule', 'closure', 'gameday'];
const ONLY = flagVal('--only') ? flagVal('--only').split(',').map(s => s.trim()) : ALL;
for (const o of ONLY) if (!ALL.includes(o)) { console.error(`✗ Unknown part "${o}". Known: ${ALL.join(', ')}.`); process.exit(1); }
const known = new Set(['--closure', '--dry-run', '--no-card', '--game-day', '--only', '--public-photos']);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (known.has(a)) { if (a === '--game-day' || a === '--only') i++; continue; }
  if (a.startsWith('--only=') || a.startsWith('--game-day=')) continue;
  console.error(`✗ Unknown argument: ${a}`); process.exit(1);
}
const toronto = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(d);
const TODAY = toronto();
const GAME_DAY = flagVal('--game-day') ?? TODAY;
if (!/^\d{4}-\d{2}-\d{2}$/.test(GAME_DAY) || Number.isNaN(Date.parse(`${GAME_DAY}T12:00:00Z`))) { console.error('✗ --game-day must be YYYY-MM-DD.'); process.exit(1); }

// ── safety: dev only (loaded the way the walk fixtures load it, with an explicit host guard) ────────────────────────
nextEnv.loadEnvConfig(ROOT, true); // dev mode: .env.local wins, .env.production.local is never read
let host = '';
try { host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host; } catch { host = '(unreadable)'; }
if (host !== DEV_HOST) { console.error(`✗ Refusing to run: the Supabase host is ${host}, not the dev project (${DEV_HOST}). Nothing was written.`); process.exit(1); }
if (process.env.ALLOW_LOCAL_PROD_SUPABASE === 'true') { console.error('✗ Refusing to run: ALLOW_LOCAL_PROD_SUPABASE is set.'); process.exit(1); }
if (!process.env.SUPABASE_SERVICE_ROLE_KEY) { console.error('✗ SUPABASE_SERVICE_ROLE_KEY is missing from .env.local.'); process.exit(1); }

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const die = (label, error) => { if (error) { console.error(`✗ ${label}: ${error.message ?? error}`); process.exit(1); } };
const must = async (label, q) => { const { data, error } = await q; die(label, error); return data; };
const ok = (m) => console.log(`  ✓ ${m}`);
const note = (m) => console.log(`  · ${m}`);
const warn = (m) => console.warn(`  ⚠ ${m}`);
const head = (m) => console.log(`\n── ${m} ${'─'.repeat(Math.max(0, 74 - m.length))}`);
const tmp = mkdtempSync(join(tmpdir(), 'milton-followup-'));
process.on('exit', () => { try { rmSync(tmp, { recursive: true, force: true }); } catch { /* best effort */ } });
/** A stable uuid for `key` inside this script's own namespace (fixed ids, so a rerun finds exactly its own rows). */
const sid = (key) => {
  const h = crypto.createHash('sha1').update(`${SLUG}:followup:${key}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const isoNow = () => new Date().toISOString();
const dayDiff = (a, b) => Math.round((Date.parse(`${a}T12:00:00Z`) - Date.parse(`${b}T12:00:00Z`)) / 86400000);

// ── the club, and who is in it ──────────────────────────────────────────────────────────────────────────────────
const org = await must('find org', db.from('organizations').select('id, name, internal_notes, is_test_organization').eq('slug', SLUG).maybeSingle());
if (!org) { console.error(`✗ ${SLUG} does not exist on dev. Run npm run demo:milton first.`); process.exit(1); }
if (!String(org.internal_notes ?? '').includes('seed-prospect-demo.mjs')) { console.error(`✗ Refusing to touch ${SLUG}: it was not made by the prospect-demo seed.`); process.exit(1); }
const ORG = org.id;
const ownerUser = await findUserByEmail(db, cfg.people.owner.email);
const adminUser = await findUserByEmail(db, cfg.people.admin.email);
const repCoach = await findUserByEmail(db, cfg.repPeople.headCoach.email);
if (!ownerUser || !adminUser || !repCoach) { console.error('✗ The Milton demo accounts are missing. Run npm run demo:milton first.'); process.exit(1); }
const OWNER = ownerUser.id;

head(`Milton follow-up extras · ${TODAY} (Toronto)${DRY ? ' · DRY RUN (nothing is written)' : ''}`);
console.log(`  database: ${host} (dev) · organization ${ORG} · parts: ${ONLY.join(', ')}`);

const venues = Object.fromEntries((await must('venues', db.from('org_venues').select('id, name, address').eq('org_id', ORG))).map(v => [v.name, v]));
const season = await must('season', db.from('league_seasons').select('id, name, slug').eq('org_id', ORG).eq('slug', cfg.season.slug).maybeSingle());
const repTeams = await must('rep teams', db.from('rep_teams').select('id, name, slug').eq('org_id', ORG));
const repTeam = (name) => { const t = repTeams.find(x => x.name === `Milton Bats ${name}`); if (!t) die('rep team', { message: `Milton Bats ${name} is missing` }); return t; };
const results = []; // [part, what]

// ── product code (TypeScript) loaded the way the walk fixtures load it, only when a part needs it ─────────────────────
let jitiLoad = null;
function product(rel) {
  if (!jitiLoad) {
    const stub = join(tmp, 'server-only-stub.cjs'); writeFileSync(stub, 'module.exports = {};');
    const sharp = require('sharp'); sharp.default = sharp; globalThis.__followSharp = sharp;
    const shim = join(tmp, 'sharp-shim.cjs'); writeFileSync(shim, 'module.exports = { default: globalThis.__followSharp };');
    jitiLoad = require('jiti')(join(ROOT, 'scripts', 'seed-milton-followup-extras.mjs'), {
      alias: { '@': ROOT, 'server-only': stub, sharp: shim }, interopDefault: false, esmResolve: true, cache: false,
    });
  }
  return jitiLoad(join(ROOT, rel));
}

// ═══ a · CLUB EVENTS ═══════════════════════════════════════════════════════════════════════════════════════════════
const EVENTS = [
  { key: 'banquet', name: 'Year-End Banquet', kind: 'banquet', startsOn: '2026-12-17', start: '18:00', end: '21:00', venue: 'Lions Park', spots: 80, closes: '2026-12-12', families: 6, withKids: true,
    about: 'Dinner, awards and a thank-you to our volunteers. Everyone in the Milton Bats family is welcome. Sign up so we can count chairs.' },
  { key: 'agm', name: 'Annual General Meeting', kind: 'agm', startsOn: '2027-01-27', start: '19:00', end: '20:30', venue: 'Kinsmen Park', spots: null, closes: '2027-01-22', families: 5, withKids: false,
    about: 'Our yearly meeting: the president’s report, the budget, and the vote for next year’s board. Members and parents are welcome. Sign up to tell us you are coming.' },
];
async function partEvents() {
  head('a · Club events (free sign-ups)');
  const registrations = await must('guardians', db.from('league_registrations').select('guardian_first_name, guardian_last_name, guardian_email, player_first_name, player_last_name')
    .eq('org_id', ORG).eq('status', 'active').like('guardian_email', '%@miltonfamilies.local').order('guardian_email').order('player_first_name'));
  const families = [];
  for (const r of registrations) {
    let f = families.find(x => x.email === r.guardian_email);
    if (!f) families.push(f = { email: r.guardian_email, first: r.guardian_first_name, last: r.guardian_last_name, kids: [] });
    f.kids.push(r.player_first_name);
  }
  const rows = [];
  let written = 0;
  for (const [ei, e] of EVENTS.entries()) {
    if (dayDiff(e.startsOn, TODAY) < 0) warn(`${e.name} is dated ${e.startsOn}, which has passed: its sign-ups are closed. Edit EVENTS in this script.`);
    const venue = venues[e.venue];
    const row = { org_id: ORG, name: e.name, kind: e.kind, starts_on: e.startsOn, ends_on: e.startsOn, all_day: false, start_time: e.start, end_time: e.end,
      org_venue_id: venue.id, location: venue.name, location_address: venue.address, shown_to: 'everyone', about: e.about, signups_on: true,
      signup_spots: e.spots, signup_closes_on: e.closes, cancelled_at: null };
    const prior = await must('find event', db.from('club_events').select('id').eq('org_id', ORG).eq('name', e.name).order('created_at').limit(1).maybeSingle());
    let id = prior?.id ?? null;
    if (DRY) { note(`${e.name} ${e.startsOn} ${e.start}: ${prior ? 'would be updated' : 'would be created'}; ${e.families} families would sign up`); continue; }
    if (id) await must('update event', db.from('club_events').update(row).eq('org_id', ORG).eq('id', id));
    else id = (await must('insert event', db.from('club_events').insert(row).select('id').single())).id;
    // Listed on every rep team's schedule and on the current house-league season (the event window's "Also on these schedules").
    const listed = await db.rpc('club_event_listing_set', { p_org: ORG, p_event: id, p_rep: [], p_seasons: season ? [{ seasonId: season.id, divisionIds: null }] : [] });
    die('club_event_listing_set', listed.error);
    // Sign-ups: the product's own function. A family already signed up is left alone, so a rerun adds none.
    const have = await must('signups', db.from('club_event_signups').select('contact_email').eq('org_id', ORG).eq('event_id', id).eq('state', 'coming'));
    const haveEmails = new Set(have.map(h => h.contact_email));
    const pool = families.slice(ei * 20 + 3).filter((_, i) => i % 7 === 0).slice(0, e.families);
    for (const f of pool) {
      if (haveEmails.has(f.email)) continue;
      const people = [{ firstName: f.first, lastName: f.last, child: false }, ...(e.withKids ? f.kids.slice(0, 2).map(k => ({ firstName: k, lastName: f.last, child: true })) : [])];
      const ref = `M${crypto.createHash('sha1').update(`${e.key}:${f.email}`).digest('hex').slice(0, 5).toUpperCase()}`;
      const placed = await db.rpc('club_event_signup_place', { p_org: ORG, p_event: id, p_ref: ref, p_contact: { name: `${f.first} ${f.last}`, email: f.email }, p_people: people, p_answers: [] });
      die(`sign-up ${f.last}`, placed.error);
      written++;
    }
    const address = await must('address', db.from('club_event_addresses').select('slug').eq('org_id', ORG).eq('event_id', id).maybeSingle());
    const comingNow = (await must('count', db.from('club_event_signups').select('id').eq('org_id', ORG).eq('event_id', id).eq('state', 'coming'))).length;
    rows.push({ name: e.name, id, slug: address?.slug, coming: comingNow });
    ok(`${e.name} · ${e.startsOn} ${e.start} · ${venue.name} · free, ${e.spots ? `${e.spots} spots` : 'no limit'} · ${comingNow} sign-ups · public page /${SLUG}/events/${address?.slug}`);
    results.push(['events', `${e.name}: /${SLUG}/events/${address?.slug} (${comingNow} sign-ups)`]);
  }
  if (!DRY) note(`${written} new sign-ups written this run (fictional @miltonfamilies.local families; no confirmation email was sent)`);
}

// ═══ b · SPONSORSHIPS ══════════════════════════════════════════════════════════════════════════════════════════════
const TOUR = { slug: cfg.tournament.slug };
async function partSponsors() {
  head('b · Sponsorships');
  const sponsors = await must('sponsors', db.from('club_sponsors').select('id, name, contact_email, contact_name').eq('org_id', ORG).order('position'));
  const S = Object.fromEntries(sponsors.map(s => [s.name, s]));
  const need = ['Main Street Physio & Sport', 'Escarpment Indoor Dome', 'Halton Hardware & Supply'];
  for (const n of need) if (!S[n]) { warn(`${n} is not one of the club's sponsors: skipping the sponsorship part.`); return; }
  const tour = await must('tournament', db.from('tournaments').select('id, name, status').eq('org_id', ORG).eq('slug', TOUR.slug).maybeSingle());
  const thisYear = Number(TODAY.slice(0, 4)), lastYear = thisYear - 1;
  const contacts = {
    'Main Street Physio & Sport': { name: 'Alana Brooks', email: 'alana@mainstreetphysio.local' },
    'Escarpment Indoor Dome': { name: 'Dome bookings desk', email: 'bookings@escarpment-dome.local' },
    'Halton Hardware & Supply': { name: 'Dev Patel', email: 'accounts@halton-hardware.local' },
  };
  const PK = {
    club: { id: sid('pkg-club'), name: 'Club partner', price: 1500, place_kind: 'club', logo_on_site: true, how_many: null,
      items: [{ id: 'sp-banner', text: 'A banner at Sam Sherritt Park' }, { id: 'sp-thanks', text: 'A thank-you in our spring newsletter' }] },
    tour: { id: sid('pkg-tour'), name: 'Battle of the Bats sponsor', price: 750, place_kind: 'tournament', logo_on_site: true, how_many: 8,
      items: [{ id: 'sp-tent', text: 'A tent by the main diamond on tournament day' }] },
    banner: { id: sid('pkg-banner'), name: 'Field banner', price: 300, place_kind: 'club', logo_on_site: false, how_many: 6, items: [{ id: 'sp-sign', text: 'A banner on the outfield fence' }] },
  };
  const dealRows = [
    // last year, paid
    { key: 'L1', sponsor: 'Main Street Physio & Sport', pkg: 'club', amount: 1250, offered: `${lastYear}-02-18`, paid: `${lastYear}-03-05`, method: 'cheque', endsOn: `${lastYear}-12-31`, invoice: 901 },
    { key: 'L2', sponsor: 'Escarpment Indoor Dome', pkg: 'banner', amount: 300, offered: `${lastYear}-02-18`, paid: `${lastYear}-03-12`, method: 'etransfer', endsOn: `${lastYear}-12-31`, invoice: 902 },
    { key: 'L3', sponsor: 'Halton Hardware & Supply', pkg: 'tour', amount: 600, offered: `${lastYear}-03-01`, paid: `${lastYear}-03-20`, method: 'cheque', endsOn: `${lastYear}-09-30`, invoice: 903, tournament: true },
  ];
  if (DRY) {
    note(`3 packages (${Object.values(PK).map(p => p.name).join(', ')}) · ${dealRows.length} paid ${lastYear} deals · 1 Offer again to Main Street Physio · 1 card-paid ${thisYear} deal (Halton Hardware, Battle of the Bats${tour ? '' : ' MISSING'}) · Escarpment left un-replaced so Offer again shows it`);
    return;
  }
  // Business contacts (only where blank; the names never change).
  for (const [name, c] of Object.entries(contacts)) {
    const s = S[name];
    if (!s.contact_email) await must('sponsor contact', db.from('club_sponsors').update({ contact_name: c.name, contact_email: c.email, updated_at: isoNow() }).eq('id', s.id).eq('org_id', ORG));
    s.contact_email = s.contact_email ?? c.email;
  }
  // Packages (found by id; the club's own packages are never touched).
  for (const p of Object.values(PK)) {
    const row = { org_id: ORG, name: p.name, price: p.price, place_kind: p.place_kind, logo_on_site: p.logo_on_site, how_many: p.how_many, items: p.items, shows_until: `${thisYear + 1}-08-31`, created_by: OWNER };
    const have = await must('package', db.from('club_sponsorship_packages').select('id').eq('org_id', ORG).eq('id', p.id).maybeSingle());
    if (have) await must('package update', db.from('club_sponsorship_packages').update({ ...row, updated_at: isoNow() }).eq('id', p.id).eq('org_id', ORG));
    else await must('package insert', db.from('club_sponsorship_packages').insert({ id: p.id, ...row }));
  }
  ok(`3 packages: ${Object.values(PK).map(p => `${p.name} $${p.price}`).join(' · ')}`);

  // The fiscal years the old payments land in (the books open them as needed).
  for (const y of [lastYear, thisYear]) die(`fiscal year ${y}`, (await db.rpc('club_fiscal_year_ensure', { p_org: ORG, p_day: `${y}-06-15` })).error);

  const by = { id: OWNER, name: cfg.people.owner.name };
  const mine = [...dealRows.map(d => sid(`deal-${d.key}`)), sid('deal-T1'), sid('deal-T2')];
  const existing = await must('deals', db.from('club_sponsor_deals').select('id, state').eq('org_id', ORG).in('id', mine));
  const stateOf = new Map(existing.map(d => [d.id, d.state]));
  async function insertDeal(d, extra) {
    const p = PK[d.pkg], s = S[d.sponsor], c = contacts[d.sponsor];
    const row = { id: sid(`deal-${d.key}`), org_id: ORG, sponsor_id: s.id, package_id: p.id, package_name: p.name, package_items: p.items, logo_on_site: p.logo_on_site, place_kind: p.place_kind,
      target_id: p.place_kind === 'tournament' ? tour?.id ?? null : null, target_name: p.place_kind === 'tournament' ? (tour?.name ?? 'Battle of the Bats') : null, ends_on: d.endsOn, amount: d.amount, charge_tax: false,
      offered_on: d.offered, offered_at: `${d.offered}T15:00:00Z`, offered_by: OWNER, offered_by_name: by.name, offered_to: c.email, emailed_at: `${d.offered}T15:00:00Z`, ...extra };
    await must(`deal ${d.key}`, db.from('club_sponsor_deals').insert(row));
  }
  const invoiced = (d) => ({ state: 'invoiced', invoice_year: Number(d.offered.slice(0, 4)), invoice_seq: d.invoice, invoiced_at: `${d.offered}T15:00:00Z`, invoiced_on: d.offered, due_on: d.offered, total: d.amount,
    business_name: d.sponsor, contact_name: contacts[d.sponsor].name, contact_email: contacts[d.sponsor].email });
  let paidOld = 0;
  for (const d of dealRows) {
    if (stateOf.has(sid(`deal-${d.key}`))) continue;
    await insertDeal(d, invoiced(d));
    const paid = await db.rpc('club_sponsor_deal_pay', { p_org: ORG, p_deal: sid(`deal-${d.key}`), p_amount: d.amount, p_on: d.paid, p_method: d.method, p_reference: String(2000 + d.invoice), p_note: null, p_actor: OWNER, p_actor_name: by.name });
    die(`pay ${d.key}`, paid.error);
    paidOld++;
  }
  ok(`${lastYear} deals: ${dealRows.map(d => `${d.sponsor.split(' ')[0]} ${PK[d.pkg].name} $${d.amount}`).join(' · ')} — all paid (${paidOld} written this run)`);

  // This year: Main Street Physio is offered again, the way "Offer again" makes it: a new offered deal, emailed (recorded as history,
  // never sent) with the CASL record "kind: again" and the reason the club may write to them (they paid last year).
  const t1 = { key: 'T1', sponsor: 'Main Street Physio & Sport', pkg: 'club', amount: 1500, offered: addDays(TODAY, -2), endsOn: `${thisYear + 1}-08-31` };
  if (!stateOf.has(sid('deal-T1'))) {
    await insertDeal(t1, { state: 'offered' });
    const deals = product('lib/club-sponsorship-deals-server.ts');
    await deals.recordOfferEmail(ORG, sid('deal-T1'), { email: contacts[t1.sponsor].email, businessName: t1.sponsor, reason: 'paid_recently', reasonOn: dealRows[0].paid, kind: 'again', by });
  }
  ok(`${thisYear} offer: Main Street Physio & Sport offered "${PK.club.name}" $${t1.amount} again (an Offer again deal, waiting for their answer)`);
  note(`Escarpment Indoor Dome and Halton Hardware's ${lastYear} deals: Halton is replaced by the card deal below; Escarpment is left alone, so the Offer again callout still lists it`);

  // This year, paid by card: an invoice, a real Stripe TEST payment on the club's connected TEST account, landed by the database's own step.
  const t2 = { key: 'T2', sponsor: 'Halton Hardware & Supply', pkg: 'tour', amount: 750, offered: addDays(TODAY, -12), endsOn: `${thisYear + 1}-12-31`, invoice: 904, tournament: true };
  let cardNote = 'recorded as a CHEQUE (--no-card)';
  if (stateOf.get(sid('deal-T2')) !== 'paid') {
    if (!stateOf.has(sid('deal-T2'))) await insertDeal(t2, { ...invoiced(t2), pay_method: NO_CARD ? 'cheque' : 'card' });
    const dealId = sid('deal-T2');
    let landed = false;
    if (!NO_CARD) {
      try { landed = await payByCard(dealId, t2, tour); cardNote = landed ? 'paid by CARD (Stripe test payment on the club’s connected test account), so Refund is offered' : cardNote; }
      catch (e) { warn(`the card payment could not be made (${e instanceof Error ? e.message : e}); recording a cheque instead`); }
    }
    if (!landed) {
      cardNote = 'recorded as a CHEQUE (the card payment could not be made)';
      const paid = await db.rpc('club_sponsor_deal_pay', { p_org: ORG, p_deal: dealId, p_amount: t2.amount, p_on: addDays(TODAY, -10), p_method: 'cheque', p_reference: '2904', p_note: null, p_actor: OWNER, p_actor_name: by.name });
      die('pay T2', paid.error);
    }
  } else {
    const pay = await must('card payment', db.from('club_sponsor_deal_payments').select('method').eq('deal_id', sid('deal-T2')).is('voided_at', null).maybeSingle());
    cardNote = pay?.method === 'card' ? 'paid by CARD (already there)' : `recorded as ${pay?.method ?? 'a payment'}`;
  }
  // The place a paid logo deal makes (the product writes it in syncDealPlace), plus two typed places so the strip has three.
  if (tour) {
    const haveDealPlace = await must('deal place', db.from('club_sponsor_places').select('id').eq('deal_id', sid('deal-T2')).maybeSingle());
    if (!haveDealPlace) await must('deal place', db.from('club_sponsor_places').insert({ org_id: ORG, sponsor_id: S['Halton Hardware & Supply'].id, kind: 'tournament', target_id: tour.id, ends_on: null, source: 'deal', deal_id: sid('deal-T2') }));
    for (const n of ['Main Street Physio & Sport', 'Escarpment Indoor Dome']) {
      const typed = await must('typed place', db.from('club_sponsor_places').select('id').eq('org_id', ORG).eq('sponsor_id', S[n].id).eq('kind', 'tournament').eq('target_id', tour.id).maybeSingle());
      if (!typed) await must('typed place', db.from('club_sponsor_places').insert({ org_id: ORG, sponsor_id: S[n].id, kind: 'tournament', target_id: tour.id, ends_on: null, source: 'typed' }));
    }
    ok(`${tour.name}: sponsors strip on its public page (Halton Hardware from the paid deal, Main Street Physio and Escarpment Indoor Dome typed)`);
  } else warn('Battle of the Bats does not exist: no tournament strip.');
  ok(`${thisYear} deal: Halton Hardware & Supply · ${PK.tour.name} $750 · ${cardNote}`);
  results.push(['sponsors', `3 packages; ${lastYear} deals paid; Main Street Physio offered again; Halton Hardware ${cardNote}`]);
}

/** Pay the deal by card: a real Stripe TEST payment on the club's connected TEST account, then the database's landing step. */
async function payByCard(dealId, d, tour) {
  const key = process.env.STRIPE_SECRET_KEY ?? '';
  // Live or test is decided in one place (lib/stripe-mode.ts), never by a prefix test of a script's own.
  if (!product('lib/stripe-mode.ts').stripeKeyIsTest(key)) throw new Error('not a Stripe test key');
  const account = await must('payment account', db.from('org_payment_accounts').select('stripe_account_id, livemode, card_payments_status, disconnected_at').eq('org_id', ORG).maybeSingle());
  if (!account || account.livemode || account.disconnected_at || account.card_payments_status !== 'active') throw new Error('the club has no active TEST card account');
  const Stripe = require('stripe');
  const stripe = new Stripe(key);
  const opId = sid('online-payment-T2');
  const old = await must('online payment', db.from('online_payments').select('id, status').eq('id', opId).maybeSingle());
  if (!old) {
    const total = d.amount;
    await must('online payment', db.from('online_payments').insert({ id: opId, org_id: ORG, stripe_account_id: account.stripe_account_id, flow: 'sponsorship', sponsor_deal_id: dealId, scope: 'full',
      description: `${d.sponsor} — Battle of the Bats sponsor`, payer_email: 'accounts@halton-hardware.local', base_amount: total, fee_amount: 0, application_fee_amount: 0, total_amount: total,
      fee_payer: 'club', fee_pct: 0, fee_flat: 0, rail: 'card', livemode: false, status: 'open', refund_policy: 'Sponsorships are refunded on request.' }));
  }
  const pi = await stripe.paymentIntents.create({
    amount: Math.round(d.amount * 100), currency: 'cad', payment_method: 'pm_card_bypassPending', confirm: true,
    automatic_payment_methods: { enabled: true, allow_redirects: 'never' }, description: `Milton demo: ${d.sponsor}`,
    metadata: { online_payment_id: opId, sponsor_deal_id: dealId, milton_followup_demo: '1' },
  }, { stripeAccount: account.stripe_account_id, idempotencyKey: `milton-followup-${opId}` });
  const ch = await stripe.charges.retrieve(pi.latest_charge, {}, { stripeAccount: account.stripe_account_id });
  const card = ch.payment_method_details?.card;
  const land = await db.rpc('club_sponsor_card_land', { p_online_payment: opId, p_paid_at: new Date(pi.created * 1000).toISOString(), p_payment_intent: pi.id, p_charge: ch.id, p_brand: card?.brand ?? null, p_last4: card?.last4 ?? null });
  if (land.error) throw new Error(land.error.message);
  void tour;
  return true;
}

// ═══ c · CLUB PHOTOS ═══════════════════════════════════════════════════════════════════════════════════════════════
const SCENES = [
  { n: 1, file: 'team-photo.jpg', title: 'U15 Purple · Fall Classic', sub: 'Team photo day', colour: '#47156C', label: 'team_photo', fate: 'place', daysAgo: 21 },
  { n: 2, file: 'game-action.jpg', title: 'U15 Purple · Fall Classic', sub: 'Game 2, bottom of the 7th', colour: '#1f4e79', label: 'win', fate: 'kept', daysAgo: 20 },
  { n: 3, file: 'dome-practice.jpg', title: 'Winter dome · Sunday', sub: 'Field 3, warm-up', colour: '#2e6b5e', label: 'club_event', fate: 'kept', daysAgo: 12 },
  { n: 4, file: 'road-trip.jpg', title: 'Tournament trip · Buffalo', sub: 'The bus, early morning', colour: '#8a5a2b', label: 'tournament_trip', fate: 'kept', daysAgo: 30 },
  { n: 5, file: 'bottle-drive.jpg', title: 'Fall bottle drive', sub: 'Saturday route', colour: '#7a3b69', label: 'win', fate: 'kept', daysAgo: 40 },
  { n: 6, file: 'rainy-practice.jpg', title: 'Rainy practice', sub: 'Sherwood Park', colour: '#555f66', label: null, fate: 'pass', daysAgo: 16 },
  { n: 7, file: 'batting-cage.jpg', title: 'Dome · Field 5', sub: 'Hitting circuit', colour: '#3b6f6a', label: null, fate: 'wait', daysAgo: 4 },
  { n: 8, file: 'banquet.jpg', title: 'Year-end banquet', sub: 'Decorations', colour: '#8c3d3d', label: null, fate: 'wait', daysAgo: 2 },
];
async function partPhotos() {
  head('c · Club photos');
  if (!process.env.CLUB_PHOTOS_ENABLED || process.env.CLUB_PHOTOS_ENABLED !== 'true') { warn('CLUB_PHOTOS_ENABLED is not "true" in .env.local: the photo functions would refuse. Skipping photos.'); return; }
  const team = repTeam('U15 Rep Purple');
  const year = await must('program year', db.from('rep_program_years').select('id, year, name').eq('team_id', team.id).eq('status', 'active').maybeSingle());
  if (!year) { warn('U15 Rep Purple has no live season: skipping photos.'); return; }
  const roster = await must('roster', db.from('rep_roster_players').select('id, player_first_name, player_last_name, guardian_first_name, guardian_last_name, guardian_email, display_order').eq('team_id', team.id).eq('program_year_id', year.id).eq('status', 'active').order('display_order'));
  if (DRY) { note(`${SCENES.length} stock photos (drawn placeholder only for a missing file) from ${cfg.repPeople.headCoach.email} for U15 Rep Purple (${SCENES.filter(s => s.fate !== 'wait' && s.fate !== 'pass').length} chosen, 1 on the team page, 1 passed, 2 waiting) + 1 club banner upload; ${roster.length} roster answers (11 Yes, 1 No)`); return; }
  const photosLib = product('lib/club-photos.ts');
  const clubLib = product('lib/club-photos-club.ts');
  const answersLib = product('lib/club-photo-answers.ts');
  const words = product('lib/club-photo-words.ts');
  const sharp = globalThis.__followSharp;
  // The real stock photos (scripts/fixtures/milton-demo-photos). A missing file falls back to the drawn placeholder, with a warning.
  const stock = (name) => { const p = join(PHOTO_DIR, name); return existsSync(p) ? readFileSync(p) : null; };
  const stockBanner = stock('banner.jpg');
  const stockTeam = stock(SCENES.find(x => x.fate === 'place').file);
  // Drawings never go on a public page: the team photo and the banner go public only when both real files are there.
  const PUBLIC_PHOTOS = !!(stockBanner && stockTeam);
  if (!PUBLIC_PHOTOS) warn('banner.jpg or the team photo is missing from scripts/fixtures/milton-demo-photos: nothing will be placed on a public page.');
  const picture = (title, sub, colour) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1067">
      <rect width="1600" height="1067" fill="${colour}"/><rect x="0" y="760" width="1600" height="307" fill="#2f6b3a"/>
      <polygon points="800,640 1000,780 800,920 600,780" fill="#c8a165"/><circle cx="1330" cy="210" r="110" fill="#f4d35e"/>
      <text x="800" y="400" font-family="Arial, sans-serif" font-size="110" font-weight="700" fill="#ffffff" text-anchor="middle">${title.replace(/&/g, '&amp;')}</text>
      <text x="800" y="520" font-family="Arial, sans-serif" font-size="62" fill="#ffffff" text-anchor="middle">${sub}</text>
      <text x="800" y="1010" font-family="Arial, sans-serif" font-size="40" fill="#ffffff" text-anchor="middle">Milton Bats demo drawing · no people</text></svg>`)).jpeg({ quality: 85 }).toBuffer();

  // The families' answers: Yes for eleven, one written No (the product's own writer; it never emails). An answer already there is kept.
  const noIdx = 4;
  let answered = 0;
  for (const [i, p] of roster.entries()) {
    const current = await answersLib.effectivePhotoAnswer(p.id);
    if (current) continue;
    const res = await answersLib.recordClubPhotoAnswer({ orgId: ORG, club: org.name, teamId: team.id, programYearId: year.id, team: team.name, year: year.year, rosterPlayerId: p.id,
      answer: i === noIdx ? 'no' : 'yes', userId: OWNER, guardianName: `${p.guardian_first_name ?? 'Parent'} ${p.guardian_last_name ?? p.player_last_name}`.trim(), guardianEmail: null, writtenOn: addDays(TODAY, -(30 + i)) });
    if (!res.ok) throw new Error(`photo answer ${p.player_first_name}: ${res.reason}`);
    answered++;
  }
  const noPlayer = roster[noIdx];
  ok(`${roster.length} roster answers (${answered} written this run): 11 Yes, 1 No (${noPlayer ? 'the 5th player on the roster' : ''}); that player is never ticked in a photo`);

  // Our own photos only: remove what an earlier run made, then make them again.
  const fixed = SCENES.map(s => sid(`photo-${s.n}`));
  const bannerId = sid('photo-banner');
  const files = [...fixed, bannerId].map(id => photosLib.photoStoragePath(ORG, id));
  await db.storage.from(photosLib.CLUB_PHOTO_BUCKET).remove(files);
  await must('old photos', db.from('photos').delete().eq('org_id', ORG).in('id', [...fixed, bannerId]));
  for (const s of SCENES) {
    const id = sid(`photo-${s.n}`);
    const saved = await photosLib.savePhotoFile(ORG, id, stock(s.file) ?? (warn(`${s.file} is missing: drew a placeholder for scene ${s.n}`), await picture(s.title, s.sub, s.colour)));
    if (!saved.ok) throw new Error(`photo ${s.n}: ${saved.reason}`);
    const at = new Date(Date.now() - s.daysAgo * 86_400_000).toISOString();
    await must(`photo ${s.n}`, db.from('photos').insert({ id, org_id: ORG, team_id: team.id, program_year_id: year.id, rep_team_event_id: null, event_label: s.title, event_on: toronto(new Date(at)),
      sent_by_user_id: repCoach.id, sender_tick_at: at, sender_tick_version: words.PHOTO_SENDER_TICK_VERSION, storage_path: saved.storagePath, width: saved.width, height: saved.height, created_at: at }));
  }
  const unticked = noPlayer ? [noPlayer.id] : [];
  let chosen = 0, placedTeam = 0, passed = 0;
  for (const s of SCENES) {
    const id = sid(`photo-${s.n}`);
    if (s.fate === 'place' && PUBLIC_PHOTOS) { const r = await clubLib.chooseClubPhoto(ORG, id, OWNER, s.label, unticked, 'team_page'); if (r === 'placed') { placedTeam++; chosen++; } else warn(`photo ${s.n} came back "${r}", not placed`); }
    else if (s.fate === 'kept' || s.fate === 'place') { await clubLib.chooseClubPhoto(ORG, id, OWNER, s.label, s.label === 'team_photo' ? unticked : []); chosen++; }
    else if (s.fate === 'pass') passed += await clubLib.passClubPhotos(ORG, [id], OWNER);
  }
  // The club's own banner photo (no team), placed on the club home.
  let banner = false;
  if (PUBLIC_PHOTOS) {
  const bytes = stockBanner;
  const up = await clubLib.uploadClubPhoto({ orgId: ORG, userId: OWNER, clientKey: bannerId, file: { kind: 'none' }, bytes: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) });
  if (up.ok) {
    await must('banner label', db.from('photos').update({ label: 'club_event' }).eq('id', bannerId));
    const placed = await db.rpc('photo_place', { p_org_id: ORG, p_photo_id: bannerId, p_user_id: OWNER });
    die('photo_place banner', placed.error); banner = placed.data === 'placed';
  }
  }
  ok(`${SCENES.length} photos sent by ${cfg.repPeople.headCoach.name} (rep coach): ${chosen} chosen, ${placedTeam} on the U15 Rep Purple team page, ${passed} passed on, ${SCENES.filter(s => s.fate === 'wait').length} waiting; club banner ${banner ? 'placed on the club home' : 'NOT placed'}`);
  // The product never shows a TEST organization's photos on a public page (lib/club-photos.ts › clubSide). Milton was made as one
  // (no two-step requirement), so "photos on the public site" needs the mark off. The ONLY other thing the mark does is the two-step
  // rule, and Milton has neither two-step switch set, so nothing else changes. Re-running the world seed leaves it off.
  if (!PUBLIC_PHOTOS && org.is_test_organization === false) {
    // Nothing goes on a public page, so Milton goes back to how the world seed made it: a test organization.
    await must('test mark back on', db.from('organizations').update({ is_test_organization: true }).eq('id', ORG).eq('slug', SLUG));
    ok('Milton’s "test organization" mark is back ON (no public photos this run).');
  }
  if (PUBLIC_PHOTOS && org.is_test_organization) {
    await must('test mark off', db.from('organizations').update({ is_test_organization: false }).eq('id', ORG).eq('slug', SLUG));
    warn('Milton’s "test organization" mark was ON, which hides every photo from public pages. It is now OFF (the two-step switches are unset, so nothing else changes).');
  }
  results.push(['photos', `${chosen} chosen of ${SCENES.length}; ${PUBLIC_PHOTOS ? 'team photo + banner placed' : 'nothing on public pages'}; 1 family No`]);
}

// ═══ d · COACH TRADES ══════════════════════════════════════════════════════════════════════════════════════════════
async function partTrades() {
  head('d · Coach trades');
  // parts-ok: found by its exact name; the part itself is what this reads.
  const sched = await must('dome schedule', db.from('club_schedules').select('id, name, state, coach_trades_on, coach_gives_on, allocation_id').eq('org_id', ORG).eq('state', 'final').eq('name', cfg.dome.part1.name).maybeSingle());
  if (!sched) { warn(`"${cfg.dome.part1.name}" is not there: skipping trades.`); return; }
  const purple = repTeam('U15 Rep Purple');
  const white = repTeam('U15 Rep White');
  if (DRY) { note(`trades ${sched.coach_trades_on ? 'already on' : 'would be switched on'} for "${sched.name}"; one pending offer from U15 Rep Purple (${purple.name}) to a team that holds a like-for-like practice`); return; }
  const trade = product('lib/club-schedule-trade.ts');
  if (!sched.coach_trades_on) { const r = await trade.setCoachTrades({ orgId: ORG, scheduleId: sched.id, actorUserId: OWNER, on: true }); if (!r.ok) throw new Error(`trades switch: ${r.code}`); }
  ok(`coach trades are ON for "${sched.name}" (gives stay off: a give on this billed schedule would move money)`);
  const open = await must('open trades', db.from('club_schedule_trades').select('id, offering_team_id, state').eq('org_id', ORG).eq('schedule_id', sched.id).eq('state', 'open'));
  if (open.length) { ok(`${open.length} open offer(s) already there`); results.push(['trades', `trades on; ${open.length} open offer`]); return; }
  // The product's own pick: a practice of Purple's that is still ahead, and a like-for-like one on the other team.
  const events = await must('purple practices', db.from('rep_team_events').select('id, starts_at, club_schedule_slot_id').eq('org_id', ORG).eq('team_id', purple.id).eq('event_type', 'practice').eq('status', 'scheduled')
    .not('club_schedule_slot_id', 'is', null).gt('starts_at', new Date(Date.now() + 36 * 3_600_000).toISOString()).order('starts_at').limit(8));
  const teamsToTry = [white, repTeam('U15 Select Purple'), repTeam('U15 Select White'), repTeam('U13 Rep White')];
  for (const give of events) {
    const ch = await trade.tradeChoices(ORG, purple.id, give.id, undefined, false);
    if (!ch.ok) continue;
    const choice = ch.choices.find(c => teamsToTry.some(t => t.id === c.teamId)) ?? ch.choices[0];
    if (!choice) continue;
    const offered = await trade.offerTrade({ orgId: ORG, teamId: purple.id, actorUserId: repCoach.id, giveEventId: give.id, takeEventId: choice.id, cadence: 'one',
      note: 'Our hitters are away on the 14th. Happy to take your later time?', canMoney: false });
    if (offered.ok) {
      const asked = repTeams.find(t => t.id === offered.askedTeamId);
      ok(`pending trade offer: ${purple.name} offered a practice to ${asked?.name} (no notice was sent; the asked coach sees it on their team schedule)`);
      results.push(['trades', `trades on; one open offer ${purple.name} → ${asked?.name}`]);
      return;
    }
  }
  warn('no like-for-like pair was found for U15 Rep Purple; trades are on but there is no pending offer.');
  results.push(['trades', 'trades on; NO pending offer (no valid pair found)']);
}

// ═══ e · SCHEDULE: part of a permit, a split field, same-time and never-together rules ═════════════════════════════════
const SCHED_NAME = 'Winter dome weeknights (draft)';
const PERMIT_NAME = 'Dome weeknights, winter 2027';
async function partSchedule() {
  head('e · A schedule on part of a permit, split fields, and team rules');
  const dome = venues[cfg.dome.venue.name];
  if (!dome) { warn('the dome venue is missing: skipping schedule.'); return; }
  const wanted = { u11rp: repTeam('U11 Rep Purple'), u11rw: repTeam('U11 Rep White'), u11sp: repTeam('U11 Select Purple'), u13rw: repTeam('U13 Rep White'), u13sw: repTeam('U13 Select White'),
    u15sp: repTeam('U15 Select Purple'), u15sw: repTeam('U15 Select White') };
  const teamIds = Object.values(wanted).map(t => t.id);
  const fields = Object.fromEntries((await must('fields', db.from('org_venue_facilities').select('id, name, sections').eq('org_venue_id', dome.id))).map(f => [f.name, f]));
  const wed = (n) => onOrAfter(addDays(TODAY, 7), 3) && addDays(onOrAfter(addDays(TODAY, 7), 3), 7 * n);
  const firstWed = onOrAfter(addDays(TODAY, 7), 3);
  const weeks = Array.from({ length: 6 }, (_, k) => addDays(firstWed, 7 * k));
  void wed;
  if (DRY) { note(`permit "${PERMIT_NAME}" (dome Fields 1–4, Wednesdays 6–9 p.m.) · draft "${SCHED_NAME}" ${weeks[0]} – ${weeks.at(-1)} using only Fields 1–3 of it + "Field 7" split into two sides · rule: U11 Rep Purple, U11 Rep White and U11 Select Purple at the same time (week 4: a day off; week 5: apart) · rule: U13 Rep White never at the same time as U13 Select White`); return; }

  // A spare field in the dome, split into two sides (the venue library's "Split" setting). Never one of Fields 1–6.
  if (!fields['Field 7']) {
    fields['Field 7'] = await must('add Field 7', db.from('org_venue_facilities').insert({ org_venue_id: dome.id, org_id: ORG, name: 'Field 7', facility_type: 'field', display_order: 6, sections: 2 }).select('id, name, sections').single());
  } else if (fields['Field 7'].sections !== 2) {
    await must('split Field 7', db.from('org_venue_facilities').update({ sections: 2 }).eq('id', fields['Field 7'].id));
  }
  const F = (n) => fields[`Field ${n}`].id;

  // The permit: Fields 1–4, Wednesday evenings (a weeknight of the dome's own, clear of the Sunday winter permit).
  let permit = await must('permit', db.from('org_permits').select('id, starts_on, ends_on').eq('org_id', ORG).eq('name', PERMIT_NAME).maybeSingle());
  if (!permit) {
    const pid = await must('permit save', db.rpc('org_permit_save', { p_org: ORG, p_permit: null, p_actor: null, p_data: {
      name: PERMIT_NAME, issuerName: cfg.dome.permit.issuer, reference: 'ESC-WK27-0099', heldFor: 'club', startsOn: firstWed, endsOn: addDays(firstWed, 7 * 9), cost: 2160,
      notes: 'Weeknight dome time for the club’s younger rep and select teams. The draft schedule uses Fields 1 to 3 of it.',
      blocks: [{ venueId: dome.id, facilityIds: [1, 2, 3, 4].map(F), weekdays: [3], startTime: '18:00', endTime: '21:00' }], shares: [], datesOff: [] } }));
    permit = await must('permit', db.from('org_permits').select('id, starts_on, ends_on').eq('id', pid).single());
    ok(`permit "${PERMIT_NAME}" · dome Fields 1–4 · Wednesdays 6:00–9:00 p.m. · ${permit.starts_on} – ${permit.ends_on}`);
  } else note(`permit "${PERMIT_NAME}" already there (kept)`);
  // The schedule's weeks: the next six Wednesdays inside the permit.
  const permitWeeks = Array.from({ length: 10 }, (_, k) => addDays(permit.starts_on, 7 * k)).filter(d => d >= addDays(TODAY, 3) && d <= permit.ends_on).slice(0, 6);
  if (permitWeeks.length < 6) { warn(`only ${permitWeeks.length} Wednesdays of the permit are still ahead; the schedule will be short. Delete the permit "${PERMIT_NAME}" in the admin and rerun to move it forward.`); }
  const W = permitWeeks;

  // Remove an earlier DRAFT of this script's (a sent or final one is never touched).
  // parts-ok: found by this script's own schedule name; the part itself is what this removes.
  const earlier = await must('earlier draft', db.from('club_schedules').select('id, state').eq('org_id', ORG).eq('name', SCHED_NAME));
  for (const e of earlier) {
    if (e.state !== 'draft') { warn(`"${SCHED_NAME}" is ${e.state}: left alone.`); return; }
    await must('delete earlier draft', db.from('club_schedules').delete().eq('org_id', ORG).eq('id', e.id));
  }
  const at = (day, clock) => torontoInstant(day, clock);
  const plus = (clock, m) => { const [h, mi] = clock.split(':').map(Number); const t = h * 60 + mi + m; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
  const slots = [];
  const slot = (day, clock, field, mask, block, ids) => slots.push({ venueId: dome.id, facilityId: field, sectionMask: mask, startsAt: at(day, clock), endsAt: at(day, plus(clock, 60)), blockIndex: block, teamIds: ids });
  W.forEach((day, k) => {
    const week = k + 1;
    // 6:00 — the same-time group, each on its own field in the dome. Week 4: Select Purple has a day off. Week 5: it practises later.
    slot(day, '18:00', F(1), 0, 0, [wanted.u11rp.id]);
    slot(day, '18:00', F(2), 0, 0, [wanted.u11rw.id]);
    if (week === 4) { /* Select Purple's day off: no slot */ }
    else if (week === 5) slot(day, '19:00', F(2), 0, 0, [wanted.u11sp.id]);
    else slot(day, '18:00', F(3), 0, 0, [wanted.u11sp.id]);
    // 7:00 — the never-together pair is one hour apart on Field 1; two other teams share the two sides of Field 7.
    slot(day, '19:00', F(1), 0, 0, [wanted.u13rw.id]);
    slot(day, '20:00', F(1), 0, 0, [wanted.u13sw.id]);
    slot(day, '19:00', F(7), 3, 1, [wanted.u15sp.id]);
    slot(day, '19:00', F(7), 12, 1, [wanted.u15sw.id]);
  });
  const rules = { windows: [], maxPerDay: 1, maxPerWeek: 1, avoidGameDays: true, avoidBookings: true, noBackToBack: false,
    daysOff: [{ teamId: wanted.u11sp.id, date: W[3], weekday: null, note: 'Tournament in Buffalo' }], fieldsBy: [], sharing: [],
    sameTime: [{ teamIds: [wanted.u11rp.id, wanted.u11rw.id, wanted.u11sp.id], groupIds: [], when: 'same' }, { teamIds: [wanted.u13rw.id, wanted.u13sw.id], groupIds: [], when: 'never' }] };
  const settings = { v: 2, slotMinutes: 60, changeoverMinutes: 0, teamsAtOnce: 1, teamIds, split: { method: 'even', values: {} }, timeMode: 'same', prime: null, rules };
  const saved = await must('schedule save', db.rpc('club_schedule_save', { p_org: ORG, p_schedule: null, p_actor: OWNER, p_version: 1, p_data: {
    name: SCHED_NAME, startsOn: W[0], endsOn: W.at(-1), settings, startedFromPermitId: permit.id,
    blocks: [
      // Part of the permit: Fields 1–3 of its four.
      { permitId: permit.id, venueId: dome.id, facilityIds: [1, 2, 3].map(F), weekdays: [3], startTime: '18:00', endTime: '21:00' },
      // A typed block on the split field (a permit's block never names a side).
      { venueId: dome.id, facilityIds: [F(7)], parts: { [F(7)]: [3, 12] }, weekdays: [3], startTime: '19:00', endTime: '20:00' },
    ],
    datesOff: [], slots } }));
  if (!saved?.ok) die('schedule save', { message: JSON.stringify(saved) });
  ok(`draft "${SCHED_NAME}" ${W[0]} – ${W.at(-1)} · ${slots.length} practices · uses Fields 1–3 of the 4-field permit · Field 7 split into two sides (U15 Select Purple / U15 Select White at once)`);

  // The per-rule report, read the way the schedule page reads it.
  try {
    const rk = product('lib/club-schedule-rules-kept.ts');
    const words = product('lib/club-schedule-words.ts');
    const nameOf = (id) => repTeams.find(t => t.id === id)?.name.replace('Milton Bats ', '') ?? id;
    const rows = await must('saved slots', db.from('club_schedule_slots').select('id, starts_at, ends_at, org_venue_id, facility_id').eq('schedule_id', saved.id));
    const st = await must('slot teams', db.from('club_schedule_slot_teams').select('slot_id, team_id').in('slot_id', rows.map(r => r.id)));
    const clock = (iso) => new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Toronto', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
    const gap = rows.map(r => { const day = toronto(new Date(r.starts_at)); return { key: r.id, day, week: day, weekday: 3, startClock: clock(r.starts_at), endClock: clock(r.ends_at), venueId: r.org_venue_id, facilityId: r.facility_id,
      teamIds: st.filter(s => s.slot_id === r.id).map(s => s.team_id), heldBy: null, locked: false, movedByHand: false }; });
    const report = rk.ruleReport({ slots: gap, teams: teamIds.map(id => ({ id, groupId: null })), rules });
    for (const r of report) {
      const line = words.ruleLine ? words.ruleLine(r, r.rule.teamIds.map(nameOf).join(', '), nameOf) : '';
      note(`rule report (${r.kind}): ${r.together} of ${r.wanted}; ${r.misses.length} miss(es): ${r.misses.map(m => `${m.day} ${m.why}${m.note ? ` (${m.note})` : ''}`).join('; ') || 'none'}${line ? ` — "${line}"` : ''}`);
    }
  } catch (e) { note(`(the rule report could not be read back here: ${e instanceof Error ? e.message : e}; open the schedule to see it)`); }
  results.push(['schedule', `draft "${SCHED_NAME}" (${saved.id}); permit "${PERMIT_NAME}"`]);
}

// ═══ f · A CLOSED PLACE ════════════════════════════════════════════════════════════════════════════════════════════
const CLOSURE_LINE = 'Milton demo: turf and lights work';
async function partClosure() {
  head('f · A closed place');
  const park = venues['Kinsmen Park'];
  if (!SHOW_CLOSURE) {
    // No notices on the club home: reopen our closure (the product's own step; it emails nobody) and take the club's notice down.
    const open = await must('closures', db.from('org_place_closures').select('id').eq('org_id', ORG).is('reopened_at', null).eq('line', CLOSURE_LINE));
    const notices = await must('site notices', db.from('org_site_notices').select('id').eq('org_id', ORG));
    if (DRY) { note(`would reopen ${open.length} demo closure(s) and remove ${notices.length} site notice(s): the home page shows no notices`); return; }
    for (const c of open) die('org_place_closure_reopen', (await db.rpc('org_place_closure_reopen', { p_org: ORG, p_closure: c.id, p_actor: OWNER })).error);
    if (notices.length) await must('remove site notices', db.from('org_site_notices').delete().eq('org_id', ORG));
    ok(`home page notices off: ${open.length} demo closure(s) reopened, ${notices.length} site notice(s) removed (pass --closure to show the closed park)`);
    results.push(['closure', 'no notices on the home page']);
    return;
  }
  const first = addDays(TODAY, 2), last = addDays(TODAY, 3);
  // The game check: no house league game, and no rep game, is on that park on those days — so there is nothing to postpone and nobody to email.
  const lo = torontoInstant(first, '00:00'), hi = torontoInstant(addDays(last, 1), '00:00');
  const lg = await must('league games there', db.from('league_games').select('id').eq('org_id', ORG).eq('org_venue_id', park.id).gte('scheduled_at', lo).lt('scheduled_at', hi));
  const rg = await must('rep events there', db.from('rep_team_events').select('id').eq('org_id', ORG).eq('org_venue_id', park.id).in('event_type', ['game', 'league_game']).gte('starts_at', lo).lt('starts_at', hi));
  if (lg.length || rg.length) { warn(`Kinsmen Park has ${lg.length + rg.length} game(s) on ${first}–${last}: not closing it (that would postpone games and email families).`); return; }
  const active = await must('closures', db.from('org_place_closures').select('id, first_day, last_day').eq('org_id', ORG).eq('org_venue_id', park.id).is('reopened_at', null).gt('ends_at', isoNow()).eq('line', CLOSURE_LINE));
  if (DRY) { note(`Kinsmen Park ${first} – ${last}: ${active.length ? 'already closed (kept)' : 'would be closed'}; 0 games there, nothing postponed, no email`); return; }
  if (active.length) { ok(`Kinsmen Park already closed ${active[0].first_day} – ${active[0].last_day} (kept)`); results.push(['closure', `Kinsmen Park closed ${active[0].first_day}–${active[0].last_day}`]); return; }
  const res = await db.rpc('org_place_closure_press', { p_org: ORG, p_actor: OWNER, p_press_key: crypto.randomUUID(), p_places: [{ venueId: park.id, facilityId: null }],
    p_first_day: first, p_last_day: last, p_verb: 'postponed', p_line: CLOSURE_LINE, p_league: [], p_rep: [], p_links: [] });
  die('org_place_closure_press', res.error);
  ok(`Kinsmen Park closed ${first} – ${last} through the product's own database step: 0 games affected, no rainout rows, no family email, no coach email (the email step lives in the route, which was not called)`);
  results.push(['closure', `Kinsmen Park closed ${first}–${last}`]);
}

// ═══ g · GAME DAY ══════════════════════════════════════════════════════════════════════════════════════════════════
async function partGameDay() {
  head('g · Game day on the club home');
  const divisions = Object.fromEntries((await must('divisions', db.from('league_divisions').select('id, name, schedule_published_at').eq('season_id', season.id))).map(d => [d.name, d]));
  const teams = await must('league teams', db.from('league_teams').select('id, name, division_id').eq('season_id', season.id));
  const team = (div, name) => teams.find(t => t.division_id === divisions[div].id && t.name === name);
  const fac = async (venueName, facName) => (await must('facility', db.from('org_venue_facilities').select('id').eq('org_venue_id', venues[venueName].id).eq('name', facName).maybeSingle()))?.id ?? null;
  const today = GAME_DAY === TODAY;
  const now = Date.now();
  const mk = (id, div, home, away, venue, facName, start, status, hs, as) => ({ id: sid(`game-${id}`), org_id: ORG, season_id: season.id, division_id: divisions[div].id, home_team_id: team(div, home).id, away_team_id: team(div, away).id,
    scheduled_at: start, ends_at: minutesLater(start, 90), org_venue_id: venues[venue].id, location: `${venue} · ${facName}`, status, home_score: hs, away_score: as, _fac: facName, _venue: venue });
  const toDay = (clock) => torontoInstant(GAME_DAY, clock);
  let live, later, done;
  if (today) {
    live = new Date(now - 30 * 60000).toISOString();
    let l = new Date(now + 100 * 60000);
    const endOfDay = Date.parse(torontoInstant(GAME_DAY, '23:30'));
    if (l.getTime() > endOfDay) { warn('It is too late in the day for a game "later today": run this before about 9 p.m. Toronto time.'); l = new Date(endOfDay); }
    later = l.toISOString();
    done = new Date(now - 4 * 3600000).toISOString();
  } else { live = toDay('10:00'); later = toDay('15:00'); done = toDay('08:00'); warn(`--game-day ${GAME_DAY} is not today: the panel judges "live" and "later" by the real clock, so the games are dated 8:00, 10:00 and 3:00 p.m. that day.`); }
  const games = [
    mk('live', 'U11', 'Wildcats', 'Sluggers', 'Lions Park', 'Diamond 2', live, 'scheduled', null, null),
    mk('later', 'U15', 'Mavericks', 'Timberwolves', 'Lions Park', 'Diamond 1', later, 'scheduled', null, null),
    mk('done', 'U11', 'Diamondbacks', 'Bombers', 'Sam Sherritt Park', 'Diamond 1', done, 'completed', 9, 4),
  ];
  if (DRY) { note(`3 games on ${GAME_DAY}: live now (U11 Wildcats v Sluggers, Lions Park D2), later today (U15 Mavericks v Timberwolves, Lions Park D1), result (U11 Diamondbacks 9, Bombers 4)`); return; }
  if (!season || !Object.values(divisions).every(Boolean)) { warn('the season or divisions are missing'); return; }
  for (const g of games) { g.org_venue_facility_id = await fac(g._venue, g._fac); delete g._fac; delete g._venue; }
  const ids = games.map(g => g.id);
  await must('clear earlier games', db.from('league_games').delete().eq('org_id', ORG).in('id', ids));
  await must('insert games', db.from('league_games').insert(games));
  // The database holds an unsent "added" change for a game put into a published division; unsent, it would hide the game. Deleted (never sent: that would queue family emails).
  await must('held changes', db.from('league_game_changes').delete().in('game_id', ids).is('sent_at', null));
  ok(`${GAME_DAY}: live now ${toronto(new Date(live)) === GAME_DAY ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit' }).format(new Date(live)) : live} U11 Wildcats v Sluggers · later today ${new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit' }).format(new Date(later))} U15 Mavericks v Timberwolves · result U11 Diamondbacks 9–4 Bombers`);
  results.push(['gameday', `3 games dated ${GAME_DAY}, built ${new Date().toLocaleTimeString('en-CA', { timeZone: 'America/Toronto' })}`]);
}

// ── run ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const parts = { events: partEvents, sponsors: partSponsors, photos: partPhotos, trades: partTrades, schedule: partSchedule, closure: partClosure, gameday: partGameDay };
for (const name of ALL) if (ONLY.includes(name)) await parts[name]();
head('h · House-league scheduling');
const hl = await must('house league', db.from('club_schedule_slots').select('id', { count: 'exact', head: true }).eq('org_id', ORG));
note('already in the world (club schedule "Summer 2027 field time", slots given to U11 and U15 games, open slots for U9); nothing added');
void hl;
head(DRY ? 'Dry run done. Nothing was written.' : 'Done');
for (const [p, w] of results) console.log(`  ${p.padEnd(9)} ${w}`);
if (!DRY) console.log(`\n  Refresh before sending a link:  node scripts/seed-milton-followup-extras.mjs   (re-dates the game-day games to today and re-counts the closure)`);
