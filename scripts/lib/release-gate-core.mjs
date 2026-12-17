/**
 * THE RELEASE GATE'S DECISIONS (Release process hardening, Stage 1B, 2026-12-01).
 *
 * Why this exists: the checks between `dev` and production were prose an agent had to remember. One route skipped the
 * type check while the build had its own switched off, releases shipped with failing unit tests, and nothing looked for
 * a vulnerable package or a key committed by accident. `scripts/release-gate.mjs` runs them as one command with one
 * table. This file holds every DECISION the gate makes, as pure functions (no clock, no disk, no network, no process), so
 * the step runner, the waiver rules, the secret patterns, the audit verdict and the sweep verdict are unit-tested with
 * fakes (`tests/unit/release-gate.test.ts`). The gate script owns the commands, the clean copy of the commit and the files.
 *
 * ⚠ A WAIVER IS ALWAYS VISIBLE. `--skip=<step> --reason="…"` records the step as WAIVED, with the reason, in the table,
 * the summary line and gate.json. A waived step is never counted as a pass, and a step that cannot be verified
 * ("cannot verify") is a FAILURE, never a pass: that is how the migration check already behaves.
 */

/** The gate's steps, in the order they run (serial: the type check takes several GB). */
export const STEP_IDS = [
  'scope', 'staging-build', 'typecheck', 'tests', 'pdf', 'restore-point', 'migrations', 'manual-steps', 'access-rules',
  'audit', 'secrets', 'sweep',
];

export const MIN_REASON = 10;

/**
 * `--skip=<id>[,<id>] --reason="…"`, repeatable. A reason belongs to the skips before it; a skip with no reason, an
 * unknown step, or a one-word reason is refused, so a waiver can never be silent or vague.
 * @param {string[]} argv
 * @returns {{ waivers: { step: string, reason: string }[], errors: string[] }}
 */
export function parseWaivers(argv) {
  const waivers = [];
  const errors = [];
  let pending = [];
  const flush = (reason) => {
    for (const step of pending) waivers.push({ step, reason });
    pending = [];
  };
  for (const a of argv) {
    if (a.startsWith('--skip=')) {
      for (const id of a.slice(7).split(',').map((s) => s.trim()).filter(Boolean)) {
        if (!STEP_IDS.includes(id)) errors.push(`--skip=${id}: not a step (${STEP_IDS.join(', ')})`);
        else if (waivers.some((w) => w.step === id) || pending.includes(id)) errors.push(`--skip=${id}: named twice`);
        else pending.push(id);
      }
    } else if (a.startsWith('--reason=')) {
      const reason = a.slice(9).trim();
      if (!pending.length) errors.push('--reason= with no --skip= before it');
      else if (reason.length < MIN_REASON) { errors.push(`--reason="${reason}": say why, in at least ${MIN_REASON} characters`); pending = []; }
      else flush(reason);
    }
  }
  for (const id of pending) errors.push(`--skip=${id}: no --reason= after it`);
  return { waivers, errors };
}

/**
 * Run the steps one after another, never in parallel. EVERY step runs even after a failure, so one run prints the whole
 * table. A step that throws is a failure that says so. A waived step is not run.
 * @param {{ id: string, title: string, run: () => Promise<{ ok: boolean, detail?: string }> }[]} steps
 * @param {{ waivers?: { step: string, reason: string }[], now?: () => number, onStep?: (r: object) => void }} [opts]
 */
export async function runSteps(steps, { waivers = [], now = Date.now, onStep } = {}) {
  const results = [];
  for (const step of steps) {
    const waiver = waivers.find((w) => w.step === step.id);
    let r;
    if (waiver) {
      r = { id: step.id, title: step.title, status: 'waived', detail: waiver.reason, ms: 0, reason: waiver.reason };
    } else {
      const t0 = now();
      try {
        const out = await step.run();
        r = { id: step.id, title: step.title, status: out.ok ? 'pass' : 'fail', detail: out.detail ?? '', ms: now() - t0 };
      } catch (e) {
        r = { id: step.id, title: step.title, status: 'fail', detail: `the step threw: ${e?.message ?? e}`, ms: now() - t0 };
      }
    }
    results.push(r);
    onStep?.(r);
  }
  return results;
}

