/**
 * resave-org-images.mjs — one-time pass over the PUBLIC pictures stored before 2026-11-27, when every upload began saving a
 * picture again before storing it (lib/org-image-resave.ts; Club Website Enhancements §9, built on the owner's word ahead of
 * Stage 3). Before that the club banner, the club and event logos, a preview club's logo and a rules-screen picture were
 * stored exactly as sent, so a phone photo could carry where it was taken to a public address.
 *
 *   node scripts/resave-org-images.mjs                  # dev (default) — a dry run: lists what it would change
 *   node scripts/resave-org-images.mjs --write          # dev — writes
 *   node scripts/resave-org-images.mjs --prod           # PRODUCTION dry run (lists bucket paths and counts only)
 *   node scripts/resave-org-images.mjs --prod --write   # PRODUCTION — ONLY at the promote, with the owner's yes
 *
 * Two jobs, both re-runnable:
 *  1. A stored JPG, PNG or WebP that still carries metadata (location, camera, a phone's turn) is opened, turned upright,
 *     fitted to the box its upload now uses and saved again IN PLACE: same name, same format, same type, so no address a
 *     page holds changes. A picture with nothing hidden in it is left alone (no needless re-compression).
 *  2. A banner or logo file nothing points at any more is removed: a "Remove banner" before 2026-11-27 left the file at its
 *     public address, and a replacement in another format left the old one. Only the exact names the upload routes write
 *     ({org}/hero-banner.*, {org}/logo.*, {org}/{event}/logo.*), and only when the owning row's address does not name it.
 * Sponsor logos (already re-saved at upload) and made stock logos (our own PNGs) are not touched.
 *
 * The same steps as lib/org-image-resave.ts, repeated because an .mjs cannot import it: keep these boxes in step with it.
 * Needs the database's key (scripts/lib/supabase-keys.mjs; on production, the release's write key): the Management
 * API's SQL reads, and the project's service key for storage.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { keyFor } from './lib/supabase-keys.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const line of fs.existsSync(path.join(ROOT, '.env.local')) ? fs.readFileSync(path.join(ROOT, '.env.local'), 'utf8').split('\n') : []) {
  const t = line.trim();
  const eq = t.indexOf('=');
  if (!t || t.startsWith('#') || eq === -1) continue;
  const k = t.slice(0, eq).trim();
  if (k === 'SUPABASE_ACCESS_TOKEN' && !process.env[k]) process.env[k] = t.slice(eq + 1).trim();
}
const argv = process.argv.slice(2);
const prod = argv.includes('--prod');
const write = argv.includes('--write');
const REF = prod ? 'qcttcboqysynwcdyghil' : 'npgnrxaitgbtbtvvykto';
// One key per database (Release safety Stage 7). Even a dry run reads the project's SERVICE key (to list storage),
// which the production read key may not reveal: so on production this always needs the release's write key.
let TOKEN;
try { TOKEN = keyFor(REF, { write: prod }); } catch (e) { console.error(`✖ ${e.message}`); process.exit(1); }
const STORAGE = `https://${REF}.supabase.co/storage/v1`;

// The boxes in lib/org-image-resave.ts.
const BANNER_BOX = [2560, 1600];
const LOGO_BOX = [2048, 2048];
const RULES_PICTURE_BOX = [2560, 2560];
const MAX_INPUT_PIXELS = 50_000_000;
const FORMATS = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

async function mgmt(pathname, init = {}) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${REF}${pathname}`, {
    ...init, headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 300)}`);
  return JSON.parse(text || '[]');
}
const query = sql => mgmt('/database/query', { method: 'POST', body: JSON.stringify({ query: sql }) });

const keys = await mgmt('/api-keys?reveal=true');
const SERVICE = keys.find(k => k.name === 'service_role')?.api_key;
if (!SERVICE) { console.error('could not read the service key for', REF); process.exit(1); }
const auth = { Authorization: `Bearer ${SERVICE}`, apikey: SERVICE };

/** Which box a stored object belongs to, or null when this pass leaves it alone. */
function boxFor(bucket, name) {
  if (bucket === 'org-assets') return /^[0-9a-f-]{36}\/hero-banner\.(jpg|png|webp)$/.test(name) ? BANNER_BOX : null;
  if (bucket === 'org-logos') return /^[0-9a-f-]{36}\/([0-9a-f-]{36}\/)?logo\.(jpg|png|webp)$/.test(name) ? LOGO_BOX : null;
  if (bucket === 'resources') return /\.(jpe?g|png|webp)$/i.test(name) ? RULES_PICTURE_BOX : null;
  return null;
}

console.log(`${prod ? '⚠️  PRODUCTION' : 'dev'} (${REF}) — ${write ? 'WRITING' : 'dry run (add --write)'}`);
const { default: sharp } = await import('sharp');

