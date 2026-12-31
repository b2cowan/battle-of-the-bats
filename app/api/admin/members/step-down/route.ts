import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-kind';
import { writeOrgAudit, writeOrgAuditFirst } from '@/lib/org-audit';
import { getOrgMemberDisplayNames } from '@/lib/db';
import { requireFreshCode } from '@/lib/two-step-fresh';
import { requireEmailedCode } from '@/lib/step-code-server';
import { roleChangeStartsGrace, startTwoStepGrace } from '@/lib/two-step-grace';
import { discardClubWorkUnlessAllowed } from '@/lib/bank-check-work-server';
import { removeMembershipKeepAccount } from '@/lib/member-removal-server';
import { reachableEmail } from '@/lib/account-reachable';
import { LEVEL_LIMIT_CLEARED, TOURNAMENT_LIMIT_CLEARED } from '@/lib/member-access';
import {
  moveBillingEmail, otherActiveOwners, readStepDownFacts, recordStepDownUndone, tellOwnersOfStepDown,
} from '@/lib/owner-step-down-server';
import { STEP_DOWN_REFUSAL, STEP_DOWN_STATUS, type StepDownRefusal, type StepDownThen } from '@/lib/owner-step-down';

/**
 * STEP DOWN AS OWNER (Club seats Stage 3, H1 and rulings 5-7; rules and words: lib/owner-step-down.ts).
 *
 *   GET  — what the window reads: the other active owners, the club's Admins, who the plan is billed to and whether that
 *          email moves. The caller's own facts only (an owner, of a club).
 *   POST { then: 'admin' | 'leave' } — the step-down itself, the ONLY way an owner's own role changes (the member save
 *          refuses it). In order: who may (an active owner of a club, another active owner exists) → the code (the app's,
 *          or the one we email with no two-step) → the club's record FIRST (no line, no change) → the demote, conditional
 *          on still being an active owner → the owner count AGAIN, putting the step-down back when it reached zero (two
 *          owners stepping down at one moment) → Leave the club takes the membership (never the account) → the billing
 *          email moves when it was theirs → every other owner told, and a copy to them.
 */

function refuse(reason: StepDownRefusal) {
  return NextResponse.json({ error: STEP_DOWN_REFUSAL[reason], code: reason }, { status: STEP_DOWN_STATUS[reason] });
}

export const GET = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (ctx.role !== 'owner') return refuse('not_owner');
  if (isTeamWorkspaceOrg(ctx.org)) return refuse('team_workspace');
  try {
    return NextResponse.json(await readStepDownFacts(ctx.org.id, ctx.user.id));
  } catch (e) {
    console.error('[step-down] reading the facts failed:', e);
    return refuse('failed');
  }
}, { route: '/api/admin/members/step-down' });

