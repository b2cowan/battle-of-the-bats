import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  STEP_IDS, parseWaivers, runSteps, summarize, renderTable, scanLine, scanAddedLines, evaluateAudit, readAccepted,
  evaluateSweep, elementKey, parseAudit, buildIdFromHtml, sweptJob, sweepCarries,
} from '../../scripts/lib/release-gate-core.mjs';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════
 * THE RELEASE GATE (Release process hardening, Stage 1B, 2026-12-01; plan §5.2).
 *
 * Until it existed, the checks between `dev` and production were prose an agent had to remember. The gate is one command
 * with one table, and every decision it makes is a pure function tested here with fakes: the serial step runner, the
 * waiver rules (a waiver is always visible; a vague or reasonless one is refused), the secret patterns, the dependency
 * audit's verdict and the layout sweep's verdict. The last describe is the GUARD that keeps the hole from reopening: the
 * build skips its own type check on the promise that the release runs one.
 *
 * ⚠ The secret samples below are BUILT from pieces at run time. A literal key in this file would be a key in the repo
 * (and would trip the very scan it tests).
 * ══════════════════════════════════════════════════════════════════════════════════════════
 */

const b64url = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (payload: object) => ['eyJ' + b64url({ alg: 'HS256', typ: 'JWT' }).slice(3), b64url(payload), 'x'.repeat(20)].join('.');

describe('waivers: always visible, never vague', () => {
  it('a reason belongs to the skips before it', () => {
    const r = parseWaivers(['--route=promote', '--skip=audit', '--reason=owner accepted the advisories on 2026-12-01', '--skip=pdf,tests', '--reason=the document check needs the PC today']);
    assert.deepEqual(r.errors, []);
    assert.deepEqual(r.waivers.map((w) => w.step), ['audit', 'pdf', 'tests']);
    assert.equal(r.waivers[0].reason, 'owner accepted the advisories on 2026-12-01');
  });
  it('a skip with no reason, an unknown step, a one-word reason and a repeated step are all refused', () => {
    assert.match(parseWaivers(['--skip=audit']).errors.join(), /no --reason= after it/);
    assert.match(parseWaivers(['--skip=nope', '--reason=a long enough reason']).errors.join(), /not a step/);
    assert.match(parseWaivers(['--skip=audit', '--reason=later']).errors.join(), /at least 10 characters/);
    assert.match(parseWaivers(['--reason=a long enough reason']).errors.join(), /no --skip= before it/);
    assert.match(parseWaivers(['--skip=audit', '--reason=a long enough reason', '--skip=audit', '--reason=a long enough reason']).errors.join(), /named twice/);
  });
  it('a refused waiver waives nothing', () => {
    assert.deepEqual(parseWaivers(['--skip=audit', '--reason=later']).waivers, []);
  });
});

describe('the step runner', () => {
  const step = (id: string, run: () => Promise<{ ok: boolean; detail?: string }>) => ({ id, title: id, run });

  it('runs the steps one at a time, in order, never overlapping', async () => {
    const log: string[] = [];
    const slow = (id: string, ms: number) => step(id, async () => { log.push(`start ${id}`); await new Promise((r) => setTimeout(r, ms)); log.push(`end ${id}`); return { ok: true }; });
    await runSteps([slow('a', 20), slow('b', 5), slow('c', 1)]);
    assert.deepEqual(log, ['start a', 'end a', 'start b', 'end b', 'start c', 'end c']);
  });
  it('a failure does not stop the table: every later step still runs', async () => {
    const ran: string[] = [];
    const results = await runSteps([
      step('a', async () => { ran.push('a'); return { ok: false, detail: 'broken' }; }),
      step('b', async () => { ran.push('b'); return { ok: true, detail: 'fine' }; }),
    ]);
    assert.deepEqual(ran, ['a', 'b']);
    assert.deepEqual(results.map((r) => r.status), ['fail', 'pass']);
  });
  it('a step that throws is a failure that says so, never a pass', async () => {
    const [r] = await runSteps([step('a', async () => { throw new Error('no AWS CLI'); })]);
    assert.equal(r.status, 'fail');
    assert.match(r.detail, /the step threw: no AWS CLI/);
  });
  it('a waived step is not run, is shown as waived with its reason, and is not a pass', async () => {
    let ran = false;
    const results = await runSteps([step('audit', async () => { ran = true; return { ok: true }; })], { waivers: [{ step: 'audit', reason: 'accepted for this release' }] });
    assert.equal(ran, false);
    assert.equal(results[0].status, 'waived');
    const s = summarize(results);
    assert.equal(s.passed, 0);
    assert.deepEqual(s.waived, [{ step: 'audit', reason: 'accepted for this release' }]);
  });
  it('records each step\'s duration from the clock it is given', async () => {
    let t = 1000;
    const [r] = await runSteps([step('a', async () => { t += 4200; return { ok: true }; })], { now: () => t });
    assert.equal(r.ms, 4200);
  });
});

