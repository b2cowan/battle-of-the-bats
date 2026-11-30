/**
 * BOARD READY STAGE 5, PART 3, SESSION 2 — THE PUBLIC EVENT PAGE AND THE PUBLIC SEASON ROW (plan BOARD_READY_PLAN.md §5 Stage 5,
 * "Part 3 Session 1 drawn", rulings 2, 3, 4, 7 and 8 ruled A 2026-11-28; mig 568). Proved here:
 *   · ruling 2: the address's shape and the database's rule (made the first time an event is Everyone, never changed, a deleted
 *     event's address never given out again); "events" is a section of the club site; a tournament can't take a section word;
 *   · ruling 3: the page's states (coming, cancelled, ended from the day after the last day) and that every address that shows
 *     nothing comes through one null — a Club staff event, a deleted or unknown one, no Events, the hold;
 *   · ruling 4: the card and the preview line (names and the day, never About), the sitemap and the index (coming only);
 *   · ruling 7 (E11): the season row is the families' listing read with the public audience, an Everyone event only;
 *   · ruling 8: Shown to opens with neither picked; the Name helper.
 * The hold's side (a held Events is page-not-found on every plan) is events-switch-guard.test.ts's.
 */
import './_events-open-for-test.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { eventIsSearchable, eventPagePath, eventPreviewLine, isEventSlug, publicEventState, PUBLIC_EVENT_WORDS as W } from '../../lib/club-event-public.ts';
import { clubSitemapPaths, eventCard, shareCardPath } from '../../lib/club-share.ts';
import { eventReaches } from '../../lib/club-event-team-row.ts';
import { isClubSectionWord, showsOrgPublicChrome, showsTournamentChrome } from '../../lib/consumer-routes.ts';
import { clubNotFoundFace } from '../../lib/club-not-found-face.ts';
import { publicClubRefusal, type PublicClubAccessOrg } from '../../lib/public-club-access.ts';
import { checkEventDraft, FREE_PRICE_DRAFT } from '../../lib/club-events.ts';
import { EVENTS_WORDS } from '../../lib/club-events-words.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p.replace(/\\/g, '/')];
});
const MIG = read('supabase/migrations/568_a_club_event_has_a_public_address.sql');
const PAGE = 'app/[orgSlug]/events/[eventSlug]/page.tsx';
const CARD = 'app/[orgSlug]/events/[eventSlug]/opengraph-image.tsx';

const banquet = { startsOn: '2027-06-26', endsOn: '2027-06-26', location: 'Riverdale Legion Hall', cancelledAt: null as string | null };