/** The gate's verdict: red on any failure; waivers are listed, never folded into a pass. */
export function summarize(results) {
  const failed = results.filter((r) => r.status === 'fail').map((r) => r.id);
  const waived = results.filter((r) => r.status === 'waived').map((r) => ({ step: r.id, reason: r.reason }));
  const passed = results.filter((r) => r.status === 'pass').length;
  return { ok: failed.length === 0, failed, waived, passed, total: results.length };
}

const MARK = { pass: 'PASS  ', fail: 'FAIL  ', waived: 'WAIVED' };
const secs = (ms) => (ms < 950 ? `${ms} ms` : `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)} s`);

/** One table; a waiver is shown on its own line under the table as well, so it cannot be skimmed past. */
export function renderTable(results) {
  const w = Math.max(...results.map((r) => r.id.length), 4);
  const lines = results.map((r) => `${MARK[r.status]}  ${r.id.padEnd(w)}  ${secs(r.ms).padStart(7)}  ${r.detail ?? ''}`.trimEnd());
  const s = summarize(results);
  const tail = [
    '',
    s.ok ? `GATE: GREEN${s.waived.length ? ` WITH ${s.waived.length} WAIVER(S)` : ''}  (${s.passed} passed of ${s.total})`
      : `GATE: RED  (failed: ${s.failed.join(', ')})`,
    ...s.waived.map((x) => `  WAIVED ${x.step}: ${x.reason}`),
  ];
  return [...lines, ...tail].join('\n');
}

// ── the secret scan ───────────────────────────────────────────────────────────────────────────────────────────────────
// Service keys, live payment keys, webhook secrets, cloud access keys, access tokens, private-key headers. Each pattern
// is deliberately specific (a prefix and a length), so a clean tree scans clean and a hit is worth stopping for.
// ⚠ A PUBLISHABLE key (pk_live_…) and a Supabase ANON key are meant to ship to the browser: neither is matched.
// A deliberate fixture line carries `secret-scan-ok` and the reason, in a comment, on the same line.

