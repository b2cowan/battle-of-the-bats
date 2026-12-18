// "EMAIL ME WHEN IT OPENS" — THE SEND, THE UNSUBSCRIBE AND THE CLOCKS (Club Website Stage 9, Session 9B, 2026-12-17). The
// build-enforced half of /legal's MUSTs in docs/projects/active/CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md:
//   · MUST 6  claim before the send (atomic), re-check the stops AFTER the claim, never retry a batch that may have gone;
//             the tryout email goes at Open sign-ups (false → true only), awaited;
//   · MUST 7  the foot: why, once, nothing else; the club, its mailing address and contact; the unsubscribe; the platform line;
//   · MUST 8  the unsubscribe is its own token family, never expires, and writes the club's stop through the one helper;
//   · MUST 9  the clocks: unsent season rows 60 days after the last Form opens date shown, unsent tryout rows once the last
//             day passed, proof 3 years after the send;
//   · MUST 12 the email never reads a photo or a player;
//   · the 5-minute job (owner yes 2026-12-17) is the scheduler's, receipt-checked, its own migration.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode, readSource } from './_source-code.ts';
import { OPENING_EMAIL_MESSAGE, askedOnDay, openingEmailHtml, openingEmailSubject, tryoutFactsLine } from '../../lib/opening-email-message.ts';
import {
  generateOpeningUnsubscribeToken, generateGuardianUnsubscribeToken, generateSponsorUnsubscribeToken, verifyOpeningUnsubscribeToken,
  buildOpeningUnsubscribeUrl, oneClickUnsubscribeHeaders,
} from '../../lib/unsubscribe-token.ts';

const EMAIL = {
  kind: 'season' as const, name: '2027 House League', facts: 'Sign up by Apr 15.', url: 'https://example.test/kbsa/league/2027',
  club: 'Kestrel Bay Softball Association', mailingAddress: 'PO Box 120, Kestrel Bay, ON', contact: 'info@kestrel-bay.example.test',
  askedOn: 'Sat, Dec 12, 2026', unsubscribeUrl: 'https://example.test/unsubscribe?org=o&opening=a%40b.test&token=t',
};

