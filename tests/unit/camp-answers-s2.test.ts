/**
 * CAMPS ANSWERS, SESSION 2 (owner ruled 2026-12-30; docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md, answers 1, 2 and 6).
 *   1. a camp family changes its own answers and phone on Your sign-up until the camp's last day ends, and the club's record says so;
 *   2. the photo answer is shown to the club and the instructor, and changed by the family or recorded by the club;
 *   6. eight children at once on the family's form, and one press that declines a whole sign-up.
 * The database's own half (its locks, its refusals, the all-or-nothing) is tests/sql/camp-answers-fixture.sql, 11 rules.
 */
import './_camps-open-for-test.ts';
import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import {
  CAMP_CHILDREN_MAX, CAMP_CHILDREN_MAX_CLUB, CAMP_SIGNUP_WORDS as W, campAnswerMark, campDeclineAll, campDeclineAllShows, campMarkWords, checkCampSignup, withDeclineAll,
} from '../../lib/club-camp-signup.ts';
import { CAMP_PHOTO_WORDS } from '../../lib/club-photo-words.ts';
import { recordsPhotoYes } from '../../lib/club-photos-access.ts';
import { readCode } from './_source-code.ts';
import { billingTestLoader } from './_billing-test-loader.ts';

const U = (n: number) => `${String(n).repeat(8)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`;
const [MAYA, LEO, SIGNUP, SUB, SESSION, OTHER, Q_ALLERGY, Q_SHIRT, Q_FILE] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(U);
const NEW_FILE = 'abababab-abab-4bab-8bab-abababababab';
type Row = Record<string, unknown>;

/** A database of plain rows: the filters these reads use, nothing more. */
function fakeDb(tables: Record<string, Row[]>, rpc: (fn: string, a: Row) => { data: unknown; error: unknown } = () => ({ data: null, error: null })) {
  const removed: string[][] = [], calls: [string, Row][] = [];
  const from = (table: string) => {
    let rows = [...(tables[table] ?? [])];
    let one = false;
    const q: Record<string, unknown> = {
      then: (ok: (v: unknown) => unknown, no?: (e: unknown) => unknown) => Promise.resolve({ data: one ? rows[0] ?? null : rows, error: null, count: rows.length }).then(ok, no),
    };
    for (const m of ['select', 'order', 'limit', 'lt', 'not']) q[m] = () => q;
    // Pages: everything is on the first.
    q.range = (a: number) => { if (a > 0) rows = []; return q; };
    q.eq = (c: string, v: unknown) => { if (!c.includes('.')) rows = rows.filter(r => !(c in r) || r[c] === v); return q; };
    q.is = (c: string, v: unknown) => { rows = rows.filter(r => (r[c] ?? null) === v); return q; };
    q.in = (c: string, v: unknown[]) => { rows = rows.filter(r => v.includes(r[c])); return q; };
    q.maybeSingle = q.single = () => { one = true; return q; };
    return q;
  };
  return {
    removed, calls,
    client: { from, rpc: async (fn: string, a: Row) => { calls.push([fn, a]); return rpc(fn, a); }, storage: { from: () => ({ remove: async (p: string[]) => { removed.push(p); return { error: null }; } }) } },
  };
}

const question = (id: string, label: string, type: string, extra: Row = {}) => ({ id, label, type, asked: 'per_subject', required: false, health: false, instructorSees: false, choices: [], hint: null, ...extra });
const FORM = { questions: [question(Q_ALLERGY, 'Allergies', 'short_answer', { health: true, instructorSees: true }), question(Q_SHIRT, 'Shirt size', 'short_answer', { required: true }), question(Q_FILE, 'Medical form', 'file')], documents: [] };
const answer = (id: string, child: string | null, extra: Row = {}) => ({
  question_id: id, subject_id: child, submission_id: SUB, value_text: null, value_choice_ids: null, value_bool: null, value_date: null, file_id: null, removed_at: null, created_at: '2027-06-01T12:00:00Z', updated_at: '2027-06-01T12:00:00Z', file: null, ...extra,
});
const at = (now: string) => mock.timers.enable({ apis: ['Date'], now: new Date(now) });
afterEach(() => mock.timers.reset());

