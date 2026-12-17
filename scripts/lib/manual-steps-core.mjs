/**
 * The "apply after the deploy" verdict for the manual prod steps check (Release process hardening, Stage 3, owner yes
 * 2026-12-16). Pure, so the rule is unit-tested without git or a manifest (tests/unit/manual-steps-core.test.ts).
 *
 * Some schema-invisible migrations must travel WITH their code and must not be applied early: migration 273 rescheduled
 * a nightly job, and applying it before its code was live would have broken the surface that job served. Until Stage 3
 * that class could only be recorded as `held` (which hides that it is owed) or `pending` (which blocks the promote that
 * ships its own code, so it needed an override). `after-deploy` is its own status:
 *
 *   - NEW IN THIS RELEASE (the migration file is not yet on production's branch): passes the release gate and is listed
 *     under "apply after the deploy". The release applies it in Phase 2b, after the production build succeeds, and
 *     marks it `applied`.
 *   - ALREADY ON PRODUCTION'S BRANCH (its code shipped in an EARLIER release): it is overdue, and it fails the gate. An
 *     after-deploy step that outlives its release is exactly the miss this check exists to stop.
 *   - Production's branch unreadable: "cannot verify", which fails the gate (never a pass).
 *
 * @param {{ file: string }[]} rows   entries whose status is `after-deploy`
 * @param {(file: string) => boolean | null} onProduction  true = the file is on origin/master; null = cannot tell
 * @returns {{ thisRelease: object[], overdue: object[], unknown: object[] }}
 */
export function judgeAfterDeploy(rows, onProduction) {
  const thisRelease = [];
  const overdue = [];
  const unknown = [];
  for (const row of rows) {
    const shipped = onProduction(row.file);
    if (shipped === null) unknown.push(row);
    else if (shipped) overdue.push(row);
    else thisRelease.push(row);
  }
  return { thisRelease, overdue, unknown };
}

export const VALID_STATUSES = ['applied', 'pending', 'held', 'unverified', 'after-deploy'];