describe('MUST 7: the email and its foot', () => {
  const html = openingEmailHtml(EMAIL);
  it('names the season, one button to the page, and says where it goes', () => {
    assert.equal(openingEmailSubject('season', '2027 House League'), '2027 House League registration is open');
    assert.equal(openingEmailSubject('tryout', 'U13 Ospreys'), 'U13 Ospreys tryout sign-ups are open');
    assert.match(html, />2027 House League registration is open</);
    assert.match(html, /href="https:\/\/example\.test\/kbsa\/league\/2027"/);
    assert.equal((html.match(/<table role="presentation"/g) ?? []).length, 1, 'one button');
    assert.match(html, /The button opens the season page on our website\./);
  });
  it('the foot: once, nothing else, the club’s three facts, the unsubscribe', () => {
    assert.match(html, /You asked for this one email on our website on Sat, Dec 12, 2026\. You won’t get it again, and your address is used for nothing else\./);
    assert.match(html, /Kestrel Bay Softball Association · PO Box 120, Kestrel Bay, ON · info@kestrel-bay\.example\.test/);
    assert.match(html, /<a href="https:\/\/example\.test\/unsubscribe\?org=o&amp;opening=a%40b\.test&amp;token=t"[^>]*>Unsubscribe<\/a>/);
  });
  it('escapes what the club typed', () => {
    const out = openingEmailHtml({ ...EMAIL, name: '<b>2027</b>' });
    assert.doesNotMatch(out, /<b>2027<\/b>/);
  });
  it('the sender wraps it in the club’s envelope, which adds "Sent through FieldLogicHQ, the software {club} uses."', () => {
    const server = readCode('lib/opening-email-server.ts');
    assert.match(server, /warmEmailDocument\(openingEmailHtml\(/);
    assert.match(server, /replyTo: contact, fromName: familySenderName\(t\.org\.name\), headers: oneClickUnsubscribeHeaders\(unsubscribeUrl\)/);
    assert.match(server, /if \(!contact \|\| !mailingAddress\) return NOTHING/, 'no foot, no email');
  });
  it('the sign-up day reads with its year', () => {
    assert.equal(askedOnDay('2026-12-12'), 'Sat, Dec 12, 2026');
  });
  it('MUST 12: the words never reach for a photo or a player', () => {
    const msg = readCode('lib/opening-email-message.ts');
    assert.doesNotMatch(msg, /photo|player|jersey|image/i);
    assert.ok(OPENING_EMAIL_MESSAGE.button.tryout);
  });
});

describe('the tryout facts line', () => {
  it('one day, several days, a shared place, split places', () => {
    assert.equal(tryoutFactsLine([]), null);
    assert.equal(tryoutFactsLine([{ day: '2027-09-11', place: 'Lakeshore Dome' }]), 'Tryouts are on Sat, Sep 11 at Lakeshore Dome.');
    assert.equal(
      tryoutFactsLine([{ day: '2027-09-11', place: 'Lakeshore Dome' }, { day: '2027-09-13', place: 'Lakeshore Dome' }]),
      'Tryouts are Sat, Sep 11 to Mon, Sep 13 at Lakeshore Dome.',
    );
    assert.equal(tryoutFactsLine([{ day: '2027-09-11', place: 'A' }, { day: '2027-09-12', place: 'B' }]), 'Tryouts are Sat, Sep 11 to Sun, Sep 12.');
  });
});

describe('MUST 8: the unsubscribe', () => {
  it('is its own token family: never interchangeable with a guardian’s or a sponsor’s', () => {
    process.env.UNSUBSCRIBE_SECRET ??= 'test-secret-for-the-guard-0123456789';
    const t = generateOpeningUnsubscribeToken('org-1', 'a@b.test');
    assert.ok(t);
    assert.notEqual(t, generateGuardianUnsubscribeToken('org-1', 'a@b.test'));
    assert.notEqual(t, generateSponsorUnsubscribeToken('org-1', 'a@b.test'));
    assert.equal(verifyOpeningUnsubscribeToken('org-1', 'A@B.test ', t!), true, 'normalized inside');
    assert.equal(verifyOpeningUnsubscribeToken('org-2', 'a@b.test', t!), false);
  });
  it('carries the one-click headers to the writing route', () => {
    process.env.UNSUBSCRIBE_SECRET ??= 'test-secret-for-the-guard-0123456789';
    const url = buildOpeningUnsubscribeUrl('org-1', 'a@b.test')!;
    assert.match(url, /\/unsubscribe\?org=org-1&opening=a%40b\.test&token=/);
    assert.match(oneClickUnsubscribeHeaders(url)['List-Unsubscribe'] ?? '', /\/api\/unsubscribe\?org=org-1&opening=/);
  });
  it('the route and the page handle it before the guardian and org branches, through the one helper', () => {
    const route = readCode('app/api/unsubscribe/route.ts');
    assert.ok(route.indexOf('if (openingEmail)') > 0 && route.indexOf('if (openingEmail)') < route.indexOf('if (guardianEmail)'));
    assert.match(route, /stopOpeningEmailAddress\(orgId, openingEmail, 'unsubscribe'\)/);
    const page = readCode('app/unsubscribe/page.tsx');
    assert.ok(page.indexOf('if (opening)') > 0 && page.indexOf('if (opening)') < page.indexOf('if (guardian)'));
    assert.match(page, /openingEmailAddressStopped\(orgId, opening\)/);
  });
});

describe('MUST 6: once per row', () => {
  const server = readCode('lib/opening-email-server.ts');
  const send = server.slice(server.indexOf('async function sendClaimed'), server.indexOf('export async function sendSeasonOpeningEmails'));
  it('claims atomically before anything is sent', () => {
    assert.match(send, /\.update\(\{ claimed_at: new Date\(\)\.toISOString\(\) \}\)[\s\S]*?\.is\('claimed_at', null\)\.is\('sent_at', null\)/);
    const loop = send.slice(send.indexOf('for (let round = 0;'));
    assert.ok(loop.indexOf('claimed_at: new Date') > 0 && loop.indexOf('claimed_at: new Date') < loop.indexOf('await deliver(going)'));
  });
  it('re-checks both stop lists after the claim, and deletes a stopped claimed row unsent', () => {
    const claim = send.indexOf('claimed_at: new Date');
    assert.ok(send.indexOf('stoppedIn(') > claim);
    assert.match(send, /\.delete\(\)\.in\('id', stopped\.map\(r => r\.id\)\)\.is\('sent_at', null\)/);
    const helper = server.slice(server.indexOf('async function stoppedIn'), server.indexOf('async function sendClaimed'));
    assert.match(helper, /await stoppedAmong\(emails\)/, 'FieldLogicHQ’s own "no more email" list');
    assert.match(helper, /\.from\(STOPS\)\.select\('email'\)\.eq\('org_id', orgId\)\.in\('email', emails\.slice\(i, i \+ 25\)\)/, 'the club’s list, in slices');
    assert.match(helper, /if \(error\) throw/, 'an unread list is never a guess');
  });
  it('a stop list that cannot be read gives the claim back (never deletes a yes on a guess)', () => {
    assert.match(send, /catch \(e\) \{\s*await releaseClaim\(claimed\.map\(r => r\.id\)\);\s*throw/);
    const stops = readCode('lib/email-address-stops.ts');
    const among = stops.slice(stops.indexOf('export async function stoppedAmong'));
    assert.match(among, /if \(error\) throw/);
  });
  it('one batch at a time, to a time budget: a crash strands at most the batch in flight', () => {
    assert.match(send, /for \(let round = 0; round < MAX_BATCHES_PER_RUN && Date\.now\(\) < deadline; round\+\+\)/);
    assert.match(send, /\.order\('id'\)\.limit\(EMAIL_BATCH_SIZE\)/);
    assert.match(send, /if \(Date\.now\(\) >= deadline\) \{ await releaseClaim\(going\.slice\(i\)\.map\(r => r\.id\)\); return out; \}/, 'the one-by-one loop keeps the budget too');
  });
  it('only a send the mail service took is stamped; a sure no gives the claim back; an unclear answer is held', () => {
    const after = send.slice(send.indexOf('sendEmailBatch('));
    assert.match(after, /if \(result\.status === 'sent'\) \{\s*const \{ error \} = await supabaseAdmin\.from\(SIGNUPS\)\.update\(\{ sent_at: new Date\(\)\.toISOString\(\) \}\)\.in\('id', ids\)\.not\('claimed_at', 'is', null\)/);
    assert.match(after, /if \(result\.status === 'skipped' \|\| \(result\.status === 'provider_error' && \(result\.throttled \|\| result\.notTried\)\)\) \{\s*await releaseClaim\(ids\);/);
    assert.match(after, /if \(result\.status === 'provider_error' && result\.refused\) return 'refused';\s*console\.error\([\s\S]*?\);\s*return 'held';\s*\};/);
    // A throw (a network failure) may have gone: no release in the catch.
    const caught = send.slice(send.indexOf('} catch (e) {', send.indexOf('sendEmailBatch(')), send.indexOf("if (result.status === 'sent')"));
    assert.doesNotMatch(caught, /releaseClaim/);
    assert.match(caught, /return 'held';/);
    assert.equal((send.match(/sent_at: new Date\(\)\.toISOString\(\)/g) ?? []).length, 1, 'one place stamps sent');
  });
  it('a refused batch is tried one by one, so one bad address cannot hold back the rest', () => {
    const singles = send.slice(send.indexOf("if (outcome === 'held')"));
    assert.match(singles, /await deliver\(\[going\[i\]\]\)/);
    assert.match(singles, /if \(one === 'refused'\) \{\s*out\.failed\+\+;/, 'the refused address stays claimed, never re-sent');
    assert.match(singles, /await releaseClaim\(going\.slice\(i \+ 1\)\.map\(r => r\.id\)\);/, 'what was never tried goes back');
  });
  it('the batch sender reads the mail service’s definite refusals, and says when it never asked', () => {
    const email = readCode('lib/email.ts');
    assert.match(email, /return \{ status: 'provider_error', refused: DEFINITE_REFUSALS\.has\(res\.status\), \.\.\.\(res\.status === 429 \? \{ throttled: true \} : \{\}\) \};/);
    assert.match(email, /notTried: true/);
  });
  it('the job shares one time budget and counts a club it could not send for apart', () => {
    const job = server.slice(server.indexOf('export async function sendDueOpeningEmails'), server.indexOf('export const UNSENT_SEASON_DAYS'));
    assert.match(job, /const deadline = Date\.now\(\) \+ JOB_SEND_BUDGET_MS;/);
    assert.match(job, /sendSeasonOpeningEmails\(id, deadline\)/);
    assert.match(job, /sendTryoutOpeningEmails\(id, deadline\)/);
    assert.match(job, /if \(r\.refused === null\) out\[kind\]\+\+; else out\.refusedTargets\+\+;/);
  });
  it('the tryout email goes at Open sign-ups, false → true only, awaited', () => {
    const route = readCode('app/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/route.ts');
    assert.match(route, /if \(changed\.includes\('tryoutsOpen'\) && fields\.tryoutOpen === true\) \{\s*try \{\s*const sent = await sendTryoutOpeningEmails\(programYear\.id\)/);
    assert.doesNotMatch(route, /\bafter\(|waitUntil/);
  });
  it('each send re-reads the page through the public readers (the page must say open now)', () => {
    assert.match(server, /registrationState\(season\) !== 'open'\) return NOTHING/);
    assert.match(server, /standing\.state !== 'open'\) return NOTHING/);
    assert.match(server, /isTeamWorkspaceOrg\(resolved\.org\)\) return NOTHING/, 'q9');
    assert.match(server, /if \(standing\.upcoming\.length === 0\) return NOTHING/, 'sign-ups opened after the last tryout day: no email');
  });
  it('the early-bird line is the season page’s own words', () => {
    assert.match(server, /\$\{saveWords\(withOffer\.earlyBird\)\} with the early bird, through \$\{clubDay\(withOffer\.earlyBird\.until\)\}\./);
  });
});

describe('MUST 9: the clocks', () => {
  const server = readCode('lib/opening-email-server.ts');
  const clocks = server.slice(server.indexOf('export async function runOpeningEmailClocks'));
  it('60 days for an unsent season row, the last day for a tryout row, 3 years for the proof', () => {
    assert.match(server, /export const UNSENT_SEASON_DAYS = 60;/);
    assert.match(server, /export const PROOF_YEARS = 3;/);
    assert.match(clocks, /\.eq\('kind', 'season'\)\.is\('sent_at', null\)\.lt\('last_date_shown', addCalendarDays\(today, -UNSENT_SEASON_DAYS\)\)/);
    assert.match(clocks, /\.eq\('kind', 'tryout'\)\.is\('sent_at', null\)\.lt\('last_date_shown', today\)/);
    assert.match(clocks, /\.lt\('sent_at', proofBefore\.toISOString\(\)\)/);
  });
  it('never touches the stop list (it stays while the club exists)', () => {
    assert.doesNotMatch(clocks, /from\(STOPS\)/);
  });
  it('the column is kept at sign-up and NOT NULL', () => {
    const sql = readSource('supabase/migrations/657_an_opening_email_keeps_the_last_date_shown.sql');
    assert.match(sql, /ALTER COLUMN last_date_shown SET NOT NULL/);
    assert.match(server, /last_date_shown: page\.lastDateShown/);
  });
});

describe('the 5-minute job (owner yes 2026-12-17)', () => {
  it('is scheduled every five minutes in its own migration, calling the receipt-checked route', () => {
    const sql = readSource('supabase/migrations/658_opening_emails_are_sent_every_five_minutes.sql');
    assert.match(sql, /'opening-emails',\s*'\*\/5 \* \* \* \*',\s*\$job\$ set statement_timeout = '60s'; select public\.app_cron_http_tick\('opening_emails_tick', '\/api\/platform-admin\/opening-emails'\); \$job\$/);
    assert.match(readSource('supabase/migrations/MANUAL_PROD_STEPS.json'), /"658_opening_emails_are_sent_every_five_minutes\.sql"/);
    const route = readCode('app/api/platform-admin/opening-emails/route.ts');
    assert.match(route, /await scheduledCall\(req\);\s*if \(refused\) return refused;/);
    assert.match(route, /requirePlatformPower\('run_jobs'\)/);
    assert.doesNotMatch(route, /supabaseAdmin|\bemail:/, 'counts only, never an address: the route reads no row');
  });
});

describe('walk §689 call 1: the admin sees a "could not be sent" count', () => {
  const server = readCode('lib/opening-email-server.ts');
  const counts = server.slice(server.indexOf('export async function openingEmailCounts'));
  it('counts rows claimed, never stamped, and past the hour a send in flight can take; a count only', () => {
    assert.match(counts, /\.not\('claimed_at', 'is', null\)\.is\('sent_at', null\)\.lt\('claimed_at', heldBefore\)/);
    assert.match(counts, /failed: failed\.count \?\? 0/);
    assert.match(counts, /heldBefore = new Date\(Date\.now\(\) - MID_SEND_MS\)/);
  });
  it('the admin line draws it under the Sent line, and nothing else shows when it is the only figure', () => {
    const ui = readCode('components/admin/kit/club/OpeningEmailWaiting.tsx');
    assert.match(ui, /failed === 0 && !done/);
    assert.match(ui, /AW\.failed\(failed\)/);
    assert.ok(ui.indexOf('AW.sent(') < ui.indexOf('AW.failed('));
  });
});
