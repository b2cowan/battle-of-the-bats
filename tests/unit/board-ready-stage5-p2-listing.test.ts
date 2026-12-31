/**
 * BOARD READY STAGE 5, PART 2, SESSION 3 — "ALSO ON THESE SCHEDULES", THE COACHES' ROW, AND CLOSE A PLACE'S CLUB EVENTS
 * (plan BOARD_READY_PLAN.md §5 Stage 5, "Part 2 Session 1 drawn", rulings 3, 4, 5, 11, 12 and 13 ruled A 2026-11-27; E7,
 * E11, E12; mig 565). Proved here:
 *   · ruling 13: the listing's shape, what the window may send, and the footer's and the page's words;
 *   · rulings 4, 5, 11: the row's words, one row a day, both coaches' feeds ("13U AAA · Rep year-end banquet",
 *     "Cancelled · …"), the read-only sheet's words;
 *   · E12's reach: a family gets only an Everyone event, a Club staff event stays with the team's staff, a team outside the
 *     club is never listed (the database's check), and nothing public reads a listing (Part 3 builds the public row);
 *   · the hold (Part 1 ruling 7): every team-side read asks the club's plan first, so a held Events lists nothing;
 *   · ruling 12 / E7: Close a place's Club events group asks the one closure-meets-event rule, and only for someone who
 *     opens Events.
 */
import './_events-open-for-test.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  LISTING_WORDS as L, NO_LISTING, isListed, listingFactLines, listingFootLine, listingWithin, readListing, type ListingOptions,
} from '../../lib/club-event-listing.ts';
import { CLUB_EVENT_ROW_WORDS as CW, clubEventDayRows, clubEventTime, eventReaches, type TeamClubEvent } from '../../lib/club-event-team-row.ts';
import { teamFeedEntries } from '../../lib/export/team-feed-words.ts';
import { CLOSE_WORDS } from '../../lib/place-closure-window.ts';
import { zonedWallClockToUtc } from '../../lib/timezone.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p.replace(/\\/g, '/')];
});
const MIG = read('supabase/migrations/565_a_club_event_is_listed_on_team_schedules.sql');

const id = (n: number) => `${String(n).padStart(8, '0')}-1111-4111-8111-111111111111`;
const [T1, T2, T3, T4, T5, T6] = [1, 2, 3, 4, 5, 6].map(id);
const [S1, D1, D2, D3] = [11, 12, 13, 14].map(id);
const OPTIONS: ListingOptions = {
  repTeams: [[T1, '9U A'], [T2, '11U AA'], [T3, '13U AAA'], [T4, '14U AA'], [T5, '15U AAA'], [T6, '18U AAA']].map(([i, name]) => ({ id: i, name })),
  seasons: [{ id: S1, name: '2027 House League', divisions: [{ id: D1, name: 'U7 Rally Cap' }, { id: D2, name: 'U9 Mosquito' }, { id: D3, name: 'U11 Peewee' }] }],
};
const EVENT: TeamClubEvent = {
  id: id(21), name: 'Rep year-end banquet', startsOn: '2027-06-26', endsOn: '2027-06-26', allDay: false, startTime: '18:00', endTime: '22:00',
  location: 'Riverdale Legion Hall', locationAddress: '18 Mill St', shownTo: 'staff', about: 'Dinner and the season’s awards.', cancelled: false,
  clubName: 'Riverdale Minor Ball',
};

