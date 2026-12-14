import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';

/**
 * GUARD (Hosting dropped-sends Phase 5, owner's yes 2026-12-13): a send started on a request path must be WAITED FOR.
 *
 * Our host (AWS Amplify compute) has no waitUntil bridge: work a request starts and does not await is frozen once the
 * reply returns. On staging 2026-12-12 a score save sent no follower alert and no staff bell; the same save through a
 * local dev server, which keeps running, delivered in a second. About forty sites did this, unnoticed for months,
 * because it can never be seen on a developer's machine. This test fails the build when it comes back.
 *
 * What it flags, in `app/api/**` and server files in `lib/**`: a statement that starts a known sender and lets it go —
 * `void notify(…)`, a bare `notify(…).catch(…)`, a `.then(…)` chain into one, `ok && notify(…)`, a detached
 * `void (async () => { … })()` that sends (even awaiting inside), a `.forEach(…)` or `setTimeout(…)` callback that sends.
 * What it accepts: a statement that is `await …` (or a send awaited inside it, outside any nested function), `return …`,
 * a send collected into a list with `.push(…)` (awaited later by `Promise.all`), and anything not a statement of its own
 * (an argument, an assignment). The fix is `await` with the send's own never-throw (`notify` never throws; add `.catch`
 * to one that can), never `after()` (no bridge here) and never fire-and-forget.
 *
 * ⚠ What it cannot see, so review still must: a sender under a name outside the list below; a send stored in a variable
 * or a closure (`const p = notify()`, `later = () => sendX()`) whose await is then dropped; a `.push`ed list never
 * awaited. The names follow the house conventions (`notify*`, `send…Email/Notice/Push/Mail`, `announce*`, `tell*`);
 * a new sender named otherwise belongs in EXACT.
 *
 * Escape hatch, for a send that truly must not be waited for: a comment `send-not-awaited-ok: <reason>` directly above
 * the statement. It is a decision, so it carries its reason (an empty reason does not count).
 */

/** The senders: alerts, bells and emails. Wrappers named by the house conventions are caught by the patterns. */
const EXACT = new Set([
  'notify', 'sendEmail', 'sendWebPush', 'sendLeagueRefundEmail', 'syncGameDayRemindersAfterReschedule',
  'notifyFamiliesOfGameUpdate', 'sendMarketingEmail', 'sendFamilyEmail', 'emailPromoted', 'announceTeamPaid',
]);
const PATTERNS = [/^notify[A-Z]/, /^announce[A-Z]/, /^send[A-Z]\w*(Notice|Notices|Email|Emails|Mail|Push)$/, /^sendTransactional/, /^tell[A-Z]/];
const isSender = (name: string) => EXACT.has(name) || PATTERNS.some(p => p.test(name));
const ESCAPE = /send-not-awaited-ok:[ \t]*\S/;

function calleeName(callee: ts.Expression): string | null {
  if (ts.isIdentifier(callee)) return callee.text;
  if (ts.isPropertyAccessExpression(callee)) return callee.name.text;
  return null;
}

/** The first sender this statement starts without waiting. A send under an `await` at the statement's own level is
 *  waited for; inside a nested function it is not (that function itself is let go, e.g. a detached IIFE or a callback). */
function firstSender(node: ts.Node): string | null {
  let found: string | null = null;
  const visit = (n: ts.Node, nested: boolean) => {
    if (found) return;
    if (!nested && ts.isAwaitExpression(n)) return;
    if (ts.isCallExpression(n)) {
      const name = calleeName(n.expression);
      if (name && isSender(name)) { found = name; return; }
    }
    const inner = nested || ts.isFunctionLike(n);
    ts.forEachChild(n, c => visit(c, inner));
  };
  visit(node, false);
  return found;
}

/** Whether the statement carries the escape hatch, with a reason, in a comment directly above it. */
function exempted(n: ts.Node, text: string): boolean {
  const ranges = ts.getLeadingCommentRanges(text, n.getFullStart()) ?? [];
  return ranges.some(r => ESCAPE.test(text.slice(r.pos, r.end)));
}

/** A statement that only stores or collects (`x = …`, `list.push(…)`): the send is waited for where it is kept. */
function storesOnly(expr: ts.Expression): boolean {
  if (ts.isBinaryExpression(expr) && expr.operatorToken.kind >= ts.SyntaxKind.FirstAssignment
    && expr.operatorToken.kind <= ts.SyntaxKind.LastAssignment) return true;
  return ts.isCallExpression(expr) && ts.isPropertyAccessExpression(expr.expression) && expr.expression.name.text === 'push';
}

