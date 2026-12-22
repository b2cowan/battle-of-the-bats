import { supabaseAdmin } from './supabase-admin';
import { roleLabel, memberOpensSentence } from './member-access';
import { invitationSender } from './member-names';
import { waitingBoardRole } from './waiting-board-role';
import { invitationLapseCutoff, livePendingInvitationFilter } from './invitation-lapse';
import { memberLevelNames } from './member-level-names';

/**
 * Invite reconciliation (mig 128).
 *
 * Invites are created via `generateLink({ type: 'invite' })`, which mints a Supabase
 * auth user and stores its id as `organization_members.user_id` on a `status='invited'`
 * row. Every pending-invite lookup keys on `user_id`. If the invitee ignores the email
 * link and instead self-registers or logs in, they authenticate under a DIFFERENT auth
 * identity, so nothing connects them to their pending invite — a dead-end.
 *
 * `reconcilePendingInvitesForUser` heals this: given the *authenticated* user's id +
 * email, it finds pending rows whose `invited_email` matches their email and re-points
 * `user_id` to the live user. After this runs, the existing `user_id`-keyed paths
 * (findInvitedMembershipSlug, accept-invite) see the invite normally.
 *
 * SECURITY: callers MUST pass the email/id of the *authenticated session user* (from
 * `supabase.auth.getUser()`), never a client-supplied value. Matching on an arbitrary
 * email would let a user claim someone else's invite. There is no email parameter that
 * crosses a trust boundary into this module.
 *
 * IDEMPOTENT: safe to call on every login. Rows already pointing at the live user, or
 * where the live user already has a membership in that org, are skipped.
 */

export type ReconciledInvite = {
  memberId: string;
  organizationId: string;
  orgSlug: string | null;
  orgName: string | null;
  /** The role offered — for a club's coach, the board role WAITING on their coach row (P2b), never 'coach'. */
  role: string;
  /** A club's own coach offered a board role beside their coaching (trust close-out 13 P2b): either answer keeps it. */
  keepsCoaching?: boolean;
};

type OrgRel = { slug?: string | null; name?: string | null };
type OrgRelation = OrgRel | OrgRel[] | null;

/** A joined `organizations(slug, name)` relation, which PostgREST may hand back as an object or a one-row array. */
export function orgFromRelation(rel: OrgRelation): OrgRel | null {
  if (Array.isArray(rel)) return rel[0] ?? null;
  return rel ?? null;
}

function normalizeEmail(email: string | null | undefined): string | null {
  const trimmed = email?.trim().toLowerCase();
  return trimmed ? trimmed : null;
}

/**
 * Re-point pending invites addressed to `email` onto the authenticated `userId`.
 * Returns the invites that now belong to this user (newly reconciled + any that were
 * already correctly pointed at them). Never throws on a per-row conflict — it skips and
 * continues so one bad row can't block login.
 */
