import { NextResponse } from 'next/server';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { houseLeagueRefusal } from '@/lib/house-league-gate';
import { getLeagueSeasonById, getTeamsForDivision } from '@/lib/db';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { clubSchedulerOn } from '@/lib/club-schedule-gate';
import { GENERATE_WORDS as W, planFingerprint, planGames, summaryOf, type GeneratePlanReply, type GenerateSaveReply } from '@/lib/league-game-generator';
import {
  checkGeneratedGames, divisionGameTime, divisionHasGames, insertGeneratedGames, slotMinutesOf,
} from '@/lib/league-generate-server';
import { leagueHealthRulesOf } from '@/lib/league-schedule-health';
import type { LeagueSeason } from '@/lib/types';

/**
 * GENERATE GAMES (House League Stage 9d-2a step 5; ruling 9d2·3 + the owner's amendment, plan §0h; frames c1–c4). Match-ups
 * only, into the division's game time from the club's schedule — never a day, a time or a place the club did not give.
 * One route, three steps, each planning again from its own read (the client's games are never trusted):
 *   `plan`  — both choices' counts, for step 2 (Once / Twice);
 *   `check` — the chosen plan, its warnings and its Schedule health (c3);
 *   `save`  — the plan again; refused `changed` when its slots are not the ones the check showed, `has_games` when the
 *             division got games meanwhile (or another Save won the division's lock), `blocked` when it no longer fits.
 *             The games go into the division's DRAFT (9d-2b): nobody sees them until Publish schedule.
 * ⚖ Only a division with no games is generated (9d2·11: "the generator lists only divisions with no published games; a
 * published division adds games one at a time" — and a draft division with games is not generated again either).
 */
async function fromClubTime(orgId: string, season: LeagueSeason, body: Record<string, unknown> | null) {
  const divisionId = typeof body?.divisionId === 'string' ? body.divisionId : '';
  const step = body?.step;
  if (!divisionId || (step !== 'plan' && step !== 'check' && step !== 'save')) {
    return NextResponse.json({ error: 'Pick a division.' }, { status: 400 });
  }
  const through = body?.through === 2 ? 2 : 1;
  const { data: division } = await supabaseAdmin
    .from('league_divisions').select('id, name, games_per_team').eq('id', divisionId).eq('season_id', season.id).single();
  if (!division) return NextResponse.json({ error: 'Division not found' }, { status: 404 });
  if (await divisionHasGames(divisionId)) {
    return NextResponse.json({ code: 'has_games', error: W.hasGames(division.name) }, { status: 409 });
  }
  const [rows, slots] = await Promise.all([getTeamsForDivision(divisionId), divisionGameTime(orgId, season, divisionId)]);
  const teams = rows.map(t => ({ id: t.id, name: t.name }));

  if (step === 'plan') {
    const reply: GeneratePlanReply = {
      once: summaryOf(planGames({ slots, teams, through: 1 })),
      twice: summaryOf(planGames({ slots, teams, through: 2 })),
      slotMinutes: slotMinutesOf(slots),
    };
    return NextResponse.json(reply);
  }
  const plan = planGames({ slots, teams, through });
  if (step === 'check') {
    // The season's rules (9d-2b Part 6): the check's score and its warnings follow them as the health window's do.
    const rules = leagueHealthRulesOf(season, [{ id: divisionId, gamesPerTeam: division.games_per_team ?? null }]);
    return NextResponse.json(await checkGeneratedGames({ orgId, season, divisionId, teams, slots, plan, rules }));
  }

  if (plan.block) return NextResponse.json({ code: 'blocked', error: W.changed(division.name) }, { status: 409 });
  // The plan Save re-works must be the one the check showed: same slots, same pairings, same times.
  if (body?.fingerprint !== planFingerprint(plan.games)) {
    return NextResponse.json({ code: 'changed', error: W.changed(division.name) }, { status: 409 });
  }
  // The writer runs the cross-program check on what it wrote; its permit lines are the shipped after-save (Stage 10a).
  // Its one locked write is the real "has any games" check (two Saves at once); a published division always has games,
  // so both refusals read the same.
  const reply = await insertGeneratedGames({ orgId, season, divisionId, slots, plan });
  if ('refusal' in reply) return NextResponse.json({ code: 'has_games', error: W.hasGames(division.name) }, { status: 409 });
  return NextResponse.json(reply satisfies GenerateSaveReply);
}

export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ seasonId: string }> },) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = houseLeagueRefusal(ctx, 'run');
  if (err) return err;

  const { seasonId } = await params;
  const season = await getLeagueSeasonById(seasonId, ctx!.org.id);
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });
  const refused = houseLeagueRefusal(ctx, 'run', season);
  if (refused) return refused;

  // ⚖ Generate games works only into the club's own time (9d-2a step 5). The older generator (typed dates, no club time) is
  // gone (Scheduling end to end S1·F19): a plan without the club's schedule is refused, and its screen draws no door to it.
  if (!clubSchedulerOn(ctx!.org.planId)) {
    return NextResponse.json({ code: 'no_club_schedule', error: 'Generate games needs the club’s schedule, which this plan doesn’t include.' }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  return fromClubTime(ctx!.org.id, season, body);
}, { route: '/api/admin/house-league/seasons/[seasonId]/schedule/generate' });
