import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { defaultSettings, readScheduleSettings, rulesOn, type ScheduleSettings } from '../../lib/club-schedule-settings.ts';
import { sameTimeProblems, sameTimeRefusal, sameTimeSlots, type SameTimeTeam } from '../../lib/club-schedule-same-time.ts';
import { EMPTY_SETTINGS, settingsDraftOf, settingsOf } from '../../lib/club-schedule-form.ts';
import type { ScheduleBlock, ScheduleTime } from '../../lib/club-schedule-engine.ts';

/**
 * TEAMS AT THE SAME TIME, ON ENTRY (Club schedules Stage 3, Session 3A). The rule's shape in the one reader, the form's
 * round trip, and the refusals the window and the routes both give: Ask 11 A, the two the engine needs (a team in two
 * at-the-same-time rules, two teams together and apart), and R6 — a group that can never line up, by each of its reasons
 * (round 1 drawing, tab 7, note n-1). The drawn sentences are asserted word for word.
 */

const u = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A13, B11, A9, AA11, AA15, A15] = [1, 2, 3, 4, 5, 6].map(u);
const JUNIOR = u(90);
const TEAMS: SameTimeTeam[] = [
  { id: A13, name: '13U A', groupId: null }, { id: B11, name: '11U B', groupId: null }, { id: A9, name: '9U A', groupId: JUNIOR },
  { id: AA11, name: '11U AA', groupId: JUNIOR }, { id: AA15, name: '15U AA', groupId: null }, { id: A15, name: '15U A', groupId: null },
];
const ALL = TEAMS.map(t => t.id);

const DOME = u(100), F1 = u(101), F2 = u(102);
const VF = new Map([[DOME, [F1, F2]]]);
const block = (facilityIds: string[], weekdays: number[], startTime: string, endTime: string, parts?: Record<string, number[]>): ScheduleBlock =>
  ({ id: 'b', venueId: DOME, facilityIds, weekdays, startTime, endTime, fromDate: null, untilDate: null, ...(parts ? { parts } : {}) });
/** Sundays, Jan 10 – Feb 28, 2027. */
const time = (blocks: ScheduleBlock[]): ScheduleTime => ({ startsOn: '2027-01-10', endsOn: '2027-02-28', blocks, datesOff: [] });
const SUNDAYS = time([block([F1, F2], [7], '09:00', '12:00')]);

function settings(rules: Partial<ScheduleSettings['rules']>): ScheduleSettings {
  const base = defaultSettings();
  return { ...base, teamIds: ALL, rules: { ...base.rules, ...rules } };
}
const cut = (t: ScheduleTime) => sameTimeSlots(t, defaultSettings(), VF);
const refusal = (rules: Partial<ScheduleSettings['rules']>, t: ScheduleTime = SUNDAYS) => sameTimeRefusal(settings(rules), TEAMS, cut(t));
const together = (...teamIds: string[]) => ({ teamIds, groupIds: [], when: 'same' as const });
const apart = (...teamIds: string[]) => ({ teamIds, groupIds: [], when: 'never' as const });
const OFF_SUNDAYS = [{ teamId: B11, date: null, weekday: 7, note: null }];

