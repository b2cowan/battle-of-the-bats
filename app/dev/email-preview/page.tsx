import { notFound } from 'next/navigation';
import {
  registrationConfirmationHtml,
  waitlistConfirmationHtml,
  adminNotificationHtml,
  acceptanceHtml,
  rejectionHtml,
  paymentConfirmationHtml,
  schedulePublishedHtml,
  gameDayReminderHtml,
  tournamentResultsFinalizedHtml,
  paymentReminderHtml,
  coachAccessReminderHtml,
  manualTeamRegistrationHtml,
  teamInvitationHtml,
  announcementHtml,
  acceptanceFeeLine,
  teamWorkspaceWelcomeHtml,
  signupVerificationHtml,
  platformPasswordResetHtml,
  cancellationConfirmationHtml,
  teamWorkspaceCancelledHtml,
  trialEndingHtml,
} from '@/lib/email';
import { endingEmail, type EndingEmailFacts } from '@/lib/plan-ending-emails';
import { PLAN_BILLING_WORDS } from '@/lib/plan-billing-words';
import { PLAN_CONFIG } from '@/lib/plan-config';
import { VERIFICATION_NEXT_STEP } from '@/lib/verification-next-step';
import { registrationEmailSubject } from '@/lib/registration-email-plan';
import { INVITATION_EMAIL_WORDS } from '@/lib/invite-only-words';
import { resolveTournamentLook, type LookOrg, type LookTournament } from '@/lib/tournament-look';
import { tournamentBandFacts } from '@/lib/email-club-identity';

// Sample "amount due" line (deposit-first), as the acceptance email now shows (J5-063).
const SAMPLE_FEE_LINE = acceptanceFeeLine({
  feeMode: 'tournament',
  tournament: { depositAmount: 100, depositDueDate: '2026-06-19', totalFeeAmount: 500, totalFeeDueDate: '2026-07-10' },
  division: null,
});

export const metadata = { title: 'Coach Email Preview (dev)' };

/**
 * DEV-ONLY coach email gallery (Coach Experience Walkthrough — Step 5).
 *
 * Renders every coach-facing email template with realistic sample data so the team can review
 * copy, design, links, and consistency on localhost WITHOUT sending mail (the localhost RESEND
 * key is empty) or setting up an accept→pay→publish sequence per email. Blocked in production.
 *
 * This page only *reads* the pure HTML builders from lib/email.ts — it never sends anything.
 */

// Shared realistic sample data.
const S = {
  teamName: 'Toronto Blue Jays U13',
  coachName: 'Robert Cowan',
  divisionName: 'U13',
  tournamentName: 'Battle of the Bats 2026',
  teamId: '81b249be-dfb1-4460-9239-d7c6bd8aad57',
  contactEmail: 'organizer@dev-test-org.ca',
  coachEmail: 'coach@example.ca',
  paymentInstructions:
    'E-transfer to treasurer@club.ca with your team name in the memo.\nPassword: softball\nDeposit due by the date above; balance by July 10.',
};

const PORTAL = 'https://dev.fieldlogichq.ca/coaches/tournaments/' + S.teamId;
const PUBLIC = 'https://dev.fieldlogichq.ca/dev-test-org/battle-of-the-bats-2026';

type Preview = {
  id: string;
  label: string;
  subject: string;
  trigger: string;
  html: string;
};