describe('1 · a family changes its own answers until the camp\'s last day ends', () => {
  const event = { id: 'e1', name: 'Summer camp', kind: 'camp', startsOn: '2027-07-05', endsOn: '2027-07-20', cancelledAt: null as string | null };
  const mine = (states: [string, string][] = [['accepted', 'review'], ['withdrawn', 'withdrawn']]) => ({
    id: SIGNUP, version: 2, ref: 'C-1', children: [MAYA, LEO].map((id, i) => ({ id, position: i, firstName: ['Maya', 'Leo'][i], withdrawn: false, sessions: states[i].map(state => ({ state })) })),
  });
  function family(opts: { answers?: Row[]; cleared?: string[]; rpc?: (fn: string, a: Row) => { data: unknown; error: unknown }; ev?: Partial<typeof event>; files?: Row[]; states?: [string, string][] } = {}) {
    const db = fakeDb({
      club_camp_signups: [{ id: SIGNUP, org_id: 'o1', guardian_phone: '519-555-0101', submission_id: SUB }],
      club_camp_children: [MAYA, LEO].map(id => ({ id, signup_id: SIGNUP, answers_cleared_at: opts.cleared?.includes(id) ? '2027-07-01T00:00:00Z' : null })),
      club_form_answers: opts.answers ?? [answer(Q_ALLERGY, MAYA, { value_text: 'Peanuts, has an EpiPen' }), answer(Q_SHIRT, MAYA, { value_text: 'Medium' })],
      club_form_files: opts.files ?? [],
    }, opts.rpc);
    const lib = billingTestLoader({
      './supabase-admin': { supabaseAdmin: db.client }, './camps-open': { campsOpen: () => true },
      './club-camp-signup-server': { openCampSignup: async () => ({ ok: false }), readCampSignupForm: async () => FORM },
      './club-form-server': { eventFormId: async () => 'f1', CLUB_FORM_BUCKET: 'club-form-files' },
      './club-event-public-server': {}, './club-photo-answers': { photoPickIn: (v: unknown) => (v === 'yes' || v === 'no' ? v : null) },
    })('lib/club-camp-family-edit.ts') as typeof import('../../lib/club-camp-family-edit.ts');
    return { ...lib, db, place: { org: { id: 'o1', name: 'Riverdale' }, event: { ...event, ...opts.ev }, mine: mine(opts.states) } as never };
  }

  it('after sign-ups close and up to the end of the last day it saves; the day after, it shows and doesn\'t change', async () => {
    at('2027-07-20T22:00:00Z');
    const open = family();
    assert.equal((await open.readCampAnswers(open.place))!.open, true, 'the last day, long after the last session started');
    assert.equal((await open.saveCampAnswers(open.place, { child: MAYA, answers: [{ questionId: Q_SHIRT, text: 'Large' }] })).ok, true);
    assert.deepEqual(open.db.calls.map(([fn, a]) => [fn, a.p_child, a.p_version, a.p_phone]), [['club_camp_family_answers', MAYA, 2, null]]);
    mock.timers.reset();
    at('2027-07-21T12:00:00Z');
    const shut = family();
    const state = (await shut.readCampAnswers(shut.place))!;
    assert.deepEqual([state.open, state.shut, state.children.length], [false, 'ended', 2], 'the answers still show');
    const r = await shut.saveCampAnswers(shut.place, { child: MAYA, answers: [{ questionId: Q_SHIRT, text: 'Large' }] });
    assert.deepEqual([r.ok, !r.ok && r.status, !r.ok && r.error, shut.db.calls], [false, 409, W.mine.answersEnded, []]);
    assert.equal(await shut.campEditFormId(shut.place), null, 'and no file is taken');
  });
  it('a cancelled camp takes no change', async () => {
    at('2027-07-06T12:00:00Z');
    const f = family({ ev: { cancelledAt: '2027-07-01T00:00:00Z' } });
    const r = await f.saveCampAnswers(f.place, { phone: '519-555-0199' });
    assert.deepEqual([r.ok, !r.ok && r.error, f.db.calls], [false, W.mine.answersCancelled, []]);
  });
  it('a child whose answers are removed is not on the page and takes no change; nor does one with no session left', async () => {
    at('2027-07-06T12:00:00Z');
    const f = family({ cleared: [LEO] });
    assert.deepEqual((await f.readCampAnswers(f.place))!.children.map(c => c.firstName), ['Maya']);
    assert.equal((await f.saveCampAnswers(f.place, { child: LEO, answers: [{ questionId: Q_SHIRT, text: 'S' }] })).ok, false);
    const g = family();
    assert.deepEqual((await g.readCampAnswers(g.place))!.children.map(c => c.open), [true, false], 'Leo is in no session');
    assert.equal((await g.saveCampAnswers(g.place, { child: LEO, answers: [{ questionId: Q_SHIRT, text: 'S' }] })).ok, false);
    assert.deepEqual([...f.db.calls, ...g.db.calls], []);
    const gone = family({ cleared: [MAYA, LEO] });
    assert.equal(await gone.readCampAnswers(gone.place), null);
  });
  it('a health answer: its words never reach the page, a change to another answer leaves it alone, and it is retyped or cleared', async () => {
    at('2027-07-06T12:00:00Z');
    const f = family();
    const state = await f.readCampAnswers(f.place);
    assert.doesNotMatch(JSON.stringify(state), /Peanuts|EpiPen/);
    assert.ok(state!.children[0].answers.find(a => a.questionId === Q_ALLERGY)?.hidden, 'it says one is held');
    await f.saveCampAnswers(f.place, { child: MAYA, answers: [{ questionId: Q_SHIRT, text: 'Large' }] });
    await f.saveCampAnswers(f.place, { child: MAYA, answers: [{ questionId: Q_ALLERGY, text: 'None now' }] });
    await f.saveCampAnswers(f.place, { child: MAYA, clear: [Q_ALLERGY] });
    const sent = f.db.calls.map(([, a]) => (a.p_answers as Row[]).map(x => [x.questionId, x.text ?? null, x.clear ?? false]));
    assert.deepEqual(sent, [[[Q_SHIRT, 'Large', false]], [[Q_ALLERGY, 'None now', false]], [[Q_ALLERGY, null, true]]]);
  });
  it('a required answer is changed, never cleared; a question the form doesn\'t ask is refused', async () => {
    at('2027-07-06T12:00:00Z');
    const f = family();
    const r = await f.saveCampAnswers(f.place, { child: MAYA, clear: [Q_SHIRT] });
    assert.deepEqual([r.ok, !r.ok && Object.keys(r.errors ?? {})], [false, [`q.${Q_SHIRT}`]]);
    assert.equal((await f.saveCampAnswers(f.place, { child: MAYA, answers: [{ questionId: OTHER, text: 'x' }] })).ok, false);
    assert.equal((await f.saveCampAnswers(f.place, { child: null, answers: [{ questionId: Q_SHIRT, text: 'x' }] })).ok, false, 'asked about each child, never once');
    assert.deepEqual(f.db.calls, []);
  });
  it('a replaced file is deleted from storage at once; a file this form isn\'t holding is refused', async () => {
    at('2027-07-06T12:00:00Z');
    const f = family({ files: [{ id: NEW_FILE, form_id: 'f1', status: 'pending', question_id: Q_FILE }], rpc: () => ({ data: [{ removed_path: 'o1/f1/old.pdf' }], error: null }) });
    assert.equal((await f.saveCampAnswers(f.place, { child: MAYA, answers: [{ questionId: Q_FILE, fileId: NEW_FILE }] })).ok, true);
    assert.deepEqual(f.db.removed, [['o1/f1/old.pdf']]);
    const g = family();
    const r = await g.saveCampAnswers(g.place, { child: MAYA, answers: [{ questionId: Q_FILE, fileId: NEW_FILE }] });
    assert.deepEqual([r.ok, g.db.calls.length], [false, 0]);
  });
  it('the phone is changed, never emptied, and goes by itself', async () => {
    at('2027-07-06T12:00:00Z');
    const f = family();
    for (const phone of ['', '  ', '12', null]) {
      const r = await f.saveCampAnswers(f.place, { phone });
      assert.deepEqual([r.ok, !r.ok && r.errors?.phone], [false, W.check.phone], String(phone));
    }
    assert.equal((await f.saveCampAnswers(f.place, { phone: ' 519-555-0199 ' })).ok, true);
    assert.deepEqual(f.db.calls.map(([, a]) => [a.p_phone, a.p_child, a.p_answers]), [['519-555-0199', null, null]]);
  });
  it('what the database refuses is said in words: a replaced link, a camp that ended meanwhile, a question gone', async () => {
    at('2027-07-06T12:00:00Z');
    for (const [error, status, words] of [
      [{ code: 'ES003' }, 410, W.mine.noLonger], [{ code: 'ES092', details: 'ended' }, 409, W.mine.answersEnded], [{ code: 'ES092', details: 'gone' }, 409, W.mine.answersGone('Riverdale')],
    ] as const) {
      const f = family({ rpc: () => ({ data: null, error }) });
      const r = await f.saveCampAnswers(f.place, { phone: '519-555-0199' });
      assert.deepEqual([r.ok, !r.ok && r.status, !r.ok && r.error], [false, status, words]);
    }
  });
});

