import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { writeOrReport } from './observability/report-unwritten';
import { fetchAll } from './supabase-paging';
import { likeEscape } from './utils';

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
  // ONE paged read (/simplify 2026-12-15: it was five passes over an unindexed table): rows copying the address under any
  // census key, plus, with an id, the rows about or by the person (/legal 2026-12-15: an address they had BEFORE this one
  // stays on rows naming them by id). Quoted, the escaped address matches only text equal to it (proved on dev).
  const pattern = `"${likeEscape(address)}"`;
  const filters = HISTORY_ADDRESS_KEYS.map(key => `payload->>${key}.ilike.${pattern}`);
  if (userId) filters.push(`target_id.eq.${userId}`, `actor_id.eq.${userId}`);
  type Row = { id: string; payload: Record<string, unknown> | null; target_id: string | null; actor_id: string | null };
  let rows: Row[];
  try {
    rows = await fetchAll<Row>((from, to) => supabaseAdmin.from('org_audit_log').select('id, payload, target_id, actor_id')
      .or(filters.join(',')).order('id').range(from, to));
  } catch (e) {
    throw new Error(`Couldn’t read the club history rows that copy the address: ${(e as { message?: string })?.message ?? e}`);
  }
  // Which keys each row loses. By id the key follows the census: a row ABOUT them (target) copied it as `email`; a row BY
  // them (actor) as `actor` or `actorEmail`. Never `email` on a row they acted on: that is the person they invited.
  const byId = [['target_id', ['email']], ['actor_id', ['actor', 'actorEmail']]] as const;
  let changed = 0;
  for (const r of rows) {
    const payload = r.payload ?? {};
    const keys = new Set<string>(HISTORY_ADDRESS_KEYS.filter(k => String(payload[k] ?? '').trim().toLowerCase() === address));
    if (userId) {
      for (const [column, idKeys] of byId) {
        if (r[column] !== userId) continue;
        for (const key of idKeys) if (typeof payload[key] === 'string' && (payload[key] as string).includes('@')) keys.add(key);
      }
    }
    if (keys.size === 0) continue;
    const rest = { ...payload };
    for (const key of keys) delete rest[key];
    const { error: upError } = await supabaseAdmin.from('org_audit_log').update({ payload: rest }).eq('id', r.id);
    if (upError) throw new Error(`Couldn’t clear the address from a club history row: ${upError.message}`);
    changed++;
  }
  return changed;
}
