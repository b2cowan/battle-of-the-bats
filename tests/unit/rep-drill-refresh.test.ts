import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  blockUsesDrill,
  detachStationFromDrill,
  drillToStation,
  libraryNameMatch,
  followTagIds,
  followTagged,
  libraryRestoreCheck,
  refreshBlockFromDrill,
  refreshPlanFromDrill,
  refreshStationFromDrill,
  rewordBlockTags,
  rewordPlanTags,
} from '../../lib/rep-drills.ts';
import type { PracticePlan, PracticePlanBlock, PracticeStation, RepTeamDrill, RepTeamTag } from '../../lib/types.ts';

/**
 * Saving a drill re-copies it into what has not happened yet (owner ruling D3, 2026-10-02): the
 * pure half of that walk. Which practices count as "not happened yet" is the server walk's query;
 * these pin what happens INSIDE a plan once it has been chosen.
 */

function tag(id: string, name: string): RepTeamTag {
  return { id, orgId: 'o1', teamId: 't1', kind: 'focus', name, createdBy: null, createdAt: '', updatedAt: '' };
}

function drill(over: Partial<RepTeamDrill> = {}): RepTeamDrill {
  return {
    id: 'd1', orgId: 'o1', teamId: 't1', name: 'Partner throwing', tags: [tag('tg1', 'Throwing')],
    usualMinutes: 15, description: 'Stable base, longer distance.', goal: 'Glove-side elbow up',
    coachingPoints: ['Step through', 'Finish to the target', 'Call the ball'], setup: 'Two lines, 20 feet',
    equipment: ['Balls', 'Cones'], equipmentTagIds: [],
    isActive: true, sortOrder: 0, createdBy: null, createdAt: '', updatedAt: '', ...over,
  };
}

const updated = drill({
  description: 'Stable base, shorter distance.', coachingPoints: ['Step through', 'Finish to the target', 'Feet set', 'Call the ball'],
  equipment: ['Balls'], tags: [tag('tg1', 'Throwing'), tag('tg2', 'Warm-up')],
});

/** A linked station as a practice holds it: the drill half, plus the practice's own people and note. */
function linked(id = 's1'): PracticeStation {
  return { ...drillToStation(drill(), () => id), staffTagIds: ['st1'], playerIds: ['p1', 'p2'], note: 'Short throws only tonight', rotationNote: 'Start at the fence' };
}

function block(stations: PracticeStation[], title = 'Partner throwing'): PracticePlanBlock {
  return { id: 'b1', title, duration: { minutes: 20 }, stations };
}

describe('a linked station takes the drill again — the drill half replaced, the practice half kept', () => {
  it('replaces every word, the tag snapshot and the kit with the drill’s', () => {
    const next = refreshStationFromDrill(linked(), updated);
    assert.equal(next.description, 'Stable base, shorter distance.');
    assert.deepEqual(next.coachingPoints, ['Step through', 'Finish to the target', 'Feet set', 'Call the ball']);
    assert.deepEqual(next.equipment, ['Balls']);
    assert.deepEqual(next.drillTags, ['Throwing', 'Warm-up']);
    assert.equal(next.drillId, 'd1');
  });

  it('keeps the station id, who runs it, who is at it, the rotation note and just-for-tonight', () => {
    const next = refreshStationFromDrill(linked('keep-me'), updated);
    assert.equal(next.id, 'keep-me');
    assert.deepEqual(next.staffTagIds, ['st1']);
    assert.deepEqual(next.playerIds, ['p1', 'p2']);
    assert.equal(next.rotationNote, 'Start at the fence');
    assert.equal(next.note, 'Short throws only tonight');
  });

  it('a field the drill no longer has leaves the station too — wholesale, never merged', () => {
    const next = refreshStationFromDrill(linked(), drill({ setup: null, coachingPoints: [], equipment: [], tags: [] }));
    assert.equal(next.setup, undefined);
    assert.equal(next.coachingPoints, undefined);
    assert.equal(next.equipment, undefined);
    assert.equal(next.drillTags, undefined);
  });

  it('relinks a detached station — a station saved back over its drill is that drill again', () => {
    const detached = { ...detachStationFromDrill(linked()), description: 'Stable base, shorter distance.' };
    const next = refreshStationFromDrill(detached, updated);
    assert.equal(next.drillId, 'd1');
    assert.deepEqual(next.playerIds, ['p1', 'p2']);
  });
});

