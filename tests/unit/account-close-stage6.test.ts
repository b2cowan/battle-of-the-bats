/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * CLOSE MY ACCOUNT, STAGE 6 — THE NIGHTLY WIPE (CLOSE_MY_ACCOUNT_PLAN.md §8; §16 "Stage 6 asks", ruled 2026-12-15).
 * The engine's own Stage 6 order (the paid team first, the history addresses and the unsubscribe while the address is known,
 * the coach list) is tested against the in-memory world in tests/unit/account-close.test.ts. Here: the nightly batch, the
 * route's two doors and its schedule, email 13b's words, the one organization delete (S2-1 / S6-3), a deleted club's kept
 * names, the history keys, and support's plain line.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode, functionBody } from './_source-code.ts';
import { NIGHTLY_WIPE_BATCH, runNightlyWipe } from '../../lib/account-closures-nightly.ts';
import type { WipeResult } from '../../lib/account-close.ts';
import { CLOSED_FINAL_EMAIL_WORDS } from '../../lib/account-close-words.ts';
import { EMAIL_KINDS } from '../../lib/email-kinds.ts';
import { closedPlaceholderEmail, keptNamesOf, withoutKeptName } from '../../lib/kept-names.ts';

const ROUTE = 'app/api/platform-admin/account-closures-nightly/route.ts';

describe('the nightly batch: oldest first, one failure never stops the rest, every outcome counted', () => {
  const outcomes: Record<string, WipeResult | Error> = {
    a: { outcome: 'wiped', endState: 'kept_as_who' },
    b: new Error('Stripe is down'),
    c: { outcome: 'wiped', endState: 'deleted' },
    d: { outcome: 'waiting', endState: 'kept_as_who', teamsWaiting: 1 },
    e: { outcome: 'skipped', why: 'lost_race' },
    f: { outcome: 'skipped', why: 'not_closed' },
    g: { outcome: 'skipped', why: 'not_due' },
  };

  it('wipes each due closure in its own try, in the order given, and counts it', async () => {
    const seen: string[] = [];
    let asked = 0;
    const report = await runNightlyWipe({
      async listDue(limit) { asked = limit; return Object.keys(outcomes); },
      async wipe(id) { seen.push(id); const o = outcomes[id]; if (o instanceof Error) throw o; return o; },
    });
    assert.equal(asked, NIGHTLY_WIPE_BATCH);
    assert.deepEqual(seen, ['a', 'b', 'c', 'd', 'e', 'f', 'g'], 'the failure at b stopped nothing after it');
    assert.deepEqual(
      { ...report, failures: undefined },
      { due: 7, wipedKept: 1, wipedDeleted: 1, waiting: 1, notDue: 1, lostRace: 1, skipped: 1, failed: 1, failures: undefined, capped: false },
    );
    assert.deepEqual(report.failures, [{ closureId: 'b', error: 'Stripe is down' }], 'a closure id and the error only, never an address');
  });

  it('says when the list was cut at the batch size (the rest are first in line the next night)', async () => {
    const report = await runNightlyWipe({
      async listDue(limit) { return Array.from({ length: limit }, (_, i) => `c${i}`); },
      async wipe() { return { outcome: 'wiped', endState: 'deleted' }; },
    }, 3);
    assert.equal(report.capped, true);
    assert.equal(report.wipedDeleted, 3);
  });

  it('the due list: still closed, past purge_after AND the grace hour, oldest first, capped', () => {
    const run = functionBody(readCode('lib/account-close-server.ts'), 'runNightlyWipeNow');
    assert.match(run, /Date\.now\(\) - WIPE_GRACE_MS/);
    assert.match(run, /\.eq\('state', 'closed'\)\.lt\('purge_after', cutoff\)\.order\('purge_after', \{ ascending: true \}\)/);
    assert.match(run, /due\(\)\.is\('snapshot->teamsWaiting', null\)\.limit\(limit\)/);
  });
});

