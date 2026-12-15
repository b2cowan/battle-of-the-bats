import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { forbidden, getAuthContextWithScope, unauthorized } from '@/lib/api-auth';
import { canOpenModule } from '@/lib/member-access';
import { loadFiscalSetting } from '@/lib/club-fiscal-year-server';
import { withoutClosings } from '@/lib/club-fiscal-year';

/**
 * GET /api/admin/club-books/fiscal-years?orgSlug= — the club's fiscal years WITHOUT who closed them or the closings
 * (`withoutClosings`): what a staff window needs to say whether a day it is about to record falls in a closed year, and
 * which (Online payments Stage 4, C3: the hand-refund windows on the house league desk, Events and a tournament team's
 * payments say, under the date, that the record keeps the day and the book line goes on today). A member who can open one
 * of those three areas (or Accounting) reads it; a year's name and its days carry no money and no person. The writes
 * check the year again on the server.
 * → 200 `{ fiscal: FiscalSetting }`.
 */
export const GET = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (!canOpenModule(ctx, ctx.org, 'module_house_league') && !canOpenModule(ctx, ctx.org, 'module_events')
    && !canOpenModule(ctx, ctx.org, 'module_tournaments') && !canOpenModule(ctx, ctx.org, 'module_accounting')) return forbidden();
  return NextResponse.json({ fiscal: withoutClosings(await loadFiscalSetting(ctx.org.id)) });
}, { route: '/api/admin/club-books/fiscal-years' });
