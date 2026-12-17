/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE AUDIT LOG'S REASON COLUMN (Support console Stage 3, owner Q6 2026-10-26; migration 380).
 *
 * R4: every change records who and why, with the reason in its own column. Q6 ruled the reason REQUIRED on every staff
 * change to a customer's club, person, plan, money or retention (and on refunds); the product's own jobs pass none, and
 * so do the console's own work tools (notes, pitch decks, campaigns, triage status, lead edits, staff roles until
 * Stage 8) — the owner's call at the Stage 3 gate, 2026-10-26.
 *
 *   1. Every `writePlatformAuditLog` / `writePlatformAuditLogStrict` call passes its reason as the options argument
 *      (`{ reason }`), unless its file — or, in a mixed file, its action — is on NO_REASON below, with why.
 *      A NEW writer that is not on the list and passes no reason fails here: classify it.
 *   2. No call carries the reason inside the value any more (the column is the one home).
 *   3. The readers read the column (and fall back to the value only for a row written between the migration and the
 *      code reaching production).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode, filesUnder } from './_source-code.ts';
import { reasonOfRow, whyFields } from '../../lib/platform-story-view.ts';

/** Files whose every audit write is a product job or a console work tool: no reason is asked for. */
const NO_REASON_FILES: Record<string, string> = {
  'app/api/platform-admin/renewals/export/route.ts': 'console work tool: the Renewals export (Plans & pricing Stage 2 Part 4) records who, which list and how many rows, written before the file; it changes nothing',
  'app/api/platform-admin/feedback/[id]/reply/route.ts': 'console work tool: a reply to feedback asks no reason (owner Q5, Stage 5); the reply row keeps its words and who sent it',
  'app/api/platform-admin/club-domains-tick/route.ts': 'product job (scheduler tick)',
  'app/api/platform-admin/policy-notice/route.ts': 'product job on the owner’s press (Club Website Stage 3 Session 3A2): the policy notice email to every account holder; it changes no customer’s club, person, plan or money, and the entry records which notice and the counts',
  'app/api/platform-admin/dues-reminders/route.ts': 'product job (scheduler sweep)',
  'app/api/platform-admin/club-form-files-sweep/route.ts': 'product job (scheduler sweep: Board Ready Stage 4 Part 2, family files that never joined a sign-up, deleted within a day)',
  'app/api/platform-admin/people-reminders/route.ts': 'product job (scheduler sweep: Board Ready Stage 3 Session 3, People document reminders, counts only)',
  'app/api/platform-admin/opening-emails/route.ts': 'product job (scheduler tick: Club Website Stage 9B, "Email me when it opens" sends and clocks, counts only)',
  'app/api/platform-admin/people-retention/route.ts':'product job (scheduler sweep: Board Ready Stage 3 Session 4, People saved files deleted by the club\'s file clock, counts only)',
  'app/api/platform-admin/club-photos-sweep/route.ts': 'product job (scheduler sweep: Club Website Stage 3 Session 3F, the club photo clear-out: photos past their clock, old send refusals, the file queue, stray files)',
  'app/api/platform-admin/insights-digest/route.ts': 'product job (scheduler sweep)',
  'app/api/platform-admin/schedule-change-notices/route.ts': 'product job (scheduler sweep)',
  'app/api/platform-admin/stripe-fees-daily/route.ts': 'product job (scheduler sweep: 12d-1 Part 4, the online-payments daily job)',
  'app/api/platform-admin/portal-free-time-daily/route.ts': 'product job (scheduler sweep: Stage 4b, the free-time reminder emails)',
  'app/api/platform-admin/billing-drift-daily/route.ts': 'product job (scheduler sweep: Plans & pricing Stage 0 Part 11, the read-only daily comparison with Stripe)',
  'app/api/platform-admin/invitation-sweep-nightly/route.ts': 'product job (scheduler tick: Board Ready trust close-out 13 P2c, removes club invitations 30 days after they ran out; the tick row carries the report)',
  'app/api/platform-admin/account-closures-nightly/route.ts': 'product job (scheduler tick: Close my account Stage 6, the day-14 wipe of closed accounts; the tick row carries the report)',
  'app/api/platform-admin/two-step-resets-hourly/route.ts':'product job (scheduler tick: Board Ready two-step Part 3, the waiting support resets; each run row carries its request’s reason)',
  'app/api/platform-admin/orgs/[id]/online-payments/player/route.ts': 'a logged READ, not a decision: opening a disputed payment’s child or team (Club Tier 12d-2, words §6.1 `pa.player.logged`); the opening is the record',
  'app/api/platform-admin/metrics/snapshot/route.ts': 'product job (a person presses run)',
  'app/api/platform-admin/observability/sweep/route.ts': 'product job (a person presses run)',
  'lib/team-workspace-provisioning.ts': 'product job (checkout / webhook; the actor is the customer)',
  'app/api/platform-admin/company-users/route.ts': 'staff roles: a reason arrives when Stage 8 draws Staff',
  'app/api/platform-admin/company-users/[id]/route.ts': 'staff roles: a reason arrives when Stage 8 draws Staff',
  'app/api/platform-admin/early-access/[leadId]/route.ts': 'work tool: a lead edit is the record itself',
  'lib/lead-writes.ts': 'work tool: a lead’s link, offer, notes, Copy emails and export (Stage 7; a lead is not yet a customer, owner Q6)',
  'app/api/platform-admin/feedback/[id]/escalate/route.ts': 'work tool: triage status',
  'app/api/platform-admin/feedback/[id]/status/route.ts': 'work tool: triage status',
  'app/api/platform-admin/observability/[groupId]/status/route.ts': 'work tool: triage status',
  'app/api/platform-admin/orgs/[id]/notes/route.ts': 'work tool: a note is its own reason',
  'app/api/platform-admin/orgs/[id]/notes/[noteId]/route.ts': 'work tool: a note is its own reason',
  'app/api/platform-admin/users/[id]/notes/route.ts': 'work tool: a note is its own reason',
  'app/api/platform-admin/users/[id]/notes/[noteId]/route.ts': 'work tool: a note is its own reason',
  'app/api/platform-admin/pitch-deck-studio/deck/route.ts': 'work tool: a pitch deck',
  'app/api/platform-admin/pitch-deck-studio/pull/route.ts': 'work tool: a pitch deck',
  'app/api/platform-admin/product-catalog/campaigns/route.ts': 'work tool: a campaign',
  'lib/platform-sign-in-again.ts': 'a staff member proving their own password (Stage 0 Part 10: "Signed in again", each wrong try); no customer is changed, and the change it unlocks carries its own reason',
  'lib/staff-change-alert.ts': '"Owner email: not sent" (Stage 0 Part 10, Ask 9): a row beside a change that already carries its reason, naming it',
};
/** Single actions in a file that otherwise passes a reason. */
const NO_REASON_ACTIONS: Record<string, string> = {
  create_catalog_change_request: 'work tool: the request IS the proposal (its approval carries the change note)',
  update_catalog_change_request_status: 'work tool: triage status of a request',
  // Board Ready two-step, Part 3: not staff decisions. The PERSON confirmed the reset support asked for (the request row
  // carries support's reason); a sign-in with a real code cancelled it (the product's own rule).
  two_step_reset_confirmed: 'the person’s own press on the confirmation link; support’s reason is on the request row',
  two_step_reset_cancelled: 'the product cancelled it: the person signed in with a real code (a staff cancel carries its reason)',
  // lib/billing-retention.ts, through the writer since Board Ready leftover call 17 (2026-11-19).
  process_billing_retention_expiry: 'product job (a person presses run: Retention › Process); on lib/platform-audit-reason.ts NO_REASON',
};

