import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sendSave } from '../../lib/volunteer-save.ts';
import { gateMissed, GATE_REFUSED, SCORE_SAVE_WORDS } from '../../lib/volunteer-words.ts';
import { readCodeOnly as readCode } from './_source-code';

/**
 * One app Track C, stage C7-A (ruled 2026-12-30): a volunteer's screen says only what the club has. The score's own rules run
 * with fakes in tests/uat/scenarios/tournament-scoring-service.spec.ts; here, what a phone can honestly say, and the guards.
 */
const g = globalThis as Record<string, unknown>;
const saved = { fetch: g.fetch, navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator') };
const phone = (onLine: boolean, answer: () => Promise<Response>) => {
  Object.defineProperty(globalThis, 'navigator', { value: { onLine }, configurable: true, writable: true });
  g.fetch = answer;
};

describe('what a phone can say about a save', () => {
  afterEach(() => {
    g.fetch = saved.fetch;
    if (saved.navigator) Object.defineProperty(globalThis, 'navigator', saved.navigator);
  });
  const dropped = () => Promise.reject(new TypeError('Failed to fetch'));

  it('"no signal" only when the phone was offline at the press; a dropped reply may have landed', async () => {
    phone(false, dropped);
    assert.deepEqual(await sendSave('/x', {}), { miss: 'noSignal' });
    phone(true, dropped);
    assert.deepEqual(await sendSave('/x', {}), { miss: 'noAnswer' });
  });

  it('a Wi-Fi sign-in page answering 200 is not a save', async () => {
    phone(true, async () => new Response('<html>Welcome to the arena</html>', { status: 200 }));
    assert.deepEqual(await sendSave('/x', {}), { miss: 'noAnswer' });
  });

  it('the club’s own answer comes back whole, a refusal included', async () => {
    phone(true, async () => Response.json({ error: 'no' }, { status: 409 }));
    assert.deepEqual(await sendSave('/x', {}), { answer: { ok: false, status: 409, body: { error: 'no' } } });
  });
});

describe('the gate’s lines', () => {
  it('name the team above the list and not beside its own button', () => {
    assert.equal(gateMissed('noSignal', 'check_in'), 'Not checked in: no signal. Try again.');
    assert.equal(gateMissed('noSignal', 'check_in', { team: 'Freeze' }), 'Freeze: not checked in, no signal. Try again.');
    assert.equal(gateMissed('noAnswer', 'mark_paid', { team: 'Freeze' }), 'Freeze: no answer yet on Mark paid. It may have gone through. Try again to be sure.');
    assert.equal(gateMissed('noSignal', 'save_gate_roster'), 'Roster not saved: no signal. Your names are still here. Try again.');
    assert.equal(gateMissed('noAnswer', 'save_gate_roster'), 'No answer yet. The roster may have saved. Your names are still here; save again to be sure.');
    // Above the list the sheet is closed, and the typed names are gone with it: never say they are still there.
    for (const miss of ['noSignal', 'noAnswer'] as const) assert.doesNotMatch(gateMissed(miss, 'save_gate_roster', { team: 'Freeze' }), /names/);
    assert.doesNotMatch(GATE_REFUSED.save_gate_roster('Freeze'), /names/);
  });
  it('after a press that got no answer, never say it did not happen', () => {
    for (const act of Object.keys(GATE_REFUSED) as (keyof typeof GATE_REFUSED)[]) {
      assert.doesNotMatch(gateMissed('noSignal', act, { after: true }), /\bnot\b/i, act);
      assert.doesNotMatch(gateMissed('noAnswer', act), /\bnot\b/i, act);
    }
  });
});

describe('the check-in route answers OK only for what happened', () => {
  const route = readCode('app/api/admin/check-in/route.ts');

  it('no database call drops its error', () => {
    // Every awaited call on the database is read into something that names its error.
    assert.doesNotMatch(route, /^\s*await supabaseAdmin/m, 'a write whose answer is thrown away');
    for (const m of route.matchAll(/const \{([^}=]*)\} = await (?:supabaseAdmin|mineQuery)/g)) {
      assert.match(m[1], /error/i, `reads {${m[1]}} without its error`);
    }
  });

  it('a check-in and a no-show change only a team not already there, and a second no-show alerts nobody', () => {
    assert.match(route, /\.neq\('check_in_status', 'checked_in'\)/);
    const noShow = route.slice(route.indexOf("case 'no_show'"), route.indexOf("case 'undo'"));
    assert.match(noShow, /\.neq\('check_in_status', 'no_show'\)/);
    const stop = noShow.indexOf('if (!wrote?.length)');
    assert.ok(stop > 0 && noShow.indexOf('break;', stop) < noShow.indexOf('notify('), 'it leaves before the alert');
  });

  it('a finished check that could not be read refuses', () => {
    assert.match(route, /if \(eventError \|\| !event\) return refuse\(GATE_ROUTE_REFUSED\.event, eventError\);\s*if \(event\.status === 'completed'\) return lockedResponse\(ctx\);/);
  });

  it('a roster is refused before anything is added when the players it has could not be read', () => {
    const save = route.slice(route.indexOf("case 'save_gate_roster'"), route.indexOf("case 'save_notes'"));
    assert.ok(save.indexOf('if (existingError) return') > 0);
    assert.ok(save.indexOf('if (existingError) return') < save.indexOf('.upsert('));
    // The same save arriving twice at once (a browser sends again by itself when a connection drops) adds a player once.
    assert.match(save, /onConflict: 'id', ignoreDuplicates: true/);
  });
});

