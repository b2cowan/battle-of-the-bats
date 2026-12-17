/**
 * ACCESS RULES STAY ON EVERY TABLE (Release process hardening, Stage 3, owner yes 2026-12-16).
 *
 * The database snapshots used to record only whether a table's access rules (row-level security) were switched on. That
 * cannot see a rule that was dropped, added or widened. Measured 2026-12-16, both databases: 373 tables, every one
 * switched on; 300 rules on 91 tables; 282 tables switched on with NO rule, which is deliberate: only the server reads
 * them, the tightest setting there is.
 *
 * So "a table lost its rule" is mostly a screen that breaks, not a leak. The owner ruled (2026-12-16, "All three") that
 * the check fails on all three directions:
 *   1. a table whose rules are switched OFF (anyone holding the public site key could read it all);
 *   2. a rule ADDED, REMOVED or CHANGED without being accepted on purpose (`scripts/.access-rules-accepted.json`);
 *   3. dev and production differing (carried by the parity check's drift items, and by 2: both are held to one list).
 *
 * Pure functions only; unit-tested in tests/unit/access-rules-core.test.ts. Callers: scripts/refresh-db-snapshots.mjs
 * (shape + drift), scripts/check-access-rules.mjs (the check), scripts/stack-health.mjs (the daily read).
 */

/** The SQL for the live read: every rule in the public schema, and every table's on/off state. Schema only, no rows. */
export const POLICIES_SQL = `
  SELECT tablename AS table_name, policyname AS policy_name, permissive, roles::text AS roles, cmd,
         qual AS using_expr, with_check AS check_expr
  FROM pg_policies
  WHERE schemaname = 'public'
  ORDER BY tablename, policyname`;

export const RLS_STATE_SQL = `
  SELECT c.relname AS table_name, CASE WHEN c.relrowsecurity THEN 'ENABLED' ELSE 'DISABLED' END AS detail
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
  ORDER BY 1`;

/** One stable shape per rule (the snapshot file and the accepted list both use it). */
export function shapePolicies(rows) {
  return (rows ?? []).map((r) => ({
    table_name: r.table_name,
    policy_name: r.policy_name,
    cmd: r.cmd,
    permissive: r.permissive,
    roles: r.roles,
    using_expr: r.using_expr ?? null,
    check_expr: r.check_expr ?? null,
  })).sort((a, b) => policyKey(a).localeCompare(policyKey(b)));
}

export const policyKey = (p) => `${p.table_name}.${p.policy_name}`;

/** What a rule DOES. A rule's name says nothing about what it admits (the same lesson as the FK and CHECK drift). */
export const policySig = (p) => [p.cmd, p.permissive, p.roles, p.using_expr ?? '', p.check_expr ?? ''].join(' | ');

/** Turn a shaped rule list into the accepted-list form: { "table.policy": { cmd, permissive, roles, using, check } }. */
export function toAccepted(policies) {
  const out = {};
  for (const p of shapePolicies(policies)) {
    out[policyKey(p)] = { cmd: p.cmd, permissive: p.permissive, roles: p.roles, using: p.using_expr, check: p.check_expr };
  }
  return out;
}

const fromAccepted = (key, a) => {
  const dot = key.indexOf('.');
  return { table_name: key.slice(0, dot), policy_name: key.slice(dot + 1), cmd: a.cmd, permissive: a.permissive,
    roles: a.roles, using_expr: a.using ?? null, check_expr: a.check ?? null };
};

/**
 * Compare one database's rules with the accepted list.
 * @returns {{ added: string[], removed: string[], changed: {key: string, was: string, now: string}[] }}
 */
export function diffPolicies(policies, accepted) {
  const live = new Map(shapePolicies(policies).map((p) => [policyKey(p), policySig(p)]));
  const want = new Map(Object.entries(accepted ?? {}).map(([k, a]) => [k, policySig(fromAccepted(k, a))]));
  const added = [...live.keys()].filter((k) => !want.has(k)).sort();
  const removed = [...want.keys()].filter((k) => !live.has(k)).sort();
  const changed = [...live.keys()].filter((k) => want.has(k) && want.get(k) !== live.get(k)).sort()
    .map((k) => ({ key: k, was: want.get(k), now: live.get(k) }));
  return { added, removed, changed };
}

/** Tables whose rules are switched off. `rlsRows` = [{ table_name, detail: 'ENABLED'|'DISABLED' }] (extra kinds ignored). */
export function tablesSwitchedOff(rlsRows) {
  return (rlsRows ?? []).filter((r) => (r.kind ?? 'RLS') === 'RLS' && r.detail === 'DISABLED').map((r) => r.table_name).sort();
}

/**
 * The verdict for one database. `held` = true when the accepted list is the yardstick for this database (dev when
 * authoring; production at the release gate and in the daily read). Rules off fails everywhere, always.
 * @returns {{ ok: boolean, unreadable?: boolean, off: string[], diff: ReturnType<typeof diffPolicies>|null, drift: number, lines: string[] }}
 */
export function judgeDatabase({ env, rlsRows, policies, accepted, held }) {
  // An empty answer is "cannot verify", never a pass (review 2026-12-17): a snapshot without the table list, or a query
  // that came back with nothing, would otherwise read "every table switched on". Production has 373 tables.
  const tables = (rlsRows ?? []).filter((r) => (r.kind ?? 'RLS') === 'RLS');
  if (!tables.length || !Array.isArray(policies)) {
    const what = !tables.length ? 'no tables' : 'no list of rules';
    return { ok: false, unreadable: true, off: [], diff: null, drift: 0, lines: [`${env}: cannot verify — the database answered with ${what}`] };
  }
  const off = tablesSwitchedOff(rlsRows);
  const diff = policies ? diffPolicies(policies, accepted) : null;
  const drift = diff ? diff.added.length + diff.removed.length + diff.changed.length : 0;
  const lines = [];
  for (const t of off) lines.push(`${env}: table "${t}" has its access rules SWITCHED OFF — anyone with the public site key can read it`);
  if (diff) {
    for (const k of diff.added) lines.push(`${env}: rule ADDED, not accepted: ${k}`);
    for (const k of diff.removed) lines.push(`${env}: rule REMOVED (a screen that reads through the browser may break): ${k}`);
    for (const c of diff.changed) lines.push(`${env}: rule CHANGED: ${c.key}\n      accepted: ${c.was}\n      now:      ${c.now}`);
  }
  return { ok: off.length === 0 && (!held || drift === 0), off, diff, drift, lines };
}

/** Drift items for refresh-db-snapshots.mjs's DRIFT_dev_vs_prod.json (the parity gate ratchets on them). */
export function policyDriftItems(devPolicies, prodPolicies) {
  const dev = new Map(shapePolicies(devPolicies).map((p) => [policyKey(p), policySig(p)]));
  const prod = new Map(shapePolicies(prodPolicies).map((p) => [policyKey(p), policySig(p)]));
  const items = [];
  for (const k of dev.keys()) if (!prod.has(k)) items.push({ key: `policy:only-dev:${k}`, sig: '' });
  for (const k of prod.keys()) if (!dev.has(k)) items.push({ key: `policy:only-prod:${k}`, sig: '' });
  for (const [k, d] of dev) if (prod.has(k) && prod.get(k) !== d) items.push({ key: `policy:changed:${k}`, sig: `${d} :: ${prod.get(k)}` });
  return items.sort((a, b) => a.key.localeCompare(b.key));
}
