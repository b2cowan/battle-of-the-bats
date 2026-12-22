import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/api-auth';
import { acceptCampInvite, getCampInviteByToken, instructorPath } from '@/lib/club-camp-instructor-server';
import { authAccountExistsForEmail } from '@/lib/auth-account-lookup';
import { withObservability } from '@/lib/observability';
import { STAFF_WORDS as S } from '@/lib/club-camp-staff-words';

/**
 * A camp instructor's invite (Board Ready Stage 7 C12b, Session 5): the house-league coach's accept door, for the instructor's
 * sessions. GET previews it for the accept page (public: the instructor may not be signed in yet); POST accepts it for the
 * signed-in person with the invited address and "I am 18 or older." ticked. No club membership is made. Held with camps.
 */
export const GET = withObservability(async (req: Request) => {
  const token = new URL(req.url).searchParams.get('token') ?? '';
  if (!token) return NextResponse.json({ error: S.accept.missing }, { status: 400 });
  const invite = await getCampInviteByToken(token);
  if (!invite) return NextResponse.json({ error: S.accept.bad }, { status: 404 });
  const user = await getAuthenticatedUser();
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
  const body = await req.json().catch(() => ({})) as { token?: unknown; ageTicked?: unknown };
  const token = typeof body.token === 'string' ? body.token : '';
  if (!token) return NextResponse.json({ error: S.accept.missing }, { status: 400 });
  const result = await acceptCampInvite(token, user.id, user.email ?? '', body.ageTicked === true);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, path: instructorPath(result.orgSlug) });
}, { route: '/api/auth/accept-camp-instructor' });