// Coach-facing emails, grouped by how they fire.
const AUTOMATIC: Preview[] = [
  {
    // Signed-in family accounts Stage 2, Part 4: a new coach's ONE email, the confirm button inside it.
    id: 'registration-new-coach',
    label: 'Registration received — a new coach (confirm inside)',
    subject: registrationEmailSubject(S.teamName, false),
    trigger: 'A new coach submits the public registration form signed out on the live site; their account waits for its email.',
    html: registrationConfirmationHtml({
      teamName: S.teamName, coachName: S.coachName, registrantName: S.coachName, divisionName: S.divisionName,
      tournamentName: S.tournamentName, contactEmail: S.contactEmail,
      registrationId: S.teamId, confirmUrl: 'https://fieldlogichq.com/auth/signup-confirm?link=sample',
    }),
  },
  {
    id: 'registration',
    label: 'Registration received — a coach with an account',
    subject: registrationEmailSubject(S.teamName, false),
    trigger: 'A signed-in coach (or one whose account is already confirmed) submits the public registration form.',
    html: registrationConfirmationHtml({
      teamName: S.teamName, coachName: S.coachName, registrantName: S.coachName, divisionName: S.divisionName,
      tournamentName: S.tournamentName, contactEmail: S.contactEmail,
      registrationId: S.teamId,
    }),
  },
  {
    // Register Your Existing Team, Stage 1b (C1): a team manager registered a Premium team. The email greets
    // them, and says the organizer's emails go to the head coach the portal named.
    id: 'registration-by-staff',
    label: 'Registration received — someone else is the head coach',
    subject: registrationEmailSubject(S.teamName, false),
    trigger: 'A team manager registers a Premium team whose head coach is someone else.',
    html: registrationConfirmationHtml({
      teamName: S.teamName, coachName: S.coachName, registrantName: 'Alex Morgan', headCoachElsewhere: true,
      divisionName: S.divisionName, tournamentName: S.tournamentName, contactEmail: S.contactEmail,
      registrationId: S.teamId,
    }),
  },
  {
    id: 'waitlist',
    label: 'Waitlisted',
    subject: 'Waitlist Confirmation - ' + S.teamName,
    trigger: 'Coach registers into a full division (or organizer sets status to waitlist).',
    html: waitlistConfirmationHtml({
      teamName: S.teamName, coachName: S.coachName, registrantName: S.coachName, divisionName: S.divisionName,
      tournamentName: S.tournamentName, contactEmail: S.contactEmail,
      registrationId: S.teamId,
    }),
  },
  {
    id: 'accepted-with-instructions',
    label: 'Team accepted — with payment instructions',
    subject: 'Your Team Has Been Accepted — ' + S.tournamentName,
    trigger: 'Organizer accepts the team AND has payment instructions set.',
    html: acceptanceHtml({
      teamName: S.teamName, coachName: S.coachName, divisionName: S.divisionName,
      tournamentName: S.tournamentName, teamId: S.teamId, contactEmail: S.contactEmail,
      coachEmail: S.coachEmail, paymentInstructions: S.paymentInstructions, feeLine: SAMPLE_FEE_LINE,
    }),
  },
  {
    id: 'accepted-no-instructions',
    label: 'Team accepted — no instructions set (fallback)',
    subject: 'Your Team Has Been Accepted — ' + S.tournamentName,
    trigger: 'Organizer accepts the team but left payment instructions blank.',
    html: acceptanceHtml({
      teamName: S.teamName, coachName: S.coachName, divisionName: S.divisionName,
      tournamentName: S.tournamentName, teamId: S.teamId, contactEmail: S.contactEmail,
      coachEmail: S.coachEmail, feeLine: SAMPLE_FEE_LINE,
    }),
  },
  {
    id: 'payment-recorded',
    label: 'Payment recorded',
    subject: 'Payment Recorded — ' + S.tournamentName,
    trigger: 'Organizer marks the team paid.',
    html: paymentConfirmationHtml({
      teamName: S.teamName, coachName: S.coachName, divisionName: S.divisionName,
      tournamentName: S.tournamentName, contactEmail: S.contactEmail, teamId: S.teamId,
      coachEmail: S.coachEmail,
    }),
  },
  {
    id: 'schedule-published',
    label: 'Schedule published',
    subject: 'Schedule Published — ' + S.tournamentName,
    trigger: 'Organizer publishes the schedule (Tournament Plus feature).',
    html: schedulePublishedHtml({
      tournamentName: S.tournamentName, coachName: S.coachName, divisions: [S.divisionName, 'U15'],
      scheduleUrl: PUBLIC + '/schedule', contactEmail: S.contactEmail, registrationId: S.teamId,
      coachEmail: S.coachEmail,
    }),
  },
  {
    id: 'game-day',
    label: 'Game-day reminder',
    subject: S.teamName + ': your first game at ' + S.tournamentName,
    trigger: 'Auto-scheduled — the evening before the team’s first game.',
    html: gameDayReminderHtml({
      teamName: S.teamName, coachName: S.coachName, tournamentName: S.tournamentName,
      firstGameLabel: 'Saturday, July 14 · 9:00 a.m.', location: 'Diamond 3, Memorial Park',
      opponentName: 'Milton Mavericks', portalUrl: PORTAL, contactEmail: S.contactEmail,
    }),
  },
  {
    id: 'rejection',
    label: 'Rejection',
    subject: 'Registration Update — ' + S.tournamentName,
    trigger: 'Organizer rejects the team.',
    html: rejectionHtml({
      teamName: S.teamName, coachName: S.coachName, divisionName: S.divisionName,
      tournamentName: S.tournamentName, contactEmail: S.contactEmail,
    }),
  },
  {
    id: 'premium-welcome',
    label: 'Premium Coaches Portal welcome',
    subject: 'Welcome to your Premium Coaches Portal — ' + S.teamName,
    trigger: 'Fires once when a coach completes the Premium checkout (provisioning).',
    html: teamWorkspaceWelcomeHtml({
      teamName: S.teamName,
      portalUrl: 'https://dev.fieldlogichq.ca/toronto-blue-jays-u13/coaches',
    }),
  },
  {
    id: 'results',
    label: 'Final results posted',
    subject: 'Final Results Posted - ' + S.tournamentName,
    trigger: 'Organizer completes the tournament (if results notifications are on).',
    html: tournamentResultsFinalizedHtml({
      tournamentName: S.tournamentName, coachName: S.coachName,
      resultsUrl: PUBLIC + '/standings', scheduleUrl: PUBLIC + '/schedule', teamsUrl: PUBLIC + '/teams',
      contactEmail: S.contactEmail, registrationId: S.teamId, coachEmail: S.coachEmail,
    }),
  },
];

