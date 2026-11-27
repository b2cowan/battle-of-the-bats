#!/usr/bin/env node
/**
 * PUBLIC TOURNAMENT PAGES · SPONSORS PART 3 — a TOURNAMENT-ONLY organization's sponsor list, for the walk and the layout
 * check (`admin-t-sponsors`). UAT Test Org (`uat-test-org`, Tournament Plus) gets four businesses on its own Sponsors page,
 * as the drawing's tab 7 draws it:
 *   - Northshore Pizza   — on the first live tournament, a last day 30 days out
 *   - Summit Physio      — on two tournaments, no last day ("2 places" once Part 4 builds the count)
 *   - Copper Kettle Diner — on the second live tournament, a last day 60 days out
 *   - Maple Lane Bakery  — ended yesterday, on the finished tournament (Not showing; "finished" in Part 4)
 * Additive and re-runnable: it replaces exactly the businesses it wrote (by name) and touches nothing else.
 *
 *   node --env-file=.env.local scripts/seed-tournament-only-sponsors.mjs
 *
 * Owner sign-in: uat-owner@uat-test-org.local / UATPassword2026!
 */
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('✗ Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. Run with --env-file=.env.local'); process.exit(1); }
if (url.includes('qcttcboqysynwcdyghil')) { console.error('✗ Refusing to run: that is the PRODUCTION project.'); process.exit(1); }

const db = createClient(url, key, { auth: { persistSession: false } });
const die = (what, error) => { if (error) { console.error(`✗ ${what}: ${error.message}`); process.exit(1); } };
const SLUG = 'uat-test-org';

const { data: org, error: oe } = await db.from('organizations').select('id, plan_id').eq('slug', SLUG).maybeSingle();
die('find org', oe);
if (!org) { console.error(`✗ ${SLUG} is not on this database.`); process.exit(1); }
if (org.plan_id !== 'tournament_plus') console.warn(`! ${SLUG} is on ${org.plan_id}, not Tournament Plus: the page is absent there.`);

const { data: tours, error: te } = await db.from('tournaments').select('id, name, status').eq('org_id', org.id).order('start_date', { ascending: false });
die('tournaments', te);
const live = tours.filter(t => !['completed', 'archived'].includes(t.status));
const done = tours.find(t => ['completed', 'archived'].includes(t.status));
if (live.length < 2 || !done) { console.error('✗ Needs two live tournaments and a finished one.'); process.exit(1); }

// The org's day (Toronto), as the app's last day is.
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date());
const shift = (days) => { const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };

const SPONSORS = [
  { name: 'Northshore Pizza', link: 'https://example.com/northshore', places: [[live[0], shift(30)]] },
  { name: 'Summit Physio', link: 'https://example.com/summit', places: [[live[0], null], [live[1], null]] },
  { name: 'Copper Kettle Diner', link: null, places: [[live[1], shift(60)]] },
  { name: 'Maple Lane Bakery', link: 'https://example.com/maple', places: [[done, shift(-1)]] },
];

die('clear', (await db.from('club_sponsors').delete().eq('org_id', org.id).in('name', SPONSORS.map(s => s.name))).error);
const { data: last } = await db.from('club_sponsors').select('position').eq('org_id', org.id).order('position', { ascending: false }).limit(1).maybeSingle();
let position = last?.position ?? 0;
for (const s of SPONSORS) {
  const { data, error } = await db.from('club_sponsors').insert({ org_id: org.id, name: s.name, link: s.link, logo_url: null, position: ++position }).select('id').single();
  die(`add ${s.name}`, error);
  const rows = s.places.map(([t, endsOn]) => ({ org_id: org.id, sponsor_id: data.id, kind: 'tournament', target_id: t.id, ends_on: endsOn, source: 'typed' }));
  die(`places for ${s.name}`, (await db.from('club_sponsor_places').insert(rows)).error);
  console.log(`✓ ${s.name} — ${s.places.map(([t, e]) => `${t.name} ${e ? `until ${e}` : 'no last day'}`).join('; ')}`);
}
console.log(`\nSign in as uat-owner@${SLUG}.local / UATPassword2026! → /${SLUG}/admin/tournaments/sponsors`);