describe('a block and a plan — only stations still linked to THIS drill move', () => {
  it('leaves a station "edited just for this practice" exactly as the coach wrote it', () => {
    const mine = { ...detachStationFromDrill(linked('s2')), description: 'My own version' };
    const r = refreshBlockFromDrill(block([linked('s1'), mine]), updated);
    assert.equal(r.changed, true);
    assert.equal(r.block.stations![0].description, 'Stable base, shorter distance.');
    assert.equal(r.block.stations![1], mine);
  });

  it('leaves a station from ANOTHER drill alone', () => {
    const other = drillToStation(drill({ id: 'd2', name: 'Long toss' }), () => 's9');
    const r = refreshBlockFromDrill(block([other], 'Long toss'), updated);
    assert.equal(r.changed, false);
    assert.equal(r.block.stations![0], other);
  });

  it('reports no change — and hands back the same object — when the plan already carries this version', () => {
    const plan: PracticePlan = { version: 1, blocks: [block([refreshStationFromDrill(linked(), updated)])] };
    const r = refreshPlanFromDrill(plan, updated);
    assert.equal(r.changed, false);
    assert.equal(r.plan, plan);
  });

  it('walks every block of a plan', () => {
    const plan: PracticePlan = { version: 1, blocks: [block([linked('s1')]), { ...block([linked('s2')]), id: 'b2' }] };
    const r = refreshPlanFromDrill(plan, updated);
    assert.equal(r.changed, true);
    assert.ok(r.plan.blocks.every(b => b.stations![0].description === 'Stable base, shorter distance.'));
    assert.equal(plan.blocks[0].stations![0].description, 'Stable base, longer distance.', 'the input plan is not mutated');
  });

  it('a renamed drill retitles a block that still wears its old name, and only that', () => {
    const renamed = drill({ name: 'Partner throws' });
    assert.equal(refreshBlockFromDrill(block([linked()]), renamed, 'Partner throwing').block.title, 'Partner throws');
    assert.equal(refreshBlockFromDrill(block([linked()], 'Warm-up throws'), renamed, 'Partner throwing').block.title, 'Warm-up throws');
    // A circuit of stations is titled by the coach, never by one of its drills.
    assert.equal(refreshBlockFromDrill(block([linked('s1'), linked('s2')]), renamed, 'Partner throwing').block.title, 'Partner throwing');
  });

  it('says whether a block still uses the drill', () => {
    assert.equal(blockUsesDrill(block([linked()]), 'd1'), true);
    assert.equal(blockUsesDrill(block([detachStationFromDrill(linked())]), 'd1'), false);
    assert.equal(blockUsesDrill({ stations: undefined }, 'd1'), false);
  });
});

describe('the name decides — the database’s own rule', () => {
  const items = [{ name: 'Hitting night', isActive: true }, { name: 'Rain-day gym', isActive: false }];

  it('matches capitals and outer spaces aside', () => {
    assert.equal(libraryNameMatch(items, '  hitting NIGHT ')?.name, 'Hitting night');
  });

  it('ignores a retired item — its name is free to reuse', () => {
    assert.equal(libraryNameMatch(items, 'Rain-day gym'), null);
  });

  it('an item with no active flag counts as active, and an empty name matches nothing', () => {
    assert.equal(libraryNameMatch([{ name: 'Tuesday basics' }], 'tuesday basics')?.name, 'Tuesday basics');
    assert.equal(libraryNameMatch(items, '   '), null);
  });
});

