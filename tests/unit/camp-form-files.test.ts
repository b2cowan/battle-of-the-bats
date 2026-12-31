/**
 * A CAMP'S FORM TAKES FILES AND DOCUMENTS (Board Ready Stage 7 Session 3, second half; mig 666). A camp or clinic's sign-up form
 * is the season's form in its own address: File questions (uploaded the moment they are chosen) and documents to read (a PDF opened
 * through our server, then ticked). A banquet's form keeps today's rules: no File question (mig 569, ES020) and no documents.
 * Source guards in the repo's style: the shapes, the club's screen, the club's and the family's doors, the press.
 */
import './_camps-open-for-test.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode, filesUnder } from './_source-code.ts';
import { CAMP_FORM_SHAPE, EVENT_FORM_SHAPE, readQuestionInput } from '../../lib/club-form.ts';
import { CAMP_SIGNUP_WORDS as W, GUARDIAN_LINE } from '../../lib/club-camp-signup.ts';

const ADMIN = 'app/api/admin/events/[eventId]/form';
const PUBLIC = 'app/api/public/events/[orgSlug]/[eventSlug]/form';

describe('the two shapes: a banquet has no file and no documents, a camp has both', () => {
  it('the banquet keeps EVENT_FORM_SHAPE and a File question is refused for it; the camp takes one', () => {
    assert.equal(EVENT_FORM_SHAPE.files, false);
    assert.equal(CAMP_FORM_SHAPE.files, true);
    assert.equal(CAMP_FORM_SHAPE.subject, 'child', 'asked about each child');
    assert.equal(CAMP_FORM_SHAPE.perSubject, true);
    assert.equal(CAMP_FORM_SHAPE.boardSwitch, false, 'a camp has no draft board');
    assert.ok('error' in readQuestionInput({ type: 'file', label: 'Photo' }, null, () => 'q', EVENT_FORM_SHAPE));
    assert.ok(!('error' in readQuestionInput({ type: 'file', label: 'Medical form' }, null, () => 'q', CAMP_FORM_SHAPE)));
  });
  it('the question routes pick the shape by the event\'s kind', () => {
    for (const f of [`${ADMIN}/questions/route.ts`, `${ADMIN}/questions/[questionId]/route.ts`]) {
      assert.match(readCode(f), /eventFormShape\(isCampKind\(event\.kind\)\)/, f);
    }
    assert.match(readCode('lib/club-form.ts'), /eventFormShape = \(camp: boolean\): FormShape => \(camp \? CAMP_FORM_SHAPE : EVENT_FORM_SHAPE\)/);
  });
  it('the form read says whether the event is a camp, and only a camp\'s documents reorder', () => {
    const route = readCode(`${ADMIN}/route.ts`);
    assert.match(route, /event: \{ id: event\.id, name: event\.name, camp: isCampKind\(event\.kind\) \}/);
    assert.match(route, /body\.kind === 'documents' && isCampKind\(event\.kind\)\) return reorderForm\(/);
  });
});

