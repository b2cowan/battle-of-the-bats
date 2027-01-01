/**
 * THE CLUB SCHEDULER'S SCREENS — what they lay out, held to the drawings' own numbers (Club Tier Stage 11a, part B; hub
 * K4MPu4ni53Ct7yrDcmWJd9 → Stages 10 + 11, specimens 4–8, 14, 15). The server decides every share and the bill
 * (part A's tests); these hold what the page DRAWS from what it answered:
 *   · the grid's columns — a week Monday first (C2), or a one-weekday schedule's dates seven at a time (Ask 27);
 *   · the summary line ("12 weeks · 2 lanes · 30 slots a week · 354 slots", "25 Sundays · 6 fields · 12 slots a Sunday ·
 *     300 slots") and the closing row's words;
 *   · a drop's verdict (green · amber · red — the schedule's one refusal, a team twice at once);
 *   · the printed schedule (a section per Sunday, the fields across, "Field 5 · half") and the workbook's totals;
 *   · a phone's Day (owner, 2026-10-12): only the dates with slots, and where it opens.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { SCHEDULE_SCREEN_WORDS as SCREEN } from '../../lib/club-schedule-words.ts';
import {
  breakNotice, closingNote, dropVerdict, facilityNoun, gridColumns, isStale, openingDay, perWeek, ruleBroken, slotDays, stepGrid, summaryLine,
  viewBillSlots, weekCounts, weekdayDates, weeksOnScreen, type GenerateSummary, type SlotView,
} from '../../lib/club-schedule-view.ts';
import { pricedMinutes } from '../../lib/club-schedule-bill.ts';
import { clubScheduleDocument, scheduleSheets, sheetNameOf, type DocSlot } from '../../lib/club-schedule-document.ts';
import { defaultRules, landingEdits } from '../../lib/club-schedule-settings.ts';
import { rulesBrokenBy } from '../../lib/club-schedule-rules-kept.ts';

// ── The grid's columns (Ask 27) ───────────────────────────────────────────────────────────────────

describe('the grid reads a week, or a one-weekday schedule’s dates across (Ask 27)', () => {
  it('a week grid is Monday to Sunday, "Jan 4 – 10, 2027"', () => {
    const c = gridColumns({ startsOn: '2027-01-04', endsOn: '2027-03-28', oneWeekday: null, cursor: '2027-01-06' });
    assert.equal(c.mode, 'week');
    assert.deepEqual(c.days, ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10']);
    assert.equal(c.range, 'Jan 4 – 10, 2027');
    assert.equal(c.canBack, false, 'the first week has no Previous');
    assert.equal(c.canForward, true);
  });
  it('the dome’s Sundays read seven at a time: "Oct 4 – Nov 15, 2026", then on', () => {
    const p = { startsOn: '2026-10-04', endsOn: '2027-03-28', oneWeekday: 7, cursor: '2026-10-04' };
    const c = gridColumns(p);
    assert.equal(c.mode, 'dates');
    assert.deepEqual(c.days, ['2026-10-04', '2026-10-11', '2026-10-18', '2026-10-25', '2026-11-01', '2026-11-08', '2026-11-15']);
    assert.equal(c.range, 'Oct 4 – Nov 15, 2026');
    const next = gridColumns({ ...p, cursor: stepGrid(p, 1) });
    assert.equal(next.days[0], '2026-11-22');
    assert.ok(next.canBack);
  });
  it('a cursor after the last Sunday (a Saturday end) opens on the LAST seven, never the first (/review)', () => {
    const c = gridColumns({ startsOn: '2026-10-04', endsOn: '2027-03-27', oneWeekday: 7, cursor: '2027-03-24' });
    assert.equal(c.days[c.days.length - 1], '2027-03-21');
    assert.equal(c.canForward, false);
  });
  it('a date off stays a column ("—"), never hidden: Dec 27 is among the 26 Sundays the run holds', () => {
    const all = weekdayDates('2026-10-04', '2027-03-28', 7);
    assert.equal(all.length, 26);
    assert.ok(all.includes('2026-12-27'));
  });
});

// ── The summary and the closing row (specimens 4, 14 step 3) ──────────────────────────────────────

const summary = (over: Partial<GenerateSummary> = {}): GenerateSummary => ({
  weeks: 12, facilities: 2, slots: 354, perWeek: 30, seats: 352, held: 2, heldBy: ['13U AAA'],
  heldWhat: [{ name: '13U AAA', kind: 'tryout' }], targets: [], handedOut: 288, open: 64, half: [], kept: 0, notKept: 0, ...over,
});

describe('step 1 counts the time the way the drawings say it', () => {
  it('the lanes: "12 weeks · 2 lanes · 30 slots a week · 354 slots"', () => {
    assert.equal(summaryLine(summary(), null, facilityNoun(['Lane 1', 'Lane 2'], 2)), '12 weeks · 2 lanes · 30 slots a week · 354 slots');
  });
  it('the dome: "25 Sundays · 6 fields · 12 slots a Sunday · 300 slots"', () => {
    const s = summary({ weeks: 25, facilities: 6, slots: 300, perWeek: 12 });
    assert.equal(summaryLine(s, 7, facilityNoun(['Field 1', 'Field 2', 'Field 3', 'Field 4', 'Field 5', 'Field 6'], 6)), '25 Sundays · 6 fields · 12 slots a Sunday · 300 slots');
  });
  it('a facility noun only where the names share one', () => {
    assert.equal(facilityNoun(['Lane 1', 'Lane 2'], 2), 'lanes');
    assert.equal(facilityNoun(['Diamond 2'], 1), 'diamond');
    assert.equal(facilityNoun(['North field', 'Turf'], 2), 'facilities');
  });
  it('the closing row: "64 slots left open. 2 more are held by 13U AAA’s tryout day."', () => {
    assert.deepEqual(closingNote({ summary: summary(), method: 'weekly', percentHundredths: 10000 }),
      { words: '64 slots left open. 2 more are held by 13U AAA’s tryout day.', over: false });
  });
  it('By percentage, all of it: "Nothing left open. 2 of the 354 slots are held by 13U AAA’s tryout day."', () => {
    assert.deepEqual(closingNote({ summary: summary({ open: 0, handedOut: 352 }), method: 'percentage', percentHundredths: 10000 }),
      { words: 'Nothing left open. 2 of the 354 slots are held by 13U AAA’s tryout day.', over: false });
  });
  it('Stage 13 fix-now 3: the per-day setting never reads as "Nothing left open" — the dome at 1 a day', () => {
    // 450 slots, 7 teams, Evenly: the shares hand out all 450, but at 1 a day the teams can hold 175 (the route counts it).
    const dome = summary({ slots: 450, seats: 450, held: 0, heldBy: [], heldWhat: [], handedOut: 175, open: 275, dayLimit: { perDay: 1, canUse: 175 } });
    assert.deepEqual(closingNote({ summary: dome, method: 'even', percentHundredths: 10000 }), { words: '275 slots left open at 1 practice a day.', over: false });
    assert.equal(SCREEN.practicesPerDayCanUse(1, 7, 175, 450), 'At 1 a day, 7 teams can use 175 of the 450 slots.');
    assert.equal(`${SCREEN.practicesPerDayWhy} ${SCREEN.practicesPerDayCanUse(2, 7, 350, 450)}`,
      'One prevents back-to-back sessions in generated drafts. At 2 a day, 7 teams can use 350 of the 450 slots.');
    // With a booking holding some, the row still says who holds them.
    assert.equal(closingNote({ summary: { ...dome, held: 2, heldWhat: [{ name: '13U AAA', kind: 'tryout' }] }, method: 'even', percentHundredths: 10000 }).words,
      '275 slots left open at 1 practice a day. 2 more are held by 13U AAA’s tryout day.');
    // Raised until the setting leaves nothing open: the route sends no dayLimit, and the row reads as before.
    assert.deepEqual(closingNote({ summary: summary({ held: 0, heldBy: [], heldWhat: [], open: 0, handedOut: 450 }), method: 'even', percentHundredths: 10000 }),
      { words: 'Nothing left open.', over: false });
  });
  it('the route counts the per-day ceiling into the summary, and the hint reads it beside the setting', () => {
    const route = readFileSync(new URL('../../app/api/admin/schedules/generate/route.ts', import.meta.url), 'utf8');
    assert.match(route, /const handedOut = Math\.min\(targets\.handedOut, canHold \?\? Infinity\);/);
    assert.match(route, /canHold < targets\.handedOut && canHold < \(slotsTeamsCanHold\(input, null\) \?\? 0\)/, 'the setting is named only when it is the cause');
    const form = readFileSync(new URL('../../components/admin/kit/club/schedules/NewScheduleWindow.tsx', import.meta.url), 'utf8');
    assert.match(form, /shown\?\.dayLimit\s*\?\s*`\$\{W\.practicesPerDayWhy\} \$\{W\.practicesPerDayCanUse\(/);
  });
  it('over 100% holds Generate drafts, with the reason in the table', () => {
    assert.deepEqual(closingNote({ summary: summary(), method: 'percentage', percentHundredths: 10500 }), { words: '5% over', over: true });
  });
});

// ── A drop's verdict (specimen 7) ─────────────────────────────────────────────────────────────────

const slot = (key: string, day: string, start: string, end: string, teamIds: string[], over: Partial<SlotView> = {}): SlotView => ({
  id: key, key, venueId: 'v', facilityId: over.facilityId ?? 'lane2', startsAt: `${day}T${start}:00Z`, endsAt: `${day}T${end}:00Z`,
  day, weekday: 3, week: '2027-01-04', startClock: start, endClock: end, prime: true, weight: 1, teamIds, locked: false,
  movedByHand: false, pricePermitId: null, handedBack: null, heldBy: null, clash: false, ...over,
});
const names: Record<string, string> = { t15aa: '15U AA', t16aa: '16U AA', t13: '13U AAA', t9: '9U AA', t14: '14U AA' };
const places: Record<string, string> = { lane1: 'Lane 1', lane2: 'Lane 2', f2: 'Field 2', f6: 'Field 6' };
const NO_SHARING = { pools: [], poolOf: new Map<string, number>() };
const verdict = (slots: SlotView[], from: SlotView, to: SlotView, teamId: string, dailyCap: number | null = null) =>
  dropVerdict({ slots, from, to, teamId, sharing: NO_SHARING, settings: { rules: { ...defaultRules(), maxPerDay: dailyCap } },
    nameOf: id => names[id] ?? id, placeOf: s => places[s.facilityId ?? ''] ?? 'A field', teams: [] });

describe('a drop reads green, amber or red — the schedule’s one refusal is a team twice at once', () => {
  const tue = slot('tue8', '2027-01-05', '20:00', '21:00', ['t15aa'], { weekday: 2 });
  const wedOpen = slot('wed8', '2027-01-06', '20:00', '21:00', []);
  it('onto an open slot: green, "open"', () => {
    assert.deepEqual(verdict([tue, wedOpen], tue, wedOpen, 't15aa'), { kind: 'free', reason: 'open' });
  });
  it('onto another team’s slot: a swap, green', () => {
    const wed = slot('wed8', '2027-01-06', '20:00', '21:00', ['t16aa']);
    assert.deepEqual(verdict([tue, wed], tue, wed, 't15aa'), { kind: 'free', reason: 'swaps with 16U AA' });
  });
  it('onto a time the team already has elsewhere: red, said in words, and it springs back', () => {
    const wedOther = slot('wed8b', '2027-01-06', '20:00', '21:00', ['t15aa'], { facilityId: 'lane1' });
    const result = verdict([tue, wedOpen, wedOther], tue, wedOpen, 't15aa');
    assert.equal(result.kind, 'bad');
    assert.match(result.reason, /15U AA already has Wed, Jan 6, 8:00–9:00 p\.m\. at Lane 1\. This move would overlap it\./);
  });
  it('a different-time swap works unless another slot already occupies the destination time', () => {
    const day = '2026-10-18';
    const from = slot('field2-930', day, '09:30', '11:00', ['t9'], { facilityId: 'f2' });
    const to = slot('field2-8', day, '08:00', '09:30', ['t14'], { facilityId: 'f2' });
    const existing = slot('field6-8', day, '08:00', '09:30', ['t9'], { facilityId: 'f6' });
    assert.deepEqual(verdict([from, to], from, to, 't9'), { kind: 'free', reason: 'swaps with 14U AA' });
    const result = verdict([from, to, existing], from, to, 't9');
    assert.equal(result.kind, 'bad');
    assert.match(result.reason, /9U AA already has Sun, Oct 18, 8:00–9:30 a\.m\. at Field 6\. This swap would overlap it\./);
  });
  it('warns when a cross-day move adds a second practice, while a same-day swap keeps the count', () => {
    const sun = '2026-10-18', nextSun = '2026-10-25';
    const early = slot('sun-8', sun, '08:00', '09:30', ['t15aa']);
    const late = slot('sun-930', sun, '09:30', '11:00', ['t16aa']);
    const next = slot('next-8', nextSun, '08:00', '09:30', ['t15aa']);
    const open = slot('sun-open', sun, '11:00', '12:30', []);
    assert.deepEqual(verdict([early, late], early, late, 't15aa', 1), { kind: 'free', reason: 'swaps with 16U AA' });
    assert.deepEqual(verdict([early, next, open], next, open, 't15aa', 1),
      { kind: 'warn', reason: '15U AA would have more than 1 practice on Sun, Oct 18' });
  });
  it('onto a slot a booking holds: amber, it still drops (across programs a clash warns)', () => {
    const held = slot('sat9', '2027-01-09', '09:00', '10:00', [], { heldBy: { ownerName: '13U AAA', kind: 'tryout' } });
    assert.deepEqual(verdict([tue, held], tue, held, 't15aa'), { kind: 'warn', reason: 'Tryout day · 13U AAA holds it' });
  });
  it('a rule the generator honours reads amber: a team’s day off, a finish-by', () => {
    const rules = { ...defaultRules(), daysOff: [{ teamId: 't15aa', date: null, weekday: 3, note: 'the coach works nights' }] };
    assert.equal(ruleBroken(rules, 't15aa', wedOpen), 'a day off: the coach works nights');
    const late = { ...defaultRules(), windows: [{ teamIds: ['t15aa'], startAfter: null, startBy: null, finishBy: '20:00' }] };
    assert.equal(ruleBroken(late, 't15aa', wedOpen), 'finishes after 8:00 p.m.');
  });
});

// ── A hand move that breaks a same-time rule (Club schedules Stage 3, R7 — round 1 drawing tab 7, h-1 and h-2) ──────

describe('a hand move that breaks a same-time rule warns, in the tooltip and again after the drop (R7, Ask 12 A)', () => {
  const sun = (day: string, week: string) => (key: string, start: string, end: string, teamIds: string[], over: Partial<SlotView> = {}) =>
    slot(key, day, start, end, teamIds, { weekday: 7, week, ...over });
  const feb21 = sun('2027-02-21', '2027-02-15');
  const teams = ['t9', 't13', 't14', 't15aa', 't16aa'].map(id => ({ id, groupId: null }));
  const together = { teamIds: ['t9', 't13'], groupIds: [], when: 'same' as const };
  const apart = { teamIds: ['t15aa', 't16aa'], groupIds: [], when: 'never' as const };
  const rules = { ...defaultRules(), sameTime: [together, apart] };
  const ruled = (slots: SlotView[], from: SlotView, to: SlotView, teamId: string) =>
    dropVerdict({ slots, from, to, teamId, sharing: NO_SHARING, settings: { rules }, nameOf: id => names[id] ?? id,
      placeOf: s => places[s.facilityId ?? ''] ?? 'A field', teams });
  const t13 = feb21('f1-9', '09:00', '10:30', ['t13'], { facilityId: 'f1' });
  const t9 = feb21('f2-9', '09:00', '10:30', ['t9'], { facilityId: 'f2' });
  const late = feb21('f3-1030', '10:30', '12:00', [], { facilityId: 'f3' });

  it('dragging 9U AA off its 9:00 start: amber, "13U AA stays at 9:00 a.m., so they are no longer at the same time" (drawn, the fixture’s 13U AAA)', () => {
    assert.deepEqual(ruled([t13, t9, late], t9, late, 't9'), { kind: 'warn', reason: '13U AAA stays at 9:00 a.m., so they are no longer at the same time' });
  });
  it('another field at the same start in the same building keeps them together: green', () => {
    const same = feb21('f3-9', '09:00', '10:30', [], { facilityId: 'f3' });
    assert.deepEqual(ruled([t13, t9, same], t9, same, 't9'), { kind: 'free', reason: 'open' });
  });
  it('the same start in another building is apart (R3: one start, one building)', () => {
    const away = feb21('w-9', '09:00', '10:30', [], { facilityId: 'f6', venueId: 'w' });
    assert.equal(ruled([t13, t9, away], t9, away, 't9').kind, 'warn');
  });
  it('side B beside side A of one field is together (Ask 7 A): moving off side A to another field at 9:00 breaks nothing', () => {
    const sideA = feb21('f1a-9', '09:00', '10:30', ['t9'], { facilityId: 'f1', sectionMask: 1 });
    const sideB = feb21('f1b-9', '09:00', '10:30', ['t13'], { facilityId: 'f1', sectionMask: 2 });
    const f3 = feb21('f3-9', '09:00', '10:30', [], { facilityId: 'f3' });
    assert.deepEqual(ruled([sideA, sideB, f3], sideA, f3, 't9'), { kind: 'free', reason: 'open' });
    assert.equal(ruled([sideA, sideB, late], sideA, late, 't9').kind, 'warn');
  });
  it('a swap that moves the OTHER team out of its group names it', () => {
    const t14 = feb21('f3-1030', '10:30', '12:00', ['t14'], { facilityId: 'f3' });
    // 14U AA is dragged onto 9U AA's 9:00 slot: 9U AA goes to 10:30 and leaves 13U AA.
    assert.deepEqual(ruled([t13, t9, t14], t14, t9, 't14'),
      { kind: 'warn', reason: '13U AAA stays at 9:00 a.m., so 9U AA and 13U AAA are no longer at the same time' });
  });
  it('a group already apart is the report’s, not the move’s: no warning', () => {
    const t13Late = feb21('f1-1030', '10:30', '12:00', ['t13'], { facilityId: 'f1' });
    const open = feb21('f2-1200', '12:00', '13:30', [], { facilityId: 'f2' });
    assert.deepEqual(ruled([t13Late, t9, open], t9, open, 't9'), { kind: 'free', reason: 'open' });
  });
  it('never at the same time: a move onto 16U AA’s time warns, and still drops', () => {
    const t16 = feb21('f1-9', '09:00', '10:30', ['t16aa'], { facilityId: 'f1' });
    const t15 = feb21('f2-1030', '10:30', '12:00', ['t15aa'], { facilityId: 'f2' });
    const open = feb21('f3-9', '09:00', '10:30', [], { facilityId: 'f3' });
    assert.deepEqual(ruled([t16, t15, open], t15, open, 't15aa'), { kind: 'warn', reason: '16U AA practices at 9:00 a.m. too, though a rule keeps them apart' });
  });
  it('the hard rules come first (Ask 10 A): a day off is said over the group', () => {
    const offRules = { ...rules, daysOff: [{ teamId: 't9', date: null, weekday: 7, note: null }] };
    const v = dropVerdict({ slots: [t13, t9, late], from: t9, to: late, teamId: 't9', sharing: NO_SHARING, settings: { rules: offRules },
      nameOf: id => names[id] ?? id, placeOf: () => 'Field 3', teams });
    assert.deepEqual(v, { kind: 'warn', reason: 'a day off' });
  });
  it('a twice-at-once move is still the one refusal, whatever the rule', () => {
    const elsewhere = feb21('f6-1030', '10:30', '12:00', ['t9'], { facilityId: 'f6' });
    assert.equal(ruled([t13, t9, late, elsewhere], t9, late, 't9').kind, 'bad');
  });
  it('the drag’s one-week edits are the planner’s own (one rule for what a move does)', () => {
    const swap = landingEdits(t9, { ...late, teamIds: ['t14'] }, 't9', { kind: 'swap', withTeam: 't14' });
    assert.deepEqual(swap, [{ slotKey: 'f2-9', teamIds: ['t14'] }, { slotKey: 'f3-1030', teamIds: ['t9'] }]);
    assert.deepEqual(landingEdits(t9, late, 't9', { kind: 'into' }), [{ slotKey: 'f2-9', teamIds: [] }, { slotKey: 'f3-1030', teamIds: ['t9'] }]);
  });

  it('the notice after the drop: "It is no longer at the same time as 13U AAA that Sunday and 2 more." (h-2)', () => {
    const weeks = [['2027-02-21', '2027-02-15'], ['2027-02-28', '2027-02-22'], ['2027-03-07', '2027-03-01']];
    const slots = weeks.flatMap(([d, w]) => {
      const at = sun(d, w);
      return [at(`${d}-f1`, '09:00', '10:30', ['t13'], { facilityId: 'f1' }), at(`${d}-f2`, '09:00', '10:30', ['t9'], { facilityId: 'f2' }),
        at(`${d}-f3`, '10:30', '12:00', [], { facilityId: 'f3' })];
    });
    const edits = weeks.flatMap(([d]) => [{ slotKey: `${d}-f2`, teamIds: [] }, { slotKey: `${d}-f3`, teamIds: ['t9'] }]);
    const breaks = rulesBrokenBy({ slots, edits, teams, rules });
    assert.equal(breaks.length, 1);
    assert.deepEqual(breaks[0].times.map(t => t.day), ['2027-02-21', '2027-02-28', '2027-03-07']);
    assert.equal(breakNotice(breaks, 't9', id => names[id] ?? id), 'It is no longer at the same time as 13U AAA that Sunday and 2 more.');
    // One week only, and the other team named when it isn't the one dragged.
    const one = rulesBrokenBy({ slots, edits: edits.slice(0, 2), teams, rules });
    assert.equal(breakNotice(one, 't9', id => names[id] ?? id), 'It is no longer at the same time as 13U AAA that Sunday.');
    assert.equal(breakNotice(one, 't14', id => names[id] ?? id), '9U AA is no longer at the same time as 13U AAA that Sunday.');
    // A week that loses its start together but gains one loses nothing: 13U AA moves to 10:30 along with it.
    const extra = feb21('extra', '10:30', '12:00', [], { facilityId: 'f1' });
    const along = [...edits.slice(0, 2), { slotKey: '2027-02-21-f1', teamIds: [] }, { slotKey: 'extra', teamIds: ['t13'] }];
    assert.deepEqual(rulesBrokenBy({ slots: [...slots, extra], edits: along, teams, rules }), []);
  });
  it('a never rule broken after the drop: "It is now at the same time as 16U AA that Sunday, though a rule keeps them apart."', () => {
    const t16 = feb21('f1-9', '09:00', '10:30', ['t16aa'], { facilityId: 'f1' });
    const t15 = feb21('f2-1030', '10:30', '12:00', ['t15aa'], { facilityId: 'f2' });
    const open = feb21('f3-9', '09:00', '10:30', [], { facilityId: 'f3' });
    const breaks = rulesBrokenBy({ slots: [t16, t15, open], edits: [{ slotKey: t15.key, teamIds: [] }, { slotKey: open.key, teamIds: ['t15aa'] }], teams, rules });
    assert.equal(breakNotice(breaks, 't15aa', id => names[id] ?? id), 'It is now at the same time as 16U AA that Sunday, though a rule keeps them apart.');
  });
  it('the page holds the notice and the which-weeks menu reads the whole page (wiring)', () => {
    const page = readFileSync(new URL('../../app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx', import.meta.url), 'utf8');
    assert.match(page, /rulesBrokenBy\(\{ slots: shown\.slots, edits: plan\.edits/);
    assert.match(page, /\{ stay: !!broke \}/);
    assert.match(page, /tone: 'good', text, stay,/);
    assert.match(page, /<WhichWeeks view=\{memberView\(own, parts, pending\.from\.partId\)\} page=\{v\}/);
    const grid = readFileSync(new URL('../../components/admin/kit/club/schedules/ScheduleGrid.tsx', import.meta.url), 'utf8');
    assert.match(grid, /dropVerdict\(\{[^}]*teams: view\.teams \}\)/);
  });
});

describe('a one-weekday schedule’s seven dates are seven weeks (/review)', () => {
  const sundays = ['2026-10-04', '2026-10-11', '2026-10-18', '2026-10-25', '2026-11-01', '2026-11-08', '2026-11-15'];
  const slots = sundays.flatMap(d => [slot(`${d}a`, d, '08:00', '09:30', ['t13']), slot(`${d}b`, d, '09:30', '11:00', ['t13'])]);
  it('"A week" is each Sunday’s share: 14 slots over 7 Sundays reads 2', () => {
    const weeks = weeksOnScreen('dates', sundays, slots);
    assert.equal(weeks, 7);
    assert.equal(perWeek(weekCounts(slots, sundays).get('t13') ?? 0, weeks), 2);
    assert.equal(weeksOnScreen('week', sundays, slots), 1);
  });
  it('a shared slot’s time is split between its teams on the bill, as the server prices it', () => {
    const shared = [slot('s1', '2027-01-05', '18:00', '19:00', ['t15aa', 't16aa']), slot('s2', '2027-01-06', '18:00', '19:00', ['t16aa'])];
    const priced = pricedMinutes(viewBillSlots(shared));
    assert.equal(priced.get('t15aa'), 30);
    assert.equal(priced.get('t16aa'), 90);
  });
  it('a refusal because the schedule changed is the one a window re-reads for', () => {
    assert.equal(isStale({ code: 'changed', error: 'x' }), true);
    assert.equal(isStale({ code: 'team_twice' }), false);
    assert.equal(isStale(null), false);
  });
});

// ── The printed schedule and the workbook (specimen 15) ───────────────────────────────────────────

const DOME = { venueId: 'v-dome', venueName: 'Lakeshore Dome', facilities: [1, 2, 3, 4, 5, 6].map(n => ({ id: `f${n}`, name: `Field ${n}` })) };
const TEAMS = ['15U AAA', '15U AA', '16U AA', '14U AA', '13U AAA', '12U AA', '11U AA', '9U AA'].map((name, i) => ({ id: `t${i}`, name, groupName: i < 4 ? 'Senior' : 'Junior' }));
const PLAN = [['t0', 't1', 't6', 't7', 't4', 't5'], ['t2', 't3', 't4', 't5', 't6', 't7']];
const SUNDAYS = Array.from({ length: 26 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 9, 4 + i * 7));
  return d.toISOString().slice(0, 10);
}).filter(d => d !== '2026-12-27');
const domeSlots: DocSlot[] = SUNDAYS.flatMap(day => [['08:00', '09:30'], ['09:30', '11:00']].flatMap(([a, b], k) => DOME.facilities.map((f, i) => ({
  key: `${day}|${f.id}|${a}`, venueId: DOME.venueId, facilityId: f.id, day, weekday: 7, startClock: a, endClock: b,
  startsAt: `${day}T${a}:00Z`, endsAt: `${day}T${b}:00Z`, teamIds: [PLAN[k][i]], weight: i >= 4 ? 0.5 : 1, prime: false, heldBy: null,
}))));
const input = {
  name: 'Winter dome · Sundays', startsOn: '2026-10-04', endsOn: '2027-03-28', places: [DOME], teams: TEAMS, slots: domeSlots,
  datesOff: [{ day: '2026-12-27', note: 'the dome is closed' }], state: 'final' as const,
};

describe('the schedule’s PDF: a section per Sunday, the fields across (specimen 15)', () => {
  const doc = clubScheduleDocument(input);
  it('25 sections, each "Sun, Oct 4, 2026 · 12 slots · Lakeshore Dome", two rows of time', () => {
    assert.equal(doc.groups.length, 25);
    assert.equal(doc.groups[0].label, 'Sun, Oct 4, 2026   ·   12 slots   ·   Lakeshore Dome');
    assert.equal(doc.groups[0].rows.length, 2);
  });
  it('the heading row names the half fields; a row reads its teams across', () => {
    assert.deepEqual(doc.groups[0].headers, ['Time', 'Field 1', 'Field 2', 'Field 3', 'Field 4', 'Field 5 · half', 'Field 6 · half']);
    assert.deepEqual(doc.groups[0].rows[0], ['8:00–9:30 a.m.', '15U AAA', '15U AA', '11U AA', '9U AA', '13U AAA', '12U AA']);
  });
  it('the notes say the zone, the half fields, the date off and a hand-back — once, under the tables', () => {
    const notes = doc.notes.join(' ');
    assert.match(notes, /Field 5 and Field 6 are half fields\./);
    assert.match(notes, /Dates off: Sun, Dec 27 \(the dome is closed\)\./);
    assert.match(notes, /handed back after this was printed/);
  });
});

describe('the schedule’s workbook adds up (specimen 15)', () => {
  it('300 slots · 450 h · $27,000.00 at the dome’s $72.00 a full field’s hour; a half slot $54.00, a full $108.00', () => {
    const sheets = scheduleSheets({ ...input, pricing: { fullHour: 72, permitCost: 27000, permitName: 'Winter dome 2026–27' } });
    const total = sheets.rows[sheets.rows.length - 1];
    assert.equal(total[0], '300 slots');
    assert.equal(total[7], 450);
    assert.equal(total[8], 27000);
    const half = sheets.rows.find(r => String(r[4]).includes('(half)'))!;
    const full = sheets.rows.find(r => r[4] === 'Field 1')!;
    assert.equal(half[8], 54);
    assert.equal(full[8], 108);
    assert.deepEqual(sheets.rowStyles[sheets.rows.length - 1], { bold: true });
  });
  it('a money reader’s file only: without the price there is no Cost column', () => {
    const sheets = scheduleSheets(input);
    assert.ok(!sheets.headers.includes('Cost'));
  });
  it('By team and By field: every team’s slots and each field’s hours', () => {
    const sheets = scheduleSheets(input);
    const byTeam = sheets.extraSheets.find(s => s.name === 'By team')!;
    assert.deepEqual(byTeam.rows.find(r => r[0] === '15U AAA')?.slice(2, 4), [25, 37.5]);
    assert.deepEqual(byTeam.rows.find(r => r[0] === '13U AAA')?.slice(2, 4), [50, 75]);
    const byField = sheets.extraSheets.find(s => s.name === 'By field')!;
    assert.equal(byField.rows.length, 6);
  });
  it('a sheet name Excel accepts', () => {
    assert.equal(sheetNameOf('Winter dome · Sundays'), 'Winter dome · Sundays');
    assert.equal(sheetNameOf('Dome: 2026/27 [draft]'), 'Dome 2026 27 draft');
  });
});

// ── A phone's Day (owner, 2026-10-12, walk §300) ──────────────────────────────────────────────────

describe('a phone reads one day at a time, only the days with slots', () => {
  const at = (day: string) => ({ day });
  it('the dome steps Sunday to Sunday: each date once, in order, and a date off is never a stop', () => {
    const slots = [at('2026-12-20'), at('2026-10-04'), at('2026-10-04'), at('2027-01-03'), at('2026-10-11')];
    assert.deepEqual(slotDays(slots), ['2026-10-04', '2026-10-11', '2026-12-20', '2027-01-03'], 'Dec 27 (the dome closed) has no slot, so no stop');
  });
  it('opens on today, or the next day with slots, while the schedule runs', () => {
    const days = ['2026-10-04', '2026-10-11', '2026-10-18', '2027-03-28'];
    assert.equal(openingDay(days, '2026-10-04', '2027-03-28', '2026-10-11'), '2026-10-11', 'a Sunday opens on itself');
    assert.equal(openingDay(days, '2026-10-04', '2027-03-28', '2026-10-12'), '2026-10-18', 'a Monday opens on the next Sunday');
  });
  it('before it starts, and after it ends, it opens on its first day', () => {
    const days = ['2026-10-04', '2026-10-11'];
    assert.equal(openingDay(days, '2026-10-04', '2027-03-28', '2026-09-01'), '2026-10-04');
    assert.equal(openingDay(days, '2026-10-04', '2026-10-11', '2026-11-01'), '2026-10-04');
  });
  it('past its last slot while it still runs, it opens on that last day; with no slots, nowhere', () => {
    assert.equal(openingDay(['2026-10-04', '2026-10-11'], '2026-10-04', '2027-03-28', '2026-12-01'), '2026-10-11');
    assert.equal(openingDay([], '2026-10-04', '2027-03-28', '2026-10-12'), null);
  });
});
