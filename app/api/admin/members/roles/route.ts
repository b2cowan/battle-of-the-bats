import { NextResponse } from 'next/server';
import { getAuthContext, unauthorized, requireCapability } from '@/lib/api-auth';
import { assignableRolesForOrg, inviteChoicesForOrg } from '@/lib/board-roles';
import { roleOpensSentence } from '@/lib/member-access';
import { withObservability } from '@/lib/observability';

/**
 * GET /api/admin/members/roles — the roles this organization can hand out, for the Manage dropdown (Stage 1 specimen 5):
 * one grouped list, each with its two-word hint and the sentence that says what it opens. The SAME list the invite and
 * role-change routes accept (lib/board-roles.ts), so the dropdown cannot offer a role the server refuses.
 *
 * Club seats Stage 3, Session 3B: also the invite's CHOICES (`choices`, the keys of lib/invite-choices.ts this organization
 * can hand out) and whether the club has a house league season (`seasonExists`, for the league choices' Opens lines). The
 * window builds the list, the title and the Opens lines from the shared table; the invite route maps a choice the same way.
 *
 * Gated like the actions it feeds: only someone who can manage members.
 */
export const GET = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  const denied = await requireCapability(ctx, 'manage_members');
  if (denied) return denied;

  const org = { ...ctx.org, id: ctx.org.id };
  const [roles, { choices, seasonExists }] = await Promise.all([assignableRolesForOrg(org), inviteChoicesForOrg(org)]);
  return NextResponse.json({
    roles: roles.map(r => ({ ...r, opens: roleOpensSentence(r.role) })),
    choices,
    seasonExists,
  });
}, { route: '/api/admin/members/roles' });
