/**
 * seed-club-seats-stage5.mjs — dev fixtures for Club seats Stage 5 (words and look): what the Stage 3 and 4 fixtures lack.
 *
 * ADDS to the standing `uat-rep-club` fixture and runs AFTER scripts/seed-club-seats-stage3.mjs and -stage4.mjs, which it never
 * touches. Idempotent: every row is found first and put back as drawn. It creates no login and sends nothing.
 *
 *   node --env-file=.env.local scripts/seed-club-seats-stage5.mjs
 *
 * What it adds, org `uat-rep-club`:
 *   Two staff invites waiting for the club's approval: a team treasurer for 15U AA (Senior) and a helper for 13U AAA (Junior).
 *     The club's "Require admin approval" switch is left as it is (off by default).
 *   Tags, awards and drills filled: 3 game tags, 2 more money tags, 3 more award types (one retired), 4 drills (one retired).
 *
 *   A coach's request to bring a team in (the Stage 5 walk): Chris Hadley asks for "UAT Standalone Team (No Metrics)". The walk
 *     opens it and declines it; it is never approved, because an approved team leaves the coach's own portal for good.
 *
 * ⚠ DEV ONLY: refuses to run unless the Supabase URL is the DEV project (and always refuses the production one).
 */
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const PROD_REF = 'qcttcboqysynwcdyghil';
const DEV_REF = 'npgnrxaitgbtbtvvykto';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('✗ Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. Run with --env-file=.env.local'); process.exit(1); }
if (url.includes(PROD_REF)) { console.error('✗ Refusing to run: that is the PRODUCTION project.'); process.exit(1); }
if (!url.includes(DEV_REF)) { console.error('✗ Refusing to run: the Supabase URL is not the known DEV project.'); process.exit(1); }

const db = createClient(url, key, { auth: { persistSession: false } });
const ok = (m) => console.log(`  ✓ ${m}`);
async function run(label, q) { const { data, error } = await q; if (error) { console.error(`✗ ${label}: ${error.message}`); process.exit(1); } return data; }

const org = await run('org', db.from('organizations').select('id, name').eq('slug', 'uat-rep-club').maybeSingle());
if (!org) { console.error('✗ uat-rep-club does not exist on dev. Build it first with scripts/seed-club-fixture.mjs'); process.exit(1); }
const teams = await run('teams', db.from('rep_teams').select('id, name').eq('org_id', org.id));
console.log(`\n── Club seats Stage 5 fixtures on ${org.name}`);

const INVITES = [
  { team: '15U AA', email: 'priya.anand@uat-rep-club.local', kind: 'treasurer' },
  { team: '13U AAA', email: 'marc.bouchard@uat-rep-club.local', kind: 'helper' },
];
for (const i of INVITES) {
  const team = teams.find(t => t.name === i.team);
  if (!team) { console.error(`✗ ${i.team} is missing; rebuild the club fixture.`); process.exit(1); }
  const head = (await run('head', db.from('rep_team_coaches').select('user_id').eq('team_id', team.id).eq('coach_role', 'head_coach').not('user_id', 'is', null).limit(1)))[0];
  if (!head) { console.error(`✗ ${i.team} has no head coach; re-run the Stage 3 seed.`); process.exit(1); }
  const row = { status: 'pending_approval', staff_kind: i.kind, coach_role: 'assistant_coach', sent_by: 'portal', expires_at: new Date(Date.now() + 7 * 864e5).toISOString() };
  const had = await run('invite', db.from('assistant_invite_tokens').select('id').eq('team_id', team.id).eq('invited_email', i.email).limit(1));
  if (had[0]) await run('invite update', db.from('assistant_invite_tokens').update(row).eq('id', had[0].id));
  else await run('invite insert', db.from('assistant_invite_tokens').insert({ ...row, org_id: org.id, team_id: team.id, invited_by_user_id: head.user_id, invited_email: i.email, team_name: i.team, token_hash: crypto.randomBytes(32).toString('hex') }));
  ok(`${i.email} waits for approval as ${i.kind} on ${i.team}`);
}

// A coach asks to bring their own team in: the coach's yes is recorded, the club's is not (lib/team-ownership-transfer.ts).
const workspace = await run('workspace', db.from('team_workspaces').select('id, rep_team_id, primary_owner_user_id, rep_teams!inner(name)').eq('rep_teams.name', 'UAT Standalone Team (No Metrics)').maybeSingle());
if (!workspace?.primary_owner_user_id) { console.error('✗ The standalone team (No Metrics) is missing, so no coach can ask.'); process.exit(1); }
const open = await run('open requests', db.from('team_org_links').select('id').eq('team_workspace_id', workspace.id).in('status', ['requested', 'invited', 'linked', 'ownership_pending', 'org_owned']).limit(1));
if (!open[0]) {
  await run('request', db.from('team_org_links').insert({
    team_workspace_id: workspace.id, rep_team_id: workspace.rep_team_id, linked_org_id: org.id, status: 'ownership_pending', link_type: 'ownership',
    sharing_level: 'full_org_owned', billing_mode_after_approval: null,
    approved_by_team_user_id: workspace.primary_owner_user_id, requested_by_user_id: workspace.primary_owner_user_id, approved_by_org_user_id: null,
  }));
}
ok('a coach asks to bring UAT Standalone Team (No Metrics) into the club');

async function shared(table, match, row) {
  let q = db.from(table).select('id').eq('org_id', org.id).is('team_id', null);
  for (const [k, v] of Object.entries(match)) q = q.eq(k, v);
  const had = await run(table, q.limit(1));
  if (had[0]) await run(table, db.from(table).update(row).eq('id', had[0].id));
  else await run(table, db.from(table).insert({ org_id: org.id, team_id: null, ...match, ...row }));
}
for (const name of ['Provincials', 'Rivalry week', 'Showcase']) await shared('rep_team_tags', { kind: 'game', name }, { name });
for (const name of ['Winter dome', 'Fundraiser']) await shared('rep_team_tags', { kind: 'expense', name }, { name });
for (const [name, emoji, is_active] of [['Player of the game', '⭐', true], ['Hustle', '⚡', true], ['Coaches’ pick', '🎖️', false]]) await shared('rep_team_award_types', { name }, { emoji, is_active });
for (const [name, usual_minutes, is_active] of [['Four corners', 10, true], ['Relay and cut-off', 15, true], ['Base-running reads', 12, true], ['Old warm-up', 8, false]]) await shared('rep_team_drills', { name }, { usual_minutes, is_active });
ok('Tags, awards and drills: game tags, money tags, award types and drills, one award type and one drill retired');