export const POST = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  const { org, user } = ctx;
  if (ctx.role !== 'owner') return refuse('not_owner');
  if (isTeamWorkspaceOrg(org)) return refuse('team_workspace');

  const body = await req.json().catch(() => ({})) as { then?: unknown };
  const then: StepDownThen | null = body.then === 'admin' || body.then === 'leave' ? body.then : null;
  if (!then) return refuse('bad_choice');

  const { data: me, error: meError } = await supabaseAdmin.from('organization_members')
    .select('id, role, status')
    .eq('organization_id', org.id).eq('user_id', user.id)
    .maybeSingle<{ id: string; role: string; status: string }>();
  if (meError) return refuse('failed');
  if (!me || me.role !== 'owner' || me.status !== 'active') return refuse('not_owner');

  let others;
  try {
    others = await otherActiveOwners(org.id, user.id);
  } catch {
    return refuse('failed');
  }
  if (others.length === 0) return refuse('last_owner');

  // Handing the club on asks for a code (ruling 5): after every check above, before the record and the first write.
  const stale = await requireFreshCode() ?? await requireEmailedCode('step_down', org, org.id);
  if (stale) return stale;

  // The name the other owners know them by, read while the membership still exists (Leave the club takes it).
  const names = await getOrgMemberDisplayNames(org.id, [user.id]).catch(() => ({} as Record<string, string>));

  // The club's record FIRST (/legal [3] SHOULD, built): no line, no change.
  const recorded = await writeOrgAuditFirst(org.id, user.id, user.id, then === 'admin' ? 'role_changed' : 'member_removed',
    then === 'admin'
      ? { before: 'owner', after: 'admin', steppedDown: true }
      : { role: 'owner', steppedDown: true, membershipOnly: true });
  if (!recorded) return refuse('not_recorded');

  // The demote: still an active owner at the moment it lands, or nothing changes. (An owner is never limited to some levels
  // or tournaments, so there is nothing else to clear.)
  const { data: demoted, error: demoteError } = await supabaseAdmin.from('organization_members')
    .update({ role: 'admin' })
    .eq('id', me.id).eq('organization_id', org.id).eq('role', 'owner').eq('status', 'active')
    .select('id');
  // The record was written first: a demote that didn't land says so on the record too (/review 2026-12-23).
  if (demoteError || !demoted || demoted.length === 0) {
    await recordStepDownUndone(org.id, user.id, 'not_done');
    return refuse(demoteError ? 'failed' : 'changed');
  }

  // ⚖ NO DOOR LEAVES A CLUB WITH NO OWNER: counted again after the write. Two owners stepping down at one moment each see
  // the other gone; whoever finds none puts themselves back, so the club keeps at least one (possibly both refused).
  let remaining;
  try {
    remaining = await otherActiveOwners(org.id, user.id);
  } catch {
    remaining = null;
  }
  if (!remaining || remaining.length === 0) {
    // An owner row carries no level or tournament limit (the CHECKs refuse one), so the put-back clears both in the write.
    const back = await supabaseAdmin.from('organization_members')
      .update({ role: 'owner', ...LEVEL_LIMIT_CLEARED, ...TOURNAMENT_LIMIT_CLEARED })
      .eq('id', me.id).eq('organization_id', org.id).eq('role', 'admin');
    // A failed put-back may leave the club with no owner: never answered quietly (the wrapper opens an issue with the 500).
    if (back.error) throw new Error(`step-down put-back failed for org ${org.id}: the club may have no active owner (${back.error.message})`);
    await recordStepDownUndone(org.id, user.id, remaining ? 'another_owner' : 'not_counted');
    return refuse(remaining ? 'changed' : 'failed');
  }

  // Leaving can fail after the step-down landed: they are then an Admin, and everything an Admin ending does still happens
  // (the record says so, the billing email moves, the owners are told), then the answer says leaving didn't finish.
  let ended: StepDownThen = then;
  if (then === 'leave') {
    const removeError = await removeMembershipKeepAccount(org, me.id, user.id);
    if (removeError) {
      console.error('[step-down] leaving after the step-down failed:', removeError);
      ended = 'admin';
      await writeOrgAudit(org.id, user.id, user.id, 'role_changed',
        { before: 'owner', after: 'admin', steppedDown: true, leaveUnfinished: true });
    }
  }
  if (ended === 'admin') {
    // An Admin who can no longer save a bank check loses their saved work (as every role change does); the two-step days
    // (owner and admin share the board's switch, so this starts nothing today: the rule decides, not this route).
    await discardClubWorkUnlessAllowed(org, user.id);
    if (roleChangeStartsGrace('owner', 'admin')) await startTwoStepGrace(user.id, org.id, 'admin');
  }

  // Ruling 7: the billing email moves only when it was theirs, to the longest-standing remaining owner.
  const movesTo = remaining[0];
  let billingMoved = false;
  try {
    const [{ data: mine }, { data: theirs }] = await Promise.all([
      supabaseAdmin.auth.admin.getUserById(user.id),
      supabaseAdmin.auth.admin.getUserById(movesTo.userId),
    ]);
    // A closed-account placeholder address is never a billing email (reachableEmail, as account close skips it).
    billingMoved = await moveBillingEmail(org.id, mine?.user?.email, reachableEmail(theirs?.user ?? null));
  } catch (e) {
    console.error('[step-down] the billing email move could not start:', e);
  }

  await tellOwnersOfStepDown({
    org: { id: org.id, name: org.name, slug: org.slug, planId: org.planId, accountKind: org.accountKind },
    stepperUserId: user.id,
    stepperName: names[user.id] ?? null,
    then: ended,
    remaining,
    billingMovedTo: billingMoved ? movesTo : null,
  });

  const owners = remaining.map(o => o.name);
  if (ended !== then) {
    // The step-down itself landed (they are an Admin now); only leaving didn't. Said plainly, never as "nothing changed".
    return NextResponse.json({
      error: 'You’re now an Admin, but leaving the club didn’t finish. Ask another owner to remove you from The board.',
      code: 'left_unfinished', owners,
    }, { status: 500 });
  }
  return NextResponse.json({ ok: true, then, owners, billingMoved });
}, { route: '/api/admin/members/step-down' });