/** Every writer call: the file, its text from the opening paren to the matching close. */
function writerCalls(): Array<{ file: string; call: string }> {
  const out: Array<{ file: string; call: string }> = [];
  for (const file of [...filesUnder('app', '.ts'), ...filesUnder('lib', '.ts')]) {
    if (file === 'lib/platform-audit.ts') continue;
    const code = readCode(file);
    // Stage 0 Part 9: a money change's row written first (`writeAuditBeforeChange`) is held to the same reason rule.
    for (const m of code.matchAll(/(?:writePlatformAuditLog(?:Strict)?|writeAuditBeforeChange)\(/g)) {
      let depth = 0;
      let i = m.index! + m[0].length - 1;
      for (; i < code.length; i++) {
        if (code[i] === '(') depth++;
        else if (code[i] === ')' && --depth === 0) break;
      }
      out.push({ file, call: code.slice(m.index!, i + 1) });
    }
  }
  return out;
}

const PASSES_REASON = /\{\s*reason\s*(?:[:},])/;

describe('1 · every staff audit write passes its reason in the column', () => {
  const calls = writerCalls();

  it('finds the writers (the scan works)', () => {
    assert.ok(calls.length >= 60, `expected 60+ writer calls, found ${calls.length}`);
  });

  for (const { file, call } of calls) {
    const action = /^[^,]+,[^,]+,\s*'([a-z_]+)'/.exec(call.slice(call.indexOf('(') + 1))?.[1] ?? null;
    if (NO_REASON_FILES[file] || (action && NO_REASON_ACTIONS[action])) continue;
    it(`${file} · ${action ?? 'computed action'}`, () => {
      assert.match(call, PASSES_REASON,
        `${file}: an audit write without { reason } — a staff change to a customer's club, person, plan, money or retention `
        + 'needs one (owner Q6). If it is a product job or a console work tool, add it to NO_REASON_FILES/NO_REASON_ACTIONS with why.');
    });
  }

  it('the lists name only files that still write the log', () => {
    const files = new Set(calls.map(c => c.file));
    for (const f of Object.keys(NO_REASON_FILES)) assert.ok(files.has(f), `${f} no longer writes the audit log: drop it from the list`);
  });
});

describe('2 · the reason lives only in the column', () => {
  it('no writer puts a `reason` key inside the value', () => {
    for (const { file, call } of writerCalls()) {
      // The options argument is the call's last `{ reason … }`; any other `reason` key or shorthand is inside a value.
      const withoutOptions = call.replace(/,\s*\{\s*reason\s*(?::[^}]*)?\}\s*,?\s*\)$/, ')');
      assert.doesNotMatch(withoutOptions, /[{,]\s*reason\s*[:,}]/, `${file}: the reason is inside the value again`);
    }
  });
});