describe('ruling 2: the address', () => {
  it('is lower-case words and digits joined by single hyphens, as the database makes it', () => {
    for (const ok of ['year-end-banquet-2027', 'year-end-banquet-2027-2', 'event-2027', 'agm-2027']) assert.ok(isEventSlug(ok), ok);
    for (const bad of ['', 'Year-End-2027', 'year--end', '-agm', 'agm-', 'a b', 'agm/2027', 'x'.repeat(101), "o'brien-night"]) {
      assert.ok(!isEventSlug(bad), bad);
    }
    assert.equal(eventPagePath('year-end-banquet-2027'), '/events/year-end-banquet-2027');
  });
  it('is made by the database the first time the event is Everyone, never changed, and never given out again', () => {
    assert.match(MIG, /after insert or update of shown_to on public\.club_events/, 'made when it is first Everyone (added, or changed to)');
    assert.match(MIG, /if new\.shown_to <> 'everyone' then\s+return new;/, 'a Club staff event gets none');
    assert.match(MIG, /if exists \(select 1 from club_event_addresses where event_id = new\.id\) then\s+return new;/, 'never remade');
    assert.match(MIG, /event_id\s+uuid references public\.club_events\(id\) on delete set null/, 'a deleted event\'s address stays taken');
    assert.match(MIG, /primary key \(org_id, slug\)/, 'one address a club, ever');
    // /legal SHOULD 1 (owner 2026-11-29): a deleted event's address keeps no words of it, and stays taken.
    assert.match(MIG, /new\.slug := 'gone-' \|\| md5\(old\.slug\);/);
    assert.match(MIG, /before update of event_id on public\.club_event_addresses/);
    assert.match(MIG, /slug = 'gone-' \|\| md5\(v_slug\)\) then/, 'the "-2" loop sees a deleted address as taken');
    assert.match(MIG, /v_slug := v_base \|\| '-' \|\| v_n::text;/, 'a second of the name that year is "-2"');
    assert.match(MIG, /extract\(year from p_starts_on\)/, 'the first day\'s year');
    assert.match(MIG, /pg_advisory_xact_lock/, 'two at once take turns');
    assert.match(MIG, /revoke all on public\.club_event_addresses from anon, authenticated;/);
    assert.match(MIG, /set search_path = public, pg_temp/);
    // A rename or a new day never touches it: nothing but the trigger writes the table.
    const writers = walk('lib').concat(walk('app')).filter(f => /\.(ts|tsx)$/.test(f) && /from\('club_event_addresses'\)\s*\.(insert|update|upsert|delete)/.test(code(f)));
    assert.deepEqual(writers, []);
  });
  it('"events" is a section of the club site (its frame, its not-found), on the club\'s own address too', () => {
    assert.ok(showsOrgPublicChrome('/riverdale/events/year-end-banquet-2027'));
    assert.ok(!showsTournamentChrome('/riverdale/events/year-end-banquet-2027'), 'never a tournament called "events"');
    assert.deepEqual(clubNotFoundFace('/riverdale/events/nope-2027', { slug: 'riverdale', siteOpen: true }), { face: 'in-club', variant: 'page' });
    assert.match(code('lib/club-host.ts'), /'archives', 'events', 'league'/);
  });
  it('a tournament can no longer take any section word as its address, at every door', () => {
    for (const w of ['events', 'Events', 'teams', 'news', 'league', 'tryouts', 'about', 'admin', 'coaches']) assert.ok(isClubSectionWord(w), w);
    for (const w of ['spring-cup', 'events-2027', 'eventsx']) assert.ok(!isClubSectionWord(w), w);
    assert.match(code('app/api/admin/setup-tournament/route.ts'), /if \(isClubSectionWord\(slug\)\) return Response\.json\(\{ error: SECTION_WORD_REFUSAL \}, \{ status: 409 \}\);/);
    assert.match(code('app/api/admin/tournaments/[tournamentId]/clone/route.ts'), /if \(isClubSectionWord\(slug\)\) return json\(\{ error: SECTION_WORD_REFUSAL \}, 409\);/);
    const route = code('app/api/admin/tournaments/route.ts');
    assert.match(route, /if \(isClubSectionWord\(String\(data\.slug\)\)\) \{\s*return new Response\(JSON\.stringify\(\{ available: false \}\)/, 'the address check');
    // A changed address only: the settings page re-sends the stored one on every save (/review 2026-11-29).
    assert.match(route, /if \(isClubSectionWord\(slug\)\) \{[\s\S]{0,200}?if \(stored\?\.slug !== slug\) return Response\.json\(\{ error: SECTION_WORD_REFUSAL \}, \{ status: 409 \}\);/, 'a changed address');
  });
});

describe('ruling 3: the page\'s states, and one page-not-found for every address that shows nothing', () => {
  it('coming, cancelled, and ended from the day after the last day (ended wins over cancelled)', () => {
    assert.equal(publicEventState(banquet, '2027-06-01'), 'coming');
    assert.equal(publicEventState(banquet, '2027-06-26'), 'coming', 'the day itself');
    assert.equal(publicEventState(banquet, '2027-06-27'), 'ended');
    assert.equal(publicEventState({ ...banquet, cancelledAt: '2027-06-01T12:00:00Z' }, '2027-06-20'), 'cancelled');
    assert.equal(publicEventState({ ...banquet, cancelledAt: '2027-06-01T12:00:00Z' }, '2027-06-27'), 'ended');
    assert.equal(publicEventState({ ...banquet, endsOn: '2027-06-27' }, '2027-06-27'), 'coming', 'several days: until the last');
  });
  it('the words', () => {
    assert.equal(W.cancelled('Riverdale Minor Ball'), 'Cancelled. Riverdale Minor Ball cancelled this event.');
    assert.equal(W.endedTitle, 'This event has ended');
    assert.equal(W.endedLine('Riverdale Minor Ball'), 'See what’s coming up at Riverdale Minor Ball.');
    assert.equal(W.home('Riverdale Minor Ball'), 'Riverdale Minor Ball home');
  });
  it('the public read is an Everyone event of a club whose plan carries Events, or null', () => {
    assert.equal(eventReaches({ shownTo: 'staff' }, 'public'), false);
    assert.equal(eventReaches({ shownTo: 'everyone' }, 'public'), true);
    const lib = code('lib/club-events-server.ts');
    const pub = lib.slice(lib.indexOf('export async function readPublicEvent'), lib.indexOf('export async function readSearchableEventAddresses'));
    assert.match(pub, /if \(publicClubRefusal\(org, 'events'\) \|\| !isEventSlug\(slug\)\) return null;/);
    assert.match(pub, /return event && eventReaches\(\{ shownTo: event\.shown_to \}, 'public'\) \? mapRow\(event\) : null;/);
    // The page: the club's page rule first, then the read; anything else is notFound(), the same for every reason.
    const page = code(PAGE);
    assert.ok(page.indexOf("await requirePublicClubPage(orgSlug, 'events');") < page.indexOf('await readClubEventPage(orgSlug, eventSlug);'));
    assert.match(page, /if \(!found\) notFound\(\);/);
    assert.equal((page.match(/notFound\(\)/g) ?? []).length, 1, 'one way to show nothing');
  });
  it('a plan without Events (League, a tournament plan) and a closed site are refused by the page rule', () => {
    const club = (planId: string, isPublic = true) => ({ planId, subscriptionStatus: 'active', enabledAddons: [], isPublic, accountKind: 'organization' } as unknown as PublicClubAccessOrg);
    assert.equal(publicClubRefusal(club('club'), 'events'), null);
    assert.equal(publicClubRefusal(club('club_large'), 'events'), null);
    assert.equal(publicClubRefusal(club('tournament'), 'events'), 'not-in-plan');
    assert.equal(publicClubRefusal(club('club', false), 'events'), 'site-closed');
  });
  it('the page shows no one: no roster, child, instructor or staff, and never who signed up', () => {
    // Session 3 rewrote this deliberately: the page carries the sign-up's box (a count, computed live), never a person.
    for (const f of ['components/public/ClubEventPageView.tsx', PAGE, 'lib/club-event-public-server.ts']) {
      assert.doesNotMatch(code(f), /roster|registration|player|athlete|instructor|coach/i, f);
      assert.doesNotMatch(code(f), /club_event_signup_people|first_name|last_name|contact_name|contact_email|readPeople\b/, f);
    }
  });
});

describe('ruling 4: the card, the preview line, the sitemap and the index', () => {
  it('the card is the event\'s name over its day and the club; the preview line is the day and the place, never About', () => {
    const card = eventCard('Riverdale Minor Ball', { name: 'Year-end banquet', startsOn: '2027-06-26', endsOn: '2027-06-26' });
    assert.deepEqual(card, { badge: null, title: 'Year-end banquet', sub: 'Sat, Jun 26, 2027 · Riverdale Minor Ball', alt: 'Year-end banquet, Riverdale Minor Ball' });
    assert.equal(eventPreviewLine(banquet), 'Sat, Jun 26, 2027 at Riverdale Legion Hall');
    assert.equal(shareCardPath.event('riverdale', 'year-end-banquet-2027', { name: 'Year-end banquet', startsOn: '2027-06-26', endsOn: '2027-06-26' }),
      '/riverdale/events/year-end-banquet-2027/opengraph-image?v=Year-end%20banquet%7C2027-06-26%7C2027-06-26', 'a rename or a new day is a new card');
    assert.equal(shareCardPath.event('riverdale', 'nope-2027', null), '/riverdale/events/nope-2027/opengraph-image');
    assert.doesNotMatch(code(PAGE), /description: [^,\n]*about/i, 'never About');
  });
  it('only a coming event is searchable; the rest are not indexed', () => {
    assert.ok(eventIsSearchable('coming'));
    assert.ok(!eventIsSearchable('cancelled'));
    assert.ok(!eventIsSearchable('ended'));
    assert.match(code(PAGE), /return state && eventIsSearchable\(state\) \? meta : \{ \.\.\.meta, robots: \{ index: false, follow: false \} \};/);
  });
  it('the card route: the neutral card for every address that shows nothing, the club\'s once ended', () => {
    const card = code(CARD);
    assert.match(card, /if \(!found \|\| found\.org\.isPreview\) return neutralShareCard\(\);/);
    assert.match(card, /=== 'ended' \? await clubHomeCard\(org\) : eventCard\(org\.name, e\)/);
    assert.match(card, /export const dynamic = 'force-dynamic';/);
    assert.doesNotMatch(card, /roster|registration|player|athlete|photo/i);
  });
  it('the sitemap lists each coming Everyone event, after the club\'s own pages', () => {
    assert.deepEqual(clubSitemapPaths({ orgSlug: 'riverdale', teamSlugs: [], openTryoutSlugs: [], tryoutsPage: false, eventSlugs: ['year-end-banquet-2027'] }),
      ['/riverdale/events/year-end-banquet-2027']);
    const lib = code('lib/club-events-server.ts');
    const map = lib.slice(lib.indexOf('export async function readSearchableEventAddresses'));
    assert.match(map, /if \(!eventReaches\(e, 'public'\) \|\| publicEventState\(e, today\) !== 'coming'\) continue;/);
    assert.match(code('lib/directory.ts'), /const eventClubs = \(orgRows \?\? \[\]\)\.filter\(o => asks\(o, a => publicClubRefusal\(a, 'events'\) === null\)\);/);
    assert.match(code('lib/directory.ts'), /readSearchableEventAddresses\(eventClubs\.map\(o => o\.id\), today\)/);
  });
});

describe('ruling 7 (E11): the public season row', () => {
  it('is the families\' listing read with the public audience, only in a published division, never a copy', () => {
    const page = code('app/[orgSlug]/league/[seasonSlug]/schedule/page.tsx');
    assert.match(page, /const eventsRead = activeDivision\s*\? readSeasonEventRows\(org, season\.id, activeDivision\.id\)/);
    assert.match(page, /const bookings = withClubEvents\(gameBookings, coming \? \[\] : eventRows\);\s*const \{ earlier, ahead \} = seasonWeeks\(bookings, today\);/,
      'a week holding only an event gets its heading');
    assert.doesNotMatch(page, /from\('club_event/);
    assert.match(code('components/public/ClubEventScheduleRow.tsx'), /<GameStatusPill state="cancelled" \/>/, 'the games\' Cancelled pill');
  });
});

describe('ruling 8 and the /legal helper: the event window', () => {
  it('Shown to opens with neither picked, and Add event asks for it', () => {
    assert.match(code('components/admin/kit/club/events/EventWindow.tsx'), /venueId: '', shownTo: '', about: '',/);
    const checked = checkEventDraft({ name: 'Banquet', kind: 'banquet', startsOn: '2027-06-26', endsOn: '', severalDays: false, allDay: true,
      startTime: '', endTime: '', venueId: 'v', shownTo: '', about: '', signupsOn: false, signupSpots: '', signupClosesOn: '', ...FREE_PRICE_DRAFT });
    assert.ok(!checked.ok && checked.errors.shownTo === 'Choose who it’s shown to.');
  });
  it('the Name helper says the name is public', () => {
    assert.equal(EVENTS_WORDS.window.nameHint, 'This name is public. Don’t use a child’s name.');
    assert.match(code('components/admin/kit/club/events/EventWindow.tsx'), /<p className=\{ck\.hint\} id="ev-name-hint">\{W\.window\.nameHint\}<\/p>/);
  });
  it('the event page\'s Public page fact: the link for an Everyone event, "None…" for a Club staff one', () => {
    const page = code('components/admin/kit/club/events/EventPage.tsx');
    assert.match(page, /<PublicPageFact slug=\{slug\} path=\{e\.shownTo === 'everyone' \? data\?\.publicPath \?\? null : null\} \/>/);
    assert.match(page, /const link = publicHref\(origin, slug, path\);/, 'the club\'s own web address while it is handed out');
    assert.equal(EVENTS_WORDS.page.publicPageNone, 'None. A Club staff event isn’t on your public site.');
  });
});
