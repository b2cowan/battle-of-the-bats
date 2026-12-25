import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { discoverQuery, knownDiscoverView, readDiscoverView, sameDiscoverView, DISCOVER_SHOWS } from '../../lib/discover-view.ts';
import { buildScoresView, firstDays, gameRowState, SCORES_HEADINGS, type ScoresGameRow } from '../../lib/scores-view.ts';
import { placeLine } from '../../lib/venue-label.ts';
import { tileColor } from '../../lib/team-color.ts';
import { NO_SCORE_YET } from '../../lib/game-status.ts';
import { filesUnder, readCode, readSource } from './_source-code.ts';

/**
 * One app C3, Session C3-B: Home, Discover and Scores as rows you tap (owner rulings 1, 2 and 6 of 2026-12-23; the four asks
 * of 2026-12-25: the picks live in the address, a Scores row opens the game's page, later games under "Coming up", a computer
 * keeps its layout with the words corrected). On screen, the layout sweep's `one-control-row` rule holds the control line.
 */
const read = (q: string) => readDiscoverView(new URLSearchParams(q));
const REST = { show: 'current', sport: '', region: '' } as const;

describe('Discover\'s picks live in the address', () => {
  it('reads what it can mean, and rests on the rest', () => {
    assert.deepEqual(read(''), REST);
    assert.deepEqual(read('show=completed&sport=softball&region=on'), { show: 'completed', sport: 'softball', region: 'ON' });
    assert.deepEqual(read('show=live&sport=%3Cb%3E&region=ZZ'), REST);
  });

  it('writes only what is off its rest, and keeps the address\'s other words', () => {
    assert.equal(discoverQuery(REST), '');
    assert.equal(discoverQuery({ show: 'all', sport: 'softball', region: 'ON' }), '?show=all&sport=softball&region=ON');
    assert.equal(discoverQuery(REST, '?utm_source=x&show=all&sport=softball'), '?utm_source=x');
    for (const { id } of DISCOVER_SHOWS) assert.equal(read(discoverQuery({ ...REST, show: id })).show, id);
  });

  it('a sport or region nothing is listed under any more is dropped', () => {
    const facets = { sports: [{ id: 'softball' }], provinces: [{ code: 'ON' }] };
    assert.deepEqual(knownDiscoverView({ show: 'all', sport: 'hockey', region: 'BC' }, facets), { show: 'all', sport: '', region: '' });
    assert.ok(sameDiscoverView(knownDiscoverView({ show: 'all', sport: 'softball', region: 'ON' }, facets), { show: 'all', sport: 'softball', region: 'ON' }));
  });

  it('the address is never written while a sheet stands on it', () => {
    const src = readCode('app/(consumer)/discover/DiscoverClient.tsx');
    assert.match(src, /waiting = openBackSteps\(\) > 0 \|\| stepOf\(window\.history\.state\) !== null;\s*if \(waiting\) return;/);
    assert.match(src, /if \(waiting\) timer = setTimeout\(write, 0\)/);
  });
});

const game = (over: Partial<ScoresGameRow>): ScoresGameRow => ({
  key: `k${over.dayOffset}${over.sortMs ?? 0}`, gameId: 'g', teamId: 't', teamName: 'Badgers', opponentName: 'Otters', matchup: 'vs Otters',
  orgSlug: 'o', tournamentSlug: 's', tournamentName: 'Cup', href: '/o/s/schedule/g', state: 'upcoming', live: false, myScore: null, oppScore: null,
  date: `2026-12-${25 + (over.dayOffset ?? 0)}`, dayOffset: 0, dayLabel: '', timeLabel: '6:00 a.m.', location: null, reason: 'following', sortMs: 0, ...over,
});

