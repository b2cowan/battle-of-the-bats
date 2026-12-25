/**
 * ════════════════════════════════════════════════════════════════════
 * THE CLUB'S OWN CLOCK IN CALENDAR FEEDS, DOCUMENTS AND SHARE IMAGES (Club time zone plan, Stage 2, sub-stage 2E).
 *
 * What 2E moves: a team feed's club-event hours and its arrival words (the rep coach's, the house league coach's and the
 * public team's), with the coach's downloaded calendar file beside them; an outside tournament's days in the PUBLIC feed (the
 * team page reads the club's clock); the house league coach's "last read" day, on BOTH sides (feed and Subscribe window); the
 * printable rules' stamp, its band's day and its "Exported" day; the tryouts share image.
 * What 2E deliberately LEAVES on Toronto, each pinned below with its partner, so the stage that moves it changes a test:
 *   - the rep coach's last-read day (the Subscribe window's route, Stage 4) and an outside tournament's days for a coach (the
 *     coach's Schedule, Stage 4);
 *   - the club calendar, the printed club schedule, its Excel, the permit workbook and the coach's Schedule spreadsheets: the
 *     admin or coach screen that shows the same record reads Toronto (Stage 4);
 *   - every PDF but the printable rules: `resolveOrgPdfSettings` names no zone (Stage 4, with the reports' bodies);
 *   - the notice's and the closure strip's words: the club's own window and route (Stage 4) and org_place_closure_press (3b).
 * A feed has no "today" window: it carries the whole live season, so no zone can add or drop a game (pinned too).
 * Instants are pinned where the zones disagree: 2027-01-16 06:00Z is Sat 1:00 a.m. in Toronto and Fri 11:00 p.m. in Vancouver.
 * ════════════════════════════════════════════════════════════════════
 */
import assert from 'node:assert/strict';
import { describe, it, mock, afterEach } from 'node:test';
import { billingTestLoader } from './_billing-test-loader.ts';
import { readCode, readSource } from './_source-code.ts';
import { zoneLessCalls } from '../../scripts/lib/org-time-zone-core.mjs';
import { teamFeedEntries, type FeedTeamEvent } from '../../lib/export/team-feed-words.ts';
import { coachScheduleCalendarEntries, coachScheduleSheetRows, type CoachCalendarEvent } from '../../lib/export/schedule-calendar.ts';
import { DEFAULT_PDF_SETTINGS, footerParts } from '../../lib/export/pdf.ts';
import { rulesStampLine } from '../../lib/export/rules-pdf.ts';
import { buildFilename } from '../../lib/export/table.ts';
import { clubScheduleDocument, scheduleNotes, type ScheduleDocInput } from '../../lib/club-schedule-document.ts';
import { closureStrip, noticeEndsAt, noticeSmallLine } from '../../lib/club-notice.ts';
import { tryoutStandingOf, type TryoutDay } from '../../lib/tryout-season.ts';
import { composeICSFromInstants, type ICSInstantEventInput } from '../../lib/export/ics.ts';
import { teamScheduleEntries, type TeamCalendarInput } from '../../lib/team-calendar.ts';
import type { TeamClubEvent } from '../../lib/club-event-team-row.ts';

const TORONTO = 'America/Toronto';
const VANCOUVER = 'America/Vancouver';
/** Sat 16 Jan 1:00 a.m. Toronto; Fri 15 Jan 11:00 p.m. Vancouver. */
const NOW = Date.parse('2027-01-16T06:00:00Z');
const FRIDAY = '2027-01-15';
const SATURDAY = '2027-01-16';
/** An Eastern club, then a club whose row names no zone: both must read exactly as before. */
const EASTERN = [TORONTO, undefined];

afterEach(() => mock.timers.reset());
const freeze = () => mock.timers.enable({ apis: ['Date'], now: NOW });

