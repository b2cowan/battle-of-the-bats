import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { refused, requireSponsorships } from '@/lib/club-sponsorships-auth';
import { resolveFiscalYear } from '@/lib/club-fiscal-year-server';
import { fiscalYearOf } from '@/lib/club-fiscal-year';
import { tournamentSponsorsShow } from '@/lib/club-sponsorships';
import { SPONSORSHIPS_WORDS as W } from '@/lib/club-sponsorships-words';
import { readSettings } from '@/lib/club-sponsorships-server';
import { offerContactOf } from '@/lib/club-sponsorship-deal-actions';
import { readSponsorReport } from '@/lib/club-sponsor-counting-server';
import { buildSponsorPage, reportYears } from '@/lib/club-sponsor-report';
import { tournamentToday } from '@/lib/timezone';
import { isUuid } from '@/lib/utils';

/**
 * THE SPONSOR'S ONE PAGE (Club Website Enhancements Stage 5, Session 5C; drawing tab 7; S12 A, S18 A). One sponsor's own
 * totals per page for one fiscal year, the club's name and the business's name, and the club's own contact for the byline
 * (the contact for sponsors from Setup, else the club's public one — the address the offer email already gave the
 * business; NEVER the person who pressed Print). It names no other sponsor, no person, no time of day and no visitor.
 * The product sends nothing: the club prints it or saves it as a PDF. A read only.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request, { params }: { params: Promise<{ sponsorId: string }> }) => {
  const gate = await requireSponsorships(req);
  if ('failure' in gate) return gate.failure;
  const { sponsorId } = await params;
  if (!isUuid(sponsorId)) return refused(W.say.notFound, 404, 'not_found');
  const org = gate.ctx.org;
  const today = tournamentToday(new Date());
  const { setting, year } = await resolveFiscalYear(req, org.id, today);
  const current = fiscalYearOf(today, setting).key === year.key;
  const [read, contact] = await Promise.all([
    readSponsorReport(org.id, { ...year, current }, today, tournamentSponsorsShow(org.planId)),
    readSettings(org.id).then(settings => offerContactOf(org.id, settings)),
  ]);
  const sponsor = read.sponsors.find(s => s.id === sponsorId);
  if (!sponsor) return refused(W.say.notFound, 404, 'not_found');
  const row = [...read.report.counted, ...read.report.notCounted].find(r => r.sponsorId === sponsorId) ?? null;
  const page = buildSponsorPage(row, read.totals.filter(t => t.sponsorId === sponsorId), read.targets, year, today);
  return NextResponse.json({
    year: { key: year.key, name: year.name, current },
    years: reportYears(setting, today, year.key, read.report.beganOn),
    sponsor: { id: sponsor.id, name: sponsor.name },
    since: row?.since ?? null,
    beganOn: read.report.beganOn,
    page,
    club: { name: org.name, contact },
    today,
  });
}, { route: '/api/admin/sponsorships/report/[sponsorId]' });