describe('3 · the readers read the column', () => {
  it('a row with the column reads it; an older row reads its copy in the value; neither reads "Not recorded" for staff', () => {
    assert.equal(reasonOfRow({ reason: 'Moved early', new_value: { reason: 'old' } }), 'Moved early');
    assert.equal(reasonOfRow({ reason: null, new_value: { reason: 'Written before the code shipped' } }), 'Written before the code shipped');
    assert.deepEqual(whyFields({ reason: null, new_value: null }, true), { why: null, whyNotRecorded: true });
    assert.deepEqual(whyFields({ reason: '  ', new_value: null }, false), { why: null });
  });

  it('the Stories and the audit screen select the column', () => {
    for (const f of ['lib/platform-story.ts', 'app/platform-admin/audit/page.tsx', 'app/api/platform-admin/audit/export/route.ts']) {
      const code = readCode(f);
      const selects = [...code.matchAll(/from\('platform_audit_log'\)\s*\.select\(\s*['`]([^'`]*)['`]/g)].map(m => m[1]);
      assert.ok(selects.some(s => s.includes('new_value')), `${f}: the scan found no audit read (has the query moved?)`);
      for (const s of selects) {
        if (s.includes('new_value')) assert.ok(/\breason\b/.test(s), `${f}: selects the audit row without its reason column`);
      }
    }
  });
});
