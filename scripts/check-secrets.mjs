/**
 * THE SECRET SCAN (Release process hardening, Stage 1B, 2026-12-01).
 *
 * Looks ONLY at lines a change ADDS for: a Supabase service-role key, a live Stripe secret/restricted key or webhook
 * secret, an AWS access key, a GitHub/Slack/Supabase/Anthropic access token, a private-key header. What counts is one
 * list, `SECRET_PATTERNS` in scripts/lib/release-gate-core.mjs, with its unit tests. A publishable key and the Supabase
 * anon key ship to browsers by design and are not matched.
 *
 *   node scripts/check-secrets.mjs --staged            what a commit is about to add         (the commit hook)
 *   node scripts/check-secrets.mjs --working           changes vs HEAD + new untracked files (verify:changed)
 *   node scripts/check-secrets.mjs --range=A..B        what each commit in A..B adds          (the release gate)
 *
 * Exit 1 on any hit. The report names the file, the line and the KIND of secret, and never prints the matched text: a
 * report must not republish what it found. A deliberate fixture line carries `secret-scan-ok` and its reason in a
 * comment on the same line. If a real secret is found: rotate it first (it is exposed once it is in a commit, whatever
 * happens to the commit next), then remove it.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanAddedLines, scanLine } from './lib/release-gate-core.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const git = (args) => execFileSync('git', ['-c', 'core.quotepath=off', ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
const MAX_UNTRACKED_BYTES = 300_000;

const arg = process.argv.slice(2);
const range = arg.find((a) => a.startsWith('--range='))?.slice(8);
const mode = arg.includes('--staged') ? 'staged' : arg.includes('--working') ? 'working' : range ? 'range' : null;
if (!mode) {
  console.error('usage: node scripts/check-secrets.mjs --staged | --working | --range=<A..B>');
  process.exit(2);
}

/** A new, untracked text file adds every line it has. Big or binary files are not read. */
function untrackedHits() {
  const hits = [];
  const names = git(['ls-files', '--others', '--exclude-standard']).split('\n').filter(Boolean);
  for (const f of names) {
    try {
      const abs = path.join(ROOT, f);
      if (statSync(abs).size > MAX_UNTRACKED_BYTES) continue;
      const text = readFileSync(abs, 'utf8');
      if (text.includes('\0')) continue;
      text.split('\n').forEach((line, i) => { for (const h of scanLine(line.replace(/\r$/, ''))) hits.push({ file: f, line: i + 1, ...h }); });
    } catch { /* unreadable: skip */ }
  }
  return hits;
}

let hits;
try {
  if (mode === 'staged') hits = scanAddedLines(git(['diff', '--cached', '-U0', '--no-color', '--diff-filter=ACMR']));
  else if (mode === 'working') hits = [...scanAddedLines(git(['diff', 'HEAD', '-U0', '--no-color', '--diff-filter=ACMR'])), ...untrackedHits()];
  else {
    const [a, b] = range.split('..');
    if (!a || !b) { console.error(`✗ --range wants A..B, got "${range}"`); process.exit(2); }
    // Every commit's own additions, NOT the net difference: a key one commit adds and a later commit removes is not in
    // the net diff, but it is in the history production receives, so it is exposed all the same.
    hits = scanAddedLines(git(['log', '-p', '-U0', '--no-color', '--no-merges', '--diff-filter=ACMR', '--format=', `${a}..${b}`]));
  }
} catch (e) {
  // A scan that could not run is a failure, never a pass.
  console.error(`✗ The secret scan could not read the changes (${(e.stderr || e.message || '').toString().trim().split('\n')[0]}). That is a failure, not a pass.`);
  process.exit(1);
}

if (!hits.length) {
  console.log(`✓ Secret scan (${mode}${range ? ` ${range}` : ''}): no secret on an added line.`);
  process.exit(0);
}
console.error(`✗ Secret scan (${mode}${range ? ` ${range}` : ''}): ${hits.length} possible secret(s) on added lines. The matched text is not printed.`);
for (const h of hits) console.error(`    ${h.file}:${h.line}  ${h.label}`);
console.error('\n  A real secret: rotate it first (it is exposed once it is in a commit), then remove it from the change.');
console.error('  A deliberate fixture: put `secret-scan-ok` and the reason in a comment on that same line.');
process.exit(1);
