/**
 * The "apply after the deploy" verdict for the manual prod steps check (Release process hardening, Stage 3, owner yes
 * 2026-12-16). Pure, so the rule is unit-tested without git or a manifest (tests/unit/manual-steps-core.test.ts).
 *
 * Some schema-invisible migrations must travel WITH their code and must not be applied early: migration 273 rescheduled
 * a nightly job, and applying it before its code was live would have broken the surface that job served. Until Stage 3
 * that class could only be recorded as `held` (which hides that it is owed) or `pending` (which blocks the promote that
 * ships its own code, so it needed an override). `after-deploy` is its own status:
 *
 *   - NEW IN THIS RELEASE (the migration file is in no successful release yet): passes the release gate and is listed
 *     under "apply after the deploy". The release applies it in Phase 2b, after the production build succeeds, and
 *     marks it `applied`.
 *   - IN AN EARLIER SUCCESSFUL RELEASE (its file is in the newest `release/*` tag): it is overdue, and it fails the gate.
 *     An after-deploy step that outlives its release is exactly the miss this check exists to stop.
 *   - No release tag readable: "cannot verify", which fails the gate (never a pass).
 *
 * ⚠ "Shipped" is the RELEASE TAG, not origin/master (review 2026-12-17). The tag is made only after the production build
 * SUCCEEDED (release.md, post-release step 0); origin/master moves at the push, before the build. Judged by
 * origin/master, a failed production build followed by a re-run of the gate read the step "overdue: apply it now",
 * which is the early apply the status exists to prevent.
 *
 * @param {{ file: string }[]} rows   entries whose status is `after-deploy`
 * @param {(file: string) => boolean | null} onProduction  true = the file is in the newest release tag; null = cannot tell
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

/**
 * Why a migration may NOT be `after-deploy`, or null when it may (review 2026-12-17). An access-rule change cannot
 * wait: the release gate's `access-rules` step reads production's rules BEFORE the deploy and holds them to the release's
 * accepted list, so a rule change left for after the deploy fails the gate that ships it. It goes `pending` and is
 * applied before the final push, like any other change.
 * @param {string[]} ops  the migration's schema-invisible operations, as the manual-steps check reads them
 */
export function afterDeployRefusal(ops) {
  if (ops.includes('policy')) {
    return 'it changes an access rule, and the release gate reads production\'s access rules BEFORE the deploy: mark it "pending" and apply it before the final push';
  }
  return null;
}
