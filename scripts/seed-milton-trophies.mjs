#!/usr/bin/env node
/**
 * seed-milton-trophies.mjs — fills the EXISTING Milton Bats demo club's Trophy case (dev database, slug `milton-bats`) with nine
 * seasons of placings (2018-2026), and takes the club's home-page notice banner down. Additive and idempotent: a rerun deletes
 * the club's typed trophy rows and makes them again. It never resets the world (that is `npm run demo:milton`, which leaves the
 * trophy case alone; the banner is no longer re-posted by it, see `siteExtras` in prospect-demo.milton.config.mjs).
 *
 *   node scripts/seed-milton-trophies.mjs             rebuild the trophy case + remove the home-page notice
 *   node scripts/seed-milton-trophies.mjs --dry-run   say what it would do; write nothing
 *
 * What the case holds (modelled on the Kestrel Bay walk case, .probe/trophy-8c/seed.sql, but at demo scale and in Milton's own
 * team names): provincial, Eastern/Canadian championship, league, tournament and house-league placings, a few "another finish"
 * rows, and the two the owner asked for by name, 2026 U13 Rep Purple: Softball Ontario Provincials champions and Eastern
 * Canadian Championship second. Every row is typed (no source ids), confirmed now, nobody named as adding it. No player is named.
 * Rows are generated from a fixed hash, so a rerun makes the same case.
 *
 * ⚠ DEV ONLY. Refuses any database that is not the dev project and any organization the prospect-demo seed did not make.
 * Sends no email and no push.
 */
import crypto from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import nextEnv from '@next/env';
import { createClient } from '@supabase/supabase-js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEV_HOST = 'npgnrxaitgbtbtvvykto.supabase.co';
const SLUG = 'milton-bats';
const CLUB = 'Milton Bats';
const FIRST = 2018, LAST = 2026;

const DRY = process.argv.slice(2).includes('--dry-run');
for (const a of process.argv.slice(2)) if (a !== '--dry-run') { console.error(`✗ Unknown argument: ${a}`); process.exit(1); }

// ── safety: dev only ────────────────────────────────────────────────────────────────────────────────────────────
nextEnv.loadEnvConfig(ROOT, true); // dev mode: .env.local wins, .env.production.local is never read
let host = '';
try { host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host; } catch { host = '(unreadable)'; }
if (host !== DEV_HOST) { console.error(`✗ Refusing to run: the Supabase host is ${host}, not the dev project (${DEV_HOST}). Nothing was written.`); process.exit(1); }
if (process.env.ALLOW_LOCAL_PROD_SUPABASE === 'true') { console.error('✗ Refusing to run: ALLOW_LOCAL_PROD_SUPABASE is set.'); process.exit(1); }
if (!process.env.SUPABASE_SERVICE_ROLE_KEY) { console.error('✗ SUPABASE_SERVICE_ROLE_KEY is missing from .env.local.'); process.exit(1); }

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const must = async (label, q) => { const { data, error } = await q; if (error) { console.error(`✗ ${label}: ${error.message ?? error}`); process.exit(1); } return data; };
const ok = (m) => console.log(`  ✓ ${m}`);
const note = (m) => console.log(`  · ${m}`);
const head = (m) => console.log(`\n── ${m} ${'─'.repeat(Math.max(0, 74 - m.length))}`);

const org = await must('find org', db.from('organizations').select('id, name, internal_notes').eq('slug', SLUG).maybeSingle());
if (!org) { console.error(`✗ ${SLUG} does not exist on dev. Run npm run demo:milton first.`); process.exit(1); }
if (!String(org.internal_notes ?? '').includes('seed-prospect-demo.mjs')) { console.error(`✗ Refusing to touch ${SLUG}: it was not made by the prospect-demo seed.`); process.exit(1); }
const ORG = org.id;

// ── the rows ────────────────────────────────────────────────────────────────────────────────────────────────────
/** A fixed 0..99 draw for any string: the same case on every run. */
const roll = (...parts) => crypto.createHash('sha1').update(parts.join('|')).digest().readUInt32BE(0) % 100;
const pick = (list, ...parts) => list[crypto.createHash('sha1').update(parts.join('|')).digest().readUInt32BE(4) % list.length];

