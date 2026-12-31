import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { WAITING_ROLE_CLEARED } from '@/lib/waiting-board-role';
import { LEVEL_LIMIT_CLEARED, membersLabel, TOURNAMENT_LIMIT_CLEARED } from '@/lib/member-access';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-kind';
import { hasOpenClosure } from '@/lib/account-close-server';
import { reachableEmail } from '@/lib/account-reachable';
import { getOrgMemberDisplayNames } from '@/lib/db';
import { sendEmail, coOwnerMadeHtml, coOwnerNoticeHtml } from '@/lib/email';
import { seatTwoStepRequirement } from '@/lib/two-step-rule';
import { withObservability } from '@/lib/observability';
import { writeOrgAudit } from '@/lib/org-audit';
import { requireFreshCode } from '@/lib/two-step-fresh';
import { requireEmailedCode } from '@/lib/step-code-server';
import { roleChangeStartsGrace, startTwoStepGrace } from '@/lib/two-step-grace';
import {
  CO_OWNER_REFUSAL, CO_OWNER_STATUS, CO_OWNER_WORDS, coOwnerCallerRefusal, coOwnerTargetRefusal, type CoOwnerRefusal,
} from '@/lib/co-owner';

/**
 * POST — an owner makes one ACTIVE ADMIN of their own club a co-owner (Close my account, Stage 3 A; plan §2 ruling 1, §6.1;
 * the rule and its words: lib/co-owner.ts). It copies what staff's ownership transfer gets right (promote in one write that
 * clears a waiting board role and any level limit, the two-step grace rule, a club audit line) and differs in one way on
 * purpose: it NEVER demotes the caller, so the club keeps every owner it had and gains one.
 */
type Params = { params: Promise<{ memberId: string }> };