describe('the table and the verdict', () => {
  const rs = [
    { id: 'tests', title: 't', status: 'pass', detail: '20,852 of 20,864 pass', ms: 280_000 },
    { id: 'audit', title: 'a', status: 'waived', detail: 'x', ms: 0, reason: 'accepted for this release' },
  ];
  it('green with a waiver says so, and names the waiver under the table', () => {
    const out = renderTable(rs);
    assert.match(out, /GATE: GREEN WITH 1 WAIVER\(S\)/);
    assert.match(out, /WAIVED audit: accepted for this release/);
    assert.match(out, /280 s/);
  });
  it('red names every failed step', () => {
    const out = renderTable([...rs, { id: 'pdf', title: 'p', status: 'fail', detail: 'a heading is off the page', ms: 4000 }]);
    assert.match(out, /GATE: RED {2}\(failed: pdf\)/);
    assert.equal(summarize([...rs, { id: 'pdf', title: 'p', status: 'fail', detail: '', ms: 1 }]).ok, false);
  });
  it('every step the gate runs has an id a waiver can name', () => {
    assert.deepEqual(STEP_IDS, ['scope', 'staging-build', 'typecheck', 'tests', 'pdf', 'restore-point', 'migrations', 'manual-steps', 'access-rules', 'audit', 'secrets', 'sweep']);
  });
});

