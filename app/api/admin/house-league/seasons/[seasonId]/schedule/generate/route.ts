import { NextResponse } from 'next/server';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { houseLeagueRefusal } from '@/lib/house-league-gate';
import { getLeagueSeasonById, getTeamsForDivision } from '@/lib/db';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { clubSchedulerOn } from '@/lib/club-schedule-gate';
import {
  GENERATE_WORDS as W, cutGameTime, firstWeeksOf, fittingGameMinutes, gamesEachChoices, longestMinutes, openingGamesEach, planGames, summaryOf,
  type GeneratePlanReply, type GenerateSaveReply, type PlanChoice, type WeekLimit,
} from '@/lib/league-game-generator';
import {
  divisionGameTime, divisionHasGames, makeDrafts, makeRestDrafts, readRest, saveDraft, saveRest, startDivisionOver,
} from '@/lib/league-generate-server';
import { GAMES_PER_TEAM_MAX, leagueHealthRulesOf } from '@/lib/league-schedule-health';
import { OPEN_TIMES_WORDS } from '@/lib/league-open-times';
import type { LeagueSeason } from '@/lib/types';

/**
 * GENERATE GAMES (House League Stage 9d-2a; Scheduling, end to end, Stage 3 — rulings 3 to 6, asks S3·1 to S3·10). Match-ups
 * only, into the division's game time from the club's schedule — never a day, a time or a place the club did not give. One
 * route, each step planning again from its own read (the client's games are never trusted):
 *   `plan`        — step 2: the games-each choices the time allows, the first weeks, and the chosen plan's lines;
 *   `drafts`      — step 3: three drafts that differ, `page` for "Three more drafts";
 *   `save`        — the chosen draft (its `seed`) made again; `changed` when it is not the one shown, `blocked` when the choice
 *                   no longer fits, `has_games` when the division got games meanwhile. Into the division's DRAFT.
 *   `start_over`  — every game of a draft division (S3·6); refused `published`.
 *   `rest`, `rest_drafts`, `rest_save` — Generate the rest (S3·7, S3·8): a division with games, into its open slots from now.
 * ⚖ Generate games takes only a division with no games (9d2·11); a division with games starts over first, or generates the rest.
 * ⚖ EACH GAME (Stage 8, S8·GL1 to GL5): every step reads `gameMinutes` (a length, or null for the whole slot; absent = the
 *   division's saved `game_minutes`), cuts the division's game time into game slots with it, and hands the planner those. A
 *   length no slot is longer than is the whole slot. The two saves write it for the division with the games.
 */
const STEPS = ['plan', 'drafts', 'save', 'start_over', 'rest', 'rest_drafts', 'rest_save'] as const;
type Step = (typeof STEPS)[number];

/** The questions as the window sends them; anything missing or out of range is the default. */
function choiceOf(body: Record<string, unknown> | null): { gamesEach: number | null; firstWeek: string | null; weekLimit: WeekLimit } {
  const g = Number(body?.gamesEach);
  const week = typeof body?.firstWeek === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.firstWeek) ? body.firstWeek : null;
  const limit = body?.weekLimit === 2 ? 2 : body?.weekLimit === 'none' || body?.weekLimit === null ? null : 1;
  return { gamesEach: Number.isInteger(g) && g >= 1 && g <= GAMES_PER_TEAM_MAX ? g : null, firstWeek: week, weekLimit: limit };
}

/** Each game as the window sends it: a length or null (the whole slot) when it was PICKED, absent when it was not (the
 *  division's saved length then). Anything else reads as not picked. */
function gameMinutesPicked(body: Record<string, unknown> | null): number | null | undefined {
  const m = body?.gameMinutes;
  return m === null || (typeof m === 'number' && Number.isInteger(m)) ? m : undefined;
}

