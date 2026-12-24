/**
 * check-org-time-zone.mjs — A CONVERTED SURFACE NEVER READS TORONTO BY ACCIDENT (Club time zone plan, Stage 1).
 *
 * Every file listed in scripts/.org-time-zone-converted.json has been moved to the club's own clock; this fails when one of
 * them calls a lib/timezone.ts helper without a zone (it would read Eastern for a Vancouver club). Listing a file is the
 * decision point: a stage converts a group of files, lists them here in the same change, and from then on the check holds
 * them. Files not listed are not checked (they read Eastern, as they always have, until their stage).
 *
 *   node scripts/check-org-time-zone.mjs            CHECK (default): listed files must have no zone-less call
 *   node scripts/check-org-time-zone.mjs --report   count zone-less calls per area, for planning the next stage
 *
 * An intentional Toronto call (a platform operator clock) says so in place: `tz-default: <reason>` in a comment on the call's line.
 * The finder is scripts/lib/org-time-zone-core.mjs; it reads each file with the TypeScript parser (so a quote inside a regex or
 * page text cannot blind it), and also flags a helper passed along by reference. Reads files only; no network, no database.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import { zoneLessCalls } from './lib/org-time-zone-core.mjs';

const ROOT = process.cwd();
const REGISTRY = 'scripts/.org-time-zone-converted.json';
const ROOTS = ['lib', 'app', 'components'];
const report = process.argv.includes('--report');

function walk(dir, out) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.next' || e.name.startsWith('.')) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name)) out.push(p);
  }
}

if (report) {
  const files = [];
  for (const base of ROOTS) if (existsSync(join(ROOT, base))) walk(join(ROOT, base), files);
  const byArea = new Map();
  let total = 0;
  for (const f of files) {
    const rel = f.slice(ROOT.length + 1).split(sep).join('/');
    if (rel === 'lib/timezone.ts') continue;
    const n = zoneLessCalls(readFileSync(f, 'utf8'), f).length;
    if (!n) continue;
    total += n;
    const area = rel.split('/').slice(0, rel.startsWith('app/') ? 3 : 2).join('/');
    byArea.set(area, (byArea.get(area) ?? 0) + n);
  }
  for (const [area, n] of [...byArea].sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(5), area);
  console.log(`${String(total).padStart(5)} zone-less call(s) in total (informational; only listed files are held).`);
  process.exit(0);
}

const listed = existsSync(join(ROOT, REGISTRY)) ? (JSON.parse(readFileSync(join(ROOT, REGISTRY), 'utf8')).files ?? []) : [];
const problems = [];
for (const rel of listed) {
  const abs = join(ROOT, rel);
  if (!existsSync(abs)) { problems.push(`${rel}: listed as converted but the file is gone (remove it from ${REGISTRY})`); continue; }
  for (const c of zoneLessCalls(readFileSync(abs, 'utf8'), abs)) problems.push(`${rel}:${c.line}  ${c.name}${c.why === 'reference' ? ' (passed along without a zone)' : '() has no zone'} — ${c.text}`);
}
if (problems.length) {
  console.error('✖ A converted surface calls a time helper without the club’s zone (it would read Eastern for every club):');
  for (const p of problems) console.error('    ' + p);
  console.error('  Pass orgTimeZone(org) (server) or useOrgTimeZone() (client); an intentional Toronto call says `tz-default: <reason>`.');
  process.exit(1);
}
console.log(`✓ Club time zone: ${listed.length} converted file(s), no zone-less time helper call.`);