/** A game at Fri 11:30 p.m. Vancouver, with an arrival clock. */
const GAME = {
  id: 'game', name: 'vs Owls', eventType: 'league_game', opponent: 'Owls', homeAway: 'home', startsAt: '2027-01-16T06:30:00.000Z', endsAt: null,
  arrivalTime: '22:30', location: 'Kinsmen Park', locationAddress: null, fieldNumber: null, status: 'scheduled',
} satisfies FeedTeamEvent;
/** Played weeks ago: a feed keeps it. */
const PLAYED = { ...GAME, id: 'played', startsAt: '2026-12-01T23:00:00.000Z', arrivalTime: null } satisfies FeedTeamEvent;
/** An outside tournament typed as Saturday, stored at Toronto's midnight (the writers convert on Toronto's clock until Stage 4). */
const TOURNEY = { ...GAME, id: 'tourney', name: 'Winter Classic', eventType: 'external_tournament', opponent: null, homeAway: null, startsAt: '2027-01-16T05:00:00.000Z', arrivalTime: null } satisfies FeedTeamEvent;
const EVENTS = [PLAYED, TOURNEY, GAME];
/** The club's banquet, Friday 6:00 p.m. on the club's wall clock. */
const BANQUET = {
  id: 'banquet', name: 'Banquet', startsOn: FRIDAY, endsOn: FRIDAY, allDay: false, startTime: '18:00', endTime: '20:00',
  location: 'Legion Hall', locationAddress: null, about: null, shownTo: 'everyone', cancelled: false,
} as unknown as TeamClubEvent;
const BANQUET_UID = `club-event-banquet-${FRIDAY}`;
const byUid = (entries: ICSInstantEventInput[]) => new Map(entries.map(e => [e.uid, e]));
type Live = { kind: string; entries: ICSInstantEventInput[] };

/** The rep coach's feed, loaded for a club in `zone`, recording the day it writes as "last read". */
async function repFeed(zone: string | undefined) {
  const read: string[] = [];
  const org = { id: 'o', slug: 'riverdale', name: 'Riverdale', timeZone: zone ?? TORONTO, accountKind: 'club' };
  const load = billingTestLoader({
    './db': {
      getRepTeam: async () => ({ id: 't', orgId: 'o', name: '13U AAA', sport: 'baseball', isArchived: false }), getActiveRepProgramYear: async () => ({ id: 'y' }),
      getOrganizationBySlug: async () => org, getRepTeamEvents: async () => EVENTS, getRepTryout: async () => null, getRepTryoutSessions: async () => [],
    },
    './family-access': { getOrgForGate: async () => org },
    './coach-membership': {
      getCalendarLinkState: async () => ({ membershipId: 'm', teamId: 't', orgId: 'o', generation: 1, lastReadOn: null, coachRole: 'head', capabilities: null }),
      recordCalendarRead: async (_m: string, _g: number, day: string) => { read.push(day); },
    },
    './team-workspace-entitlements': { isTeamWorkspaceOrg: () => false, getActiveTeamEntitlement: async () => null },
    './coach-portal-plan': { orgPlanCarriesCoachesPortal: () => true },
    './coach-capabilities': { resolveCoachCapabilities: () => ({ tryouts: false }) },
    './rep-tournament-season-scope': { getSeasonTournamentHistoryForRepTeam: async () => ({ history: [], seasonFloor: null }) },
    './basic-coach-teams': { getRegistrationGamesForTeam: async () => [] },
    './tournament-game-mirror': { onOrAfterSeasonFloor: () => true },
    './club-events-server': { readListedEvents: async () => [BANQUET] },
    './place-closures-server': { repMarkWords: async () => ({}) },
    './coach-calendar-link': {
      calendarLinkSecret: () => 's', verifyCoachCalendarToken: () => ({ membershipId: 'm', generation: 1 }), coachLinkStopReason: () => null, shouldRecordCalendarRead: () => true,
    },
  });
  const { readCoachFeed } = load('lib/coach-calendar-feed.ts') as typeof import('../../lib/coach-calendar-feed.ts');
  const answer = await readCoachFeed('tok', 'https://x') as Live;
  assert.equal(answer.kind, 'live');
  return { entries: byUid(answer.entries), read };
}

