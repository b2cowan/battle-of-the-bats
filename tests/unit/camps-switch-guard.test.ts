/**
 * THE CAMPS SWITCH (Board Ready Stage 7, C18 ruled 2026-12-17 — lib/camps-open.ts): camps and clinics have their own switch,
 * opened by ONE reviewed commit (no date clause), the camps release (owner 2027-01-01), with the 2027-01-01 policy versions that describe
 * them. This test does NOT import `_camps-open-for-test.ts`, so it sees the product as shipped: open. It holds:
 *   1. the rule — the constant ON, read only through `campsOpen()`, which asks Events first; the seam a global no app code sets;
 *   2. the BEHAVIOUR open — Camp and Clinic are offered, the draft check takes them (the server's add runs it), the help shows;
 *   3. the SOURCE — every camp door still asks the one question (the census), so turning the constant back off closes them all
 *      again (a way to close camps quickly, owner 2027-01-01), and a new door that forgets to ask fails the build.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CAMPS_OPEN, campsOpen } from '../../lib/camps-open.ts';
import { CAMP_OFFERED_KINDS, FREE_PRICE_DRAFT, OFFERED_EVENT_KINDS, checkEventDraft, offeredEventKinds, type ClubEventDraft } from '../../lib/club-events.ts';
import { heldHelpSectionIds } from '../../lib/help-content/held.ts';
import { EVENT_TICKETS_TERMS_VERSION } from '../../lib/club-event-card.ts';
import { PAYMENTS_TERMS_VERSION } from '../../lib/online-payment-words.ts';
import { publishedVersions } from '../../lib/legal-documents.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p.replace(/\\/g, '/')];
});

describe('the camps switch is one constant, on, with no date, and opens only where Events does', () => {
  it('is exported as a boolean, on, and read through campsOpen()', () => {
    assert.equal(CAMPS_OPEN, true, 'opened by the camps release commit (owner 2027-01-01)');
    assert.match(read('lib/camps-open.ts'), /export const CAMPS_OPEN: boolean = true;/);
    assert.match(read('lib/camps-open.ts'), /C18/, 'the comment names the ruling');
    assert.match(read('lib/camps-open.ts'), /owner 2027-01-01/, 'and the go that opened it');
  });
  it('opened with the policy versions that describe camps, never ahead of them', () => {
    for (const doc of ['privacy', 'terms', 'data-terms', 'payments'] as const) {
      assert.ok(publishedVersions(doc).includes('2027-01-01'), `${doc}: the camps version is registered`);
    }
    for (const doc of ['privacy', 'data-terms', 'payments']) {
      assert.match(read(`lib/legal-documents/${doc}/2027-01-01.md`), /camp/, `${doc}: and it describes camps`);
    }
    assert.equal(EVENT_TICKETS_TERMS_VERSION, PAYMENTS_TERMS_VERSION, 'one agreement covers events and camps');
  });
  it('has no date clause, asks Events first, and opens on the local dev server as Events does', () => {
    const src = code('lib/camps-open.ts');
    assert.doesNotMatch(src, /tournamentToday|POLICY_VERSION|Date\(/, 'it never opens by itself');
    assert.match(src, /if \(!eventsOpen\(\)\) return false;/);
    assert.match(src, /\|\| eventsOpenOnThisServer\(\)/);
  });
  it('the test seam is a global, never an environment variable, and no app code sets it', () => {
    assert.doesNotMatch(code('lib/camps-open.ts'), /process\.env\./);
    const hits = ['app', 'components', 'lib'].flatMap(d => walk(d))
      .filter(f => /\.(ts|tsx)$/.test(f) && f !== 'lib/camps-open.ts' && /__CAMPS_OPEN_FOR_TESTS__/.test(read(f)));
    assert.deepEqual(hits, []);
  });
  it('is open here, by the constant alone (the unit runner is not next dev, and this file sets no seam)', () => {
    assert.equal(campsOpen(), true);
  });
});

describe('open: Camp and Clinic are offered, the server takes them, and their help shows', () => {
  const draft = (kind: string): ClubEventDraft => ({
    name: 'Summer skills camp', kind, startsOn: '2027-07-05', endsOn: '', severalDays: false, allDay: false, startTime: '09:00',
    endTime: '15:00', venueId: '11111111-1111-4111-8111-111111111111', shownTo: 'everyone', about: '',
    signupsOn: false, signupSpots: '', signupClosesOn: '', signupWho: 'family', ...FREE_PRICE_DRAFT,
    sessions: [{ id: '22222222-2222-4222-8222-222222222222', name: 'Week 1', mode: 'run', firstDay: '2027-07-05', lastDay: '2027-07-09', dates: [], startTime: '09:00', endTime: '15:00', spots: '24', price: '', earlyPrice: '' }],
  });
  it('the window offers Camp and Clinic beside the other kinds', () => {
    assert.deepEqual([...offeredEventKinds()], [...CAMP_OFFERED_KINDS]);
    assert.ok(offeredEventKinds().includes('camp') && offeredEventKinds().includes('clinic'));
    for (const kind of OFFERED_EVENT_KINDS) assert.ok(offeredEventKinds().includes(kind), `${kind} is still offered`);
    assert.ok(!(OFFERED_EVENT_KINDS as readonly string[]).some(k => k === 'camp' || k === 'clinic'), 'closed again, the two leave');
  });
  it('the draft check (which the server\'s add and change run) takes a new camp or clinic', () => {
    for (const kind of ['camp', 'clinic']) {
      const r = checkEventDraft(draft(kind));
      assert.equal(r.ok, true, `${kind}: ${r.ok ? '' : JSON.stringify(r.errors)}`);
    }
  });
  it('a banquet is as before', () => {
    assert.equal(checkEventDraft(draft('banquet')).ok, true);
  });
  it('the four camp help articles are not held', () => {
    for (const id of ['club-events-camps', 'club-events-camp-signups', 'club-events-camp-staff', 'club-events-camp-money']) {
      assert.ok(!heldHelpSectionIds().includes(id), `${id} shows`);
    }
  });
});

describe('every camp door asks the one question (source holds)', () => {
  it('the census: exactly these files ask the switch (a new door is added here on purpose, with its own check below)', () => {
    const askers = ['app', 'components', 'lib'].flatMap(d => walk(d))
      .filter(f => /\.(ts|tsx)$/.test(f) && f !== 'lib/camps-open.ts' && /campsOpen\(\)/.test(code(f)))
      .sort();
    assert.deepEqual(askers, [
      'app/[orgSlug]/admin/events/sign-ups/page.tsx',
      // Session 3 second half: a camp's form takes files and documents; its family doors and the club's document doors ask too.
      'app/api/public/events/[orgSlug]/[eventSlug]/form/documents/[documentId]/open/route.ts',
      'app/api/public/events/[orgSlug]/[eventSlug]/form/files/[fileId]/route.ts',
      'app/api/public/events/[orgSlug]/[eventSlug]/form/files/route.ts',
      // Camps answers, Session 2: a family changes its own answers, its files with them.
      'app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/files/route.ts',
      'app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/files/[fileId]/route.ts',
      'lib/club-camp-family-edit.ts',
      // Session 4: a camp's money. The family's receipt and link doors, the ended page's receipts, and the club's two money routes.
      'app/[orgSlug]/events/[eventSlug]/page.tsx',
      'app/api/admin/events/[eventId]/camp-signups/signups/[signupId]/money/route.ts',
      'app/api/admin/events/[eventId]/camp-signups/signups/[signupId]/receipt/route.ts',
      'app/api/public/events/[orgSlug]/[eventSlug]/email-my-link/route.ts',
      'app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/receipt/route.ts',
      'lib/club-camp-money-club-server.ts',
      'lib/club-camp-money-server.ts',
      // Session 5: the instructor and helpers. The club's staff doors, the instructor's own doors, their phone page and the invite's page.
      'app/[orgSlug]/instructor/layout.tsx',
      'app/[orgSlug]/instructor/page.tsx',
      'app/(consumer)/auth/accept-camp-instructor/page.tsx',
      'lib/club-camp-instructor-server.ts',
      // The instructor's card on Today (owner 2026-12-22, after walk §717 E).
      'lib/club-camp-instructor-places.ts',
      'lib/club-camp-staff-server.ts',
      // Session 5 second half: C21's families still owing and Send a reminder; the instructor's Terms door on the coach sign-up,
      // refused while camps are held (the first half's /review).
      'lib/club-camp-reminder-server.ts',
      'app/api/auth/coach-signup/route.ts',
      'lib/club-camp-receipt-server.ts',
      'lib/club-camp-refund-server.ts',
      'lib/club-event-shut-server.ts',
      'lib/club-camp-admin-server.ts',
      'lib/club-camp-form-admin.ts',
      'lib/club-camp-form-family.ts',
      'lib/club-camp-signup-place.ts',
      'lib/club-camp-signup-server.ts',
      'lib/club-event-public-server.ts',
      'lib/club-events-server.ts',
      'lib/club-events.ts',
      // Session 6: the lines in other articles that name camps, said only once camps are open (accounting's here, the club's below).
      'lib/help-content/accounting.tsx',
      'lib/help-content/held.ts',
      // Session 6: the lines in other articles that name camps (the Events window's kinds, People, Photos), said only once camps are open.
      'lib/help-content/org.tsx',
    ].sort());
  });
  it('the kinds offered, and so every new camp, ask it', () => {
    assert.match(code('lib/club-events.ts'), /export const offeredEventKinds = \(\): readonly ClubEventKind\[\] => \(campsOpen\(\) \? CAMP_OFFERED_KINDS : OFFERED_EVENT_KINDS\);/);
    // The window lists the kinds from that one question, never a list of its own.
    assert.match(code('components/admin/kit/club/events/EventWindow.tsx'), /offeredEventKinds\(\)\.map\(k =>/);
    assert.doesNotMatch(code('components/admin/kit/club/events/EventWindow.tsx'), /CAMP_OFFERED_KINDS/);
  });
  it('a change to a stored camp, or into one, is refused while closed', () => {
    assert.match(code('lib/club-events-server.ts'), /if \(\(isCampKind\(existing\.kind\) \|\| isCampKind\(v\.kind\)\) && !campsOpen\(\)\) return \{ ok: false, errors: \{ kind: W\.check\.kind \} \};/);
  });
  it('no public surface shows a camp while closed: its page, the sitemap, team and season schedules, and News', () => {
    const server = code('lib/club-events-server.ts');
    assert.match(server, /if \(isCampKind\(event\.kind\) && !campsOpen\(\)\) return null;/, 'its page');
    assert.match(server, /if \(isCampKind\(r\.event\.kind\) && !campsOpen\(\)\) continue;/, 'the sitemap');
    assert.match(server, /eventReaches\(\{ shownTo: r\.shown_to \}, audience\) && \(!isCampKind\(r\.kind\) \|\| campsOpen\(\)\)/, 'listed schedules');
    assert.match(code('lib/club-event-public-server.ts'), /\.filter\(e => !isCampKind\(e\.kind\) \|\| campsOpen\(\)\)/, 'News Coming up');
  });
  it('Session 3: every camp sign-up door asks it first, so with the hold shut nothing answers', () => {
    // Session 3 second half: the club's side (Events › Sign-ups, the camp page's half) is held the same way.
    const src = code('lib/club-camp-signup-server.ts') + '\n' + code('lib/club-camp-signup-place.ts') + '\n' + code('lib/club-camp-admin-server.ts')
      + '\n' + code('lib/club-camp-form-family.ts') + '\n' + code('lib/club-camp-form-admin.ts') + '\n' + code('lib/club-camp-family-edit.ts');
    // A door is every exported async function but the two reads only a door reaches (the live counts, the form) and the clean-up,
    // which runs whether camps are switched on or not (/legal S3 A5): it only deletes. The offer lapse asks the hold like a door
    // (/review 2026-12-23): held, its offer emails are held, so a lapse would offer the next child silently.
    const clocks = ['runCampSweep'];
    const all = [...src.matchAll(/export async function (\w+)\([^]*?\{\n([^]*?)\n\}/g)];
    const doors = all.filter(m => !['readCampSessionLive', 'readCampSignupForm', ...clocks].includes(m[1]));
    assert.ok(doors.length >= 20, `the doors are found (${doors.length})`);
    for (const [, name, body] of doors) assert.match(body.split('\n').slice(0, 3).join('\n'), /campsOpen\(\)/, `${name} asks the hold first`);
    for (const clock of clocks) {
      const found = all.find(m => m[1] === clock);
      assert.ok(found, `${clock} is found`);
      assert.doesNotMatch(found![2], /campsOpen\(\)/, `${clock} runs while camps are held`);
    }
    // The event box never answers for a camp (its own box does, behind the hold).
    assert.match(code('lib/club-event-signup-server.ts'), /if \(isCampKind\(event\.kind\)\) return \{ kind: 'none' \};/);
  });
  it('Session 3 second half: Events › Sign-ups answers nothing while held, and the routes reach only held doors', () => {
    assert.match(code('app/[orgSlug]/admin/events/sign-ups/page.tsx'), /if \(!campsOpen\(\)\) notFound\(\);/);
    // The club's camp routes call only the held module's doors (never the tables themselves).
    for (const f of walk('app/api/admin/events').filter(f => /camp-signups|sessions\//.test(f))) {
      assert.doesNotMatch(code(f), /supabaseAdmin|club_camp_/, `${f} reads through the held doors only`);
    }
  });
  it('Session 4: every door that takes, marks or gives back a camp\'s money asks it first; money that already arrived still lands', () => {
    const src = code('lib/club-camp-money-server.ts') + '\n' + code('lib/club-camp-refund-server.ts') + '\n' + code('lib/club-camp-receipt-server.ts') + '\n' + code('lib/club-camp-money-club-server.ts')
      + '\n' + code('lib/club-camp-reminder-server.ts');
    const first = (name: string) => {
      const at = src.indexOf(`export async function ${name}(`);
      assert.ok(at >= 0, `${name} is found`);
      return src.slice(src.indexOf('> {\n', at), at + 1600).split('\n').slice(1, 3).join('\n');
    };
    for (const door of ['openCampPage', 'markCampReceived', 'undoCampReceived', 'refundCampSignup', 'declineCampWithdraw', 'markCampRefunded', 'askCampWithdraw',
      'dropCampWithdraw', 'readCampClubMoney', 'readCampReceiptsPage', 'campHasReceipts', 'sendCampLinks',
      // Session 5 second half (C21): the families still owing and Send a reminder.
      'countCampRestOwing', 'readCampReminder', 'sendCampRestReminder',
      // Session 6 (/legal O-1): what finished camps still wait on the club for.
      'countFinishedCampsToSettle']) {
      assert.match(first(door), /campsOpen\(\)/, `${door} asks the hold first`);
    }
    // Stripe's answers are taken whatever the switch says: a paid page, a cleared or returned debit and a refund are never lost.
    for (const landed of ['campDebitStarted', 'campDebitReturned', 'sendCampPaidOnce', 'applyCampRefundEvent', 'runCampRefundSweep']) {
      assert.doesNotMatch(first(landed), /campsOpen\(\)/, `${landed} never asks the hold`);
    }
    assert.doesNotMatch(code('lib/online-payment-landing.ts'), /campsOpen/);
  });
  it('Session 5: every instructor and helper door asks it first, and the routes reach only held doors', () => {
    const src = code('lib/club-camp-staff-server.ts') + '\n' + code('lib/club-camp-instructor-server.ts');
    const doors = [...src.matchAll(/export async function (\w+)\([^]*?\{\n([^]*?)\n\}/g)];
    assert.ok(doors.length >= 11, `the doors are found (${doors.length})`);
    for (const [, name, body] of doors) assert.match(body.split('\n').slice(0, 3).join('\n'), /campsOpen\(\)/, `${name} asks the hold first`);
    for (const f of [...walk('app/api/admin/events').filter(f => /camp-staff/.test(f)), ...walk('app/api/instructor'), ...walk('app/api/auth/accept-camp-instructor')]) {
      assert.doesNotMatch(code(f), /supabaseAdmin|club_camp_/, `${f} reads through the held doors only`);
    }
    // The phone page and the invite's page answer nothing while held.
    assert.match(code('app/[orgSlug]/instructor/page.tsx'), /if \(!campsOpen\(\)\) notFound\(\);/);
    assert.match(code('app/(consumer)/auth/accept-camp-instructor/page.tsx'), /if \(!campsOpen\(\)\) notFound\(\);/);
  });
  it('the help is held with it', () => {
    assert.match(read('lib/help-content/held.ts'), /\.\.\.\(campsOpen\(\) \? \[\] : \['club-events-camps'\]\)/);
  });
});
