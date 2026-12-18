/**
 * CAMPS, HARDENED (Board Ready Stage 7 Session 2, the /review of 2026-12-18; owner: "build it"). What the review found and this
 * pins: a camp is added with its sessions in ONE step (mig 663); Close a place reads a camp's own days; a saved camp is not
 * changed into another kind without the question; two same-day sessions are two entries on every feed; a leftover early-bird date
 * is dropped, never refused; a day whose slots miss every session shows no empty heading. Opened through the test seam.
 */
import './_camps-open-for-test.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { campDays, checkCampSettings, checkSessionDraft, type CampSession, type SessionDraft } from '../../lib/club-event-camp.ts';
import { CAMP_WORDS } from '../../lib/club-event-camp-words.ts';
import { clubEventDayKey, clubEventDayRows, type TeamClubEvent } from '../../lib/club-event-team-row.ts';
import { functionBody, readCode } from './_source-code.ts';

const ID1 = '11111111-1111-4111-8111-111111111111';
const ID2 = '22222222-2222-4222-8222-222222222222';
const session = (id: string, name: string, day: string, start: string, end: string, early = ''): CampSession => {
  const d: SessionDraft = { id, name, mode: 'dates', firstDay: '', lastDay: '', dates: [day], startTime: start, endTime: end, spots: '10', price: '100', earlyPrice: early };
  const r = checkSessionDraft(d);
  assert.ok(r.ok, JSON.stringify(!r.ok && r.errors));
  return r.value;
};

