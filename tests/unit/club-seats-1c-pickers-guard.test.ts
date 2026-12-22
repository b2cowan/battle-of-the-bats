/**
 * CLUB SEATS STAGE 1, SESSION 1C — one picker, library venues only on the club side, and Close a place on the Calendar
 * (owner rulings 8, 9 and 16, 2026-12-18; the tryout day keeps typed places, owner 2026-12-19). What must not drift:
 *
 *   1. LIBRARY VENUES ONLY is an option the club's house league game and practice windows switch on. The shared Where
 *      field's default is unchanged, so the coaches portal's schedule form, a rep team's tryout day and the tournament
 *      game window and move sheet keep typed places exactly as before.
 *   2. "＋ ADD A VENUE" is offered by every club picker: the event window, Move this event, Add and Edit permit, house
 *      league's own time, New schedule, and the house league game and practice windows. Adding only (the library's Add
 *      window: no bookings contact, no archive); Events' two go through the Events route (anyone who opens Events).
 *   3. TYPING NEVER SAVES in a library-only field: it searches, and leaving the box puts the booking's own place back.
 *   4. CLOSE A PLACE ON THE CALENDAR: a cloud on each Week day head for the owner, Admins and league admins only (the
 *      Overview's gate), opening the window set to that day; no cloud outside the days a closure may start on.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';

const WHERE = 'components/venue/WhereField.tsx';

describe('Club seats 1C: library venues only on the club side (ruling 16)', () => {
  it('the Where field is library-only only when asked', () => {
    const src = readCode(WHERE);
    assert.match(src, /libraryOnly = false,/);
    // Typing in a library-only field searches; it never becomes the value.
    assert.match(src, /if \(libraryOnly\) setTyping\(e\.target\.value\);\s*else onChange\(typeVenue\(value, e\.target\.value\)\);/);
    // A place typed before keeps its facility words, read-only.
    assert.match(src, /disabled=\{disabled \|\| libraryOnly\}/);
  });

  for (const file of [
    'components/admin/kit/club/league/practices/PracticeFormWindow.tsx',
    'components/admin/kit/club/league/schedule/GameWindow.tsx',
  ]) {
    it(`${file.split('/').pop()} is library-only and can add a venue`, () => {
      const src = readCode(file);
      assert.match(src, /<WhereField[\s\S]*?clubVenues=\{whereVenues\}[\s\S]*?libraryOnly\s+onAddVenue=\{\(\) => setAddingVenue\(true\)\}/);
      assert.match(src, /<AddVenueWindow q=/);
      assert.doesNotMatch(src, /Typed locations can&apos;t be checked/);
    });
  }

  for (const file of [
    'components/coaches/ScheduleEventForm.tsx',
    'components/rep-teams/TryoutDayCard.tsx',
    'app/[orgSlug]/admin/tournaments/schedule/components/GameWindow.tsx',
    'app/[orgSlug]/admin/tournaments/schedule/components/MoveSheet.tsx',
  ]) {
    it(`${file.split('/').pop()} keeps typed places (not library-only)`, () => {
      const src = readCode(file);
      assert.match(src, /<WhereField/);
      assert.doesNotMatch(src, /libraryOnly/);
      assert.doesNotMatch(src, /onAddVenue/);
    });
  }
});

describe('Club seats 1C: every club picker can add a venue (ruling 9)', () => {
  it('Move this event adds through the Events route', () => {
    const src = readCode('components/admin/kit/club/events/MoveEventWindow.tsx');
    assert.match(src, /onAddVenue=\{onVenueAdded \? \(\) => setAddingVenue\(true\) : undefined\}/);
    assert.match(src, /endpoint="\/api\/admin\/events\/venues"/);
    assert.match(readCode('components/admin/kit/club/events/EventPage.tsx'), /<MoveEventWindow[\s\S]*?onVenueAdded=/);
  });
  it('Edit permit and Add permit both offer it', () => {
    const src = readCode('components/admin/kit/club/PermitWindows.tsx');
    assert.equal((src.match(/onAddVenue=\{\(blockKey, fieldId\) => setAddingVenue\(\{ blockKey, fieldId \}\)\}/g) ?? []).length, 2);
  });
  it('New schedule offers it', () => {
    assert.match(readCode('components/admin/kit/club/schedules/NewScheduleWindow.tsx'), /onAddVenue=\{inputs \? \(\) => setAddingVenue\(true\) : undefined\}/);
  });
  it('the event window and own time still offer it', () => {
    assert.match(readCode('components/admin/kit/club/events/EventWindow.tsx'), /onAddVenue=\{\(\) => setAddingVenue\(true\)\}/);
    assert.match(readCode('components/admin/kit/club/league/time/OwnTimeLevel.tsx'), /<AddVenueWindow/);
  });
  it('the house league page reads the library again after an add', () => {
    const src = readCode('app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx');
    assert.equal((src.match(/onVenueAdded=\{\(\) => \{ void loadVenues\(\); \}\}/g) ?? []).length, 3);
  });
});

describe('Club seats 1C: Close a place on the Calendar (ruling 8)', () => {
  it('the Calendar gates the cloud as the Overview does and opens the window on that day', () => {
    const src = readCode('app/[orgSlug]/admin/calendar/page.tsx');
    assert.match(src, /const closesPlaces = !!currentOrg && hasOrgVenueLibrary\(currentOrg\.planId\)\s*&& canClosePlace\(\{ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups \}\)/);
    assert.match(src, /const closeDay = closeFrom \? \{ from: closeFrom, to: lastCloseDay\(closeFrom\), open: setClosingDay \} : undefined;/);
    assert.match(src, /<WeekView [^>]*closeDay=\{closeDay\}/);
    assert.match(src, /<ClosePlaceWindow[\s\S]*?initialDay=\{closingDay\}/);
  });
  it('the cloud shows only inside the days a closure may start on, on both Week heads', () => {
    const src = readCode('components/admin/kit/club/ClubCalendarViews.tsx');
    assert.match(src, /if \(!close \|\| day < close\.from \|\| day > close\.to\) return null;/);
    assert.equal((src.match(/<DayCloud day=/g) ?? []).length, 2);
  });
  it('the window takes the day only when it would accept it', () => {
    const src = readCode('components/admin/kit/club/places/ClosePlaceWindow.tsx');
    assert.match(src, /initialDay && initialDay >= f\.today && initialDay <= lastCloseDay\(f\.today\) \? initialDay : f\.today/);
    assert.match(src, /\[q, seasonId, initialVenueId, initialDay\]/);
  });
});
