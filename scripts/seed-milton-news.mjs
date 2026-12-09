#!/usr/bin/env node
/**
 * seed-milton-news.mjs — puts sample News on the EXISTING Milton Bats demo club (dev database, slug `milton-bats`): five club
 * posts with the free stock photos (scripts/fixtures/milton-demo-photos, credits in CREDITS.md), a draft, and — when you give
 * it real public links — one Instagram photo post and one Instagram reel. Additive and idempotent: a rerun takes down and
 * deletes only the posts this script made (found by their headline below), then makes them again. It never resets the world
 * (that is `npm run demo:milton`, which leaves club News alone but takes team-linked posts with their teams).
 *
 *   node scripts/seed-milton-news.mjs                                            posts with photos + the draft
 *   node scripts/seed-milton-news.mjs --instagram-post https://www.instagram.com/p/CODE/ --instagram-reel https://www.instagram.com/reel/CODE/
 *   node scripts/seed-milton-news.mjs --dry-run                                  say what it would do; write nothing
 *
 * ⚠ An Instagram link must be a REAL public one (nothing is fetched here, so a made-up code stores fine and then shows an
 * empty frame). The club ticks "only link to your own posts" and "nobody in this post has said no": on a demo, use a post
 * that is public and shows no identifiable child. The embed button also needs a contact email on the club's site (Milton
 * has one) and a Stripe TEST key on dev (the Instagram policy switch).
 *
 * ⚠ DEV ONLY. Refuses any database that is not the dev project and any organization the prospect-demo seed did not make.
 * Sends no email and no push. Words are generic: a post must never name a child (the product asks once; a seed never should).
 * Run it AFTER `npm run demo:milton` (that rebuild deletes team photos by cascade, never club News).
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
import cfg from './prospect-demo.milton.config.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const DEV_HOST = 'npgnrxaitgbtbtvvykto.supabase.co';
const SLUG = 'milton-bats';
const PHOTO_DIR = join(ROOT, 'scripts', 'fixtures', 'milton-demo-photos');

// ── arguments ───────────────────────────────────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const DRY = argv.includes('--dry-run');
const flagVal = (name) => { const i = argv.indexOf(name); if (i >= 0) return argv[i + 1]; const a = argv.find(x => x.startsWith(`${name}=`)); return a ? a.slice(name.length + 1) : null; };
const known = new Set(['--dry-run', '--instagram-post', '--instagram-reel']);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (known.has(a)) { if (a !== '--dry-run') i++; continue; }
  if (a.startsWith('--instagram-post=') || a.startsWith('--instagram-reel=')) continue;
  console.error(`✗ Unknown argument: ${a}`); process.exit(1);
}
const IG_POST = flagVal('--instagram-post');
const IG_REEL = flagVal('--instagram-reel');

// ── safety: dev only ────────────────────────────────────────────────────────────────────────────────────────────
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
const tmp = mkdtempSync(join(tmpdir(), 'milton-news-'));
process.on('exit', () => { try { rmSync(tmp, { recursive: true, force: true }); } catch { /* best effort */ } });
/** A stable uuid for `key` inside this script's own namespace (fixed ids, so a rerun finds exactly its own photos). */
const sid = (key) => {
  const h = crypto.createHash('sha1').update(`${SLUG}:news:${key}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

// ── the club ────────────────────────────────────────────────────────────────────────────────────────────────────
const org = await must('find org', db.from('organizations').select('id, name, internal_notes, is_test_organization').eq('slug', SLUG).maybeSingle());
if (!org) { console.error(`✗ ${SLUG} does not exist on dev. Run npm run demo:milton first.`); process.exit(1); }
if (!String(org.internal_notes ?? '').includes('seed-prospect-demo.mjs')) { console.error(`✗ Refusing to touch ${SLUG}: it was not made by the prospect-demo seed.`); process.exit(1); }
const ORG = org.id;
const ownerUser = await findUserByEmail(db, cfg.people.owner.email);
if (!ownerUser) { console.error('✗ The Milton owner account is missing. Run npm run demo:milton first.'); process.exit(1); }
const OWNER = ownerUser.id;
const ORG_ARG = { id: ORG, name: org.name, slug: SLUG };

// ── the posts (generic words: no child's name, no player's name) ────────────────────────────────────────────────
const POSTS = [
  { key: 'welcome', headline: 'Welcome to the new Milton Bats News page',
    details: 'This is where we will share what is happening around the club: schedule changes, thank-yous, photos from the diamond and the dome, and the dates that matter. Check back often, and tell a friend.',
    photos: ['game-action.jpg', 'team-photo.jpg'] },
  { key: 'dome', headline: 'Winter dome practices are on',
    details: 'Our rep teams are back inside at the Escarpment Indoor Dome for the winter. Bring indoor shoes, a water bottle and your glove. Your coach will send each team’s times; the club calendar has them too.',
    photos: ['dome-practice.jpg', 'batting-cage.jpg'] },
  { key: 'bottle', headline: 'Thank you, bottle drive volunteers',
    details: 'Our families filled the trailer again this fall. Every bottle and every early-morning shift helps keep fees down for the whole season. Thank you to everyone who sorted, lifted and drove.',
    photos: ['bottle-drive.jpg'] },
  { key: 'rain', headline: 'Rain or shine? How we call a practice',
    details: 'When the field is too wet, your coach will message the team by mid-afternoon. If you have not heard, we are on. Safety first: a flooded infield is not a practice.',
    photos: ['rainy-practice.jpg'] },
  { key: 'banquet', headline: 'Save the date: Year-End Banquet',
    details: 'Join us for dinner, awards and a thank-you to our volunteers. Everyone in the Milton Bats family is welcome. Look for the sign-up on the club’s events page.',
    photos: ['banquet.jpg'] },
];
const IG = [
  IG_POST && { key: 'ig-post', headline: 'From the dugout: a look back at the fall', details: 'A favourite from the season, shared from Instagram.', link: IG_POST },
  IG_REEL && { key: 'ig-reel', headline: 'Watch: opening day on the diamond', details: 'A short reel from the field, shared from Instagram.', link: IG_REEL },
].filter(Boolean);
const DRAFT = { key: 'draft', headline: 'Spring registration opens in January', details: 'Draft: dates and prices to confirm with the board before this goes up.', photos: [] };
const ALL_HEADLINES = [...POSTS, ...IG, DRAFT].map(p => p.headline);
// Headlines of an earlier run's Instagram posts must be cleaned up even when this run has no link, so list every possible one.
const OWN_HEADLINES = [...new Set([...ALL_HEADLINES, 'From the dugout: a look back at the fall', 'Watch: opening day on the diamond'])];

head(`Milton News · ${org.name}${DRY ? ' · DRY RUN (nothing is written)' : ''}`);
console.log(`  database: ${host} (dev) · organization ${ORG}`);
for (const p of [...POSTS, ...IG, DRAFT]) note(`${p.headline}${p.link ? ` → ${p.link}` : ''}${p.photos?.length ? ` (${p.photos.length} photo${p.photos.length > 1 ? 's' : ''})` : ''}${p === DRAFT ? ' [draft]' : ''}`);
if (!IG_POST || !IG_REEL) warn(`No ${[!IG_POST && '--instagram-post', !IG_REEL && '--instagram-reel'].filter(Boolean).join(' or ')} given: ${!IG_POST && !IG_REEL ? 'no Instagram posts are made' : 'that one is skipped'}.`);
for (const f of new Set([...POSTS, DRAFT].flatMap(p => p.photos))) if (!existsSync(join(PHOTO_DIR, f))) { console.error(`✗ Stock photo missing: scripts/fixtures/milton-demo-photos/${f}`); process.exit(1); }
if (DRY) process.exit(0);
if (process.env.CLUB_PHOTOS_ENABLED !== 'true') warn('CLUB_PHOTOS_ENABLED is not "true" in .env.local: the photos will not show on the public pages.');

// ── product code (TypeScript) loaded the way the walk fixtures load it ──────────────────────────────────────────
const stub = join(tmp, 'server-only-stub.cjs'); writeFileSync(stub, 'module.exports = {};');
const sharp = require('sharp'); sharp.default = sharp; globalThis.__newsSharp = sharp;
const shim = join(tmp, 'sharp-shim.cjs'); writeFileSync(shim, 'module.exports = { default: globalThis.__newsSharp };');
const jitiLoad = require('jiti')(join(ROOT, 'scripts', 'seed-milton-news.mjs'), {
  alias: { '@': ROOT, 'server-only': stub, sharp: shim }, interopDefault: false, esmResolve: true, cache: false,
});
const product = (rel) => jitiLoad(join(ROOT, rel));
const desk = product('lib/club-news-desk.ts');
const clubLib = product('lib/club-photos-club.ts');

// ── 1. take down and delete what an earlier run made ────────────────────────────────────────────────────────────
const earlier = await must('earlier posts', db.from('news_posts').select('id, state, headline').eq('org_id', ORG).eq('kind', 'club').in('headline', OWN_HEADLINES));
for (const p of earlier) {
  if (p.state === 'on_site') await desk.takeDeskPostDown(ORG_ARG, OWNER, p.id);
  const r = await desk.deleteDeskPost(ORG_ARG, p.id);
  if (!r.ok) warn(`could not delete the earlier post "${p.headline}" (${r.code}); it stays`);
}
if (earlier.length) ok(`${earlier.length} post(s) from an earlier run taken down and deleted (their photos keep their 12 months)`);

// ── 2. photos (no-team uploads: no roster, no answers) ──────────────────────────────────────────────────────────
const photoId = {};
for (const f of new Set([...POSTS, DRAFT].flatMap(p => p.photos))) {
  const buf = readFileSync(join(PHOTO_DIR, f));
  const id = sid(`photo:${f}`);
  const up = await clubLib.uploadClubPhoto({ orgId: ORG, userId: OWNER, clientKey: id, file: { kind: 'none' }, bytes: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) });
  if (!up.ok) { console.error(`✗ upload ${f}: ${up.reason}`); process.exit(1); }
  photoId[f] = up.photoId;
}
ok(`${Object.keys(photoId).length} stock photos uploaded (no one recognizable, ticked at upload)`);

// ── 3. the posts, through the product's own door ────────────────────────────────────────────────────────────────
let made = 0;
for (const p of [...POSTS, ...IG, DRAFT]) {
  const isDraft = p === DRAFT;
  const r = await desk.saveClubPost(ORG_ARG, OWNER, {
    action: isDraft ? 'draft' : 'post', headline: p.headline, details: p.details, link: p.link ?? '',
    ownPost: !!p.link, nobodySaidNo: !!p.link, photoIds: (p.photos ?? []).map(f => photoId[f]),
  }, false);
  if (!r.ok) { console.error(`✗ "${p.headline}": ${r.code}${r.hit ? ` (names a player: ${JSON.stringify(r.hit)})` : ''}`); process.exit(1); }
  made++;
  note(`${isDraft ? 'draft' : 'on the site'}: ${p.headline}${p.link ? ' (Instagram)' : ''}${(p.photos ?? []).length ? `, ${JSON.stringify(r.photos)}` : ''}`);
}
ok(`${made} posts made (${made - 1} on the site, 1 draft). The public News caches for up to a minute.`);

head('Done');
console.log(`  Public: http://localhost:3000/${SLUG}/news   Desk: http://localhost:3000/${SLUG}/admin (Communications › News)`);
if (org.is_test_organization) warn('Milton is marked a TEST organization: the public pages hide its photos. Run seed-milton-followup-extras.mjs --only=photos (it flips the mark when it places the public photos).');