describe('1 · the club\'s record says what a family changed', () => {
  const t = (d: string) => `2027-06-${d}T16:00:00Z`;
  it('as given: nothing; saved again: changed; emptied: cleared; emptied then answered: changed; first given later: answered', () => {
    assert.equal(campAnswerMark(t('01'), { createdAt: t('01'), updatedAt: t('01') }, null), null);
    assert.deepEqual(campAnswerMark(t('01'), { createdAt: t('01'), updatedAt: t('09') }, null), { kind: 'changed', on: t('09') });
    assert.deepEqual(campAnswerMark(t('01'), null, t('09')), { kind: 'cleared', on: t('09') });
    assert.deepEqual(campAnswerMark(t('01'), { createdAt: t('10'), updatedAt: t('10') }, t('09')), { kind: 'changed', on: t('10') });
    assert.deepEqual(campAnswerMark(t('01'), { createdAt: t('05'), updatedAt: t('05') }, null), { kind: 'answered', on: t('05') });
    assert.equal(campAnswerMark(t('01'), null, null), null);
    assert.match(campMarkWords({ kind: 'cleared', on: t('09') }), /^Cleared by the family /);
  });
});

describe('2 · the instructor\'s list: "No photos" unless the answer is Yes', () => {
  const LINE = { id: 'st1', event_id: 'e1', helper_id: 'h1', removed_at: null, org_id: 'o1', user_id: 'me', kind: 'instructor', accepted_at: 'x', club_events: { name: 'Summer camp', cancelled_at: null }, club_helpers: { under_18: false } };
  const KIDS = [[MAYA, 'Maya'], [LEO, 'Leo'], [OTHER, 'Zoe']] as const;
  function phone(photos: () => { counts: boolean; answers: Map<string, { answer: 'yes' | 'no' }> }, answers: Row[] = [], clears: Row[] = []) {
    at('2027-07-06T14:00:00Z');
    const db = fakeDb({
      club_camp_staff: [LINE], club_helpers: [{ id: 'h1', first_name: 'Sam', last_name: 'Lee' }],
      club_camp_staff_sessions: [{ staff_id: 'st1', club_event_sessions: { id: SESSION, name: 'Week 1', days: ['2027-07-05', '2027-07-06', '2027-07-07'], cancelled_at: null } }],
      club_camp_child_sessions: KIDS.map(([id], i) => ({ id: `r${i}`, session_id: SESSION, child_id: id, signup_id: SIGNUP, event_id: 'e1', org_id: 'o1', state: 'accepted' })),
      club_camp_children: KIDS.map(([id, first]) => ({ id, first_name: first, last_name: 'Ng', birth_year: 2017 })),
      club_camp_signups: [{ id: SIGNUP, contact_name: 'Ana Ng', guardian_phone: '519-555-0101', submission_id: SUB, created_at: '2027-06-01T12:00:00Z' }],
      club_form_answers: answers, club_form_answer_clears: clears,
    });
    return billingTestLoader({
      './supabase-admin': { supabaseAdmin: db.client }, './camps-open': { campsOpen: () => true }, './org-audit': {}, './assistant-invite-token': {}, './db': {},
      './club-camp-signup-server': { readCampSignupForm: async () => FORM }, './club-camp-staff-server': { readSessionHelpers: async () => new Map() },
      './club-camp-instructor-places': {}, './club-form-server': { choiceWords: () => '', readAllChoices: async () => new Map() },
      './club-photo-answers': { readCampPhotoAnswers: async () => photos() },
    })('lib/club-camp-instructor-server.ts') as typeof import('../../lib/club-camp-instructor-server.ts');
  }
  const kids = async (lib: ReturnType<typeof phone>) => {
    const home = await lib.readInstructorHome('me', 'o1');
    assert.ok(home?.kind === 'sessions');
    return Object.fromEntries(home.sessions[0].children!.map(c => [c.name.split(' ')[0], c]));
  };
  it('a Yes shows nothing; a No and no answer both show it, and nothing tells the two apart', async () => {
    const c = await kids(phone(() => ({ counts: true, answers: new Map([[MAYA, { answer: 'yes' }], [LEO, { answer: 'no' }]]) })));
    assert.deepEqual([c.Maya.noPhotos, c.Leo.noPhotos, c.Zoe.noPhotos], [false, true, true]);
    assert.deepEqual(Object.keys(c.Leo).sort(), Object.keys(c.Zoe).sort());
    assert.ok(!Object.keys(c.Leo).some(k => /answer|photoAnswer/i.test(k)));
  });
  it('the club asks nothing and holds nothing: nobody is marked; the answers can\'t be read: everybody is', async () => {
    const quiet = await kids(phone(() => ({ counts: false, answers: new Map() })));
    assert.deepEqual(Object.values(quiet).map(c => c.noPhotos), [false, false, false]);
    mock.timers.reset();
    const log = mock.method(console, 'error', () => {});
    const blind = await kids(phone(() => { throw new Error('down'); }));
    log.mock.restore();
    assert.deepEqual(Object.values(blind).map(c => c.noPhotos), [true, true, true]);
  });
  it('a health answer the family emptied keeps its Health button and is said there; a "no" that is as given has none', async () => {
    const answers = [answer(Q_ALLERGY, LEO, { value_text: 'No' }), answer(Q_ALLERGY, OTHER, { value_text: 'No', updated_at: '2027-07-02T12:00:00Z' })];
    const lib = phone(() => ({ counts: false, answers: new Map() }), answers, [{ submission_id: SUB, question_id: Q_ALLERGY, subject_id: MAYA, cleared_at: '2027-07-03T12:00:00Z' }]);
    const c = await kids(lib);
    assert.deepEqual([c.Maya.health, c.Leo.health, c.Zoe.health], [true, false, true]);
    const open = await lib.openChildHealth({ id: 'me' }, 'o1', SESSION, MAYA);
    assert.ok(open.kind === 'open');
    assert.deepEqual(open.answers.map(a => [a.label, a.text, a.mark?.kind]), [['Allergies', W.record.notAnswered, 'cleared']]);
  });
});

