import { NextResponse } from 'next/server';
import { resolveCoachHistoryReadFromRequest } from '@/lib/coach-team-read';
import { getRepRosterPlayers, getRepTeamPlayerAwardsHydrated, scopeAwardsToSeasonRoster } from '@/lib/db';
import { canManageAwards, denyUnless } from '@/lib/coach-capabilities';
import { withObservability } from '@/lib/observability';
import { seasonTeamName } from '@/lib/season-team-name';
import type { SeasonAward } from '@/lib/rep-award-occasion';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * "Awards" — WHAT THE TEAM GAVE that season, for its own closed-season page and for the certificate
 * page that shelf's Print opens (Coach Awards and Goals Stage 5, owner rulings 2026-12-09; the
 * drawing is artifact `3N67MBwsN8dqsDyBGd9WVA`).
 *
 * ⚠⚠ **A HISTORY ENDPOINT.** The three questions `HISTORY_ENDPOINTS` demands:
 *
 *   1. **Record or instrument? RECORD.** An award already given is a finished fact. Giving,
 *      editing and removing live on the Awards screen (`/awards`, which carries POST/PATCH and so
 *      may never read a year) and stay on the working season. This route has no write verb.
 *   2. **Does the whole subtree carry the year? YES.** The shelf's rows open nothing. Its one door
 *      is Print, which opens the certificate page WITH this year, and that page reads its awards and
 *      the season's NAME from this route — never the live assignment, never the team's newest
 *      closed season. Both pages are in `HISTORY_PAGES`.
 *   3. **Could the coach tell which season they are reading? YES.** The closed-season page is
 *      titled with the season's name, and every certificate prints it.
 *
 * ⚠ **THE GATE IS THE AWARDS SCREEN'S, NOT THE PAGE'S** (owner, 2026-12-09). The closed-season page
 * opens on `hasRecordAccess`, which counts money — a treasurer whose only duty is money passes it and
 * cannot open Awards today. This repeats `canManageAwards` so the record is never wider than the
 * live screen it records.
 *
 * ⚠ **AWARDS CARRY NO YEAR.** A season's awards are the awards whose player is on THAT season's
 * roster (rollover mints a new roster row per player per season — `scopeAwardsToSeasonRoster`).
 * The roster read includes players who LEFT: their award still happened, and the row says they left.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;

  const resolved = await resolveCoachHistoryReadFromRequest(req, orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const { programYear, capabilities, team } = resolved;

  const denied = denyUnless(
    canManageAwards(capabilities),
    'You do not have access to this season’s awards.',
  );
  if (denied) return denied;

  const [roster, all] = await Promise.all([
    getRepRosterPlayers(programYear.id),
    getRepTeamPlayerAwardsHydrated(teamId),
  ]);
  const left = new Set(roster.filter(p => p.status !== 'active').map(p => p.id));

  const awards: SeasonAward[] = scopeAwardsToSeasonRoster(all, roster)
    // Newest first, the order the Awards screen's history reads in.
    .sort((a, b) => b.awardedAt.localeCompare(a.awardedAt) || b.createdAt.localeCompare(a.createdAt))
    .map(a => ({
      id: a.id,
      playerId: a.playerId,
      awardTypeId: a.awardTypeId,
      awardedAt: a.awardedAt,
      note: a.note,
      awardType: a.awardType,
      playerName: a.playerName,
      occasionLabel: a.occasionLabel,
      tournamentLabel: a.tournamentLabel,
      playerLeft: left.has(a.playerId),
    }));

  return NextResponse.json({
    // The name the team played under that season (Stage 8 follow-ups, Session 6): a past year's certificate prints it.
    season: { programYearId: programYear.id, name: programYear.name, teamName: seasonTeamName(programYear, team) },
    awards,
  });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/season-awards' });