describe('the club\'s screen: a banquet\'s hides Documents, a camp\'s shows them with the camp\'s words', () => {
  const screen = readCode('components/admin/kit/club/league/form/SignupFormScreen.tsx');
  it('follows the server\'s word on camp-ness', () => {
    assert.match(screen, /const camp = !!event && read\?\.event\?\.camp === true;/);
    assert.match(screen, /const shape = event \? eventFormShape\(camp\)/);
    assert.match(screen, /\{\(!event \|\| camp\) && <ClubSection id="form-documents"/);
    assert.match(screen, /apiBase=\{`\$\{apiBase\}\/documents`\}/);
    assert.match(screen, /event \? \(camp \? event\.campFixedCard : event\.fixedCard\)/);
  });
  it('the fixed card for a camp is the camp\'s words, never inline strings', () => {
    assert.deepEqual([...W.formFixed], [
      GUARDIAN_LINE,
      'Each child’s first and last name and year of birth',
      'The sessions for each child',
      'A contact name, email and phone',
    ]);
    const q = readCode('components/admin/kit/club/events/EventQuestionsScreen.tsx');
    assert.match(q, /campFixedCard: card\(CW\.formFixed\)/);
    assert.match(q, /fixedCard: card\(Q\.fixed\)/);
    assert.doesNotMatch(q, /year of birth/);
  });
});

describe('the club\'s document doors refuse an event that is not a camp', () => {
  const lib = readCode('lib/club-camp-form-admin.ts');
  it('one gate: the hold, Events\' own gate, then a camp or a 404', () => {
    assert.match(lib, /if \(!campsOpen\(\)\) return \{ failure:/);
    assert.match(lib, /await requireEvents\(req\)/);
    assert.match(lib, /readClubEvent\(gate\.ctx\.org\.id, eventId\)/);
    assert.match(lib, /if \(!event \|\| !isCampKind\(event\.kind\)\) return \{ failure:/);
    assert.match(lib, /ensureEventForm\(gate\.ctx\.org\.id, event\.id\)/);
  });
  it('the four routes are the season\'s four through it, with no email and no audit line', () => {
    const doors: [string, RegExp][] = [
      [`${ADMIN}/documents/route.ts`, /addDocument\(at\.ctx, at\.formId, req\)/],
      [`${ADMIN}/documents/[documentId]/route.ts`, /patchDocument\(at\.formId, documentId, req\)/],
      [`${ADMIN}/documents/[documentId]/file/route.ts`, /openDocumentFile\(at\.formId, documentId, req\)/],
      [`${ADMIN}/documents/[documentId]/versions/route.ts`, /addDocumentVersion\(at\.ctx, at\.formId, documentId, req\)/],
    ];
    for (const [f, call] of doors) {
      const src = readCode(f);
      assert.match(src, /await campFormAt\(req, eventId\)/, f);
      assert.match(src, call, f);
      assert.doesNotMatch(src, /sendEmail|sendClubEmail|writeOrgAudit|org_audit_log/i, f);
    }
    assert.equal(filesUnder('app/api/admin/events/[eventId]/form/documents', '.ts').filter(f => f.endsWith('route.ts')).length, 4);
  });
});

describe('the family\'s doors: each asks the camps hold first and is the camp\'s own', () => {
  const files = readCode(`${PUBLIC}/files/route.ts`);
  const one = readCode(`${PUBLIC}/files/[fileId]/route.ts`);
  const open = readCode(`${PUBLIC}/documents/[documentId]/open/route.ts`);
  it('every one answers 404 while the hold is shut, before anything else', () => {
    for (const [name, src] of [['upload', files], ['remove', one], ['open', open]] as const) {
      const body = src.slice(src.indexOf('withObservability('));
      const at = body.indexOf('campsOpen()');
      assert.ok(at > 0 && at < body.indexOf('await params') && at < body.indexOf('throttleSignupFiles(req)'), `${name} asks the hold first`);
    }
    assert.match(readCode('lib/club-camp-form-family.ts'), /if \(!campsOpen\(\)\) return null;/);
  });
  it('the camp is read through the one door: a camp taking sign-ups, never a banquet', () => {
    const lib = readCode('lib/club-camp-form-family.ts');
    assert.match(lib, /!isCampKind\(found\.event\.kind\) \|\| !found\.event\.camp \|\| found\.event\.cancelledAt \|\| !found\.event\.signup\.on/);
    assert.match(lib, /eventFormId\(found\.event\.id\)/, 'a read, never a form made by a stranger\'s request');
    for (const src of [files, one, open]) assert.match(src, /readCampFormDoor\(orgSlug, eventSlug\)/);
  });
  it('the upload is the season\'s: throttled, a live file question of THIS form, checked from its bytes, stored waiting', () => {
    assert.match(files, /throttleSignupFiles\(req\)/);
    // The one taking of a file, for the form and for Your sign-up (camps answers, Session 2).
    assert.match(files, /takeCampFile\(req, \{ orgId: door\.org\.id, formId: door\.formId \}\)/);
    const take = readCode('lib/club-camp-form-family.ts');
    assert.match(take, /readCampFileQuestion\(door\.formId, questionId\)/);
    assert.match(take, /eq\('form_id', formId\)\.eq\('question_type', 'file'\)\.is\('archived_at', null\)/);
    assert.match(take, /checkDocumentUpload\(bytes, file\.name \|\| 'file', FAMILY_FILE_KINDS\)/);
    assert.match(take, /FORM_LIMITS\.fileBytes/);
    assert.match(take, /storeFamilyFile\(\{ orgId: door\.orgId, formId: door\.formId, questionId: question, bytes, \.\.\.checked \}\)/);
    assert.match(take, /sweepWaitingFiles\(\{ limit: 20 \}\)/);
    assert.match(files, /previewWriteRefusal\(door\.org\)/);
  });
  it('the remove deletes only a PENDING file of this camp\'s form; the season\'s remove is as it was', () => {
    assert.match(one, /removeCampWaitingFile\(door\.formId, fileId\)/);
    const fam = readCode('lib/club-form-family.ts');
    assert.match(fam, /\.eq\('id', fileId\)\.eq\('status', 'pending'\)\.eq\('form_id', formId\)/);
    assert.match(fam, /\.eq\('club_forms\.owner_table', 'league_seasons'\)\.eq\('club_forms\.owner_id', seasonId\)/, 'the season\'s own query is untouched');
  });
  it('opening a document leaves the receipt on the camp\'s own path, which the sign-up press falls under', () => {
    assert.match(open, /d\.id === documentId && d\.source === 'pdf'/);
    assert.match(open, /doc\.versionId !== versionId\) return gone\(409/);
    assert.match(open, /res\.cookies\.set\(handoverCookieName\(doc\.id\), receipt,/);
    assert.match(open, /path: `\/api\/public\/events\/\$\{orgSlug\}\/\$\{eventSlug\}`/);
    assert.match(open, /door\.org\.isPreview\) return gone\(404/);
  });
});

describe('the press: files proved, ticks built from the hand-over receipts', () => {
  const place = readCode('lib/club-camp-signup-place.ts');
  it('a file answer is asked and proved against the form (no skipped question)', () => {
    assert.doesNotMatch(place, /q\.type !== 'file'/);
    assert.match(place, /checkFileUses\(formId,/);
    // The answers come in through the shared reader, which keeps a file question's id.
    assert.match(place, /rawSignupAnswers\(body\.answers, CAMP_CHILDREN_MAX\)/);
    assert.match(readCode('lib/club-event-signup.ts'), /type RawSignupAnswer = \{[^}]*fileId\?: string/);
  });
  it('one tick per document, with the receipt; a missing tick and an unopened PDF are refused in the form\'s words', () => {
    assert.match(place, /handoversFrom\(cookie, form\.documents\)/);
    assert.match(place, /ticked\.get\(d\.id\) !== d\.versionId\) docErrors\[`documents\.\$\{d\.id\}`\] = FW_FORM\.docMissing\(d\.name, d\.tickKind, d\.source === 'pdf'\)/);
    assert.match(place, /d\.source === 'pdf' && !handedOver\.has\(d\.id\)\) docErrors\[`documents\.\$\{d\.id\}`\] = FW_FORM\.docNotOpened\(d\.name\)/);
    assert.match(place, /ticks: form\.documents\.map\(d => \(\{ documentId: d\.id, versionId: d\.versionId, sentence: d\.sentence, handedOverAt: handedOver\.get\(d\.id\)\?\.toISOString\(\) \?\? null \}\)\)/);
    assert.doesNotMatch(place, /ticks: \[\]/);
  });
  it('the sign-up route hands the press its cookie reader, and a changed form comes back whole', () => {
    const route = readCode('app/api/public/events/[orgSlug]/[eventSlug]/sign-up/route.ts');
    assert.match(route, /const jar = await cookies\(\);/);
    assert.match(route, /placeCampSignup\(found\.org, found\.event, body, email => throttlePublicFormRecipient\(email\), name => jar\.get\(name\)\?\.value\)/);
    assert.match(place, /form: formOf\(form\)/);
    assert.match(place, /Pick<SignupFormView, 'questions' \| 'documents' \| 'stamp'>/);
  });
  it('the photo answers module is still reached by this one place only, and not by anything new', () => {
    const importers = ['app', 'lib', 'components'].flatMap(d => filesUnder(d, '.ts').concat(filesUnder(d, '.tsx')))
      .filter(f => /from '(@\/lib|\.)\/club-photo-answers'/.test(readCode(f)));
    for (const f of ['lib/club-camp-form-family.ts', 'lib/club-camp-form-admin.ts']) assert.ok(!importers.includes(f), f);
  });
});

describe('the family\'s page asks the club\'s files and documents', () => {
  const form = readCode('components/public/ClubCampSignupForm.tsx');
  it('no file question is filtered out, and the files go to the camp\'s upload door', () => {
    assert.doesNotMatch(form, /q\.type !== 'file'/);
    assert.match(form, /filesUrl: `\$\{p\.formUrl\}\/files`/);
    assert.match(form, /fetch\(`\$\{p\.formUrl\}\/files\/\$\{v\.file\.id\}`, \{ method: 'DELETE' \}\)/, 'a removed child\'s waiting files go');
  });
  it('documents are drawn with DocumentBlock, opened through the camp\'s door, and sent as ticks', () => {
    assert.match(form, /<DocumentBlock key=\{d\.id\}/);
    assert.match(form, /\$\{p\.formUrl\}\/documents\/\$\{d\.id\}\/open\?v=\$\{d\.versionId\}/);
    assert.match(form, /documents: form\.documents\.filter\(d => ticked\[d\.id\] && \(d\.source === 'text' \|\| opened\[d\.id\]\)\)\.map\(d => \(\{ id: d\.id, versionId: d\.versionId \}\)\)/);
    assert.match(form, /disabled=\{busy \|\| uploading\}/);
  });
  it('the page hands it the documents and the camp\'s form address', () => {
    const page = readCode('app/[orgSlug]/events/[eventSlug]/sign-up/page.tsx');
    assert.match(page, /documents=\{form\.documents\}/);
    assert.match(page, /formUrl=\{`\/api\/public\/events\/\$\{encodeURIComponent\(orgSlug\)\}\/\$\{encodeURIComponent\(eventSlug\)\}\/form`\}/);
  });
});

describe('the club reaches a camp form’s questions page', () => {
  // Owner 2026-12-24: the Questions row and its Edit door moved from under the Sessions card to the camp's facts card.
  it('the camp’s facts card carries the Questions row and its Edit door (a camp has no event Sign-up card)', () => {
    const page = readCode('components/admin/kit/club/events/EventPage.tsx');
    assert.match(page, /const questionsDoor = <Link className=\{css\.factDoor\} href=\{`\/\$\{slug\}\/admin\/events\/\$\{eventId\}\/questions`\} aria-label=\{W\.signupCard\.editQuestions\}>/);
    // Drawn in the camp's own rows of the facts card, beside how the camp takes sign-ups, with the door whether or not it has questions.
    const campRows = page.slice(page.indexOf('<dt>{CP.factSignups}</dt>'), page.indexOf('{fieldTime.length > 0 && ('));
    assert.match(campRows, /<dt>\{W\.signupCard\.questions\}<\/dt>/);
    assert.equal(campRows.match(/\{questionsDoor\}/g)?.length, 2);
  });
});

describe('the club opens a family’s camp file (owner 2026-12-21)', () => {
  const lib = readCode('lib/club-camp-admin-server.ts');
  const body = lib.slice(lib.indexOf('export async function openCampFile'), lib.indexOf('export async function campClubSendLink') > lib.indexOf('export async function openCampFile') ? lib.indexOf('export async function campClubSendLink') : undefined);
  it('only an attached file of this sign-up’s answers, a health one only for who reads health, never a withdrawn child’s', () => {
    assert.match(body, /\.eq\('submission_id', s\.submission_id\)\.eq\('file_id', input\.fileId\)/);
    assert.match(body, /if \(!question \|\| \(question\.health && !input\.health\)\) return null;/);
    assert.match(body, /answers_cleared_at\) return null;/);
    assert.match(body, /f\.status !== 'attached'\) return null;/);
  });
  it('the opening is recorded before the one-hour download link is made, without the file’s name', () => {
    const logged = body.indexOf('writeOrgAuditFirst(');
    assert.ok(logged > 0 && body.indexOf('createSignedUrl(') > logged, 'recorded first');
    assert.match(body, /\{ eventId: input\.eventId, signupId: input\.signupId, campChildId: answer\.subject_id, fileId: f\.id \}\)\)\) return 'unrecorded';/);
    assert.match(body, /createSignedUrl\(f\.path, 3600, \{ download: f\.file_name \}\)/);
  });
  it('one door calls it, so no caller can skip the health permission', () => {
    const callers = ['app', 'components', 'lib'].flatMap(d => [...filesUnder(d, '.ts'), ...filesUnder(d, '.tsx')])
      .filter(f => f !== 'lib/club-camp-admin-server.ts' && /openCampFile\(/.test(readCode(f)));
    assert.deepEqual(callers, ['app/api/admin/events/[eventId]/camp-signups/signups/[signupId]/files/[fileId]/route.ts']);
  });
  it('the door asks Events’ gate and the health permission', () => {
    const route = readCode('app/api/admin/events/[eventId]/camp-signups/signups/[signupId]/files/[fileId]/route.ts');
    assert.match(route, /await requireEvents\(req\)/);
    assert.match(route, /const health = readsEventHealth\(/);
    assert.match(route, /openCampFile\(\{[^}]*health \}\)/);
  });
});
