import { NextRequest, NextResponse } from 'next/server';
import { getAuthContextWithScope, forbidden, scopeGuard, unauthorized } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { canManageRegistrations } from '@/lib/registration-access';
import { hasPlanFeature, requiresTournamentPlusCopy } from '@/lib/plan-features';
import { supabaseAdmin } from '@/lib/supabase-admin';
import ExcelJS from 'exceljs';
import {
  getTournamentRegistrationFieldAnswersForRegistrations,
  getTournamentRegistrationFields,
} from '@/lib/db';
import { writePlatformEvent } from '@/lib/platform-events';
import { withObservability } from '@/lib/observability';
import { tournamentToday } from '@/lib/timezone';
import { tournamentTracksPayments } from '@/lib/tournament-payments-tracked';
import { listPaymentsByTournament } from '@/lib/team-payments-server';
import { ourTournamentTeamIds } from '@/lib/club-own-tournament-team';
import { lowerEntryRow } from '@/lib/tournament-teams';
import { exportAnswerColumns, exportAnswerValue } from '@/lib/registration-answers';

type RouteParams = { params: Promise<{ tournamentId: string }> };

type TeamExportRow = {
  id: string;
  name: string;
  coach: string | null;
  email: string | null;
  status: string | null;
  payment_status: string | null;
  deposit_paid: number | null;
  total_paid: number | null;
  registered_at: string | null;
  waitlist_position: number | null;
  division_id: string | null;
  /** 12c (mig 382): the entry lowered by part refunds. */
  entry_lowered: number | null;
};

type FeeRow = {
  deposit_amount: number | null;
  deposit_due_date: string | null;
  total_fee_amount: number | null;
  total_fee_due_date: string | null;
};

type TournamentExportRow = FeeRow & {
  id: string;
  name: string;
  org_id: string | null;
  fee_schedule_mode: string | null;
  settings: unknown;
};

type DivisionExportRow = FeeRow & {
  id: string;
  name: string;
};

