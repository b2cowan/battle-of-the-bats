import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { planFingerprint, planGames, type GameTimeSlot } from '../../lib/league-game-generator.ts';
import {
  buildLeagueScheduleHealth, LEAGUE_HEALTH_WEIGHTS, leagueIssueWords, unevenShares, type LeagueHealthGame,
} from '../../lib/league-schedule-health.ts';
import { leagueDivisionFacts } from '../../lib/league-team-facts.ts';
import { draftCardLines, draftHealthGames, draftRules, rankDrafts, seasonAfter } from '../../lib/league-generate-drafts.ts';
import { summaryOf, type DraftGame } from '../../lib/league-game-generator.ts';
import { DEFAULT_LEAGUE_HEALTH_RULES } from '../../lib/league-schedule-health.ts';

/**
 * SCHEDULING, END TO END, STAGE 3 — the drafts and the doors around them (asks S3·1, S3·3, S3·6, S3·9 of 2026-11-27).
 */
const code = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

let n = 0;
function slot(day: string, start: string, end: string, place: string): GameTimeSlot {
  const wd = ((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7) + 1;
  return {
    id: `s${String(++n).padStart(3, '0')}`, day, weekday: wd, start, end,
    startsAt: new Date(`${day}T${start}:00-04:00`).toISOString(), endsAt: new Date(`${day}T${end}:00-04:00`).toISOString(),
    place, placeKey: `v1|${place}`, venueId: 'v1', facilityId: place,
  };
}
const tuesdays = () => {
  const out: GameTimeSlot[] = [];
  for (let d = Date.UTC(2027, 5, 1); d <= Date.UTC(2027, 7, 24); d += 7 * 86_400_000) {
    const day = new Date(d).toISOString().slice(0, 10);
    out.push(slot(day, '18:00', '19:30', 'Diamond 1'), slot(day, '18:00', '19:30', 'Diamond 2'), slot(day, '19:30', '21:00', 'Diamond 1'));
  }
  return out;
};
const six = ['Cubs', 'Jays', 'Mets', 'Rays', 'Reds', 'Twins'].map((name, i) => ({ id: `t${i}`, name }));
const healthTeams = six.map(t => ({ ...t, divisionId: 'U12' }));
const teamName = (id: string) => six.find(t => t.id === id)?.name ?? id;
const toDraft = (slots: GameTimeSlot[], seed: number) => {
  const plan = planGames({ gamesEach: 13, firstWeek: null, weekLimit: 1, slots, teams: six, seed });
  const at = new Map(slots.map(s => [s.id, s]));
  const games: DraftGame[] = plan.games.map(g => {
    const s = at.get(g.slotId)!;
    return { slotId: g.slotId, homeTeamId: g.homeTeamId, awayTeamId: g.awayTeamId, scheduledAt: g.scheduledAt, endsAt: g.endsAt, place: s.place, venueId: s.venueId, facilityId: s.facilityId };
  });
  return { plan, games };
};

describe('Schedule health counts start times and places shared out (S3·1)', () => {
  it('the weights still add up to 100', () => {
    assert.equal(Object.values(LEAGUE_HEALTH_WEIGHTS).reduce((a, b) => a + b, 0), 100);
  });

  it('a team that never plays on Diamond 2 is named, and the score falls', () => {
    // The drawing's tab 3 table, on one Tuesday a game: Cubs always on Diamond 1, Rays most on Diamond 2.
    const games: LeagueHealthGame[] = [];
    const pairs: [string, string, string][] = [];
    for (let w = 0; w < 10; w++) {
      pairs.push(['t0', 't1', 'D1'], ['t3', 't4', w < 6 ? 'D2' : 'D1'], ['t2', 't5', w < 6 ? 'D1' : 'D2']);
    }
    pairs.forEach(([h, a, f], i) => {
      const day = new Date(Date.UTC(2027, 5, 1 + 7 * Math.floor(i / 3))).toISOString().slice(0, 10);
      games.push({ id: `g${i}`, divisionId: 'U12', homeTeamId: h, awayTeamId: a, scheduledAt: new Date(`${day}T18:00:00-04:00`).toISOString(), endsAt: new Date(`${day}T19:30:00-04:00`).toISOString(), status: 'scheduled', venueId: 'v1', facilityId: f, location: null });
    });
    const shares = unevenShares(games, six.map(t => t.id), g => `${g.facilityId}`);
    assert.ok(shares.length > 0);
    const h = buildLeagueScheduleHealth({ games, practices: [], teams: healthTeams });
    const issue = h.issues.find(i => i.kind === 'places_uneven');
    assert.ok(issue, 'places named');
    assert.ok(h.breakdown.places < LEAGUE_HEALTH_WEIGHTS.places);
    const said = leagueIssueWords(issue!, { team: teamName, label: () => '', place: (_v, f) => (f === 'D2' ? 'Diamond 2' : 'Diamond 1'), division: () => 'U12' });
    assert.match(said.text, /^Games not shared evenly on Diamond (1|2): /);
    assert.equal(said.door, 'none', 'By team has no places column (S3·2)');
  });

  it('one place and one start time have nothing to share', () => {
    const games: LeagueHealthGame[] = [0, 1, 2].map(i => ({ id: `g${i}`, divisionId: 'U12', homeTeamId: 't0', awayTeamId: 't1', scheduledAt: `2027-06-0${i + 1}T22:00:00.000Z`, endsAt: `2027-06-0${i + 1}T23:30:00.000Z`, status: 'scheduled', venueId: 'v1', facilityId: 'D1', location: null }));
    assert.deepEqual(unevenShares(games, ['t0', 't1'], g => `${g.facilityId}`), []);
  });
});

describe('the drafts (S3·1)', () => {
  it('ranks by score, one per arrangement, and among equal scores a new opening game first', () => {
    const order = rankDrafts([
      { seed: 0, fingerprint: 'a', score: 100, opening: 'x' },
      { seed: 1, fingerprint: 'a', score: 100, opening: 'x' },
      { seed: 2, fingerprint: 'b', score: 100, opening: 'x' },
      { seed: 3, fingerprint: 'c', score: 100, opening: 'y' },
      { seed: 4, fingerprint: 'd', score: 96, opening: 'z' },
    ]);
    assert.deepEqual(order.map(t => t.seed), [0, 3, 2, 4]);
  });

  it('the drawn U12\'s card says what the drawing\'s does', () => {
    const slots = tuesdays();
    const { plan, games } = toDraft(slots, 0);
    const rules = draftRules(DEFAULT_LEAGUE_HEALTH_RULES, 'U12', 13);
    const hg = draftHealthGames('U12', games);
    const health = buildLeagueScheduleHealth({ games: hg, practices: [], teams: healthTeams, rules });
    assert.equal(health.score, 100);
    const facts = leagueDivisionFacts({ games: hg, practices: [], health, nowMs: Date.parse('2027-05-01') })[0];
    const lines = draftCardLines({ divisionId: 'U12', games, health, facts, plan: summaryOf(plan), team: teamName, place: () => '', ownLine: true });
    assert.deepEqual(lines.slice(0, 5).map(l => [l.text, l.tone]), [
      ['Every team plays 13 games, one a week', 'good'],
      ['6 or 7 games at home', 'good'],
      ['4 or 5 games each at 7:30 p.m.', 'good'],
      ['4 or 5 games each on Diamond 2', 'good'],
      ['Every team meets every other team 2 or 3 times', 'good'],
    ]);
    assert.equal(lines[5].tone, 'own');
    assert.match(lines[5].text, /^Opens with \w+ vs \w+$/);
  });

  it('the rest is scored as the whole season after it: a moved game takes its new slot', () => {
    const existing: LeagueHealthGame[] = [{ id: 'g1', divisionId: 'U12', homeTeamId: 't0', awayTeamId: 't1', scheduledAt: null, endsAt: null, status: 'postponed', venueId: null, facilityId: null, location: null }];
    const after = seasonAfter('U12', existing, [{ slotId: 's', gameId: 'g1', homeTeamId: 't0', awayTeamId: 't1', scheduledAt: '2027-08-28T14:00:00.000Z', endsAt: '2027-08-28T15:30:00.000Z', place: 'Diamond 1', venueId: 'v1', facilityId: 'D1' }]);
    assert.equal(after.length, 1);
    assert.equal(after[0].status, 'scheduled');
    assert.equal(after[0].scheduledAt, '2027-08-28T14:00:00.000Z');
  });
});

describe('the save writes the draft chosen (S3·9)', () => {
  it('the chosen draft made again on the same time is the same; on time that changed, it is not', () => {
    const slots = tuesdays();
    const shown = planFingerprint(toDraft(slots, 7).plan.games);
    assert.equal(planFingerprint(toDraft(slots, 7).plan.games), shown);
    // The club takes back Tue, Aug 24: 36 slots hold 12 each, so 13 no longer fits at all — back to step 2.
    assert.notEqual(planGames({ gamesEach: 13, firstWeek: null, weekLimit: 1, slots: slots.slice(0, 36), teams: six, seed: 7 }).block, null);
    // A slot moved under the same id: the same seed is another draft.
    const moved = slots.map((s, i) => (i === 0 ? { ...s, startsAt: new Date('2027-06-01T18:30:00-04:00').toISOString() } : s));
    assert.notEqual(planFingerprint(toDraft(moved, 7).plan.games), shown);
  });

  it('the server makes the draft again and refuses before it writes, and the save makes games each the plan (S3·3)', () => {
    const server = code('lib/league-generate-server.ts');
    const save = server.slice(server.indexOf('export async function saveDraft'), server.indexOf('export async function startDivisionOver'));
    assert.ok(save.indexOf("refusal: 'changed'") < save.indexOf("rpc('league_games_generate_save'"), 'refused before the write');
    assert.match(save, /update\(\{ games_per_team: p\.choice\.gamesEach \}\)/);
    const window = code('components/admin/kit/club/league/schedule/GenerateGamesWindow.tsx');
    assert.match(window, /data\?\.code === 'changed' \|\| data\?\.code === 'blocked'\) \{ void makeDrafts\(0, true\); return; \}/, 'the window makes the drafts again');
  });
});

