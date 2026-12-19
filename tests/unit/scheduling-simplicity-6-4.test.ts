import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fromTodayOn } from '../../lib/club-schedule-permit-rows.ts';
import { everyFacilityWords } from '../../lib/permit-words.ts';
import { fieldPartName, parkFieldWords, sectionsOf } from '../../lib/field-parts.ts';
import { facilityWordAt } from '../../lib/sports.ts';
import { SCHEDULE_SCREEN_WORDS } from '../../lib/club-schedule-words.ts';
import { readCode } from './_source-code.ts';

/**
 * ⚖ SCHEDULING SIMPLICITY PASS 6-4 — the five rulings from the timed run (owner, 2026-12-13; plan
 * SCHEDULING_SIMPLICITY_PASS_PLAN.md §6e "The five questions, ruled"; build prompt SCHEDULING_SIMPLICITY_PASS_STAGE6_4_BUILD_PROMPT.md).
 * Ruling 1 (a share counts the club's own rules) is pinned in club-schedule-engine.test.ts, "6-4 ruling 1"; ruling 2 (no
 * bill, no figure) and the Slots column in club-scheduler-screens-guard.test.ts; ruling 4 (the park in house league's
 * heading) in league-time.test.ts. This file holds ruling 3 (New schedule's From) and ruling 5 (the words).
 */

const FORM = 'components/admin/kit/club/schedules/NewScheduleWindow.tsx';