function csvCell(value: unknown) {
  const text = value == null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function effectiveFee(team: TeamExportRow, tournament: TournamentExportRow, divisions: Map<string, DivisionExportRow>): FeeRow {
  const group = team.division_id ? divisions.get(team.division_id) : null;
  // 12c: the team's entry, lowered by its part refunds.
  if (tournament.fee_schedule_mode === 'division' && group?.total_fee_amount != null) {
    return lowerEntryRow(group, team.entry_lowered);
  }
  return lowerEntryRow(tournament, team.entry_lowered);
}

function paymentReadinessStatus(team: TeamExportRow, fee: FeeRow, today: string) {
  const depositPaid = Number(team.deposit_paid ?? 0);
  const totalPaid = Number(team.total_paid ?? 0);
  if (!fee.total_fee_amount) return 'No schedule';
  if (totalPaid >= Number(fee.total_fee_amount)) return 'Paid';
  if (fee.total_fee_due_date && today > fee.total_fee_due_date) return 'Past due';
  if (fee.deposit_amount && fee.deposit_due_date && today > fee.deposit_due_date && depositPaid < Number(fee.deposit_amount)) return 'Past due';
  if (fee.deposit_amount && depositPaid >= Number(fee.deposit_amount)) return 'Deposit paid';
  return 'Pending';
}

function paymentDue(team: TeamExportRow, fee: FeeRow) {
  const depositPaid = Number(team.deposit_paid ?? 0);
  const totalPaid = Number(team.total_paid ?? 0);
  if (!fee.total_fee_amount || totalPaid >= Number(fee.total_fee_amount)) return { amount: '', dueDate: '' };
  if (fee.deposit_amount && depositPaid < Number(fee.deposit_amount)) {
    return {
      amount: Math.max(Number(fee.deposit_amount) - depositPaid, 0),
      dueDate: fee.deposit_due_date ?? '',
    };
  }
  return {
    amount: Math.max(Number(fee.total_fee_amount) - totalPaid, 0),
    dueDate: fee.total_fee_due_date ?? '',
  };
}

export const GET = withObservability(async (req: NextRequest, { params }: RouteParams) => {
  const orgSlug = req.nextUrl.searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_tournaments')) return forbidden();
  // ⚖ Owner 2026-11-11 (Board Ready W2 fix E, sweep 3 finding 5): the file carries every team's contact email and payment
  // amounts, so it asks what the sibling actions (bulk, reminders, resend, import) ask. Tournament staff keep the team
  // list on the Teams screen for schedule and check-in, not the download.
  if (!canManageRegistrations(ctx.role, ctx.capabilities)) return forbidden();

  const { tournamentId } = await params;
  const denied = scopeGuard(ctx, tournamentId);
  if (denied) return denied;

  const { data: tournament, error: tournamentError } = await supabaseAdmin
    .from('tournaments')
    .select('id, name, org_id, fee_schedule_mode, deposit_amount, deposit_due_date, total_fee_amount, total_fee_due_date, settings')
    .eq('id', tournamentId)
    .maybeSingle<TournamentExportRow>();

  if (tournamentError) return NextResponse.json({ error: tournamentError.message }, { status: 500 });
  if (!tournament || tournament.org_id !== ctx.org.id) return forbidden();

  await writePlatformEvent({
    eventType: 'tournament_plus_feature_used',
    source: 'app',
    orgId: ctx.org.id,
    actorUserId: ctx.user.id,
    actorEmail: ctx.user.email,
    planId: ctx.org.planId,
    metadata: { feature: 'registration_export', tournamentId, status: 'attempted' },
  });

  if (!hasPlanFeature(ctx.org.planId, 'registration_export')) {
    return NextResponse.json({ error: requiresTournamentPlusCopy('registration_export') }, { status: 403 });
  }

  const [{ data: teams, error: teamsError }, { data: divisions, error: groupsError }, fields] = await Promise.all([
    supabaseAdmin
      .from('teams')
      .select('id, name, coach, email, status, payment_status, deposit_paid, total_paid, registered_at, waitlist_position, division_id, entry_lowered')
      .eq('tournament_id', tournamentId)
      .order('registered_at', { ascending: true }),
    supabaseAdmin
      .from('divisions')
      .select('id, name, deposit_amount, deposit_due_date, total_fee_amount, total_fee_due_date')
      .eq('tournament_id', tournamentId),
    // F1: archived questions too — a column for each one a team answered, after the current questions.
    getTournamentRegistrationFields(tournamentId, { includeArchived: true }),
  ]);

  if (teamsError) return NextResponse.json({ error: teamsError.message }, { status: 500 });
  if (groupsError) return NextResponse.json({ error: groupsError.message }, { status: 500 });

  const typedTeams = (teams ?? []) as TeamExportRow[];
  const typedDivisions = (divisions ?? []) as DivisionExportRow[];
  const groupMap = new Map(typedDivisions.map(group => [group.id, group.name]));
  const groupFeeMap = new Map(typedDivisions.map(group => [group.id, group]));
  const answers = await getTournamentRegistrationFieldAnswersForRegistrations(typedTeams.map(team => team.id));
  const answersByRegistration = new Map<string, Map<string, typeof answers[number]>>();
  for (const answer of answers) {
    const registrationAnswers = answersByRegistration.get(answer.registrationId) ?? new Map();
    registrationAnswers.set(answer.fieldId, answer);
    answersByRegistration.set(answer.registrationId, registrationAnswers);
  }
  // The current questions, then each archived one a team answered (F1); a file answer is "Attached", never its key (F2).
  const answerColumns = exportAnswerColumns(fields, answers);

  // "Not tracked here": the export has no payment columns at all (owner 2026-10-13).
  const tracksPayments = tournamentTracksPayments(tournament.settings);
  const headers = [
    'Team name',
    'Division',
    'Status',
    'Contact name',
    'Email',
    'Phone',
    'Registered at',
    ...(tracksPayments ? [
      'Payment status',
      'Deposit paid',
      'Total paid',
      'Last payment date',
      'Payment readiness status',
      'Amount due',
      'Payment due date',
    ] : []),
    'Waitlist position',
    ...answerColumns.map(column => column.heading),
  ];

  const today = tournamentToday();
  // Our own team owes no entry fee (owner 2026-10-21), whatever the event charges: it reads "No fee" and owes 0.
  const ourTeams = tracksPayments ? await ourTournamentTeamIds(tournamentId) : new Set<string>();
  // The day of the team's latest dated payment (mig 345); an "Earlier payment" has no day, so a team with only that is blank.
  const paymentsByTeam = tracksPayments ? await listPaymentsByTournament(tournamentId) : new Map();
  const lastPaymentDay = (teamId: string): string => {
    // A payment wholly refunded by hand stays posted (Stage 4 C4) but is no longer a payment the team made.
    const days = ((paymentsByTeam.get(teamId) ?? []) as Array<{ paidOn: string | null; amount: number; refundedAmount?: number }>)
      .filter(p => p.amount - (p.refundedAmount ?? 0) > 0)
      .map(p => p.paidOn).filter((d): d is string => Boolean(d)).sort();
    return days.length ? days[days.length - 1] : '';
  };
  const rows = typedTeams.map(team => {
    const fee = effectiveFee(team, tournament, groupFeeMap);
    const due = ourTeams.has(team.id) ? { amount: 0, dueDate: '' } : paymentDue(team, fee);
    return [
      team.name,
      team.division_id ? groupMap.get(team.division_id) ?? '' : '',
      team.status ?? '',
      team.coach ?? '',
      team.email ?? '',
      '',
      team.registered_at ?? '',
      ...(tracksPayments ? [
        ourTeams.has(team.id) ? 'No fee' : team.payment_status ?? '',
        team.deposit_paid ?? '',
        team.total_paid ?? '',
        lastPaymentDay(team.id),
        ourTeams.has(team.id) ? 'No fee' : paymentReadinessStatus(team, fee, today),
        due.amount,
        due.dueDate,
      ] : []),
      team.waitlist_position ?? '',
      ...answerColumns.map(column => exportAnswerValue(answersByRegistration.get(team.id)?.get(column.fieldId))),
    ];
  });

  await writePlatformEvent({
    eventType: 'tournament_plus_feature_used',
    source: 'app',
    orgId: ctx.org.id,
    actorUserId: ctx.user.id,
    actorEmail: ctx.user.email,
    planId: ctx.org.planId,
    metadata: { feature: 'registration_export', tournamentId, status: 'completed', rowCount: typedTeams.length },
  });

  const format = req.nextUrl.searchParams.get('format') ?? 'xlsx';
  const slug = tournament.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tournament';
  const date = tournamentToday();

  if (format === 'xlsx') {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'FieldLogicHQ';
    workbook.created = new Date();
    const ws = workbook.addWorksheet('Registrations');

    const headerRow = ws.addRow(headers);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };

    rows.forEach(row => ws.addRow(row.map(cell => (cell == null ? '' : cell))));

    ws.columns.forEach((col, i) => {
      const headerLen = (headers[i] ?? '').length;
      let maxData = 0;
      rows.forEach(r => { const l = String(r[i] ?? '').length; if (l > maxData) maxData = l; });
      col.width = Math.min(Math.max(headerLen, maxData) + 2, 60);
    });
    ws.views = [{ state: 'frozen', ySplit: 1 }];

    const buffer = await workbook.xlsx.writeBuffer();
    return new Response(buffer as ArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${slug}-registrations-${date}.xlsx"`,
      },
    });
  }

  // Default: CSV
  const csv = [headers, ...rows].map(row => row.map(csvCell).join(',')).join('\n');
  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${slug}-registrations-${date}.csv"`,
    },
  });
}, { route: '/api/admin/tournaments/[tournamentId]/registrations/export' });
