import { NextResponse, type NextRequest } from 'next/server';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { houseLeagueRefusal } from '@/lib/house-league-gate';
import { canHouseLeague } from '@/lib/house-league-access';
import { clubSchedulerOn } from '@/lib/club-schedule-gate';
import { getLeagueSeasonById } from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { LEAGUE_TIME_REFUSALS } from '@/lib/league-time';
import { OWN_TIME_WORDS, readOwnTimeForm } from '@/lib/league-own-time';
import { addOwnTime, changeOwnTime, previewOwnTime, removeOwnTime, type OwnTimeActor } from '@/lib/league-own-time-server';

/**
 * HOUSE LEAGUE'S OWN TIME (Scheduling end to end Stage 6, step 4; rulings S6·1–S6·9) — lib/league-own-time-server.ts holds
 * the rules, lib/league-own-time.ts the form and the words.
 * POST `{ action, ...form, scheduleId?, version? }`:
 *   · `preview` — the form's live lines: the count, the slots another booking holds, the permit answer; with `scheduleId`,
 *     what a change takes off (the question's counts). With `remove: true` and `scheduleId`, what a removal takes off.
 *   · `add` — the season's own time, final at once (an owner or an admin on a permitted place: the club's, from the permit).
 *   · `change` — the season's own schedule, to the form (`scheduleId`, `version`).
 *   · `remove` — the season's own schedule, everything still to come (`scheduleId`, `version`).
 * ⚖ WHO: whoever runs the season (`run`, a season not finished), on a plan with the club's scheduler. Never
 * `resolveScheduler`: the league admin reaches house league's time through house league.
 */
export const POST = withObservability(async (req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) => {
  const { seasonId } = await params;
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = houseLeagueRefusal(ctx, 'run');
  if (err || !ctx) return err!;
  const season = await getLeagueSeasonById(seasonId, ctx.org.id);
  if (!season) return NextResponse.json({ error: LEAGUE_TIME_REFUSALS.notFound, code: 'not_found' }, { status: 404 });
  const refused = houseLeagueRefusal(ctx, 'run', season);
  if (refused) return refused;
  // No plan carries house league without the club's scheduler (settled on the drawing): that branch gets nothing.
  if (!clubSchedulerOn(ctx.org.planId)) return NextResponse.json({ error: OWN_TIME_WORDS.noScheduler, code: 'plan_lacks_scheduler' }, { status: 403 });

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const actor: OwnTimeActor = { ctx, season, givesTime: canHouseLeague(ctx, ctx.org, 'giveTime') };
  const action = body.action;
  if (action === 'remove') return removeOwnTime(actor, body.scheduleId, body.version);
  if (action === 'preview' && body.remove === true) return removeOwnTime(actor, body.scheduleId, undefined, true);
  if (action !== 'preview' && action !== 'add' && action !== 'change') {
    return NextResponse.json({ error: LEAGUE_TIME_REFUSALS.badRequest, code: 'bad_request' }, { status: 400 });
  }
  const form = readOwnTimeForm(body);
  if (!form.ok) return NextResponse.json({ error: form.error, code: 'bad_time' }, { status: 400 });
  if (action === 'preview') return previewOwnTime(actor, form.form, body.scheduleId ?? undefined);
  if (action === 'add') return addOwnTime(actor, form.form);
  return changeOwnTime(actor, form.form, body.scheduleId, body.version);
}, { route: '/api/admin/house-league/seasons/[seasonId]/time/own' });
