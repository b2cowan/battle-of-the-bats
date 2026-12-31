/**
 * seed-practice-fixes-walk.mjs  (DEV ONLY)
 *
 * Walk data for Practice plans Stage 1, Session 1C (the fixes), on its own team, "UAT Practice Fixes", in the coach fixture's club: a season of
 * 44 practices that have happened, two planned ahead, one blank; a retired drill, circuit and template whose names are in
 * use; a focus tag only a circuit wears; a drill with a tag placed on a past and an upcoming practice; equipment on a
 * plain block.
 *
 * ⚠ A run puts the team back to that state. Everything else on the team goes first (it runs seed-first-plan-team.mjs
 * for that team). "UAT First Plan" itself stays empty, as the layout sweep needs it.
 *
 * Run:  node --env-file=.env.local scripts/seed-practice-fixes-walk.mjs
 */
import { createClient } from '@supabase/supabase-js';

process.env.FIRST_PLAN_TEAM = 'UAT Practice Fixes';
await import('./seed-first-plan-team.mjs');

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

const org = ok(await db.from('organizations').select('id').eq('slug', process.env.UAT_COACH_ORG_SLUG || process.env.UAT_ORG_SLUG).single());
const team = ok(await db.from('rep_teams').select('id').eq('org_id', org.id).eq('slug', 'uat-practice-fixes').single());
const year = ok(await db.from('rep_program_years').select('id').eq('team_id', team.id).eq('status', 'active').single());
const own = { org_id: org.id, team_id: team.id };
const add = async (table, rows) => ok(await db.from(table).insert(rows).select());

const tags = Object.fromEntries((await add('rep_team_tags', [
  ['focus', 'Hitting'], ['focus', 'Bunting'], ['focus', 'Fielding'], ['equipment', 'Tees'], ['equipment', 'Old tees'], ['equipment', 'Cones'],
].map(([kind, name]) => ({ ...own, kind, name })))).map(t => [t.name, t.id]));

const drill = (name, extra = {}) => ({ ...own, name, ...extra });
const [toss] = await add('rep_team_drills', drill('Front toss', { description: 'Short toss from the side.', equipment_tag_ids: [tags['Old tees']] }));
await add('rep_team_drills', drill('Ladder', { description: 'Quick feet.' }));
await add('rep_team_drills', drill('Ladder', { description: 'The old one.', is_active: false }));
ok(await db.from('rep_team_drill_tags').insert([{ drill_id: toss.id, tag_id: tags.Hitting }, { drill_id: toss.id, tag_id: tags.Bunting }]));

/** Front toss as a practice holds it: the drill's words, tags and equipment copied on. */
const tossStation = id => ({ id, name: 'Front toss', drillId: toss.id, drillTags: ['Bunting', 'Hitting'], description: 'Short toss from the side.', equipmentTagIds: [tags['Old tees']] });
const block = (id, title, minutes, extra = {}) => ({ id, title, duration: { minutes }, ...extra });
const plan = (...blocks) => ({ version: 1, blocks });

const circuit = { ...own, name: 'Skills circuit', block: block('circuit', 'Skills', 30, { stations: [tossStation('c1'), { id: 'c2', name: 'Ground balls', equipmentTagIds: [tags['Old tees']] }] }) };
const [skills] = await add('rep_team_circuits', circuit);
await add('rep_team_circuits', { ...circuit, is_active: false });
ok(await db.from('rep_team_circuit_tags').insert({ circuit_id: skills.id, tag_id: tags.Fielding }));

const template = { ...own, name: 'Tuesday basics', plan: plan(block('t1', 'Warm-up', 15), block('t2', 'Front toss', 20, { stations: [tossStation('ts')] })) };
await add('rep_team_plan_templates', template);
await add('rep_team_plan_templates', { ...template, is_active: false });

const at = (days, minutes = 0) => new Date(Math.floor(Date.now() / 864e5) * 864e5 + days * 864e5 + (23 * 60 + minutes) * 6e4).toISOString();
const practice = (name, days, practice_plan) => ({
  ...own, program_year_id: year.id, event_type: 'practice', name, starts_at: at(days), ends_at: at(days, 90), status: 'scheduled', practice_plan,
});
const withToss = title => plan(
  block('b1', title, 15, { description: 'Jog the bases, then partner throws.', equipmentTagIds: [tags.Cones] }),
  block('b2', 'Front toss', 25, { stations: [tossStation('s1')] }),
);
await add('rep_team_events', [
  ...Array.from({ length: 43 }, (_, i) => practice('Practice', -2 - i * 3, i === 0 ? withToss('Warm-up') : plan(block('p1', 'Warm-up', 15), block('p2', 'Scrimmage', 60)))),
  practice('First practice of the season', -2 - 43 * 3, plan(block('f1', 'Names and rules', 20), block('f2', 'Throwing', 30))),
  practice('Pitchers and catchers', 9, withToss('Arm care')),
  practice('Indoor practice', 12, plan(block('i1', 'Warm-up', 15))),
]);
console.log('✓ Session 1C walk data is on UAT Practice Fixes.');