/** @type {{ id: string, label: string, re: RegExp }[]} */
export const SECRET_PATTERNS = [
  { id: 'stripe-live-secret', label: 'a live Stripe secret or restricted key', re: /\b[sr]k_live_[A-Za-z0-9]{16,}/ },
  { id: 'stripe-webhook', label: 'a Stripe webhook signing secret', re: /\bwhsec_[A-Za-z0-9]{24,}/ },
  { id: 'aws-access-key', label: 'an AWS access key id', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  // No trailing `\b`: a 40-character key may end in `/`, `+` or `=`, after which a word boundary fails and the key would slip by.
  { id: 'aws-secret-key', label: 'an AWS secret access key', re: /aws_?secret_?access_?key["']?\s*[=:]\s*["']?[A-Za-z0-9/+=]{40}/i },
  { id: 'github-token', label: 'a GitHub access token', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}|\bgithub_pat_[A-Za-z0-9_]{50,}/ },
  { id: 'slack-token', label: 'a Slack access token', re: /\bxox[baprs]-[A-Za-z0-9-]{20,}/ },
  { id: 'supabase-access-token', label: 'a Supabase management access token', re: /\bsbp_[0-9a-f]{40}\b/ },
  { id: 'supabase-secret-key', label: 'a Supabase secret API key', re: /\bsb_secret_[A-Za-z0-9_-]{20,}/ },
  { id: 'anthropic-key', label: 'an Anthropic API key', re: /\bsk-ant-[A-Za-z0-9_-]{20,}/ },
  { id: 'private-key', label: 'a private key', re: /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY(?: BLOCK)?-----/ },
];

const JWT = /\beyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}/g;

/** A JWT is a secret only when its payload says `service_role`; the anon key ships to every browser by design. */
function serviceRoleJwt(line) {
  for (const m of line.matchAll(JWT)) {
    try {
      const payload = JSON.parse(Buffer.from(m[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
      if (payload?.role === 'service_role') return true;
    } catch { /* not decodable JSON: not a Supabase key */ }
  }
  return false;
}

/** Secrets on one line: `[{ id, label }]`. A line with `secret-scan-ok` is a recorded exception and yields none. */
export function scanLine(line) {
  if (line.includes('secret-scan-ok')) return [];
  const hits = SECRET_PATTERNS.filter((p) => p.re.test(line)).map(({ id, label }) => ({ id, label }));
  if (serviceRoleJwt(line)) hits.push({ id: 'supabase-service-key', label: 'a Supabase service-role key' });
  return hits;
}

/**
 * The secrets on the lines a unified diff ADDS (never the lines it removes or the context around them), with the file
 * and the line number in the new file. The matched text is never returned: a report must not republish the secret.
 * @param {string} diffText  output of `git diff` / `git diff --cached` / `git log -p` (a binary file has no `+` lines)
 */
export function scanAddedLines(diffText) {
  const out = [];
  let file = null;
  let lineNo = 0;
  for (const raw of diffText.split('\n')) {
    const line = raw.replace(/\r$/, '');
    if (line.startsWith('+++ ')) { file = line.startsWith('+++ b/') ? line.slice(6) : null; continue; }
    if (line.startsWith('--- ') || line.startsWith('diff --git')) continue;
    const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if (h) { lineNo = Number(h[1]); continue; }
    if (line.startsWith('+')) {
      if (file) for (const hit of scanLine(line.slice(1))) out.push({ file, line: lineNo, ...hit });
      lineNo += 1;
    } else if (!line.startsWith('-') && !line.startsWith('\\')) {
      lineNo += 1;
    }
  }
  return out;
}

// ── the dependency audit ──────────────────────────────────────────────────────────────────────────────────────────────

/**
 * An accepted advisory is a small file entry: `{ id: 'GHSA-…', reason, date: 'YYYY-MM-DD', ownerWord }`. All four are
 * required, so an acceptance is always a decision with a person's word and a day on it. An entry missing a field does not
 * accept anything, and is reported.
 * @returns {{ valid: Map<string, object>, errors: string[] }}
 */
export function readAccepted(list) {
  const valid = new Map();
  const errors = [];
  for (const [i, e] of (Array.isArray(list) ? list : []).entries()) {
    const missing = ['id', 'reason', 'date', 'ownerWord'].filter((k) => !String(e?.[k] ?? '').trim());
    if (missing.length) errors.push(`accepted advisory #${i + 1} (${e?.id ?? 'no id'}) is missing: ${missing.join(', ')}`);
    else valid.set(String(e.id), e);
  }
  return { valid, errors };
}

/**
 * Read `pnpm audit --json`. ONLY an answer that carries an `advisories` object is an answer: pnpm prints a failure (no
 * network, a refused registry) as `{"error":{…}}` with no advisories, and reading that as "no advisories" would pass the
 * gate on a day the audit never ran.
 * @param {string} out  stdout and stderr together; the JSON starts at the first `{`
 * @returns {{ advisories: object[] } | { error: string }}
 */
export function parseAudit(out) {
  const start = out.indexOf('{');
  if (start < 0) return { error: 'no JSON in the answer' };
  let json;
  try { json = JSON.parse(out.slice(start)); } catch { return { error: 'unreadable answer' }; }
  if (json?.error) return { error: `pnpm reported ${json.error.code ?? json.error.message ?? 'an error'}` };
  if (!json || typeof json.advisories !== 'object' || json.advisories === null) return { error: 'the answer has no advisories list' };
  return { advisories: Object.values(json.advisories) };
}

/**
 * High and critical advisories fail unless accepted. Moderate and low are counted, never failed.
 * @param {{ github_advisory_id?: string, id?: number|string, severity: string, module_name: string, title?: string }[]} advisories
 */
export function evaluateAudit(advisories, acceptedList) {
  const { valid, errors } = readAccepted(acceptedList);
  const isAccepted = (a) => valid.has(String(a.github_advisory_id ?? a.id));
  const blocking = advisories.filter((a) => (a.severity === 'high' || a.severity === 'critical') && !isAccepted(a));
  const accepted = advisories.filter(isAccepted).length;
  const by = (sev) => advisories.filter((a) => a.severity === sev).length;
  const packages = [...new Set(blocking.map((a) => a.module_name))].sort();
  const counts = `${by('critical')} critical, ${by('high')} high, ${by('moderate')} moderate, ${by('low')} low`;
  const ok = blocking.length === 0 && errors.length === 0;
  const detail = ok
    ? `no unaccepted high or critical advisory (${counts}${accepted ? `; ${accepted} accepted` : ''})`
    : `${blocking.length} unaccepted high/critical advisor${blocking.length === 1 ? 'y' : 'ies'} (${counts}) in: ${packages.join(', ')}`
      + (errors.length ? `; ${errors.join('; ')}` : '');
  return { ok, detail, blocking, errors };
}

// ── the layout sweep's result ─────────────────────────────────────────────────────────────────────────────────────────

/** Dark contrast keys end in the colours read, which differ by theme by design: match the ELEMENT (as the sweep does). */
export const elementKey = (k) => (k.split('|')[2] === 'contrast' ? k.replace(/·[^·]*on\d+,\d+,\d+$/, '') : k);

/**
 * The Next build id a page carries in its inline router payload (`"b":"…"`): the same two spellings, and the same reason,
 * as `measuredBuild()` in scripts/check-layout-invariants.mjs, which writes `commit: "build <id>"` into every sweep dump.
 * A test keeps the two copies identical.
 */
export function buildIdFromHtml(html) {
  const m = /\\"b\\":\\"([A-Za-z0-9_-]{8,})/.exec(html ?? '') ?? /"b":"([A-Za-z0-9_-]{8,})"/.exec(html ?? '');
  return m?.[1] ?? null;
}

/**
 * "Sweep owed" unless the dump is a COMPLETE whole-product run, of the build staging serves NOW (which the release builds
 * from this commit), with its dark-mode result beside it, and nothing NEW.
 * ⚠ THE BUILD, NOT THE CLOCK, IS THE PROOF (review 2026-12-01). A sweep takes 24 to 33 minutes and is stamped when it
 * ENDS, so a run that began on the previous build and finished after the new one deployed, or a run against a local
 * build, would pass a time test. The dump records the build id it measured; staging's page says which build it serves.
 * @param {{ warm: object|null, dark?: object|null, baseline: Record<string, object>, darkBaseline?: Record<string, object>,
 *           builtAt: number|null, stagingBuild?: string|null }} i
 *   `builtAt` = when the staging build of this commit finished (ms); null = unknown.
 *   `stagingBuild` = the build id staging's page serves now; null/absent = could not be read.
 */
export function evaluateSweep({ warm, dark = null, baseline, darkBaseline = {}, builtAt, stagingBuild = null }) {
  if (!warm) return { ok: false, detail: 'sweep owed: no whole-product sweep result found (run it on staging, §1d-5)' };
  if (warm.rules && warm.rules !== 'all') return { ok: false, detail: 'sweep owed: that run measured only some rules' };
  if (warm.sidebar && warm.sidebar !== 'full') return { ok: false, detail: 'sweep owed: that run measured the collapsed sidebar only' };
  if (warm.theme && warm.theme !== 'default') return { ok: false, detail: 'sweep owed: that run was not the default theme' };
  const t = warm.timing ?? {};
  const measured = (t.measured ?? 0) + (t.fromJournal ?? 0);
  if (!warm.pairs || measured < warm.pairs) return { ok: false, detail: `sweep owed: partial run (${measured} of ${warm.pairs ?? '?'} pairs)` };
  const unmeasured = warm.unmeasured ?? [];
  if (unmeasured.length) return { ok: false, detail: `sweep owed: ${unmeasured.length} screen(s) unmeasured (${unmeasured.slice(0, 3).join(', ')}${unmeasured.length > 3 ? ', …' : ''})` };
  if (builtAt == null) return { ok: false, detail: 'sweep owed: cannot tell when staging built this commit, so cannot tell the sweep read it' };
  const at = Date.parse(warm.generated);
  if (!Number.isFinite(at) || at < builtAt) return { ok: false, detail: 'sweep owed: that result is older than the staging build of this commit' };
  if (!stagingBuild) return { ok: false, detail: 'sweep owed: cannot read which build staging serves now, so cannot tell the sweep measured it' };
  if (warm.commit !== `build ${stagingBuild}`) return { ok: false, detail: `sweep owed: that run measured ${warm.commit ?? 'an unknown build'}, staging serves build ${stagingBuild} (run it on staging, §1d-5)` };
  if (!dark) return { ok: false, detail: 'sweep owed: no dark-mode result beside it (run with --with-dark, §1d-5)' };
  if (dark.commit !== warm.commit) return { ok: false, detail: 'sweep owed: the dark-mode result is from another run than the warm one' };
  const fresh = Object.keys(warm.findings ?? {}).filter((k) => !(k in baseline));
  const warmEls = new Set(Object.keys(baseline).map(elementKey));
  const freshDark = Object.keys(dark?.findings ?? {}).filter((k) => !warmEls.has(elementKey(k)) && !(k in darkBaseline));
  if (fresh.length || freshDark.length) {
    return { ok: false, detail: `${fresh.length} NEW layout finding(s)${freshDark.length ? ` and ${freshDark.length} NEW dark-mode finding(s)` : ''}: the owner rules on each` };
  }
  return { ok: true, detail: `complete: ${warm.pairs} pairs, ${(warm.notServed ?? []).length} not served by design, 0 new` };
}

/**
 * Files a commit can change without changing any screen: records, docs and the checks' own accepted lists. A sweep of an
 * earlier build still describes every screen when EVERY commit since it touches only these (owner 2026-12-09, after the
 * 12-06 and 12-09 promotes each re-swept, or waived, for a records-only commit: "yes to the process changes").
 * ⚠ Add a path here only if nothing the browser loads is built from it. A layout baseline is safe: `evaluateSweep` judges
 * the old run's findings against the CURRENT baseline, so a changed baseline is still read.
 */
export const NO_SCREEN_PATHS = [
  /^docs\//,
  /^memory\//,
  /^TODO\.md$/,
  /^[^/]+\.md$/,
  /^supabase\/migrations\/MANUAL_PROD_STEPS\.json$/,
  /^scripts\/\.layout-baseline(-dark)?\.json$/,
  /^scripts\/\.schema-parity-baseline\.json$/,
  /^scripts\/\.access-rules-accepted\.json$/,
  /^scripts\/release-audit-accepted\.json$/,
];

/**
 * Which staging build a finished sweep measured, from the build ids' commits and end times: the newest SUCCEED job that ended
 * before the sweep began. Null when that cannot be told: no job before it, or a build finished WHILE the sweep ran (it may
 * have measured two builds).
 * @param {{ jobs: { jobId: string, commitId: string, status: string, endTime?: number|string }[], sweepEndMs: number,
 *           wallMs: number }} i
 */
export function sweptJob({ jobs, sweepEndMs, wallMs }) {
  if (!Number.isFinite(sweepEndMs) || !Number.isFinite(wallMs)) return null;
  const start = sweepEndMs - wallMs;
  const ended = (j) => (typeof j.endTime === 'number' ? j.endTime * 1000 : Date.parse(j.endTime ?? ''));
  const done = jobs.filter((j) => j.status === 'SUCCEED' && Number.isFinite(ended(j)));
  if (done.some((j) => ended(j) > start && ended(j) < sweepEndMs)) return null;
  return done.filter((j) => ended(j) <= start).sort((a, b) => ended(b) - ended(a))[0] ?? null;
}

/**
 * A sweep CARRIES to this commit when every file changed since the commit it measured is a NO_SCREEN path. Returns the
 * screen-touching files when it does not, so the verdict can name them.
 * @param {string[]} changedFiles  `git diff --name-only <swept commit>..<this commit>`
 */
export function sweepCarries(changedFiles) {
  const screens = changedFiles.filter((f) => f && !NO_SCREEN_PATHS.some((re) => re.test(f)));
  return { carries: screens.length === 0, screens };
}