// Practice plans Stage 1, Session 1C, fixes 2 and 2b (2026-12-31).
describe('a retired item comes back under a create\'s two rules', () => {
  const rule = { max: 2, noun: 'circuit' };
  const lib = [{ id: 'a', name: 'Skills', isActive: true }, { id: 'r', name: 'skills ', isActive: false }, { id: 's', name: 'Spare', isActive: false }];

  it('a taken name is refused by its name, capitals and outer spaces aside', () => {
    assert.deepEqual(libraryRestoreCheck(lib, 'r', rule).refusal, { error: 'You already have a circuit called “skills”.', status: 409 });
    assert.deepEqual(libraryRestoreCheck(lib, 'r', rule, 'Skills B'), { name: 'Skills B', refusal: null }, 'renamed in the same press');
  });
  it('a full library is refused; one with room is not', () => {
    assert.equal(libraryRestoreCheck(lib, 's', rule).refusal, null);
    const full = [...lib, { id: 'b', name: 'Tees', isActive: true }];
    assert.deepEqual(libraryRestoreCheck(full, 's', rule).refusal, { error: 'You can keep up to 2 circuits. Retire one to restore this one.', status: 400 });
  });
  it('an item already active, or not the team\'s, is not coming back', () => {
    const full = [...lib, { id: 'b', name: 'Tees', isActive: true }];
    assert.equal(libraryRestoreCheck(full, 'a', rule).refusal, null);
    assert.equal(libraryRestoreCheck(full, 'nobody', rule).refusal, null);
  });
  it('all three routes ask it, and none answers a clash with an empty name', () => {
    for (const dir of ['drills/[drillId]', 'circuits/[circuitId]', 'plan-templates/[templateId]']) {
      const src = readFileSync(`app/api/coaches/[orgSlug]/teams/[teamId]/development/${dir}/route.ts`, 'utf8');
      assert.match(src, /libraryRestoreCheck\(/, dir);
      assert.doesNotMatch(src, /\?\? ''\}”/, dir);
    }
  });
});

