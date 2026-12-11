/**
 * SCHEDULING SIMPLICITY PASS — STAGE 4 (4a, 4b, 4c): ONE WORD PER ACT, AND WHO IS TOLD (owner 2026-12-10: "looks good, go
 * ahead with your recommendations" — all ten asks of the drawing as recommended; plan `SCHEDULING_SIMPLICITY_PASS_PLAN.md`
 * §5 stage 4; build prompt `SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md`). What it was built to do:
 *
 *   4a. "Put it back" undoes a cancel everywhere; the tournament window says Cancel this game / Put it back / Delete this
 *       game, and its delete question "Delete this game?" / "Delete". Deleting tells nobody (read 2026-12-10), so no sentence.
 *   4b. Hand back, Take back and the pencil on a coach's own event say who is told, in the Cancel question's shape.
 *   4c. A cancelled house league practice comes back with Cancel's three scopes and the same checks as an add; both
 *       questions say when families hear; the "tell the families" reminder picks a put-back up by itself.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { functionBody, readCode } from './_source-code.ts';
import { GAME_WINDOW_WORDS as GW, MOVE_WORDS as MW, SCHEDULE_REFUSAL_TITLE, slotWords } from '../../lib/schedule-words.ts';
import { bracketGameLabel } from '../../lib/playoff-bracket.ts';
import { CLUB_TIME_WORDS as W } from '../../lib/club-time-coach-words.ts';
import { PRACTICE_WINDOW_WORDS as PW } from '../../lib/league-practice-time.ts';
import { snapshotOf, teamChange, tellStateOf, type ToldPractice } from '../../lib/league-practice-tell.ts';

const TOURNAMENT_PAGE = 'app/[orgSlug]/admin/tournaments/schedule/page.tsx';
const HL_PAGE = 'app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx';
const HL_ROUTE = 'app/api/admin/house-league/seasons/[seasonId]/practices/[practiceId]/route.ts';
const GAMES_ROUTE = 'app/api/admin/games/route.ts';

describe('4a · one word per act', () => {
  it('the tournament game window: Cancel this game, Put it back, Delete this game', () => {
    assert.equal(GW.cancelGame, 'Cancel this game');
    assert.equal(GW.reinstateGame, 'Put it back');
    assert.equal(GW.deleteGame, 'Delete this game');
    assert.equal(GW.whoSees.cancelledAlerts('U11'), "U11 is published. Putting it back alerts both teams' followers.");
    assert.equal(SCHEDULE_REFUSAL_TITLE.reinstateGame, 'Could not put the game back');
  });
  it('the delete question says one verb, and its button is Delete (never Confirm)', () => {
    assert.equal(GW.deleteQuestion.title, 'Delete this game?');
    assert.equal(GW.deleteQuestion.button, 'Delete');
    const page = readCode(TOURNAMENT_PAGE);
    assert.match(page, /title: dependents\.length \? GW\.deleteQuestion\.titleWithLinked : GW\.deleteQuestion\.title,/);
    assert.match(page, /confirmText: dependents\.length \? 'Delete and reset' : GW\.deleteQuestion\.button,/);
    assert.doesNotMatch(page, /'Remove game\?'|Remove game and reset/);
  });
  it('deleting a tournament game queues no follower notice (why the window draws no who-is-told sentence)', () => {
    const route = readCode(GAMES_ROUTE);
    const at = route.indexOf("action === 'delete-game'");
    assert.ok(at > 0, 'the delete branch is found');
    const branch = route.slice(at, route.indexOf('return NextResponse.json', at) + 60);
    assert.doesNotMatch(branch, /announceScheduleChanges|recordGameScheduleChanges|readScheduleSnapshot/);
  });
  it('no customer word says Reinstate, Restore this game or Put it back on', () => {
    for (const f of ['lib/schedule-words.ts', 'lib/league-season-calendar.ts', 'lib/help-content/tournaments.tsx', 'lib/help-content/coaches.tsx', 'lib/help-content/house-league.tsx']) {
      const code = readCode(f);
      assert.doesNotMatch(code, /'Reinstate game'|Reinstating this game|Restore this game|'Put it back on'|term="Put it back on"/, f);
    }
  });
});

describe('4a follow-up (owner 2026-12-11) · a tournament cancel asks only when families are told within minutes', () => {
  it('the question and the two toasts say the truth, and the alerts\' 6 hours is the one number', () => {
    assert.equal(GW.cancelNear.title, 'Cancel a game that starts soon?');
    assert.equal(GW.cancelNear.stay, 'Keep the game');
    assert.equal(GW.cancelNear.go, 'Cancel this game');
    assert.match(GW.cancelNear.body('Jays', 'Royals'), /starts within 6 hours.*Jays and Royals.*If you undo it first, nobody is told/);
    assert.match(MW.cancelledHeld, /10 minutes unless you undo/);
    assert.match(MW.cancelledSoon, /within minutes/);
  });
  it('the cancel asks ONLY for a published game starting within 6 hours on a plan that sends alerts; every other cancel is one press', () => {
    const page = readCode(TOURNAMENT_PAGE);
    const from = page.indexOf('const markCancelled = async');
    assert.ok(from > 0, 'markCancelled is found');
    const body = page.slice(from, page.indexOf('async function toggleGeneratorLock', from));
    assert.match(body, /const told = !!game && canAlertFollowers && livePublished\(game\);/);
    assert.match(body, /const soon = told && !!game && !!game\.date && !!game\.time && startsInUrgentLane\(game\.date, game\.time, Date\.now\(\)\);/);
    assert.match(body, /if \(game && soon && !\(await askMove\(game, true, 'cancel'\)\)\) return;/);
    // The question comes BEFORE the write: answering "Keep the game" must write nothing.
    assert.ok(body.indexOf("askMove(game, true, 'cancel')") < body.indexOf("patchGameStatus(id, 'cancel'"));
  });
  it('the bracket-reset list names games and slots in words, never the stored codes', () => {
    const page = readCode(TOURNAMENT_PAGE);
    assert.match(page, /bracketGameLabel\(d\.bracketCode\)/);
    assert.match(page, /slotWords\(d\.awayPlaceholder\)/);
    assert.doesNotMatch(page, /\$\{d\.bracketCode \|\| 'Game'\} — (Home|Away)/);
    assert.equal(bracketGameLabel('FIN'), 'Final');
    assert.equal(slotWords('Winner SF1'), 'Semifinal 1 winner');
  });
});

describe('4b · who is told, coach side (the Cancel question\'s shape and variants)', () => {
  it('Hand back: the count, the money-back variant that promises no acceptance, and the four quiet cases', () => {
    assert.equal(W.handBackFoot({ reached: 12, count: 3, told: 3, askMoney: false }), '12 connected families are notified that those practices are off.');
    assert.equal(W.handBackFoot({ reached: 12, count: 3, told: 3, askMoney: true }),
      'If the club accepts the practices back, connected families are notified then that those practices are off.');
    assert.equal(W.handBackFoot({ reached: null, count: 3, told: 3, askMoney: false }), 'This team’s schedule isn’t open to families, so no one is notified.');
    assert.equal(W.handBackFoot({ reached: 0, count: 3, told: 3, askMoney: false }), 'No family is connected yet, so no one is notified.');
    assert.equal(W.handBackFoot({ reached: 12, count: 1, told: 0, askMoney: false }), 'It’s already off, so no family is notified again.');
    assert.equal(W.handBackFoot({ reached: undefined, count: 3, told: 3, askMoney: false }), null, 'an unread count says nothing, never "closed"');
  });
  it('Take back: the lead names both, and stays as shipped when the count is unread', () => {
    assert.equal(W.takeBackLead({ reached: 1, told: 1 }), 'They come back to your schedule. The club’s schedulers are told, and 1 connected family is notified that those practices are on again.');
    assert.equal(W.takeBackLead({ reached: 12, told: 0 }), 'They come back to your schedule. The club’s schedulers are told. They stay cancelled, so no family is notified.');
  });
  // ⚖ Changed 2026-12-11 (owner, Scheduling simplicity pass §6b, calls 3 and 4): the pencil says who is told only for a REAL
  // change (`real`), and the tick (`tell`) can turn it off; a save with no real change says "No one is notified." (it used to
  // say nothing, and a series said "they have changed" on every save, walk §657 call 3, reversed).
  it('the pencil on a coach\'s own event: one sentence, "they" for a series; no one when unticked or nothing real changed', () => {
    const f = (o: Partial<Parameters<typeof W.editFoot>[0]>) => W.editFoot({ reached: 12, series: false, real: true, tell: true, ...o });
    assert.equal(f({}), '12 connected families are notified that it has changed.');
    assert.equal(f({ series: true }), '12 connected families are notified that they have changed.');
    assert.equal(f({ reached: undefined }), null);
    assert.equal(f({ tell: false }), 'No one is notified. The change shows on the schedule.');
    assert.equal(f({ tell: false, series: true }), 'No one is notified. The change shows on the schedule.');
    assert.equal(f({ real: false }), 'No one is notified.');
    assert.equal(f({ real: false, series: true }), 'No one is notified.');
    assert.equal(f({ real: false, reached: null }), 'No one is notified.');
    assert.equal(f({ reached: null }), 'This team’s schedule isn’t open to families, so no one is notified.');
    assert.equal(f({ reached: 0 }), 'No family is connected yet, so no one is notified.');
  });
  it('no sentence says will, delivered, sent or everyone (/legal 2026-12-04)', () => {
    const all = [
      W.handBackFoot({ reached: 12, count: 3, told: 3, askMoney: false }), W.handBackFoot({ reached: 12, count: 3, told: 3, askMoney: true }),
      W.takeBackLead({ reached: 12, told: 3 }), W.editFoot({ reached: 12, series: true, real: true, tell: true }), PW.familiesHear,
      W.cancelBody(12, '15U AAA', false), W.ownCancelBody(12), W.ownCancelBody(12, false), W.putBackBody(12, 'practice', false),
      W.tellTick(12),
    ].join(' ');
    assert.doesNotMatch(all, /\bwill\b|delivered|\bsent\b|everyone/i);
  });
  it('the sentences sit where drawn: Hand back and the pencil at the foot\'s left, Take back in the lead', () => {
    const parts = readCode('components/coaches/ClubSlotParts.tsx');
    assert.match(functionBody(parts, 'HandBackQuestion'), /footerStart=\{choices && handBackFoot \? <span className=\{styles\.formHint\}>\{handBackFoot\}<\/span> : undefined\}/);
    assert.match(functionBody(parts, 'TakeBackQuestion'), /<p className=\{own\.what\}>\{W\.takeBackLead\(\{ reached, told:/);
    // §6b (2026-12-11): the pencil's foot holds the tick over its sentence, still at the foot's left.
    const form = readCode('components/coaches/ScheduleEventForm.tsx');
    assert.match(form, /footerStart=\{footSentence \? \(\s*showTick \? \(\s*<div className=\{own\.tellFoot\}>\s*<TellFamiliesTick [^>]*\/>\s*<span className=\{styles\.formHint\}>\{footSentence\}<\/span>/);
    // An unread count (undefined) reaches the windows as itself, never turned into "closed to families".
    const sheet = readCode('components/coaches/ScheduleEventSheet.tsx');
    assert.match(sheet, /const reachedRead = familiesSeeSchedule \? connectedFamilies : null;/);
    assert.match(sheet, /<HandBackQuestion [^>]*reached=\{reachedRead\}/);
    assert.match(sheet, /<TakeBackQuestion [^>]*reached=\{reachedRead\}/);
  });
  it('a practice its coach cancelled before is counted out of "told" (C1, mig 619), as the tell leaves it out', () => {
    assert.match(readCode('lib/club-schedule-coach.ts'), /const told = \(list: ClubPractice\[\]\) => list\.filter\(p => p\.status !== 'cancelled'\)\.length;/);
    assert.match(readCode('lib/club-hand-back.ts'), /told: list\.filter\(r => !r\.cancelledBefore\)\.length/);
  });
});

describe('4c · a house league practice comes back', () => {
  const route = readCode(HL_ROUTE);
  const back = functionBody(route, 'putPracticeBack');
  it('the route takes putBack with Cancel\'s three scopes, after the club\'s-time lock', () => {
    assert.ok(route.indexOf("action === 'putBack'") > route.indexOf("code: 'from_club'"), 'the club\'s time is refused first');
    assert.match(back, /scope !== 'one' && scope !== 'remaining' && scope !== 'all'/);
    assert.match(back, /practice\.status !== 'cancelled'/);
  });
  it('it is asked as an add is: where it may go, then the one booking pool — and a refusal changes nothing', () => {
    const place = back.indexOf('placePractices('), pool = back.indexOf('checkPracticeBookings('), write = back.indexOf('putPracticesBack(');
    assert.ok(place > 0 && pool > place && write > pool, 'placing, then the pool, then the write');
    assert.match(back, /clashReportForLeagueRows\(orgId, place\.season, 'practice'/);
  });
  it('a series never reaches the club\'s time, nor a practice that has started', () => {
    assert.match(back, /\(!r\.club_schedule_slot_id \|\| own\.has\(r\.club_schedule_slot_id\)\) && \(!r\.scheduled_at \|\| r\.scheduled_at > nowIso\)/);
  });
  it('the window offers Put it back on a cancelled practice placed by hand, never on the club\'s time', () => {
    const win = readCode('components/admin/kit/club/league/practices/PracticeWindow.tsx');
    assert.match(win, /\{canRun && !live && !fromClub && \(/);
    assert.equal(PW.putBack, 'Put it back');
  });
  it('both questions say when families hear, in the body under the scope list (the older modal has no foot)', () => {
    const page = readCode(HL_PAGE);
    assert.equal(PW.familiesHear, 'Families hear when you tell them their practice times.');
    assert.ok(page.indexOf('{PRACTICE_WINDOW_WORDS.familiesHear}') > page.indexOf("(['one', 'remaining', 'all'] as const).map(s =>"));
    assert.match(page, /onConfirm=\{showCancelModal === 'putBack' \? handlePutPracticeBack : handleCancelPractice\}/);
  });
  it('the reminder picks a put-back up by itself: no second path', () => {
    // Wednesdays 6:00–7:00 p.m. Eastern at one diamond; told on Jun 10, then Jun 23 was cancelled.
    const at = (day: string): ToldPractice => ({ s: `${day}T22:00:00.000Z`, e: `${day}T23:00:00.000Z`, v: 'v1', f: 'f1', l: null });
    const NOW = Date.parse('2027-06-10T12:00:00Z');
    const told = snapshotOf([at('2027-06-16'), at('2027-06-23')], NOW);
    assert.equal(tellStateOf([at('2027-06-16')], { snapshot: told }, NOW), 'changed', 'the cancel is a change to tell');
    // Put back after the families were told: the practices match what they know again — nothing waits.
    assert.equal(tellStateOf([at('2027-06-16'), at('2027-06-23')], { snapshot: told }, NOW), 'told');
    // Cancelled BEFORE the tell, then put back: it is new to them, and the email names it as added.
    const toldWithout = snapshotOf([at('2027-06-16')], NOW);
    assert.equal(tellStateOf([at('2027-06-16'), at('2027-06-23')], { snapshot: toldWithout }, NOW), 'changed');
    assert.equal(teamChange('t', toldWithout, [at('2027-06-16'), at('2027-06-23')], NOW).added.length, 1);
    assert.doesNotMatch(back, /tellFamilies|sendPracticeTimes|notify/i);
  });
});