const AGES = ['U11', 'U13', 'U15', 'U17', 'U19'];
const TEAMS = AGES.flatMap(age => ['Rep Purple', 'Rep White', 'Select Purple', 'Select White'].map(tier => ({
  age, name: `${CLUB} ${age} ${tier}`, level: tier.startsWith('Select') ? 'Select' : 'Rep', purple: tier.endsWith('Purple'),
})));
const PROV_CITIES = ['Midland', 'Kitchener', 'Peterborough', 'Sarnia', 'Welland', 'Oshawa', 'Guelph', 'Brantford', 'Barrie', 'Belleville'];
const EAST_CITIES = ['Moncton, NB', 'Quebec City, QC', 'Charlottetown, PE', 'Halifax, NS', 'Fredericton, NB'];
const TOURNEYS = ['Halton Fall Classic', 'Mississauga Mayhem', 'Georgetown Invitational', 'Burlington Spring Fling', 'Oakville Sunset Classic',
  'Guelph Royals Invitational', 'Waterloo Wolves Classic', 'Brampton Blast', 'Hamilton Steel City Classic', 'Cambridge Canada Day Classic',
  'Kitchener Diamond Days', 'Stoney Creek Firecracker'];
const OTHERS = ['Semi-finalist', 'Fourth', 'Consolation champions'];
const HL_TEAMS = ['Mudcats', 'Fireflies', 'Hawks', 'Comets', 'Raptors', 'Bobcats'];
const HL_AGES = ['U9', 'U11', 'U13'];

const finishOf = (key, champ, second) => { const r = roll(key); return r < champ ? 'champions' : r < champ + second ? 'second' : 'third'; };
const day = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

const rows = [];
const add = (r) => rows.push({ org_id: ORG, source: 'typed', ...r });
const has = (team, year, event) => rows.some(r => r.team_name === team && r.year === year && r.event_name === event);

// The two the owner asked for by name: 2026 U13 Rep Purple, Provincials champions and Easterns second.
const U13P = `${CLUB} U13 Rep Purple`;
add({ year: 2026, won_on: day(2026, 7, 26), team_name: U13P, age_group: 'U13', team_level: 'Rep', event_name: 'Softball Ontario Provincials',
  event_level: 'provincial', where_text: 'Midland', finish: 'champions' });
add({ year: 2026, won_on: day(2026, 8, 16), team_name: U13P, age_group: 'U13', team_level: 'Rep', event_name: 'Eastern Canadian Championship',
  event_level: 'regional', where_text: 'Moncton, NB', finish: 'second' });