export async function reconcilePendingInvitesForUser(user: {
  id: string;
  email: string | null | undefined;
  emailConfirmedAt?: string | null;
}): Promise<ReconciledInvite[]> {
  const email = normalizeEmail(user.email);
  if (!email) return [];

  // SECURITY (defense-in-depth): only a verified-email identity may claim an invite.
  // Normal Supabase config already blocks sign-in before confirmation, but this path
  // re-points org membership, so we never reconcile for an unconfirmed email even if a
  // session somehow exists. Callers pass user.email_confirmed_at from getUser().
  if (user.emailConfirmedAt === null || user.emailConfirmedAt === undefined) return [];

  // All pending invites addressed to this email, regardless of which auth identity the
  // invite originally minted. Exact match on the already-lowercased email (writers store
  // lowercased) — uses the lower(invited_email) partial index (mig 128). NOTE: `.eq`,
  // not `.ilike` — ILIKE would treat `_`/`%` in an email as wildcards (a wrong-invite
  // claim risk) and would not use the functional index.
  const { data: pending, error: pendingError } = await supabaseAdmin
    .from('organization_members')
    .select('id, organization_id, user_id, role, organizations(slug, name)')
    .eq('status', 'invited')
    .eq('invited_email', email)
    // Only a live invitation is claimed (P2c): a run-out one waits for a Resend, and is claimed at the sign-in after it.
    .gte('invited_at', invitationLapseCutoff());

  // On a transient query error, return empty so login isn't blocked — but the caller's
  // user_id-keyed fallback (findInvitedMembershipSlug) still runs, so an already-correctly
  // pointed invite is not lost. (A genuinely orphaned invite simply isn't reconciled this
  // attempt; the next login retries.)
  if (pendingError || !pending || pending.length === 0) return [];

  const reconciled: ReconciledInvite[] = [];

  for (const row of pending) {
    const org = orgFromRelation(row.organizations as OrgRelation);
    const base: ReconciledInvite = {
      memberId: row.id,
      organizationId: row.organization_id,
      orgSlug: org?.slug ?? null,
      orgName: org?.name ?? null,
      role: row.role,
    };

    // Already pointed at the live user — nothing to do, but it IS their invite.
    if (row.user_id === user.id) {
      reconciled.push(base);
      continue;
    }

    // Guard the (organization_id, user_id) UNIQUE: if the live user already has a row in
    // this org, re-pointing would collide. Skip — they already have access (or another
    // pending row that will reconcile on its own). Don't touch it.
    const { data: existing } = await supabaseAdmin
      .from('organization_members')
      .select('id')
      .eq('organization_id', row.organization_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (existing) continue;

    // Re-point the pending row onto the authenticated identity. We intentionally do NOT
    // delete the orphaned invite-only auth user here: auth.users cascades to
    // organization_members, and the safe ordering (re-point, then delete) adds risk for
    // little gain. Orphan cleanup is a separate maintenance concern.
    const { data: updated, error } = await supabaseAdmin
      .from('organization_members')
      .update({ user_id: user.id })
      .eq('id', row.id)
      .eq('status', 'invited') // re-check status to avoid racing a concurrent accept
      .select('id');

    // Skip on conflict/race; never block the login flow. A zero-row update (the invite
    // was accepted between our select and update) is NOT an error in PostgREST, so only
    // push when a row was actually re-pointed.
    if (error || !updated || updated.length === 0) continue;

    reconciled.push(base);
  }

  return reconciled;
}

/**
 * Does this person hold a LIVE pending invitation (P2c: 30 days from its last send)? The creation doors' one question:
 * a live one means they already have somewhere to go, so they are sent to Home rather than starting a stray club or
 * league; a run-out one is not on Home and never blocks. A failed read answers no, as these four doors always did (the
 * one-club rule still guards the create).
 */
export async function hasLiveInvitation(userId: string): Promise<boolean> {
  const { count } = await supabaseAdmin
    .from('organization_members')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'invited')
    .gte('invited_at', invitationLapseCutoff());
  return (count ?? 0) > 0;
}

export type PendingInviteForEmail = {
  memberId: string;
  userId: string;
  orgSlug: string | null;
  orgName: string | null;
  role: string;
};

/**
 * Find a single pending ('invited') membership addressed to `email`, keyed on the persisted
 * `lower(invited_email)` partial index (mig 128). Read-only. Returns the MOST RECENT pending
 * invite if several exist (the one the user most likely just received — so the guard names the
 * right org and the resend link points at it). Used by the Sign-up Invite Guard + the self-serve
 * resend route to detect
 * "this email was already invited" WITHOUT trusting a client-supplied identity.
 *
 * SECURITY: this is a raw lookup — the CALLER decides disclosure. The sign-up guard only runs it
 * at submit time (parity with the account-only branch's existing "account exists" 409, so it adds
 * no pre-auth enumeration oracle); the resend route always returns a neutral response. See
 * docs/projects/active/SIGNUP_INVITE_GUARD_PLAN.md.
 */
