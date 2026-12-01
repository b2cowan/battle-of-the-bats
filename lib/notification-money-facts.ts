import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { canMoveClubMoney } from './member-access';
import { factsHaveMoney, metaWithoutMoney } from './notification-facts';
import { effectiveOrgFactsById } from './entitlement-grants';
import type { OrgRole } from './types';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A CLUB'S MONEY IN AN OPENED NOTICE IS CHECKED AGAIN WHEN IT IS READ (Club schedules Stage 5, Session 5D; /legal on the
 * Stage 5 drawing: amounts and due dates only to people with the club's money access, "checked again when a notice is
 * opened").
 *
 * A notice is stored, so who it was SENT to is the first check (each sender picks its people). This is the second: a fact
 * row marked `money` is dropped from the notice for a reader who can no longer move that club's money (`canMoveClubMoney`,
 * today, at this read) — an Accounting program taken away, a member removed. Fails closed: a read that fails drops every
 * such row. A notice left with no rows keeps its paragraph (the body), as one sent before facts existed does.
 *
 * ⚠ Only the opened rows: a notice's title and body are said when it is sent, so a sender never puts the figure there for
 * anyone it may not reach (the money people's own notice keeps its amount in a `money` fact row, never in its title).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

type Row = { org_id: string | null; metadata: unknown };

/** The orgs whose money this reader may move now (a failed read: none). */
async function moneyOrgs(userId: string, orgIds: readonly string[]): Promise<Set<string>> {
  try {
    const [members, orgOf] = await Promise.all([
      supabaseAdmin.from('organization_members').select('organization_id, role, capabilities')
        .eq('user_id', userId).eq('status', 'active').in('organization_id', [...orgIds]),
      // The plan through the one door (a club's free time counts, as every access decision reads it).
      effectiveOrgFactsById([...orgIds]),
    ]);
    if (members.error) throw members.error;
    const out = new Set<string>();
    for (const m of members.data ?? []) {
      const org = orgOf.get(m.organization_id as string);
      if (!org) continue;
      if (canMoveClubMoney({ role: m.role as OrgRole, capabilities: (m.capabilities as Record<string, boolean> | null) ?? null }, org)) out.add(m.organization_id as string);
    }
    return out;
  } catch (e) {
    console.error('[notification-money-facts] the reader\'s money access could not be read; money rows are left out:', e);
    return new Set();
  }
}

/** The rows as this reader may see them: each club's money rows only where the reader can move that club's money. */
export async function withoutMoneyFacts<T extends Row>(rows: readonly T[], userId: string): Promise<T[]> {
  const holding = rows.filter(r => factsHaveMoney(r.metadata));
  if (!holding.length) return [...rows];
  const orgIds = [...new Set(holding.map(r => r.org_id).filter((x): x is string => !!x))];
  const allowed = orgIds.length ? await moneyOrgs(userId, orgIds) : new Set<string>();
  return rows.map(r => (!factsHaveMoney(r.metadata) || (r.org_id && allowed.has(r.org_id))
    ? r
    : { ...r, metadata: metaWithoutMoney((r.metadata ?? {}) as Record<string, unknown>) }));
}
