import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll } from './supabase-paging';
import { captureError } from './observability';
import type { FiscalYear } from './club-fiscal-year';
import type { CountingLine } from './club-sponsor-counting';

/**
 * SPONSOR COUNTING — WHAT THE CLUB READS (Club Website Enhancements Stage 5; plan §7 "Stage 5 asks S1–S18, RULED
 * 2026-12-03"). Session 5B reads only the Sponsors tab's one quiet line: the day counting began for the club and the clicks
 * counted in its current fiscal year. The report's read (5C) joins here.
 *
 * Nothing about a visitor exists to read: the tally is a count per sponsor, page, Toronto day and kind (mig 591).
 */

/** The line, or null when it could not be read — a quiet line never costs the Sponsors tab its read (/review 5B). */
export async function readCountingLine(orgId: string, year: Pick<FiscalYear, 'firstDay' | 'lastDay'>): Promise<CountingLine | null> {
  try {
    return await readCountingLineOrThrow(orgId, year);
  } catch (err) {
    await captureError(err, { route: '/api/admin/sponsorships', method: 'GET', severity: 'warning', source: 'server' });
    return null;
  }
}

async function readCountingLineOrThrow(orgId: string, year: Pick<FiscalYear, 'firstDay' | 'lastDay'>): Promise<CountingLine> {
  const [began, clicks] = await Promise.all([
    supabaseAdmin.from('club_sponsor_counting').select('began_on').eq('org_id', orgId).maybeSingle(),
    // A busy club's year is more than one page of rows; ordered on the unique key so a page boundary never repeats a row.
    fetchAll<{ n: number }>((from, to) => supabaseAdmin.from('club_sponsor_counts').select('n')
      .eq('org_id', orgId).eq('kind', 'click').gte('day', year.firstDay).lte('day', year.lastDay)
      .order('sponsor_id').order('surface').order('target_id').order('day')
      .range(from, to)),
  ]);
  if (began.error) throw began.error;
  const beganOn = (began.data?.began_on as string | undefined) ?? null;
  return { beganOn, clicks: clicks.reduce((sum, r) => sum + r.n, 0), beganBeforeYear: !!beganOn && beganOn < year.firstDay };
}