const ORGANIZER_INITIATED: Preview[] = [
  {
    id: 'payment-reminder',
    label: 'Payment reminder',
    subject: 'Payment Reminder — ' + S.tournamentName,
    trigger: 'Organizer sends a reminder to unpaid teams (Tournament Plus).',
    html: paymentReminderHtml({
      teamName: S.teamName, coachName: S.coachName, divisionName: S.divisionName,
      tournamentName: S.tournamentName, amountDue: '$100.00', dueDate: 'June 19, 2026',
      paymentInstructions: S.paymentInstructions, contactEmail: S.contactEmail,
      registrationId: S.teamId, coachEmail: S.coachEmail,
    }),
  },
  {
    id: 'access-reminder',
    label: 'Resend access link',
    subject: 'Your FieldLogicHQ registration dashboard — ' + S.teamName,
    trigger: 'Organizer clicks “Resend access link” for a registration.',
    html: coachAccessReminderHtml({
      teamName: S.teamName, coachName: S.coachName, tournamentName: S.tournamentName,
      joinUrl: 'https://dev.fieldlogichq.ca/coaches/join?registrationId=' + S.teamId,
      loginUrl: 'https://dev.fieldlogichq.ca/auth/login',
    }),
  },
  {
    id: 'manual-add',
    label: 'Team added by organizer (manual / import)',
    subject: 'Team Registered - ' + S.teamName,
    trigger: 'Organizer adds or imports the team directly.',
    html: manualTeamRegistrationHtml({
      teamName: S.teamName, coachName: S.coachName, divisionName: S.divisionName,
      tournamentName: S.tournamentName, paymentStatus: 'pending', contactEmail: S.contactEmail,
      registrationId: S.teamId, coachEmail: S.coachEmail,
    }),
  },
  {
    id: 'invitation',
    label: 'The invitation — team added on an invite-only event (free plan, a coach’s event)',
    subject: INVITATION_EMAIL_WORDS.subject(S.teamName, S.tournamentName),
    trigger: 'The host adds the team with its coach’s email, or presses Resend the invitation (the free tournament tier, B3).',
    html: teamInvitationHtml({
      teamName: S.teamName, coachName: S.coachName, divisionName: S.divisionName,
      tournamentName: S.tournamentName, registrationId: S.teamId, coachEmail: S.coachEmail,
    }),
  },
  {
    id: 'announcement',
    label: 'Announcement (email channel)',
    subject: 'Gate times & parking',
    trigger: 'Organizer posts an announcement with the email channel on.',
    html: announcementHtml({
      title: 'Gate times & parking',
      body: 'Hi coaches,\n\nGates open at 7:30 a.m. Saturday. Park in Lot C and check in at the scorer’s table before your first game.\n\nSee you there!',
      tournamentName: S.tournamentName, contactEmail: S.contactEmail, coachEmail: S.coachEmail,
    }),
  },
];