describe('Scores\' headings tell the truth', () => {
  it('a game over today is under Today, a later one under Coming up, a past one under Earlier, a live one first', () => {
    const v = buildScoresView([
      game({ dayOffset: 0, state: 'noScore', sortMs: 1 }), game({ dayOffset: 2 }), game({ dayOffset: 1 }), game({ dayOffset: -1, state: 'final' }),
      game({ dayOffset: -3, state: 'final' }), game({ dayOffset: 0, state: 'live', live: true, sortMs: 2 }),
    ]);
    assert.deepEqual([v.live.length, v.today.length], [1, 1]);
    assert.deepEqual(v.upcoming.map(g => g.dayOffset), [1, 2]);
    assert.deepEqual(v.past.map(g => g.dayOffset), [-1, -3]);
    assert.deepEqual(Object.values(SCORES_HEADINGS), ['Live now', 'Today', 'Coming up', 'Earlier']);
  });

  it('a heading always stands over a game: with none inside the window, the nearest day shows', () => {
    const days = buildScoresView([game({ dayOffset: 9 }), game({ dayOffset: 20 }), game({ dayOffset: -12, state: 'final' })]);
    assert.deepEqual(firstDays(days.upcoming, 3).map(g => g.dayOffset), [9]);
    assert.deepEqual(firstDays(days.past, 7).map(g => g.dayOffset), [-12]);
    assert.deepEqual(firstDays(buildScoresView([game({ dayOffset: 1 }), game({ dayOffset: 9 })]).upcoming, 3).map(g => g.dayOffset), [1]);
  });

  it('a row says its state as Schedule does', () => {
    const say = (state: ScoresGameRow['state'], myScore: number | null = null, oppScore: number | null = null) => gameRowState({ state, myScore, oppScore });
    assert.deepEqual(say('upcoming'), { words: null, kind: null });
    assert.deepEqual(say('noScore'), { words: NO_SCORE_YET, kind: 'noScore' });
    assert.deepEqual(say('live', 4, 2), { words: 'Live 4–2', kind: 'live' });
    assert.deepEqual(say('final', 4, 2), { words: 'Win 4–2', kind: 'result' });
    assert.deepEqual(say('unofficial', 2, 4), { words: 'Loss 2–4', kind: 'result', note: 'Unofficial' });
    assert.deepEqual(say('final'), { words: 'Final', kind: 'result' });
  });

  it('a place reads without a long dash or a dot', () => {
    assert.equal(placeLine('Bronte Park — Field 1'), 'Bronte Park, Field 1');
    assert.equal(placeLine('Bronte Park \u00b7 Field 1'), 'Bronte Park, Field 1');
    assert.equal(placeLine(null), null);
  });

  it('the old headings are gone', () => {
    const src = readCode('components/consumer/ScoresClient.tsx');
    assert.doesNotMatch(src, /My Events|My Games|Next up|Recent results/);
    assert.match(src, /<h2 className=\{styles\.kicker\}>Your events<\/h2>/);
  });
});