describe('Stage 3 · the reader holds a same-time rule’s shape', () => {
  const known = { teamIds: new Set(ALL), groupIds: new Set([JUNIOR]), groupOf: new Map(TEAMS.map(t => [t.id, t.groupId])) };
  const read = (sameTime: unknown[], over: Partial<ScheduleSettings> = {}) => {
    const r = readScheduleSettings({ ...settings({}), ...over, rules: { ...defaultSettings().rules, sameTime } }, known);
    return r.ok ? r.value : r.error;
  };
  it('a good rule reads back exactly, both choices, and each counts once among the rules on', () => {
    const v = read([together(A13, B11), { teamIds: [], groupIds: [JUNIOR], when: 'never' }]);
    assert.ok(typeof v !== 'string', String(v));
    assert.deepEqual(v.rules.sameTime, [together(A13, B11), { teamIds: [], groupIds: [JUNIOR], when: 'never' }]);
    assert.equal(rulesOn(v.rules), 4, 'two same-time rules, game days, bookings');
  });
  it('a shape saved before Stage 3 reads as no same-time rules', () => {
    const r = readScheduleSettings({ ...settings({}), rules: { ...defaultSettings().rules, sameTime: undefined } });
    assert.ok(r.ok);
    assert.deepEqual(r.ok && r.value.rules.sameTime, []);
  });
  it('keeps a rule naming no ticked team — it does nothing, and the window shows it not in use', () => {
    const v = read([together(A13, B11)], { teamIds: [AA15] });
    assert.ok(typeof v !== 'string', String(v));
    assert.deepEqual(v.rules.sameTime, [together(A13, B11)]);
  });
  it('refuses a rule with nobody, without its When, or naming a team or group the club hasn’t', () => {
    assert.equal(read([{ teamIds: [], groupIds: [], when: 'same' }]), 'A same-time rule needs its teams.');
    assert.equal(read([{ teamIds: [A13, B11], groupIds: [] }]), 'A same-time rule needs its When: at the same time, or never.');
    assert.equal(read([{ teamIds: [A13, B11], groupIds: [], when: 'sometimes' }]), 'A same-time rule needs its When: at the same time, or never.');
    assert.equal(read([together(A13, u(77))]), 'A same-time rule names a team with no season running. Take it out of the rule.');
    assert.equal(read([{ teamIds: [], groupIds: [u(91)], when: 'same' }]), 'A same-time rule names a level that isn’t the club’s.');
    assert.equal(read(Array.from({ length: 21 }, () => together(A13, B11))), 'Too many same-time rules.');
  });
});

describe('Stage 3 · the form keeps a same-time rule through Settings…', () => {
  it('form → settings → form, both choices; a named rule with one ticked team is never sent', () => {
    const draft = {
      ...EMPTY_SETTINGS, ticked: ALL,
      sameTime: [{ key: 'a', who: [`t:${A13}`, `t:${B11}`], when: 'same' as const }, { key: 'b', who: [`g:${JUNIOR}`], when: 'never' as const }],
    };
    const sent = settingsOf(draft, ALL);
    assert.deepEqual(sent.rules.sameTime, [together(A13, B11), { teamIds: [], groupIds: [JUNIOR], when: 'never' }]);
    const back = settingsDraftOf(sent, new Set(ALL));
    assert.deepEqual(back.sameTime.map(r => ({ who: r.who, when: r.when })), [{ who: [`t:${A13}`, `t:${B11}`], when: 'same' }, { who: [`g:${JUNIOR}`], when: 'never' }]);
    assert.deepEqual(settingsOf(draft, [A13, AA15]).rules.sameTime, [{ teamIds: [], groupIds: [JUNIOR], when: 'never' }], '13U A is the only ticked team of the first');
  });
  it('a named rule left with one team in season leaves on Settings… rather than coming back half-filled', () => {
    const saved = settings({ sameTime: [together(A13, B11), { teamIds: [B11], groupIds: [JUNIOR], when: 'same' }] });
    assert.deepEqual(settingsDraftOf(saved, new Set([A13])).sameTime.map(r => r.who), [[`g:${JUNIOR}`]], 'the group rule stays: it follows the group');
  });
});