// The organizer's own alert — not a coach email, shown here because Stage 1b changed what it names.
const TO_THE_ORGANIZER: Preview[] = [
  {
    id: 'organizer-new-registration',
    label: 'New registration — to the organizer',
    subject: `New Registration: ${S.teamName} (${S.divisionName})`,
    trigger: 'Any public registration. "Registered by" appears only when someone other than the head coach registered.',
    html: adminNotificationHtml({
      teamName: S.teamName, coachName: S.coachName, contactEmail: S.coachEmail,
      registeredBy: { name: 'Alex Morgan', email: 'alex@example.ca' },
      divisionName: S.divisionName, tournamentName: S.tournamentName,
      orgSlug: 'dev-test-org', tournamentId: S.teamId,
    }),
  },
];

// The two account emails, in the warm envelope (The first look, Stage 2a). The confirmation email's one changing line
// is its next step, so the trigger lists every door's.
const ACCOUNT: Preview[] = [
  {
    id: 'signup-verification',
    label: 'Confirm your email',
    subject: 'Confirm your FieldLogicHQ email',
    trigger: 'Any sign-up while email confirmation is on, and every "Send the link again". Shown for Start a team. '
      + 'The next step by door: ' + Object.values(VERIFICATION_NEXT_STEP).join(' · '),
    html: signupVerificationHtml({ verifyUrl: 'https://dev.fieldlogichq.ca/auth/signup-confirm?link=sample', firstName: 'Jordan', nextStep: 'team' }),
  },
  {
    id: 'password-reset',
    label: 'Reset your password',
    subject: 'Reset your FieldLogicHQ password',
    trigger: 'Forgot password, or support’s reset from the platform admin.',
    html: platformPasswordResetHtml('https://dev.fieldlogichq.ca/auth/reset-confirm?link=sample'),
  },
];