describe('Ruling 13 — the listing', () => {
  it('nothing is ticked by default; a body reads as a listing or is refused', () => {
    assert.deepEqual(readListing(undefined), NO_LISTING);
    assert.equal(isListed(NO_LISTING), false);
    assert.deepEqual(readListing({ repTeams: 'all' }), { repTeams: 'all', seasons: [] });
    assert.deepEqual(readListing({ repTeams: [] }), { repTeams: 'all', seasons: [] }, 'an empty pick is All (the shipped multi-pick)');
    assert.deepEqual(readListing({ repTeams: [T1, T1, T2] }), { repTeams: [T1, T2], seasons: [] });
    assert.deepEqual(readListing({ seasons: [{ seasonId: S1, divisionIds: [] }, { seasonId: S1, divisionIds: [D1] }] }),
      { repTeams: null, seasons: [{ seasonId: S1, divisionIds: 'all' }] }, 'one entry per season');
    assert.equal(readListing({ repTeams: ['not-an-id'] }), null);
    assert.equal(readListing({ seasons: [{ seasonId: 'x' }] }), null);
    assert.equal(readListing('all'), null);
  });
  it('the window sends only what it may offer: a team that left, a season not offered, another season\'s division drop', () => {
    const gone = id(99);
    assert.deepEqual(listingWithin({ repTeams: [T1, gone], seasons: [{ seasonId: gone, divisionIds: 'all' }] }, OPTIONS), { repTeams: [T1], seasons: [] });
    assert.deepEqual(listingWithin({ repTeams: [gone], seasons: [{ seasonId: S1, divisionIds: [gone] }] }, OPTIONS), NO_LISTING);
    assert.deepEqual(listingWithin({ repTeams: 'all', seasons: [{ seasonId: S1, divisionIds: [D2, gone] }] }, OPTIONS),
      { repTeams: 'all', seasons: [{ seasonId: S1, divisionIds: [D2] }] });
  });
  it('the footer line, as drawn (tab 5), absent with nothing listed', () => {
    assert.equal(listingFootLine({ repTeams: 'all', seasons: [] }, OPTIONS), 'Listed on the schedules of all 6 rep teams');
    assert.equal(listingFootLine({ repTeams: null, seasons: [{ seasonId: S1, divisionIds: [D1, D2] }] }, OPTIONS), 'Listed on 2 divisions of 2027 House League');
    assert.equal(listingFootLine({ repTeams: [T1, T2, T3], seasons: [{ seasonId: S1, divisionIds: [D1, D2] }] }, OPTIONS), 'Listed on 3 rep teams and 2027 House League');
    assert.equal(listingFootLine({ repTeams: null, seasons: [{ seasonId: S1, divisionIds: 'all' }] }, OPTIONS), 'Listed on all divisions of 2027 House League');
    assert.equal(listingFootLine({ repTeams: [T1], seasons: [] }, OPTIONS), 'Listed on the schedule of 1 rep team');
    assert.equal(listingFootLine({ repTeams: 'all', seasons: [] }, { ...OPTIONS, repTeams: OPTIONS.repTeams.slice(0, 1) }), 'Listed on the schedule of your 1 rep team');
    assert.equal(listingFootLine(NO_LISTING, OPTIONS), null);
    for (const l of [{ repTeams: 'all' as const, seasons: [] }, { repTeams: [T1, T2], seasons: [{ seasonId: S1, divisionIds: 'all' as const }] }]) {
      assert.doesNotMatch(listingFootLine(l, OPTIONS)!, / · /, 'never joined to the field-time line, never dotted');
    }
  });
  it('the event page\'s Listed on: a line per part, never dot-joined', () => {
    assert.deepEqual(listingFactLines({ repTeams: null, seasons: [{ seasonId: S1, divisionIds: 'all' }] }, OPTIONS), ['2027 House League, all divisions']);
    assert.deepEqual(listingFactLines({ repTeams: [T1, T2, T3], seasons: [{ seasonId: S1, divisionIds: [D1, D2] }] }, OPTIONS),
      ['Rep teams: 9U A, 11U AA and 13U AAA', '2027 House League: U7 Rally Cap and U9 Mosquito']);
    assert.deepEqual(listingFactLines({ repTeams: [T1, T2, T3, T4], seasons: [] }, OPTIONS), ['4 rep teams']);
    assert.deepEqual(listingFactLines({ repTeams: 'all', seasons: [] }, OPTIONS), ['All rep teams']);
    assert.deepEqual(listingFactLines(NO_LISTING, OPTIONS), []);
  });
  it('the section\'s words: the head, the hint that Shown to decides who sees it', () => {
    assert.equal(L.head, 'Also on these schedules');
    assert.equal(L.hint, 'Where it’s listed. Who can see it is set by Shown to.');
    assert.equal(L.repTeams, 'Rep teams');
    assert.equal(L.factHead, 'Listed on');
  });
  it('the window: the section sits between Shown to and About it; the foot\'s lines are stacked, never joined', () => {
    const w = code('components/admin/kit/club/events/EventWindow.tsx');
    const shown = w.indexOf('W.window.shownTo'), listing = w.indexOf('<ListingBlock'), about = w.indexOf('W.window.about}');
    assert.ok(shown > 0 && shown < listing && listing < about, 'Shown to → Also on these schedules → About it');
    assert.match(w, /<span className=\{css\.footLines\}>\s*\{takes && <span className=\{css\.footLine\}>\{takes\}<\/span>\}\s*\{listedLine && <span className=\{css\.footLine\}>\{listedLine\}<\/span>\}/);
    assert.match(w, /sendEvent\(eventsApi\(slug\), 'POST', \{ \.\.\.draft, slotIds: \[\.\.\.picked\], listing \}\)/);
    const b = code('components/admin/kit/club/events/ListingBlock.tsx');
    assert.match(b, /disabled=\{!picked\}/, 'a season\'s pick is greyed until its row is ticked');
    assert.match(b, /disabled=\{listing\.repTeams === null\}/, 'the rep teams pick likewise');
    assert.match(b, /e\.target\.checked \? 'all' : null/, 'ticking a row sets it to All');
  });
});