describe('2 · the club records a written photo answer, and 6 · the club declines a whole sign-up', () => {
  function club(opts: { cleared?: boolean; result?: unknown; error?: unknown; told?: boolean } = {}) {
    const log: unknown[] = [];
    const db = fakeDb({ club_camp_children: [{ id: MAYA, signup_id: SIGNUP, event_id: 'e1', org_id: 'o1', first_name: 'Maya', answers_cleared_at: opts.cleared ? 'x' : null }],
      club_camp_signups: [{ id: SIGNUP, event_id: 'e1', org_id: 'o1' }] },
      (fn, a) => { log.push([fn, a.p_rows]); return { data: opts.result ?? { ended: ['r1', 'r2'], offered: ['w9'], fee: true }, error: opts.error ?? null }; });
    const lib = billingTestLoader({
      './supabase-admin': { supabaseAdmin: db.client }, './camps-open': { campsOpen: () => true }, './db': {},
      './org-audit': { writeOrgAudit: async (_o: string, _u: string, _t: null, action: string) => { log.push(['audit', action]); }, writeOrgAuditFirst: async () => {} },
      './club-form-server': {}, './club-form-staff': {}, './club-events-server': {}, './club-camp-terms-server': {}, './club-camp-money-club-server': {},
      './club-camp-money-server': { closeCampPageOf: async () => { log.push(['page closed']); return {}; }, campRecordOfSignup: async () => ({ id: 'rec1' }) },
      './club-photo-answers': { photoPickIn: (v: unknown) => (v === 'yes' || v === 'no' ? v : null), recordCampPhotoAnswer: async (i: { answer: string; guardianName: string }) => { log.push(['photo', i.answer]); return i.guardianName ? { ok: true } : { ok: false, reason: 'bad_name' }; } },
      './club-camp-signup-server': {
        sendCampDeclinedAll: async (_o: unknown, _e: unknown, _s: string, fee: boolean) => { log.push(['email', fee]); return opts.told ?? true; },
        sendCampOffersQuietly: async (ids: string[]) => { log.push(['offers', ids]); },
      },
    })('lib/club-camp-admin-server.ts') as typeof import('../../lib/club-camp-admin-server.ts');
    return { ...lib, log };
  }
  const org = { id: 'o1', name: 'Riverdale', slug: 'riverdale' } as never;
  const event = { id: 'e1', name: 'Summer camp', endsOn: '2027-07-20', cancelledAt: '2027-07-01' } as never;
  const written = { child: MAYA, name: 'Ana Ng', email: '', on: '2027-07-01', tick: true };

  it('anyone who opens Events records a No; a Yes only an owner or admin; a cancelled or finished camp still takes one', async () => {
    for (const [answer, admin, ok] of [['no', false, true], ['no', true, true], ['yes', true, true], ['yes', false, false]] as const) {
      const c = club();
      const r = await c.campClubRecordPhoto(org, event, SIGNUP, { ...written, answer }, 'me', admin);
      assert.equal(r.ok, ok, `${answer} by ${admin ? 'an admin' : 'staff'}`);
      assert.deepEqual(c.log, ok ? [['photo', answer], ['audit', 'camp_photo_recorded']] : []);
      if (!r.ok) assert.deepEqual([r.status, r.error], [403, CAMP_PHOTO_WORDS.yesNeedsAdmin]);
    }
    assert.deepEqual((['owner', 'admin', 'staff'] as const).map(r => recordsPhotoYes(r as never)), [true, true, false]);
    assert.equal(readCode('app/api/admin/events/[eventId]/camp-signups/signups/[signupId]/route.ts').match(/recordsPhotoYes\(at\.ctx\.role\)/g)?.length, 2);
    assert.match(readCode('app/api/admin/events/[eventId]/camp-signups/signups/[signupId]/route.ts'), /timeZone: at\.ctx\.org\.timeZone/, 'the written day is read on the club’s clock');
  });
  it('nothing without the tick, the name, or an answer still held', async () => {
    const c = club();
    assert.equal((await c.campClubRecordPhoto(org, event, SIGNUP, { ...written, answer: 'no', tick: false }, 'me', true)).ok, false);
    assert.equal((await c.campClubRecordPhoto(org, event, SIGNUP, { ...written, answer: 'no', name: '' }, 'me', true)).ok, false);
    const gone = club({ cleared: true });
    assert.equal((await gone.campClubRecordPhoto(org, event, SIGNUP, { ...written, answer: 'no' }, 'me', true)).ok, false);
    assert.deepEqual([c.log, gone.log], [[['photo', 'no']], []], 'and no line on the log');
  });
  it('one press: the pay page closed, one database step, one email, then the freed spots', async () => {
    const c = club();
    const r = await c.campClubDeclineAll(org, event, SIGNUP, [MAYA, LEO], 'me', true);
    assert.deepEqual([r.ok, r.ok && r.told], [true, true]);
    assert.deepEqual(c.log,
      [['page closed'], ['club_camp_decline_signup', [MAYA, LEO]], ['audit', 'camp_signup_decline_all'], ['email', true], ['offers', ['w9']]]);
  });
  it('another camp’s sign-up is refused before its family’s payment page is touched', async () => {
    const c = club();
    const r = await c.campClubDeclineAll(org, { ...(event as object), id: 'e2' } as never, SIGNUP, [MAYA], 'me', true);
    assert.deepEqual([r.ok, !r.ok && r.status, c.log], [false, 404, []]);
  });
  it('the tick off sends no email; a list that moved, or a family paying, refuses all of it', async () => {
    const quiet = club();
    const r = await quiet.campClubDeclineAll(org, event, SIGNUP, [MAYA], 'me', false);
    assert.deepEqual([r.ok && r.told, quiet.log.some(l => (l as unknown[])[0] === 'email')], [undefined, false]);
    for (const [error, words] of [[{ code: 'ES092', details: 'changed' }, W.check.wrongState], [{ code: 'ES096', details: 'open' }, /payment page now/]] as const) {
      const c = club({ error });
      const no = await c.campClubDeclineAll(org, event, SIGNUP, [MAYA], 'me', true);
      assert.ok(!no.ok && no.status === 409);
      if (typeof words === 'string') assert.equal(no.error, words); else assert.match(no.error, words);
      assert.ok(!c.log.some(l => ['email', 'offers', 'audit'].includes((l as string[])[0])));
    }
  });
});