// Practice plans Stage 1, Session 1C, fix 4 (2026-12-31).
describe('a renamed or merged focus tag — the word on a drill\'s station follows', () => {
  const worn = (...drillTags: string[]) => block([{ ...linked(), drillTags }]);
  const tagsOf = (b: PracticePlanBlock) => b.stations![0].drillTags;

  it('changes that word only, capitals aside, and leaves the input alone', () => {
    const before = worn('hitting', 'Bunting');
    const r = rewordBlockTags(before, { from: 'Hitting', to: 'Batting' });
    assert.equal(r.changed, true);
    assert.deepEqual(tagsOf(r.block), ['Batting', 'Bunting']);
    assert.deepEqual(tagsOf(before), ['hitting', 'Bunting']);
  });
  it('a word that only contains it is another tag', () => {
    assert.equal(rewordBlockTags(worn('Hitting mechanics'), { from: 'Hitting', to: 'Batting' }).changed, false);
  });
  it('a merge of two words on one station leaves one', () => {
    assert.deepEqual(tagsOf(rewordBlockTags(worn('Bunting', 'Hitting'), { from: 'Bunting', to: 'Hitting' }).block), ['Hitting']);
  });
  it('a change of capitals alone is a change', () => {
    assert.deepEqual(tagsOf(rewordBlockTags(worn('hitting'), { from: 'hitting', to: 'Hitting' }).block), ['Hitting']);
  });
  it('walks every block, and hands back the SAME plan when nothing wore the word', () => {
    const plan: PracticePlan = { version: 1, blocks: [worn('Hitting'), { id: 'b2', title: 'Talk', duration: { minutes: 5 } }, { ...worn('Hitting'), id: 'b3' }] };
    const r = rewordPlanTags(plan, { from: 'Hitting', to: 'Batting' });
    assert.deepEqual([tagsOf(r.plan.blocks[0]), tagsOf(r.plan.blocks[2])], [['Batting'], ['Batting']]);
    assert.equal(rewordPlanTags(plan, { from: 'Fielding', to: 'Gloves' }).plan, plan);
  });
  it('a merge swaps the tag an open template or circuit has picked, once; a rename leaves its picks alone', () => {
    const merge = { from: 'Bunting', to: 'Hitting', fromId: 'bunt', toId: 'hit' };
    assert.deepEqual(followTagIds(['bunt', 'arm'], merge), ['hit', 'arm']);
    assert.deepEqual(followTagIds(['bunt', 'hit'], merge), ['hit']);
    const rename = { from: 'Bunting', to: 'Bunts', fromId: 'bunt', toId: 'bunt' };
    assert.deepEqual(followTagIds(['bunt'], rename), ['bunt']);
    const lib = [{ tags: [{ id: 'bunt', name: 'Bunting' }, { id: 'hit', name: 'Hitting' }] }, { tags: [{ id: 'arm', name: 'Arm care' }] }];
    assert.deepEqual(followTagged(lib, merge), [{ tags: [{ id: 'hit', name: 'Hitting' }] }, lib[1]]);
    assert.deepEqual(followTagged(lib, rename)[0].tags[0], { id: 'bunt', name: 'Bunts' });
    // The field the merge was made from follows too: a drill's sheet and "Save to my drills" hold their picks themselves.
    assert.match(readFileSync('components/coaches/TagSearchCombobox.tsx', 'utf8'), /selectedIds\.includes\(change\.fromId\)\) onChange\(followTagIds\(selectedIds, change\)\)/);
    for (const page of ['templates/[templateId]', 'circuits/[circuitId]']) {
      const src = readFileSync(`app/[orgSlug]/coaches/teams/[teamId]/practice/${page}/page.tsx`, 'utf8');
      assert.match(src, /useFollowFocusTag\(\{ plan, setPlan, tagIds, setTagIds, touch,/, page);
    }
  });
  it('a rename changes the plans before the tag, and refuses a taken name before either', () => {
    const routes = readFileSync('lib/coach-tag-routes.ts', 'utf8');
    const patch = routes.slice(routes.indexOf('const PATCH = '), routes.indexOf('const DELETE = '));
    const [taken, walk, write] = ["tagWriteError({ code: '23505' }", 'await config.rewordForRename(', 'await renameRepTeamTag('].map(s => patch.indexOf(s));
    assert.ok(taken > -1 && taken < walk && walk < write);
  });
  it('the focus library runs it on a rename and a merge, and the walk stops at practices that have started', () => {
    const routes = readFileSync('lib/coach-tag-routes.ts', 'utf8');
    assert.match(routes, /repointForMerge: rewordFocusTagOnMerge,\s+rewordForRename: rewordFocusTagAcrossTeam,/);
    const walk = readFileSync('lib/rep-drill-refresh.ts', 'utf8');
    assert.match(walk, /\.gt\('starts_at', new Date\(\)\.toISOString\(\)\)/);
  });
});

// Practice plans Stage 1, Session 1C, fix 5 (owner ruling 2026-12-31: two groups, "Another practice").
describe('"Another practice" — what has happened first, then what is still to come', () => {
  it('reads the whole season, and splits the list at the start of each practice', () => {
    const db = readFileSync('lib/db.ts', 'utf8');
    const at = db.indexOf('export async function getRepTeamEventsWithPracticePlans(');
    assert.ok(at > -1);
    assert.match(db.slice(at, at + 900), /\.limit\(400\)/, 'forty hid the spring by midsummer');
    const page = readFileSync('app/[orgSlug]/coaches/teams/[teamId]/practice/[eventId]/page.tsx', 'utf8');
    assert.ok(page.includes("label: 'Another practice',"));
    assert.match(page, /const happened = matching\.filter\(p => practiceStarted\(p\.startsAt, nowMs\)\);\s+const toCome = matching\.filter\(p => !practiceStarted\(p\.startsAt, nowMs\)\)\.reverse\(\);/);
    assert.ok(page.indexOf('{happened.map(row)}') < page.indexOf('>Still to come</h3>'));
  });
});
