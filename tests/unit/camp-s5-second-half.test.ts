/**
 * CAMPS SESSION 5, SECOND HALF (Board Ready Stage 7; build prompt BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md Session 5). The rules
 * and source holds of: C21 (families still owing the rest, Send a reminder), the cancellable receipts link (owner 2026-12-21, call 3),
 * the public camp page's seller and fee lines and the own-sales-tax warning (item 8), the clean-up waiting while money is owed back
 * (item 9, mig 671), the clean-up running while camps are held (/legal S3 A5), the sign-up window's document ticks (/legal S3 A3),
 * and the owner's ruling of 2026-12-23: only staff who read health answers put an instructor on a camp.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';

process.env.PAY_LINK_SECRET ??= 'test-secret-for-camp-receipts-links-0123456789';

const { campOwingFamilies, campRemindOpen, CAMP_REMIND_DAYS } = await import('../../lib/club-camp-money.ts');
const { CAMP_MONEY_WORDS: MW } = await import('../../lib/club-camp-money-words.ts');
const { campReceiptsToken, readCampReceiptsToken } = await import('../../lib/club-camp-link.ts');
const { signedSignupLink, idOfSignupToken } = await import('../../lib/club-event-signup-link.ts');
const { hasOwnSalesTax, ownSalesTaxOf } = await import('../../lib/gst-hst-rates.ts');
const { CAMP_WORDS: CW } = await import('../../lib/club-event-camp-words.ts');

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const RECORD = '0b1e2f3a-4b5c-4d6e-8f70-112233445566';

describe('C21: who still owes the rest, and when a camp may remind them', () => {
  const camp = { restDueOn: '2027-06-20', firstDay: '2027-07-05', cancelled: false };
  it('opens 7 days before the rest-due day and stays open, late included, until the camp starts', () => {
    assert.equal(CAMP_REMIND_DAYS, 7);
    assert.equal(campRemindOpen(camp, '2027-06-12'), false);
    assert.equal(campRemindOpen(camp, '2027-06-13'), true);
    assert.equal(campRemindOpen(camp, '2027-06-20'), true);
    assert.equal(campRemindOpen(camp, '2027-06-28'), true, 'a family late with the rest can be reminded');
    assert.equal(campRemindOpen(camp, '2027-07-05'), false, 'not once the camp has started');
  });
  it('never for a cancelled camp or one with no rest-due day', () => {
    assert.equal(campRemindOpen({ ...camp, cancelled: true }, '2027-06-15'), false);
    assert.equal(campRemindOpen({ ...camp, restDueOn: null }, '2027-06-15'), false);
  });
  it('a family is one sign-up with an accepted child still owing; waiting, declined or paid-up children never count', () => {
    const owing = campOwingFamilies([
      { state: 'accepted', signupId: 'a', owedCents: 15000 },
      { state: 'accepted', signupId: 'a', owedCents: 5000 },
      { state: 'accepted', signupId: 'b', owedCents: 0 },
      { state: 'review', signupId: 'c', owedCents: 25000 },
      { state: 'offered', signupId: 'd', owedCents: 10000 },
      { state: 'declined', signupId: 'e', owedCents: 10000 },
    ]);
    assert.deepEqual([...owing], ['a']);
  });
  it('the words: a count, the day, never an amount or a child; the email carries no amount either', () => {
    assert.equal(MW.list.remindHead(1), '1 family still owes the rest');
    assert.equal(MW.list.remindHead(5), '5 families still owe the rest');
    assert.match(MW.list.remindBody('2027-06-20', '2027-06-15'), /^The rest is due /);
    assert.match(MW.list.remindBody('2027-06-20', '2027-06-25'), /^The rest was due /);
    const body = MW.email.restReminder.body('Summer Skills Camp', '2027-06-20', '2027-06-15');
    assert.doesNotMatch(body, /\$/);
    assert.match(body, /Your sign-up page shows what’s left and how to pay\.$/);
  });
  it('the door: held, one a camp a day, the Your sign-up link only, an Audit log line with a count', () => {
    const src = read('lib/club-camp-reminder-server.ts');
    assert.match(src, /sendCampBatch\(\{ org, slug, face \}, 'club_camp_rest_reminder', mails\)/);
    assert.match(src, /=== today\) return \{ ok: false, status: 409, error: MW\.list\.remindToday \}/);
    assert.match(src, /writeOrgAudit\(org\.id, actorId, event\.id, CAMP_REMINDER_ACTION, \{ eventId: event\.id, families: sent, failed \}\)/);
    assert.match(read('lib/email-kinds.ts'), /club_camp_rest_reminder:\s+\{ klass: 'family'/);
    assert.match(read('lib/member-audit.ts'), /'camp_rest_reminder_sent',/);
  });
  it('the card and Today read it through the attention summary, for whoever opens Events', () => {
    assert.match(read('lib/attention-summary.ts'), /canSeeCamps\n\s+\? countCampRestOwing\(orgId\)/);
    assert.match(read('components/admin/kit/club/ClubHubKit.tsx'), /MORNING_REGISTRATION_DOORS\.campRest/);
    assert.match(read('lib/today.ts'), /MORNING_REGISTRATION_DOORS\.campRest/);
  });
});

describe('the receipts link can be cancelled (owner ruling 2026-12-21, call 3)', () => {
  it('a link reads at its own version only, so moving the record on stops every link sent before', () => {
    const t0 = campReceiptsToken(RECORD, 0, '2027-09-01')!;
    const t1 = campReceiptsToken(RECORD, 1, '2027-09-01')!;
    assert.equal(idOfSignupToken(t1), RECORD);
    assert.ok(readCampReceiptsToken(t1, 1, '2027-09-10'));
    assert.equal(readCampReceiptsToken(t0, 1, '2027-09-10'), null, 'the old link stops');
    assert.equal(readCampReceiptsToken(t1, 2, '2027-09-10'), null, 'and so does this one once a newer is sent');
  });
  it('still runs out by itself 30 days after it was sent', () => {
    const t = campReceiptsToken(RECORD, 3, '2027-09-01')!;
    assert.ok(readCampReceiptsToken(t, 3, '2027-10-01'));
    assert.equal(readCampReceiptsToken(t, 3, '2027-10-02'), null);
  });
  it('version 0 signs as before, so a link sent before this change still opens', () => {
    const before = signedSignupLink('camp-receipts').sign(RECORD, process.env.PAY_LINK_SECRET!, 20_000);
    assert.equal(idOfSignupToken(before), RECORD);
    assert.ok(signedSignupLink('camp-receipts').read(before, process.env.PAY_LINK_SECRET!, 0));
  });
  it('Email me my link moves the version on, only if nobody moved it first, before it sends', () => {
    const src = read('lib/club-camp-receipt-server.ts');
    assert.match(src, /const linkVersion = await nextReceiptsLink\(r\.id, current\);/);
    // An email that didn't go puts the family's old link back (only if no later press moved it on).
    assert.match(src, /if \(!went\) await backReceiptsLink\(r\.id, linkVersion, current\);/);
    assert.match(src, /\.eq\('id', recordId\)\.eq\('link_version', current\)/);
    assert.match(src, /readCampReceiptsToken\(token, Number\(data\.link_version\) \|\| 0\)/);
    assert.match(MW.email.receiptsLink.small, /or until you ask for a new one\.$/);
  });
});

describe('item 8: the public camp page and the own-sales-tax warning (owner ruling 2026-12-21)', () => {
  it('a priced camp\'s box says who sells it and, when the family pays it, the online fee', () => {
    const view = read('components/public/ClubEventPageView.tsx');
    assert.match(view, /campBox\.money\?\.feeOnline && <p className=\{styles\.boxSmall\}>\{MW\.pay\.feeBefore\}<\/p>/);
    assert.match(view, /campBox\.money && <p className=\{styles\.boxSmall\}>\{MW\.pay\.cad\} \{MW\.pay\.seller\(clubName, campBox\.money\.address\)\}<\/p>/);
    assert.match(read('lib/club-camp-signup-server.ts'), /money: price \? \{ address: price\.address, feeOnline: card\?\.kind === 'card' && card\.ready && card\.feePayer === 'family' \} : null/);
  });
  it('Québec, BC, Manitoba and Saskatchewan have their own sales tax; the rest do not', () => {
    for (const p of ['QC', 'BC', 'MB', 'SK', 'qc']) assert.equal(hasOwnSalesTax(p), true, p);
    for (const p of ['ON', 'AB', 'NS', 'NT', 'YT', '', null]) assert.equal(hasOwnSalesTax(p), false, String(p));
  });
  it('the warning is only for a Taxable camp held there, says the 5% GST, and never blocks', () => {
    assert.match(CW.tax.ownSalesTax('Québec', ownSalesTaxOf('QC')!, '5'), /^Québec has its own sales tax \(QST\)\. Only the 5% GST is collected on this camp\. In Québec, QST usually applies when GST does/);
    assert.match(CW.tax.ownSalesTax('British Columbia', ownSalesTaxOf('BC')!, '5'), /PST doesn’t usually apply to camp fees\. If it does, it’s your club’s to handle\.$/);
    assert.match(CW.tax.ownSalesTax('Manitoba', ownSalesTaxOf('MB')!, '5'), /\(RST\)/);
    const block = read('components/admin/kit/club/events/CampBlock.tsx');
    assert.match(block, /const heldIn = venue\?\.province \|\| setup\.tax\.province;/);
    assert.match(block, /draft\.taxClass === 'taxable'\n\s+\? \(rate && heldIn && own \? \[CW\.tax\.ownSalesTax/);
  });
});

describe('item 9 and /legal S3 A5: the clean-up', () => {
  const mig = read('supabase/migrations/671_a_camp_has_instructors_and_helpers.sql');
  it('keeps a sign-up owed money back, clearing its answers and files on schedule', () => {
    assert.match(mig, /p\.status in \('pending', 'waiting', 'by_hand'\)/);
    assert.match(mig, /w\.state = 'open'/);
    assert.match(mig, /delete from club_camp_signups su where su\.event_id = r\.id and not club_camp_owes_back\(su\.id\);/);
    assert.match(mig, /perform club_camp_signup_clear_answers\(k\.id\);/);
    for (const t of ['club_form_answers', 'club_form_files', 'club_form_ticks', 'photo_answers', 'club_camp_here', 'club_camp_health_openings']) {
      assert.match(mig.slice(mig.indexOf('function public.club_camp_signup_clear_answers')), new RegExp(`delete from ${t} `), t);
    }
  });
  it('an instructor opening no longer needs its session, so a camp holding one can be deleted', () => {
    assert.match(mig, /add constraint club_camp_health_openings_instructor\n\s+check \(opened_as = 'club' or child_id is not null\);/);
  });
});

describe('/legal S3 A3: the sign-up window shows each child\'s document ticks', () => {
  it('read through house league\'s one reader, never for a withdrawn child', () => {
    const admin = read('lib/club-camp-admin-server.ts');
    assert.match(admin, /const held = children\.filter\(c => !c\.answers_cleared_at\)\.map\(c => c\.id\);/);
    assert.match(admin, /readSubjectDocuments\(formId, 'club_camp_children', held\)/);
    assert.match(read('lib/club-form-staff.ts'), /readSubjectDocuments\(formId, 'league_registrations', \[input\.reg\.id\]\)/);
    assert.match(read('components/admin/kit/club/events/CampRecordWindow.tsx'), /FW\.tickLines\(d\)\.map/);
  });
});

describe('owner ruling 2026-12-23: only staff who read health answers put an instructor on a camp', () => {
  const src = read('lib/club-camp-staff-server.ts');
  it('the server refuses adding one, giving one more sessions, or their invite again', () => {
    assert.match(src, /if \(input\.kind === 'instructor' && !actor\.readsHealth\) return refuse\(403, S\.say\.instructorHealthOnly\);/);
    assert.match(src, /if \(add\.length && row\.kind === 'instructor' && !actor\.readsHealth\) return refuse\(403, S\.say\.instructorHealthOnly\);/);
    assert.match(src, /resendCampInvite[^]*?if \(!actor\.readsHealth\) return refuse\(403, S\.say\.instructorHealthOnly\);/);
  });
  it('helpers and Remove stay open to anyone who opens Events', () => {
    const remove = src.slice(src.indexOf('export async function removeCampStaff'));
    assert.doesNotMatch(remove.slice(0, remove.indexOf('\n}\n')), /readsHealth/);
  });
  it('both routes ask the event health rule', () => {
    for (const f of ['app/api/admin/events/[eventId]/camp-staff/route.ts', 'app/api/admin/events/[eventId]/camp-staff/[staffId]/route.ts']) {
      assert.match(read(f), /readsHealth: readsEventHealth\(\{ role: \w+\.ctx\.role, capabilities: \w+\.ctx\.capabilities \}, \w+\.ctx\.org\)/, f);
    }
  });
  it('the window greys the choice with the reason, and an instructor\'s sessions can only be taken away', () => {
    const w = read('components/admin/kit/club/events/CampStaffWindow.tsx');
    assert.match(w, /disabled=\{isMinor \|\| !instructors\}/);
    assert.match(w, /!instructors \? W\.instructorHealthOnly/);
    assert.match(w, /const addLocked = !!line && line\.kind === 'instructor' && !instructors;/);
  });
});

describe('the first half\'s /review, the small ones fixed here', () => {
  const src = read('lib/club-camp-instructor-server.ts');
  it('an instructor later ticked Under 18 in People reads as removed', () => {
    assert.match(src, /l\.club_helpers\?\.under_18 && !l\.removed_at \? \{ \.\.\.l, removed_at: 'under_18' \} : l/);
  });
  it('the guardian phone line is written only for a child accepted in that session', () => {
    const fn = src.slice(src.indexOf('export async function logGuardianPhone'));
    assert.match(fn, /\.eq\('session_id', sessionId\)\.eq\('child_id', childId\)\.eq\('state', 'accepted'\)/);
  });
  it('the coach sign-up takes the instructor\'s Terms door only while camps are switched on', () => {
    assert.match(read('app/api/auth/coach-signup/route.ts'), /campsOpen\(\) \? COACH_SIGNUP_DOORS : COACH_SIGNUP_DOORS\.filter\(d => d !== 'camp_instructor_invite'\)/);
  });
});