/** The house league coach's feed for a club in `zone`, recording the day it writes. */
async function leagueFeed(zone: string) {
  const read: string[] = [];
  const row = { id: 'seat', team_id: 't', user_id: 'u', accepted_at: 'x', removed_at: null, calendar_link_generation: 1, calendar_last_read_on: null };
  const update = { eq: () => update, is: () => update, or: async () => ({ error: null }) };
  const select = { eq: () => select, maybeSingle: async () => ({ data: row, error: null }) };
  const load = billingTestLoader({
    './supabase-admin': { supabaseAdmin: { from: () => ({ select: () => select, update: (v: { calendar_last_read_on: string }) => { read.push(v.calendar_last_read_on); return update; } }) } },
    './house-league-access': { houseLeagueCoachAccess: () => 'open' },
    './house-league-coach': {
      readCoachFeedTeam: async () => ({ card: { teamName: 'U9 Blue', orgName: 'Riverdale', orgId: 'o', orgSlug: 'riverdale', seasonSlug: 's', timeZone: zone }, season: {}, seasonId: 's', divisionId: 'd', schedulePublished: true }),
      readCoachFeedEvents: async () => [PLAYED, GAME],
    },
    './house-league-coach-invites': { coachTeamPath: () => '/team' },
    './club-events-server': { readListedEvents: async () => [BANQUET] },
    './coach-calendar-link': { calendarLinkSecret: () => 's', verifyCoachCalendarToken: () => ({ membershipId: 'seat', generation: 1 }), shouldRecordCalendarRead: () => true },
  });
  const { readLeagueCoachFeed } = load('lib/league-coach-calendar.ts') as typeof import('../../lib/league-coach-calendar.ts');
  const answer = await readLeagueCoachFeed('tok', 'https://x') as Live;
  assert.equal(answer.kind, 'live');
  return { entries: byUid(answer.entries), read };
}

/** The public team feed's entries for a club in `zone`. */
async function publicFeed(zone: string | undefined) {
  let sent: ICSInstantEventInput[] = [];
  const load = billingTestLoader({
    '@/lib/observability': { withObservability: (fn: unknown) => fn },
    '@/lib/db': { getOrganizationBySlug: async () => ({ id: 'o', name: 'Riverdale', ...(zone ? { timeZone: zone } : {}) }), getRepTeamBySlug: async () => ({ id: 't', name: '13U AAA' }) },
    '@/lib/app-origin': { resolveSameHostOrigin: () => 'https://x' },
    '@/lib/public-team-schedule': { getPublicTeamSchedule: async () => ({ teamName: '13U AAA', sport: null, entries: EVENTS }) },
    '@/lib/public-club-access': { publicClubRefusal: () => null },
    '@/lib/calendar-feed-response': { PUBLIC_FEED_CACHE: '', refusedFeedResponse: () => { throw new Error('refused'); }, calendarResponse: (p: { entries: ICSInstantEventInput[] }) => { sent = p.entries; return new Response(''); } },
  });
  const { GET } = load('app/[orgSlug]/teams/[teamSlug]/calendar/route.ts') as { GET: (r: Request, c: unknown) => Promise<Response> };
  await GET(new Request('https://x/a/teams/b/calendar'), { params: Promise.resolve({ orgSlug: 'riverdale', teamSlug: 'b' }) });
  return byUid(sent);
}