describe('Rulings 4, 5, 11 — the row, the sheet, the feeds', () => {
  it('the words: the practice row\'s construction, never a bare "From the club"', () => {
    assert.equal(CW.type, 'Club event');
    assert.equal(CW.from('Riverdale Minor Ball'), 'From Riverdale Minor Ball');
    assert.equal(CW.onlyTheClub, 'Only the club can change this event.');
    assert.equal(CW.cancelled, 'Cancelled');
    for (const v of Object.values(CW)) if (typeof v === 'string') assert.doesNotMatch(v, /From the club/);
    assert.equal(clubEventTime(EVENT), '6:00–10:00 p.m.');
    assert.equal(clubEventTime({ ...EVENT, allDay: true, startTime: null, endTime: null }), 'All day');
  });
  it('one row a day, at the club\'s clock; All day is the day, never 12:00 a.m.', () => {
    const rows = clubEventDayRows({ ...EVENT, startsOn: '2027-06-12', endsOn: '2027-06-13' });
    assert.deepEqual(rows.map(r => r.day), ['2027-06-12', '2027-06-13']);
    assert.equal(rows[0].startsAt, zonedWallClockToUtc('2027-06-12', '18:00'));
    assert.equal(rows[0].endsAt, zonedWallClockToUtc('2027-06-12', '22:00'));
    const allDay = clubEventDayRows({ ...EVENT, allDay: true, startTime: null, endTime: null });
    assert.equal(allDay.length, 1);
    assert.equal(allDay[0].allDay, true);
  });
  it('both coaches\' feeds: "13U AAA · Rep year-end banquet", "Cancelled · …", the place and the club\'s lines', () => {
    const [entry] = teamFeedEntries({ teamName: '13U AAA', sport: null, reader: 'coach', events: [], clubEvents: [EVENT] });
    assert.equal(entry.title, '13U AAA · Rep year-end banquet');
    assert.equal(entry.location, 'Riverdale Legion Hall, 18 Mill St');
    assert.equal(entry.description, 'Dinner and the season’s awards.');
    assert.equal(entry.cancelled, false);
    const [gone] = teamFeedEntries({ teamName: '13U AAA', sport: null, reader: 'coach', events: [], clubEvents: [{ ...EVENT, cancelled: true }] });
    assert.equal(gone.title, 'Cancelled · 13U AAA · Rep year-end banquet');
    assert.equal(gone.cancelled, true);
    const [day] = teamFeedEntries({ teamName: '13U AAA', sport: null, reader: 'family', events: [], clubEvents: [{ ...EVENT, allDay: true, startTime: null, endTime: null }] });
    assert.deepEqual(day.allDay, { start: '2027-06-26', end: '2027-06-26' });
    assert.match(code('lib/coach-calendar-feed.ts'), /readListedEvents\(org\.id, \{ kind: 'rep', teamId: team\.id \}, 'staff'\)/);
    assert.match(code('lib/league-coach-calendar.ts'), /readListedEvents\(team\.card\.orgId, \{ kind: 'league', seasonId: team\.seasonId, divisionId: team\.divisionId \}, 'staff'\)/);
  });
  it('the sheet is read-only: no pencil, no "Ask the club"; its one door is the team\'s own list (Part 5); nothing about who else comes', () => {
    const s = code('components/coaches/ClubEventSheet.tsx');
    assert.match(s, /footerStart=\{<p className=\{own\.end\}>\{W\.onlyTheClub\}<\/p>\}/);
    assert.doesNotMatch(s, /href=|Pencil|Ask the club|onSave/);
    // Board Ready 5 Part 5 Session 2 (ruling 35, F4): an event offered to the team gains "Our answer" and ONE door, Our list.
    assert.equal([...s.matchAll(/<button/g)].length, 1, 'one door: Our list');
    assert.match(s, /const door = list && onOpenList && \(list\.open \|\| list\.answer === 'sent'\) \? \(/);
    assert.match(s, /footer=\{door\}/);
    // The one count is the team's own list ("26 coming."); never a family's sign-up, an RSVP or a headcount.
    assert.doesNotMatch(s, /signed|rsvp|attend|headcount/i);
    assert.deepEqual([...s.matchAll(/coming/gi)].map(m => s.slice(m.index - 4, m.index + 10)).filter(x => !/comingLine|not_coming|notComing/.test(x)), []);
  });
  it('the coach\'s Schedule draws the row in List, Week and Month and opens the sheet', () => {
    const v = code('components/coaches/ScheduleCalendarViews.tsx');
    assert.equal([...v.matchAll(/<ClubEventChip /g)].length, 4, 'the list, the week (its phone stack shares renderDay), the month\'s day rows (the phone), the month cell (desk)');
    const page = code('app/[orgSlug]/coaches/teams/[teamId]/schedule/page.tsx');
    assert.match(page, /clubEvents: clubEventRows, openClubEvent: setOpenClubEvent/);
    assert.match(page, /<ClubEventSheet event=\{openClubEvent\} onClose=\{\(\) => setOpenClubEvent\(null\)\}\s+onOpenList=\{openClubEvent\.teamList \?/);
    assert.match(page, /<TeamListWindow orgSlug=\{orgSlug\} teamId=\{teamId\} eventId=\{openTeamList\}/);
    assert.match(code('app/api/coaches/[orgSlug]/teams/[teamId]/events/route.ts'), /readListedEvents\(ctx\.org\.id, \{ kind: 'rep', teamId \}, 'staff',/);
  });
  it('a house league coach\'s team page: the row on its Schedule, a live season only, from today on (F3)', () => {
    const hl = code('lib/house-league-coach.ts');
    assert.match(hl, /view === 'open'\s*\? readListedEvents\(card\.orgId, \{ kind: 'league', seasonId: team\.season_id, divisionId: team\.division_id \}, 'staff', \{ fromDay: orgDayKey\(now\.toISOString\(\), card\.timeZone\) \}\)/);
    const row = code('app/[orgSlug]/league/[seasonSlug]/team/[teamId]/CoachSchedule.tsx');
    assert.match(row, /function ClubEventRow/);
    assert.doesNotMatch(row.slice(row.indexOf('function ClubEventRow'), row.indexOf('function PracticeRow')), /<button|<a |href=/, 'it reads; it opens nothing');
  });
});

describe('E12 — who it reaches', () => {
  it('families see only an Everyone event; staff see both (the one rule every listing read asks)', () => {
    assert.equal(eventReaches({ shownTo: 'everyone' }, 'families'), true);
    assert.equal(eventReaches({ shownTo: 'staff' }, 'families'), false);
    assert.equal(eventReaches({ shownTo: 'staff' }, 'staff'), true);
    const r = code('lib/club-events-server.ts');
    const body = r.slice(r.indexOf('export async function readListedEvents'));
    // Stage 7: and a camp only while camps are open (camps-switch-guard.test.ts holds that half).
    assert.match(body, /const reached = events\.filter\(r => eventReaches\(\{ shownTo: r\.shown_to \}, audience\) && /);
  });
  it('the families\' signed-in schedule asks with the families\' reach, both kinds of team, and never the staff\'s', () => {
    const f = code('lib/family-team-schedule.ts');
    assert.equal([...f.matchAll(/readListedEvents\([^;]*?'families'\)/g)].length, 2);
    assert.doesNotMatch(f, /readListedEvents\([^;]*?'staff'/);
    assert.match(code('lib/family-calendar.ts'), /events: s\.entries\.filter\(e => e\.eventType !== CLUB_EVENT_ENTRY_TYPE\), clubEvents: s\.clubEvents/);
  });
  it('a club event is never answerable by a family (no Coming switch covers its row type)', async () => {
    const { familyAnswersCover } = await import('../../lib/family-availability-rules.ts');
    assert.equal(familyAnswersCover('games_and_practices', 'club_event'), false);
  });
  it('the hold: every team-side read asks the club\'s plan first (a held or unbought Events lists nothing)', () => {
    const r = code('lib/club-events-server.ts');
    const body = r.slice(r.indexOf('export async function readListedEvents'));
    assert.match(body, /clubEventsOn\(orgId\),[\s\S]*?if \(!gate\.on \|\| !bound\) return \[\];/);
    assert.match(r, /return \{ on: !isTournamentOnlyWorkspace\(org\) && hasModuleEntitlement\(org, 'module_events'\)/);
    assert.match(r, /effectiveOrgFactsById\(\[orgId\]\)/, 'the plan right now through the one door (free time included)');
  });
  it('only the club\'s own team: an archived rep team lists nothing; the database refuses another club\'s team, season or division', () => {
    const r = code('lib/club-events-server.ts');
    assert.match(r, /\.from\('rep_teams'\)\.select\('id'\)\.eq\('id', teamId\)\.eq\('org_id', orgId\)\.eq\('is_archived', false\)/);
    // /review 2026-11-28: the team's season bounds what it lists (last year's banquet never follows a team into its next season).
    assert.match(r, /const year = await getActiveRepProgramYear\(teamId\);\s*return year \? \{ fromDay: orgDayKey\(year\.createdAt\) \} : null;/);
    assert.match(r, /from\('league_seasons'\)\.select\('season_start_date, season_end_date'\)/);
    assert.match(MIG, /not exists \(select 1 from rep_teams where id = new\.rep_team_id and org_id = new\.org_id\)/);
    assert.match(MIG, /not exists \(select 1 from league_seasons where id = new\.season_id and org_id = new\.org_id\)/);
    assert.match(MIG, /not exists \(select 1 from league_divisions where id = new\.division_id and season_id = new\.season_id\)/);
    assert.match(MIG, /alter table public\.club_event_listings enable row level security;\nrevoke all on public\.club_event_listings from anon, authenticated;/);
    assert.match(MIG, /revoke all on function public\.club_event_listing_set\(uuid, uuid, jsonb, jsonb\) from public, anon, authenticated;/);
  });
  it('only the public reads named here reach a club event (Part 3 rewrote "nothing public"); only the club\'s events lib reads the table', () => {
    const publicFiles = [...walk('app/[orgSlug]').filter(f => !/\/(admin|coaches)\//.test(f)), ...walk('app/api').filter(f => /\/api\/(public|site|league|tournaments)\//.test(f))]
      .filter(f => /\.(ts|tsx)$/.test(f));
    // No public file reads the events lib itself, or the table: each comes through the one public door
    // (lib/club-event-public-server.ts), which asks the club's page rule and the 'public' audience.
    for (const f of publicFiles) assert.doesNotMatch(read(f), /readListedEvents|club_event_listings|club-events-server/, f);
    // Part 3 Session 2: exactly these public files come through that door — the event's own page, its card and the house
    // league season schedule's row (E11). A new public reader is a decision: name it here.
    const doorUsers = publicFiles.filter(f => /club-event-public-server/.test(read(f))).sort();
    assert.deepEqual(doorUsers, [
      'app/[orgSlug]/events/[eventSlug]/opengraph-image.tsx',
      'app/[orgSlug]/events/[eventSlug]/page.tsx',
      // Part 3 Session 3: the free sign-up's page and its family's Your sign-up, and their two routes.
      'app/[orgSlug]/events/[eventSlug]/sign-up/page.tsx',
      'app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx',
      'app/[orgSlug]/league/[seasonSlug]/schedule/page.tsx',
      // Part 4 Session 4B Session 2 (ruling 6): Email me my link, the event's own read through the door (behind the switch).
      'app/api/public/events/[orgSlug]/[eventSlug]/email-my-link/route.ts',
      'app/api/public/events/[orgSlug]/[eventSlug]/sign-up/route.ts',
      // Part 4 Session 4B (ruling 4): the family's Receipt for event tickets, through the same link door as Your sign-up.
      'app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/receipt/route.ts',
      'app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/route.ts',
    ]);
    // Part 3 Session 3B (E5): the club home's Open now and the tournament host card read the events through the door too, from
    // the one loader both share. Exactly these libs, and the door decides each row by the event page's own box.
    const libDoorUsers = walk('lib').filter(f => /\.ts$/.test(f) && f !== 'lib/club-event-public-server.ts' && /from '(@\/lib|\.)\/club-event-public-server'/.test(code(f))).sort();
    // Club website Stage 4 (News, E2/N19): Coming up reads every Everyone event not yet over through the door's own read.
    // Stage 7 Session 3 second half: a camp's file, remove and document-open doors resolve the camp through it (lib/club-camp-form-family.ts).
    // Camps answers Session 2: a camp family's own answers, by their link (lib/club-camp-family-edit.ts).
    assert.deepEqual(libDoorUsers, ['lib/club-camp-family-edit.ts', 'lib/club-camp-form-family.ts', 'lib/club-home-data.ts', 'lib/club-news-server.ts']);
    const door = code('lib/club-event-public-server.ts');
    assert.match(door, /return box\.kind === 'open' \? \[/, 'an Open now row is an OPEN sign-up box only: full, closed and cancelled leave it');
    assert.match(code('lib/club-events-server.ts'), /export async function readSignupEvents\(org: Organization, today: string\)[^]*?if \(publicClubRefusal\(org, 'events'\)\) return \[\];[^]*?eventReaches\(\{ shownTo: event\.shown_to \}, 'public'\)/,
      'Open now\'s read asks the page rule and the public audience itself');
    assert.match(door, /readListedEvents\(org\.id, \{ kind: 'league', seasonId, divisionId \}, 'public'\)/, 'the season row is the families\' read, public audience');
    assert.match(door, /if \(publicClubRefusal\(org, 'events'\)\) return \[\];/, 'the season row asks the club\'s page rule first');
    for (const f of ['lib/public-team-schedule.ts', 'lib/club-games-read.ts', 'lib/league-game-changes-server.ts', 'lib/team-two-pages-server.ts', 'lib/family-view.ts']) {
      assert.doesNotMatch(read(f), /readListedEvents|club_event_listings/, f);
    }
    const readers = walk('lib').filter(f => /\.ts$/.test(f) && /club_event_listings/.test(code(f)));
    assert.deepEqual(readers, ['lib/club-events-server.ts']);
  });
  it('the new doors are Events\' own (requireEvents) and nothing emails anyone (ruling 9)', () => {
    for (const f of ['app/api/admin/events/listing/route.ts', 'app/api/admin/events/[eventId]/listing/route.ts']) {
      assert.match(code(f), /const gate = await requireEvents\(req\);/, f);
    }
    for (const f of ['lib/club-event-listing.ts', 'lib/club-event-team-row.ts', 'components/admin/kit/club/events/ListingBlock.tsx', 'components/coaches/ClubEventSheet.tsx',
      'app/api/admin/events/listing/route.ts', 'app/api/admin/events/[eventId]/listing/route.ts']) {
      assert.doesNotMatch(code(f), /sendEmail|sendMail|resend|@\/lib\/email/i, f);
    }
  });
});

describe('Ruling 12 / E7 — Close a place', () => {
  it('the group\'s words, and the phone\'s folded count never takes a third dot', () => {
    assert.equal(CLOSE_WORDS.eventsGroup, 'Club events');
    assert.equal(CLOSE_WORDS.eventsSub, 'change them in Events');
    assert.equal(CLOSE_WORDS.eventsDoor, 'Open in Events');
    assert.equal(CLOSE_WORDS.notChangedCount(1, 3, true), '1 tournament (its own Rain delay) · 3 practices');
    assert.equal(CLOSE_WORDS.notChangedCount(1, 3, true, 2), '1 tournament, 2 club events and 3 practices');
    assert.equal(CLOSE_WORDS.notChangedCount(0, 3, false, 1), '1 club event · 3 practices');
  });
  it('it asks the one closure-meets-event rule, and only for someone who opens Events; nothing moves', () => {
    const w = code('lib/place-closure-window-server.ts');
    assert.match(w, /\.filter\(e => closureMeeting\(closures, \{/);
    assert.match(w, /const eventsRead = opts\.events\s*\? eventsMeeting\(/);
    assert.match(code('app/api/admin/org/place-closures/route.ts'), /\{ events: opensEvents\(\{ role: ctx\.role, capabilities: ctx\.capabilities \}, ctx\.org\) \}/);
    const win = code('components/admin/kit/club/places/ClosePlaceWindow.tsx');
    assert.match(win, /href=\{`\/\$\{orgSlug\}\/admin\/events\/\$\{ev\.id\}`\}/);
  });
});
