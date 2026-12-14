import { NextResponse } from 'next/server';
import {
  getRepTeamBySlug,
  getRepProgramYears,
  createRepTryoutRegistration,
} from '@/lib/db';
import { publicTryoutSeasonOf } from '@/lib/season-live';
import { tryoutRegistrationConfirmationHtml } from '@/lib/email';
import { resolvePublicClub } from '@/lib/public-club-page';
import { sendTransactionalEmail } from '@/lib/platform-email-templates';
import { systemMailFace } from '@/lib/club-email-context';
import { withObservability } from '@/lib/observability';
import { clientIpFrom } from '@/lib/rate-limit';
import { throttlePublicForm, throttlePublicFormRecipient } from '@/lib/public-form-throttle';
import { previewWriteRefusal } from '@/lib/preview-write-refusal';
import { appendFamilyPhotoAnswers, photoPickIn } from '@/lib/club-photo-answers';

export const dynamic = 'force-dynamic';

function isValidEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

function str(v: unknown, max?: number): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  if (!t) return null;
  return max ? t.slice(0, max) : t;
}

export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamSlug: string; yearId: string }> },) => {
  const { orgSlug, teamSlug, yearId } = await params;

  const throttled = throttlePublicForm(req);
  if (throttled) return throttled;

  // The one rule (Club Tier Stage 4a, lib/public-club-access.ts), before the body is read: this PUBLIC route writes a
  // child's details, and it used to accept an offline club's sign-ups. 404, not 403 — a refused club reads as "not here".
  // The form no longer opens for such a club; these words show only if the site goes off while it is open.
  const org = await resolvePublicClub(orgSlug, 'teams');
  if (!org) return NextResponse.json({ error: 'This club’s site isn’t available.' }, { status: 404 });
  const previewClosed = previewWriteRefusal(org); if (previewClosed) return previewClosed;

  const team = await getRepTeamBySlug(org.id, teamSlug);
  if (!team) return NextResponse.json({ error: 'Team not found' }, { status: 404 });

  const seasons = await getRepProgramYears(team.id);
  const programYear = seasons.find(s => s.id === yearId);
  if (!programYear || programYear.orgId !== org.id) {
    return NextResponse.json({ error: 'Program year not found' }, { status: 404 });
  }

  // THE ONE PUBLIC TRYOUT RULE (Club Tier B07): only the team's LIVE season with tryouts open, and
  // never an archived team. This accepted ANY season with the switch on — a finished season's or a
  // draft's form, reachable by a copied link — while the team page advertised only an active one.
  const open = publicTryoutSeasonOf(team, seasons);
  if (!open || open.id !== programYear.id) {
    return NextResponse.json(
      { error: `${team.name} isn’t taking tryout sign-ups right now.`, code: 'tryouts_not_open' },
      { status: 409 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const errors: Record<string, string> = {};

  const playerFirstName = str(body.playerFirstName, 80);
  const playerLastName  = str(body.playerLastName,  80);
  const playerDob       = str(body.playerDateOfBirth);
  const playerNotes     = str(body.playerNotes, 500);
  const guardianFirst   = str(body.guardianFirstName, 80);
  const guardianLast    = str(body.guardianLastName,  80);
  const guardianEmail   = str(body.guardianEmail, 200);
  const guardianPhone   = str(body.guardianPhone, 30);

  if (!playerFirstName)  errors.playerFirstName  = 'Player first name is required';
  if (!playerLastName)   errors.playerLastName   = 'Player last name is required';
  if (!playerDob)        errors.playerDateOfBirth = 'Player date of birth is required';
  if (!guardianFirst)    errors.guardianFirstName = 'Guardian first name is required';
  if (!guardianLast)     errors.guardianLastName  = 'Guardian last name is required';
  if (!guardianEmail)    errors.guardianEmail     = 'Guardian email is required';
  else if (!isValidEmail(guardianEmail)) errors.guardianEmail = 'Enter a valid email address';

  // Consent gate (PIPEDA/CASL): all three must be explicitly true. We do NOT trust a client-sent
  // timestamp/IP — those are stamped server-side below.
  const consentDataCollection = body.consentDataCollection === true;
  // OPTIONAL since 2026-07-30 (CASL unbundling, owner-decided): this is genuine MARKETING
  // consent — club news and future-season announcements. The application-received receipt below
  // is a transactional acknowledgement of the family's OWN submission and is never gated on it;
  // making it a submit condition was the pattern CASL frowns on. (The offer / waitlist / release
  // / welcome emails this comment used to also name were removed outright on 2026-08-26 — the
  // receipt is now the only email a tryout ever sends a family.)
  const consentEmailComms     = body.consentEmailComms === true;
  const consentEligibility    = body.consentEligibility === true;
  // Club Website Stage 3 (3C): the optional photo answer, its own field. It is stored apart from the application (never
  // on the tryout row, so no scorecard, evaluator or coach read can carry it; /legal MUST-FIX 1), and counts only if the
  // player is accepted onto this team for this season (R1, in the database).
  const photoAnswer           = photoPickIn(body.photoAnswer);
  if (!consentDataCollection || !consentEligibility) {
    errors.consent = 'Please confirm the two boxes above before submitting.';
  }

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ errors }, { status: 400 });
  }

  const recipientThrottled = throttlePublicFormRecipient(guardianEmail!);
  if (recipientThrottled) return recipientThrottled;

  const registration = await createRepTryoutRegistration({
    programYearId:    programYear.id,
    teamId:           team.id,
    orgId:            org.id,
    playerFirstName:  playerFirstName!,
    playerLastName:   playerLastName!,
    playerDateOfBirth: playerDob,
    playerNotes:      playerNotes,
    guardianFirstName: guardianFirst!,
    guardianLastName:  guardianLast!,
    guardianEmail:    guardianEmail!,
    guardianPhone:    guardianPhone,
    consentDataCollection,
    consentEmailComms,
    consentEligibility,
    consentAt:        new Date().toISOString(),
    consentIp:        clientIpFrom(req),
  });

  if (photoAnswer) { // the write asks whether the club asks the question
    await appendFamilyPhotoAnswers(org.id, org.name, [{
      subject: { tryoutRegistrationId: registration.id }, answer: photoAnswer,
      door: { kind: 'tryout', team: team.name, year: programYear.year },
    }]);
  }

  await (async () => {
    try {
      // The club's face (The public face, warm: S3b); a face that cannot be read is a plainer email, never a missed one.
      const face = await systemMailFace(org);
      const html = tryoutRegistrationConfirmationHtml({
        guardianFirstName: guardianFirst!,
        playerFirstName:   playerFirstName!,
        playerLastName:    playerLastName!,
        teamName:          team.name,
        yearName:          programYear.name,
        registrationId:    registration.id,
        face,
      });
      await sendTransactionalEmail({
        key: 'tryout_application_received',
        orgId: org.id,
        to: guardianEmail!,
        vars: {
          guardianFirstName: guardianFirst!,
          playerFirstName:   playerFirstName!,
          playerLastName:    playerLastName!,
          teamName:          team.name,
          yearName:          programYear.name,
        },
        defaultSubject: `Tryout application received — ${team.name} ${programYear.name}`,
        defaultHtml: html,
        family: face ? { face, reason: `${playerFirstName} applied for a tryout with ${team.name} ${programYear.name}` } : undefined,
      });
    } catch (e) {
      console.error('[tryout-register] email send failed:', e);
    }
  })();

  return NextResponse.json({ id: registration.id, status: registration.status }, { status: 201 });
}, { route: '/api/rep-teams/[orgSlug]/[teamSlug]/tryouts/[yearId]/register' });
