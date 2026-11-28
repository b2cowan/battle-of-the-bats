import 'server-only';
import { sendEmail, paymentConfirmationHtml, coachEmailBlock, resolveCoachRecipient } from '@/lib/email';
import { supabaseAdmin, getOrgOwnerEmail } from '@/lib/supabase-admin';
import { resolveTournamentContactEmail } from '@/lib/db';
import { notify } from '@/lib/notify';
import { notifyTeamCoaches } from '@/lib/team-coach-notices';
import { TEAM_COACH_WORDS } from '@/lib/team-coach-notice-plan';
import { tournamentTracksPayments } from '@/lib/tournament-payments-tracked';
import { tournamentMailFaceFor, type TournamentMailFace, type TournamentMailOrg } from '@/lib/club-email-context';

/**
 * A TEAM'S FEE IS NOW PAID IN FULL — the three things that follow it (the one place).
 *
 * The coach's confirmation email (unless the host switched it off), the host's own bell, and the coach's bell. Called when a
 * payment is what COMPLETES the fee (`PaymentOutcome.becamePaid`): the Teams window's Record and Mark paid, and the bulk and
 * check-in doors keep their own rules about which of the three they send. A part payment tells nobody, as before.
 * "Not tracked here" records no payment anywhere, the bell included (owner 2026-10-13).
 */
export async function announceTeamPaid(
  ctx: { org: TournamentMailOrg & { slug: string }; user: { id: string } },
  teamId: string,
  paidTotal: number | null,
  /** The event's face when the caller already read it for its batch (the Teams edit); absent → read here, once. */
  knownFace?: TournamentMailFace | null,
): Promise<void> {
  const { data: team } = await supabaseAdmin
    .from('teams').select('id, name, coach, email, coach_email, division_id, tournament_id').eq('id', teamId).maybeSingle();
  if (!team) return;
  const { data: tournament } = await supabaseAdmin
    .from('tournaments').select('name, org_id, settings').eq('id', team.tournament_id).maybeSingle();
  const { data: division } = team.division_id
    ? await supabaseAdmin.from('divisions').select('name').eq('id', team.division_id).maybeSingle()
    : { data: null };
  const settings = tournament?.settings ?? null;

  if (tournamentTracksPayments(settings)) {
    await notifyTeamCoaches({
      registrationIds: [team.id],
      eventType: 'team_coach_payment_recorded',
      compose: c => TEAM_COACH_WORDS.paymentRecorded(c, paidTotal ?? undefined),
      excludeUserIds: [ctx.user.id],
    });
  }

  if (!coachEmailBlock(settings, 'payment', team)) {
    const [contactEmail, face] = await Promise.all([
      (tournament?.org_id ? getOrgOwnerEmail(tournament.org_id) : Promise.resolve(undefined))
        .then(owner => resolveTournamentContactEmail(team.tournament_id, owner ?? null, 'coach'))
        .then(c => c ?? undefined),
      knownFace !== undefined ? knownFace : tournamentMailFaceFor(team.tournament_id, ctx.org),
    ]);
    await sendEmail(resolveCoachRecipient(team), `Payment Recorded — ${team.name}`, paymentConfirmationHtml({
      teamName: team.name,
      coachName: team.coach,
      divisionName: division?.name ?? 'Division',
      tournamentName: tournament?.name ?? 'Tournament',
      teamId: team.id,
      coachEmail: team.email,
      contactEmail,
    }, face?.club), { kind: 'tournament_payment_recorded', orgId: ctx.org.id, askedBy: ctx.user.id, ...face?.sendOpts });
  }

  notify({
    orgId: ctx.org.id,
    tournamentId: team.tournament_id,
    eventType: 'payment_received',
    title: `Payment received: ${team.name}`,
    body: 'Team payment recorded as paid',
    link: `/${ctx.org.slug}/admin/tournaments/registrations?tournamentId=${team.tournament_id}`,
    excludeUserIds: [ctx.user.id],
  }).catch(console.error);
}
