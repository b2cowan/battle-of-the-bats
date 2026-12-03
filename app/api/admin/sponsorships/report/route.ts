import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { requireSponsorships } from '@/lib/club-sponsorships-auth';
import { resolveFiscalYear } from '@/lib/club-fiscal-year-server';
import { fiscalYearOf } from '@/lib/club-fiscal-year';
import { tournamentSponsorsShow } from '@/lib/club-sponsorships';
import { readSponsorReport } from '@/lib/club-sponsor-counting-server';
import { reportYears } from '@/lib/club-sponsor-report';
import { tournamentToday } from '@/lib/timezone';

/**
 * SPONSORSHIPS › REPORT (Club Website Enhancements Stage 5, Session 5C; drawing tab 6; S10, S11, S17). One fiscal year's
 * sponsor counts through the Year pill, for whoever holds Sponsorships. It only READS: there is no write here, on any
 * year, so a locked year has nothing to offer. The rules are lib/club-sponsor-report.ts; the sum is mig 593's.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const gate = await requireSponsorships(req);
  if ('failure' in gate) return gate.failure;
  const org = gate.ctx.org;
  const today = tournamentToday(new Date());
  const { setting, year } = await resolveFiscalYear(req, org.id, today);
  const current = fiscalYearOf(today, setting).key === year.key;
  const read = await readSponsorReport(org.id, { ...year, current }, today, tournamentSponsorsShow(org.planId));
  return NextResponse.json({
    year: { key: year.key, name: year.name, current },
    years: reportYears(setting, today, year.key, read.report.beganOn),
    report: read.report,
    today,
  });
}, { route: '/api/admin/sponsorships/report' });