function refuse(reason: CoOwnerRefusal) {
  return NextResponse.json({ error: CO_OWNER_REFUSAL[reason], code: reason }, { status: CO_OWNER_STATUS[reason] });
}

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  const { org } = ctx;

  // The caller: an ACTIVE owner (the auth context reads only an active membership) of a club, never a coach team's own
  // organization (its owner hands the team over instead, §6.2).
  const callerRefusal = coOwnerCallerRefusal(ctx.role, isTeamWorkspaceOrg(org));
  if (callerRefusal) return refuse(callerRefusal);

  // The target: read by id AND this organization, so a row from another club reads as "not a member".
  const { memberId } = await params;
  const { data: target, error: readError } = await supabaseAdmin
    .from('organization_members')
    .select('id, role, status, user_id, display_name')
    .eq('id', memberId)
    .eq('organization_id', org.id)
    .maybeSingle<{ id: string; role: string; status: string; user_id: string | null; display_name: string | null }>();
  if (readError) return NextResponse.json({ error: CO_OWNER_WORDS.failed, code: 'read_failed' }, { status: 500 });
  const targetRefusal = coOwnerTargetRefusal(target, ctx.user.id);
  if (targetRefusal) return refuse(targetRefusal);
  const userId = target!.user_id!;

  // The account: an open closure (the person has 14 days to undo; making them an owner meanwhile would hand a club to an
  // account that may be wiped), or one that cannot be reached (banned or wiped: the one check of Stage 2).
  if (await hasOpenClosure(userId)) return refuse('account_closed');
  const { data: account, error: accountError } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (accountError) return NextResponse.json({ error: CO_OWNER_WORDS.failed, code: 'read_failed' }, { status: 500 });
  const to = reachableEmail(account.user);
  if (!to) return refuse('account_unreachable');

  // Handing someone a club asks for a code (Board Ready two-step, Part 2): after every check above, before the first write.
  // With no two-step, the code we email (Club seats Stage 3, ruling 5), bound to this membership.
  const stale = await requireFreshCode() ?? await requireEmailedCode('make_co_owner', org, target!.id);
  if (stale) return stale;

  // One conditional write: still an active admin of this club at the moment it lands, or nothing changes. An owner is never
  // limited to some levels (mig 605's CHECK) and a waiting board role is moot once they own the club (mig 503).
  const { data: promoted, error: promoteError } = await supabaseAdmin
    .from('organization_members')
    .update({ role: 'owner', ...WAITING_ROLE_CLEARED, ...LEVEL_LIMIT_CLEARED, ...TOURNAMENT_LIMIT_CLEARED })
    .eq('id', target!.id)
    .eq('organization_id', org.id)
    .eq('role', 'admin')
    .eq('status', 'active')
    .select('id');
  if (promoteError) return NextResponse.json({ error: CO_OWNER_WORDS.failed, code: 'write_failed' }, { status: 500 });
  if (!promoted || promoted.length === 0) {
    // Another owner may have made them an owner a moment ago: say so rather than "no longer an admin".
    const { data: now } = await supabaseAdmin.from('organization_members').select('role')
      .eq('id', target!.id).eq('organization_id', org.id).maybeSingle<{ role: string }>();
    return refuse(now?.role === 'owner' ? 'already_owner' : 'changed');
  }

  // The club's record first: the person IS an owner now, whatever follows.
  await writeOrgAudit(org.id, ctx.user.id, userId, 'role_changed', { before: target!.role, after: 'owner', coOwner: true });

  // Two-step (Board Ready, Part 3): admin and owner sit under the same board switch, so this starts nothing today. Kept so
  // the rule, not this route, decides (tests/unit/two-step-part3.test.ts holds every place a seat begins). It never throws.
  if (roleChangeStartsGrace(target!.role, 'owner')) {
    await startTwoStepGrace(userId, org.id, 'owner');
  }

  // Email 13c, AWAITED (Amplify drops an un-awaited send). Best effort: the person IS an owner now, and a failed email must
  // not read as a failed promotion. The window tells the owner when it did not go.
  let emailed = false;
  try {
    const names = await getOrgMemberDisplayNames(org.id, [ctx.user.id]).catch(() => ({} as Record<string, string>));
    const { data: facts } = await supabaseAdmin
      .from('organizations')
      .select('two_step_board_required_since, is_test_organization')
      .eq('id', org.id)
      .maybeSingle();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';
    const result = await sendEmail(
      to,
      `You are now an owner of ${org.name}`,
      coOwnerMadeHtml({
        orgName: org.name,
        byName: names[ctx.user.id] ?? null,
        // Said only when it is true: the club asks its board for a code (the new owner already sat under that rule as an admin).
        // A coach team never gets here (refused above), so only the club's own switch and test flag decide.
        twoStepAsked: !!facts && seatTwoStepRequirement(facts, 'owner', null).kind !== 'none',
        openUrl: `${appUrl}/auth/login?next=${encodeURIComponent(`/${org.slug}/admin`)}`,
      }),
      { kind: 'org_co_owner_made', orgId: org.id, askedBy: ctx.user.id },
    );
    // `skipped` with no mail service configured (a dev machine) reads as sent, the way the other member notices do; a preview
    // club's `skipped` sent nothing, and the owner is told so.
    emailed = result.status === 'sent' || (result.status === 'skipped' && !result.preview);
  } catch (e) {
    console.error('[members] co-owner email failed:', e);
  }

  // S3-5 (Close my account Stage 3, owner 2026-12-14): every OTHER active owner hears of it, so no owner is added quietly (an
  // owner may ask for the club's deletion). One email each, through the one reach check, AWAITED, best effort: the person IS
  // an owner now. A CASL service message on /legal's condition: it never names a plan, price or offer.
  try {
    const { data: owners } = await supabaseAdmin.from('organization_members').select('user_id')
      .eq('organization_id', org.id).eq('role', 'owner').eq('status', 'active');
    const others = [...new Set((owners ?? []).map(o => o.user_id as string | null)
      .filter((id): id is string => !!id && id !== ctx.user.id && id !== userId))];
    if (others.length > 0) {
      const names = await getOrgMemberDisplayNames(org.id, [ctx.user.id, userId]).catch(() => ({} as Record<string, string>));
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';
      for (const ownerId of others) {
        try {
          const { data: acct } = await supabaseAdmin.auth.admin.getUserById(ownerId);
          const address = reachableEmail(acct?.user ?? null);
          if (!address) continue;
          await sendEmail(
            address,
            `${org.name} has a new co-owner`,
            coOwnerNoticeHtml({
              orgName: org.name, byName: names[ctx.user.id] ?? null, newOwnerName: names[userId] ?? target!.display_name ?? null,
              openUrl: `${appUrl}/auth/login?next=${encodeURIComponent(`/${org.slug}/admin/org/members`)}`,
              boardWord: membersLabel(org),
            }),
            { kind: 'org_co_owner_notice', orgId: org.id, askedBy: ctx.user.id },
          );
        } catch (e) {
          console.error('[members] co-owner notice to another owner failed:', e);
        }
      }
    }
  } catch (e) {
    console.error('[members] co-owner notices failed:', e);
  }

  return NextResponse.json({ ok: true, emailed });
}, { route: '/api/admin/members/[memberId]/co-owner' });
