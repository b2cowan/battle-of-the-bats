/**
 * A tournament game's page on a phone, BY MOMENT (One app C4-A, owner rulings 2026-12-30: asks 1 to 5 and 17, and the seven
 * of the build's own summary). Before the game the time and place lead; once there is a score it leads, with where the
 * winner plays next; a cancelled game says so first. The page is rendered from the shipped components.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { billingTestLoader } from './_billing-test-loader.ts';
import { readCode } from './_source-code.ts';
import { gameCalendarEntry } from '../../lib/game-calendar.ts';
import { composeICSFromInstants } from '../../lib/export/ics.ts';
import { publicGameDetailView, publicGamePageSignature, winnerNextGame, winnerNextLine } from '../../lib/public-game-detail.ts';
import { isPublicGamePage } from '../../lib/public-focused-page.ts';
import type { Division, Game, PublicTeam, Venue } from '../../lib/types.ts';

const DAY = '2026-10-29';
const now = new Date('2026-10-29T15:30:00Z'); // 11:30 a.m. in Toronto
const game = (over: Partial<Game> = {}): Game => ({ id: 'sf1', tournamentId: 't', divisionId: 'u11', homeTeamId: 'h', awayTeamId: 'a',
  date: DAY, time: '14:00', status: 'scheduled', location: '', isPlayoff: true, bracketCode: 'SF1', venueId: 'park', venueFacilityId: 'field', ...over });
const final = (over: Partial<Game> = {}): Game => game({ id: 'fin', bracketCode: 'FIN', homeTeamId: '', awayTeamId: '',
  homePlaceholder: 'Winner SF1', awayPlaceholder: 'Winner SF2', time: '19:46', ...over });
const teams = [{ id: 'a', name: 'Lions U11', divisionId: 'u11', status: 'accepted' }, { id: 'h', name: 'Bears U11', divisionId: 'u11', status: 'accepted' }] as PublicTeam[];
const divisions = [{ id: 'u11', name: 'U11', scheduleVisibility: 'published' }] as Division[];
const venue = { id: 'park', name: 'Community Park', address: '1 Park Road', facilities: [{ id: 'field', name: 'Diamond 2' }] } as Venue;
type Options = Parameters<typeof publicGameDetailView>[1];
const view = (g: Game, extra: Partial<Options> = {}) =>
  publicGameDetailView(g, { games: [g, final()], teams, divisions, venues: [venue], requireFinalization: true, now, ...extra });

const load = billingTestLoader({
  'next/navigation': { useRouter: () => ({ refresh() {}, push() {} }), usePathname: () => '/club/event/schedule/sf1', useSearchParams: () => new URLSearchParams(), useParams: () => ({}) },
});
const { default: PublicGamePhone } = load('components/public/PublicGamePhone.tsx') as typeof import('../../components/public/PublicGamePhone.tsx');
const draw = (g: Game, extra: Partial<Options> = {}) => {
  const v = view(g, extra);
  const html = renderToStaticMarkup(createElement(PublicGamePhone, { view: v, actions: createElement('i', null, 'ACTIONS'),
    sides: v.sides.map(s => ({ name: s.name, score: s.score, placeholder: !s.teamId, result: null })) }));
  return { v, html, before: (first: string, second: string) => {
    assert.ok(html.includes(first), `${first} is drawn`); assert.ok(html.includes(second), `${second} is drawn`);
    assert.ok(html.indexOf(first) < html.indexOf(second), `${first} comes before ${second}`);
  } };
};

describe('what the page leads with, by moment', () => {
  it('before the game: the time and day, the place with Directions, then who plays, then the actions', () => {
    const { v, html, before } = draw(game());
    assert.equal(v.moment.lead, 'time'); assert.equal(v.moment.calendar, true);
    assert.match(html, /data-game-phone="time"/);
    assert.match(html, /<h1[^>]*>2:00 p\.m\.<\/h1>/);
    assert.match(html, /Today, Thursday, October 29/);
    // The countdown's words are filled in on the device; the server holds its line.
    assert.equal(v.countdown, '2026-10-29T18:00:00.000Z'); assert.match(html, /<p class="dim">/);
    before('2:00 p.m.', 'Diamond 2'); before('Diamond 2', '1 Park Road'); before('Directions', 'Lions U11'); before('Bears U11', 'ACTIONS');
    assert.match(html, /The winner plays in the Championship, 7:46 p\.m\./);
    assert.doesNotMatch(html, /No score yet|gameStatus/);
  });
  it('another day is named without "Today"', () => {
    assert.equal(view(game({ date: '2026-10-31' })).moment.dateLine, 'Saturday, October 31');
  });
  it('started with no score: the time still leads, Live now is said once, No score yet, and no calendar', () => {
    const { v, html } = draw(game({ time: '11:00' }));
    assert.equal(v.moment.lead, 'time'); assert.equal(v.moment.calendar, false);
    assert.equal(html.match(/Live now/g)?.length, 1);
    assert.match(html, /No score yet/); assert.match(html, /Directions/); assert.doesNotMatch(html, /Starts in/);
  });
  it('its time long past and still no score: the same page, no longer live', () => {
    const { v, html } = draw(game({ time: '07:00' }));
    assert.equal(v.moment.lead, 'time'); assert.equal(v.moment.calendar, false);
    assert.match(html, /No score yet/); assert.doesNotMatch(html, /Live now/);
  });
  it('live with a score: the score leads with where the winner plays next; time and place under it keep Directions', () => {
    const { v, html, before } = draw(game({ time: '11:00', awayScore: 3, homeScore: 6 }));
    assert.equal(v.moment.lead, 'score'); assert.equal(v.moment.calendar, false);
    before('>Live now<', '>Lions U11</span>'); before('Bears U11', 'The winner plays in the Championship'); before('The winner plays in', '11:00 a.m., today');
    before('11:00 a.m., today', 'Diamond 2'); before('Directions', 'ACTIONS');
    assert.match(html, /90-minute game/); assert.doesNotMatch(html, /Starts in|No score yet/);
  });
  it('unofficial: read as a score, still not confirmed, with nothing promised and no Directions', () => {
    const { v, html } = draw(game({ time: '09:00', status: 'submitted', awayScore: 3, homeScore: 6 }));
    assert.equal(v.moment.lead, 'score');
    assert.match(html, /Unofficial/); assert.match(html, /Not yet confirmed by the organizer/);
    assert.doesNotMatch(html, /Directions|The winner plays/);
  });
  it('final: the score, then its day and field in one line; no Directions, no calendar, no next game', () => {
    const { v, html } = draw(game({ time: '09:00', status: 'completed', awayScore: 3, homeScore: 6 }));
    assert.equal(v.moment.calendar, false);
    assert.match(html, />Final</); assert.match(html, /Today, Thursday, October 29/); assert.match(html, /9:00 a\.m\., Diamond 2/);
    assert.doesNotMatch(html, /Directions|1 Park Road|The winner plays/);
  });
  it('cancelled: says so before the time, which is dimmed; the place stays without Directions', () => {
    const { v, html, before } = draw(game({ status: 'cancelled' }));
    assert.equal(v.moment.lead, 'cancelled'); assert.equal(v.moment.calendar, false);
    before('This game will not be played.', '2:00 p.m.');
    assert.equal(html.match(/This game will not be played\./g)?.length, 1);
    assert.equal(html.match(/>Cancelled</g)?.length, 1);
    assert.match(html, /<h1 class="soft">/); assert.match(html, /Diamond 2/);
    assert.doesNotMatch(html, /Directions|The winner plays|Starts in|No score yet/);
  });
  it('no place yet, and no time yet: each says so, and an untimed game can still go in a calendar', () => {
    const { v, html } = draw(game({ venueId: undefined, venueFacilityId: undefined, time: '' }));
    assert.match(html, /<h1[^>]*>Time TBD<\/h1>/); assert.match(html, /Location TBD/);
    assert.doesNotMatch(html, /Directions|Starts in/);
    assert.equal(v.place, null); assert.equal(v.moment.calendar, true);
    assert.equal(view(game({ date: '', time: '' })).moment.calendar, false, 'no day, nothing to save');
  });
});

describe('where the winner plays next', () => {
  it('names the round and time; the day only when it is another day; a time not set is left out', () => {
    assert.equal(winnerNextLine(game(), [game(), final()])?.text, 'The winner plays in the Championship, 7:46 p.m.');
    assert.equal(winnerNextLine(game(), [game(), final({ date: '2026-10-30' })])?.text, 'The winner plays in the Championship on Fri, Oct 30, 7:46 p.m.');
    assert.equal(winnerNextLine(game(), [game(), final({ time: '' })])?.text, 'The winner plays in the Championship');
  });
  it('a next game that was called off promises nothing', () => {
    const called = final({ status: 'cancelled' });
    assert.equal(winnerNextGame(game(), [game(), called]), null); assert.equal(winnerNextLine(game(), [game(), called]), null);
  });
  it('never another division\'s or another tier\'s final', () => {
    assert.equal(winnerNextGame(game(), [game(), final({ divisionId: 'u13' })]), null);
    assert.equal(winnerNextGame(game({ bracketId: 'gold' }), [game({ bracketId: 'gold' }), final({ bracketId: 'silver' })]), null);
  });
  it('the last game keeps its own stakes; a pool game has none', () => {
    const fin = final({ homeTeamId: 'h', awayTeamId: 'a' });
    assert.deepEqual(winnerNextLine(fin, [fin]), { text: 'The winner takes the title', gold: true });
    assert.equal(winnerNextLine(game({ isPlayoff: false, bracketCode: undefined }), [final()]), null);
  });
});

describe('an open page re-draws when anything it shows changes', () => {
  const sign = (games: Game[]) => publicGamePageSignature(games, 'sf1', true, now);
  const base = sign([game(), final()]);
  it('its time, place or a team; and the winner\'s next game moving or being called off', () => {
    assert.equal(sign([game(), final()]), base);
    for (const [what, games] of [['time', [game({ time: '15:00' }), final()]], ['field', [game({ venueFacilityId: 'other' }), final()]],
      ['team', [game({ awayTeamId: 'z' }), final()]], ['next time', [game(), final({ time: '20:00' })]], ['next called off', [game(), final({ status: 'cancelled' })]]] as const) {
      assert.notEqual(sign([...games]), base, what);
    }
  });
  it('another game\'s score leaves it alone, and a withheld game reads as missing', () => {
    assert.equal(sign([game(), final(), game({ id: 'x', bracketCode: 'SF2', awayScore: 2, homeScore: 1 })]), base);
    assert.equal(sign([final()]), 'missing');
  });
});

describe('the game\'s length is one figure (the C4 length correction)', () => {
  it('the game\'s own, then its division\'s, then the event\'s, then 90; every width says the same one', () => {
    const own = (durationMinutes: number | undefined, division?: number, event?: number) => view(game({ durationMinutes }), {
      divisions: [{ ...divisions[0], settings: division ? { game_duration_minutes: division } : {} } as Division],
      tournament: { settings: { game_duration_minutes: event } } }).minutes;
    assert.equal(own(75, 60, 50), 75); assert.equal(own(undefined, 60, 50), 60); assert.equal(own(undefined, undefined, 50), 50); assert.equal(own(undefined), 90);
    const v = view(game({ awayScore: 1, homeScore: 2, time: '11:00' }), { tournament: { settings: { game_duration_minutes: 50 } } });
    assert.equal(v.length, 'Game length 50 min'); assert.equal(v.moment.when.sub, '50-minute game');
  });
});

describe('the calendar entry', () => {
  const entry = (over: Partial<Parameters<typeof gameCalendarEntry>[0]> = {}) => gameCalendarEntry({ game: game(), awayName: 'Lions U11', homeName: 'Bears U11',
    division: 'U11', round: 'Semifinal', minutes: 75, place: 'Community Park, 1 Park Road', tournamentName: 'Fall Classic', timeZone: 'America/Vancouver', ...over });
  it('is saved at the club\'s hour, for the page\'s own length, once per game', async () => {
    const e = entry();
    assert.equal(e.startsAtIso, '2026-10-29T21:00:00.000Z', '2:00 p.m. in Vancouver'); assert.equal(e.durationHours, 1.25);
    assert.equal(e.uid, 'sf1'); assert.equal(e.title, 'Lions U11 vs Bears U11'); assert.equal(e.location, 'Community Park, 1 Park Road');
    const file = await composeICSFromInstants([{ ...e, url: 'https://example.test/g' }], e.title);
    assert.match(file ?? '', /DTSTART:20261029T210000Z/); assert.match(file ?? '', /UID:sf1@/); assert.match(file ?? '', /DURATION:PT1H15M|DTEND:20261029T221500Z/);
  });
  it('with no time yet it holds the whole day, and claims no hour', async () => {
    const e = entry({ game: game({ time: '' }), place: null });
    assert.deepEqual(e.allDay, { start: DAY, end: DAY }); assert.equal(e.location, undefined); assert.doesNotMatch(e.description ?? '', /a\.m\.|p\.m\./);
    assert.match(await composeICSFromInstants([{ ...e, url: 'https://example.test/g' }], e.title) ?? '', /DTSTART;VALUE=DATE:20261029/);
  });
  it('one function decides how it reaches the phone, so the Android answer changes one place', () => {
    assert.match(readCode('components/public/GameActions.tsx'), /addGameToCalendar\(calendar\.entry, calendar\.gameHref\)/);
    for (const f of ['components/public/GameActions.tsx', 'components/public/PublicGamePhone.tsx', 'components/public/PublicGameDetails.tsx']) {
      assert.doesNotMatch(readCode(f), /export\/ics|\.ics|calendar\.google/, f);
    }
  });
});

describe('Follow and Share', () => {
  const actions = readCode('components/public/GameActions.tsx');
  const page = readCode('components/public/PublicGameDetails.tsx');
  it('Follow is the app\'s alone, never on a club\'s own address, a finished event or a cancelled game', () => {
    assert.match(actions, /<div className=\{parts\.appOnly\}>\s*<button type="button" className=\{styles\.tile\} aria-haspopup="dialog"/);
    assert.match(actions, /if \(!follow \|\| ownHost\) return/);
    assert.match(page, /follow=\{view\.cancelled \|\| tournamentFinished\(tournament, undefined, timeZone\) \? null :/);
  });
  it('two sheets that close together give the page its scroll back (a stacked Unfollow, found in review 2026-12-30)', () => {
    const sheet = readCode('components/admin/BottomSheet.tsx');
    assert.match(sheet, /if \(openSheets\+\+ === 0\)/); assert.match(sheet, /if \(--openSheets === 0\) document\.body\.style\.overflow = pageOverflow/);
    assert.doesNotMatch(sheet, /previousOverflow/);
  });
  it('only a side a team already fills can be followed', () => {
    assert.match(page, /teams: view\.sides\.flatMap\(side => side\.teamId \? \[/);
  });
  it('a phone has one Share: the event\'s steps aside on a game\'s page, at phone width only', () => {
    assert.equal(isPublicGamePage('/club/event/schedule/g1', 'club', 'event'), true);
    for (const p of ['/club/event/schedule', '/club/event', '/club/event/teams/t1']) assert.equal(isPublicGamePage(p, 'club', 'event'), false, p);
    assert.match(readCode('components/public/TournamentBand.tsx'), /isPublicGamePage\(pathname, orgSlug, tournamentSlug\) && !hiddenPages\.includes\('schedule'\)/);
    assert.match(readCode('components/public/TournamentFrame.module.css'), /@media \(max-width: 640px\) \{\s*\.icon\.iconNotOnPhone \{ display: none; \}/);
  });
});

describe('each width draws its own page', () => {
  it('a phone\'s page is not drawn above 640, and the two cards are not drawn at it', () => {
    assert.match(readCode('components/public/PublicGamePhone.module.css'), /^\s*\.phone \{ display: none; \}\s*@media \(max-width: 640px\) \{\s*\.phone \{ display: flex;/);
    assert.match(readCode('components/public/PublicGameDetails.module.css'), /@media \(max-width: 640px\) \{[^@]*\.cards\.cards \{ display: none; \}/);
  });
});
