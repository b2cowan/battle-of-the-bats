/**
 * A WAY BACK BEFORE ANY PRODUCTION DATABASE CHANGE (Release process hardening, Stage 3, owner yes 2026-12-16).
 *
 * The safety net leans on the host's DAILY backups, kept 7 days, with minute-level recovery off (ruled A4, 2026-11-16,
 * re-confirmed 2026-11-22; a restore was rehearsed 2026-11-18: docs/agents/ops/BACKUPS_AND_RESTORE.md). So a "confirmed
 * restore point" is: the newest backup the host lists finished, and is recent enough to be worth having. A restore from
 * it loses everything every club did since it, and it never holds uploaded files: it is for lost or broken DATA, never
 * for bad code (docs/agents/ops/CLUB_SUPPORT_AND_ROLLBACK_RUNBOOK.md §3b).
 *
 * Pure functions, unit-tested in tests/unit/restore-point-core.test.ts. Callers: scripts/release-restore-point.mjs (writes
 * the record) and the release gate's `restore-point` step (reads it).
 */

/** A backup older than this is not a restore point worth the name: the nightly one is late or failing. */
export const MAX_BACKUP_AGE_HOURS = 26;

/**
 * The newest COMPLETED backup, and whether it is recent enough.
 * @param {{ status: string, inserted_at: string }[]} backups  the host's list (any order)
 * @param {number} nowMs
 */
export function pickRestorePoint(backups, nowMs) {
  const done = (backups ?? []).filter((b) => b.status === 'COMPLETED' && Number.isFinite(Date.parse(b.inserted_at)))
    .sort((a, b) => Date.parse(b.inserted_at) - Date.parse(a.inserted_at));
  const newest = done[0] ?? null;
  if (!newest) return { ok: false, backup: null, ageHours: null, kept: 0, detail: 'the host lists no finished backup' };
  const ageHours = (nowMs - Date.parse(newest.inserted_at)) / 3_600_000;
  const ok = ageHours <= MAX_BACKUP_AGE_HOURS;
  return {
    ok, backup: newest, ageHours, kept: done.length,
    detail: ok
      ? `backup of ${newest.inserted_at} finished (${ageHours.toFixed(1)} h old, ${done.length} kept)`
      : `the newest finished backup is ${ageHours.toFixed(1)} h old (${newest.inserted_at}): the nightly backup is late; do not change the production database until the host shows a fresh one`,
  };
}

const strip = (sql) => sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');

/**
 * Set aside the BODY of every function ($$ … $$ or $tag$ … $tag$): it is not run by the migration, so an INSERT or DROP
 * inside it is what the function does later, not what the migration does now. Found on the 2026-12-16 replay: 21 of 31
 * read "changes data" until the bodies were set aside. The function itself is still seen (CREATE FUNCTION sits outside
 * its body).
 *
 * ⚠ A `DO $$ … $$` block is the opposite: the migration RUNS it, there and then. 55 migrations use one, often to drop or
 * rewrite something only when it exists. Its body stays in (review 2026-12-17: a DROP COLUMN inside a DO block read
 * "Adds only" until this). A string it EXECUTEs is still text in the body, so it is read too.
 */
function setAsideFunctionBodies(s) {
  return s.replace(/\$([A-Za-z_]*)\$[\s\S]*?\$\1\$/g, (body, _tag, offset) =>
    (/\bdo(\s+language\s+\w+)?\s*$/i.test(s.slice(Math.max(0, offset - 40), offset)) ? ` ${body.slice(_tag.length + 2, -(_tag.length + 2))} ` : ' '));
}

