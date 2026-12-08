// Club Website Stage 8, Session 8B: the guards for the coach's "How did you finish?", the one reminder, To approve, the changed
// notice and Import past years (build prompt Session 8B "Guards"). The pure rules are held by value; the server's doors by their
// source, so a later edit can't quietly undo what was ruled.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { filesUnder, readCode, readSource } from './_source-code.ts';
import { reminderDue, readReportAnswer, REMINDER_AFTER_DAYS, REMINDER_WINDOW_DAYS } from '../../lib/trophy-report-rules.ts';
import { closedCard, finishReminder, sentTo, TROPHY_REPORT_WORDS } from '../../lib/trophy-report-words.ts';
import {
  finishFor, firstPlaces, isCrowned, leagueStandingOf, tournamentStanding, type Picture,
} from '../../lib/club-trophy-offer-rules.ts';
import { applyFix, isReady, readImport, readImportDate, readImportFinish, readImportLevel } from '../../lib/club-trophies-import.ts';
import { importNameRow } from '../../lib/club-trophies-words.ts';
import type { Division, Game } from '../../lib/types.ts';

/** One function's body, to the next top-level declaration (exported or not). */
function functionBody(code: string, name: string): string {
  const start = code.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`function ${name} is gone — the guard reads it`);
  const rest = code.slice(start);
  const end = rest.slice(1).search(/\n(?:export |async function |function |const |type )/);
  return end > 0 ? rest.slice(0, end + 1) : rest;
}

const REPORTS = readCode('lib/club-trophy-reports.ts');
const OFFERS = readCode('lib/club-trophy-offers.ts');
const DESK = readCode('lib/club-trophies-desk.ts');
const MIG = readSource('supabase/migrations/612_a_coach_can_say_how_the_team_finished.sql');
const FINISH_ROUTE = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/finish/route.ts');
const rel = (f: string) => f.replace(/\\/g, '/');