describe('6 · who a whole decline takes off, named before the press', () => {
  const sessions = [{ id: SESSION, cancelled: false, started: false }, { id: OTHER, cancelled: false, started: true }];
  const camp = { cancelled: false, ended: false };
  const row = (id: string, state: string, sessionId = SESSION, money: Row | null = null) => ({ id, state, sessionId, money }) as never as Parameters<typeof campDeclineAll>[0][number] & { id: string };
  const said = (rows: ReturnType<typeof row>[]) => { const d = campDeclineAll(rows, sessions, camp); return { off: d.off.map(r => r.id), stay: d.stay.map(s => [s.row.id, s.why]), fee: d.fee }; };
  it('a paid child stays, and the rest come off', () => {
    assert.deepEqual(said([row('a', 'accepted', SESSION, { owedCents: 0, heldCents: 20000 }), row('b', 'accepted', SESSION, { owedCents: 20000, heldCents: 0 }), row('c', 'review')]),
      { off: ['b', 'c'], stay: [['a', 'money']], fee: true });
  });
  it('two in one waitlist both come off (the database ends every row before it offers a spot)', () => {
    assert.deepEqual(said([row('a', 'accepted'), row('b', 'waitlist'), row('c', 'waitlist')]), { off: ['a', 'b', 'c'], stay: [], fee: false });
  });
  it('a started session: a child in review comes off, an unpaid fee comes off as Take off, a free child and one given everything back stay', () => {
    assert.deepEqual(said([row('a', 'review', OTHER), row('b', 'accepted', OTHER, { owedCents: 5000, heldCents: 0 }), row('c', 'accepted', OTHER),
      row('d', 'accepted', OTHER, { owedCents: 0, heldCents: 0 })]),
      { off: ['a', 'b'], stay: [['c', 'started'], ['d', 'started']], fee: true });
  });
  it('it shows only with more than one in play and one that can come off, after Decline in the menu', () => {
    assert.equal(campDeclineAllShows({ off: [1], stay: [] }), false);
    assert.equal(campDeclineAllShows({ off: [1], stay: [1] }), true);
    assert.equal(campDeclineAllShows({ off: [], stay: [1, 1] }), false);
    assert.deepEqual(withDeclineAll(['decline', 'move', 'send_link']), ['decline', 'decline_all', 'move', 'send_link']);
    assert.deepEqual(withDeclineAll(['send_link']), ['decline_all', 'send_link']);
  });
  it('the email names no child and gives no reason', () => {
    const D = W.email.declinedAll;
    assert.equal(D.body('Riverdale', 'Summer camp', false), 'Riverdale couldn’t take your sign-up for Summer camp.');
    const src = readCode('lib/club-camp-signup-server.ts');
    const fn = src.slice(src.indexOf('export async function sendCampDeclinedAll'), src.indexOf('type CampMoveChange'));
    assert.doesNotMatch(fn, /first_name|firstName|club_camp_children/);
  });
});

