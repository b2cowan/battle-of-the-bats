#!/usr/bin/env node
/**
 * seed-sponsor-event-walk.mjs — the start state for Club Website Stage 5, Session 5D's design check and owner walk: club events with
 * sponsors on them. DEV ONLY (refuses production), UAT Rep Club (`uat-rep-club`) only, additive and re-runnable.
 *
 *   node --env-file=.env.local scripts/seed-sponsor-event-walk.mjs          # make the events and sponsors, print the page addresses
 *   node --env-file=.env.local scripts/seed-sponsor-event-walk.mjs --undo   # remove everything this script made
 *
 * Makes four "Sponsor walk ..." events: one COMING and shown to everyone (three sponsors on it: one with a logo that loads, one with
 * no logo, one whose logo address fails), one CANCELLED (a sponsor placed on it, to prove nothing shows), one for STAFF only, and one
 * ENDED (so the picker shows it greyed out). Three "Walk Event ..." sponsors. Nothing else is touched; the undo removes only these
 * names (their places go with them).
 */
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('✗ Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. Run with --env-file=.env.local'); process.exit(1); }
if (url.includes('qcttcboqysynwcdyghil')) { console.error('✗ Refusing to run: that is the PRODUCTION project.'); process.exit(1); }

const db = createClient(url, key, { auth: { persistSession: false } });
const must = ({ data, error }, what) => { if (error) { console.error(`✗ ${what}: ${error.message}`); process.exit(1); } return data; };
const ORG_SLUG = 'uat-rep-club';
const ORIGIN = 'http://localhost:3000';
const EVENT_PREFIX = 'Sponsor walk';
const SPONSOR_PREFIX = 'Walk Event';

const org = must(await db.from('organizations').select('id').eq('slug', ORG_SLUG).single(), 'find UAT Rep Club');
const ourEvents = async () => must(await db.from('club_events').select('id, name').eq('org_id', org.id).like('name', `${EVENT_PREFIX}%`), 'its events');
const ourSponsors = async () => must(await db.from('club_sponsors').select('id, name').eq('org_id', org.id).like('name', `${SPONSOR_PREFIX}%`), 'its sponsors');

if (process.argv.includes('--undo')) {
  const s = await ourSponsors();
  if (s.length) must(await db.from('club_sponsors').delete().eq('org_id', org.id).in('id', s.map(r => r.id)), 'remove sponsors');
  const e = await ourEvents();
  if (e.length) must(await db.from('club_events').delete().eq('org_id', org.id).in('id', e.map(r => r.id)), 'remove events');
  console.log(`✓ removed ${s.length} sponsors and ${e.length} events`);
  process.exit(0);
}

const toronto = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Toronto' }));
const plus = n => new Date(toronto.getTime() + n * 86_400_000).toISOString().slice(0, 10);
const base = { org_id: org.id, kind: 'banquet', all_day: false, start_time: '18:00', end_time: '20:00', location: 'The clubhouse', signups_on: false, about: 'A walk event for checking the sponsor line.' };
const wanted = [
  { ...base, name: `${EVENT_PREFIX} fall social`, starts_on: plus(21), ends_on: plus(21), shown_to: 'everyone', about: 'Come and meet the club. Pizza for everyone, and a short word from the president.' },
  { ...base, name: `${EVENT_PREFIX} sign-up dinner`, starts_on: plus(35), ends_on: plus(35), shown_to: 'everyone', signups_on: true, signup_spots: 20, about: 'A dinner families sign up for, so the sponsor line can be read above the sign-up box.' },
  { ...base, name: `${EVENT_PREFIX} cancelled picnic`, starts_on: plus(28), ends_on: plus(28), shown_to: 'everyone', cancelled_at: new Date().toISOString() },
  { ...base, name: `${EVENT_PREFIX} staff meeting`, starts_on: plus(14), ends_on: plus(14), shown_to: 'staff' },
  { ...base, name: `${EVENT_PREFIX} spring social`, starts_on: plus(-40), ends_on: plus(-40), shown_to: 'everyone' },
];
const have = new Map((await ourEvents()).map(e => [e.name, e.id]));
for (const w of wanted) {
  if (have.has(w.name)) continue;
  const r = must(await db.from('club_events').insert(w).select('id, name').single(), w.name);
  have.set(r.name, r.id);
}

// A coloured test logo as a data address (the stock logos are white strokes and vanish on a white tile).
const BAKERY_LOGO = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40"><rect width="120" height="40" rx="6" fill="#b45309"/><text x="60" y="26" font-family="Arial" font-size="16" font-weight="700" fill="#fff" text-anchor="middle">BAKERY</text></svg>');
const sponsorsWanted = [
  { name: `${SPONSOR_PREFIX} Bakery`, logo_url: BAKERY_LOGO, link: 'https://example.com/bakery' },
  { name: `${SPONSOR_PREFIX} Plumbing and Heating`, logo_url: null, link: null },
  { name: `${SPONSOR_PREFIX} Garage`, logo_url: '/walk-logos/this-logo-does-not-exist.png', link: 'https://example.com/garage' },
];
const haveS = new Map((await ourSponsors()).map(s => [s.name, s.id]));
const last = must(await db.from('club_sponsors').select('position').eq('org_id', org.id).order('position', { ascending: false }).limit(1).maybeSingle(), 'last position');
let position = last?.position ?? 0;
for (const s of sponsorsWanted) {
  if (haveS.has(s.name)) continue;
  const r = must(await db.from('club_sponsors').insert({ org_id: org.id, ...s, position: ++position }).select('id, name').single(), s.name);
  haveS.set(r.name, r.id);
}

const place = async (sponsorName, eventName) => {
  const sponsor_id = haveS.get(sponsorName); const target_id = have.get(eventName);
  const there = must(await db.from('club_sponsor_places').select('sponsor_id').eq('org_id', org.id).eq('kind', 'event').eq('target_id', target_id).eq('sponsor_id', sponsor_id), 'its place');
  if (there.length) return;
  must(await db.from('club_sponsor_places').insert({ org_id: org.id, sponsor_id, kind: 'event', target_id, ends_on: null, source: 'typed' }), `place ${sponsorName}`);
};
for (const s of sponsorsWanted) await place(s.name, `${EVENT_PREFIX} fall social`);
await place(`${SPONSOR_PREFIX} Plumbing and Heating`, `${EVENT_PREFIX} sign-up dinner`);
await place(`${SPONSOR_PREFIX} Bakery`, `${EVENT_PREFIX} cancelled picnic`);
await place(`${SPONSOR_PREFIX} Bakery`, `${EVENT_PREFIX} spring social`); // so the picker has an ended event to grey out

console.log('✓ Events and sponsors are in place on UAT Rep Club.');
for (const w of wanted) {
  const addr = must(await db.from('club_event_addresses').select('slug').eq('event_id', have.get(w.name)).maybeSingle(), 'its address');
  console.log(`  ${w.name}: ${addr?.slug ? `${ORIGIN}/${ORG_SLUG}/events/${addr.slug}` : '(no public address)'}`);
}
console.log('  Remove it all: node --env-file=.env.local scripts/seed-sponsor-event-walk.mjs --undo');