describe('who is asked: a club team’s own staff, never a standalone team, never another team (T8)', () => {
  it('every door refuses a team workspace', () => {
    for (const fn of ['coachTrophyQuestions', 'answerTrophyQuestion', 'readClubReports', 'remindCoaches']) {
      assert.match(functionBody(REPORTS, fn), /isTeamWorkspaceOrg\(/, fn);
    }
  });
  it('the question is read for this team only, on its live season only', () => {
    const body = functionBody(REPORTS, 'coachTrophyQuestions');
    assert.match(body, /p\.team\.orgId !== p\.org\.id/);
    assert.match(body, /isLiveSeasonStatus\(p\.programYear\.status\)/);
    assert.match(body, /\.eq\('team_id', p\.team\.id\)/);
    assert.match(body, /\.eq\('event_type', 'external_tournament'\)/);
  });
  it('an answer is taken for this team’s own outside tournament only, through the live-season door', () => {
    const body = functionBody(REPORTS, 'answerTrophyQuestion');
    assert.match(body, /\.eq\('team_id', p\.teamId\)/);
    assert.match(body, /\.eq\('org_id', p\.org\.id\)/);
    assert.match(FINISH_ROUTE, /resolveLiveCoachTeamContext\(/);
    assert.match(FINISH_ROUTE, /withObservability\(/);
  });
  it('the reminder reaches the team’s current staff by name, never the whole club (an empty list would)', () => {
    const body = functionBody(REPORTS, 'remindStaff');
    assert.match(body, /listActiveStaffUserIds\(/);
    assert.match(body, /if \(userIds\.length === 0\) return/);
    assert.match(body, /userIds,/);
  });
});

describe('exactly one reminder (T9; owner 2026-12-07: this season, no backlog)', () => {
  it('is due two to fourteen days after the last day, and not outside that', () => {
    assert.equal(REMINDER_AFTER_DAYS, 2);
    assert.equal(REMINDER_WINDOW_DAYS, 14);
    assert.equal(reminderDue('2026-06-10', '2026-06-11'), false);
    assert.equal(reminderDue('2026-06-10', '2026-06-12'), true);
    assert.equal(reminderDue('2026-06-10', '2026-06-24'), true);
    assert.equal(reminderDue('2026-06-10', '2026-06-25'), false);
    assert.equal(reminderDue('2025-06-10', '2026-06-12'), false, 'an old tournament sends nothing the day this ships');
  });
  it('is stamped before it is sent, and only by the request that wins the stamp', () => {
    const body = functionBody(REPORTS, 'coachTrophyQuestions');
    const stamp = body.indexOf(".update({ reminded_at:");
    const send = body.indexOf('remindStaff(');
    assert.ok(stamp > 0 && send > stamp, 'the stamp comes first');
    assert.match(body, /\.is\('reminded_at', null\)\.is\('answer', null\)\.is\('closed_how', null\)\.select\('event_id'\)/);
    assert.match(body, /if \(\(stamped \?\? \[\]\)\.length > 0\) await remindStaff\(/);
  });
  it('nothing schedules it: no job, no cron, no email (bell only, owner 2026-12-07)', () => {
    assert.doesNotMatch(REPORTS, /cron|sendEmail|sendMail|resend/i);
    const labels = readCode('lib/notification-labels.ts');
    const push = labels.slice(labels.indexOf('PUSH_DEFAULT_ON_EVENTS'));
    assert.doesNotMatch(push.slice(0, push.indexOf(']')), /trophy_finish_asked/);
  });
  it('the club’s "Remind the coaches" is at most once a day, held by the database', () => {
    const body = functionBody(REPORTS, 'remindCoaches');
    assert.match(body, /\.or\(`club_reminded_at\.is\.null,club_reminded_at\.lt\.\$\{dayAgo\}`\)/);
  });
  it('the reminder’s words carry no plan, price, upgrade or link', () => {
    const r = finishReminder('U13 AA Bats', 'Summer Classic');
    for (const s of [r.title, r.body]) assert.doesNotMatch(s, /plan|price|\$|upgrade|premium|http/i, s);
    assert.equal(r.title, 'How did you finish?');
  });
});

describe('the coach’s answer (T8, /legal MUSTs)', () => {
  it('takes one of five; another finish needs its words and only it keeps them', () => {
    assert.deepEqual(readReportAnswer({ answer: 'champions', finishText: 'x' }), { ok: true, answer: 'champions', finishText: null });
    assert.deepEqual(readReportAnswer({ answer: 'other' }), { ok: false, code: 'missing', field: 'finishText' });
    assert.deepEqual(readReportAnswer({ answer: 'other', finishText: '  Semi-finalist ' }), { ok: true, answer: 'other', finishText: 'Semi-finalist' });
    assert.deepEqual(readReportAnswer({ answer: 'mvp' }), { ok: false, code: 'missing', field: 'answer' });
  });
  it('says nothing shows publicly until the club says yes (legal’s fixed line)', () => {
    assert.equal(sentTo('Milton Bats'), 'Sent to Milton Bats for approval; nothing shows publicly until the club says yes.');
    assert.equal(TROPHY_REPORT_WORDS.question, 'How did you finish?');
  });
});

describe('once closed, the coach reads what the club’s trophy case says (owner 2026-12-07; mig 614)', () => {
  const sent = { club: 'Milton Bats', answer: 'champions' as const, finishText: null };
  it('shows the club’s finish, not what the coach sent', () => {
    assert.deepEqual(closedCard({ ...sent, placed: { finish: 'second', finishText: null } }), { head: 'Second', line: 'Milton Bats added it to its trophy case.' });
    assert.deepEqual(closedCard({ ...sent, answer: null, placed: { finish: 'other', finishText: 'Semi-finalist' } }), { head: 'Semi-finalist', line: 'Milton Bats added it to its trophy case.' });
  });
  it('never claims a trophy that is not there', () => {
    assert.deepEqual(closedCard({ ...sent, placed: null }), { head: 'Champions, sent to the club.', line: 'Milton Bats has seen your answer.' });
    assert.equal(closedCard({ ...sent, answer: null, placed: null }), null);
  });
  it('the card’s finish comes from the trophy case, and a failed read hides only the closed cards', () => {
    const read = functionBody(REPORTS, 'coachTrophyQuestions');
    assert.match(read, /trophyPlacingsByEvent\(p\.org\.id, closedIds\)/);
    assert.match(read, /placed: placings\?\.get\(e\.id\) \?\? null/);
    assert.match(read, /const shown = placings \? ended : ended\.filter/);
  });
  it('"Add it yourself" keeps its tournament only for that tournament’s own team, and the database allows it', () => {
    const save = functionBody(DESK, 'saveTrophy');
    assert.match(save, /const own = waiting && \(team\.repTeamId === waiting\.team_id \|\|/);
    assert.match(save, /: own \? \{ id: own\.id, how: 'added_by_club' as const \} : null/);
    assert.match(save, /\{ source: 'typed', source_event_id: own\?\.id \?\? null \}/);
    assert.match(readSource('supabase/migrations/614_a_club_added_trophy_keeps_its_tournament.sql'),
      /source = 'typed'\s+AND num_nonnulls\(source_tournament_id, source_division_id, source_league_division_id\) = 0/);
  });
});

describe('a report or an offer is never a trophy, a count or a public read until the club adds it (MUST 12)', () => {
  const code = [...filesUnder('app', '.ts'), ...filesUnder('app', '.tsx'), ...filesUnder('lib', '.ts'), ...filesUnder('components', '.tsx')];
  it('only the reports module and the desk touch the new tables', () => {
    const touching = (t: string) => code.filter(f => readCode(f).includes(`'${t}'`)).map(rel).sort();
    // The desk reads it once more: the coach who sent a report, for "Added by" on the row it became.
    assert.deepEqual(touching('club_trophy_reports'), ['lib/club-trophies-desk.ts', 'lib/club-trophy-reports.ts']);
    assert.deepEqual(touching('club_trophy_offer_skips'), ['lib/club-trophies-desk.ts']);
  });
  it('the server modules are used only by the desk, the trophy route and the coach’s event routes', () => {
    const allowed = new Set([
      'lib/club-trophies-desk.ts', 'app/api/admin/trophy-case/route.ts',
      'app/api/coaches/[orgSlug]/teams/[teamId]/events/route.ts', 'app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/finish/route.ts',
    ]);
    for (const f of code) {
      const src = readCode(f);
      const value = /import (?!type )[^;]*from '(?:@\/lib\/|\.\/)(?:club-trophy-reports|club-trophy-offers)'/.test(src);
      if (value) assert.ok(allowed.has(rel(f)), `${rel(f)} reads reports or offers`);
    }
  });
  it('no public page names them', () => {
    for (const f of [...filesUnder('app', '.tsx'), ...filesUnder('app', '.ts')]) {
      const r = rel(f);
      if (r.includes('/admin/') || r.startsWith('app/api/admin/') || r.includes('/coaches/')) continue;
      assert.doesNotMatch(readCode(f), /club-trophy-reports|club-trophy-offers|club_trophy_reports|club_trophy_offer_skips/, r);
    }
  });
  it('the offers module only reads: it never writes a trophy', () => {
    assert.doesNotMatch(OFFERS, /\.(insert|update|upsert|delete)\(/);
  });
});

// ── The product's own results ─────────────────────────────────────────────────────────────────────────────────

const div = (id: string, published = true) => ({ id, name: id, scheduleVisibility: published ? 'published' : 'unpublished' } as Division);
const final = (divisionId: string, home: string, away: string, hs: number, as: number, status = 'completed') => ({
  isPlayoff: true, divisionId, bracketCode: 'FIN', bracketId: null, bracketLabel: null,
  homeTeamId: home, awayTeamId: away, homeScore: hs, awayScore: as, status,
}) as unknown as Game;
/** The publish gate's answer, as lib/public-games.ts publishedDivisionIds gives it (the server hands it in). */
const picture = (games: Game[], divisions: Division[]): Picture => {
  const published = new Set(divisions.filter(d => d.scheduleVisibility === 'published').map(d => d.id));
  return { games, divisions, published, crowned: isCrowned(games, divisions, published) };
};

describe('our own tournament: a champion only once the public sees one (findings 2, 3; MUST 16)', () => {
  it('the winner is champions, the loser second, anyone else none', () => {
    const p = picture([final('d1', 'ours', 'them', 4, 2)], [div('d1')]);
    assert.equal(p.crowned, true);
    assert.equal(tournamentStanding(p, 'd1', 'ours'), 'champions');
    assert.equal(tournamentStanding(p, 'd1', 'them'), 'second');
    assert.equal(tournamentStanding(p, 'd1', 'other'), 'none');
  });
  it('a tied final crowns no one', () => {
    const p = picture([final('d1', 'ours', 'them', 3, 3)], [div('d1')]);
    assert.equal(tournamentStanding(p, 'd1', 'ours'), 'none');
    assert.equal(tournamentStanding(p, 'd1', 'them'), 'none');
  });
  it('a division held back holds every champion, even one in a published division', () => {
    const p = picture([final('d1', 'ours', 'them', 4, 2), final('d2', 'x', 'y', 1, 0)], [div('d1'), div('d2', false)]);
    assert.equal(p.crowned, false);
    assert.equal(tournamentStanding(p, 'd1', 'ours'), 'none');
  });
  it('which divisions the public sees comes from the one publish gate, not a second copy', () => {
    assert.match(functionBody(OFFERS, 'tournamentPicture'), /const published = publishedDivisionIds\(divisions\);/);
    assert.doesNotMatch(readCode('lib/club-trophy-offer-rules.ts'), /scheduleVisibility|schedule_visibility/);
  });
  it('a playoff game still to play crowns no one', () => {
    const p = picture([final('d1', 'ours', 'them', 4, 2), { ...final('d1', 'a', 'b', 0, 0, 'scheduled'), bracketCode: 'SF' } as Game], [div('d1')]);
    assert.equal(p.crowned, false);
  });
  it('a visiting team is never offered: only the host club’s own rep team links are read', () => {
    assert.match(OFFERS, /import \{ ourLinksForClub \} from '\.\/club-own-tournament-team'/);
    const body = functionBody(OFFERS, 'tournamentOffers');
    assert.match(body, /await ourLinksForClub\(orgId\)/);
    assert.match(body, /tournamentStanding\(p, d\.id, link\.registrationId\) !== 'champions'/);
    assert.doesNotMatch(OFFERS, /champions_crowned_at|archive/i);
  });
});

describe('house league: first place from the standings, a tie offers each team (finding 4)', () => {
  const row = (id: string, place: number | null, tied = false) => ({ team: { id, name: id }, place, tied });
  it('a tie at first offers both, and says it is shared', () => {
    const first = firstPlaces([row('a', 1, true), row('b', 1, true), row('c', 3)]);
    assert.deepEqual(first.rows.map(r => r.team.id), ['a', 'b']);
    assert.equal(first.shared, true);
    assert.equal(leagueStandingOf([row('a', 1, true), row('b', 1, true)], 'a'), 'first_shared');
  });
  it('a lone first is first; second and third are read; below that is none', () => {
    const rows = [row('a', 1), row('b', 2), row('c', 3), row('d', 4), row('e', null)];
    assert.equal(firstPlaces(rows).shared, false);
    assert.deepEqual(['a', 'b', 'c', 'd', 'e', 'gone'].map(t => leagueStandingOf(rows, t)), ['first', 'second', 'third', 'none', 'none', 'none']);
  });
  it('only a completed season whose standings families see', () => {
    assert.match(functionBody(OFFERS, 'leagueOffers'), /s\.status === 'completed'/);
    assert.match(OFFERS, /d\.showStandings !== false && !!d\.schedulePublishedAt/);
  });
});

describe('a changed source never changes a saved trophy by itself (T14)', () => {
  it('the notice is read; only the club’s Update, Keep or Remove writes', () => {
    assert.doesNotMatch(functionBody(OFFERS, 'readChanged'), /\.(insert|update|upsert|delete)\(/);
    assert.match(DESK, /export async function settleChanged\(/);
  });
  it('Update shows only a finish the case can show', () => {
    assert.equal(finishFor('first_shared'), 'champions');
    assert.equal(finishFor('second'), 'second');
    assert.equal(finishFor('third'), 'third');
    assert.equal(finishFor('none'), null);
  });
  it('Remove remembers a skip, so a removed offer is not offered again', () => {
    assert.match(functionBody(DESK, 'removeTrophy'), /if \(row\.fact_seen\) await rememberSkip\(/);
  });
});

// ── Import past years ─────────────────────────────────────────────────────────────────────────────────────────

const forty = (bad: number[]) => Array.from({ length: 40 }, (_, i) => {
  const n = i + 1;
  if (n === bad[0]) return `${2000 + (n % 20)}\tU13 AA\tSummer Classic\tTournament\tFinalist\tMilton`;
  if (n === bad[1]) return `${2000 + (n % 20)}\tU13 AA\tSummer Classic\tMystery\tChampions\tMilton`;
  return `${2000 + (n % 20)}\tU13 AA\tSummer Classic ${n}\tTournament\tChampions\tMilton`;
}).join('\n');

describe('the import reads a paste and keeps nothing it did not show (T15, Redraw §4)', () => {
  it('40 rows with two to look at: 38 ready', () => {
    const read = readImport(forty([7, 23]), 2026);
    assert.equal(read.rows.length, 40);
    assert.equal(read.rows.filter(isReady).length, 38);
    const notReady = read.rows.filter(r => !isReady(r));
    assert.deepEqual(notReady.map(r => r.line), [7, 23]);
    assert.deepEqual(notReady[0].problems, [{ field: 'finish', code: 'unknown', seen: 'Finalist' }]);
    assert.deepEqual(notReady[1].problems, [{ field: 'level', code: 'unknown', seen: 'Mystery' }]);
  });
  it('a fix in the preview makes a row ready; another finish keeps the paste’s own words', () => {
    const r = readImport(forty([7, 23]), 2026).rows[6];
    const fixed = applyFix(r, { finish: 'other' });
    assert.equal(isReady(fixed), true);
    assert.equal(fixed.finishText, 'Finalist');
  });
  it('a header in any order is read, and a Players column is left out and said', () => {
    const read = readImport('Finish,Players,Year,Team,Event,Level\nGold,"Sam, Ali",2019,U15 Rep,Provincials,Prov', 2026);
    assert.equal(read.hadHeader, true);
    assert.deepEqual(read.skippedColumns, ['Players']);
    const [r] = read.rows;
    assert.equal(r.line, 2);
    assert.equal(isReady(r), true);
    assert.equal(r.finish, 'champions');
    assert.equal(r.eventLevel, 'provincial');
    assert.ok(!JSON.stringify(r).includes('Sam'), 'a player’s name is never read');
  });
  it('a formula is a row to look at, never a value', () => {
    const [r] = readImport('2019\t=HYPERLINK("x")\tCup\tTournament\tChampions', 2026).rows;
    assert.ok(r.problems.some(p => p.field === 'formula'));
    assert.equal(isReady(r), false);
  });
  it('the day is optional: one it can’t read, or off the year, is dropped and said, never an error', () => {
    assert.equal(readImportDate('2019-06-14'), '2019-06-14');
    assert.equal(readImportDate('June 14, 2019'), '2019-06-14');
    assert.equal(readImportDate('14 Jun 2019'), '2019-06-14');
    assert.equal(readImportDate('6/7/2019'), null, 'either month: never guessed');
    const [a, b] = readImport('2019\tU13\tCup\tTournament\tChampions\t\t6/7/2019\n2019\tU13\tCup\tTournament\tChampions\t\t2015-06-01', 2026).rows;
    assert.equal(isReady(a), true);
    assert.equal(a.wonOn, null);
    assert.equal(a.dateDropped, '6/7/2019');
    assert.equal(b.dateDropped, '2015-06-01');
  });
  it('"Finalist" is not a finish we guess; spreadsheet words are', () => {
    assert.equal(readImportFinish('Finalist'), null);
    assert.equal(readImportFinish('Runner-up'), 'second');
    assert.equal(readImportFinish('Bronze'), 'third');
    assert.equal(readImportLevel('OFSAA'), 'provincial');
  });
  it('the check writes nothing; the import re-reads the paste and stores only the rows, never the paste', () => {
    assert.doesNotMatch(functionBody(DESK, 'checkImport'), /\.(insert|update|upsert|delete)\(/);
    const body = functionBody(DESK, 'importTrophies');
    assert.match(body, /readImport\(typeof input\.text === 'string'/);
    const insert = body.slice(body.indexOf('const rows = ready.map'), body.indexOf(".from('club_trophies').insert"));
    assert.doesNotMatch(insert, /input\.text|\btext:/);
    assert.match(insert, /team_name: r\.team/, 'a team is kept as typed');
    assert.match(insert, /age_group: null, team_level: null/);
  });
});

describe('the review’s fixes (2026-12-07) stay fixed', () => {
  it('an Add claims the coach’s answer BEFORE the trophy is written, and a failed write lets it go', () => {
    const save = functionBody(DESK, 'saveTrophy');
    assert.ok(save.indexOf('await closeReport(claim.id') < save.indexOf(".from('club_trophies').insert("), 'claim, then write');
    assert.match(save, /if \(error && claim\) await reopenReports\(\[claim\.id\], claim\.how, userId\)/);
    const add = functionBody(DESK, 'addOffers');
    assert.ok(add.indexOf("closeReport(id, 'added', userId, a.answeredAt!)") < add.indexOf(".from('club_trophies').insert("), 'claim, then write');
    assert.match(add, /if \(error\) await reopenReports\(claimed, 'added', userId\)/);
    assert.match(functionBody(DESK, 'approvables'), /!reported\.has\(r\.eventId\)/, 'a saved answer is never offered again');
  });
  it('"Add it yourself" only for an ended, uncancelled tournament the coach has not answered', () => {
    assert.match(functionBody(DESK, 'saveTrophy'), /await endedOutsideTournament\(org\.id, input\.fromWaiting\)/);
    assert.match(functionBody(REPORTS, 'closeReport'), /if \(how === 'added_by_club'\) q = q\.is\('answer', null\)/);
  });
  it('house league is offered, and re-read, only for a seat that opens it', () => {
    assert.match(OFFERS, /\(opts\.league \? leagueOffers\(orgId, recent\) : Promise\.resolve\(\[\]\)\)/);
    const route = readCode('app/api/admin/trophy-case/route.ts');
    assert.match(route, /readTrophyDesk\(door\.ctx\.org, seesLeague[,)]/);
    assert.match(route, /skipOffer\(ctx\.org, userId, body, today, seesLeague\)/);
  });
  it('a word cut to its length is trimmed again (mig 609 keeps words trimmed)', () => {
    assert.match(DESK, /function cut\(v: string \| null \| undefined, max: number\): string \| null \{ return v \? v\.slice\(0, max\)\.trim\(\) \|\| null : null; \}/);
    assert.doesNotMatch(DESK, /\.slice\(0, TROPHY_MAX\.(team|event)\)/);
  });
  it('Update with nothing changed does nothing; Remove remembers before it deletes', () => {
    assert.match(functionBody(DESK, 'settleChanged'), /if \(now === row\.fact_seen\.standing\) return \{ ok: false, code: 'gone' \}/);
    const remove = functionBody(DESK, 'removeTrophy');
    assert.ok(remove.indexOf('rememberSkip(') < remove.indexOf('.delete()'));
  });
  it('a team with no coaches is said so, and the day’s reminder is not spent', () => {
    const body = functionBody(REPORTS, 'remindCoaches');
    assert.ok(body.indexOf("code: 'no_staff'") < body.indexOf('club_reminded_at: new Date()'));
  });
  it('a tournament the public can’t see crowned right now raises no changed notice', () => {
    assert.match(functionBody(OFFERS, 'readChanged'), /if \(!pic\.crowned\) continue;/);
  });
  it('the import: a future day is dropped, a line is the paste’s own line, and a fix is only one of ours', () => {
    const [r] = readImport('2026\tU13\tCup\tTournament\tChampions\t\t2026-12-20', 2026, '2026-12-07').rows;
    assert.equal(r.wonOn, null);
    assert.equal(r.dateDropped, '2026-12-20');
    const rows = readImport('Year,Team,Event,Level,Finish\n\n2019,U13,Cup,Tournament,Champions\n\n\n2019,U15,Cup,Tournament,Finalist', 2026).rows;
    assert.deepEqual(rows.map(x => x.line), [3, 6]);
    const bad = applyFix(rows[1], { finish: 'bogus' as never });
    assert.equal(isReady(bad), false);
    assert.equal(isReady(applyFix(rows[1], { finish: 'second' })), true);
  });
});

describe('one name question per import, listing each flagged row (T16, /legal MUST 1)', () => {
  it('nothing goes in while a flagged row is unconfirmed, and only the flagged rows record the confirm', () => {
    const body = functionBody(DESK, 'importTrophies');
    assert.match(body, /if \(hits\.length > 0 && input\.allowName !== true\) return \{ ok: false, code: 'name_ask_import', hits \}/);
    assert.match(body, /confirmRecord\(flagged\.has\(i\), userId, now\)/);
  });
  it('each flagged row is said by its line, its field and its words', () => {
    assert.equal(importNameRow(12, 'Event', 'Sam Smith Cup', 'Sam Smith', 'U13 AA'), 'Line 12, event: “Sam Smith Cup” names Sam Smith (U13 AA roster)');
    assert.equal(importNameRow(3, 'Where', 'Ali’s Field', null, null), 'Line 3, where: “Ali’s Field” names a player on your roster');
    assert.match(readCode('components/admin/kit/club/trophies/ImportWindow.tsx'), /importNameRow\(/);
  });
});

describe('no player, MVP, captain or roster column in 612’s tables (/legal MUST 2)', () => {
  const columnsOf = (table: string) => {
    const at = MIG.indexOf(`CREATE TABLE IF NOT EXISTS public.${table}`);
    assert.ok(at >= 0, `${table} is created by 612`);
    const body = MIG.slice(at, MIG.indexOf(');', at));
    return [...body.matchAll(/^\s{2}([a-z_]+)\s+(?:uuid|integer|text|jsonb|timestamptz)\b/gm)].map(m => m[1]);
  };
  for (const table of ['club_trophy_reports', 'club_trophy_offer_skips']) {
    it(table, () => {
      const cols = columnsOf(table);
      assert.ok(cols.length >= 6, `read ${table}'s columns (${cols.length})`);
      for (const c of cols) assert.doesNotMatch(c, /player|mvp|captain|roster/i, `${table}.${c}`);
    });
  }
  it('the saved fact is a closed shape: team, division, year, standing, and nothing else', () => {
    assert.match(MIG, /club_trophies_fact_seen_shape/);
    assert.doesNotMatch(MIG.slice(MIG.indexOf('club_trophies_fact_seen_shape')), /player|mvp|captain/i);
  });
});

describe('the words (never "Championships" or "automatic")', () => {
  it('no 8B file says either', () => {
    for (const f of [
      'lib/club-trophy-reports.ts', 'lib/club-trophy-offers.ts', 'lib/club-trophy-offer-rules.ts', 'lib/trophy-report-rules.ts',
      'lib/trophy-report-words.ts', 'lib/club-trophies-import.ts', 'components/coaches/TrophyFinishQuestion.tsx',
      'components/admin/kit/club/trophies/TrophyInbox.tsx', 'components/admin/kit/club/trophies/ImportWindow.tsx',
    ]) {
      const code = readCode(f);
      assert.doesNotMatch(code, /Championships/, f);
      assert.doesNotMatch(code, /['"`][^'"`]*\bautomatic(ally)?\b[^'"`]*['"`]/i, f);
    }
  });
});

describe('a skip can be undone (the Skipped view, owner 2026-12-07)', () => {
  const CASE = readCode('components/admin/kit/club/trophies/TrophyCase.tsx');
  const INBOX = readCode('components/admin/kit/club/trophies/TrophyInbox.tsx');
  const ROUTE = readCode('app/api/admin/trophy-case/route.ts');
  it('the list has a Skipped view, and each skipped item a Put it back', () => {
    assert.match(CASE, /<ViewPills\b[\s\S]*?id: 'skipped'/, 'the view pill offers Skipped');
    assert.match(functionBody(INBOX, 'SkippedList'), /action: 'unskip'/);
    assert.match(ROUTE, /case 'unskip': result = await unskipOffer\(/);
  });
  it('the Skipped view reads its items with To approve’s own derivation, so a put-back item reads as it did', () => {
    assert.match(functionBody(DESK, 'readTrophyDesk'), /approvables\([^)]*'skipped'\)/);
    assert.match(functionBody(DESK, 'unskipOffer'), /approvables\([^)]*'skipped'\)/);
  });
  it('removing a trophy added from a coach’s answer leaves the answer in Skipped, marked before the delete', () => {
    const remove = functionBody(DESK, 'removeTrophy');
    assert.match(remove, /await skipRemovedAnswer\([\s\S]*?from\('club_trophies'\)\.delete\(\)/, 'a failed mark leaves the trophy in place');
    const mark = functionBody(REPORTS, 'skipRemovedAnswer');
    assert.match(mark, /closed_how: 'dismissed'/);
    assert.match(mark, /\.eq\('closed_how', 'added'\)/, 'only an added answer moves');
  });
  it('Put it back only clears the skip: a coach’s answer reopens only from dismissed; a result forgets only its own skip', () => {
    const reopen = functionBody(REPORTS, 'reopenDismissedReport');
    assert.match(reopen, /clubOutsideTournament\(org\.id/);
    assert.match(reopen, /\.eq\('closed_how', 'dismissed'\)/);
    const unskip = functionBody(DESK, 'unskipOffer');
    assert.match(unskip, /club_trophy_offer_skips'\)\.delete\(\)\.eq\('org_id', org\.id\)/);
    assert.doesNotMatch(unskip, /from\('club_trophies'\)/, 'Put it back never adds a trophy: it is added only from To approve');
  });
});

describe('a coach’s old answer is cleared after a year (mig 615, Session 8C-2 build item 4)', () => {
  const CLEAR = readSource('supabase/migrations/615_a_coachs_old_answer_is_cleared_after_a_year.sql');
  const fn = CLEAR.slice(CLEAR.indexOf('CREATE OR REPLACE FUNCTION public.club_trophy_reports_clear_old'), CLEAR.indexOf('END $$;'));
  it('empties the answer and who sent it, and closes the row; never deletes one', () => {
    assert.doesNotMatch(fn, /\bDELETE\b/i);
    assert.match(fn, /SET answer = NULL, finish_text = NULL, answered_by = NULL, answered_at = NULL, reopened_at = NULL,\s+closed_how = 'cleared', closed_by = NULL, closed_at = now\(\)/);
    assert.match(fn, /WHERE r\.answer IS NOT NULL/);
  });
  it('12 months after it was sent (or put back) with no action, or after the skip; an added answer is never touched', () => {
    assert.match(fn, /r\.closed_how IS NULL AND greatest\(r\.answered_at, r\.reopened_at\) < now\(\) - interval '12 months'/);
    assert.match(fn, /r\.closed_how = 'dismissed' AND r\.closed_at < now\(\) - interval '12 months'/);
    assert.doesNotMatch(fn, /'added'/);
  });
  it('only the server runs it, and nothing here schedules it (that is its own migration, on the owner’s word)', () => {
    assert.match(CLEAR, /REVOKE ALL ON FUNCTION public\.club_trophy_reports_clear_old\(\) FROM PUBLIC, anon, authenticated;/);
    assert.doesNotMatch(CLEAR.replace(/^--.*$/gm, ''), /cron\./);
  });
  it('mig 616 runs it nightly, and does nothing else (watched automation, owner’s go 2026-12-08)', () => {
    const job = readSource('supabase/migrations/616_a_coachs_old_answer_is_cleared_nightly.sql').replace(/^--.*$/gm, '').trim();
    assert.match(job, /^select cron\.schedule\(\s*'trophy-answers-clear-nightly',\s*'19 9 \* \* \*',\s*\$job\$ set statement_timeout = '60s'; select public\.club_trophy_reports_clear_old\(\); \$job\$\s*\);$/);
  });
  it('“Put it back” starts a fresh 12 months', () => {
    assert.match(functionBody(REPORTS, 'reopenDismissedReport'), /closed_how: null, closed_by: null, closed_at: null, reopened_at: new Date\(\)\.toISOString\(\)/);
  });
});
