/**
 * release-restore-point.mjs — `npm run release:restore-point` (Release process hardening, Stage 3, owner yes 2026-12-16).
 *
 * Run BEFORE the first production database change of a release (release.md, the release sheet item 4). It:
 *   1. asks the host for production's backup list (times and status only: no row is read) and confirms the newest
 *      finished backup is recent: that is the restore point;
 *   2. lists the migrations the release adds (origin/master..origin/dev) and writes, for each, what it means for the way
 *      back (most only add, and the old code runs on them; a dropped column cannot be undone by old code);
 *   3. names the code way back: the release production holds now (its release/* tag and commit);
 *   4. writes .probe/release-<date>/restore-point.json (the release gate's `restore-point` step reads it) and
 *      restore-point.md (pasted onto the release sheet and into the release record).
 *
 *   npm run release:restore-point                  the promote range (origin/master..origin/dev)
 *   npm run release:restore-point -- --from=<ref> --ref=<ref>   a TRIAL over another range: prints, writes nothing
 *
 * Exit 0 = restore point confirmed. Exit 1 = it is not (no finished backup, or the newest is late): do not change the
 * production database, and say so on the release sheet. Needs SUPABASE_ACCESS_TOKEN in .env.local.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyMigration, pickRestorePoint } from './lib/restore-point-core.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROD_REF = 'qcttcboqysynwcdyghil';
const refArg = process.argv.find((a) => a.startsWith('--ref='))?.slice(6);
const fromArg = process.argv.find((a) => a.startsWith('--from='))?.slice(7);
const ref = refArg ?? 'origin/dev';
/** A trial over another range prints only: it must never overwrite the record the release gate reads. */
const trial = Boolean(refArg || fromArg);

const git = (args) => {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${(r.stderr || '').trim().split('\n')[0]}`);
  return r.stdout;
};

/** Only the one setting this script needs: the whole file once put a bookkeeping AWS key in front of the CLI's profile. */
function loadEnvFile() {
  const f = path.join(ROOT, '.env.local');
  if (!existsSync(f)) return;
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const t = line.trim();
    const i = t.indexOf('=');
    const k = t.slice(0, i).trim();
    if (i > 0 && !t.startsWith('#') && k === 'SUPABASE_ACCESS_TOKEN' && !process.env[k]) process.env[k] = t.slice(i + 1).trim();
  }
}

async function main() {
  loadEnvFile();
  if (!process.env.SUPABASE_ACCESS_TOKEN) throw new Error('SUPABASE_ACCESS_TOKEN not set in .env.local');
  git(['fetch', 'origin', '--quiet']);
  const tip = git(['rev-parse', ref]).trim();
  const prodSha = git(['rev-parse', fromArg ?? 'origin/master']).trim();
  const prodTag = git(['tag', '--points-at', prodSha, '--list', 'release/*']).trim().split('\n').filter(Boolean).sort().pop() ?? null;

  // 1. The restore point: the host's backup list, times and status only.
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROD_REF}/database/backups`, {
    headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}` }, signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`the host answered ${res.status} for the backup list`);
  const list = await res.json();
  const restorePoint = pickRestorePoint(list.backups, Date.now());

  // 2. The migrations this release adds, and what each means for the way back.
  // --no-renames: a migration renumbered on the way (git would call it a rename) is still a change production lacks.
  const files = git(['diff', '--no-renames', '--diff-filter=A', '--name-only', `${prodSha}..${tip}`, '--', 'supabase/migrations/*.sql'])
    .split('\n').map((l) => l.trim()).filter(Boolean).sort();
  let manifest = {};
  try { manifest = JSON.parse(git(['show', `${tip}:supabase/migrations/MANUAL_PROD_STEPS.json`])).migrations ?? {}; } catch { /* none */ }
  const migrations = files.map((f) => {
    const file = path.basename(f);
    const c = classifyMigration(git(['show', `${tip}:${f}`]));
    const status = manifest[file]?.prod ?? null;
    return { file, ...c, when: status === 'after-deploy' ? 'after the deploy' : 'before the deploy', manualStatus: status };
  });

  const record = {
    generated: new Date().toISOString(),
    range: { from: prodSha, to: tip },
    restorePoint: { ...restorePoint, pitr: list.pitr_enabled === true },
    codeWayBack: {
      tag: prodTag, commit: prodSha,
      steps: [
        `Fastest, no code change: Amplify console → master → the build of ${prodSha.slice(0, 9)}${prodTag ? ` (${prodTag})` : ''} → "Redeploy this version".`,
        `Or in git: git revert --no-commit ${prodTag ?? prodSha.slice(0, 9)}..origin/master, one commit, push to master (release.md "/release undo", option A2).`,
      ],
    },
    migrations,
  };

  const L = [];
  L.push(`## Way back for this release (${new Date().toLocaleDateString('en-CA')})`);
  L.push('');
  L.push(`**Restore point:** ${restorePoint.ok ? '✓' : '✖'} ${restorePoint.detail}. Point-in-time recovery: ${record.restorePoint.pitr ? 'on' : 'off (as ruled)'}.`);
  L.push('A restore loses everything clubs did after that backup and holds no uploaded files: it is for lost data, never for bad code. Restore to a NEW project first (BACKUPS_AND_RESTORE.md).');
  L.push('');
  L.push(`**Code way back:** production holds ${prodTag ?? 'an untagged release'} (${prodSha.slice(0, 9)}).`);
  for (const s of record.codeWayBack.steps) L.push(`- ${s}`);
  L.push('');
  L.push(`**Database changes in this release:** ${migrations.length || 'none'}`);
  for (const m of migrations) L.push(`- \`${m.file}\` (${m.when}; ${m.kinds.join(', ')}): ${m.wayBack}`);
  const md = L.join('\n') + '\n';

  console.log(md);
  if (trial) {
    console.log('(A trial over another range: nothing written. The release record comes from a run with no --ref or --from.)');
  } else {
    const dir = path.join(ROOT, '.probe', `release-${new Date().toLocaleDateString('en-CA')}`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'restore-point.json'), JSON.stringify(record, null, 2) + '\n');
    writeFileSync(path.join(dir, 'restore-point.md'), md);
    console.log(`Record: ${path.relative(ROOT, path.join(dir, 'restore-point.json'))} (and restore-point.md beside it)`);
  }
  if (!restorePoint.ok) {
    console.log('✖ Restore point NOT confirmed: do not change the production database. Say so on the release sheet.');
    process.exit(1);
  }
  console.log(`✓ Restore point confirmed: ${restorePoint.detail}.`);
}

main().catch((e) => { console.log(`✖ Restore point: cannot verify — ${e.message}`); process.exit(1); });