describe('2E: a team feed puts the club\'s events at the club\'s hour and names its zone', () => {
  it('the rep coach\'s feed: a 6:00 p.m. banquet and the arrival line, in Vancouver and unchanged in Toronto', async () => {
    freeze();
    const v = (await repFeed(VANCOUVER)).entries;
    assert.equal(v.get(BANQUET_UID)?.startsAtIso, '2027-01-16T01:00:00.000Z', '6:00 p.m. in Vancouver');
    assert.equal(v.get('game')?.description, 'Arrive by 10:30 p.m. (Pacific time)');
    for (const zone of EASTERN) {
      const t = (await repFeed(zone)).entries;
      assert.equal(t.get(BANQUET_UID)?.startsAtIso, '2027-01-15T23:00:00.000Z');
      assert.equal(t.get('game')?.description, 'Arrive by 10:30 p.m. (Eastern time)');
    }
  });
  it('the house league coach\'s feed: the same event, the same hours', async () => {
    freeze();
    assert.equal((await leagueFeed(VANCOUVER)).entries.get(BANQUET_UID)?.startsAtIso, '2027-01-16T01:00:00.000Z');
    assert.equal((await leagueFeed(TORONTO)).entries.get(BANQUET_UID)?.startsAtIso, '2027-01-15T23:00:00.000Z');
  });
  it('the public feed: the arrival names the zone, and an outside tournament falls on the day the team page shows', async () => {
    freeze();
    const v = await publicFeed(VANCOUVER);
    assert.equal(v.get('game')?.description, 'Arrive by 10:30 p.m. (Pacific time)');
    assert.deepEqual(v.get('tourney')?.allDay, { start: FRIDAY, end: FRIDAY });
    for (const zone of EASTERN) {
      const t = await publicFeed(zone);
      assert.equal(t.get('game')?.description, 'Arrive by 10:30 p.m. (Eastern time)');
      assert.deepEqual(t.get('tourney')?.allDay, { start: SATURDAY, end: SATURDAY });
    }
    assert.match(readCode('components/public/RepTeamPublicSchedule.tsx'), /scheduleDayLabel\(entry\.startsAt, timeZone\)/, 'the page\'s day');
  });
  it('a feed has no "today" window: a played game stays, a true instant is written as stored, in every zone', async () => {
    freeze();
    for (const zone of [VANCOUVER, TORONTO]) {
      for (const entries of [(await repFeed(zone)).entries, (await leagueFeed(zone)).entries, await publicFeed(zone)]) {
        assert.ok(entries.has('played'));
        assert.equal(entries.get('game')?.startsAtIso, GAME.startsAt);
      }
    }
  });
  it('the coach\'s downloaded file says what the subscription says, and the Schedule hands it the club\'s zone', () => {
    const file = (timeZone?: string) => byUid(coachScheduleCalendarEntries([GAME, TOURNEY] as unknown as CoachCalendarEvent[], { teamName: '13U AAA', sport: 'baseball', timeZone }));
    assert.equal(file(VANCOUVER).get('game')?.description, 'Arrive by 10:30 p.m. (Pacific time)');
    assert.deepEqual([...file()], [...file(TORONTO)]);
    const page = readCode('app/[orgSlug]/coaches/teams/[teamId]/schedule/page.tsx');
    assert.match(page, /const clubZone = useOrgTimeZone\(\);/);
    assert.match(page, /coachScheduleCalendarEntries\(events, \{[^}]*timeZone: clubZone,/);
  });
  it('the coach\'s file carries the club\'s events, entry for entry as the subscription does', async () => {
    const file = byUid(coachScheduleCalendarEntries([] as CoachCalendarEvent[], { teamName: '13U AAA', sport: 'baseball', clubEvents: [BANQUET], timeZone: VANCOUVER }));
    assert.deepEqual(file.get(BANQUET_UID), (await repFeed(VANCOUVER)).entries.get(BANQUET_UID));
    assert.equal(file.get(BANQUET_UID)?.title, '13U AAA · Banquet');
    assert.match(readCode('app/[orgSlug]/coaches/teams/[teamId]/schedule/page.tsx'), /coachScheduleCalendarEntries\(events, \{[^}]*\bclubEvents,/);
  });
  it('the gate read carries the club\'s zone to the feed', () => {
    const gate = readCode('lib/family-access.ts');
    assert.match(gate, /account_kind, time_zone, theme_preset/);
    assert.match(gate, /timeZone: orgTimeZone\(\{ timeZone: row\.time_zone \}\)/);
  });
});

describe('2E: the "last read" day is one day on both sides of each Subscribe window', () => {
  it('house league: the feed records the club\'s day, and the window compares with the club\'s day', async () => {
    freeze();
    assert.deepEqual((await leagueFeed(VANCOUVER)).read, [FRIDAY]);
    assert.deepEqual((await leagueFeed(TORONTO)).read, [SATURDAY]);
    assert.match(readCode('app/api/league/[orgSlug]/[seasonSlug]/team/[teamId]/calendar-link/route.ts'), /today: tournamentToday\(undefined, own\.timeZone\)/);
    assert.match(readCode('app/api/league/[orgSlug]/[seasonSlug]/team/[teamId]/calendar-link/route.ts'), /timeZone: team\.card\.timeZone \}/);
  });
  it('rep (pinned): the feed records Toronto\'s day for every club, as the coach\'s window reads it until Stage 4', async () => {
    freeze();
    assert.deepEqual((await repFeed(VANCOUVER)).read, [SATURDAY]);
    assert.match(readSource('lib/coach-calendar-feed.ts'), /tournamentToday\(\); \/\/ tz-default: the last-read day, which the coach's Subscribe window/);
    assert.match(readCode('app/api/coaches/[orgSlug]/teams/[teamId]/calendar-link/route.ts'), /today: tournamentToday\(\),/);
  });
});

describe('2E: a coach\'s all-day tournament stays on the coach\'s Schedule\'s day (pinned until Stage 4)', () => {
  it('a Vancouver coach\'s feed and file keep the typed Saturday; the Schedule still reads Toronto', () => {
    const [entry] = teamFeedEntries({ teamName: 'T', sport: null, reader: 'coach', events: [TOURNEY], timeZone: VANCOUVER });
    assert.deepEqual(entry.allDay, { start: SATURDAY, end: SATURDAY });
    assert.match(readSource('lib/export/team-feed-words.ts'), /tz-default: a coach's all-day span matches the coach's Schedule \(Stage 4 moves both\)/);
    assert.match(readCode('components/coaches/ScheduleCalendarViews.tsx'), /tournamentSpan\(event\)/);
  });
  it('the organizer\'s games keep the overlay\'s clock, named', () => {
    assert.match(readSource('lib/coach-calendar-feed.ts'), /tz-default: a game's clock is the HOST club's/);
  });
});

describe('2E: the printable rules state the club\'s time and day', () => {
  const stamp = '2027-01-16T06:00:00.000Z';
  it('the stamp', () => {
    assert.equal(rulesStampLine(stamp, VANCOUVER), 'Rules as of Fri, Jan 15, 2027, 11:00 p.m.');
    assert.equal(rulesStampLine(stamp), 'Rules as of Sat, Jan 16, 2027, 1:00 a.m.');
    assert.equal(rulesStampLine(stamp), rulesStampLine(stamp, TORONTO));
    assert.match(readCode('lib/export/rules-pdf.ts'), /rulesStampLine\(opts\.stampedAt, settings\.timeZone\)/);
  });
  it('the footer\'s "Exported" day', () => {
    freeze();
    assert.equal(footerParts({ ...DEFAULT_PDF_SETTINGS, timeZone: VANCOUVER })[0], `Exported: ${FRIDAY}`);
    assert.equal(footerParts({ ...DEFAULT_PDF_SETTINGS, timeZone: TORONTO })[0], `Exported: ${SATURDAY}`);
    assert.equal(footerParts(DEFAULT_PDF_SETTINGS)[0], `Exported: ${SATURDAY}`, 'no zone = Toronto');
    assert.equal(readCode('lib/export/pdf.ts').match(/tournamentToday\(undefined, settings\.timeZone\)/g)?.length, 2, 'both footers');
  });
  it('the route hands the club\'s zone to the band\'s day and to the paper', () => {
    const route = readCode('app/[orgSlug]/[tournamentSlug]/rules/pdf/route.ts');
    assert.match(route, /const timeZone = orgTimeZone\(org\);/);
    assert.match(route, /publicFrameBand\(org, tournament, tournamentToday\(undefined, timeZone\), false\)/);
    assert.match(route, /\.\.\.DEFAULT_PDF_SETTINGS, timeZone,/);
  });
  it('every other PDF keeps Toronto\'s day until its report does (pinned: Stage 4 adds the zone to the resolver)', () => {
    assert.doesNotMatch(readCode('lib/export/resolve-pdf-settings.ts'), /timeZone/);
  });
  it('a file name takes the club\'s day only when handed it', () => {
    freeze();
    assert.equal(buildFilename({ dataset: 'x' }, 'csv', VANCOUVER), `x-${FRIDAY}.csv`);
    assert.equal(buildFilename({ dataset: 'x' }, 'csv'), `x-${SATURDAY}.csv`);
  });
});

describe('2E: the tryouts share image agrees with the tryout page', () => {
  /** One tryout, Fri 11:30 p.m. in Vancouver. */
  const LATE = { id: 'd', startsAt: '2027-01-16T06:30:00.000Z', endsAt: null, status: 'scheduled', location: null } as unknown as TryoutDay;
  async function card(zone: string | undefined, day: TryoutDay = LATE) {
    let said: { badge: string | null; sub: string | null } | null = null;
    const load = billingTestLoader({
      '@/lib/public-club-page': { resolvePublicClub: async () => ({ id: 'o', name: 'Riverdale', ...(zone ? { timeZone: zone } : {}) }) },
      '@/lib/club-page-meta': { getClubTeam: async () => ({ id: 't', name: '15U AAA' }), getClubTeamSeasons: async () => [] },
      '@/lib/club-tryouts': { readTeamTryout: async (_t: unknown, _s: unknown, today: string, timeZone?: string) => ({
        season: { year: 2027, name: '2027' }, standing: tryoutStandingOf({ isArchived: false, season: { tryoutOpen: false }, days: [day], today, timeZone }),
      }) },
      '@/lib/club-share-card-image': { SHARE_CARD_SIZE: {}, SHARE_CARD_TYPE: '', neutralShareCard: () => { throw new Error('neutral'); }, clubShareCard: (_o: unknown, t: typeof said) => { said = t; } },
    });
    const image = load('app/[orgSlug]/teams/[teamSlug]/tryouts/opengraph-image.tsx') as { default: (p: unknown) => Promise<unknown> };
    await image.default({ params: Promise.resolve({ orgSlug: 'riverdale', teamSlug: 't' }) });
    return said as unknown as { badge: string; sub: string };
  }
  it('the first day is the club\'s day', async () => {
    freeze();
    assert.match((await card(VANCOUVER)).sub, /from Fri, Jan 15$/);
    for (const zone of EASTERN) assert.match((await card(zone)).sub, /from Sat, Jan 16$/);
  });
  it('the state is read on the club\'s day: Friday\'s 7:00 p.m. tryout is not finished at 11:00 p.m. Friday', async () => {
    freeze();
    const friday = { ...LATE, startsAt: '2027-01-16T02:00:00.000Z' } as TryoutDay; // Fri 9:00 p.m. Toronto, Fri 7:00 p.m. Vancouver
    assert.match((await card(VANCOUVER, friday)).sub, /from Fri, Jan 15$/);
    for (const zone of EASTERN) assert.match((await card(zone, friday)).sub, /finished Fri, Jan 15$/);
  });
  it('a finished tryout is dated by the club\'s day', async () => {
    mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-18T18:00:00Z') });
    assert.match((await card(VANCOUVER)).sub, /finished Fri, Jan 15$/);
    for (const zone of EASTERN) assert.match((await card(zone)).sub, /finished Sat, Jan 16$/);
  });
  it('the title\'s alt text is given the same zone', () => {
    assert.match(readCode('app/[orgSlug]/teams/[teamSlug]/tryouts/tryout-metadata.ts'), /tryoutCardFor\(\{[^}]*timeZone: zone \}\)\.alt/);
  });
});

describe('2E: what waits for its partner on Toronto\'s clock (pinned, never silently)', () => {
  const DOC: ScheduleDocInput = {
    name: 'Winter dome', startsOn: FRIDAY, endsOn: SATURDAY, teams: [{ id: 'a', name: '13U AAA', groupName: null }], datesOff: [],
    places: [{ venueId: 'v', venueName: 'Dome', facilities: [{ id: 'f', name: 'Field 1' }] }],
    slots: [{ key: 'k', venueId: 'v', facilityId: 'f', day: SATURDAY, weekday: 6, startClock: '02:30', endClock: '03:30', startsAt: '2027-01-16T07:30:00Z', endsAt: '2027-01-16T08:30:00Z', teamIds: ['a'], weight: 1, prime: false, heldBy: null }],
  };
  it('the printed club schedule prints the day the schedule screen hands it, and says Eastern', () => {
    assert.match(clubScheduleDocument(DOC).groups[0].label, /^Sat, Jan 16, 2027/);
    assert.match(scheduleNotes(DOC)[0], /Eastern/);
    assert.match(readCode('lib/club-schedule-view.ts'), /utcToZonedInputs\(s\.startsAt\)/, 'the screen\'s own clock');
  });
  it('the coach\'s Schedule spreadsheet keeps the day the Schedule shows', () => {
    assert.equal(coachScheduleSheetRows([GAME] as unknown as CoachCalendarEvent[])[0].date, SATURDAY);
  });
  it('each waiting file still shows its calls in the report: not listed as converted, nothing opted out', () => {
    const list = JSON.parse(readSource('scripts/.org-time-zone-converted.json')).files as string[];
    for (const f of ['lib/club-calendar.ts', 'lib/club-schedule-document.ts', 'lib/permit-use-workbook.ts', 'lib/export/club-schedule-export.ts', 'lib/export/schedule-calendar.ts']) {
      const src = readSource(f);
      assert.ok(!list.includes(f), f);
      assert.ok(zoneLessCalls(src, f).length > 0, f);
      assert.doesNotMatch(src, /tz-default/, f);
    }
  });
  it('a notice\'s "ends tonight" is one clock end to end: moved alone, the line would contradict the club\'s own window', () => {
    const now = new Date(NOW).toISOString();
    const line = (written?: string, read?: string) => noticeSmallLine({ postedAt: now, endsAt: noticeEndsAt({ kind: 'tonight' }, now, written)! }, now, read);
    assert.match(line(), /ends tonight$/);
    assert.match(line(VANCOUVER, VANCOUVER), /ends tonight$/, 'both sides moved: right');
    assert.match(line(undefined, VANCOUVER), /ends tomorrow at 10:00 p\.m\.$/, 'the reader alone: not what the club chose');
  });
  it('the public frame leaves the notice and the closure strip on Toronto, naming why; its partners do too', () => {
    const frame = readSource('lib/club-frame-data.ts');
    assert.match(frame, /noticeSmallLine\(liveNotice, nowIso\), \/\/ tz-default: the club's own notice window \(ClubNotice\)/);
    assert.match(frame, /closureStrip\(closures, nowIso\), \/\/ tz-default: the Close a place window's preview \(Stage 4\) and org_place_closure_press \(Stage 3b\)/);
    assert.match(readCode('app/api/admin/public-site/notice/route.ts'), /noticeEndsAt\(ends, postedAt\)/);
    assert.match(readCode('app/[orgSlug]/admin/public-site/ClubNotice.tsx'), /noticeSmallLine\(live, nowIso\)/);
    assert.match(readCode('lib/place-closure-window.ts'), /closureStrip\(\[\.\.\.live, \.\.\.chosen\], nowIso\)/);
    assert.equal(closureStrip([], new Date(NOW).toISOString()), null);
  });
});

describe('2E: the calendar button on a tournament\'s public pages saves the hosting club\'s hour', () => {
  const HOME = '11111111-1111-4111-8111-111111111111';
  const AWAY = '22222222-2222-4222-8222-222222222222';
  const game = (over: object) => ({ id: 'g1', date: '2027-07-03', time: '14:00', divisionId: 'd', homeTeamId: HOME, awayTeamId: AWAY, location: 'Diamond 1', status: 'scheduled', isPlayoff: false, ...over });
  const input = (timeZone: string, games: object[] = [game({})]) => ({
    team: { id: HOME, name: 'Hawks' }, games, teams: [{ id: HOME, name: 'Hawks' }, { id: AWAY, name: 'Owls' }], divisions: [{ id: 'd', name: '13U' }],
    tournamentName: 'Summer Classic', orgSlug: 'riverdale', tournamentSlug: 'summer', timeZone,
  }) as unknown as TeamCalendarInput;

  it('2:00 p.m. is 2:00 p.m. at the club, summer and winter, and the notes name the clock', () => {
    const [toronto] = teamScheduleEntries(input(TORONTO));
    assert.equal(toronto.startsAtIso, '2027-07-03T18:00:00.000Z');
    assert.equal(toronto.description, 'Summer Classic\n13U\n2:00 p.m. (Eastern time)');
    const [vancouver] = teamScheduleEntries(input(VANCOUVER));
    assert.equal(vancouver.startsAtIso, '2027-07-03T21:00:00.000Z');
    assert.match(vancouver.description ?? '', /\(Pacific time\)$/);
    assert.equal(teamScheduleEntries(input(TORONTO, [game({ date: '2027-01-16', time: '14:00:00' })]))[0].startsAtIso, '2027-01-16T19:00:00.000Z');
  });
  it('a game lasts its own length, else its division\'s, else the event\'s, else 90 minutes', async () => {
    const minutes = (over: Partial<TeamCalendarInput>, own: number | null = null) =>
      Math.round((teamScheduleEntries({ ...input(TORONTO, [game({ durationMinutes: own })]), ...over })[0].durationHours ?? 0) * 60);
    const divisions = [{ id: 'd', name: '13U', settings: { game_duration_minutes: 75 } }] as unknown as TeamCalendarInput['divisions'];
    assert.equal(minutes({ divisions, eventMinutes: 60 }, 105), 105);
    assert.equal(minutes({ divisions, eventMinutes: 60 }), 75);
    assert.equal(minutes({ eventMinutes: 60 }), 60);
    assert.equal(minutes({}), 90);
    const file = await composeICSFromInstants(teamScheduleEntries(input(TORONTO, [game({ durationMinutes: 105 })])), 'Hawks');
    assert.match(file ?? '', /DURATION:PT1H45M/);
  });
  it('the file itself is the same whatever zone the phone is in', async () => {
    const before = process.env.TZ;
    try {
      for (const device of [TORONTO, VANCOUVER, 'Asia/Tokyo']) {
        process.env.TZ = device;
        const file = await composeICSFromInstants(teamScheduleEntries(input(TORONTO)), 'Hawks');
        assert.match(file ?? '', /DTSTART:20270703T180000Z/, device);
        assert.match(file ?? '', /UID:g1@fieldlogichq\.ca/);
      }
    } finally {
      if (before === undefined) delete process.env.TZ; else process.env.TZ = before;
    }
  });
  it('a game with no time is all day on its day; a cancelled one stays, marked; another team\'s is left out', async () => {
    const entries = teamScheduleEntries(input(TORONTO, [game({ id: 'untimed', time: null }), game({ id: 'off', status: 'cancelled' }), game({ id: 'other', homeTeamId: AWAY, awayTeamId: AWAY })]));
    assert.deepEqual(entries.map(e => e.uid).sort(), ['off', 'untimed']);
    const file = await composeICSFromInstants(entries, 'Hawks') ?? '';
    assert.match(file, /DTSTART;VALUE=DATE:20270703/);
    assert.match(file, /DTEND;VALUE=DATE:20270704/);
    assert.match(file, /STATUS:CANCELLED/);
    assert.equal(entries.find(e => e.uid === 'untimed')?.description, 'Summer Classic\n13U');
  });
  it('both pages hand it the club\'s zone, and the device-time builder is gone', () => {
    // Bounded to the one call: a wider match would run on to the page's next `timeZone: zone`.
    for (const f of ['components/public/PublicSchedule.tsx', 'components/public/PublicTeamPage.tsx']) {
      const code = readCode(f);
      const at = code.indexOf('downloadTeamScheduleICS({');
      assert.ok(at > 0, f);
      assert.match(code.slice(at, code.indexOf('})', at) + 2), /orgSlug, tournamentSlug, timeZone: zone, eventMinutes: (tournament\.settings\?\.game_duration_minutes|data\.gameDurationMinutes) \}\)$/, f);
    }
    assert.doesNotMatch(readCode('lib/export/ics.ts'), /downloadICS\(/);
  });
});

describe('2E: the check holds every converted file', () => {
  it('lists them', () => {
    const list = JSON.parse(readSource('scripts/.org-time-zone-converted.json')).files as string[];
    for (const f of ['app/[orgSlug]/[tournamentSlug]/rules/pdf/route.ts', 'app/[orgSlug]/teams/[teamSlug]/calendar/route.ts', 'app/[orgSlug]/teams/[teamSlug]/tryouts/opengraph-image.tsx',
      'app/api/league/[orgSlug]/[seasonSlug]/team/[teamId]/calendar-link/route.ts', 'lib/club-frame-data.ts', 'lib/club-notice.ts', 'lib/club-share.ts', 'lib/coach-calendar-feed.ts',
      'lib/export/pdf.ts', 'lib/export/rules-pdf.ts', 'lib/export/table.ts', 'lib/export/team-feed-words.ts', 'lib/family-access.ts', 'lib/league-coach-calendar.ts', 'lib/team-calendar.ts']) {
      assert.ok(list.includes(f), f);
    }
  });
});