const bare = (name) => name.replace(/"/g, '').replace(/^public\./i, '').toLowerCase();
const namesAfter = (outer, re) => new Set([...outer.matchAll(re)].map((m) => bare(m[m.length - 1])));

/** Each ALTER TABLE's clauses (`add column a …, alter column b …`), so a rule reads one clause, not its neighbours. */
function alterTableClauses(outer) {
  const out = [];
  for (const stmt of outer.split(';')) {
    const m = stmt.match(/\balter\s+table\s+(if\s+exists\s+)?(only\s+)?([\w."]+)\s+([\s\S]*)$/i);
    if (!m) continue;
    for (const text of m[4].split(/,\s*(?=(?:add|drop|alter|rename|validate|enable|disable|set|owner|inherit)\b)/i)) {
      out.push({ table: bare(m[3]), text });
    }
  }
  return out;
}

/**
 * Tightens: the old code may write what the database now refuses (review 2026-12-17). A column's type or NOT NULL; a new
 * CHECK, UNIQUE or EXCLUDE rule; a new required column with no default (the old code's inserts leave it out).
 * NOT tightening, because the old code never writes what it governs: a rule on a table this change creates, a rule on
 * a column this change adds, and a rule put back under the name this change drops (measured on the last 200
 * migrations: 155 of 182 new rules are that replacement, nearly always to allow one more value).
 */
function tightens(outer) {
  const created = namesAfter(outer, /\bcreate\s+table\s+(if\s+not\s+exists\s+)?([\w."]+)/gi);
  const droppedRules = namesAfter(outer, /\bdrop\s+constraint\s+(if\s+exists\s+)?([\w"]+)/gi);
  const addedColumns = namesAfter(outer, /\badd\s+column\s+(if\s+not\s+exists\s+)?([\w"]+)/gi);
  const newColumn = /^\s*add\s+(column\s+)?(?!(constraint|primary|foreign|unique|check|exclude)\b)(if\s+not\s+exists\s+)?[\w"]+\s/i;
  return alterTableClauses(outer).some(({ table, text }) => {
    if (created.has(table)) return false;
    if (/^\s*alter\s+(column\s+)?[\w"]+\s+(set\s+data\s+)?(type|set\s+not\s+null)\b/i.test(text)) return true;
    if (newColumn.test(text)) return /\bnot\s+null\b/i.test(text) && !/\b(default|generated)\b/i.test(text);
    const rule = text.match(/^\s*add\s+(constraint\s+([\w"]+)\s+)?(check|unique|exclude)\b([\s\S]*)$/i);
    if (!rule) return false;
    if (rule[2] && droppedRules.has(bare(rule[2]))) return false;
    const words = new Set((rule[4].match(/[A-Za-z_][\w]*/g) ?? []).map((w) => w.toLowerCase()));
    return ![...addedColumns].some((c) => words.has(c));
  });
}

/**
 * What one migration means for the way back. Most changes only ADD, and the previous code runs on top of them; a few
 * cannot be undone by putting the old code back. Ordered: the first matching rule that blocks a code undo wins.
 * @returns {{ kinds: string[], codeUndoSafe: boolean, wayBack: string }}
 */
export function classifyMigration(sqlText) {
  const outer = setAsideFunctionBodies(strip(sqlText ?? ''));
  const has = (re) => re.test(outer);
  const kinds = [];
  if (has(/\bdrop\s+column\b/i) || has(/\bdrop\s+(table|view|materialized\s+view|type|schema|sequence)\b/i)) {
    kinds.push('drops a column or table');
  }
  if (has(/\balter\s+(table|view|materialized\s+view|type|sequence)\b[^;]*\brename\b/i)) kinds.push('renames');
  // A data write: INSERT, UPDATE [ONLY] t [[AS] x] SET, DELETE, TRUNCATE, MERGE (review 2026-12-17: the last four forms
  // read "other").
  if (has(/\b(insert\s+into|delete\s+from|merge\s+into)\b/i)
    || has(/\bupdate\s+(only\s+)?[\w."]+(\s+(as\s+)?[\w"]+)?\s+set\b/i)
    || has(/\btruncate\s+(table\s+)?(only\s+)?[\w."]+/i)) kinds.push('changes data');
  if (has(/\b(create\s+(or\s+replace\s+)?|drop\s+|alter\s+)function\b/i)) kinds.push('changes a function');
  if (has(/\b(create|drop|alter)\s+policy\b/i) || has(/\b(enable|disable)\s+row\s+level\s+security\b/i)) kinds.push('changes an access rule');
  if (has(/\bcron\.(schedule|unschedule|alter_job)\b/i)) kinds.push('changes a schedule');
  if (tightens(outer)) kinds.push('tightens a column');
  if (has(/\bcreate\s+table\b|\badd\s+column\b|\bcreate\s+(unique\s+)?index\b/i)) kinds.push('adds');
  if (!kinds.length) kinds.push('other');

  const blocks = kinds.some((k) => ['drops a column or table', 'renames', 'tightens a column'].includes(k));
  let wayBack;
  if (blocks) {
    wayBack = 'Putting the old code back will NOT help if the old code reads what this removes or renames, or writes what '
      + 'this now refuses: fix forward (a new migration or a hotfix). Data lost with it: restore the backup to a NEW '
      + 'project and copy the rows back.';
  } else if (kinds.includes('changes data')) {
    wayBack = 'Old code runs on it, but undoing the code leaves the data as changed. To put rows back: restore the backup to '
      + 'a NEW project, read them there, copy them back with a reviewed script (runbook §3b).';
  } else if (kinds.includes('changes a function') || kinds.includes('changes an access rule') || kinds.includes('changes a schedule')) {
    wayBack = 'Old code usually runs on it. If the old code calls this function, relies on this rule or this schedule as it '
      + 'was, re-apply the previous definition from the migration that last made it (a new migration).';
  } else {
    wayBack = 'Adds only: the previous code keeps running on it. Nothing to undo in the database.';
  }
  return { kinds, codeUndoSafe: !blocks, wayBack };
}

/**
 * The release gate's verdict on the restore-point record (Stage 3). No production database change in the release: no
 * record needed. Otherwise the record must exist, name a finished backup that was recent when confirmed, and cover
 * every migration the release adds (a record from before a migration was added does not cover it).
 * @param {{ record: object|null, migrations: string[], nowMs: number }} i
 */
export function evaluateRestorePoint({ record, migrations, nowMs }) {
  if (!migrations.length) return { ok: true, detail: 'no production database change in this release: no restore point needed' };
  if (!record) return { ok: false, detail: `${migrations.length} database change(s) in this release and no restore point recorded: run npm run release:restore-point BEFORE the first production database change` };
  if (!record.restorePoint?.ok) return { ok: false, detail: `the recorded restore point is not confirmed: ${record.restorePoint?.detail ?? 'unreadable record'}` };
  const covered = new Set((record.migrations ?? []).map((m) => m.file));
  const missing = migrations.filter((f) => !covered.has(f));
  if (missing.length) return { ok: false, detail: `the way back does not cover ${missing.length} change(s) (${missing.slice(0, 3).join(', ')}${missing.length > 3 ? ', …' : ''}): run npm run release:restore-point again` };
  const ageDays = (nowMs - Date.parse(record.generated)) / 86_400_000;
  if (!(ageDays <= 2)) return { ok: false, detail: `the restore point was recorded ${Number.isFinite(ageDays) ? ageDays.toFixed(1) : '?'} days ago: confirm a fresh one` };
  const blocked = (record.migrations ?? []).filter((m) => !m.codeUndoSafe).length;
  return { ok: true, detail: `backup of ${record.restorePoint.backup.inserted_at} confirmed; way back written for ${migrations.length} change(s)${blocked ? `, ${blocked} that a code undo cannot reverse` : ''}` };
}
