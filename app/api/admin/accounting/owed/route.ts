import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveClubMoney } from '@/lib/club-money-route';
import { canOpenRepMoney } from '@/lib/member-access';
import { teamIdsInScope } from '@/lib/club-team-route';
import { loadClubLoop, teamsWithTheClub } from '@/lib/club-money-reads';
import { leagueOwing } from '@/lib/club-band-read';
import { houseLeagueAccess } from '@/lib/house-league-access';
import { buildOwedList } from '@/lib/club-owed-list';
import { tournamentToday } from '@/lib/timezone';

/**
 * GET /api/admin/accounting/owed?orgSlug= — Accounting › Owed to the club (⚖ Club seats Stage 4, rulings 8 and 9).
 * Gated exactly as the tile is: the club's books (`scope: 'books'`), the teams' half for whoever reads the teams' money, the
 * league's half for whoever can open a season's Money page. The league's half is the band's own read (`leagueOwing`); a read
 * of it that breaks leaves the teams' rows and says so. No year: the figure is today's on every fiscal year.
 */
export const GET = withObservability(async (req: Request) => {
  const gate = await resolveClubMoney(req, { scope: 'books', write: false });
  if ('error' in gate) return gate.error;
  const { ctx } = gate;
  const today = tournamentToday();
  let leagueFailed = false;
  const [teams, league] = await Promise.all([
    canOpenRepMoney(ctx, ctx.org)
      ? (async () => teamsWithTheClub(ctx.org.id, await loadClubLoop(ctx.org.id, await teamIdsInScope(ctx)), today))()
      : null,
    houseLeagueAccess(ctx, ctx.org).readMoney
      ? leagueOwing(ctx).catch(e => { console.error('[accounting/owed] house league’s part failed:', e); leagueFailed = true; return null; })
      : null,
  ]);
  return NextResponse.json({ today, list: buildOwedList({ teams, league, leagueFailed }) });
}, { route: '/api/admin/accounting/owed' });
