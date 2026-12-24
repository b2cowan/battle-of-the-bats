/**
 * STAFF ON A PHONE, SESSION S1-A — one frame for the three staff tools (owner rulings 2026-12-22: a staff tool has the coach and admin
 * navigation unless a stated reason says otherwise; 2026-12-24, P1: the arrow back to Today on all three; P2: the Account sheet's
 * rows; and the session's two asks, ruled the same day: each tool keeps its own bar, and leaving with a tick not sent asks first).
 * The arrow itself is pinned in one-app-c1c-volunteer-bar and one-app-c1c-help-and-today.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode, readSource } from './_source-code.ts';
import { categoryFromRoute } from '../../lib/feedback-shared.ts';
import { holdUnsavedForm, subscribeUnsavedForms, unsavedForms } from '../../lib/unsaved-forms.ts';
import { STAFF_WORDS } from '../../lib/club-camp-staff-words.ts';

const SCORE = 'app/[orgSlug]/scorekeeper/layout.tsx';
const GATE = 'app/[orgSlug]/check-in/layout.tsx';
const CAMP = 'app/[orgSlug]/instructor/layout.tsx';
const BAR = readCode('components/volunteer/DayOfBottomBars.tsx');

describe('one bottom bar for three tools', () => {
  it('each shell mounts it with its own tabs (each tool its own bar, owner 2026-12-24)', () => {
    assert.match(readCode(SCORE), /current="score"\s+tabs=\{canGate \? \['score', 'gate'\] : \['score'\]\}/);
    assert.match(readCode(GATE), /current="gate"\s+tabs=\{canScore \? \['score', 'gate'\] : \['gate'\]\}/);
    assert.match(readCode(CAMP), /current="sessions"\s+tabs=\{\['sessions'\]\}/);
  });
  it('My sessions wears the icon of its card on Today', () => {
    assert.match(BAR, /sessions: \{ page: 'instructor', label: INSTRUCTOR_WORDS\.title, Icon: ClipboardCheck/);
    assert.match(readCode('components/consumer/HomePersonalization.tsx'), /camp_instructor: ClipboardCheck/);
    assert.equal(STAFF_WORDS.phone.title, 'My sessions');
  });
  it('the instructor wears the shared shell: its bar, its clearance, and no Sign out in the header on a phone', () => {
    const code = readCode(CAMP);
    assert.match(code, /className=\{`\$\{shell\.shell\} \$\{shell\.noBuckets\}`\}/);
    assert.match(code, /<DayOfPageBar name=\{STAFF_WORDS\.phone\.title\} nameAs="span"/);
    assert.match(code, /<span className=\{shell\.deskOnly\}><ShellSignOutButton \/><\/span>/);
    assert.match(readSource('components/camp-instructor/InstructorPhone.module.css'), /var\(--dayof-bottom-h\)/);
    assert.match(readSource('components/volunteer/DayOfShell.module.css'), /\.shell\.noBuckets \{ --dayof-filterbar-h: 0px; \}/);
  });
});

describe('one Account sheet (P2)', () => {
  it('who, then Today, Send feedback, Download app and Sign out, in that order; no Help row and no public-site row', () => {
    const sheet = BAR.slice(BAR.indexOf('<SheetFrame'), BAR.indexOf('</SheetFrame>'));
    const at = ['styles.who}', '<TodaySheetRow', 'Send feedback', 'Download app', "'Sign out'"].map(m => sheet.indexOf(m));
    at.forEach((i, n) => assert.ok(i > 0 && (n === 0 || i > at[n - 1]), `row ${n} in place`));
    assert.doesNotMatch(sheet, /Install this app|>\s*Help|View site/);
  });
  it('Download app shows by the More sheets\' own test, and every shell mounts the prompt that answers it', () => {
    assert.match(BAR, /const canInstall = useInstallEligible\(\);/);
    assert.match(BAR, /\{canInstall && \(\s*<button[^>]*data-store-hidden=""/);
    for (const f of [SCORE, GATE, CAMP]) assert.match(readCode(f), /<InstallAppPrompt/, f);
  });
  it('the feedback window outlives the sheet, carries the last request id, and is Warm with the shell', () => {
    assert.ok(BAR.indexOf('<FeedbackWidget') > BAR.indexOf('</SheetFrame>'));
    for (const f of [SCORE, GATE, CAMP]) assert.match(readCode(f), /<FeedbackRequestIdProvider \/>/, f);
    assert.match(readCode('components/feedback/FeedbackWidget.tsx'), /\{\.\.\.\(fixedWarm \? undefined : coachWarmAttr\)\}/);
  });
  it('a camp instructor\'s report is filed under Registrations; a club whose address holds the word is not caught', () => {
    assert.equal(categoryFromRoute('/acme/instructor'), 'Registrations');
    assert.equal(categoryFromRoute('/coachella/instructor'), 'Registrations');
    assert.equal(categoryFromRoute('/acme/scorekeeper'), 'Tournaments');
    assert.equal(categoryFromRoute('/instructor-club/check-in'), 'Tournaments');
  });
});

describe('leaving My sessions with a tick not sent asks first (owner 2026-12-24)', () => {
  it('the page mounts the one leave guard while a send has failed, in its own words', () => {
    assert.match(readCode('components/camp-instructor/InstructorPhone.tsx'), /\{notGone\.length > 0 && <UnsavedChangesGuard active message=\{P\.leaving\(notGone\.length\)\} \/>\}/);
    // /review 2026-12-24: a replaced or taken tick's own late failure must never leave the question armed.
    assert.match(readCode('components/camp-instructor/InstructorPhone.tsx'), /const notGone = \[\.\.\.waiting\.values\(\)\]\.filter\(t => unsent\.has\(t\)\);/);
    assert.equal(STAFF_WORDS.phone.leaving(1), '1 tick isn’t sent yet. If you leave now, it’s lost.');
    assert.equal(STAFF_WORDS.phone.leaving(3), '3 ticks aren’t sent yet. If you leave now, they’re lost.');
  });
  it('both Sign outs are asked about as a link is, and the sheet stands under the question', () => {
    const guard = readCode('components/shared/UnsavedChangesGuard.tsx');
    assert.match(guard, /closest\?\.<HTMLElement>\('button\[data-leaves-page\]'\)/);
    assert.match(readCode('components/volunteer/ShellSignOutButton.tsx'), /data-leaves-page=""/);
    assert.match(BAR, /data-leaves-page=""\s+onClick=\{handleSignOut\}/);
    assert.match(BAR, /windowOver=\{unsent\}/);
  });
  it('the count tells who listens, once per change', () => {
    const seen: number[] = [];
    const stop = subscribeUnsavedForms(() => seen.push(unsavedForms()));
    const free = holdUnsavedForm();
    free(); free();
    stop();
    holdUnsavedForm()();
    assert.deepEqual(seen, [1, 0]);
  });
  it('a signed-out page never promises to send ticks that a new sign-in starts without', () => {
    assert.doesNotMatch(STAFF_WORDS.phone.signedOut, /to send them/);
  });
});