async function fromClubTime(orgId: string, season: LeagueSeason, body: Record<string, unknown> | null) {
  const divisionId = typeof body?.divisionId === 'string' ? body.divisionId : '';
  const step = body?.step as Step;
  if (!divisionId || !STEPS.includes(step)) return NextResponse.json({ error: 'Pick a division.' }, { status: 400 });
  const { data: division } = await supabaseAdmin
    .from('league_divisions').select('id, name, games_per_team, game_minutes, schedule_published_at').eq('id', divisionId).eq('season_id', season.id).single();
  if (!division) return NextResponse.json({ error: 'Division not found' }, { status: 404 });

  if (step === 'start_over') {
    const done = await startDivisionOver(orgId, season.id, divisionId);
    if ('refusal' in done) return NextResponse.json({ code: 'published', error: W.startOverPublished(division.name) }, { status: 409 });
    return NextResponse.json(done);
  }

  const rules = leagueHealthRulesOf(season, [{ id: divisionId, gamesPerTeam: division.games_per_team ?? null }]);
  // S5·5: the division's open times could not be read, so nothing is generated — and the window says that is why.
  const [rows, whole] = await Promise.all([
    getTeamsForDivision(divisionId),
    divisionGameTime(orgId, season, divisionId).catch(e => { console.error('[league-generate] the game time read failed:', e); return null; }),
  ]);
  if (!whole) {
    const said = step === 'save' || step === 'rest_save' ? OPEN_TIMES_WORDS.failedNothingSaved : OPEN_TIMES_WORDS.failed;
    return NextResponse.json({ code: 'slots_unread', error: said(division.name) }, { status: 503 });
  }
  const teams = rows.map(t => ({ id: t.id, name: t.name }));
  // S8·GL1, GL4: the game slots — the time cut to the length asked for (never one no slot is longer than).
  const picked = gameMinutesPicked(body);
  const gameMinutes = fittingGameMinutes(picked === undefined ? division.game_minutes : picked, longestMinutes(whole));
  const slots = cutGameTime(whole, gameMinutes);
  // What a save writes: the length picked, as cut. Untouched, the saved one is KEPT, even while no slot can hold it — a
  // length nobody changed is never erased by a save.
  const storeMinutes: number | null = picked === undefined ? division.game_minutes ?? null : gameMinutes;
  const page = Number.isInteger(Number(body?.page)) ? Math.max(0, Number(body?.page)) : 0;

  if (step === 'rest' || step === 'rest_drafts' || step === 'rest_save') {
    // The rest is of a division that has games; an empty one is Generate games' (its plan, its after-save permit lines).
    if (!(await divisionHasGames(divisionId))) return NextResponse.json({ code: 'no_games', error: W.failed }, { status: 409 });
    const base = { orgId, season, divisionId, teams, slots, rules, nowMs: Date.now() };
    if (step === 'rest') return NextResponse.json(await readRest({ ...base, published: !!division.schedule_published_at, gameMinutes }));
    if (step === 'rest_drafts') return NextResponse.json(await makeRestDrafts({ ...base, page }));
    const seed = Number(body?.seed);
    const done = await saveRest({ ...base, storeMinutes, seed: Number.isInteger(seed) ? seed : -1, fingerprint: String(body?.fingerprint ?? '') });
    if ('refusal' in done) return NextResponse.json({ code: 'changed', error: W.restChanged(division.name) }, { status: 409 });
    return NextResponse.json(done);
  }

  if (await divisionHasGames(divisionId)) {
    return NextResponse.json({ code: 'has_games', error: W.hasGames(division.name) }, { status: 409 });
  }
  const asked = choiceOf(body);
  const weeks = firstWeeksOf(slots);
  const firstWeek = asked.firstWeek && weeks.some(w => w.monday === asked.firstWeek) ? asked.firstWeek : null;

  if (step === 'plan') {
    // Only this step reads the choices the time holds: each is a whole plan made, so the drafts and the save don't pay for it.
    const { choices, most, needs } = gamesEachChoices({ firstWeek, weekLimit: asked.weekLimit, slots, teams, twiceInADayAllowed: rules.twiceInADayAllowed });
    // S3·3: step 2 opens on the division's plan when it has one, otherwise on all the time holds.
    const choice: PlanChoice = { gamesEach: asked.gamesEach ?? openingGamesEach(division.games_per_team ?? null, most), firstWeek, weekLimit: asked.weekLimit, gameMinutes };
    const reply: GeneratePlanReply = {
      choice, choices, most, needs, weeks, divisionPlan: division.games_per_team ?? null,
      plan: summaryOf(planGames({ ...choice, slots, teams, twiceInADayAllowed: rules.twiceInADayAllowed })),
    };
    return NextResponse.json(reply);
  }
  // The drafts and the save take the number the admin chose, never a default: the save makes it the division's plan (S3·3).
  if (asked.gamesEach == null) return NextResponse.json({ error: W.blockNone }, { status: 400 });
  const choice: PlanChoice = { gamesEach: asked.gamesEach, firstWeek, weekLimit: asked.weekLimit, gameMinutes };
  if (step === 'drafts') return NextResponse.json(await makeDrafts({ orgId, season, divisionId, teams, slots, choice, rules, page }));

  const seed = Number(body?.seed);
  const reply = await saveDraft({ storeMinutes,
    orgId, season, divisionId, teams, slots, choice, rules, seed: Number.isInteger(seed) ? seed : -1, fingerprint: String(body?.fingerprint ?? ''),
  });
  if ('refusal' in reply) {
    if (reply.refusal === 'changed' || reply.refusal === 'blocked') return NextResponse.json({ code: reply.refusal, error: W.changed(division.name) }, { status: 409 });
    return NextResponse.json({ code: 'has_games', error: W.hasGames(division.name) }, { status: 409 });
  }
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
