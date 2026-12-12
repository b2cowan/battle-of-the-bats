/**
 * SCHEDULING SIMPLICITY PASS — STAGE 4d: HOUSE LEAGUE PRACTICE CHANGES WAIT IN CHANGES TO SEND (owner 2026-12-12: "i agree
 * all as recommended" — the ten calls of the drawing; plan `SCHEDULING_SIMPLICITY_PASS_PLAN.md` §6c; build prompt
 * `SCHEDULING_SIMPLICITY_PASS_STAGE4D_BUILD_PROMPT.md`). What it was built to do:
 *   · a told team's practice change waits in the division's Changes to send, read from the told snapshot (call 1), no Undo
 *     (call 2) — changed back, its row goes by itself;
 *   · one press claims the games and the practices, each with its own refusal, and emails each household once (call 3);
 *   · the "Tell the families" reminder is a team's first email only (call 4); the door shows whenever something waits, a
 *     draft game schedule included (call 7); what counts is house league's own rule (call 9);
 *   · the sentences /legal read (no "will", "registered", the foot's honest counts, "See the games schedule →").
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { functionBody, readCode } from './_source-code.ts';
import {
  changeLines, placeOfTold, practiceChangeWaits, practiceTrayRows, sawKey, snapshotOf, teamChange, tellStateOf, type ToldPractice,
} from '../../lib/league-practice-tell.ts';
import { PRACTICE_WINDOW_WORDS as PW, practiceHearOf, practiceHearWords } from '../../lib/league-practice-time.ts';
import { CHANGES_TO_SEND_WORDS as W, SCHEDULE_EMAIL_WORDS as E } from '../../lib/league-schedule-words.ts';
import { combinedScheduleEmailWords } from '../../lib/league-schedule-email.ts';

// Thursdays in January 2027, Eastern (EST, UTC−5): 23:00Z is 6:00 p.m.
const NOW = Date.parse('2027-01-01T12:00:00Z');
const at = (day: string, hourZ = 23, f = 'f1', m?: number): ToldPractice => {
  const s = Date.parse(`${day}T${String(hourZ).padStart(2, '0')}:00:00.000Z`);
  return { s: new Date(s).toISOString(), e: new Date(s + 3_600_000).toISOString(), v: 'v1', f, l: null, ...(m ? { m } : {}) };
};
const placeOf = placeOfTold({ venue: () => 'Maple Park', facility: id => (id === 'f1' ? 'Field 1' : 'Field 2'), sections: () => 2 });
const rowsOf = (team: string, told: ToldPractice[], now: ToldPractice[], nowMs = NOW) =>
  practiceTrayRows(team, teamChange('t', snapshotOf(told, nowMs), now, nowMs), placeOf);

const HL_PAGE = 'app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx';
const MAIL = 'lib/league-schedule-mail.ts';
const TELL_SERVER = 'lib/league-practice-tell-server.ts';

describe('4d · what waits, from the told snapshot (calls 1, 2, 9)', () => {
  it('a practice cancelled then put back before sending leaves no row and no count (moved here from 4c)', () => {
    const told = snapshotOf([at('2027-01-07'), at('2027-01-14')], NOW);
    assert.equal(tellStateOf([at('2027-01-07')], { snapshot: told }, NOW), 'changed', 'the cancel waits');
    assert.equal(tellStateOf([at('2027-01-07'), at('2027-01-14')], { snapshot: told }, NOW), 'told', 'put back: nothing waits');
    assert.equal(practiceChangeWaits({ state: 'told', published: true, emailable: 5 }), false);
    assert.deepEqual(rowsOf('Blues', [at('2027-01-07'), at('2027-01-14')], [at('2027-01-07'), at('2027-01-14')]), []);
  });
  it('a cancelled practice: "Blues practice · Thu, Jan 7: cancelled"', () => {
    assert.deepEqual(rowsOf('Blues', [at('2027-01-07'), at('2027-01-14')], [at('2027-01-14')]), ['Blues practice · Thu, Jan 7: cancelled']);
  });
  it('a moved practice (another field): "Reds practice · Thu, Jan 14: Field 1 → Field 2"', () => {
    assert.deepEqual(rowsOf('Reds', [at('2027-01-14')], [at('2027-01-14', 23, 'f2')]), ['Reds practice · Thu, Jan 14: Field 1 → Field 2']);
  });
  it('a weekly series an hour later: the start alone, "Thursdays from Jan 7"', () => {
    // 22:00Z is 5:00 p.m., 23:00Z is 6:00 p.m.: every date an hour later, nothing left at the old time.
    const days = ['2027-01-07', '2027-01-14', '2027-01-21'];
    const rows = rowsOf('Reds', days.map(d => at(d, 22)), days.map(d => at(d, 23)));
    assert.equal(rows.length, 1);
    assert.match(rows[0], /^Reds practices · Thursdays from Jan 7: 5:00 p\.m\. → 6:00 p\.m\.$/);
  });
  it('an added series: one row, "added"; a practice put back after families heard it was off reads "added" too', () => {
    const rows = rowsOf('Golds', [at('2027-01-07')], [at('2027-01-07'), at('2027-01-14'), at('2027-01-21'), at('2027-01-28')]);
    assert.equal(rows.length, 1);
    assert.match(rows[0], /^Golds practices · Thursdays.*: added$/);
    // Told without Jan 14 (it was off), then put back: the snapshot cannot tell it from a new one, and neither can the email.
    assert.deepEqual(rowsOf('Blues', [at('2027-01-07')], [at('2027-01-07'), at('2027-01-14')]), ['Blues practice · Thu, Jan 14: added']);
    assert.match(changeLines(teamChange('t', [at('2027-01-07')], [at('2027-01-07'), at('2027-01-14')], NOW), placeOf)[0], /^Added: /);
  });
  it('a side-of-field move is a row; a notes-only edit is none (a practice\'s notes are never read)', () => {
    const rows = rowsOf('Reds', [at('2027-01-14', 23, 'f1', 1)], [at('2027-01-14', 23, 'f1', 2)]);
    assert.equal(rows.length, 1);
    // The part's own name ("side A", "quarter A") comes from the field's split; the row names both parts.
    assert.match(rows[0], /^Reds practice · Thu, Jan 14: Field 1, \w+ A → Field 1, \w+ B$/);
    // The snapshot and the practices now carry no notes: a save that changed only the notes compares equal.
    assert.doesNotMatch(functionBody(readCode(TELL_SERVER), 'readPracticesNow'), /notes/);
    assert.deepEqual(rowsOf('Reds', [at('2027-01-14')], [at('2027-01-14')]), []);
  });
  it('an end-time-only change says the range; a past date is no row (upcoming only)', () => {
    const longer = { ...at('2027-01-14'), e: '2027-01-15T00:30:00.000Z' };
    assert.deepEqual(rowsOf('Reds', [at('2027-01-14')], [longer]), ['Reds practice · Thu, Jan 14: 6:00–7:00 p.m. → 6:00–7:30 p.m.']);
    const later = Date.parse('2027-01-10T12:00:00Z');
    // Jan 7 was cancelled after families heard, but Jan 7 has passed: nothing to tell.
    assert.deepEqual(rowsOf('Blues', [at('2027-01-07'), at('2027-01-14')], [at('2027-01-14')], later), []);
  });
  it('waits only when told before, published, and a family can be emailed (no row with nobody to tell)', () => {
    assert.equal(practiceChangeWaits({ state: 'changed', published: true, emailable: 3 }), true);
    assert.equal(practiceChangeWaits({ state: 'untold', published: true, emailable: 3 }), false, 'a first email is the reminder\'s');
    assert.equal(practiceChangeWaits({ state: 'changed', published: false, emailable: 3 }), false);
    assert.equal(practiceChangeWaits({ state: 'changed', published: true, emailable: 0 }), false);
  });
  it('no row carries an Undo: the window draws none for practice rows, and says how one is taken back', () => {
    const win = readCode('components/admin/kit/club/league/schedule/ChangesToSendWindow.tsx');
    // One list (/design): the practice rows follow the game rows inside the same <ul>, and carry no Undo.
    const practiceList = win.slice(win.indexOf('{practices.flatMap(team =>'), win.indexOf('{household && !busy && ('));
    assert.ok(win.indexOf('{rows.map(row =>') < win.indexOf('{practices.flatMap(team =>'), 'games, then practices');
    assert.ok(practiceList.length > 0);
    assert.doesNotMatch(practiceList, /undo/i);
    assert.match(practiceList, /\{practices\.length > 0 && <p className=\{`\$\{ck\.hint\} \$\{t\.backLine\}`\}>\{W\.practiceBack\}<\/p>\}/);
    assert.equal(W.practiceBack, 'Change a practice back and its row goes.');
  });
});

describe('4d · the reminder is a team\'s first email only (call 4)', () => {
  it('a team never told stays in the reminder and never in Changes to send; a told team never returns to the reminder', () => {
    const server = readCode(TELL_SERVER);
    assert.match(functionBody(server, 'readTell'), /rows\.filter\(r => r\.state === 'untold' && registered\.has\(r\.id\)\)/);
    const season = functionBody(server, 'readPracticeSeason');
    assert.match(season, /if \(state === 'untold' && registered\.has\(t\.id\) && pub\) out\.divisions/);
    assert.match(season, /if \(!practiceChangeWaits\(/);
    assert.equal(tellStateOf([at('2027-01-07')], null, NOW), 'untold');
    assert.equal(practiceChangeWaits({ state: tellStateOf([at('2027-01-07')], null, NOW), published: true, emailable: 4 }), false);
  });
  it('the change window and its "will get" line are gone', () => {
    const words = readCode('lib/league-practice-tell.ts');
    assert.doesNotMatch(words, /changeTitle|changeStatement|will get the change|Tell the families about the changes/);
    assert.doesNotMatch(readCode('components/admin/kit/club/league/time/PracticeTellWindow.tsx'), /changeMode|changeStatement/);
  });
});

describe('4d · one press, one email per household, never half-sent (call 3)', () => {
  const press = functionBody(readCode(MAIL), 'sendChangesAndPractices');
  it('the practices the window saw are checked first, then the games are claimed, then the practices', () => {
    const check = press.indexOf('readPracticeChanges('), games = press.indexOf('sendHeldChanges('), practices = press.indexOf('claimPracticeChanges(');
    assert.ok(check > 0 && games > check && practices > games, 'check, games, practices');
    assert.match(press, /if \(sawKey\(waiting\.teams\) !== sawKey\(p\.practiceSaw\)\) return \{ refusal: 'changed' \};/);
    // The claim compares the same key, on the very read whose snapshot it writes.
    assert.match(functionBody(readCode(TELL_SERVER), 'claimPracticeChanges'), /if \(sawKey\(read\.teams\) !== sawKey\(p\.saw\)\) return \{ refusal: 'changed' \};/);
    // A refused game claim returns before anything about practices is claimed.
    assert.ok(press.indexOf('if (g.refusal !== null) return g;') < practices);
  });
  it('a second practice changed on a team already waiting refuses the press: the key carries the rows the window showed', () => {
    const saw = '2026-12-12T16:00:00Z', team = '11111111-1111-4111-8111-111111111111';
    const shown = sawKey([{ teamId: team, saw, rows: ['Reds practice · Thu, Dec 24: cancelled'] }]);
    assert.notEqual(shown, sawKey([{ teamId: team, saw, rows: ['Reds practice · Thu, Dec 24: cancelled', 'Reds practice · Thu, Dec 31: cancelled'] }]));
    assert.equal(shown, sawKey([{ teamId: team, saw: '2026-12-12T16:00:00.000+00:00', rows: ['Reds practice · Thu, Dec 24: cancelled'] }]), 'the same told time in another spelling is the same');
    assert.match(readCode('components/admin/kit/club/league/schedule/ChangesToSendWindow.tsx'), /\{ teamId: t\.teamId, saw: t\.saw, rows: t\.rows \}/);
  });
  it('a refused practice claim after the games still sends the games, and says the practices were left', () => {
    assert.match(press, /practicesLeft: pc\.refusal !== null/);
    assert.match(press, /const practiceNotice = pc\.refusal === null \? pc\.noticeId : null;/);
  });
  it('one email per household from both claims, each row marked in its own table', () => {
    const send = functionBody(readCode(MAIL), 'sendCombinedNotices');
    assert.match(send, /const byEmail = new Map<string, \{ g\?: GameMailRow; p\?: PracticeMailRow \}>\(\);/);
    assert.match(send, /if \(e\.g && e\.p\) \{\s*const w = combinedScheduleEmailWords\(/);
    // One outcome (sent / quiet-dev skipped / failed) for both tables, written together (the simplify pass, 4d close).
    assert.match(send, /recordOutcome\(gRows, outcome\), recordPracticeOutcome\(p\.org\.id, pRows, outcome\)/);
    // The practice row's mark is what moves a team's told snapshot forward (mig 415): sent, or dev's skipped.
    assert.match(functionBody(readCode(TELL_SERVER), 'recordPracticeOutcome'), /await markSent\(orgId, ids\);/);
  });
  it('the coaches\' copy carries practice changes, by team (call 6)', () => {
    const copy = functionBody(readCode(MAIL), 'copyCoaches');
    assert.match(copy, /new Set\(\[\.\.\.facts\.linesByTeam\.keys\(\), \.\.\.practiceLines\.keys\(\)\]\)/);
    assert.match(copy, /SCHEDULE_EMAIL_WORDS\.bothSubject\(\[team\]\)/);
  });
});

describe('4d · the door, and the words (calls 7, 10, /legal)', () => {
  it('the door shows on a draft game schedule when a practice change waits; nothing waits, no door', () => {
    const page = readCode(HL_PAGE);
    assert.match(page, /const divHeld = canManage \? \(divPublishing \? divPublishing\.held : 0\) \+ \(selectedDivId \? practiceWaiting\[selectedDivId\] \?\? 0 : 0\) : 0;/);
    assert.match(page, /\{divHeld > 0 && scheduleRead === 'ok' && \(/);
  });
  it('the door counts practice ROWS, as the window\'s Send does, so the two never disagree', () => {
    const season = functionBody(readCode(TELL_SERVER), 'readPracticeSeason');
    assert.match(season, /const rows = practiceTrayRows\('', teamChange\(/);
    assert.match(season, /out\.waiting\[t\.division_id\] = \(out\.waiting\[t\.division_id\] \?\? 0\) \+ rows;/);
    assert.match(readCode('components/admin/kit/club/league/schedule/ChangesToSendWindow.tsx'), /const count = rows\.length \+ practices\.reduce\(\(n, t\) => n \+ t\.rows\.length, 0\);/);
  });
  it('the question and the edit form say who is told, by the team\'s state', () => {
    assert.equal(practiceHearWords('waits', 'act', 'Blues', 'U10 Parts'), 'Nobody is notified yet. It waits in Changes to send, along with any game changes.');
    assert.equal(practiceHearWords('waits', 'edit', 'Blues', 'U10 Parts'), 'Nobody is notified yet. A new day, time or place waits in Changes to send, along with any game changes.');
    assert.equal(practiceHearWords('neverTold', 'act', 'Blues', 'U10 Parts'), 'No practice change is sent for Blues. Its families haven’t been sent their practice times yet.');
    assert.equal(practiceHearWords('teamsFirst', 'act', 'Blues', 'U10 Parts'), 'U10 Parts’ teams aren’t published yet, so no family is notified.');
    assert.equal(practiceHearWords('noFamily', 'act', 'Blues', 'U10 Parts'), 'No family is registered on Blues yet, so no family is notified.');
    assert.equal(practiceHearWords('noEmail', 'act', 'Blues', 'U10 Parts'), 'No family on Blues has an email we can use, so no family is notified.');
    assert.equal(practiceHearWords(null, 'act', 'Blues', 'U10 Parts'), 'Nobody is notified yet.', 'unread: only the first sentence (/legal)');
    assert.equal(practiceHearOf({ published: false, registered: true, told: true, emailable: true }), 'teamsFirst');
    assert.equal(practiceHearOf({ published: true, registered: false, told: false, emailable: false }), 'noFamily');
    assert.equal(practiceHearOf({ published: true, registered: true, told: false, emailable: true }), 'neverTold');
    assert.equal(practiceHearOf({ published: true, registered: true, told: true, emailable: false }), 'noEmail');
    assert.equal(practiceHearOf({ published: true, registered: true, told: true, emailable: true }), 'waits');
  });
  it('the foot counts every family that gets either part, and names coaches only when a copy goes', () => {
    assert.equal(W.foot(18, 4, 4), '18 families registered on these teams are notified, one email each. The 4 teams’ coaches get a copy. Doesn’t count toward today’s 3.');
    assert.equal(W.foot(1, 1, 1), '1 family registered on this team is notified, one email. The team’s coaches get a copy. Doesn’t count toward today’s 3.');
    assert.equal(W.foot(12, 1, 0), '12 families registered on this team are notified, one email each. Doesn’t count toward today’s 3.');
    assert.equal(W.foot(1, 2, 2), '1 family registered on these teams is notified, one email. The 2 teams’ coaches get a copy. Doesn’t count toward today’s 3.');
  });
  it('no sentence says will, delivered or everyone', () => {
    const all = [W.foot(18, 4, 4), W.foot(1, 1, 0), W.practiceBack, W.practicesLeft, PW.hear.act, PW.hear.edit, PW.hear.neverTold('Blues'),
      PW.hear.teamsFirst('U10'), PW.hear.noFamily('Blues'), PW.hear.noEmail('Blues')].join(' ');
    assert.doesNotMatch(all, /\bwill\b|delivered|everyone/i);
  });
  it('the combined email: games then practices per child, "Schedule changed for …", "See the games schedule →"', () => {
    const w = combinedScheduleEmailWords({
      club: 'UAT Rep Club', guardianFirst: 'Sam', zoneSentence: 'Times are Eastern.', schedulePath: '/x/league/s/schedule',
      games: [{ child: 'Ava', team: 'Blues', teamId: 'b', lines: ['Blues vs Reds\nNow: Thu, Jan 14, 7:30 p.m.\nWas: 6:00 p.m.'] }],
      practices: [
        { child: 'Henry', team: 'Reds', lines: ['Cancelled: Thu, Jan 7, 6:00–7:00 p.m. · Maple Park · Field 1'], firstDay: '2027-01-07' },
        { child: 'Ava', team: 'Blues', lines: ['Added: Thu, Jan 21, 6:00–7:00 p.m. · Maple Park · Field 1'], firstDay: '2027-01-21' },
      ],
    });
    assert.equal(w.subject, 'Schedule changed for Blues and Reds');
    assert.equal(w.link?.label, 'See the games schedule →');
    assert.deepEqual(w.lists.map(l => l.title), [
      'UAT Rep Club changed Ava’s games with Blues:',
      'UAT Rep Club changed Ava’s practices with Blues, from Thu, Jan 21:',
      'UAT Rep Club changed Henry’s practices with Reds, from Thu, Jan 7:',
    ]);
    assert.equal(E.bothSubject(['Blues']), 'Blues’ schedule changed');
    assert.equal(E.seeSchedule, 'See the full schedule →', 'a games-only email keeps its link');
  });
});