describe('phone width: one line of controls, then rows', () => {
  const css = readSource('app/(consumer)/discover/page.module.css');
  const discover = readCode('app/(consumer)/discover/DiscoverClient.tsx');
  const scores = readCode('components/consumer/ScoresClient.tsx');

  it('Discover: the heading, pills, selects, grid switch and cards are a computer\'s; the rows are the shared frame', () => {
    assert.match(css, /@media \(max-width: 900px\) \{\s*\.deskOnly \{ display: none; \}\s*\.phoneRows \{ display: block; \}/);
    assert.match(css, /\.phoneControls,\s*\.phoneRows \{ display: none; \}/);
    for (const part of ['browseHeading', 'browseControls', 'bodyMeta', 'loadMoreWrap']) assert.match(discover, new RegExp(`styles\\.${part}\\} \\$\\{styles\\.deskOnly\\}`), part);
    assert.match(discover, /placeholder="Find a tournament, team or club"/);
  });

  it('the pills and their choices keep a finger\'s 44px to 900, where the phone layout ends', () => {
    assert.match(readSource('components/shared/FilterPill.module.css'),
      /@media \(max-width: 900px\) \{\s*:global\(\[data-app-floor\]\) \.multiSelectSummary,\s*:global\(\[data-app-floor\]\) \.multiSelectOption \{ min-height: 44px; \}/);
    assert.match(discover, /data-app-floor=""/);
  });

  it('a Scores row in another month stands under that month\'s name, for the row says only the day', () => {
    assert.match(scores, /month !== \(rows\[i - 1\]\?\.date \?\? today\)\.slice\(0, 7\) && <CoachRowBand>\{monthWords\(month\)\}/);
  });

  it('Scores: one switch, two halves; the line under the title is a computer\'s', () => {
    const sheet = readSource('components/consumer/ScoresClient.module.css');
    assert.match(sheet, /\.filterRow \{ display: grid; grid-template-columns: 1fr 1fr; gap: 0;/);
    assert.match(sheet, /\.subtitle \{ display: none; \}/);
    assert.match(scores, /aria-pressed=\{!liveOnly\}/);
    assert.match(scores, /aria-pressed=\{liveOnly\}/);
  });

  it('both mark the line the sweep measures', () => {
    assert.match(discover, /className=\{styles\.phoneControls\} data-control-row=""/);
    assert.match(scores, /className=\{styles\.filterRow\}[^>]*data-control-row=""/);
    assert.match(readSource('scripts/check-layout-invariants.mjs'), /if \(wanted\('one-control-row'\) && window\.innerWidth <= 900\) \{/);
  });

  it('one dated row and one "show more" line, shared with Schedule', () => {
    for (const f of ['ScheduleClient', 'ScoresClient']) assert.match(readCode(`components/consumer/${f}.tsx`), /<DatedRow[\s\S]*<MoreRow|<MoreRow[\s\S]*<DatedRow/, f);
  });
});

describe('a picture tile\'s white initials read on every colour', () => {
  it('4.5 to 1 or better for every hue a name can give', () => {
    const channel = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    for (let i = 0; i < 800; i++) {
      const [h, s, l] = tileColor(`Team ${i}`).match(/\d+/g)!.map(Number);
      const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
      const f = (n: number) => { const k = (n + h / 30) % 12; return channel(l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
      const contrast = 1.05 / (0.2126 * f(0) + 0.7152 * f(8) + 0.0722 * f(4) + 0.05);
      assert.ok(contrast >= 4.5, `hue ${h}: ${contrast.toFixed(2)}`);
    }
  });

  it('the app\'s own pages fill a tile with it', () => {
    for (const file of [...filesUnder('app/(consumer)/discover', '.tsx'), ...filesUnder('components/consumer', '.tsx')]) assert.doesNotMatch(readCode(file), /\bteamColor\(/, file);
  });
});

describe('no tappable card or row holds a link-looking line (ruling 1)', () => {
  /** The words inside a card, row or tile that is itself a link, where they read as a second door: "View …", "Open →". */
  const linesIn = (src: string): string[] =>
    [...src.matchAll(/<Link\b[^>]*className=\{[^}]*(?:[cC]ard|[rR]ow|[tT]ile)\b[^}]*\}[^>]*>([\s\S]*?)<\/Link>/g)]
      .map(m => m[1].match(/>\s*((?:View|Open|See|Go to|Browse) [^<{]*?|[^<{]*[→›][^<{]*?)\s*</)?.[1].trim())
      .filter((line): line is string => !!line);

  /** A lapsed workspace's card: "Reactivate" is the only word for what a tap does, and it is not drawn in the store app. */
  const KEPT = ['components/consumer/HomePersonalization.tsx: Reactivate →'];

  it('the app\'s own pages', () => {
    const files = [...filesUnder('app/(consumer)', '.tsx'), ...filesUnder('components/consumer', '.tsx')];
    assert.ok(files.length > 20, `found ${files.length}`);
    assert.deepEqual(files.flatMap(file => linesIn(readCode(file)).map(line => `${file}: ${line}`)), KEPT,
      'the whole card opens it: say what it is, not "View …"');
  });

  it('it would catch the line Discover used to draw', () => {
    assert.deepEqual(linesIn('<Link href={x} className={styles.card}><p>Cup</p><div><span>View tournament</span></div></Link>'), ['View tournament']);
  });
});