describe('two sessions on one day are two entries everywhere', () => {
  const morning = session(ID1, 'Morning', '2027-07-05', '09:00', '12:00');
  const afternoon = session(ID2, 'Afternoon', '2027-07-05', '13:00', '16:00');
  const camp = {
    id: 'e1', name: 'Summer skills camp', kind: 'camp', startsOn: '2027-07-05', endsOn: '2027-07-05', allDay: false, startTime: '09:00', endTime: '12:00',
    sessionDays: campDays([morning, afternoon]).map(d => ({ day: d.day, name: d.session.name, startTime: d.session.startTime, endTime: d.session.endTime })),
  } as unknown as TeamClubEvent;

  it('a camp\'s rows carry the session\'s start in their key, so no two share one', () => {
    const keys = clubEventDayRows(camp).map(clubEventDayKey);
    assert.deepEqual(keys, ['e1-2027-07-05-09:00', 'e1-2027-07-05-13:00']);
  });
  it('every other event keeps {id}-{day}, so a subscribed calendar is not re-made', () => {
    const banquet = { id: 'e2', name: 'Banquet', kind: 'banquet', startsOn: '2027-07-05', endsOn: '2027-07-06', allDay: false, startTime: '18:00', endTime: '21:00' } as unknown as TeamClubEvent;
    assert.deepEqual(clubEventDayRows(banquet).map(clubEventDayKey), ['e2-2027-07-05', 'e2-2027-07-06']);
  });
  it('the feed, the family schedule and the coach calendar all use that one key, and the feed titles the session', () => {
    const feed = readCode('lib/export/team-feed-words.ts');
    assert.match(feed, /uid: `club-event-\$\{clubEventDayKey\(d\)\}`/);
    assert.match(feed, /\$\{teamName\} · \$\{d\.event\.name\}/, 'the title is the day row\'s (the session\'s), not the camp\'s');
    assert.match(readCode('lib/family-team-schedule.ts'), /id: `club-event-\$\{clubEventDayKey\(d\)\}`[^\n]*name: d\.event\.name/);
    assert.ok(!/ce-\$\{c\.event\.id\}`/.test(readCode('components/coaches/ScheduleCalendarViews.tsx')), 'no chip keyed by the event alone');
  });
});

describe('a leftover early-bird date is dropped, never refused (it shows only while a session has an early price)', () => {
  const plain = session(ID1, 'Week 1', '2027-07-05', '09:00', '15:00');
  const withEarly = session(ID2, 'Week 2', '2027-07-12', '09:00', '15:00', '80');
  it('with no early price, a date past the first day is not an error and is not kept', () => {
    const r = checkCampSettings({ earlyBirdUntil: '2027-08-01' }, [plain], 2027);
    assert.ok(r.ok, JSON.stringify(!r.ok && r.errors));
    assert.equal(r.value.earlyBirdUntil, null);
  });
  it('with an early price, the date is still needed and still has to be on or before the first day', () => {
    const missing = checkCampSettings({}, [withEarly], 2027);
    assert.ok(!missing.ok && missing.errors.earlyBirdUntil === CAMP_WORDS.check.earlyBirdNeeded);
    const late = checkCampSettings({ earlyBirdUntil: '2027-08-01' }, [withEarly], 2027);
    assert.ok(!late.ok && late.errors.earlyBirdUntil === CAMP_WORDS.check.earlyBirdAfter);
    const fine = checkCampSettings({ earlyBirdUntil: '2027-07-01' }, [withEarly], 2027);
    assert.ok(fine.ok && fine.value.earlyBirdUntil === '2027-07-01');
  });
});

describe('the question before a saved camp becomes something else', () => {
  it('the words are the ones the owner approved (2026-12-18)', () => {
    assert.equal(CAMP_WORDS.leave.title('banquet'), 'Change this to a banquet?');
    assert.equal(CAMP_WORDS.leave.title('agm'), 'Change this to an AGM?');
    assert.equal(CAMP_WORDS.leave.title('champs_day'), 'Change this to a champs day?');
    assert.equal(CAMP_WORDS.leave.title('other'), 'Change this to an event?');
    assert.equal(CAMP_WORDS.leave.body(3), 'This removes its 3 sessions, and any field time held for them is let go.');
    assert.equal(CAMP_WORDS.leave.body(1), 'This removes its 1 session, and any field time held for them is let go.');
    assert.equal(CAMP_WORDS.leave.go, 'Change it');
    assert.equal(CAMP_WORDS.leave.keep('camp'), 'Keep the camp');
    assert.equal(CAMP_WORDS.leave.keep('clinic'), 'Keep the clinic');
  });
  it('the kind select asks first, only for a saved camp with sessions going to a non-camp kind', () => {
    const w = readCode('components/admin/kit/club/events/EventWindow.tsx');
    assert.match(w, /onChange=\{e => askKind\(e\.target\.value\)\}/);
    assert.match(w, /if \(event && isCampKind\(event\.kind\) && isCampKind\(draft\.kind\) && !isCampKind\(kind\) && \(draft\.sessions \?\? \[\]\)\.length > 0\) \{ setLeavingCamp\(kind\); return; \}/);
    assert.match(w, /<KitDialog kind="question" raised title=\{CW\.leave\.title\(leavingCamp\)\} onClose=\{\(\) => setLeavingCamp\(null\)\}/);
    assert.match(w, /onClick=\{\(\) => \{ changeKind\(leavingCamp\); setLeavingCamp\(null\); \}\}/, 'only the button changes the kind');
  });
});

describe('adding a camp is one step (mig 663)', () => {
  const server = readCode('lib/club-events-server.ts');
  it('a camp is added through the one database function, with its sessions', () => {
    assert.match(server, /supabaseAdmin\.rpc\('club_event_add_camp', \{\s*p_org: orgId, p_event: row, p_sessions: sessionsForDatabase\(v\.camp\.sessions\),\s*\}\)/);
  });
  it('the old two-request add (insert, then sessions, then a clean-up delete) is gone', () => {
    assert.ok(!/setCampSessions\(orgId, \(data as Row\)\.id/.test(server));
    assert.ok(!/deleteClubEvent\(orgId, \(data as Row\)\.id\)/.test(server));
  });
  it('a camp save answers with the row as the database holds it after its sessions moved the dates', () => {
    assert.match(server, /if \(v\.camp\) \{\s*const again = await readClubEvent\(orgId, id\);/);
  });
});

describe('Close a place reads a camp by its own days; field time shows no empty day', () => {
  it('the closure window passes the camp\'s days to the one closure rule', () => {
    const w = readCode('lib/place-closure-window-server.ts');
    assert.match(w, /onlyDays: e\.camp \? campDayList\(e\.camp\.sessions\) : null,/);
    assert.match(functionBody(readCode('lib/club-events-server.ts'), 'readEventsAt'), /return withCamps\(orgId, rows\.map\(mapRow\)\);/, 'readEventsAt gives a camp its sessions');
  });
  it('a camp day whose slots all miss its sessions is skipped', () => {
    assert.match(readCode('lib/club-event-field-time-server.ts'), /if \(sessions && slotDay && !onDay\.length\) continue;/);
  });
});
