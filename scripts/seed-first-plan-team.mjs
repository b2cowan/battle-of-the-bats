/**
 * seed-first-plan-team.mjs  (DEV ONLY)
 *
 * The one state no other fixture holds: a team with NOTHING TO START FROM (Practice plans Stage 1, Session 1A, 2026-12-30).
 * "UAT First Plan" in the coach fixture's club has one upcoming practice and nothing else: no players, no plan, no
 * templates, circuits, drills or tags, and no past season. The coach fixture (UAT_COACH_EMAIL) is its head coach, so the
 * layout sweep's own coach session opens it and the walk needs no second login.
 *
 * ⚠ A run puts the team BACK to that state: everything a walk made on it (practices, templates, circuits, drills, tags,
 * players, announcements) is deleted. It touches only the team with this slug.
 * FIRST_PLAN_TEAM="UAT Practice Fixes" runs it on that team instead (Session 1C's walk data): the layout sweep needs "UAT First Plan" empty.
 *
 * Run:  node --env-file=.env.local scripts/seed-first-plan-team.mjs
 */
import { createClient } from '@supabase/supabase-js';
import { findUserByEmail } from './lib/fixture-user.mjs';
import { zonedWallClockToUtc } from '../lib/timezone.ts';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const orgSlug = process.env.UAT_COACH_ORG_SLUG || process.env.UAT_ORG_SLUG;
const coachEmail = process.env.UAT_COACH_EMAIL;
if (!url || !key || !orgSlug || !coachEmail) { console.error('✗ Run it with --env-file=.env.local.'); process.exit(1); }
if (url.includes('qcttcboqysynwcdyghil')) { console.error('✗ Refusing to run: that is the PRODUCTION project.'); process.exit(1); }
const db = createClient(url, key, { auth: { persistSession: false } });
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

const org = ok(await db.from('organizations').select('id').eq('slug', orgSlug).single());
const user = await findUserByEmail(db, coachEmail);
if (!user) { console.error('✗ Run scripts/seed-uat-coach-fixture.mjs first.'); process.exit(1); }

const NAME = process.env.FIRST_PLAN_TEAM || 'UAT First Plan';
if (!['UAT First Plan', 'UAT Practice Fixes'].includes(NAME)) { console.error('✗ Refusing to empty a team other than these two.'); process.exit(1); }
const SLUG = NAME.toLowerCase().replaceAll(' ', '-');
let team = ok(await db.from('rep_teams').select('id').eq('org_id', org.id).eq('slug', SLUG).maybeSingle());
team ??= ok(await db.from('rep_teams').insert({ org_id: org.id, name: NAME, slug: SLUG, sport: 'softball' }).select('id').single());

let year = ok(await db.from('rep_program_years').select('id').eq('team_id', team.id).eq('status', 'active').maybeSingle());
if (!year) {
  const y = new Date().getFullYear() + (new Date().getMonth() >= 8 ? 1 : 0);
  year = ok(await db.from('rep_program_years').insert({ team_id: team.id, org_id: org.id, name: `${y} Season`, year: y, status: 'active' }).select('id').single());
}

ok(await db.from('rep_team_staff_memberships').upsert({
  org_id: org.id, team_id: team.id, user_id: user.id, coach_role: 'head_coach', capabilities: null,
  status: 'active', revoked_at: null, revoked_by: null,
}, { onConflict: 'team_id,user_id' }));
const seat = ok(await db.from('rep_team_coaches').select('id').eq('program_year_id', year.id).eq('user_id', user.id).maybeSingle());
if (!seat) {
  ok(await db.from('rep_team_coaches').insert({
    program_year_id: year.id, team_id: team.id, org_id: org.id, user_id: user.id, coach_role: 'head_coach', capabilities: null,
  }));
}

for (const table of ['rep_team_events', 'rep_team_plan_templates', 'rep_team_circuits', 'rep_team_drills', 'rep_team_tags', 'rep_roster_players']) {
  ok(await db.from(table).delete().eq('team_id', team.id));
}

// The first Sunday at least five days out, 9:30 to 11:00 a.m.: always ahead of today, whenever this runs.
const day = new Date(Date.now() + 5 * 86_400_000);
day.setUTCDate(day.getUTCDate() + ((7 - day.getUTCDay()) % 7));
const date = day.toISOString().slice(0, 10);
const practice = ok(await db.from('rep_team_events').insert({
  program_year_id: year.id, team_id: team.id, org_id: org.id, event_type: 'practice', name: 'Practice', status: 'scheduled',
  starts_at: zonedWallClockToUtc(date, '09:30'), ends_at: zonedWallClockToUtc(date, '11:00'),
  location: 'Lakeshore Dome',
}).select('id').single());

console.log(`${NAME} is empty again: one practice on ${date}.\n  /${orgSlug}/coaches/teams/${team.id}\n  /${orgSlug}/coaches/teams/${team.id}/practice/${practice.id}`);