for (let year = FIRST; year <= LAST; year++) {
  for (const t of TEAMS) {
    const k = `${t.name}|${year}`;
    // Provincials: the Purple (older) teams go more often than the White ones.
    if (roll(k, 'p') < (t.purple ? 34 : 14) && !has(t.name, year, 'Softball Ontario Provincials')) {
      add({ year, won_on: day(year, 7, 20 + (year % 7)), team_name: t.name, age_group: t.age, team_level: t.level, event_name: 'Softball Ontario Provincials',
        event_level: 'provincial', where_text: PROV_CITIES[(year + t.age.length + (t.purple ? 3 : 0) + roll(k, 'pc')) % PROV_CITIES.length],
        finish: finishOf(k + 'p2', 28, 36) });
    }
    // Easterns (odd years) and the Canadian Championship (even years): Rep Purple only, now and then.
    if (t.level === 'Rep' && t.purple && roll(k, 'n') < 24) {
      const even = year % 2 === 0;
      const event = even ? 'Canadian Championship' : 'Eastern Canadian Championship';
      if (!has(t.name, year, event) && !has(t.name, year, 'Eastern Canadian Championship')) {
        add({ year, won_on: day(year, 8, 10 + (year % 9)), team_name: t.name, age_group: t.age, team_level: t.level, event_name: event,
          event_level: even ? 'national' : 'regional', where_text: even ? pick(['Saskatoon, SK', 'Regina, SK', 'Moncton, NB'], k) : pick(EAST_CITIES, k),
          finish: finishOf(k + 'n2', 22, 38) });
      }
    }
    // League: most teams, about a third of the seasons.
    if (roll(k, 'l') < 36) {
      add({ year, team_name: t.name, age_group: t.age, team_level: t.level, event_name: 'Halton-Peel Rep League', event_level: 'league',
        finish: finishOf(k + 'l2', 33, 34) });
    }
    // Tournaments: up to three a season, a third of them dated.
    for (let n = 1; n <= 3; n++) {
      if (roll(k, 'x', n) >= 26) continue;
      const event = pick(TOURNEYS, k, n);
      if (has(t.name, year, event)) continue;
      const r = roll(k, 'f', n);
      const finish = r < 20 ? 'champions' : r < 50 ? 'second' : r < 82 ? 'third' : 'other';
      add({ year, won_on: roll(k, 'd', n) % 3 === 0 ? day(year, 5 + roll(k, 'm', n) % 4, 1 + roll(k, 'dd', n) % 27) : null,
        team_name: t.name, age_group: t.age, team_level: t.level, event_name: event, event_level: 'tournament', finish,
        finish_text: finish === 'other' ? pick(OTHERS, k, n) : null });
    }
  }
  // House league firsts: one team in each of three divisions every season.
  for (const age of HL_AGES) {
    add({ year, team_name: pick(HL_TEAMS, year, age), age_group: age, event_name: `${year} Summer House League`, event_level: 'house_league', finish: 'champions' });
  }
}

// ── tally ───────────────────────────────────────────────────────────────────────────────────────────────────────
const titles = rows.filter(r => r.finish === 'champions').length;
const headline = rows.filter(r => r.finish === 'champions' && ['national', 'regional', 'provincial'].includes(r.event_level)).length;
head(`Milton trophy case · ${org.name}${DRY ? ' · DRY RUN (nothing is written)' : ''}`);
console.log(`  database: ${host} (dev) · organization ${ORG}`);
note(`${rows.length} placings over ${FIRST}-${LAST}: ${titles} titles, ${headline} at provincial or above`);
for (const lvl of ['national', 'regional', 'provincial', 'league', 'tournament', 'house_league']) note(`${lvl}: ${rows.filter(r => r.event_level === lvl).length}`);
const asked = rows.filter(r => r.year === 2026 && r.team_name === U13P);
for (const r of asked) note(`2026 ${r.team_name}: ${r.event_name} (${r.event_level}) → ${r.finish}`);

const existing = await must('existing trophies', db.from('club_trophies').select('id, source, state').eq('org_id', ORG));
const notices = await must('site notices', db.from('org_site_notices').select('id, notice').eq('org_id', ORG));
note(`now in the case: ${existing.length} row(s) (${existing.filter(e => e.source !== 'typed').length} not typed); site notices on the home page: ${notices.length}`);
if (DRY) process.exit(0);

// ── write ───────────────────────────────────────────────────────────────────────────────────────────────────────
if (notices.length) { await must('remove site notices', db.from('org_site_notices').delete().eq('org_id', ORG)); ok(`${notices.length} home-page notice(s) removed`); }
await must('clear typed trophies', db.from('club_trophies').delete().eq('org_id', ORG).eq('source', 'typed'));
for (let i = 0; i < rows.length; i += 200) await must('insert trophies', db.from('club_trophies').insert(rows.slice(i, i + 200)));
const { count, error: countErr } = await db.from('club_trophies').select('id', { count: 'exact', head: true }).eq('org_id', ORG).eq('state', 'on_site');
if (countErr) { console.error(`✗ count: ${countErr.message}`); process.exit(1); }
ok(`${rows.length} trophies written; the case now holds ${count} on the site`);
head('Done');
console.log(`  Public: https://dev.fieldlogichq.ca/${SLUG}/trophy-case   (About carries its door)`);