// A plan that ends on its renewal date (Plans end at the renewal date, Stage 1 Part C, G6), and the two plan emails that
// were missing here (the drawings' Asks tab): the "cancelled" email on the end date and the trial-ending email.
const ENDING_SAMPLE: EndingEmailFacts = {
  kind: 'ends_on', move: null, portal: false, orgName: 'Riverside Minor Ball', plan: 'tournament_plus', planLabel: 'Tournament Plus', door: 'owner',
  clickedAt: '2026-10-31T15:00:00Z', date: '2026-12-01T02:00:00Z', retentionUntil: '2027-03-01T02:00:00Z', tournaments: 3, trialing: false, pastDue: false,
  remindLater: true, daysLeft: 7, renewsAs: null, price: PLAN_BILLING_WORDS.plan.price(PLAN_CONFIG.tournament_plus.monthlyPrice, 'monthly'),
  keepUrl: 'https://dev.fieldlogichq.ca/riverside-minor-ball/admin/tournaments/settings/subscription?keep_plan=1',
  billingUrl: 'https://dev.fieldlogichq.ca/riverside-minor-ball/admin/tournaments/settings/subscription',
};
const PORTAL_ENDING: EndingEmailFacts = { ...ENDING_SAMPLE, portal: true, orgName: 'Toronto Blue Jays U13', plan: 'team', planLabel: 'Premium', tournaments: 0 };
// A move to the free plan that waits (Stage 2 Part C): what the date keeps and archives, as the band says it.
const MOVE_SAMPLE: EndingEmailFacts = {
  ...ENDING_SAMPLE,
  move: { target: PLAN_CONFIG.tournament.label, kept: ['Spring Classic 2027'], archived: ['Fall Invitational', 'Winter Cup'], fellBack: false, picked: true, choose: true },
};
const ending = (id: string, label: string, trigger: string, facts: EndingEmailFacts): Preview => {
  const out = endingEmail(facts);
  return { id, label, subject: out.subject, trigger, html: out.html };
};
const PLAN: Preview[] = [
  ending('plan-ends-on', 'Your plan ends on {date}', 'The click: an owner’s cancel, an operator’s (only when "Email the owner" is ticked), or a cancel in Stripe’s billing portal. Once per waiting cancel.', ENDING_SAMPLE),
  ending('plan-ends-on-past-due', 'Your plan ends on {date} (past due)', 'The same, when the last payment failed (Stage 3 F2): the date is not promised, because Stripe’s retries can end the plan sooner.', { ...ENDING_SAMPLE, pastDue: true }),
  ending('plan-ends-on-portal', 'Premium ends on {date} (Coaches Portal)', 'The same, for a Coaches Portal on Premium.', PORTAL_ENDING),
  ending('plan-ending-reminder', 'Seven days before the end', 'The daily job, once per waiting cancel; skipped when it was made with under seven days left or the plan was kept.', { ...ENDING_SAMPLE, kind: 'reminder' }),
  ending('plan-ending-reminder-portal', 'Seven days before Premium ends (Coaches Portal)', 'The same, for a Coaches Portal on Premium.', { ...PORTAL_ENDING, kind: 'reminder' }),
  ending('plan-kept', 'Your plan will renew', 'Keep {Plan} (the owner’s, or the operator’s when ticked), or Renew in Stripe’s billing portal.', { ...ENDING_SAMPLE, kind: 'kept' }),
  ending('plan-kept-portal', 'Premium will renew (Coaches Portal)', 'Keep Premium, or Renew in Stripe’s billing portal, for a Coaches Portal.',
    { ...PORTAL_ENDING, kind: 'kept', price: PLAN_BILLING_WORDS.plan.price(PLAN_CONFIG.team.monthlyPrice, 'monthly') }),
  ending('plan-kept-cheaper', 'Your plan will renew as a cheaper plan', 'Keep {Plan} when a cheaper-plan move the cancel set aside came back (G1).',
    { ...ENDING_SAMPLE, kind: 'kept', orgName: 'Falcons Community Club', plan: 'club_large', planLabel: PLAN_CONFIG.club_large.label, renewsAs: PLAN_CONFIG.club.label, price: PLAN_BILLING_WORDS.plan.price(PLAN_CONFIG.club.monthlyPrice, 'monthly') }),
  ending('plan-downgrade-scheduled', 'Your move to the free plan is scheduled', 'The click: an owner’s move from a paid plan to the free plan, waiting for the renewal date. Once per waiting move; the daily job sends it late if it failed.', MOVE_SAMPLE),
  ending('plan-downgrade-reminder', 'Seven days before the move', 'The daily job, once per waiting move; skipped when it was made with under seven days left or kept. Names what the date keeps then.',
    { ...MOVE_SAMPLE, kind: 'reminder', move: { ...MOVE_SAMPLE.move!, kept: ['Winter Cup'], archived: ['Fall Invitational'], fellBack: true } }),
  ending('plan-downgraded', 'Now on the free plan', 'The date of the move (or the click, with no paid period to wait for). Once per move.',
    { ...MOVE_SAMPLE, kind: 'moved', date: '2026-12-01T02:00:00Z' }),
  ending('plan-kept-move', 'Your plan will renew (the move is called off)', 'Keep {Plan} over a waiting move to the free plan, or Renew in Stripe’s billing portal.', { ...MOVE_SAMPLE, kind: 'kept' }),
  {
    id: 'cancellation-confirmation', label: 'Plan ended', subject: 'Tournament Plus for Riverside Minor Ball has ended',
    trigger: 'The end date (or End now): the plan has ended. Its data date counts from the end date.',
    html: cancellationConfirmationHtml({ orgName: 'Riverside Minor Ball', planLabel: 'Tournament Plus', retentionUntil: 'February 28, 2027', retainedTournaments: 3, resubscribeUrl: 'https://dev.fieldlogichq.ca/riverside-minor-ball/admin/tournaments/settings/subscription' }),
  },
  {
    id: 'team-workspace-cancelled', label: 'Premium ended (Coaches Portal)', subject: 'Premium for your Toronto Blue Jays U13 Coaches Portal has ended',
    trigger: 'The end date (or End now) for a Coaches Portal on Premium.',
    html: teamWorkspaceCancelledHtml({ workspaceName: 'Toronto Blue Jays U13', resubscribeUrl: 'https://dev.fieldlogichq.ca/coaches/start', retentionUntil: 'February 28, 2027' }),
  },
  {
    id: 'trial-ending', label: 'Trial ending', subject: 'Your Tournament Plus trial ends November 30, 2026',
    trigger: 'Stripe, three days before a trial ends — never while a cancel waits (G5).',
    html: trialEndingHtml({ orgName: 'Riverside Minor Ball', planLabel: 'Tournament Plus', trialEndDate: 'November 30, 2026', billingUrl: 'https://dev.fieldlogichq.ca/riverside-minor-ball/admin/tournaments/settings/subscription' }),
  },
];