describe('6 · eight children at once on the family\'s form, twenty on the club\'s', () => {
  const kids = (n: number) => ({
    children: Array.from({ length: n }, (_, i) => ({ firstName: `Kid${i}`, lastName: 'Ng', birthYear: '2017', sessions: [SESSION] })),
    contact: { name: 'Ana Ng', email: 'ana@example.com', phone: '519-555-0101' }, guardian: true,
  });
  const check = (n: number, byClub: boolean) => checkCampSignup(kids(n), { settings: { bornFrom: null, bornTo: null }, sessionIds: [SESSION] }, byClub) as { ok: boolean; errors?: { children?: string } };
  it('eight pass and nine are refused in house league\'s words; the club\'s nine and twenty pass, twenty-one don\'t', () => {
    assert.deepEqual([CAMP_CHILDREN_MAX, CAMP_CHILDREN_MAX_CLUB], [8, 20]);
    assert.equal(check(8, false).ok, true);
    assert.equal(check(9, false).errors?.children, 'You can sign up 8 children at once. Sign up again for more.');
    for (const n of [9, 20]) assert.equal(check(n, true).ok, true, `the club adds ${n}`);
    assert.equal(check(21, true).errors?.children, W.check.tooManyClub);
  });
  it('the line stands where "Add a child" was, on both forms', () => {
    assert.match(readCode('components/public/ClubCampSignupForm.tsx'), /CAMP_CHILDREN_MAX\b[^;]*?\.most/);
    assert.match(readCode('components/admin/kit/club/events/CampAddWindow.tsx'), /CAMP_CHILDREN_MAX_CLUB/);
  });
});