export async function findPendingInviteByEmail(email: string | null | undefined): Promise<PendingInviteForEmail | null> {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  const { data } = await supabaseAdmin
    .from('organization_members')
    .select('id, user_id, role, organizations(slug, name)')
    .eq('status', 'invited')
    .eq('invited_email', normalized)
    // A run-out invitation (P2c) is never offered as live: not by the sign-up message, not by the self-serve resend.
    .gte('invited_at', invitationLapseCutoff())
    .order('invited_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) return null;

  const org = orgFromRelation(data.organizations as OrgRelation);
  return {
    memberId: data.id as string,
    userId: data.user_id as string,
    orgSlug: org?.slug ?? null,
    orgName: org?.name ?? null,
    role: data.role as string,
  };
}

/**
 * List pending invites for the authenticated user (post-reconciliation), keyed on
 * `user_id`. Used by the post-login pending-invite UI (Phase 2). Read-only.
 */
export async function listPendingInvitesForUser(userId: string): Promise<ReconciledInvite[]> {
  // A pending row, or a club's coach row with a board role waiting on it (trust close-out 13 P2b, mig 503): both are an
  // invitation the person has not answered, so both reach Home's card, the badge and the sign-in landing — while LIVE: a
  // run-out one (30 days from its last send, P2c) is off Home and stops steering the sign-in.
  const { data } = await supabaseAdmin
    .from('organization_members')
    .select('id, organization_id, role, status, pending_role, organizations(slug, name)')
    .eq('user_id', userId)
    .or(livePendingInvitationFilter());

  return (data ?? []).map((row) => {
    const waiting = waitingBoardRole(row);
    const org = orgFromRelation(row.organizations as OrgRelation);
    return {
      memberId: row.id,
      organizationId: row.organization_id,
      orgSlug: org?.slug ?? null,
      orgName: org?.name ?? null,
      role: waiting ?? row.role,
      keepsCoaching: waiting ? true : undefined,
    };
  });
}

export type PendingInviteDetails = ReconciledInvite & {
  /** The role's name as the card shows it ("Treasurer"). */
  roleLabel: string;
  /** What the role opens, said to the invitee — the sentence the invite dropdown shows the owner. */
  roleOpens: string;
  /** Who sent it and in what role, and when (null when the invitation predates the audit log). */
  inviterName: string | null;
  inviterRole: string | null;
  invitedAt: string | null;
};

/**
 * The invitation card's details (Club Tier Stage 1 specimen 6): who is asking, when, and what the
 * role opens. Kept OUT of `listPendingInvitesForUser`, which the badge count and the sign-in
 * resolver also call and which must stay one cheap read; only the surfaces that DRAW invitations
 * (Home and the invitations list) pay for the sender lookups.
 */
export async function withInvitationDetails(invites: ReconciledInvite[]): Promise<PendingInviteDetails[]> {
  if (invites.length === 0) return [];
  const { data: rows } = await supabaseAdmin
    .from('organization_members')
    .select('id, user_id, capabilities, pending_capabilities')
    .in('id', invites.map(i => i.memberId));
  const userByMember = new Map((rows ?? []).map(r => [r.id as string, r.user_id as string]));
  // A coach's waiting board role opens what its WAITING access says, never the coach row's (P2b).
  const keepsCoaching = new Set(invites.filter(i => i.keepsCoaching).map(i => i.memberId));
  const capsByMember = new Map((rows ?? []).map(r => [
    r.id as string,
    ((keepsCoaching.has(r.id as string) ? r.pending_capabilities : r.capabilities) ?? null) as Record<string, boolean> | null,
  ]));
  // A head of a level's card names their level, as the invitation email did (3B /review). A coach's waiting role holds none.
  const levelsByMember = await memberLevelNames(invites.filter(i => !i.keepsCoaching).map(i => i.memberId));
  return Promise.all(invites.map(async invite => {
    const userId = userByMember.get(invite.memberId);
    const sender = userId ? await invitationSender(invite.organizationId, userId) : null;
    return {
      ...invite,
      roleLabel: roleLabel(invite.role),
      roleOpens: memberOpensSentence(invite.role, capsByMember.get(invite.memberId), levelsByMember.get(invite.memberId)),
      inviterName: sender?.name ?? null,
      inviterRole: sender?.role ? roleLabel(sender.role) : null,
      invitedAt: sender?.sentAt ?? null,
    };
  }));
}