// ── A tournament's emails wear its page's look (Public tournament pages, Ask 12; drawing
// https://claude.ai/artifact/XoAHFvBHaZPk8NtaJaeH7C). The band through the same two calls the send makes
// (`resolveTournamentLook` → `tournamentBandFacts`), on the accepted email with Pay now: one lime, the dashboard quiet.
// No logo here (none is uploaded in a preview), so each band shows the tournament's initials.
const LOOK_ORG = {
  planId: 'club', subscriptionStatus: 'active', enabledAddons: [],
  themePreset: 'forest', themePrimary: undefined, themeAccent: undefined, themeFont: 'dm-serif',
  logoUrl: null, tournamentLookPolicy: 'club_default',
} as unknown as LookOrg;
const NO_COLOURS: LookTournament = { themePreset: null, themePrimary: null, themeAccent: null, themeFont: null, logoUrl: null };
const ORGANIZER = 'Riverside Minor Ball';
// A sample tournament's own saved colours (the drawing's): data an organizer typed, not our UI's.
const SAMPLE_PINK = '#E0457B'; /* token-exempt: a sample tournament's saved colour, data not UI */
const SAMPLE_PINK_SOFT = '#FFD1E0'; /* token-exempt: a sample tournament's saved accent, data not UI */
const SAMPLE_PALE_GOLD = '#F2D16B'; /* token-exempt: the drawing's pale gold, a tournament's saved colour */
const LONG_NAME = 'The Greater Toronto Area Fall Invitational Classic for U11 to U15 Girls 2027';

function lookCase(id: string, label: string, trigger: string, org: LookOrg, t: LookTournament, tournamentName = S.tournamentName): Preview {
  const band = tournamentBandFacts(resolveTournamentLook(org, t), { tournament: tournamentName, organizer: ORGANIZER }, null);
  return {
    id, label, trigger,
    subject: 'Your Team Has Been Accepted — ' + S.teamName,
    html: acceptanceHtml({
      teamName: S.teamName, coachName: S.coachName, divisionName: S.divisionName, tournamentName, teamId: S.teamId,
      contactEmail: S.contactEmail, coachEmail: S.coachEmail, feeLine: SAMPLE_FEE_LINE,
      paymentInstructions: S.paymentInstructions, payUrl: 'https://dev.fieldlogichq.ca/pay/sample',
    }, band),
  };
}

const TOURNAMENT_LOOK: Preview[] = [
  lookCase('look-club', 'A club tournament with no colours of its own: the club’s band',
    'A Club-plan event under “Use the club’s look by default”, nothing saved on the event.', LOOK_ORG, NO_COLOURS),
  lookCase('look-own', 'A club tournament with its own colours',
    'The same club, the event saved its own pink: its own colours (or the club’s under “Always the club’s look”).',
    LOOK_ORG, { ...NO_COLOURS, themePrimary: SAMPLE_PINK, themeAccent: SAMPLE_PINK_SOFT }),
  lookCase('look-plus-plain', 'Tournament Plus, no colours saved: the page’s navy band',
    'A Tournament Plus event with nothing saved wears its page’s FieldLogicHQ navy band with its initials (ruled 2026-11-28).',
    { ...LOOK_ORG, planId: 'tournament_plus' } as LookOrg, NO_COLOURS),
  lookCase('look-free', 'A free event: the plain card',
    'The free plan has no tournament branding: no band. The From and the Reply-To are the organizer’s all the same.',
    { ...LOOK_ORG, planId: 'tournament' } as LookOrg, { ...NO_COLOURS, themePrimary: SAMPLE_PINK }),
  lookCase('look-pale-gold', 'A pale gold band: the name turns near-black',
    'An event whose colour is too pale for white words: the fill is kept, the name and initials go near-black, a darker rule.',
    LOOK_ORG, { ...NO_COLOURS, themePrimary: SAMPLE_PALE_GOLD }),
  lookCase('look-long-name', 'A long name wraps in full',
    'A 76-character tournament name: the band grows a line; nothing is cut.', LOOK_ORG,
    { ...NO_COLOURS, themePrimary: SAMPLE_PINK, themeAccent: SAMPLE_PINK_SOFT }, LONG_NAME),
  // Part 3 (owner 2026-11-29): with "Communication with coaches" off and no public contact, the two emails that always
  // named someone name no one, never our support address.
  {
    id: 'look-no-contact-accepted', label: 'No contact at all: the accepted email names none',
    trigger: '“Communication with coaches” off and no public contact: no “Questions?” line, and a reply reaches no one.',
    subject: 'Your Team Has Been Accepted — ' + S.teamName,
    html: acceptanceHtml({
      teamName: S.teamName, coachName: S.coachName, divisionName: S.divisionName, tournamentName: S.tournamentName, teamId: S.teamId,
      coachEmail: S.coachEmail, feeLine: SAMPLE_FEE_LINE, paymentInstructions: S.paymentInstructions,
    }, tournamentBandFacts(resolveTournamentLook(LOOK_ORG, NO_COLOURS), { tournament: S.tournamentName, organizer: ORGANIZER }, null)),
  },
  {
    id: 'look-no-contact-declined', label: 'No contact at all: the declined email has no button',
    trigger: 'The same: no “Contact the organizer” button, and no “reach out” with nobody to reach.',
    subject: 'Registration Update — ' + S.teamName,
    html: rejectionHtml({
      teamName: S.teamName, coachName: S.coachName, divisionName: S.divisionName, tournamentName: S.tournamentName,
    }, tournamentBandFacts(resolveTournamentLook(LOOK_ORG, NO_COLOURS), { tournament: S.tournamentName, organizer: ORGANIZER }, null)),
  },
];