describe('Start over (S3·6)', () => {
  it('is refused once the division is published, in the division\'s locked write', () => {
    const sql = code('supabase/migrations/561_a_division_starts_over_and_generates_the_rest.sql');
    const fn = sql.slice(sql.indexOf('FUNCTION public.league_division_start_over'), sql.indexOf('FUNCTION public.league_games_rest_save'));
    assert.match(fn, /pg_advisory_xact_lock\(hashtextextended\('league_schedule:' \|\| p_division::text, 0\)\)/);
    assert.ok(fn.indexOf("'published'") < fn.indexOf('DELETE FROM league_games'), 'checks before it deletes');
    assert.doesNotMatch(fn, /league_practices|league_slot_uses|league_teams/, 'never its practices, teams or game time');
    const route = code('app/api/admin/house-league/seasons/[seasonId]/schedule/generate/route.ts');
    assert.match(route, /if \('refusal' in done\) return NextResponse\.json\(\{ code: 'published'/);
  });

  it('is in Tools only for a draft division with games; Generate the rest only with open slots and games to play', () => {
    const page = code('app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx');
    assert.match(page, /const canStartOver = clubTime && canManage && scheduleRead === 'ok' && !!selectedDiv && divGames\.length > 0 && !divPublishing;/);
    // A division whose every game is cancelled has no facts, and is offered it too (/review 2026-11-28).
    // S5·5 (Stage 5, owner 2026-11-29): a failed read of the slots keeps it in Tools; its window reads them and says why.
    assert.match(page, /divGames\.length > 0 && \(slotsFailed \|\| divOpenSlots\.length > 0\)\s+&& \(!divFacts \|\| divFacts\.teams\.some\(t => t\.off\.games \|\| t\.postponed > 0\)\)/);
  });
});
