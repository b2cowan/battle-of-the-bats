import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/api-auth';
import { acceptCampInvite, acceptCampInviteById, getCampInviteByToken, getCampInviteForUser, instructorPath } from '@/lib/club-camp-instructor-server';
import { authAccountExistsForEmail } from '@/lib/auth-account-lookup';
import { withObservability } from '@/lib/observability';
import { STAFF_WORDS as S } from '@/lib/club-camp-staff-words';

/**
 * A camp instructor's invite (Board Ready Stage 7 C12b, Session 5): the house-league coach's accept door, for the instructor's
 * sessions. GET previews it for the accept page (public: the instructor may not be signed in yet); POST accepts it for the
 * signed-in person with the invited address and "I am 18 or older." ticked. No club membership is made. Held with camps.
 *
 * `invite` in place of `token` is the card on Home and Today (owner 2026-12-22): the line's id, answered only for the signed-in
 * person it is addressed to, with a CONFIRMED address (the inbox is the proof the token gives on the emailed door).
 */
export const GET = withObservability(async (req: Request) => {
  const params = new URL(req.url).searchParams;
  const token = params.get('token') ?? '';
  const staffId = params.get('invite') ?? '';
  if (!token && !staffId) return NextResponse.json({ error: S.accept.missing }, { status: 400 });
  const user = await getAuthenticatedUser();
  if (!token) {
    if (!user) return NextResponse.json({ error: S.accept.signInFirst }, { status: 401 });
    if (!user.email || !user.email_confirmed_at) return NextResponse.json({ error: S.accept.confirmFirst }, { status: 403 });
  }
  const invite = token ? await getCampInviteByToken(token) : await getCampInviteForUser(staffId, user!.email!);
  if (!invite) return NextResponse.json({ error: token ? S.accept.bad : S.accept.badCard }, { status: 404 });
  // As the coach invite's: the email is read off the invite row, never the query string, so this is no oracle. Fails open.
  let accountExists = false;
  if (!user && invite.status === 'pending' && !invite.expired) {
    try { accountExists = await authAccountExistsForEmail(invite.invitedEmail); } catch { accountExists = false; }
  }
  return NextResponse.json({
    invite: {
      status: invite.status, expired: invite.expired, invitedEmail: invite.invitedEmail,
      firstName: invite.firstName, lastName: invite.lastName, campName: invite.campName, orgName: invite.orgName,
      sessions: invite.sessions, firstDay: invite.firstDay, lastDay: invite.lastDay, lastSession: invite.lastSession,
      // Once accepted, the link is the instructor's way back to their sessions (the page itself asks for a sign-in).
      path: invite.status === 'accepted' ? instructorPath(invite.orgSlug) : null,
    },
    signedIn: !!user,
    signedInEmail: user?.email ?? null,
    accountExists,
  }, { headers: { 'Cache-Control': 'no-store' } });
}, { route: '/api/auth/accept-camp-instructor' });

export const POST = withObservability(async (req: Request) => {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: S.accept.signInFirst }, { status: 401 });
  const body = await req.json().catch(() => ({})) as { token?: unknown; invite?: unknown; ageTicked?: unknown };
  const token = typeof body.token === 'string' ? body.token : '';
  const staffId = typeof body.invite === 'string' ? body.invite : '';
  if (!token && !staffId) return NextResponse.json({ error: S.accept.missing }, { status: 400 });
  if (!token && (!user.email || !user.email_confirmed_at)) return NextResponse.json({ error: S.accept.confirmFirst }, { status: 403 });
  const result = token
    ? await acceptCampInvite(token, user.id, user.email ?? '', body.ageTicked === true)
    : await acceptCampInviteById(staffId, user.id, user.email!, body.ageTicked === true);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, path: instructorPath(result.orgSlug) });
}, { route: '/api/auth/accept-camp-instructor' });