describe('Stage 3 · refused on entry, in the window and on the server alike', () => {
  it('Ask 11 A: a team in a sharing rule can’t be in a same-time rule (the drawn sentence), whichever When', () => {
    const sharing = [{ teamIds: [A9, u(7)], groupIds: [], atOnce: 2 }];
    assert.equal(refusal({ sharing, sameTime: [together(A9, AA11)] }), '9U A is in a sharing rule, so it can’t be in a “Teams at the same time” rule too. Take it out of one.');
    assert.equal(refusal({ sharing, sameTime: [apart(A9, AA11)] }), '9U A is in a sharing rule, so it can’t be in a “Teams at the same time” rule too. Take it out of one.');
    assert.equal(refusal({ sharing: [{ teamIds: [], groupIds: [JUNIOR], atOnce: 2 }], sameTime: [together(A13, AA11)] }),
      '11U AA is in a sharing rule, so it can’t be in a “Teams at the same time” rule too. Take it out of one.', 'through a group');
  });
  it('a team in two at-the-same-time rules, and two teams together and apart', () => {
    assert.equal(refusal({ sameTime: [together(A13, B11), together(B11, AA15)] }), '11U B is in two “at the same time” rules. Put the teams in one rule, or take it out of one.');
    assert.equal(refusal({ sameTime: [together(A13, B11, AA15), apart(B11, AA15)] }), '11U B and 15U AA are in one rule that puts them at the same time and another that keeps them apart. Take them out of one.');
    assert.equal(refusal({ sameTime: [apart(A13, B11), apart(A13, AA15), together(B11, AA15)] }), null, 'apart from two teams, and those two together: fine');
  });
  it('a rule that does nothing (one ticked team) never refuses another', () => {
    const ticked = TEAMS.filter(t => t.id === A13 || t.id === B11);
    const rules = settings({ sameTime: [together(A13, B11), { teamIds: [B11], groupIds: [JUNIOR], when: 'same' }] }).rules;
    assert.deepEqual(sameTimeProblems(rules, ticked, cut(SUNDAYS)), [null, null]);
  });
  it('R6 · a team off every day of the time (the drawn sentence, both faces)', () => {
    const rules = { sameTime: [together(A13, B11)], daysOff: OFF_SUNDAYS };
    assert.equal(refusal(rules), '13U A and 11U B can never be at the same time. Change the rule, or remove it.');
    const p = sameTimeProblems(settings(rules).rules, TEAMS, cut(SUNDAYS))[0];
    assert.equal(p?.open, '13U A and 11U B can never be at the same time: 11U B is off every Sunday, and all of this schedule’s time is on Sundays.');
  });
  const why = (rules: Partial<ScheduleSettings['rules']>, t: ScheduleTime = SUNDAYS) =>
    sameTimeProblems(settings(rules).rules, TEAMS, cut(t))[0]?.open ?? null;
  it('R6 · start and finish times that never meet, or one team’s that fit none of the time', () => {
    const windows = [{ teamIds: [A13], startAfter: null, startBy: null, finishBy: '10:00' }, { teamIds: [B11], startAfter: '10:00', startBy: null, finishBy: null }];
    assert.equal(why({ sameTime: [together(A13, B11)], windows }), '13U A and 11U B can never be at the same time: their start and finish times never overlap.');
    assert.equal(why({ sameTime: [together(A13, B11)], windows: [{ teamIds: [B11], startAfter: '18:00', startBy: null, finishBy: null }] }),
      '13U A and 11U B can never be at the same time: 11U B’s start and finish times fit none of this schedule’s time.');
  });
  it('R6 · more teams than places at any one start — and a side is a place (Ask 7 A)', () => {
    const oneField = time([block([F1], [7], '09:00', '12:00')]);
    assert.equal(why({ sameTime: [together(A13, B11)] }, oneField), '13U A and 11U B can never be at the same time: no venue in this schedule’s time has 2 facilities at the same start time.');
    assert.equal(why({ sameTime: [together(A13, B11, AA15)] }), '13U A, 11U B and 15U AA can never be at the same time: no venue in this schedule’s time has 3 facilities at the same start time.');
    const sides = time([block([F1], [7], '09:00', '12:00', { [F1]: [3, 12] })]);
    assert.equal(why({ sameTime: [together(A13, B11)] }, sides), null, 'side A and side B of Field 1 at one start: together');
    assert.equal(why({ sameTime: [together(A13, B11, AA15)] }, sides), '13U A, 11U B and 15U AA can never be at the same time: no venue in this schedule’s time has 3 facilities or sides at the same start time.');
  });
  it('R6 · each reason is true of the whole time; when only the reasons together keep them apart, it says that', () => {
    // Saturday on Field 1 only, Sunday on both: 11U B off Sundays — "never 2 facilities at one start" would be false.
    const twoDays = time([block([F1], [6], '09:00', '12:00'), block([F1, F2], [7], '09:00', '12:00')]);
    assert.equal(why({ sameTime: [together(A13, B11)], daysOff: OFF_SUNDAYS }, twoDays),
      '13U A and 11U B can never be at the same time: no start time has room for all of them on a day they’re all free, within their start and finish times.');
    // Saturday mornings and Sunday evenings: 13U A off Sundays, 11U B starts after 6:00 p.m. — its times fit Sunday.
    const satSun = time([block([F1, F2], [6], '09:00', '12:00'), block([F1, F2], [7], '18:00', '21:00')]);
    assert.equal(why({ sameTime: [together(A13, B11)], daysOff: [{ teamId: A13, date: null, weekday: 7, note: null }], windows: [{ teamIds: [B11], startAfter: '18:00', startBy: null, finishBy: null }] }, satSun),
      '13U A and 11U B can never be at the same time: no start time has room for all of them on a day they’re all free, within their start and finish times.');
  });
  it('R6 · a large group with places kept for another group is answered at once (no search blow-up)', () => {
    const many: SameTimeTeam[] = Array.from({ length: 12 }, (_, i) => ({ id: u(200 + i), name: `T${i}`, groupId: null }));
    const fields = Array.from({ length: 4 }, (_, i) => u(300 + i));
    const quarters = time([{ id: 'q', venueId: DOME, facilityIds: fields, weekdays: [7], startTime: '09:00', endTime: '21:00', fromDate: null, untilDate: null,
      parts: Object.fromEntries(fields.map(f => [f, [1, 2, 4, 8]])) }]);
    const slots = sameTimeSlots(quarters, defaultSettings(), new Map([[DOME, fields]]));
    // 16 quarters at each start, 12 starts a Sunday. Field 1 kept for Junior: the 12 quarters of Fields 2–4 hold them.
    const sameTime = [{ teamIds: many.map(t => t.id), groupIds: [], when: 'same' as const }];
    const rules = { ...defaultSettings().rules, sameTime, fieldsBy: [{ facilityIds: [fields[0]], groupIds: [JUNIOR], teamIds: [] }] };
    assert.equal(sameTimeProblems(rules, many, slots)[0], null);
    // Fields 1–2 kept for T0 alone: the other 11 teams share 8 quarters — no matching, with many choices each (the case a
    // plain search tries in factorial time, every start of every week).
    const tight = { ...rules, fieldsBy: [{ facilityIds: [fields[0], fields[1]], groupIds: [], teamIds: [many[0].id] }] };
    const started = Date.now();
    assert.match(sameTimeProblems(tight, many, slots)[0]?.open ?? '', /the facilities kept for other teams leave no place for each of them at the same start time/);
    assert.ok(Date.now() - started < 2000, 'answered in well under the time a person waits');
  });
  it('R6 · facilities kept for a group that keep the teams apart', () => {
    const fieldsBy = [{ facilityIds: [F1, F2], groupIds: [JUNIOR], teamIds: [] }];
    assert.equal(why({ sameTime: [together(A9, AA15)], fieldsBy }), '9U A and 15U AA can never be at the same time: the facilities kept for other teams leave no place for each of them at the same start time.');
    assert.equal(why({ sameTime: [together(A9, AA11)], fieldsBy }), null, 'both Junior: both fields are theirs');
  });
  it('a group that can line up, a Never rule, and a rule with one ticked team are refused nowhere', () => {
    assert.equal(refusal({ sameTime: [together(A13, B11)] }), null);
    assert.equal(refusal({ sameTime: [apart(A13, B11)], daysOff: OFF_SUNDAYS }), null, 'never at once can’t fail to line up');
    assert.equal(sameTimeRefusal({ ...settings({ sameTime: [together(A13, B11)], daysOff: OFF_SUNDAYS }), teamIds: [A13] }, TEAMS, cut(SUNDAYS)), null);
  });
  it('the route’s first step (no time yet) leaves R6 to the cut, and still refuses what needs no time', () => {
    assert.equal(sameTimeRefusal(settings({ sameTime: [together(A13, B11)], daysOff: OFF_SUNDAYS }), TEAMS, null), null, 'R6 waits for the cut');
    assert.equal(sameTimeRefusal(settings({ sameTime: [together(A13, B11), together(B11, AA15)] }), TEAMS, null),
      '11U B is in two “at the same time” rules. Put the teams in one rule, or take it out of one.');
  });
  it('no same-time rule: nothing is cut and nothing refused', () => assert.equal(refusal({}), null));
});
