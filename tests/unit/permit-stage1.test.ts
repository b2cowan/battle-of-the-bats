import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { EMPTY_PERMIT_DRAFT, permitHeldReason, readPermitBody, type PermitDraft } from '../../lib/permit-form.ts';
import { PERMIT_WORDS as W } from '../../lib/permit-words.ts';

/**
 * SCHEDULING END TO END, STAGE 1 — PERMITS (owner rulings 2026-11-27, S1·1, S1·9, W1–W13). The words and the rules are
 * proved by running them; the screens' wiring is proved from source, as the neighbouring guards do.
 */

const read = (p: string) => readFileSync(p, 'utf8');
const VENUE = '11111111-1111-4111-8111-111111111111';
const facilities = new Map([[VENUE, ['f1']]]);

const whole = (): PermitDraft => ({
  ...EMPTY_PERMIT_DRAFT(), name: 'Fall diamonds', startsOn: '2026-09-01', endsOn: '2026-10-31',
  blocks: [{ key: 'b1', id: null, venueId: VENUE, facilityIds: [], weekdays: [2], startTime: '18:00', endTime: '20:00' }],
});

describe('a permit holds at least one block (S1·9, W11)', () => {
  it('the form holds a permit with no block, in the one sentence', () => {
    assert.equal(permitHeldReason({ ...whole(), blocks: [] }, facilities, false), 'Add at least one block of time.');
    assert.equal(W.noBlockHeld, 'Add at least one block of time.');
    assert.equal(permitHeldReason(whole(), facilities, false), null);
  });
  it('the route refuses the same record with the same words — add-permit and update-permit both read it through readPermitBody', () => {
    const body = { name: 'Fall diamonds', startsOn: '2026-09-01', endsOn: '2026-10-31', blocks: [] };
    const r = readPermitBody(body, facilities, false);
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.error, 'Add at least one block of time.');
    const route = read('app/api/admin/org/permits/route.ts');
    assert.equal(route.match(/readPermitBody\(body\.data/g)?.length, 2, 'add-permit and update-permit');
  });
  it('the last block has no remove X', () => {
    const code = read('components/admin/kit/club/PermitWindows.tsx');
    assert.match(code, /draft\.blocks\.length > 1 && \(\s*<RowRemove[^>]*label=\{`Remove block/);
    // The ✕ and the "+ Add" doors are the shared club-kit pieces (lifted at their third use, sponsorship places, 2026-12-04).
    assert.match(code, /import \{ AddDoor, RowRemove \} from '\.\/FieldRows';/);
    assert.doesNotMatch(code, /className=\{own\.addDoor\}/);
  });
});

describe('the permit that was deleted from under a window (W12)', () => {
  it('all three refusals say it once, and the old words are gone', () => {
    assert.equal(W.permitGone, 'That permit has been deleted. Reload the page.');
    const route = read('app/api/admin/org/permits/route.ts');
    assert.equal(route.match(/W\.permitGone/g)?.length, 3);
    assert.doesNotMatch(route, /That permit isn’t in the Venue library any more/);
    assert.match(route, /A block names a venue or facility that isn’t on the Venues tab any more/, 'the venues refusal stays (Club seats Stage 1: "Venues", never "Venue library")');
  });
});

describe('every fiscal year a permit runs in (S1·1)', () => {
  const server = read('lib/permit-server.ts');
  it('the year read lists permits that overlap the year, not only those that start in it', () => {
    assert.match(server, /readPermitTimes\(orgId, \{ fromDay: year\.firstDay, toDay: year\.lastDay \}\)/);
    assert.doesNotMatch(server, /startsFrom|startsTo/);
  });
  it('the year pill counts every year a permit runs in, and a row that began earlier says where it is counted', () => {
    assert.match(server, /select\('starts_on, ends_on'\)/);
    assert.match(server, /countedIn: p\.startsOn < year\.firstDay \? fiscalYearOf\(p\.startsOn, setting\)\.name : null/);
    assert.match(server, /if \(canMoney\) row\.cost = p\.cost;/, 'the money rule is unchanged');
  });
  it('the page shows the words in the cost\'s place, blanks the export cell and says it in the subtitle', () => {
    const page = read('app/[orgSlug]/admin/permits/page.tsx');
    assert.match(page, /PW\.countedIn\(p\.countedIn\)/);
    assert.match(page, /p\.countedIn \? null : p\.cost \?\? null/);
    assert.match(page, /PW\.exportSubtitle\(/);
  });
});

describe('no venue, no permit (W1–W3)', () => {
  const page = read('app/[orgSlug]/admin/permits/page.tsx');
  it('the empty year with no venue says add one first, with the Venues tab as an outline door for savers only', () => {
    assert.equal(W.emptyNoVenueTitle, 'Add a venue first');
    assert.equal(W.emptyNoVenueBody, 'A permit holds time at one of the club’s venues. Add the park or gym with its diamonds, fields or courts, then come back for the permit.');
    assert.equal(W.venueLibraryDoor, 'Venues', 'Club seats Stage 1, ask 1: the tab’s name');
    // Savers only (an owner or an admin since Scheduling end to end S6·5): a reader is never told to add a permit, so the whole
    // card is a saver's and a reader gets the plain one (/review 2026-11-30).
    assert.match(page, /venues && venues\.length === 0 && permits\.canSave \?/);
    assert.match(page, /action=\{<Link href=\{`\/\$\{slug\}\/admin\/permits\/venues`\} className="btn btn-outline">/);
  });
  it('with a venue the empty year ends on what a permit is for', () => {
    assert.ok(W.emptyBodyReady.startsWith(W.emptyBody));
    assert.ok(W.emptyBodyReady.endsWith('Once a permit is in, a schedule hands its time to the club’s teams.'));
  });
});

describe('Hand out this time in a schedule is a door only where it works (W6, W7)', () => {
  it('a phone reads the sentence, a club with nothing to schedule reads the other, nobody reads a door that fails', () => {
    assert.equal(W.handOutPhone, 'To hand out this time, open New schedule on a computer.');
    assert.equal(W.nothingToSchedule, 'There are no rep teams or house-league seasons running to hand this time to yet.');
    // A plan without house league reads the rep-only sentence, as the Schedules list does (W18).
    assert.equal(W.nothingToScheduleRep, 'There are no rep teams with a season running to hand this time to yet.');
    const code = read('components/admin/kit/club/PermitWindows.tsx');
    assert.match(code, /isPhone \? <p className=\{own\.under\}>\{W\.handOutPhone\}<\/p>\s*: read\?\.nothingToSchedule \? <p className=\{own\.under\}>\{canOpen\('module_house_league'\) \? W\.nothingToSchedule : W\.nothingToScheduleRep\}<\/p>/);
  });
  it('the route answers it with the Schedules list\'s own test, for those who build schedules alone', () => {
    const route = read('app/api/admin/org/permits/route.ts');
    assert.match(route, /clubSchedulerOn\(ctx\.org\.planId\) && isScheduleBuilder\(ctx\.role\)/);
    assert.match(route, /return !teams\.some\(t => t\.season\);/);
    const list = read('app/api/admin/schedules/route.ts');
    assert.match(list, /const nothingToSchedule = !teams\.some\(t => t\.season\);/, 'the same test the list uses');
  });
});
