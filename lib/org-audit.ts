import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { writeOrReport } from './observability/report-unwritten';

/**
 * ONE ROW IN AN ORGANIZATION'S AUDIT LOG (`org_audit_log`) — awaited, and never thrown.
 *
 * ⚠ AWAIT IT. A Supabase query builder sends nothing until something calls its `.then()`, which is
 * what `await` does. The member routes wrote `void supabaseAdmin.from('org_audit_log').insert(…)`,
 * which built the request and threw it away: from the day those routes were written until
 * 2026-10-08, no invite, removal, role change, access change, suspension or Rep Teams group change
 * reached any organization's log, and Members › Audit log never showed one. Even a request that has
 * started can be dropped when the server freezes the worker after the response, so a fire-and-forget
 * write is not a log. (`tests/unit/no-unsent-db-writes.test.ts` refuses the `void …from(` shape.)
 *
 * A failed write is swallowed: the change it records has already happened, and a log row must never
 * turn a successful change into an error for the person who made it. It opens an issue instead
 * (`writeOrReport`, which keeps the payload out: it holds emails and access maps). Every product
 * writer of this table goes through here (`tests/unit/org-audit-failure-reported.test.ts`).
 */
export async function writeOrgAudit(
  orgId: string,
  actorId: string | null,
  targetId: string | null,
  action: string,
  payload: Record<string, unknown>,
): Promise<void> {
  await writeOrReport('org_audit_log', action, orgId, () => supabaseAdmin.from('org_audit_log').insert({
    org_id: orgId,
    actor_id: actorId,
    target_id: targetId,
    action,
    payload,
  }));
}

/**
 * ONE ROW THAT MUST BE WRITTEN BEFORE WHAT IT RECORDS (Board Ready Stage 4 Part 3, owner call 3, 2026-11-20, on /legal's
 * recommendation F2): opening a family's file and the export that carries health answers say "each opening is recorded in
 * the audit log", so the record comes first and nothing goes out when it can't be written. True when written; a failure is
 * reported the same way (`writeOrReport`), and the caller refuses.
 */
export async function writeOrgAuditFirst(
  orgId: string,
  actorId: string | null,
  targetId: string | null,
  action: string,
  payload: Record<string, unknown>,
): Promise<boolean> {
  return writeOrReport('org_audit_log', action, orgId, () => supabaseAdmin.from('org_audit_log').insert({
    org_id: orgId,
    actor_id: actorId,
    target_id: targetId,
    action,
    payload,
  }));
}

/**
 * The club history keys that copy a person's address (Close my account Stage 6, S6-2, the /legal MUST; the dev census of
 * 2026-12-15): `email` (member_invited, member_removed), `actor` (plan_moved_up, plan_move_scheduled, plan_move_cancelled)
 * and `actorEmail` (team_moved_into_club, team_org_ownership_transfer_completed). Other history copies no address. A new
 * writer that copies one adds its key here (tests/unit/account-close-stage6.test.ts holds the list against the writers).
 */
export const HISTORY_ADDRESS_KEYS = ['email', 'actor', 'actorEmail'] as const;

/**
 * THE DAY-14 WIPE CLEARS A CLOSED PERSON'S ADDRESS FROM EVERY CLUB'S HISTORY (Close my account Stage 6, S6-2, ruled
 * 2026-12-15): the policy promises a closed person stays as a name, with no address. Found by the address itself, whichever
 * person or SQL function wrote the row (an inviter's id, or none), then checked exactly: LIKE's wildcards in the address are
 * escaped, and only a value equal to it (any letter case) loses its key. The rest of the row stays; the club's history then
 * shows the kept name. Unlike a log write, a failure THROWS: the wipe stops and the next night resumes it.
 */
export async function clearAddressFromOrgHistory(email: string, userId: string | null = null): Promise<number> {
  const address = email.trim().toLowerCase();
  if (!address) return 0;
  const pattern = address.replace(/[\\%_]/g, c => `\\${c}`);
  // Every row to change, gathered FIRST (paged by id, so near-matches can never hide a true one), then changed.
  const changes = new Map<string, { payload: Record<string, unknown>; keys: Set<string> }>();
  const note = (r: { id: string; payload: unknown }, key: string) => {
    const c = changes.get(r.id) ?? { payload: r.payload as Record<string, unknown>, keys: new Set<string>() };
    c.keys.add(key);
    changes.set(r.id, c);
  };
  const PAGE = 500;
  for (const key of HISTORY_ADDRESS_KEYS) {
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabaseAdmin.from('org_audit_log').select('id, payload')
        .ilike(`payload->>${key}`, pattern).order('id').range(from, from + PAGE - 1);
      if (error) throw new Error(`Couldn’t read the club history rows that copy the address: ${error.message}`);
      for (const r of data ?? []) {
        if (String((r.payload as Record<string, unknown> | null)?.[key] ?? '').trim().toLowerCase() === address) note(r, key);
      }
      if ((data ?? []).length < PAGE) break;
    }
  }
  // By who the row is about too (/legal 2026-12-15): an address the person had BEFORE this one stays on rows naming them by
  // id. The key follows the census: a row ABOUT them (target) copied it as `email`; a row BY them (actor) as `actor` or
  // `actorEmail`. Never `email` on a row they acted on: that is the person they invited.
  if (userId) {
    for (const [column, keys] of [['target_id', ['email']], ['actor_id', ['actor', 'actorEmail']]] as const) {
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabaseAdmin.from('org_audit_log').select('id, payload')
          .eq(column, userId).order('id').range(from, from + PAGE - 1);
        if (error) throw new Error(`Couldn’t read the club history rows about the person: ${error.message}`);
        for (const r of data ?? []) {
          const payload = (r.payload as Record<string, unknown> | null) ?? {};
          for (const key of keys) if (typeof payload[key] === 'string' && (payload[key] as string).includes('@')) note(r, key);
        }
        if ((data ?? []).length < PAGE) break;
      }
    }
  }
  for (const [id, c] of changes) {
    const rest = { ...c.payload };
    for (const key of c.keys) delete rest[key];
    const { error: upError } = await supabaseAdmin.from('org_audit_log').update({ payload: rest }).eq('id', id);
    if (upError) throw new Error(`Couldn’t clear the address from a club history row: ${upError.message}`);
  }
  return changes.size;
}