describe('6-4 ruling 3 · a new schedule starts no earlier than today by default', () => {
  const today = '2026-12-13';
  it('a permit that began earlier starts today: the October-to-March dome made in December books no practice already past', () => {
    assert.deepEqual(fromTodayOn({ startsOn: '2026-10-01', endsOn: '2027-03-31' }, today), { startsOn: today, endsOn: '2027-03-31' });
  });
  it('a permit that starts later keeps its own first day', () => {
    assert.deepEqual(fromTodayOn({ startsOn: '2027-01-04', endsOn: '2027-03-31' }, today), { startsOn: '2027-01-04', endsOn: '2027-03-31' });
  });
  it('a permit that has already ended keeps its own dates (nothing to start from)', () => {
    assert.deepEqual(fromTodayOn({ startsOn: '2026-06-01', endsOn: '2026-08-31' }, today), { startsOn: '2026-06-01', endsOn: '2026-08-31' });
  });
  it('a permit ending today starts today; the other fields of what it is given come through', () => {
    assert.deepEqual(fromTodayOn({ id: 'p', startsOn: '2026-10-01', endsOn: today }, today), { id: 'p', startsOn: today, endsOn: today });
  });
  it('every prefill of New schedule defaults the same way: a permit to start from, a permit ticked, found time, a copy a year on', () => {
    const form = readCode(FORM);
    assert.match(form, /const \{ startsOn \} = fromTodayOn\(p, today\);\s+return \{\s+permitIds: \[p\.id\], startsOn, endsOn: p\.endsOn,/, 'Start a schedule from it');
    // A permit's date off before From is behind the schedule: not copied in (6-4 /review); Settings… keeps every row.
    assert.match(form, /datesOff: offsOfPermit\(p\)\.filter\(o => o\.day >= startsOn\)/);
    assert.match(form, /datesOff: editing \|\| !isCalendarDate\(startsOn\) \? datesOff : datesOff\.filter\(o => !o\.permitId \|\| o\.day >= startsOn\)/);
    assert.match(form, /fromPermit\(permit, r\.data\.places, tournamentToday\(\)\)/);
    assert.match(form, /let startsOn = span && !d\.datesTyped\.start \? fromTodayOn\(span, tournamentToday\(\)\)\.startsOn : d\.startsOn;/, 'ticking permits; a typed date kept as typed');
    assert.match(form, /: editing \? foundFrom : fromTodayOn\(\{ startsOn: foundFrom, endsOn: hi \}, tournamentToday\(\)\)\.startsOn;/, 'Find the time');
    assert.match(form, /\.\.\.fromTodayOn\(\{ startsOn: yearOn\(v\.schedule\.startsOn\), endsOn: yearOn\(v\.schedule\.endsOn\) \}, tournamentToday\(\)\),/, 'Copy a schedule');
  });
  it('a default, never a rule: no new refusal of an earlier From (a part keeps its own)', () => {
    const form = readCode(FORM);
    assert.equal((form.match(/draft\.startsOn < tournamentToday\(\)/g) ?? []).length, 1, 'only a part refuses a From before today, as before');
    assert.match(form, /min=\{partOf \? tournamentToday\(\) : undefined\}/, 'the date box stays editable for a new schedule');
  });
});

describe('6-4 ruling 5a · Up next joins place and field one way, on Your family and the team page', () => {
  it('the ruled form: "Harbourview Park · Diamond 3"; a field part after a comma; either name alone', () => {
    assert.equal(parkFieldWords('Kestrel Bay Indoor Dome', 'Field 2', null, sectionsOf(1)), 'Kestrel Bay Indoor Dome · Field 2');
    assert.equal(parkFieldWords('Harbourview Park', 'Diamond 3', 1, sectionsOf(4)), `Harbourview Park · ${fieldPartName('Diamond 3', 1, 4, ', ')}`);
    assert.match(parkFieldWords('Harbourview Park', 'Diamond 3', 1, sectionsOf(4)), /^Harbourview Park · Diamond 3, /, 'the part after the field with a comma');
    assert.equal(parkFieldWords('Harbourview Park', null, null, sectionsOf(1)), 'Harbourview Park');
    assert.equal(parkFieldWords(null, 'Diamond 3', null, sectionsOf(1)), 'Diamond 3');
  });
  it('both pages say it through the one helper; neither joins with a comma or its own dot', () => {
    const family = readCode('app/(consumer)/family/page.tsx');
    const team = readCode('app/(consumer)/family/teams/[teamId]/FamilyTeamClient.tsx');
    assert.match(family, /parkFieldWords\(t\.nextUp\.location, t\.nextUp\.fieldNumber\?\.trim\(\) \? t\.nextUp\.fieldNumber : null, t\.nextUp\.sectionMask, sectionsOf\(t\.nextUp\.fieldSections\)\)/);
    assert.match(team, /return parkFieldWords\(entry\.location, entry\.fieldNumber\?\.trim\(\) \? entry\.fieldNumber : null, entry\.sectionMask, sectionsOf\(entry\.fieldSections\)\);/);
    assert.doesNotMatch(family + team, /eventFieldName\(/, 'the comma-joined pair is gone from both');
  });
});

describe('6-4 ruling 5b and ask 2 A · a permit’s whole place says the permit form’s own noun', () => {
  it('"every field" where the form says Fields; a rink "every rink", never "field"; mixed or unknown kinds "every facility"', () => {
    assert.equal(everyFacilityWords(['field']), 'every field');
    assert.equal(everyFacilityWords(['field', 'field']), 'every field');
    assert.equal(everyFacilityWords(['rink']), 'every rink');
    assert.equal(everyFacilityWords(['diamond']), 'every diamond');
    assert.equal(everyFacilityWords(['field', 'rink']), 'every facility');
    assert.equal(everyFacilityWords([]), 'every facility');
    assert.equal(everyFacilityWords(null), 'every facility');
    assert.equal(everyFacilityWords(['other']), `every ${facilityWordAt(['other'], null).toLowerCase()}`, 'an Other venue reads as the form reads it');
  });
  it('New schedule’s first row: "Every field on this permit", a typed row "Every field"', () => {
    assert.equal(SCHEDULE_SCREEN_WORDS.everyOnPermit('every field'), 'Every field on this permit');
    assert.equal(SCHEDULE_SCREEN_WORDS.everyAt('every rink'), 'Every rink');
  });
  it('the four places ruled say it: the permit window, the Permits list and its export, New schedule, the workbook', () => {
    assert.match(readCode('components/admin/kit/club/PermitWindows.tsx'), /: everyFacilityWords\(b\.everyKinds \?\? kinds\)\}`;/, 'a block says its own venue’s word first, as the list does');
    assert.equal((readCode('components/admin/kit/club/PermitWindows.tsx').match(/blockWhereLinked\(b, view\.kinds\)/g) ?? []).length, 2);
    const list = readCode('app/[orgSlug]/admin/permits/page.tsx');
    assert.match(list, /: everyFacilityWords\(kindsOf\(w\.venueId\)\)\}`\);/);
    assert.equal((list.match(/whereLines\(p, kindsOf\)/g) ?? []).length, 2, 'the list and its export');
    assert.match(readCode(FORM), /everyLabel=\{r\.permitId \? W\.everyOnPermit\(at\.everyNoun\) : W\.everyAt\(at\.everyNoun\)\}/);
    assert.match(readCode('lib/permit-use-workbook.ts'), /: everyFacilityWords\(b\.everyKinds \?\? kinds\);/);
  });
});
