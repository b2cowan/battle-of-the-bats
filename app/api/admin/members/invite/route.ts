import { NextResponse } from 'next/server';
import { getAuthContext, unauthorized, requireCapability } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { countsAsSeat, seatRowsFilter } from '@/lib/roles';
import { checkCrossOrgJoin, crossOrgJoinRefusalForAdmin } from '@/lib/org-membership-policy';
import { inviteChoicesForOrg, isAssignableRole } from '@/lib/board-roles';
import { choiceForRole, inviteChoice, INVITE_CHOICE_WORDS } from '@/lib/invite-choices';
import { memberOpensSentence, membersLabel, roleEmailLabel } from '@/lib/member-access';
import { memberDisplayName } from '@/lib/member-names';
import { acceptInvitePath, sendExistingAccountInvite } from '@/lib/invite-links';
import { isPlatformAdminEmailStrict } from '@/lib/platform-auth';
import { PLAN_CONFIG } from '@/lib/plan-config';
import { sendEmail, orgInviteHtml } from '@/lib/email';
import { parseVolunteerJob, volunteerCapabilitiesFor, type VolunteerJob } from '@/lib/volunteer-jobs';
import { INVITE_EMAIL_ACTION, VOLUNTEER_EMAIL_NOTE } from '@/lib/volunteer-words';
import type { OrgRole } from '@/lib/types';
import { withObservability, captureAndJson } from '@/lib/observability';
import { writeOrgAudit } from '@/lib/org-audit';
import { requireFreshCode } from '@/lib/two-step-fresh';
import { requireEmailedCode } from '@/lib/step-code-server';
import { findAuthUserByEmail } from '@/lib/auth-account-lookup';
import { invitationHasLapsed } from '@/lib/invitation-lapse';

function getActionLink(data: unknown) {
  return (data as { properties?: { action_link?: string | null } }).properties?.action_link ?? null;
}

