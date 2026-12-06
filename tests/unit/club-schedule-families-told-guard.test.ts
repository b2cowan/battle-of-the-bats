import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SCHEDULE_WORDS as W, SCHEDULE_SCREEN_WORDS as S, unreachableSentence } from '../../lib/club-schedule-words.ts';
import { readCode } from './_source-code.ts';
import { familyNoticeReason } from '../../lib/club-schedule-family-words.ts';
import { familyEnvelopeFooterWords } from '../../lib/family-mail-footer.ts';

/**
 * ⚖ REP FAMILIES TOLD OF A CLUB'S CHANGE (Scheduling end to end Stage 8, S8·1 to S8·5; /legal
 * REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md). Source guards: the order of the send, who may trigger a notice, and that
 * nothing about a child, a coach, the club's reason or money can reach one.
 */

const send = readCode('lib/club-schedule-send.ts');
const sendBody = send.slice(send.indexOf('export async function sendSchedule'), send.indexOf('async function stepFor'));

describe('the send tells families only after the step, and only for Send the changes', () => {
  it('the families’ notice comes after every step and after the coaches’ bells', () => {
    const lastStep = sendBody.lastIndexOf('stepFor(');
    const bells = sendBody.indexOf('await tellTeams(');
    const families = sendBody.indexOf('tellFamilies(');
    assert.ok(lastStep > 0 && bells > lastStep, 'the bells come after the steps');
    assert.ok(families > bells, 'the families are told after the coaches');
  });
  it('only kind changes calls it — the first final hand-out, a review and a late bill tell no family', () => {
    assert.match(sendBody, /kind === 'changes' \? await tellFamilies\(/);
    assert.equal(sendBody.match(/tellFamilies\(/g)?.length, 1);
  });
  it('the notice never throws into a landed send, and reads only the landed teams', () => {
    const fn = send.slice(send.indexOf('async function tellFamilies('));
    assert.match(fn.slice(0, 1400), /try \{[\s\S]*catch \(e\)/);
    assert.match(sendBody, /const teams = toldTeams\.filter\(t => confirmed\.has\(t\.teamId\)\)/);
    assert.match(sendBody, /tellFamilies\(sctx, teams,/);
  });
  it('the send log counts the families emailed, so the log and the lime say one number', () => {
    assert.match(sendBody, /families\.byTeam/);
    assert.match(sendBody, /people_count: .*mineFamilies\.emailed/);
    assert.match(send, /t\.recipients\.length \+ \(t\.families\?\.emailed \?\? 0\)/);
  });
});

describe('no path to a family reads a name, a reason, a note or money', () => {
  const files = ['lib/club-schedule-family-tell.ts', 'lib/club-schedule-family-words.ts', 'lib/club-schedule-family-reach.ts'];
  for (const f of files) {
    it(`${f} reads no child, coach or club-typed words`, () => {
      const code = readCode(f);
      assert.ok(!/first_name|last_name|display_name|full_name|player_name|child_name|\.name\b.*coach/.test(code), 'a name is read');
      assert.ok(!/\breason\b(?!:)|\bnotes?\b|cents|billed|\bmoney\b/i.test(code.replace(/reason: `you follow/g, '')), 'a reason, note or money is read');
    });
  }
  it('a hand-back, a take-back and an accepted ask pass only WHEN, never a reason or a figure', () => {
    const tell = readCode('lib/club-schedule-family-tell.ts');
    const params = tell.slice(tell.indexOf('export async function tellFamiliesOfPractices'), tell.indexOf('}): Promise<FamiliesTold> {', tell.indexOf('export async function tellFamiliesOfPractices')));
    assert.ok(!/reason|cents|answer|note/i.test(params), 'the helper takes a reason or a figure');
    for (const [file, marker] of [['lib/club-schedule-coach.ts', "kind: 'cancelled'"], ['lib/club-hand-back.ts', "kind: 'back_on'"]] as const) {
      assert.match(readCode(file), new RegExp(`tellFamiliesOfPractices\\([\\s\\S]{0,300}${marker}`));
    }
  });
  it('an accepted money-back ask tells families only when it opens practices, never a late ask', () => {
    const code = readCode('lib/club-hand-back.ts');
    assert.match(code, /if \(!late && r\.slots\?\.length\) \{[\s\S]{0,400}tellFamiliesOfPractices\(/);
  });
  it('the person who acted is never given the bell', () => {
    assert.match(readCode('lib/club-schedule-family-tell.ts'), /skipBellUserIds: \[p\.actorUserId\]/);
    assert.match(sendBody + readCode('lib/club-schedule-send.ts'), /skipBellUserIds: \[sctx\.ctx\.user\.id,/);
  });
});

describe('the words say what is now true', () => {
  it('“Nothing is emailed to a family” belongs only to the first hand-out, and says later changes are', () => {
    assert.match(W.finalStatement(48, 6), /Nothing is emailed to a family\. Later changes are emailed to the families who’ve connected\.$/);
    for (const [name, text] of [
      ['changes', W.changesStatement(2, [], 0, 0)], ['changes+league', W.changesStatement(2, [], 2, 1)],
      ['review', W.reviewStatement('2027-03-01')], ['late bill', W.lateBillStatement(2, '$100.00')],
    ] as const) assert.ok(!/Nothing is emailed to a family/.test(text), `${name} says no family is emailed`);
    const words = readCode('lib/club-schedule-words.ts');
    assert.equal(words.match(/Nothing is emailed to a family/g)?.length, 1);
  });
  it('“Only those teams’ coaches are told” is gone from any send that has a rep team in it', () => {
    for (const rep of [1, 2, 9]) assert.ok(!/Only those teams/.test(W.changesStatement(rep, [], 0, 0)));
    assert.match(W.changesStatement(2, [], 0, 0), /so are the connected families of teams whose schedule is open to families/);
    // ...and it survives only where no rep team changes and nothing else does.
    assert.match(W.changesStatement(0, [], 0, 0), /Only those teams’ coaches are told/);
  });
  it('the hint and the row say what a family gets', () => {
    assert.match(S.changesHint, /Each team’s connected families get one email listing what changed for their team, unless its schedule is closed to families\.$/);
    // The count is people with a connected account (two parents on one child read as two), so the unit is "family members".
    assert.equal(S.familiesEmailed(1), '1 family member is emailed');
    assert.equal(S.familiesEmailed(14), '14 family members are emailed');
    assert.equal(S.familiesNoneEmailed, 'No family to email');
    assert.equal(S.familiesClosed, 'Closed to families, so none is emailed');
    assert.equal(S.familyEmailTo(2, '13U AA'), '2 family members on 13U AA');
    // The callout counts CHILDREN with no connected parent, never names one.
    assert.equal(S.familiesMissed(3, '13U AA'), '3 children on 13U AA have no parent connected. Their families see the new schedule once a parent connects.');
    assert.equal(S.familiesMissed(1, '13U AA'), '1 child on 13U AA has no parent connected. Their family sees the new schedule once a parent connects.');
  });
  it('the amber box names three teams, then counts the rest (owner 2026-12-05, walk §627 call 2)', () => {
    assert.equal(S.familiesMissedShown, 3);
    assert.equal(S.familiesMissedMore(27), 'and 27 more teams');
    assert.equal(S.familiesMissedMore(1), 'and 1 more team');
  });
  it('a rep team with no reachable coach says plainly that its families are not told (owner 2026-12-04, a known limit)', () => {
    assert.match(unreachableSentence('12U AA', 'no_head_coach', 4, 'changes'), /nobody is emailed about them, and its families are not told\./);
  });
});

describe('the Send window draws the families on the team’s own row', () => {
  const win = readCode('components/admin/kit/club/schedules/SendWindow.tsx');
  it('one tick for coaches and families, the lime counts both, and the door opens the shipped email level', () => {
    assert.match(win, /t\.recipients\.length \+ \(t\.families\?\.emailed \?\? 0\)/);
    assert.match(win, /setVariant\('family'\); lv\.open\('email'\)/);
    assert.ok(!/familyTicked|families.*checked|checked.*families/.test(win), 'families have their own tick');
  });
  it('the unconnected are counted in the shipped warn callout, never named', () => {
    assert.match(win, /<Callout tone="warn" role="note"[\s\S]{0,200}familiesMissedHead/);
    assert.match(win, /t\.families!\.unconnected, t\.teamName/);
  });
  it('the amber box lists only the first teams and counts the rest, so thirty teams never make a tall block', () => {
    assert.ok(win.includes('missed.slice(0, W.familiesMissedShown).map'));
    assert.ok(win.includes('missed.length > W.familiesMissedShown &&'));
    assert.ok(win.includes('W.familiesMissedMore(missed.length - W.familiesMissedShown)'));
  });
  it('the family email sample wears the club: its band, the real footer with the unsubscribe line, and the platform line', () => {
    // The window hands the shared family-email sample the face and the footer; the band, the unsubscribe line, the platform
    // line and the From line are drawn once in SendParts (and pinned in public-face-s3b-family-emails.test.ts).
    assert.ok(win.includes('<FamilyEnvelopeSample {...mail.family.face} footer={mail.family.foot}'));
    assert.ok(win.includes('familyEnvelopeFooterWords(face.orgName, familyNoticeReason(familyTeam.teamName))'));
    assert.ok(readCode('components/admin/kit/club/SendParts.tsx').includes('<u>{footer.unsubscribe}</u>'));
  });
  it('the footer a family reads, said once: who sent it, why they got it, and the unsubscribe line', () => {
    const f = familyEnvelopeFooterWords('Milton Bats', familyNoticeReason('15U AAA'));
    assert.equal(f.sentBy, 'Sent by Milton Bats because you follow 15U AAA.');
    assert.equal(f.unsubscribe, 'Unsubscribe from Milton Bats emails');
  });
  it('the sample and the real email read ONE reason, and the sample no longer carries a footer of its own', () => {
    const tell = readCode('lib/club-schedule-family-tell.ts');
    assert.ok(tell.includes('reason: familyNoticeReason(s.t.teamName)'));
    assert.ok(!tell.includes('const noticeReason'), 'the reason lives in the family words, once');
    assert.ok(!/foot:/.test(tell), 'the footer is drawn from the real email’s own words, not stored in the sample');
  });
  it('the face is read only for the Send window, only when some family is emailed, from the club row the send already holds', () => {
    assert.ok(send.includes('opts.withFamilyFace && teams.some(t => t.familySample) ? familyEmailFace(sctx.ctx.org)'));
    assert.ok(readCode('app/api/admin/schedules/[scheduleId]/send/route.ts').includes('withFamilyFace: true'));
    assert.ok(readCode('app/api/admin/schedules/[scheduleId]/send/route.ts').includes('familyFace: p.familyFace'));
  });
  it('only Send the changes shows any of it', () => {
    assert.match(win, /if \(kind !== 'changes' \|\| !t\.families\) return null/);
    assert.match(win, /const missed = kind === 'changes'/);
  });
});
