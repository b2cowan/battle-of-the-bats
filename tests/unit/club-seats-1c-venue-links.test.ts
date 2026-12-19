/**
 * CLUB SEATS STAGE 1, SESSION 1C — A VENUE'S NAME IS A LINK TO ITS PAGE (owner rulings 4 and 7, 2026-12-18).
 *
 * Ruling 4: wherever the club admin reads a club venue's name (and the thing named is not already one whole link or button),
 * the name opens `/{org}/admin/permits/venues/{id}`, at the week holding the booking's day. Ruling 7: someone who cannot open
 * venues reads the SAME words as plain text, and so does any place that is not a club venue (no id).
 *
 *   1. ONE component, `VenueName`: gated by `usePermitsLink`, addressed by `venuePageHref`, plain words without an id.
 *   2. Every read site renders it.
 *   3. A row that is already one button or link, a sentence, a checkbox label or a form never does.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';

const VENUE_NAME = 'components/admin/kit/club/VenueName.tsx';

/** Every site that draws a venue's name as a link — and the one thing each is pinned to. */
const SITES: [file: string, note: string][] = [
  ['components/admin/kit/club/ClubCalendarViews.tsx', 'the Week card and the booking window'],
  ['app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx', 'the schedule page head fact, Place'],
  ['components/admin/kit/club/schedules/ScheduleGrid.tsx', 'the grid row header'],
  ['components/admin/kit/club/schedules/ScheduleWindows.tsx', 'the slot window'],
  ['app/[orgSlug]/admin/schedules/page.tsx', 'the Schedules list, desktop cell'],
  ['components/admin/kit/club/league/schedule/GameWindow.tsx', 'the game window, read side'],
  ['components/admin/kit/club/league/practices/PracticeWindow.tsx', 'the practice window, read side'],
  ['app/[orgSlug]/admin/permits/page.tsx', 'the Permits list, desktop Where column'],
  ['components/admin/kit/club/PermitWindows.tsx', 'the permit window rows'],
  ['components/admin/kit/club/events/EventPage.tsx', 'the event page About fact'],
  ['components/admin/kit/club/events/EventWindow.tsx', 'the event window, read side'],
  ['app/[orgSlug]/admin/rep-teams/teams/[teamId]/schedule/page.tsx', 'the team event window'],
  ['app/[orgSlug]/admin/house-league/seasons/[seasonId]/club-schedule/[scheduleId]/page.tsx', 'the season’s club schedule row header'],
];

/** Rows that are one button or link, sentences, labels and forms: the name stays words. */
const NEVER: [file: string, why: string][] = [
  ['components/admin/kit/club/league/schedule/SeasonScheduleViews.tsx', 'rows are one button each'],
  ['components/admin/kit/club/events/EventsScreen.tsx', 'list rows are one button each'],
  ['components/admin/kit/club/league/time/HouseLeagueTimeWindow.tsx', 'its own-venue name is a button opening that venue’s own time'],
  ['components/admin/kit/club/schedules/ScheduleOverview.tsx', 'overview patterns are whole links'],
  ['components/admin/kit/club/ClubHubKit.tsx', 'the Overview cards are whole links'],
  ['components/admin/kit/club/schedules/FindTheTime.tsx', 'checkbox labels'],
  ['components/admin/kit/club/events/MoveEventWindow.tsx', 'a sentence: "Now: …"'],
  ['components/admin/kit/club/places/ClosePlaceWindow.tsx', 'a form'],
  ['components/admin/kit/club/schedules/NewScheduleWindow.tsx', 'a form'],
  ['components/admin/kit/club/league/practices/PracticeFormWindow.tsx', 'a form'],
  ['components/venue/WhereField.tsx', 'a form field'],
  ['app/[orgSlug]/admin/calendar/page.tsx', 'the calendar page holds no venue name of its own'],
];

describe('1. VenueName is one component, gated and plain without an id', () => {
  const code = readCode(VENUE_NAME);
  it('is gated by usePermitsLink and addressed by venuePageHref', () => {
    assert.match(code, /usePermitsLink\(\)/);
    assert.match(code, /venuePageHref\(/);
  });
  it('renders the same words as plain text without an id or without the right to open venues', () => {
    assert.match(code, /if \(!venueId \|\| !permitsLink[^)]*\) return <>\{name\}<\/>/);
  });
  it('links through next/link in the kit’s name-link style', () => {
    assert.match(code, /import Link from 'next\/link'/);
    assert.match(code, /repKit\.nameLink/);
  });
});

describe('2. every read site renders VenueName', () => {
  for (const [file, note] of SITES) {
    it(`${file} — ${note}`, () => {
      assert.match(readCode(file), /<VenueName\b/);
    });
  }
});

describe('3. the rows that are already one button or link keep the words plain', () => {
  for (const [file, why] of NEVER) {
    it(`${file} has no VenueName (${why})`, () => {
      assert.doesNotMatch(readCode(file), /VenueName\b/);
    });
  }
  it('the calendar’s phone row and List rows (one button each) have none; only the Week card and the window do', () => {
    const code = readCode('components/admin/kit/club/ClubCalendarViews.tsx');
    const slice = (from: string, to: string) => code.slice(code.indexOf(from), code.indexOf(to));
    assert.doesNotMatch(slice('function PhoneRow(', 'function DayCloud('), /VenueName/);
    const list = code.slice(code.indexOf('export function ListView('));
    assert.doesNotMatch(list.slice(0, list.indexOf('\nexport function ', 10) > 0 ? list.indexOf('\nexport function ', 10) : list.length), /VenueName/);
  });
  it('the Week card keeps one button that opens the window, covering the card, the venue link sitting above it', () => {
    const code = readCode('components/admin/kit/club/ClubCalendarViews.tsx');
    const card = code.slice(code.indexOf('function BookingCard('), code.indexOf('function PhoneRow('));
    assert.match(card, /className=\{cal\.cardOpen\}[^>]*onClick=\{\(\) => onOpen\(b\)\}/);
    assert.match(card, /<VenueName\b/);
    const css = readCode('components/admin/kit/club/ClubCalendar.module.css');
    // The button itself covers the card (its tap size is the card's; review 2026-12-19), first in the tab order.
    assert.match(css, /\.cardOpen\s*\{[^}]*position:\s*absolute;[^}]*inset:\s*0/);
    assert.ok(card.indexOf('className={cal.cardOpen}') < card.indexOf('<VenueName'), 'the card opens before its venue link in the tab order');
    assert.match(css, /\.cardPlace\s*\{[^}]*position:\s*relative;[^}]*z-index:\s*1/);
  });
});