function EmailCard({ p }: { p: Preview }) {
  return (
    <section id={p.id} style={{ marginBottom: '2.5rem', scrollMarginTop: '1rem' }}>
      <div style={{ marginBottom: '0.5rem' }}>
        <div style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#D9F99D' }}>{p.label}</div>
        <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#f1f5f9', marginTop: '0.15rem' }}>Subject: {p.subject}</div>
        <div style={{ fontSize: '0.8rem', color: 'rgba(241,245,249,0.5)', marginTop: '0.15rem' }}>{p.trigger}</div>
      </div>
      <iframe
        srcDoc={p.html}
        title={p.label}
        style={{ width: '100%', height: '640px', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', background: '#fff' }}
      />
    </section>
  );
}

export default function CoachEmailPreviewPage() {
  if (process.env.NODE_ENV === 'production') notFound();

  const groups: Array<{ title: string; note: string; items: Preview[] }> = [
    { title: 'Automatic — fired by organizer actions', note: 'These send on their own when the organizer acts (accept, mark paid, publish, complete).', items: AUTOMATIC },
    { title: 'Organizer-initiated', note: 'These only send when the organizer chooses to send them.', items: ORGANIZER_INITIATED },
    { title: 'A tournament’s look', note: 'Every email to a team wears the event page’s band; here on the accepted email. From “Riverside Minor Ball via FieldLogicHQ”, replies to the tournament’s contact.', items: TOURNAMENT_LOOK },
    { title: 'To the organizer', note: 'Not a coach email: what the organizer receives about a registration.', items: TO_THE_ORGANIZER },
    { title: 'Account emails', note: 'Everyone’s: confirming a new account and resetting a password. They wear the warm envelope.', items: ACCOUNT },
    { title: 'Plan and billing', note: 'To the owner: a plan that ends on its renewal date, its reminder, keeping it, and the plan’s end.', items: PLAN },
  ];

  return (
    <div style={{ maxWidth: 820, margin: '0 auto', padding: '2rem 1.25rem 4rem', color: '#f1f5f9', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 0.35rem' }}>Coach email preview</h1>
      <p style={{ color: 'rgba(241,245,249,0.6)', fontSize: '0.9rem', margin: '0 0 0.75rem', lineHeight: 1.55 }}>
        Every coach-facing email rendered with sample data — for review only (nothing is sent). Dev-only.
      </p>
      <nav style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem 0.75rem', fontSize: '0.82rem', marginBottom: '2rem' }}>
        {[...AUTOMATIC, ...ORGANIZER_INITIATED, ...TOURNAMENT_LOOK, ...TO_THE_ORGANIZER].map(p => (
          <a key={p.id} href={'#' + p.id} style={{ color: '#D9F99D', textDecoration: 'none' }}>{p.label}</a>
        ))}
      </nav>

      {groups.map(g => (
        <div key={g.title}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '1.5rem 0 0.25rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1.25rem' }}>{g.title}</h2>
          <p style={{ color: 'rgba(241,245,249,0.45)', fontSize: '0.8rem', margin: '0 0 1.5rem' }}>{g.note}</p>
          {g.items.map(p => <EmailCard key={p.id} p={p} />)}
        </div>
      ))}
    </div>
  );
}
