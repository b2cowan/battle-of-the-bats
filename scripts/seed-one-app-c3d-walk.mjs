/**
 * seed-one-app-c3d-walk.mjs  (DEV ONLY)
 *
 * The one state the walk of One app Session C3-D ("Inbox rows") could not find on a standing login: a FOLLOWER with kept
 * alerts. It gives uat-visitor-h@uat-walk.local four: a final score, a moved game, and playoffs set and champions crowned,
 * whose titles open with FieldLogicHQ's trophy, which a phone drops. Needs scripts/seed-one-app-c3c-walk.mjs first (the
 * account and Walk Winter Cup).
 *
 * Idempotent: a run replaces that person's kept alerts. `--remove` clears them.
 * Run:  node --env-file=.env.local scripts/seed-one-app-c3d-walk.mjs
 */
import { createClient } from '@supabase/supabase-js';
import { findUserByEmail } from './lib/fixture-user.mjs';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('✗ Run it with --env-file=.env.local.'); process.exit(1); }
if (url.includes('qcttcboqysynwcdyghil')) { console.error('✗ Refusing to run: that is the PRODUCTION project.'); process.exit(1); }
const db = createClient(url, key, { auth: { persistSession: false } });
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

const user = await findUserByEmail(db, 'uat-visitor-h@uat-walk.local');
const cup = ok(await db.from('tournaments').select('id, org_id').eq('slug', 'walk-winter-cup').maybeSingle());
if (!user || !cup) { console.error('✗ Run scripts/seed-one-app-c3c-walk.mjs first.'); process.exit(1); }

ok(await db.from('follower_alerts').delete().eq('user_id', user.id));
if (process.argv.includes('--remove')) { console.log('Removed.'); process.exit(0); }

const game = ok(await db.from('games').select('id').eq('tournament_id', cup.id).order('game_date').limit(1).single()); // a score's alert names its game
const link = '/uat-test-org/walk-winter-cup/schedule';
const alerts = [
  ['score', 'Final: Walk Badgers 6, Walk Otters 4', 'Walk Winter Cup · U15'],
  ['playoffs', '🏆 U15 playoffs are set!', 'Walk Winter Cup · see who plays who.'],
  ['champions', '🏆 Champions crowned!', 'Walk Winter Cup · Walk Badgers won U15.'],
  ['schedule_change', 'Game moved: Walk Badgers vs Walk Otters', 'Walk Winter Cup · now 9:00 a.m. on Field 2, not 6:00 a.m. on Field 1. The coaches asked for the later start because the lights on Field 1 are still being fixed, and every other game that day stays where it was.'],
];
ok(await db.from('follower_alerts').insert(alerts.map(([kind, title, body], i) => ({
  user_id: user.id, org_id: cup.org_id, tournament_id: cup.id, kind, title, body, link,
  game_id: kind === 'score' ? game.id : null,
  group_key: `c3d-walk:${kind}`, created_at: new Date(Date.now() - (i + 1) * 60_000).toISOString(),
}))));
console.log(`uat-visitor-h: ${alerts.length} kept alerts.`);