export const POST = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();

  const { user, org } = ctx;

  const denied = await requireCapability(ctx, 'manage_members');
  if (denied) return denied;

  const body = await req.json();
  const email: string = String(body.email ?? '').trim().toLowerCase();
  // ⚖ INVITE BY WHAT THEY WILL DO (Club seats Stage 3, Session 3B; owner rulings 3, 10 and 12, 2026-12-21). The window
  // sends a CHOICE (lib/invite-choices.ts), never a role and a hand-built set of switches: the choice's starting set (its
  // role, its switches, its level limit) comes from the one table the window and the role guide read, so no request can
  // write a combination Manage would refuse (tests/unit/invite-choices.test.ts runs every set through those rules). Nothing
  // records which choice it was: the row holds today's role, access, levels and title. A caller that still sends `role`
  // (the six roles each stand for one choice) is read as that choice.
  // A02 / A13: the choice must be one this organization can hand out (lib/board-roles.ts — the same list the window reads),
  // and its role an assignable one. An unrecognised role used to become 'staff' without a word.
  const choice = inviteChoice(body.choice !== undefined ? body.choice : choiceForRole(body.role));
  const offered = choice ? (await inviteChoicesForOrg({ ...org, id: org.id })).choices : [];
  if (!choice || !offered.includes(choice.key) || !(await isAssignableRole({ ...org, id: org.id }, choice.role))) {
    return NextResponse.json(
      { error: 'That role can’t be given in this organization.', code: 'role_not_assignable' },
      { status: 400 },
    );
  }
  const role: OrgRole = choice.role;
  // "Helping with" (Stage 6, A26, ruled 2026-10-07): a volunteer's job is what they can DO — written
  // onto the new row as the per-member override (subtractive only: the gate → no scores, scoring → no
  // gate, both → the role's defaults), so every landing and both shells follow it. It used to route
  // the email's link only (J1-077) and was stored nowhere, so a gate volunteer landed on the
  // scorekeeper at every later sign-in (F62). Ignored for every other role.
  const job: VolunteerJob | null = role === 'official' ? parseVolunteerJob(body.purpose) : null;
  const capabilities = job ? volunteerCapabilitiesFor(job) : choice.capabilities;

  // Head of a level: the ONE level asked for ("Which level?"), one of this club's. The person is limited to it and runs its
  // teams (Team Structure Stage 2a/3a's columns: `limited_to_levels`, `runs_rep_groups`, `org_member_rep_group_scopes`).
  let level: { id: string; name: string } | null = null;
  if (choice.level) {
    const levelId = typeof body.levelId === 'string' ? body.levelId : '';
    const { data: found, error: levelError } = levelId
      ? await supabaseAdmin.from('rep_team_groups').select('id, name').eq('org_id', org.id).eq('id', levelId).maybeSingle<{ id: string; name: string }>()
      : { data: null, error: null };
    if (levelError) return captureAndJson(levelError, { error: 'We couldn’t check that level. Try again.' }, 500);
    if (!found) {
      return NextResponse.json({ error: 'Choose one of the club’s levels.', code: 'bad_level' }, { status: 400 });
    }
    level = found;
  }
  // "Title on the board" (ruling 12): what the window sent, filled with the choice's name there; trimmed as Manage trims it.
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 80) || null : null;
  // The level columns a new row is written with, in ONE insert (the CHECKs need the fact with the Run choice). The scope row
  // follows; until it lands the person is limited to NO level, never to all (fail closed, as Manage writes).
  const levelCols = level ? { limited_to_levels: true, runs_rep_groups: true } : {};
  const writeLevel = async (memberId: string) => {
    if (!level) return null;
    const { error } = await supabaseAdmin.from('org_member_rep_group_scopes').insert({ member_id: memberId, group_id: level.id });
    return error;
  };
  // The audit line says the choice and the level (/legal [3]: the scope note gains "invited as a choice, a level").
  const auditExtra = { choice: choice.key, ...(level ? { levelId: level.id, levelName: level.name } : {}), ...(job ? { purpose: job } : {}) };

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
  }

  // ⚖ An address a club can never invite (Board Ready trust close-out 13, 2026-11-18): FieldLogicHQ support. Sign-up, team
  // creation and the registration import already turn a staff address away, and a staff account holding a club seat is
  // refused support work on that club (lib/staff-own-club.ts). The answer is neutral (/review): it must not let any club
  // admin test an address for "is this FieldLogicHQ support?". (The shared demo accounts, refused the same way, went with
  // the public demos, 2026-11-26.)
  // ⚖ Leftover call 13 (owner 2026-11-19): when the staff read can't answer, refuse with "try again" rather than let the
  // address through; the strict read fails the same way for every address, so the refusal says nothing
  // about it.
  const staff = await isPlatformAdminEmailStrict(email);
  if (staff === null) {
    return NextResponse.json({ error: 'We couldn’t check that address just now. Try again.', code: 'address_check_failed' }, { status: 503 });
  }
  if (staff) {
    return NextResponse.json({ error: 'That address can’t be invited to a club.', code: 'address_not_invitable' }, { status: 403 });
  }

  const planCfg = PLAN_CONFIG[org.planId];

  // A role that is not a seat (a free official; coaching staff) never trips the guard.
  const skipSeatCheck = !countsAsSeat(role, planCfg);

  if (!skipSeatCheck) {
    // Count only the memberships that are seats — one rule, shared with the count read and the
    // Members page (owner ruling 2026-09-13: coaching staff don't count; a coach's waiting board role does, P2b).
    const { count: seatCount } = await supabaseAdmin
      .from('organization_members')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', org.id)
      .or(seatRowsFilter(planCfg));
    const seatLimit = planCfg.seatLimit;

    if ((seatCount ?? 0) >= seatLimit) {
      return NextResponse.json(
        { error: `Seat limit reached (${seatLimit} seat${seatLimit === 1 ? '' : 's'} on the ${planCfg.label} plan). Upgrade to add more members.`, code: 'seat_limit_reached' },
        { status: 403 }
      );
    }
  }

  // Adding an admin is one of the actions that ask for a code (Board Ready two-step, Part 2): after the checks above,
  // before anything is written or sent. (An invitation never creates an owner, and an admin never promotes anyone. Since
  // Close my account Stage 3 (ruling 1, 2026-12-14) an OWNER may make an existing active admin a co-owner, through its one
  // action, app/api/admin/members/[memberId]/co-owner; support's ownership transfer is the other way an owner is made.)
  if (role === 'admin') {
    // With no two-step, the code we email (Club seats Stage 3, ruling 5): inviting someone as an Admin IS making an Admin,
    // so it asks as the role change does, bound to the address invited.
    const stale = await requireFreshCode() ?? await requireEmailedCode('make_admin', org, `invite:${email}`);
    if (stale) return stale;
  }

  // Check if a Supabase auth user already exists with this email. supabase-js v2 has no getUserByEmail, so this is the
  // platform's paged scan (lib/auth-account-lookup.ts): it reads every page (the single first page of 1,000 missed an
  // existing account past that, which then got a second invitation instead of the add) and it THROWS on a read error rather
  // than reading it as "no such account" (Board Ready W2 fix E, sweep 3).
  let existingUser: Awaited<ReturnType<typeof findAuthUserByEmail>>;
  try {
    existingUser = await findAuthUserByEmail(email);
  } catch (err) {
    return captureAndJson(err, { error: 'We couldn’t check whether that person already has an account. Try again.' }, 500);
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';
  const roleLabel = roleEmailLabel(role);
  // What the role opens — the accept page's own sentence, in both emails (Stage 13b B2).
  const opens = memberOpensSentence(role, capabilities, level ? [level.name] : undefined);

  if (existingUser) {
    // Check they're not already in THIS org
    const { data: sameMember } = await supabaseAdmin
      .from('organization_members')
      .select('id, role, status, pending_role, invited_at, pending_invited_at')
      .eq('organization_id', org.id)
      .eq('user_id', existingUser.id)
      .maybeSingle();

    // A pending row of either kind waits for the PERSON's yes (trust close-out 13): a second invitation never stands in for
    // it — a pending coaching row would otherwise fall to the coach-row branch below. A coach's waiting board role (P2b)
    // is a pending invitation too. A run-out one (P2c) is revived by Resend, never replaced: same answer, its own words.
    const resendWords = (sentAt: string | null) => invitationHasLapsed(sentAt)
      ? `Their invitation has run out. Resend it from their row on ${membersLabel(org)}.`
      : `They already have an invitation waiting. Resend it from their row on ${membersLabel(org)}.`;
    if (sameMember?.pending_role) {
      return NextResponse.json({
        error: resendWords(sameMember.pending_invited_at),
        code: 'already_invited',
      }, { status: 409 });
    }
    if (sameMember?.status === 'invited') {
      return NextResponse.json({
        error: sameMember.role === 'coach'
          ? 'They haven’t accepted their coaching invitation yet. Invite them to the board once they have.'
          : resendWords(sameMember.invited_at),
        code: 'already_invited',
      }, { status: 409 });
    }
    if (sameMember && sameMember.role !== 'coach') {
      return NextResponse.json({ error: 'This user is already a member of this organization' }, { status: 409 });
    }

    // ⚖ Verified Network (2026-07-24; A03): belonging to another organization no longer blocks an
    // invite — coaching rows, pending and suspended rows never counted, and now neither does a
    // board seat elsewhere. Only a scorekeeper keeps one home organization.
    const join = await checkCrossOrgJoin(existingUser.id, org.id, role);
    if (join.blocked) {
      return NextResponse.json({ error: crossOrgJoinRefusalForAdmin(join), code: 'one_home_org' }, { status: 409 });
    }

    const nowIso = new Date().toISOString();

    // ⚖ AN EXISTING ACCOUNT IS INVITED, NEVER ADDED ON THE SPOT (Board Ready trust close-out 13, owner 2026-11-18). It used
    // to be written `active` with no yes from its owner. Now it is a pending row, the same one a new person gets, and it
    // becomes a membership only when they accept it from Home (POST /api/auth/invitations/[memberId], which also starts
    // their two-step days). Until then they hold the seat it reserves, as a new person's invitation does, and see nothing
    // of the club. `invited_email` stays EMPTY: the row already names the account (nothing to re-attach by email), and the
    // emptiness is what tells a resend and a Cancel that this is the person's own account (isInvitationToOwnAccount).
    // ⚠ Only a CONFIRMED account takes this path (/review): an unconfirmed one — another club's invitation not yet taken
    // up, or a sign-up never finished — has nothing to sign in with, so a "sign in to accept" email is a dead end. It falls
    // through to the new person's set-up invitation below, which works for an unconfirmed account and records its address.
    if (!sameMember && existingUser.email_confirmed_at) {
      const { data: pendingRow, error: pendingError } = await supabaseAdmin
        .from('organization_members')
        .insert({
          organization_id: org.id,
          user_id: existingUser.id,
          role,
          status: 'invited',
          invited_at: nowIso,
          capabilities,
          title,
          ...levelCols,
        })
        .select('id')
        .single<{ id: string }>();
      if (pendingError || !pendingRow) {
        return captureAndJson(pendingError ?? new Error('member invite insert returned no row'), { error: 'The invitation couldn’t be created. Try again.' }, 500);
      }
      const levelError = await writeLevel(pendingRow.id);
      if (levelError) {
        // No half invitation: the row goes, and nothing is sent.
        await supabaseAdmin.from('organization_members').delete().eq('id', pendingRow.id);
        return captureAndJson(levelError, { error: 'The invitation couldn’t be created. Try again.' }, 500);
      }

      await writeOrgAudit(org.id, user.id, existingUser.id, 'member_invited', { email, role, existingAccount: true, ...auditExtra });

      await sendExistingAccountInvite({
        account: existingUser, email, orgId: org.id, orgName: org.name, role, capabilities, inviterName: await memberDisplayName(org.id, user.id), askedBy: user.id,
        ...(level ? { levelNames: [level.name] } : {}),
      });

      return NextResponse.json({ ok: true, added: false, existingAccount: true });
    }

    // An unconfirmed account with no row here leaves this block for the set-up invitation (above).
    if (sameMember) {
      // ⚖ A CLUB'S OWN COACH INVITED TO THE BOARD ACCEPTS IT TOO (owner ruling 2026-11-18, trust close-out 13 P2b, mig 503).
      // They hold this org's capability-less coach row (the plumbing every staff invite writes; one row per person per
      // club). It used to be rewritten to the board role on the spot. Now the board role WAITS on the row beside their
      // coaching, which it never touches, and becomes theirs only when they accept it on Home (POST
      // /api/auth/invitations/[memberId], which also starts their two-step days). Until then it holds the seat it reserves,
      // as every pending invitation does, and opens nothing. Decline and Cancel clear it and leave the coach row as it was.
      // The volunteer's job, or the choice's switches, ride along as the waiting access (null for a role on its own).
      // ⚖ Club seats Stage 3 (3B): a waiting role has nowhere to hold a LEVEL (the levels belong to the row, and a level
      // written now would limit their coaching row and outlive a Decline), so Head of a level is refused here in words: invite
      // them as Staff and choose the level in Manage once they accept. Its TITLE is not written either (it would stay under
      // their name after a Decline); the window says to add it in Manage once they accept.
      if (level) {
        return NextResponse.json({ error: INVITE_CHOICE_WORDS.levelForCoach, code: 'level_for_coach' }, { status: 409 });
      }
      const { data: offered, error: offerError } = await supabaseAdmin
        .from('organization_members')
        .update({ pending_role: role, pending_capabilities: capabilities, pending_invited_at: nowIso })
        .eq('id', sameMember.id)
        .eq('organization_id', org.id)
        .eq('role', 'coach')
        .eq('status', 'active')
        .is('pending_role', null)
        .select('id');

      if (offerError) {
        return captureAndJson(offerError, { error: 'The invitation couldn’t be created. Try again.' }, 500);
      }
      // Another invitation reached the row first, or it changed (/review): nothing was written.
      if (!offered?.length) {
        return NextResponse.json({
          error: 'Their membership changed while you were inviting them. Reload the page to see it as it is now.',
          code: 'member_changed',
        }, { status: 409 });
      }

      await writeOrgAudit(org.id, user.id, existingUser.id, 'member_invited', { email, role, existingAccount: true, keepsCoaching: true, ...auditExtra });

      await sendExistingAccountInvite({
        account: existingUser, email, orgId: org.id, orgName: org.name, role, capabilities, inviterName: await memberDisplayName(org.id, user.id), askedBy: user.id, keepsCoaching: true,
      });

      return NextResponse.json({ ok: true, added: false, existingAccount: true, ...(title ? { titleWaits: true } : {}) });
    }
  }

  // User doesn't exist — generate Supabase invite link.
  // Route through /auth/callback so the PKCE code is exchanged server-side
  // before the accept-invite page renders. The callback then redirects to next.
  // J10-010: the link carries the club, the role and who sent it, so the accept page's first
  // frame is already right (a scorekeeper never sees the admin title flash). The page confirms all
  // three from the server once the session lands; the link only paints the first frame.
  const inviterName = await memberDisplayName(org.id, user.id);
  const next = encodeURIComponent(acceptInvitePath({ orgSlug: org.slug, role, inviterName }));
  const redirectTo = `${appUrl}/auth/callback?next=${next}`;
  const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
    type: 'invite',
    email,
    options: { redirectTo },
  });

  if (linkError || !linkData) {
    return captureAndJson(
      linkError ?? new Error('generateLink returned no data for member invite'),
      { error: linkError?.message ?? 'Failed to generate invite link' },
      500,
    );
  }

  // Create pending member row (no accepted_at)
  const newUserId = linkData.user?.id;
  if (newUserId) {
    // Checked (2026-10-08): an unchecked failure here still sent the invitation and answered "ok" —
    // an email for a membership that doesn't exist — and, once the audit write began landing, logged it.
    const { data: newRow, error: memberError } = await supabaseAdmin
      .from('organization_members')
      .insert({
        organization_id: org.id,
        user_id: newUserId,
        role,
        status: 'invited',
        invited_at: new Date().toISOString(),
        // Persist the invited email so reconciliation can re-attach this pending row
        // if the user self-registers/logs in instead of clicking the email link (mig 128).
        invited_email: email,
        // The volunteer's job, or the choice's switches, from the invite on (null for a role on its own).
        capabilities,
        title,
        ...levelCols,
      })
      .select('id')
      .single<{ id: string }>();
    if (memberError || !newRow) {
      return captureAndJson(memberError ?? new Error('member invite insert returned no row'), { error: 'The invitation couldn’t be created. Try again.' }, 500);
    }
    const levelError = await writeLevel(newRow.id);
    if (levelError) {
      // No half invitation: the row goes, and nothing is sent. (The set-up link was made but never sent; it opens nothing.)
      await supabaseAdmin.from('organization_members').delete().eq('id', newRow.id);
      return captureAndJson(levelError, { error: 'The invitation couldn’t be created. Try again.' }, 500);
    }

    await writeOrgAudit(org.id, user.id, newUserId, 'member_invited', { email, role, ...auditExtra });
  }

  // Send invite email via Resend
  const inviteUrl = getActionLink(linkData);

  await sendEmail(
    email,
    `You've been invited to ${org.name} on FieldLogicHQ`,
    orgInviteHtml({ orgName: org.name, roleLabel, inviteUrl: inviteUrl ?? appUrl, ctaLabel: INVITE_EMAIL_ACTION.accept, note: job ? VOLUNTEER_EMAIL_NOTE.invite[job] : null, opens, inviterName }),
    { kind: 'org_invite', orgId: org.id, askedBy: user.id },
  );

  return NextResponse.json({ ok: true, added: false });
}, { route: '/api/admin/members/invite' });
