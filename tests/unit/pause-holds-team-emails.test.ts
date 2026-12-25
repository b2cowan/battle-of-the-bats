import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { billingTestLoader } from './_billing-test-loader.ts';
import { readCode } from './_source-code.ts';
import { coachesMissedLine } from '../../lib/league-schedule-words.ts';
import { CLOSE_WORDS } from '../../lib/place-closure-window.ts';
import { REMINDERS_NOT_SENT } from '../../lib/club-money-words.ts';
import { FAMILY_REMIND_COACH_WORDS as RW } from '../../lib/family-availability-words.ts';

/**
 * PAUSE HOLDS SEVEN MORE EMAILS (owner 2026-12-25), the ones about a team a person can still read in the app: the club's money
 * reminder, a place closed or reopened, a house-league team's schedule, game and practice changes, and a connected parent's
 * availability reminder and schedule change. Whoever sent them reads who wasn't reached, never why.
 */
const paused = (...ids: string[]) => ({ pausedAmong: async (all: (string | null)[]) => new Set(all.filter((x): x is string => !!x && ids.includes(x))) });

describe('Pause holds the team emails that have no Email switch', () => {
  it('a closed place: a paused coach is not emailed, and a team with nobody left reads as not emailed', async () => {
    const to: string[] = [];
    const load = billingTestLoader({
      './notice-email-choice': paused('p1', 'p2'),
      './email': { sendEmail: async (email: string) => { to.push(email); return { status: 'sent' }; } },
      './place-closure-mail-words': { renderCoachClosureEmail: () => ({ subject: 's', html: 'h', text: 't', fromName: 'Club' }) },
    });
    const { sendClosureCoachEmails } = load('lib/place-closure-mail.ts') as typeof import('../../lib/place-closure-mail');
    const team = (teamId: string, people: [string, string][]) => ({
      teamId, teamName: teamId, reach: 'head' as const, to: people.map(([userId, email]) => ({ userId, name: null, email })), games: [{ markIds: [`m-${teamId}`] }],
    });
    const out = await sendClosureCoachEmails({
      org: { id: 'o', name: 'Club' }, actor: { id: 'a', email: 'a@x.ca', role: 'admin' }, kind: 'closed',
      teams: [team('both', [['p1', 'p1@x.ca'], ['ok', 'ok@x.ca']]), team('none', [['p2', 'p2@x.ca']])] as never,
    });
    assert.deepEqual(to, ['ok@x.ca']);
    // A team with one coach reached and one not is sent, and still says it missed one.
    assert.deepEqual(out.map(t => [t.teamId, t.sent, t.missed]), [['both', true, 1], ['none', false, 1]]);
  });

  it('a house-league change: the paused coach is held and counted; one with no account is still emailed', async () => {
    const rows = [
      { email: 'held@x.ca', name: 'Held', first_name: null, last_name: null, user_id: 'p1' },
      { email: 'ok@x.ca', name: 'Ok', first_name: null, last_name: null, user_id: 'ok' },
      { email: 'invited@x.ca', name: 'Invited', first_name: null, last_name: null, user_id: null },
    ];
    const q: Record<string, unknown> = { then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(ok) };
    for (const k of ['select', 'eq', 'in', 'is']) q[k] = () => q;
    const load = billingTestLoader({
      './notice-email-choice': paused('p1'),
      './supabase-admin': { supabaseAdmin: { from: () => q } },
      './club-team-board': { loadHeadCoaches: async () => new Map() },
      './club-schedule-send': { emailHtml: () => '' },
      './email': { sendEmail: async () => ({ status: 'sent' }) },
    });
    const m = load('lib/families-email-coaches.ts') as typeof import('../../lib/families-email-coaches');
    const told = await m.leagueCoachesToTell('o', 's', ['t'], 'sender', new Set());
    assert.deepEqual(told.coaches.map(c => c.email), ['invited@x.ca', 'ok@x.ca']);
    assert.deepEqual(told.held.map(c => c.email), ['held@x.ca']);
    // An email a person writes to families still copies every coach.
    assert.equal((await m.leagueCoachesToCopy('o', 's', ['t'], 'sender', new Set())).length, 3);
  });

  it('every sender asks before it emails, and counts the held as not reached', () => {
    const money = readCode('lib/club-money-reminders.ts');
    const refusal = "refused(502, { error: REMINDERS_NOT_SENT, code: 'send_failed' })";
    assert.ok(money.indexOf(refusal) > 0 && money.indexOf(refusal) < money.indexOf("rpc('club_reminder_wave_claim'"), 'refused before the wave is claimed');
    assert.equal(money.split(refusal).length - 1, 2, 'everyone paused answers exactly as a failed send');
    assert.match(money, /t\.recipients\.filter\(p => !paused\.has\(p\.userId\)\)\.map/);
    assert.match(money, /failed: results\.length - sent \+ held/);
    const send = readCode('lib/club-schedule-send.ts');
    assert.match(send, /t\.coaches\.filter\(p => !isHeld\(p\)\)\.map/);
    assert.match(send, /failed: \(results\.length - coachesSent\) \+ held \+ families\.failed/);
    const mail = readCode('lib/league-schedule-mail.ts');
    assert.match(mail, /leagueCoachesToTell\(org\.id/);
    assert.doesNotMatch(mail, /leagueCoachesToCopy/);
    assert.match(readCode('lib/league-practice-coach-copy.ts'), /withEmail\.filter\(c => !paused\.has\(c\.user_id\)\)/);
    // Both senders of the parents' schedule-change email.
    assert.match(readCode('lib/family-notify.ts'), /links\.filter\(l => !\(l\.user_id && paused\.has\(l\.user_id\)\)\)\.map\(l => l\.invited_email\)/);
    assert.match(readCode('lib/club-schedule-family-tell.ts'), /paused: await pausedAmong\(links\.map\(l => l\.user_id\)\)/);
  });

  it('nothing shown before a send tells who paused: the counts and previews never read it', () => {
    assert.doesNotMatch(readCode('lib/club-time-event-server.ts'), /pausedAmong/);
    assert.doesNotMatch(readCode('app/api/admin/house-league/seasons/[seasonId]/schedule/changes/route.ts'), /leagueCoachesToTell|pausedAmong/);
    const remind = readCode('lib/family-availability-remind.ts');
    const preview = remind.slice(remind.indexOf('export async function remindPreview'), remind.indexOf('export interface RemindReport'));
    assert.ok(preview.length > 200);
    assert.doesNotMatch(preview, /held|reached/);
    // The send: nobody left reads as any failed send, before the 24 hours are claimed; the held get no email and no bell.
    const send = remind.slice(remind.indexOf('export async function sendRemind'));
    assert.ok(send.indexOf("if (going.length === 0) return { ok: false, refused: 'send_failed' }") > 0);
    assert.ok(send.indexOf('if (going.length === 0)') < send.indexOf("rpc('event_availability_remind_claim'"));
    assert.equal(send.split('inParallel(going, 8').length - 1, 2);
    assert.doesNotMatch(send, /inParallel\(g\.recipients/);
    // No sentence or help line beside a result names the pause as its cause.
    assert.doesNotMatch(readCode('components/admin/kit/club/money/RemindersWindow.tsx'), /paused/);
    // Nor any window that sends to coaches (owner 2026-12-25).
    for (const words of ['club-schedule-words', 'club-event-team-words', 'club-event-team-bill-words', 'families-words']) {
      assert.doesNotMatch(readCode(`lib/${words}.ts`), /paused notifications|notifications paused/i, words);
    }
  });

  it('says who wasn’t reached and never that they paused', () => {
    assert.equal(coachesMissedLine(0), '');
    const said = [coachesMissedLine(1), coachesMissedLine(2), CLOSE_WORDS.reopenedMissed(1), CLOSE_WORDS.reopenedMissed(2), REMINDERS_NOT_SENT,
      RW.unreached(['Sam'])!, RW.unreached(['Sam', 'Kai'])!, RW.failed];
    for (const line of said) { assert.doesNotMatch(line, /pause/i); assert.match(line, /yourself/); }
    assert.equal(RW.unreached(['Sam', 'Kai']), 'Sam’s and Kai’s families couldn’t be reached, so ask them yourself.');
    assert.equal(RW.unreached([]), null);
    assert.match(CLOSE_WORDS.doneLeague(4, 'postponed', 10, [], 8, 1), /have a copy\. 1 coach couldn’t be reached, so tell that coach yourself\.$/);
    assert.match(CLOSE_WORDS.doneLeague(4, 'postponed', 10, [], 8, 2), /have a copy\. Some coaches couldn’t be reached, so tell their teams yourself\.$/);
    assert.match(CLOSE_WORDS.doneRep(1, [{ name: 'Ospreys', reach: 'head', sent: true, missedSome: true }]), /Not every Ospreys coach could be reached/);
    assert.match(CLOSE_WORDS.doneRep(1, [{ name: 'Ospreys', reach: 'head', sent: true }]), /head coach was emailed\.$/);
  });

  it('the settings page gives a connected parent and a house-league coach the switch, and the card no longer says everything stops', () => {
    assert.match(readCode('app/(consumer)/account/notifications/page.tsx'), /heldEmails=\{connectedParent \|\| contexts\.some\(c => c\.kind === 'house_league_coach'\)\}/);
    const card = readCode('app/(consumer)/account/notifications/AccountNotificationsClient.tsx');
    assert.doesNotMatch(card, /Mutes everything/);
    assert.match(card, /emails that go with them/);
  });
});
