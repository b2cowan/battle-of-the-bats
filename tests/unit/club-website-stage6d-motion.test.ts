/**
 * Club Website Stage 6 Session 6D (owner rulings 2026-12-05, plan §7 "Stage 6 … RULED"): the quiet motion (S5, S6, S8).
 *
 *   · Nothing slides: no standings row or bracket slot ever transitions a transform; the ▲ / ▼ is out of the flow, so showing it
 *     cannot change a name's wrap or the table's height.
 *   · Every motion has a reduced-motion twin, and the twin of one that MARKS a change (a ring, a wash) is a STILL marker held
 *     3 s — not just `animation: none` (which left a changed card with no marker at all).
 *   · A score going DOWN swaps at once; the number rolls only up. Equal values never roll.
 *   · The Final settles on ONE piece: a game the visitor watched end keeps its card (no remount) for as long as it rings.
 *   · The wash is one declared colour role built on the card, not a hex.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { billingTestLoader as tsxTestLoader } from './_billing-test-loader.ts';
import { readCode, readSource } from './_source-code.ts';
import { ARROW_MS, RING_MS, STEADY_MS } from '../../lib/public-motion.ts';
import { changedScheduleGameIds, justEndedGameIds } from '../../lib/public-schedule.ts';
import { liveCardView } from '../../lib/public-game-row.ts';
import { zonedWallClockToUtc } from '../../lib/timezone.ts';
import type { Game } from '../../lib/types.ts';

const load = tsxTestLoader();
const { GameStatusPill } = load('components/public/PublicGameRow.tsx') as typeof import('../../components/public/PublicGameRow.tsx');
const { default: PublicLiveCard } = load('components/public/PublicLiveCard.tsx') as typeof import('../../components/public/PublicLiveCard.tsx');

const game = (patch: Partial<Game> = {}): Game => ({ id: 'g1', tournamentId: 't', divisionId: 'd', date: '2026-12-05', time: '10:00',
  location: '', status: 'scheduled', homeTeamId: 'h', awayTeamId: 'a', homeScore: 3, awayScore: 2, ...patch });
const at = (time: string) => new Date(zonedWallClockToUtc('2026-12-05', time)!);

describe('the numbers (one home; changing one is a decision)', () => {
  it('are pinned', () => {
    assert.equal(RING_MS, 1600);
    assert.equal(ARROW_MS, 2400);
    assert.equal(STEADY_MS, 3000);
  });
  it('the CSS animation lengths match them (the stylesheets cannot read the constants)', () => {
    const schedule = readCode('components/public/PublicSchedule.module.css');
    assert.match(schedule, /\.gameBlock\[data-flipped\] \{ animation: scoreFlip 1\.6s/);
    assert.match(schedule, /\.gameSide\[data-fresh\] \{[^}]*animation: slotWash 1\.6s/);
    assert.match(readCode('components/public/PublicStandings.module.css'), /tr\[data-moved\] > \* \{ animation: rowWash 1\.6s/);
  });
});

describe('RollingNumber (S8): rolls up only; a lower number swaps at once', () => {
  const src = readCode('components/public/RollingNumber.tsx');
  it('a decrease and an unchanged value never start a roll', () => {
    assert.match(src, /if \(next === prevRef\.current\) return;/);
    assert.match(src, /if \(next < prevRef\.current \|\| prefersReducedMotion\(\)\) \{ prevRef\.current = next; setRolling\(false\); return; \}/);
    // The early returns come BEFORE the roll is armed.
    assert.ok(src.indexOf('next < prevRef.current') < src.indexOf('setRolling(true)'));
  });
  it('the settled value is always the one drawn, so a swap is already the new number', () => {
    assert.match(src, /<span className=\{rolling \? styles\.hiddenValue : undefined\}>\{next\}<\/span>/);
  });
});

describe('a changed game rings (and a lower score rings too)', () => {
  it('a corrected, lower score is a change', () => {
    assert.deepEqual(changedScheduleGameIds([game({ homeScore: 5 })], [game({ homeScore: 4 })]), ['g1']);
  });
  it('an unchanged answer rings nothing, and a new game is never a score edit', () => {
    assert.deepEqual(changedScheduleGameIds([game()], [game()]), []);
    assert.deepEqual(changedScheduleGameIds([], [game()]), []);
  });
});

describe('the Final settles on one piece (S5)', () => {
  const rf = true;
  it('a game the visitor watched live that is now final is held; one that was never live is not', () => {
    const live = game({ status: 'scheduled' });
    const over = game({ status: 'completed' });
    assert.deepEqual(justEndedGameIds([live], [over], rf, at('10:20'), at('10:25')), ['g1']);
    // Opening the page on a finished game, or a game that was upcoming, settles nothing.
    assert.deepEqual(justEndedGameIds([over], [over], rf, at('12:00'), at('12:01')), []);
    assert.deepEqual(justEndedGameIds([live], [over], rf, at('08:00'), at('08:01')), []);
    assert.deepEqual(justEndedGameIds([], [over], rf, at('10:20'), at('10:25')), []);
  });
  it('an unofficial score counts as ending when the club asks for finalization; a cancelled game does not', () => {
    const live = game({ status: 'scheduled' });
    // A submitted score is still "live" by the clock until the game's window closes; after it, it reads Unofficial.
    assert.deepEqual(justEndedGameIds([live], [game({ status: 'submitted' })], true, at('10:20'), at('14:00')), ['g1']);
    assert.deepEqual(justEndedGameIds([live], [game({ status: 'cancelled' })], true, at('10:20'), at('14:00')), []);
  });
  it('a game that ended with no score at all is not held (a held card would say Final over No score yet)', () => {
    const live = game({ status: 'scheduled', homeScore: null, awayScore: null });
    assert.deepEqual(justEndedGameIds([live], [game({ status: 'forfeit', homeScore: null, awayScore: null })], rf, at('10:20'), at('10:25')), []);
    assert.deepEqual(justEndedGameIds([live], [game({ status: 'forfeit', homeScore: 1, awayScore: 0 })], rf, at('10:20'), at('10:25')), ['g1']);
  });
  it('a game that ends only because its time window closed rings too (it has no score change to ring it)', () => {
    assert.match(readCode('components/public/PublicSchedule.tsx'), /markFlipped\(\[\.\.\.changed, \.\.\.ended\]\)/);
  });
  it('the held card is the SAME card: still a card, pill says Final, the winner is bold, the green edge is set to fade', () => {
    const view = liveCardView(game({ status: 'completed' }), { away: 'Hawks', home: 'Hounds' }, 'U11', null, null);
    const html = renderToStaticMarkup(createElement(PublicLiveCard, { view, settled: 'final', schedule: { time: '10:00 a.m.', division: 'U11' } }));
    assert.match(html, /data-public-live-card/);
    assert.match(html, /data-settled/);
    assert.match(html, /data-state="final">Final</);
    assert.match(html, /data-result="win"/);
    assert.match(html, /data-result="lose"/);
    // Side order is unchanged (visitor, then home): the card does not reshuffle while it settles.
    assert.ok(html.indexOf('Hawks') < html.indexOf('Hounds'));
  });
  it('a card that is still live carries no settled marker and no result', () => {
    const view = liveCardView(game(), { away: 'Hawks', home: 'Hounds' }, 'U11', null, null);
    const html = renderToStaticMarkup(createElement(PublicLiveCard, { view, schedule: { time: '10:00 a.m.', division: 'U11' } }));
    assert.doesNotMatch(html, /data-settled|data-result/);
    assert.match(html, /data-state="live">Live now</);
  });
  it('a pill settles only when the same pill changes, or a row lands settled — never on a page that opens on a Final', () => {
    const pill = readCode('components/public/SettlingStatusPill.tsx');
    assert.match(pill, /seen === 'live' && ENDED\.has\(state\)/);
    assert.doesNotMatch(pill, /usePublicMarks|setTimeout|useEffect/, 'a latch, not a timer: it costs nothing on the pages full of pills');
    const finalOnLoad = renderToStaticMarkup(createElement(GameStatusPill, { state: 'final' }));
    assert.doesNotMatch(finalOnLoad, /data-settle/);
  });
  it('the Schedule holds the card by keeping it a top-level block while it rings, without a new grouping', () => {
    const src = readCode('components/public/PublicSchedule.tsx');
    assert.match(src, /settling\.has\(g\.id\) && \(state === 'final' \|\| state === 'unofficial'\)/);
    assert.match(src, /const card = state === 'live' \|\| Boolean\(heldAsCard\(g, state\)\);/);
    // The hold is armed BEFORE the new data lands, so the ended game never drops out of its card for a frame.
    assert.ok(src.indexOf('markSettling(ended)') > -1 && src.indexOf('markSettling(ended)') < src.indexOf('setData(next)', src.indexOf('markSettling(ended)') - 400));
  });
});

describe('nothing slides', () => {
  const standings = readCode('components/public/PublicStandings.module.css');
  const schedule = readCode('components/public/PublicSchedule.module.css');
  it('the ▲ / ▼ is out of the flow, in the cell’s top-right corner', () => {
    assert.match(standings, /\.movement \{ position: absolute; top: 0; right: 4px;/);
    assert.doesNotMatch(readCode('components/public/PublicStandings.tsx'), /<span className=\{styles\.teamName\}/);
  });
  it('a standings row has no transform and no transition at all (the wash is an animation of colour)', () => {
    assert.doesNotMatch(standings, /(^|[\s;{])(transform|transition)\s*:/m);
    assert.match(standings, /@keyframes rowWash \{ 0%, 30% \{ background-color: var\(--club-edge-wash\); \} \}/);
  });
  it('the bracket slot wash and name fade never move anything', () => {
    for (const frames of [/@keyframes slotWash \{[^@]*\}\s*\n/, /@keyframes nameIn \{[^@]*\}\s*\n/]) {
      const hit = frames.exec(schedule)?.[0] ?? '';
      assert.ok(hit, 'the keyframes exist');
      assert.doesNotMatch(hit, /transform|translate|rotate|scale/);
    }
  });
});

describe('every motion has a reduced-motion twin that is a still marker', () => {
  // The sheets this stage touches. A motion that MARKS a change must hold a still marker; a roll or a settle just stops.
  const SHEETS = ['components/public/PublicSchedule.module.css', 'components/public/PublicStandings.module.css', 'components/public/RollingNumber.module.css'];
  const STOPS_ONLY = new Set(['.outgoing', '.incoming', '.gameStatus[data-settle]', '.gameSide[data-fresh] .gameName']);
  for (const sheet of SHEETS) {
    it(`${sheet.split('/').pop()}`, () => {
      const css = readCode(sheet);
      const cut = css.indexOf('@media (prefers-reduced-motion');
      assert.ok(cut > 0, 'a reduced-motion block exists');
      const normal = css.slice(0, cut);
      const reduced = css.slice(cut);
      const animated = [...normal.matchAll(/([^{}]+)\{([^{}]*\banimation:\s*(?!none)[^;}]+)/g)]
        .map(m => ({ selector: m[1].trim().replace(/\s+/g, ' ').replace(/^.*\*\/\s*/, ''), body: m[2] }));
      assert.ok(animated.length > 0, 'the scan finds this sheet’s animations');
      // The reduced block's rules by selector (a shared list counts for each of its parts).
      const twins = new Map<string, string>();
      for (const m of reduced.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
        for (const part of m[1].split(',')) twins.set(part.trim().replace(/\s+/g, ' '), m[2]);
      }
      for (const { selector } of animated) {
        for (const part of selector.split(',').map(x => x.trim())) {
          const twin = twins.get(part);
          assert.ok(twin, `${part} has a reduced-motion rule`);
          assert.match(twin, /animation:\s*none/, `${part} stops animating`);
          if (!STOPS_ONLY.has(part)) assert.match(twin, /(box-shadow|outline-color|background-color):/, `${part} leaves a still marker`);
        }
      }
    });
  }
  it('the marker is held 3 s by the one hook, and every ringing surface uses it', () => {
    assert.match(readCode('lib/hooks/usePublicMarks.ts'), /markMs\(RING_MS\)/);
    assert.match(readCode('lib/public-motion.ts'), /prefersReducedMotion\(\) \? STEADY_MS : ms/);
    for (const f of ['components/public/PublicSchedule.tsx', 'components/public/ClubGamesPart.tsx', 'components/bracket/PublicBracket.tsx']) {
      assert.match(readCode(f), /usePublicMarks/, f);
    }
    assert.match(readCode('components/public/PublicStandings.tsx'), /markMs\(ARROW_MS\)/);
  });
});

describe('the wash is one declared role', () => {
  it('is built on the card colour in the fixed club palette, not a hex, and nothing else redeclares it', () => {
    const frame = readSource('components/public/ClubFrame.module.css');
    assert.match(frame, /--club-edge-wash: color-mix\(in srgb, var\(--club-edge\) 15%, var\(--club-card\)\);/);
    assert.equal((frame.match(/--club-edge-wash:/g) ?? []).length, 1);
    for (const sheet of ['PublicSchedule', 'PublicStandings']) {
      assert.doesNotMatch(readCode(`components/public/${sheet}.module.css`), /--club-edge-wash:/);
    }
  });
  it('the club home’s own sheet still names no club edge or fill (its ring is the Schedule sheet’s class)', () => {
    assert.doesNotMatch(readCode('components/public/ClubGamesPart.module.css'), /--club-edge|--club-fill/);
    assert.match(readCode('components/public/ClubGamesPart.tsx'), /className=\{scheduleStyles\.ringRow\}/);
  });
});
