/**
 * "AN INSTRUCTOR MAY SEE THIS ANSWER" — NO LOCK, A CONFIRM, AND ON BY DEFAULT FOR HEALTH (owner ruling 2026-12-22, on /legal's
 * re-examination of Camps S5 M2 / O-5-1, recorded in docs/agents/legal/BOARD_READY_STAGE7_CAMPS_S5_REVIEW.md).
 * The switch may be turned on for a question families have answered; the editor asks the club first, naming how many answers
 * exist. A new camp question marked health starts with the switch on. Other forms never carry it.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';
import { CAMP_FORM_SHAPE, SEASON_FORM_SHAPE, readQuestionInput, type FormQuestion } from '../../lib/club-form.ts';
import { STAFF_WORDS as SW } from '../../lib/club-camp-staff-words.ts';

const answered: FormQuestion = {
  id: 'q1', type: 'long_answer', label: 'Allergies or a medical need', helpText: null, choices: [], required: false,
  asked: 'per_subject', health: true, onBoard: false, instructorSees: false, sortOrder: 0, archivedAt: null, answers: 12,
};
const write = (r: ReturnType<typeof readQuestionInput>) => {
  assert.ok('write' in r, 'error' in r ? r.error : 'no write');
  return r.write;
};

describe('the server: no lock, and health starts on', () => {
  it('turning it on for an answered question is accepted (the lock came out)', () => {
    assert.equal(write(readQuestionInput({ instructorSees: true }, answered, () => 'n', CAMP_FORM_SHAPE)).instructor_sees, true);
  });
  it('turning it off stays free', () => {
    assert.equal(write(readQuestionInput({ instructorSees: false }, { ...answered, instructorSees: true }, () => 'n', CAMP_FORM_SHAPE)).instructor_sees, false);
  });
  it('a new camp question marked health with the switch left out starts on; one not marked starts off', () => {
    assert.equal(write(readQuestionInput({ type: 'long_answer', label: 'Allergies', health: true }, null, () => 'n', CAMP_FORM_SHAPE)).instructor_sees, true);
    assert.equal(write(readQuestionInput({ type: 'short_answer', label: 'T-shirt size' }, null, () => 'n', CAMP_FORM_SHAPE)).instructor_sees, false);
  });
  it('an edit that leaves the switch out keeps the saved value, whatever the health mark', () => {
    assert.equal(write(readQuestionInput({ label: 'Allergies or medical needs' }, answered, () => 'n', CAMP_FORM_SHAPE)).instructor_sees, false);
    const sharedNotHealth = { ...answered, health: false, instructorSees: true };
    assert.equal(write(readQuestionInput({ label: 'Who picks up' }, sharedNotHealth, () => 'n', CAMP_FORM_SHAPE)).instructor_sees, true);
    const unset = { ...answered, instructorSees: undefined };
    assert.equal(write(readQuestionInput({ label: 'Allergies' }, unset, () => 'n', CAMP_FORM_SHAPE)).instructor_sees, false, 'absent reads as off, never as the health mark');
  });
  it('a new health File question does not start on: the instructor\'s list never shows a file', () => {
    assert.equal(write(readQuestionInput({ type: 'file', label: 'Medical form', health: true }, null, () => 'n', CAMP_FORM_SHAPE)).instructor_sees, false);
  });
  it('a house-league season\'s form never writes it', () => {
    assert.ok(!('instructor_sees' in write(readQuestionInput({ type: 'long_answer', label: 'Allergies', health: true, instructorSees: true }, null, () => 'n', SEASON_FORM_SHAPE))));
  });
  it('the old refusal\'s words are gone', () => {
    assert.ok(!('locked' in SW.question));
    assert.doesNotMatch(readCode('lib/club-form.ts'), /an instructor can.t be given it now/);
  });
});

describe('the editor: the confirm names the answers already given', () => {
  it('the words count children for a per-child question and sign-ups for a once question', () => {
    assert.equal(SW.question.confirmCount(12, false), 'Answers for 12 children');
    assert.equal(SW.question.confirmCount(1, true), 'Answers from 1 sign-up');
    assert.match(SW.question.confirmBody('Answers for 12 children'), /^Answers for 12 children were given before the form said an instructor can read them\./);
  });
  it('the switch is never disabled, asks first on an answered question, and the health mark turns it on', () => {
    const src = readCode('components/admin/kit/club/league/form/QuestionWindow.tsx');
    const sw = src.match(/<Switch id="cq-instructor"[\s\S]*?\/>/);
    assert.ok(sw, 'the instructor switch');
    assert.doesNotMatch(sw[0], /disabled/);
    assert.match(src, /if \(on && !readsAsNew\) \{ setConfirmInstructor\(true\); return; \}/);
    assert.match(src, /on && shape\.instructorSwitch && readsAsNew && draft\.type !== 'file' \? \{ instructorSees: true \}/);
  });
  it('the window remembers a turn-off it saved, so turning it back on asks again (the question is re-read only on leave)', () => {
    const src = readCode('components/admin/kit/club/league/form/QuestionWindow.tsx');
    assert.match(src, /const readsAsNew = !answered \|\| sharedOk;/);
    assert.match(src, /if \(!on\) setSharedOk\(false\);/);
    assert.match(src, /const confirmShare = \(\) => \{ setConfirmInstructor\(false\); setSharedOk\(true\);/);
    assert.match(src, /setSharedOk\(!!question\?\.instructorSees\);\s*setConfirmInstructor\(false\);/, 'reset when the window moves to another question');
    assert.match(src, /SW\.question\.confirmBody\(SW\.question\.confirmCount\(q\.answers, q\.asked === 'once'\)\)/);
  });
});

describe('the club\'s Audit log records the switch (owner 2026-12-23)', async () => {
  const { AUDIT_LOG_ACTIONS, CAMP_QUESTION_INSTRUCTOR_ACTION, auditChangeSentence, campStaffAuditTarget } = await import('../../lib/member-audit.ts');
  it('a camp line of its own, on and off, naming the camp, the question and the answers already given', () => {
    assert.ok((AUDIT_LOG_ACTIONS as readonly string[]).includes(CAMP_QUESTION_INSTRUCTOR_ACTION));
    assert.equal(auditChangeSentence(CAMP_QUESTION_INSTRUCTOR_ACTION, { on: true }), 'Let a camp’s instructors read a question’s answers');
    assert.equal(auditChangeSentence(CAMP_QUESTION_INSTRUCTOR_ACTION, { on: false }), 'Stopped a camp’s instructors reading a question’s answers');
    assert.equal(campStaffAuditTarget(CAMP_QUESTION_INSTRUCTOR_ACTION, { question: 'Allergies or a medical need', answers: 12 }, 'Summer camp'),
      'Summer camp, Allergies or a medical need, 12 answers already given');
    assert.equal(campStaffAuditTarget(CAMP_QUESTION_INSTRUCTOR_ACTION, { question: 'Who picks up', answers: 0 }, null), 'Deleted event, Who picks up');
  });
  it('written by the question\'s save only when the switch changes, and only from a camp event\'s route', () => {
    const editor = readCode('lib/club-form-editor.ts');
    assert.match(editor, /if \(audit && shape\.instructorSwitch && sees !== undefined && sees !== !!existing\.instructorSees\) \{\s*await writeOrgAudit\(audit\.orgId, audit\.userId, audit\.eventId, CAMP_QUESTION_INSTRUCTOR_ACTION,/);
    assert.match(readCode('app/api/admin/events/[eventId]/form/questions/[questionId]/route.ts'), /return patchQuestion\(at\.formId, questionId, req, at\.shape, at\.audit\);/);
    for (const r of ['app/api/admin/house-league/seasons/[seasonId]/form/questions/[questionId]/route.ts', 'app/api/admin/sponsorships/form/questions/[questionId]/route.ts']) {
      assert.doesNotMatch(readCode(r), /patchQuestion\([^)]*audit/, r);
    }
  });
  it('a copied form keeps who reads each answer', () => {
    assert.match(readCode('lib/club-form-server.ts'), /instructor_sees: !!q\.instructorSees,/);
  });
});