describe('the secret patterns', () => {
  const live = ['sk', 'live', 'A1b2C3d4E5f6G7h8I9j0K1l2'].join('_');
  const restricted = ['rk', 'live', 'A1b2C3d4E5f6G7h8I9j0K1l2'].join('_');
  const hook = ['whsec', 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4'].join('_');
  const aws = 'AK' + 'IA' + 'ABCDEFGHIJKLMNOP';
  const gh = ['ghp', 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8'].join('_');
  const slack = ['xoxb', '1234567890-abcdefghijklmnop'].join('-');
  const sbp = 'sb' + 'p_' + '0123456789abcdef0123456789abcdef01234567';
  const claude = ['sk', 'ant', 'api03-A1b2C3d4E5f6G7h8I9j0'].join('-');
  const pem = '-----BEGIN ' + 'RSA PRIVATE KEY-----';
  const sbSecret = ['sb', 'secret', 'A1b2C3d4E5f6G7h8I9j0K1l2'].join('_');
  const ids = (line: string) => scanLine(line).map((h) => h.id);

  it('finds each kind, by name', () => {
    assert.deepEqual(ids(`STRIPE_SECRET_KEY=${live}`), ['stripe-live-secret']);
    assert.deepEqual(ids(`key: '${restricted}'`), ['stripe-live-secret']);
    assert.deepEqual(ids(`STRIPE_WEBHOOK_SECRET=${hook}`), ['stripe-webhook']);
    assert.deepEqual(ids(`AWS_ACCESS_KEY_ID=${aws}`), ['aws-access-key']);
    assert.deepEqual(ids(`const t = '${gh}'`), ['github-token']);
    assert.deepEqual(ids(`SLACK=${slack}`), ['slack-token']);
    assert.deepEqual(ids(`SUPABASE_ACCESS_TOKEN=${sbp}`), ['supabase-access-token']);
    assert.deepEqual(ids(`ANTHROPIC=${claude}`), ['anthropic-key']);
    assert.deepEqual(ids(pem), ['private-key']);
    assert.deepEqual(ids(`SUPABASE_SECRET_KEY=${sbSecret}`), ['supabase-secret-key']);
  });
  it('an AWS secret key is found even when it ends in a character a word boundary would miss', () => {
    for (const tail of ['a', '/', '+', '=']) {
      const key = 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8S9t' + tail; // 40 characters
      assert.deepEqual(ids(`aws_secret_access_key = "${key}"`), ['aws-secret-key'], `ending in ${tail}`);
    }
  });
  it('a Supabase JWT is a secret only when its role is service_role', () => {
    assert.deepEqual(ids(`SUPABASE_SERVICE_ROLE_KEY=${jwt({ role: 'service_role', iss: 'supabase' })}`), ['supabase-service-key']);
    assert.deepEqual(ids(`NEXT_PUBLIC_SUPABASE_ANON_KEY=${jwt({ role: 'anon', iss: 'supabase' })}`), []);
    assert.deepEqual(ids('eyJnotreallyajwt.eyJnotjson.abcdefghijkl'), []);
  });
  it('does not flag what ships to browsers or ordinary text', () => {
    assert.deepEqual(ids('pk_' + 'live_A1b2C3d4E5f6G7h8I9j0K1l2'), []);
    assert.deepEqual(ids('STRIPE_SECRET_KEY=sk_test_A1b2C3d4E5f6G7h8I9j0K1l2'), []);
    assert.deepEqual(ids('the webhook secret is set in the Stripe dashboard (whsec_ prefix)'), []);
    assert.deepEqual(ids('const key = process.env.STRIPE_SECRET_KEY'), []);
  });
  it('a line marked secret-scan-ok is a recorded exception', () => {
    assert.deepEqual(ids(`const sample = '${live}'; // secret-scan-ok: a documentation sample`), []);
  });
});

describe('scanning a diff: only the lines it ADDS, and never the secret itself', () => {
  const live = ['sk', 'live', 'A1b2C3d4E5f6G7h8I9j0K1l2'].join('_');
  const diff = [
    'diff --git a/lib/a.ts b/lib/a.ts',
    '--- a/lib/a.ts', '+++ b/lib/a.ts',
    '@@ -1,2 +1,3 @@',
    ` const old = '${live}'`,        // context: already there, not this change's
    `-const removed = '${live}'`,    // removed: not an addition
    '+const fine = 1',
    `+const bad = '${live}'`,
    'diff --git a/.env.example b/.env.example',
    '--- a/.env.example', '+++ b/.env.example',
    '@@ -10,0 +11,1 @@',
    `+STRIPE_SECRET_KEY=${live}`,
  ].join('\n');

  it('reports the file and the line in the NEW file, for added lines only', () => {
    const hits = scanAddedLines(diff);
    assert.deepEqual(hits.map((h) => `${h.file}:${h.line}`), ['lib/a.ts:3', '.env.example:11']);
  });
  it('never carries the matched text', () => {
    assert.ok(!JSON.stringify(scanAddedLines(diff)).includes(live));
  });
  it('a key one commit adds and a later commit removes is still found (the release scans each commit, not the net)', () => {
    const log = [
      'diff --git a/lib/k.ts b/lib/k.ts', '--- /dev/null', '+++ b/lib/k.ts', '@@ -0,0 +1 @@', `+const k = '${live}'`,
      '',
      'diff --git a/lib/k.ts b/lib/k.ts', '--- a/lib/k.ts', '+++ /dev/null', '@@ -1 +0,0 @@', `-const k = '${live}'`,
    ].join('\n');
    assert.deepEqual(scanAddedLines(log).map((h) => `${h.file}:${h.line}`), ['lib/k.ts:1']);
  });
  it('a deleted file adds nothing', () => {
    assert.deepEqual(scanAddedLines(`diff --git a/x b/x\n--- a/x\n+++ /dev/null\n@@ -1 +0,0 @@\n-const k = '${live}'`), []);
  });
});

describe('the dependency audit verdict', () => {
  const adv = (id: string, severity: string, pkg = 'next') => ({ github_advisory_id: id, severity, module_name: pkg, title: 't' });
  const full = { id: 'GHSA-aaaa-1111', reason: 'not reachable: no image optimizer', date: '2026-12-01', ownerWord: 'owner, release chat 2026-12-01' };

  it('fails on an unaccepted high or critical, naming the packages', () => {
    const v = evaluateAudit([adv('GHSA-aaaa-1111', 'critical'), adv('GHSA-bbbb-2222', 'high', 'ws'), adv('GHSA-cccc-3333', 'moderate', 'uuid')], []);
    assert.equal(v.ok, false);
    assert.match(v.detail, /2 unaccepted high\/critical advisories/);
    assert.match(v.detail, /in: next, ws/);
  });
  it('moderate and low are counted and never fail', () => {
    const v = evaluateAudit([adv('GHSA-cccc-3333', 'moderate'), adv('GHSA-dddd-4444', 'low')], []);
    assert.equal(v.ok, true);
    assert.match(v.detail, /0 critical, 0 high, 1 moderate, 1 low/);
  });
  it('an advisory with a full entry (reason, date, owner word) is accepted', () => {
    const v = evaluateAudit([adv('GHSA-aaaa-1111', 'critical')], [full]);
    assert.equal(v.ok, true);
    assert.match(v.detail, /1 accepted/);
  });
  it('an entry missing any of the four fields accepts nothing, and says what is missing', () => {
    for (const field of ['reason', 'date', 'ownerWord'] as const) {
      const partial = { ...full, [field]: '' };
      const v = evaluateAudit([adv('GHSA-aaaa-1111', 'critical')], [partial]);
      assert.equal(v.ok, false, `without ${field}`);
      assert.match(v.detail, new RegExp(`missing: ${field}`));
    }
    assert.equal(readAccepted([{ reason: 'x' }]).valid.size, 0);
  });
  it('an entry for an advisory that is gone is harmless', () => {
    assert.equal(evaluateAudit([], [full]).ok, true);
  });
});

describe('reading `pnpm audit --json`: only a real answer is an answer', () => {
  it('a list of advisories is read, an empty one is a clean audit', () => {
    assert.deepEqual(parseAudit('{"actions":[],"advisories":{"1":{"severity":"high"}},"metadata":{}}'), { advisories: [{ severity: 'high' }] });
    assert.deepEqual(parseAudit('{"advisories":{},"metadata":{}}'), { advisories: [] });
    assert.deepEqual(parseAudit('WARN something\n{"advisories":{}}'), { advisories: [] });
  });
  it('an error answer, a missing list, junk or nothing is "cannot verify", never an empty pass', () => {
    assert.match(String((parseAudit('{"error":{"code":"ERR_PNPM_AUDIT_BAD_RESPONSE","message":"x"}}') as { error: string }).error), /ERR_PNPM_AUDIT_BAD_RESPONSE/);
    for (const bad of ['{"metadata":{}}', '{"advisories":null}', '{"advisories":[1]', 'no json at all', '']) {
      assert.ok('error' in parseAudit(bad), `"${bad}" must be an error`);
    }
  });
});

describe('the layout sweep verdict: "sweep owed" unless complete, current and clean', () => {
  const builtAt = Date.parse('2026-12-01T20:00:00Z');
  const baseline = { 'admin-x|361|tap-floor|button·Save': { reason: 'r', detail: 'd' }, 'mkt-a|1440|contrast|span·01·rgba(1, 2, 3, 0.1)on10,10,10': { reason: 'r', detail: 'd' } };
  const good = {
    generated: '2026-12-01T20:42:08Z', theme: 'default', sidebar: 'full', rules: 'all', pairs: 1169, commit: 'build abc12345XYZ',
    timing: { measured: 1169, fromJournal: 0 }, notServed: [{ id: 'club-event' }], unmeasured: [],
    findings: { 'admin-x|361|tap-floor|button·Save': '37px' },
  };
  const darkOf = (findings: object = {}, commit = good.commit) => ({ theme: 'dark', commit, findings });
  const judge = (over: object = {}, extra: object = {}) => evaluateSweep({
    warm: { ...good, ...over }, dark: darkOf(), baseline, builtAt, stagingBuild: 'abc12345XYZ', ...extra,
  });

  it('passes a complete, current run with nothing new, and says what it saw', () => {
    const v = judge();
    assert.equal(v.ok, true);
    assert.match(v.detail, /complete: 1169 pairs, 1 not served by design, 0 new/);
  });
  it('no result at all is owed', () => {
    assert.match(evaluateSweep({ warm: null, baseline, builtAt }).detail, /sweep owed: no whole-product sweep result/);
  });
  it('a partial run, an unmeasured screen, or a run that read only some rules is owed', () => {
    assert.match(judge({ timing: { measured: 700, fromJournal: 100 } }).detail, /partial run \(800 of 1169/);
    assert.match(judge({ unmeasured: ['admin-y @361'] }).detail, /1 screen\(s\) unmeasured/);
    assert.match(judge({ rules: ['contrast'] }).detail, /only some rules/);
    assert.match(judge({ sidebar: 'strip' }).detail, /collapsed sidebar/);
  });
  it('a resumed run counts the pairs it took from its journal', () => {
    assert.equal(judge({ timing: { measured: 400, fromJournal: 769 } }).ok, true);
  });
  it('a result older than the staging build of this commit is owed; so is not knowing when it built', () => {
    assert.match(judge({ generated: '2026-12-01T19:00:00Z' }).detail, /older than the staging build/);
    assert.match(evaluateSweep({ warm: good, baseline, builtAt: null }).detail, /cannot tell when staging built/);
  });
  it('a NEW finding fails, and is counted', () => {
    const v = judge({ findings: { ...good.findings, 'admin-z|361|tap-floor|a·Back': '30px' } });
    assert.equal(v.ok, false);
    assert.match(v.detail, /1 NEW layout finding/);
  });
  it('dark: a finding whose ELEMENT warm already holds is not new; one that is dark-only is', () => {
    const known = darkOf({ 'mkt-a|1440|contrast|span·01·rgba(9, 9, 9, 0.1)on10,10,10': 'x' });
    assert.equal(judge({}, { dark: known }).ok, true);
    const fresh = darkOf({ 'mkt-b|1440|contrast|span·02·rgba(9, 9, 9, 0.1)on10,10,10': 'x' });
    const v = judge({}, { dark: fresh });
    assert.equal(v.ok, false);
    assert.match(v.detail, /1 NEW dark-mode finding/);
    assert.equal(judge({}, { dark: fresh, darkBaseline: { 'mkt-b|1440|contrast|span·02·rgba(9, 9, 9, 0.1)on10,10,10': {} } }).ok, true);
  });
  it('the BUILD is the proof, not the clock: a sweep of another build, or one staging cannot confirm, is owed', () => {
    // The sweep is stamped when it ENDS and takes 24-33 minutes, so a run that began on the previous build passes any time test.
    assert.match(judge({ commit: 'build OLDbuild999' }).detail, /measured build OLDbuild999, staging serves build abc12345XYZ/);
    assert.match(judge({ commit: '0123456789abcdef0123456789abcdef01234567' }).detail, /staging serves build/, 'a run on a dev server records a git sha, not a build');
    assert.match(judge({ commit: undefined }).detail, /an unknown build/);
    assert.match(judge({}, { stagingBuild: null }).detail, /cannot read which build staging serves/);
  });
  it('the dark-mode result must be there, and from the same run', () => {
    assert.match(judge({}, { dark: null }).detail, /no dark-mode result beside it/);
    assert.match(judge({}, { dark: darkOf({}, 'build OLDbuild999') }).detail, /from another run/);
  });
  it('reads a build id the way the sweep does, from either spelling of the router payload', () => {
    assert.equal(buildIdFromHtml('<script>self.__next_f.push([1,"{\\"b\\":\\"bmu26V4kfFHtiH7u7yDE4\\",\\"p\\":\\"\\"}"])</script>'), 'bmu26V4kfFHtiH7u7yDE4');
    assert.equal(buildIdFromHtml('{"b":"bmu26V4kfFHtiH7u7yDE4","p":""}'), 'bmu26V4kfFHtiH7u7yDE4');
    assert.equal(buildIdFromHtml('<html>no payload</html>'), null);
    assert.equal(buildIdFromHtml(undefined), null);
  });
  it('the build-id reader is the same pattern the sweep uses (a copy: the sweep script is not imported from)', () => {
    const src = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
    const sweep = src('scripts/check-layout-invariants.mjs');
    for (const re of [String.raw`/\\"b\\":\\"([A-Za-z0-9_-]{8,})/`, String.raw`/"b":"([A-Za-z0-9_-]{8,})"/`]) {
      assert.ok(sweep.includes(re), `the sweep no longer reads the build id as ${re}: update buildIdFromHtml to match`);
      assert.ok(src('scripts/lib/release-gate-core.mjs').includes(re), `buildIdFromHtml no longer uses ${re}`);
    }
  });
  it('the element key drops the colours of a contrast signature and nothing else', () => {
    assert.equal(elementKey('s|1440|contrast|span·01·rgba(1, 2, 3, 0.1)on10,10,10'), 's|1440|contrast|span·01');
    assert.equal(elementKey('s|361|tap-floor|button·Save'), 's|361|tap-floor|button·Save');
  });
  it('the element key is the same rule the layout sweep applies (a copy: the sweep script is not imported from)', () => {
    const rule = (p: string) => /const elementKey = (\(k\) => .*);\n/.exec(readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'))?.[1];
    assert.ok(rule('scripts/check-layout-invariants.mjs'), 'the sweep no longer defines elementKey in one line: re-read the rule and update the gate');
    assert.equal(rule('scripts/lib/release-gate-core.mjs'), rule('scripts/check-layout-invariants.mjs'), 'the gate and the sweep disagree about which dark findings are new');
  });
});

describe('THE GUARD: the build skips its own type check, so the gate must run one', () => {
  const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const skipped = /ignoreBuildErrors:\s*true/.test(read('next.config.ts'));
  const release = read('.claude/commands/release.md');
  const section = (from: string, to: string) => release.slice(release.indexOf(from), release.indexOf(to));

  it('the gate has a type-check step, and it is the whole-project one', () => {
    assert.ok(STEP_IDS.includes('typecheck'));
    assert.match(read('scripts/release-gate.mjs'), /npx tsc --noEmit --skipLibCheck/);
    assert.match(read('scripts/release-gate.mjs'), /--max-old-space-size=8192/, 'a cold type check runs out of memory at the default heap');
  });
  it(`while next.config.ts skips the build's type check (${skipped ? 'it does' : 'it does not'}), BOTH routes call the gate`, () => {
    assert.ok(release.includes('npm run release:gate'), 'release.md never names the gate');
    if (!skipped) return;
    const master = section('## Phase 1 — Pre-flight checks', '## Phase 2 — Commit');
    const promote = section('## `/release promote`', '## Phase 3a');
    assert.ok(master.includes('npm run release:gate'), '/release master must call the gate');
    assert.ok(promote.includes('npm run release:gate'), '/release promote must call the gate');
  });
  it('the promote route no longer says it skips the type check', () => {
    assert.doesNotMatch(release, /promote` skips the TypeScript check/);
  });
  it('the gate is a package script, and the secret scan is part of verify:changed', () => {
    const pkg = JSON.parse(read('package.json'));
    assert.equal(pkg.scripts['release:gate'], 'node scripts/release-gate.mjs');
    assert.match(pkg.scripts['verify:changed'], /node scripts\/check-secrets\.mjs --working/);
    assert.doesNotMatch(pkg.scripts['verify:changed'], /pnpm audit/, 'the audit needs the network: it is the gate\'s, not verify:changed\'s');
  });
});

/** A sweep of an earlier build carries across records-only commits (owner 2026-12-09, "yes to the process changes"). */
describe('the sweep carries across commits that touch no screen', () => {
  const at = (iso: string) => Date.parse(iso) / 1000;
  const jobs = [
    { jobId: '453', commitId: 'ccc', status: 'SUCCEED', endTime: at('2026-12-10T03:11:00Z') },
    { jobId: '452', commitId: 'bbb', status: 'SUCCEED', endTime: at('2026-12-10T00:42:00Z') },
    { jobId: '451', commitId: 'aaa', status: 'SUCCEED', endTime: at('2026-12-09T21:05:00Z') },
  ];
  it('names the build that served for the whole run: the newest that ended before it began', () => {
    const job = sweptJob({ jobs, sweepEndMs: Date.parse('2026-12-10T01:08:32Z'), wallMs: 26 * 60_000 });
    assert.equal(job?.jobId, '452');
  });
  it('cannot tell when a build finished while the sweep ran', () => {
    assert.equal(sweptJob({ jobs, sweepEndMs: Date.parse('2026-12-10T00:50:00Z'), wallMs: 26 * 60_000 }), null);
  });
  it('a failed build never counts as the one measured', () => {
    const withFail = [{ jobId: '454', commitId: 'ddd', status: 'FAILED', endTime: at('2026-12-10T00:55:00Z') }, ...jobs];
    assert.equal(sweptJob({ jobs: withFail, sweepEndMs: Date.parse('2026-12-10T01:30:00Z'), wallMs: 20 * 60_000 })?.jobId, '452');
  });
  it('carries over records, docs and the accepted lists', () => {
    assert.deepEqual(sweepCarries([
      'supabase/migrations/MANUAL_PROD_STEPS.json', 'scripts/release-audit-accepted.json', 'scripts/.schema-parity-baseline.json',
      'scripts/.layout-baseline.json', 'docs/agents/db/schema-snapshots/schema_dumps.json', 'TODO.md', 'AGENCY_RULES.md',
    ]), { carries: true, screens: [] });
  });
  it('does not carry over anything that can change a screen', () => {
    const r = sweepCarries(['docs/x.md', 'components/shared/FormTable.module.css', 'lib/release-notes.ts', 'supabase/migrations/630_x.sql']);
    assert.equal(r.carries, false);
    assert.deepEqual(r.screens, ['components/shared/FormTable.module.css', 'lib/release-notes.ts', 'supabase/migrations/630_x.sql']);
  });
});