// ── 1. Re-save what still carries metadata ────────────────────────────────────────────────────────────────────────────
const objects = await query(`select bucket_id, name from storage.objects where bucket_id in ('org-assets', 'org-logos', 'resources') order by 1, 2`);
let checked = 0, resaved = 0, wrote = 0;
const failed = [];
for (const { bucket_id: bucket, name } of objects) {
  const box = boxFor(bucket, name);
  if (!box) continue;
  checked++;
  try {
    // Past the storage cache, always: a cached copy would be re-saved over a picture the club has replaced since (seen on
    // dev 2026-11-27, a just-replaced file served stale on the next read).
    const res = await fetch(`${STORAGE}/object/${bucket}/${name.split('/').map(encodeURIComponent).join('/')}?fresh=${Date.now()}`, {
      headers: { ...auth, 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`download ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    const image = sharp(bytes, { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'error' });
    const meta = await image.metadata();
    if (!FORMATS[meta.format]) throw new Error(`not a JPG, PNG or WebP (${meta.format})`);
    const hides = Boolean(meta.exif || meta.xmp || meta.iptc || (meta.orientation && meta.orientation !== 1));
    if (!hides) continue;
    console.log(`  re-save  ${bucket}/${prod ? name.replace(/[^/]+$/, '…') : name}${meta.exif ? '  (exif)' : ''}`);
    resaved++;
    if (!write) continue;
    const fitted = image.rotate().resize(box[0], box[1], { fit: 'inside', withoutEnlargement: true });
    const out = await (meta.format === 'png' ? fitted.png({ compressionLevel: 9 }) : meta.format === 'webp' ? fitted.webp({ quality: 85 }) : fitted.jpeg({ quality: 85 })).toBuffer();
    const up = await fetch(`${STORAGE}/object/${bucket}/${name.split('/').map(encodeURIComponent).join('/')}`, {
      method: 'PUT', headers: { ...auth, 'Content-Type': FORMATS[meta.format], 'x-upsert': 'true' }, body: out,
    });
    if (!up.ok) throw new Error(`upload ${up.status} ${(await up.text()).slice(0, 200)}`);
    wrote++;
  } catch (e) {
    failed.push(`${bucket}/${name}: ${e.message}`);
  }
}

// ── 2. Remove banner and logo files nothing points at ──────────────────────────────────────────────────────────────────
const orgs = await query(`select id, coalesce(hero_banner_url, '') as banner, coalesce(logo_url, '') as logo from public.organizations`);
const events = await query(`select id, org_id, coalesce(logo_url, '') as logo from public.tournaments`);
const orgById = new Map(orgs.map(o => [o.id, o]));
const eventById = new Map(events.map(t => [t.id, t]));
const orphans = { 'org-assets': [], 'org-logos': [] };
for (const { bucket_id: bucket, name } of objects) {
  let m;
  if (bucket === 'org-assets' && (m = /^([0-9a-f-]{36})\/hero-banner\.(jpg|png|webp)$/.exec(name))) {
    const org = orgById.get(m[1]);
    if (org && !org.banner.includes(`/org-assets/${name}`)) orphans[bucket].push(name);
  } else if (bucket === 'org-logos' && (m = /^([0-9a-f-]{36})\/logo\.(jpg|png|webp)$/.exec(name))) {
    const org = orgById.get(m[1]);
    if (org && !org.logo.includes(`/org-logos/${name}`)) orphans[bucket].push(name);
  } else if (bucket === 'org-logos' && (m = /^([0-9a-f-]{36})\/([0-9a-f-]{36})\/logo\.(jpg|png|webp)$/.exec(name))) {
    const event = eventById.get(m[2]);
    if (event && event.org_id === m[1] && !event.logo.includes(`/org-logos/${name}`)) orphans[bucket].push(name);
  }
}
let removed = 0;
for (const [bucket, names] of Object.entries(orphans)) {
  for (const name of names) console.log(`  remove   ${bucket}/${prod ? name.replace(/[^/]+$/, '…') : name}  (nothing points at it)`);
  if (!write || names.length === 0) continue;
  const res = await fetch(`${STORAGE}/object/${bucket}`, { method: 'DELETE', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: names }) });
  if (res.ok) removed += names.length; else failed.push(`remove from ${bucket}: ${res.status} ${(await res.text()).slice(0, 200)}`);
}

const orphanCount = orphans['org-assets'].length + orphans['org-logos'].length;
console.log(`checked ${checked} picture(s); ${write ? `re-saved ${wrote} of ${resaved}, removed ${removed}` : `would re-save ${resaved}, would remove ${orphanCount}`}; ${failed.length} failed.`);
for (const f of failed) console.log(`  failed — ${prod ? f.replace(/\/[^/:]+:/, '/…:') : f}`);
if (failed.length) process.exitCode = 1;
