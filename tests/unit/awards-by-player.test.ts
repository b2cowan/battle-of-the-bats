/**
 * Coach Awards and Goals Stage 2 — awards show the whole roster (A1–A5, owner 2026-12-06) and the
 * four defects folded in. Pins the rules the drawing keeps: every player in ROSTER ORDER, a date and
 * never a rank or a total, "No award yet" never "due"; the dashboard line nameless and quiet until
 * awards are in use; a treasurer's two doors agree; past awards keep a retired club award's name.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  AWARDS_BY_PLAYER_WORDS,
  awardsByPlayer,
  awardsColumnHeading,
  awardsCountLine,
  awardsCoverage,
  emptyAwardsCell,
  lastAwardByPlayer,
  playerWithNumber,
  type AwardForRoster,
} from '../../lib/awards-by-player.ts';
import { computeInsightFindings, AWARDS_MIN_GIVEN, AWARDS_MIN_GAP } from '../../lib/insight-findings.ts';
import { removeAwardQuestion } from '../../lib/rep-award-occasion.ts';
import {
  canManageAwards,
  hasNonMoneyRecordAccess,
  resolveCoachCapabilities,
  sanitizeAssistantGrants,
} from '../../lib/coach-capabilities.ts';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

const roster = [
  { id: 'ava', name: 'Ava Mendoza', number: '7' },
  { id: 'chloe', name: 'Chloe Tremblay', number: '12' },
  { id: 'harper', name: 'Harper Lindqvist', number: '22' },
  { id: 'nora', name: 'Nora Haddad', number: null },
];
const former = [{ id: 'leah', name: 'Leah Kowalski', number: '24' }, { id: 'gone', name: 'Gone None', number: '30' }];
const potg = { name: 'Player of the Game', emoji: '🏅' };
const hustle = { name: 'Hustle Award', emoji: '🧢' };
const award = (playerId: string, awardTypeId: 'potg' | 'hustle', awardedAt: string, createdAt = `${awardedAt}T12:00:00Z`): AwardForRoster =>
  ({ playerId, awardTypeId, awardedAt, createdAt, awardType: awardTypeId === 'potg' ? potg : hustle });

// Nora holds the most; a ranking would put her first. Roster order must not move.
const awards: AwardForRoster[] = [
  award('nora', 'potg', '2026-09-12'),
  award('nora', 'hustle', '2026-10-10'),
  award('nora', 'potg', '2026-09-26'),
  award('ava', 'potg', '2026-09-19'),
  award('leah', 'hustle', '2026-09-23'),
];

describe('By player: the whole roster, in roster order (A1)', () => {
  it('lists every roster player in the order given, then a former player who holds an award', () => {
    const rows = awardsByPlayer(roster, former, awards, ['potg', 'hustle']);
    assert.deepEqual(rows.map(r => r.playerId), ['ava', 'chloe', 'harper', 'nora', 'leah']);
    assert.equal(rows.find(r => r.playerId === 'leah')?.former, true);
    assert.equal(rows.some(r => r.playerId === 'gone'), false, 'a former player with no award has no row');
  });

  it('a player with none has a row with no chips and no date', () => {
    const chloe = awardsByPlayer(roster, former, awards).find(r => r.playerId === 'chloe')!;
    assert.deepEqual(chloe.chips, []);
    assert.equal(chloe.lastGiven, null);
  });

  it('counts each award in its chip, in the library order, and dates the newest', () => {
    const nora = awardsByPlayer(roster, former, awards, ['hustle', 'potg']).find(r => r.playerId === 'nora')!;
    assert.deepEqual(nora.chips.map(c => [c.awardTypeId, c.count]), [['hustle', 1], ['potg', 2]]);
    assert.equal(nora.lastGiven, '2026-10-10');
  });

  it('under the Award filter every roster player keeps a row, and the date is that award’s', () => {
    const onlyHustle = awards.filter(a => a.awardTypeId === 'hustle');
    const rows = awardsByPlayer(roster, former, onlyHustle);
    assert.deepEqual(rows.map(r => r.playerId), ['ava', 'chloe', 'harper', 'nora', 'leah']);
    assert.equal(rows.find(r => r.playerId === 'nora')?.lastGiven, '2026-10-10');
    assert.equal(rows.find(r => r.playerId === 'ava')?.chips.length, 0);
  });
});

describe('the words (A1, A2)', () => {
  it('the count line is Coverage’s, counted over the roster only', () => {
    const any = awardsCoverage(roster, awards);
    assert.equal(awardsCountLine(any, { kind: 'all' }), '2 of 4 players have an award this season');
    const hustleOnly = awardsCoverage(roster, awards.filter(a => a.awardTypeId === 'hustle'));
    assert.equal(awardsCountLine(hustleOnly, { kind: 'one', name: 'Hustle Award' }), '1 of 4 players has the Hustle Award this season');
    assert.equal(awardsCountLine(any, { kind: 'some' }), '2 of 4 players have one of the chosen awards this season');
    assert.equal(AWARDS_BY_PLAYER_WORDS.orderNote, 'roster order, not a ranking');
  });

  it('an empty cell is "No award yet", or "None yet" under a filter; the column names the one award', () => {
    assert.equal(emptyAwardsCell({ kind: 'all' }), 'No award yet this season');
    assert.equal(emptyAwardsCell({ kind: 'one', name: 'Hustle Award' }), 'None yet this season');
    assert.equal(awardsColumnHeading({ kind: 'all' }), 'Awards');
    assert.equal(awardsColumnHeading({ kind: 'one', name: 'Hustle Award' }), 'Hustle Award');
    assert.equal(awardsColumnHeading({ kind: 'some' }), 'Awards');
  });

  it('never judges a child: no "due", "overdue", "most", "rank" or "behind" in any word', () => {
    // The order note says "not a ranking" — the one sentence allowed to name the word, to deny it.
    const words = [
      ...Object.entries(AWARDS_BY_PLAYER_WORDS).filter(([key]) => key !== 'orderNote').map(([, w]) => w),
      emptyAwardsCell({ kind: 'all' }), emptyAwardsCell({ kind: 'some' }),
    ].join(' | ');
    for (const banned of [/\bdue\b/i, /overdue/i, /\bmost\b/i, /\brank/i, /behind/i, /waiting/i]) {
      assert.doesNotMatch(words, banned);
    }
  });
});

describe('the Give window’s Player list (A4)', () => {
  it('gives each player their newest award of any kind, a same-day tie going to the later save', () => {
    const last = lastAwardByPlayer([
      ...awards,
      award('ava', 'hustle', '2026-09-19', '2026-09-19T20:00:00Z'),
    ]);
    assert.equal(last.get('nora')?.label, '🧢 Hustle Award');
    assert.equal(last.get('ava')?.label, '🧢 Hustle Award');
    assert.equal(last.get('chloe'), undefined);
    assert.match(last.get('nora')!.date, /Oct 10/);
  });

  it('spells a player "#7 Ava Mendoza", or the name alone with no number', () => {
    assert.equal(playerWithNumber(roster[0]), '#7 Ava Mendoza');
    assert.equal(playerWithNumber(roster[3]), 'Nora Haddad');
  });

  it('the window keeps roster order and the two-line list', () => {
    const src = read('components/coaches/GiveAwardModal.tsx');
    assert.match(src, /lastAwardByPlayer\(existingAwards\)/);
    assert.match(src, /id=\{`\$\{ids\}-player`\}/);
    assert.doesNotMatch(src, /playerOptions[\s\S]{0,40}\.sort\(/, 'nothing sorts the Player list');
  });
});

describe('the Insights dashboard line (A5)', () => {
  const vocab = { periodsWord: 'innings', scoreUnitWord: 'run' };
  const line = (rosterCount: number, withAward: number) =>
    computeInsightFindings({ vocab, awards: { rosterCount, withAward } }).find(f => f.report === 'awards');

  it('is nameless and says how many have none', () => {
    const f = line(12, 6);
    assert.equal(f?.text, '6 players have no award yet this season.');
    assert.equal(f?.tone, 'info');
  });

  it('stays quiet until at least 3 have an award and at least 2 have none', () => {
    assert.equal(AWARDS_MIN_GIVEN, 3);
    assert.equal(AWARDS_MIN_GAP, 2);
    assert.equal(line(12, 2), undefined, 'awards not yet in use');
    assert.equal(line(12, 11), undefined, 'one player left is not a gap');
    assert.equal(line(12, 0), undefined, 'a coach who gives none is never nagged');
    assert.ok(line(12, 3));
    assert.ok(line(5, 3));
  });

  it('counts the active roster only, and the digest never carries it', () => {
    assert.deepEqual(awardsCoverage([{ id: 'a' }, { id: 'b' }], [{ playerId: 'a' }, { playerId: 'a' }, { playerId: 'gone' }]), { rosterCount: 2, withAward: 1 });
    assert.doesNotMatch(read('lib/insights-digest.ts'), /awards\s*:/, 'the Sunday digest does not pass awards');
  });
});

describe('the four defects', () => {
  it('1 · a money-only treasurer gives no awards, matching the Insights door; a head coach and an assistant do', () => {
    const treasurer = resolveCoachCapabilities('assistant_coach', sanitizeAssistantGrants({
      money: 'write', schedule: true, scheduleManage: false, attendance: false, lineups: false,
      staffChat: false, documents: 'off', rosterPii: false, notes: false, announcementsSend: false, tryouts: false,
    }));
    assert.equal(canManageAwards(treasurer), false);
    assert.equal(canManageAwards(treasurer), hasNonMoneyRecordAccess(treasurer));
    assert.equal(canManageAwards(resolveCoachCapabilities('head_coach')), true);
    assert.equal(canManageAwards(resolveCoachCapabilities('assistant_coach')), true);
  });

  it('2 · past awards are named by the ids they hold, never from the list of what can be given', () => {
    const db = read('lib/db.ts');
    // The hydrated read, the player page's summary and the season recap all go through the one by-ids read.
    assert.equal(db.match(/getRepAwardTypesByIds\(awards\.map\(a => a\.awardTypeId\)\)/g)?.length, 2);
    assert.match(read('lib/rep-player-season-recap.ts'), /getRepAwardTypesByIds\(playerAwardRows\.map/);
    assert.doesNotMatch(read('lib/rep-player-season-recap.ts'), /getRepTeamAwardTypeLibrary/);
    // The offer list still leaves a retired club award out.
    assert.match(db, /getOrgSharedAwardTypes\(orgId, \{ includeRetired: false \}\),\s*\]\);\s*\/\/ Shared first/);
    // Editing an award keeps its own type, a retired club-wide one included.
    assert.match(read('app/api/coaches/[orgSlug]/teams/[teamId]/awards/[awardId]/route.ts'), /body\.awardTypeId !== current\.awardTypeId && !awardTypes\.some/);
  });

  it('3 · one remove question on both screens, never "Undo"', () => {
    const q = removeAwardQuestion({ playerName: 'Ava Mendoza', awardType: { name: 'Hustle Award' } });
    assert.equal(q.title, 'Remove Ava Mendoza’s Hustle Award?');
    assert.equal(q.message, 'This can’t be undone.');
    const sheet = read('components/coaches/ScheduleEventSheet.tsx');
    assert.match(sheet, /removeAwardQuestion\(award\)/);
    assert.doesNotMatch(sheet, /`Undo \$\{award/);
  });

  it('4 · help names the report by the screen’s word', () => {
    const help = read('lib/help-content/coaches.tsx');
    assert.doesNotMatch(help, /earning it\?/);
    assert.match(help, /By player/);
  });
});

describe('the Awards screen (source)', () => {
  const panel = read('app/[orgSlug]/coaches/teams/[teamId]/history/awards/panel.tsx');
  it('has no Leaderboard, no rank and no Total column', () => {
    assert.doesNotMatch(panel, />Leaderboard</);
    assert.doesNotMatch(panel, /\{i \+ 1\}/);
    assert.doesNotMatch(panel, />Total</);
  });
  it('builds By player from the roster and has a Player filter', () => {
    assert.match(panel, /awardsByPlayer\(players, formerPlayers, typeAwards/);
    assert.match(panel, /label="Player"/);
  });
  it('only the Awards address sets the Player filter — other tabs write their own player=', () => {
    assert.match(panel, /searchParams\.get\('section'\) === 'awards' \? searchParams\.get\('player'\) : null/);
  });
  it('a filter that leaves nothing says so instead of drawing an empty table', () => {
    assert.equal(panel.match(/AWARDS_BY_PLAYER_WORDS\.noMatch/g)?.length, 2);
  });
  it('one kind of award ever given can be printed as a set, and the headings stay unfiltered (§639 Q3)', () => {
    assert.match(panel, /chosenType \?\? \(typeChips\.length === 1 && typeChips\[0\]\.count === awards\.length/);
    assert.match(panel, /const filterShape: AwardsFilterShape = chosenType/);
  });
  it('the player page’s door lands on that player', () => {
    assert.match(read('app/[orgSlug]/coaches/teams/[teamId]/roster/[playerId]/page.tsx'), /insightsSectionHref\(base, 'awards', \{ player: playerId \}\)/);
  });
});