describe('the gate board', () => {
  const board = readCode('components/admin/CheckInBoard.tsx');
  it('only an arrival paints before the answer; money and rosters wait', () => {
    assert.match(board, /PAINTS_FIRST: ReadonlySet<GateAct> = new Set<GateAct>\(\['check_in', 'no_show', 'undo'\]\)/);
  });
  it('a failed press is put back on the phone, and only while nothing newer has painted the team', () => {
    assert.match(board, /if \(painted\) setTeams\(prev => prev\.map\(t => \(t === painted \? before : t\)\)\);/);
  });
  it('the roster editor closes only on a save', () => {
    assert.match(board, /if \(saved\) setEditing\(false\);/);
  });
  it('each team keeps its own line: another team’s press never takes it away', () => {
    assert.match(board, /setMisses\(prev => \{ const next = new Map\(prev\); next\.delete\(teamId\); return next; \}\);/);
  });
  it('the buzz stands inside the OK', () => {
    const ok = board.slice(board.indexOf('if (answer?.ok) {'), board.indexOf('return { paymentIds };'));
    assert.ok(ok.includes('buzzDone();'));
    assert.equal((board.match(/buzzDone\(\)/g) ?? []).length, 1);
  });
});

describe('Field scores', () => {
  const page = readCode('app/[orgSlug]/scorekeeper/page.tsx');
  const route = readCode('app/api/scorekeeper/[orgSlug]/score/route.ts');
  it('a score sent back while its sheet is open clears the old numbers from what the save carries', () => {
    const sentBack = page.slice(page.indexOf('SCOREKEEPER_WORDS.sentBack('), page.indexOf('setCards(previous', page.indexOf('SCOREKEEPER_WORDS.sentBack(')));
    assert.match(sentBack, /setSeen\(was => \(was \? \{ \.\.\.was, status: 'scheduled', homeScore: null, awayScore: null \} : was\)\)/);
  });
  it('the live list never says "saved" by itself: it only makes the screen ask the club again', () => {
    assert.equal((page.match(/finishSaved\(/g) ?? []).length, 2); // the function, and the club's own answer
    assert.match(page, /if \(!unanswered \|\| askedAgain\.current \|\|/);
  });
  it('the save sends what the sheet opened on, never the live card', () => {
    assert.match(page, /body: JSON\.stringify\(\{ id: editingCard\.game\.id, \.\.\.mine, seen \}\)/);
  });
  it('the server refuses a finished tournament before it looks at the score, and a repeat tells nobody', () => {
    assert.ok(route.indexOf('requireWritableTournament(') < route.indexOf('submitTournamentScore({'));
    assert.match(route, /if \(result\.repeated\) return NextResponse\.json\([^;]*\);\s*await sendScoreNotice\(/);
  });
  it('a refusal carries numbers and status only: never who entered the score (Board Ready W2, fix E)', () => {
    const service = readCode('lib/tournament-scoring-service.ts');
    const refusal = service.slice(service.indexOf('export type ScoreMoved'), service.indexOf('export type ScoreActor'));
    assert.doesNotMatch(refusal, /email|name|user/i);
  });
  it('Today does not count a finished tournament’s games: nobody can score them', () => {
    assert.match(readCode('lib/today.ts'), /if \(scores && ev\.status !== 'completed' && toScore\.length > 0\)/);
  });
  it('a day that could not be read shows no count, and the refresh line ends once', () => {
    assert.match(page, /count=\{unread \? undefined : count\}/);
    assert.equal(SCORE_SAVE_WORDS.refreshFailed('10:55 p.m.').text, 'These are the games as of 10:55 p.m.');
  });
  it('"Failed to fetch" reaches no one', () => {
    for (const code of [page, readCode('components/admin/CheckInBoard.tsx')]) assert.doesNotMatch(code, /error\.message|e\.message : 'Action/);
  });
});