/** Every statement in this source that starts a sender and does not wait for it: "line sender". */
function detachedSends(fileName: string, text: string): string[] {
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true,
    fileName.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out: string[] = [];
  const visit = (n: ts.Node) => {
    if (ts.isExpressionStatement(n) && !storesOnly(n.expression) && !exempted(n, text)) {
      const sender = firstSender(n.expression);
      if (sender) out.push(`${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1} ${sender}`);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
function requestPathFiles(): string[] {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.tsx?$/.test(e.name) && !/\.test\.tsx?$|\.d\.ts$/.test(e.name)) files.push(p);
    }
  };
  walk(path.join(ROOT, 'app', 'api'));
  walk(path.join(ROOT, 'lib'));
  return files;
}

describe('the detector', () => {
  const flags = (code: string) => detachedSends('sample.ts', code);
  test('flags every way a send was let go before 2026-12-13', () => {
    assert.deepEqual(flags('void notify({});'), ['1 notify']);
    assert.deepEqual(flags('notify({}).catch(console.error);'), ['1 notify']);
    assert.deepEqual(flags('say.notify({}).catch(console.error);'), ['1 notify']);
    assert.deepEqual(flags('void sendEmail(a, b, c).catch(() => {});'), ['1 sendEmail']);
    assert.deepEqual(flags('deskIds(org).then(ids => notify({ userIds: ids })).catch(console.error);'), ['1 notify']);
    assert.deepEqual(flags('void (async () => { try { await sendTransactionalEmail({}); } catch {} })();'), ['1 sendTransactionalEmail']);
    assert.deepEqual(flags('teams.forEach(async t => { await notifyFansForGame(t); });'), ['1 notifyFansForGame']);
    assert.deepEqual(flags('Promise.all([announceChampionsIfComplete(id)]);'), ['1 announceChampionsIfComplete']);
    assert.deepEqual(flags('sendScoreNotice({}).catch(console.error);'), ['1 sendScoreNotice']);
    assert.deepEqual(flags('linkedCoachId && notifyTeamCoaches({});'), ['1 notifyTeamCoaches']);
    assert.deepEqual(flags('ok ? sendEventMail(a) : null;'), ['1 sendEventMail']);
    assert.deepEqual(flags('teams.forEach(t => notify(t));'), ['1 notify']);
    assert.deepEqual(flags('setTimeout(() => sendEmail(a), 0);'), ['1 sendEmail']);
    assert.deepEqual(flags('async function f() { void (async () => { await notify({}); })(); }'), ['1 notify']);
  });
  test('accepts a send that is waited for, returned, collected, or passed on', () => {
    assert.deepEqual(flags('async function f() { await notify({}); }'), []);
    assert.deepEqual(flags('async function f() { await notify({}).catch(console.error); }'), []);
    assert.deepEqual(flags('async function f() { await (async () => { await sendEmail(a); })(); }'), []);
    assert.deepEqual(flags('function f() { return sendEmail(a); }'), []);
    assert.deepEqual(flags('sends.push(notify({}));'), []);
    assert.deepEqual(flags('const p = notify({}); await p;'), []);
    assert.deepEqual(flags('async function f() { await Promise.all([notify({}), notifyFansForChampions(t, h)]); }'), []);
    assert.deepEqual(flags('async function f() { ok && await notify({}); }'), []);
    assert.deepEqual(flags('later = () => sendEmail(a);'), [], 'an assignment stores it');
    assert.deepEqual(flags('refreshTournamentChatMembership(id).catch(console.error);'), [], 'not a sender');
  });
  test('the escape hatch needs its marker WITH a reason, directly above the statement', () => {
    assert.deepEqual(flags('// send-not-awaited-ok: a cron that waits elsewhere\nvoid notify({});'), []);
    assert.deepEqual(flags('// send-not-awaited-ok:\nvoid notify({});'), ['2 notify'], 'no reason, no exemption');
    assert.deepEqual(flags('void (async () => {\n  // send-not-awaited-ok: inside the body\n  await notify({});\n})();'), ['1 notify'], 'a marker inside the body exempts nothing');
  });
});

describe('request paths wait for their sends', () => {
  test('no statement in app/api or a server lib file starts a sender without awaiting it', () => {
    const offenders: string[] = [];
    for (const file of requestPathFiles()) {
      const text = fs.readFileSync(file, 'utf8');
      if (/^\s*['"]use client['"]/.test(text)) continue; // a browser module is not a request path
      for (const hit of detachedSends(file, text)) offenders.push(`${path.relative(ROOT, file).replace(/\\/g, '/')}:${hit}`);
    }
    assert.deepEqual(offenders, [], 'Await these sends (never-throw), not fire-and-forget: our host drops work left running after the reply. See this file\'s header.');
  });
});