describe('the route: the scheduler or a person with run_jobs; one audit line; 207 on any failure', () => {
  const src = readCode(ROUTE);
  it('the scheduled call is checked first, and a person needs run_jobs', () => {
    assert.ok(src.indexOf('scheduledCall(req)') < src.indexOf("requirePlatformPower('run_jobs')"));
    assert.match(src, /if \(refused\) return refused;/);
    assert.match(src, /if \(!machine\) \{\s*const auth = await requirePlatformPower\('run_jobs'\);\s*if \(auth\.response\) return auth\.response;/);
  });
  it('one audit line with the report, 200 or 207, a two-minute ceiling, the right observability route', () => {
    assert.equal(src.split('writePlatformAuditLog(').length - 1, 1);
    assert.match(src, /'account_closures_tick', 'result', null, report \?\? \{ error \}/);
    assert.match(src, /const ok = !error && \(report\?\.failed \?\? 0\) === 0;/);
    assert.match(src, /\{ status: ok \? 200 : 207 \}/);
    assert.match(src, /export const maxDuration = 120;/);
    assert.match(src, /\{ route: '\/api\/platform-admin\/account-closures-nightly' \}/);
  });
  it('it sends the real emails (13b), not a stub', () => {
    assert.match(src, /runNightlyWipeNow\(CLOSE_EMAILS\)/);
    const emails = readCode('lib/account-close-emails.ts');
    assert.doesNotMatch(emails, /built with the nightly wipe \(Stage 6\)\.'\)/, 'the Stage 4 stub that refused is gone');
  });
  it('the schedule (mig 653) calls this route through the receipt-carrying tick, at a free minute', () => {
    const mig = readCode('supabase/migrations/653_closed_accounts_are_wiped_nightly.sql');
    assert.match(mig, /cron\.schedule\(\s*'account-closures-nightly',\s*'37 9 \* \* \*'/);
    assert.match(mig, /public\.app_cron_http_tick\('account_closures_tick', '\/api\/platform-admin\/account-closures-nightly'\)/);
  });
});

describe('email 13b: the last email, before the wipe (S6-1)', () => {
  const all = Object.values(CLOSED_FINAL_EMAIL_WORDS).map(v => (typeof v === 'function' ? v('privacy@example.com') : v)).join(' ');
  it('says "deleting today", never "deleted", "for good" or "bare name" (it goes BEFORE the wipe; /legal Stage 4)', () => {
    assert.match(CLOSED_FINAL_EMAIL_WORDS.lead, /Today we’re deleting your sign-in and contact details\./);
    assert.doesNotMatch(all, /\bdeleted\b|for good|bare name/i);
  });
  it('what stays names the records kept by choice too (owner 2026-12-15); the last line is about this account, not this address', () => {
    assert.match(CLOSED_FINAL_EMAIL_WORDS.stays, /^Some records stay: what you agreed to and what you paid, our own security records, and, if you had unsubscribed from our promotional email, your address on our do-not-email list\.$/);
    assert.match(CLOSED_FINAL_EMAIL_WORDS.last, /about this account\.$/);
  });
  it('no button, no offer, no price (a CASL service message)', () => {
    assert.doesNotMatch(all, /\$|Premium|plan|discount|offer|come back/i);
    const email = readCode('lib/email.ts');
    const start = email.indexOf('export function accountClosedFinalHtml(');
    const html = email.slice(start, email.indexOf('\nexport function', start + 1));
    assert.ok(start > 0 && html.includes('W.stays'));
    assert.doesNotMatch(html, /warmEmailButton|href=/, 'nothing to press');
  });
  it('a logged kind on the person\'s Story, sent once per closure (its own idempotency key)', () => {
    assert.deepEqual(EMAIL_KINDS.account_closed_final, { klass: 'account', label: 'Account closed: the last email before the wipe', story: true });
    const send = readCode('lib/account-close-emails.ts');
    assert.match(send, /kind: 'account_closed_final', orgId: null, askedBy: userId, idempotencyKey: `account-closed-final-\$\{closureId\}`/);
    assert.match(send, /if \(!to \|\| isClosedPlaceholderEmail\(to\)\) throw/, 'a resumed wipe never mails the placeholder');
  });
});

describe('the one organization delete (S2-1, S6-3)', () => {
  const lib = readCode('lib/org-delete-server.ts');
  const del = functionBody(lib, 'deleteOrganization');
  it('staff keep their refusal of a live subscription; only the wipe ends it, and only after the money checks pass', () => {
    assert.match(del, /if \(!opts\.endSubscriptionNow && liveSubscription\) \{/);
    const end = del.indexOf('await endSubscriptionNow(account)');
    assert.ok(end > del.lastIndexOf("refuse('money_in_flight'"), 'a team that must wait keeps running to its paid date');
    assert.ok(end > del.indexOf("refuse('pages_open'"));
    assert.ok(end < del.indexOf("'delete_organization',"), 'before the audit line and the delete');
    const route = readCode('app/api/platform-admin/orgs/[id]/delete/route.ts');
    assert.doesNotMatch(route, /endSubscriptionNow/, 'the console never ends a subscription from Delete');
  });
  it('/review 2026-12-15: staff and the wipe decide from ONE plan read, which finds a subscription on the workspace row too', () => {
    assert.match(del, /account = await readEndingAccount\(id\);/);
    assert.match(del, /const liveSubscription = !!account\?\.subscriptionId && account\.subscriptionStatus !== 'canceled';/);
    assert.ok(del.indexOf('readEndingAccount(id)') < del.indexOf("refuse('subscription', 400"), 'read before the staff refusal');
    assert.match(del, /refuse\('subscription_unread', 503/, 'a plan that cannot be read refuses; it never reads as "no plan"');
    assert.doesNotMatch(del, /org\.stripe_subscription_id/, 'never the organization row alone');
    assert.doesNotMatch(lib.slice(lib.indexOf('async function endSubscriptionNow('), lib.indexOf('export async function deleteOrganization(')), /readEndingAccount/, 'the same read, not a second one');
  });
  it('the wipe never ends a club\'s subscription: a live plan on a coach team that is not coach-paid refuses (the team waits)', () => {
    assert.match(del, /if \(opts\.endSubscriptionNow && liveSubscription && account\?\.isCoachesPortal && account\.coachPayerUserId === undefined\) \{\s*return refuse\('subscription_not_ours', 409/);
    assert.ok(del.indexOf("refuse('subscription_not_ours'") < del.indexOf('await endSubscriptionNow(account)'));
    // coachPayerUserId is set exactly for a coach-paid (team_direct) workspace.
    assert.match(readCode('lib/plan-ending-server.ts'), /if \(ws\?\.billing_mode === 'team_direct'\) coachPayerUserId = ws\.billing_owner_user_id \?\? null;/);
  });
  it('ends the plan with Stripe\'s plain cancel (no refund, no proration), an already-ended one counting as done', () => {
    const end = functionBody(lib, 'endSubscriptionNow');
    assert.match(end, /await stripe\.subscriptions\.cancel\(id\);/);
    assert.doesNotMatch(end, /prorate|invoice_now|refund/);
    assert.match(end, /code === 'resource_missing'/);
  });
  it('the wipe deletes with the plan ended now, no owner email, the Stripe customer and invoices kept; a refusal waits', () => {
    const server = readCode('lib/account-close-server.ts');
    assert.match(server, /notifyOwner: false, deleteStripeCustomer: false, endSubscriptionNow: true,/);
    assert.match(server, /if \(r\.ok\) return deleted\(\);/);
    assert.match(server, /if \(r\.refusal === 'not_found'\) \{[\s\S]*?return deleted\(\);/);
    assert.match(server, /return 'waiting';/);
    assert.match(server, /if \(r\.refusal !== 'money_in_flight' && r\.refusal !== 'pages_open'\) \{\s*await captureError\(/);
  });
  it('/review 2026-12-15: a team is never deleted while another person on it is inside their own 14 days (their undo would find it gone)', () => {
    const server = readCode('lib/account-close-server.ts');
    assert.match(server, /if \(await anotherPersonIsClosing\(orgId, closerUserId\)\) return 'waiting';/);
    assert.match(server, /from\('account_closures'\)\.select\('id'\)\.eq\('state', 'closed'\)\.in\('user_id', others\)/);
  });
  it('the batch takes waiting closures in a slice of their own, so they can never crowd out a fresh one', () => {
    const server = readCode('lib/account-close-server.ts');
    assert.match(server, /const WAITING_SLICE = 5;/);
    assert.match(server, /\.slice\(0, Math\.max\(WAITING_SLICE, limit - f\.length\)\)/);
    assert.match(server, /\.is\('snapshot->teamsWaiting', null\)/);
  });
  it('the deletion record keeps the ended plan\'s paid-through date and any unpaid invoice (/accounting 2026-12-15)', () => {
    assert.match(del, /subscriptionEndedNow: ended \?\? true/);
    assert.match(lib, /paidThrough: end \? new Date\(end \* 1000\)\.toISOString\(\) : null/);
    assert.match(lib, /openInvoice: latest && latest\.status === 'open'/);
    assert.doesNotMatch(lib, /invoices\.voidInvoice/, 'an unpaid invoice is recorded, never voided here');
  });
  it('only a coach-paid, independent team on the closer\'s card, with no OTHER owner and no OTHER coach (§6.2)', () => {
    const read = readCode('lib/account-close-server.ts');
    const body = read.slice(read.indexOf('async readPaidSoloTeams(userId, waiting)'), read.indexOf('async deletePaidTeam(orgId, closerUserId)'));
    assert.match(body, /w\.billing_mode === 'team_direct' && w\.workspace_state === 'independent' && !!w\.rep_team_id/);
    assert.match(body, /w\.billing_owner_user_id === userId \|\| \(remembered\.has\(w\.workspace_org_id as string\) && w\.billing_owner_user_id == null\)/);
    assert.match(body, /\.\.\.waiting\]/, 'a remembered team is re-checked each night, never trusted from the snapshot');
    assert.match(body, /\.eq\('role', 'owner'\)\.eq\('status', 'active'\)\.neq\('user_id', userId\)/);
    assert.match(body, /listActiveStaffForTeams\(teamIds\)/);
    assert.match(body, /staff\.filter\(m => m\.userId !== userId\)/);
  });
  it('the club\'s kept names go with it, after the row (a failure is an audit line, never a half-answered delete)', () => {
    const forget = del.indexOf('await forgetClubKeptNames(id)');
    assert.ok(forget > del.search(/from\('organizations'\)\s*\.delete\(\)/));
    assert.match(del, /'delete_organization_kept_names_failed'/);
  });
});

describe('a deleted club\'s kept names (/legal carried item)', () => {
  it('withoutKeptName takes one club off and leaves the others', () => {
    const meta = { kept_names: { 'org-a': 'Pat', 'org-b': 'Coach Pat' }, provider: 'email' };
    assert.deepEqual(withoutKeptName(meta, 'org-a'), { 'org-b': 'Coach Pat' });
    assert.deepEqual(keptNamesOf(meta), { 'org-a': 'Pat', 'org-b': 'Coach Pat' }, 'pure: the metadata is not changed');
    assert.deepEqual(withoutKeptName({}, 'org-a'), {});
  });
  it('a placeholder left with no name and no record naming it is deleted; one whose wipe is still open is left to the wipe', () => {
    const forget = functionBody(readCode('lib/kept-names-server.ts'), 'forgetClubKeptNames');
    assert.match(forget, /if \(!isClosedPlaceholderEmail\(t\.email\) \|\| t\.left > 0\) continue;/);
    assert.match(forget, /\.eq\('user_id', t\.id\)\.eq\('state', 'closed'\)/);
    assert.match(forget, /if \(await countRecordsNaming\(t\.id, END_STATE_LINKS\)\) continue;/);
    assert.ok(forget.indexOf('countRecordsNaming') < forget.indexOf('deleteUser('), 'counted before the delete');
    assert.ok(closedPlaceholderEmail('u').endsWith('@closed.invalid'));
  });
});

describe('the history addresses (S6-2): the census keys, found by the address and cleared exactly', () => {
  const server = readCode('lib/account-close-server.ts');
  const audit = readCode('lib/org-audit.ts');
  it('the three keys the dev census found, each still written by its writer', () => {
    assert.match(audit, /export const HISTORY_ADDRESS_KEYS = \['email', 'actor', 'actorEmail'\] as const;/);
    assert.match(server, /async scrubHistoryAddresses\(userId, email\) \{\s*await clearAddressFromOrgHistory\(email, userId\);/);
    assert.match(readCode('app/api/admin/members/invite/route.ts'), /'member_invited', \{ email, role/);
    assert.match(readCode('app/api/billing/move/route.ts'), /\n\s+actor,\n/);
    assert.match(readCode('supabase/migrations/351_the_team_move_carries_the_tryout_address.sql'), /'actorEmail', p_actor_email/);
  });
  it('wildcards in the address are escaped, and only a value equal to it (any letter case) is cleared', () => {
    const body = functionBody(audit, 'clearAddressFromOrgHistory');
    assert.match(body, /const pattern = `"\$\{likeEscape\(address\)\}"`;/, 'escaped and quoted: proved on dev to match only the address');
    assert.match(readCode('lib/utils.ts'), /return s\.replace\(\/\[\\\\%_\]\/g/);
    assert.match(body, /\.trim\(\)\.toLowerCase\(\) === address/);
    assert.match(body, /delete rest\[key\];/);
  });
  it('by the person too: a row about them loses `email`, a row by them `actor`/`actorEmail`; never the address they invited', () => {
    const body = functionBody(audit, 'clearAddressFromOrgHistory');
    assert.match(body, /\[\['target_id', \['email'\]\], \['actor_id', \['actor', 'actorEmail'\]\]\]/);
    assert.ok(body.indexOf('await fetchAll<Row>(') < body.indexOf(".update({ payload: rest })"), 'every match gathered before any change');
    assert.match(body, /\.or\(filters\.join\(','\)\)\.order\('id'\)\.range\(from, to\)/, 'one paged read, not a pass per key');
  });
  it('the CASL note: an unsubscribed person\'s address joins the address-level stop list (mig 652 widens its source)', () => {
    assert.match(server, /if \(data\) await stopAddress\(email, 'account_closed'\);/);
    assert.match(readCode('lib/email-address-stops.ts'), /\.upsert\(\{ email: email\.trim\(\)\.toLowerCase\(\), source \}, \{ onConflict: 'email', ignoreDuplicates: true \}\)/);
    assert.match(readCode('supabase/migrations/652_a_closed_accounts_unsubscribe_outlives_it.sql'), /CHECK \(source IN \('preview_link', 'account_closed'\)\)/);
  });
});

describe('support\'s plain line on the person\'s page (§8)', () => {
  const rec = readCode('app/platform-admin/customer-users/[id]/PersonRecord.tsx');
  it('says closed, when, and the day it is wiped (or that it was); a failed read says so', () => {
    const callout = functionBody(rec, 'ClosureCallout');
    assert.match(callout, /Its sign-in and contact details are wiped after/);
    assert.match(callout, /were wiped on/);
    assert.match(callout, /could not be read/);
    // After the 14 days nobody can reopen it, so the line stops saying they can (/review 2026-12-15).
    assert.match(callout, /the nightly job wipes its sign-in and contact details next/);
    assert.match(callout, /still to be deleted: money on/);
    assert.match(readCode('lib/account-close-server.ts'), /due: Date\.parse\(data\.purge_after\) <= Date\.now\(\)/);
    assert.match(rec, /\{closure && <ClosureCallout closure=\{closure\} \/>\}/);
  });
  it('while it is open (or unread) Ban, Lift the ban and Delete are absent: the server refuses them (S2-4, §8)', () => {
    assert.match(rec, /const closureOpen = closure === 'failed' \|\| closure\?\.state === 'closed' \|\| closure\?\.state === 'team_waiting';/);
    assert.match(rec, /can\.support && !closureOpen && \(person\.status === 'banned'/);
    assert.match(rec, /can\.delete && !closureOpen && <button/);
  });
});
