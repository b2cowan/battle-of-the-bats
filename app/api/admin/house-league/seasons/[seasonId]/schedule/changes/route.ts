import { NextResponse } from 'next/server';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { houseLeagueRefusal } from '@/lib/house-league-gate';
import { getLeagueSeasonById } from '@/lib/db';
import { divisionInSeason } from '@/lib/league-season-scope';
import { memberDisplayName } from '@/lib/member-names';
import { CHANGES_TO_SEND_WORDS as W, SCHEDULE_PUBLISH_WORDS } from '@/lib/league-schedule-words';
import { childrenOnTeams, heldGamesOf, isShownHeld } from '@/lib/league-game-changes-server';
import { changesSample, sendChangesAndPractices } from '@/lib/league-schedule-mail';
import { readPracticeChanges } from '@/lib/league-practice-tell-server';
import { PRACTICE_TELL_WORDS, type PracticeSaw } from '@/lib/league-practice-tell';
import { normalizeGuardianEmail } from '@/lib/guardian-email';
import { leagueCoachesToCopy } from '@/lib/families-email-coaches';
import { isUuid } from '@/lib/utils';
import { familiesFor, teamsHearing } from '@/lib/league-game-changes';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { orgClock } from '@/lib/club-board-view';
import { rainoutsWaiting } from '@/lib/league-rainout-server';
import { withObservability } from '@/lib/observability';

// The families' emails go inside the request, a hundred to a provider request (the season emails' rule).
export const maxDuration = 120;

/**
 * CHANGES TO SEND (House League 9d-2b Part 3; rulings 9d2·16, 9d2b; frame f2; mig 409). A division's held changes, and
 * the one press that sends them.
 *   GET  ?divisionId&gameId — one game's two teams' families (f5's question).
 *   GET  ?divisionId&preview=1 — f2's "See their email": the family with children on two of the changed teams (else the
 *        fullest one), as the send would email them (Part 4).
 *   GET  ?divisionId — every game with a change waiting: what families will hear (the net effect, `heldGamesOf`), whether
 *        it was played since (listed, never emailed), how many families each reaches, the total the send reaches (one
 *        email per family, `familiesFor` — the SQL's grouping), and one family with children on two of the teams, for
 *        f2's "one email with both changes". `changeIds` is every held row the window saw, the games that tell families
 *        nothing (moved and moved back) included: the send claims them all, so they leave with it.
 *        Since scheduling stage 4d (ruling 1, "one door"), it also lists every told team in the division whose upcoming
 *        practices differ from what its families were last told (`readPracticeChanges`, read from the told snapshot):
 *        their rows, what the window saw (`saw`, for the claim), and the families. `families` is then the union of
 *        households across both kinds, and the foot's two team counts are the families' teams and the coaches' teams.
 *   POST { divisionId, changeIds, practices } — `sendChangesAndPractices`: the practice saw-list is checked first, then
 *        the games are claimed (`sendHeldChanges`: refused `changed` / `already` as before), then the practices. When
 *        the practices changed under the open window the games go alone and the answer carries `practicesLeft`, so the
 *        send is never half of one kind. Each household gets one email with both, each kind's rows are marked in their
 *        own table (two lines in the season's email history), and the changed teams' coaches get one copy.
 */
/** "Kims", "Joneses": a family's name for "The {Kims} have …". */
const familyName = (last: string) => (/(s|x|z|ch|sh)$/i.test(last) ? `${last}es` : `${last}s`);

/**
 * ⚖ /legal build condition (4d): "The 4 teams’ coaches get a copy" counts only teams whose coaches really get one. It asks
 * the copy's own rule (`leagueCoachesToCopy`, the one `copyCoaches` starts from), team by team, so the sentence and the send
 * cannot drift. A failed read counts none (the sentence is then left out).
 */
async function coachedTeams(orgId: string, seasonId: string, senderId: string, heard: ReadonlyMap<string, ReadonlySet<string>>): Promise<number> {
  const counts = await Promise.all([...heard].map(([teamId, emails]) =>
    leagueCoachesToCopy(orgId, seasonId, [teamId], senderId, emails).then(c => c.length > 0, e => {
      console.error('[schedule/changes] the coaches did not read (the foot names none):', e instanceof Error ? e.message : String(e));
      return false;
    })));
  return counts.filter(Boolean).length;
}

/** The practice teams the window saw (`{ teamId, saw }`), or null when the body's list isn't one. */
function readPracticeSaw(v: unknown): PracticeSaw[] | null {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.length > 500) return null;
  const out: PracticeSaw[] = [];
  for (const x of v) {
    const { teamId, saw, rows } = (x ?? {}) as Record<string, unknown>;
    if (typeof teamId !== 'string' || !isUuid(teamId) || typeof saw !== 'string' || !Number.isFinite(Date.parse(saw))) return null;
    if (!Array.isArray(rows) || rows.length > 500 || !rows.every(r => typeof r === 'string')) return null;
    out.push({ teamId: teamId.toLowerCase(), saw, rows: rows as string[] });
  }
  return out;
}

export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ seasonId: string }> },) => {
  const ctx = await getAuthContextWithRole({ orgSlug: new URL(req.url).searchParams.get('orgSlug') ?? undefined, requireOrgSlug: true });
  const err = houseLeagueRefusal(ctx, 'run');
  if (err) return err;
  const { seasonId } = await params;
  const season = await getLeagueSeasonById(seasonId, ctx!.org.id);
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });
  const refused = houseLeagueRefusal(ctx, 'run', season);
  if (refused) return refused;
  const g = { ctx: ctx!, seasonId };
  const divisionId = new URL(req.url).searchParams.get('divisionId');
  if (!(await divisionInSeason(g.seasonId, divisionId))) return NextResponse.json({ error: 'Division not found' }, { status: 404 });

  // f5's question: how many families one game's two teams reach ("The Red Sox and Mariners families (21)").
  const gameId = new URL(req.url).searchParams.get('gameId');
  if (gameId) {
    const { data: game } = await supabaseAdmin.from('league_games').select('home_team_id, away_team_id')
      .eq('id', gameId).eq('season_id', g.seasonId).eq('division_id', divisionId!).single();
    if (!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 });
    const teams = new Set([game.home_team_id as string, game.away_team_id as string]);
    return NextResponse.json({ families: familiesFor(await childrenOnTeams(g.seasonId, [...teams]), teams).size });
  }

  // 4d: the division's practice changes waiting beside the games (read from the told snapshot, `readPracticeChanges`).
  const [held, practices] = await Promise.all([heldGamesOf(g.seasonId, divisionId!), readPracticeChanges(g.ctx.org.id, g.seasonId, divisionId!)]);
  if (new URL(req.url).searchParams.get('preview') === '1') {
    return NextResponse.json({ sample: await changesSample(g.ctx.org, season, divisionId!, held, practices) });
  }
  const shown = held.filter(isShownHeld);
  const news = shown.filter(h => h.news);
  const practiceTeams = new Set(practices.teams.map(t => t.teamId));
  const children = await childrenOnTeams(g.seasonId, [...new Set([...teamsHearing(shown), ...practiceTeams])]);
  const reach = (teams: ReadonlySet<string>) => familiesFor(children, teams);

  const hearing = teamsHearing(news);
  // ⚖ /legal build condition: the foot counts every household that gets EITHER part — the games' households (the SQL's
  // grouping) and the practice send's (usable address, published) — once each.
  const gameHouseholds = reach(hearing);
  const byTeam = new Map<string, Set<string>>();
  const heard = (team: string, email: string) => (byTeam.get(team) ?? byTeam.set(team, new Set()).get(team)!).add(email);
  for (const [email, kids] of gameHouseholds) for (const k of kids) heard(k.teamId, email);
  for (const h of practices.households) {
    const email = normalizeGuardianEmail(h.email) ?? h.email;
    for (const c of h.children) heard(c.teamId, email);
  }
  const allHouseholds = new Set([...byTeam.values()].flatMap(s => [...s]));
  // One family with children on two of the teams (f2's note, now games or practices), the first by name.
  const hearingAll = new Set([...hearing, ...practiceTeams]);
  let household: { family: string; parts: { child: string; teamId: string }[] } | null = null;
  for (const kids of [...reach(hearingAll).values()].sort((a, b) => a[0].childName.localeCompare(b[0].childName))) {
    const teams = new Set(kids.map(k => k.teamId));
    const last = kids[0].lastName;
    if (teams.size > 1 && last) {
      household = { family: familyName(last), parts: kids.map(k => ({ child: k.childName, teamId: k.teamId })) };
      break;
    }
  }

  const [coachTeams, rainouts] = await Promise.all([
    coachedTeams(g.ctx.org.id, g.seasonId, g.ctx.user.id, byTeam),
    rainoutsWaiting(g.ctx.org.id, g.seasonId, divisionId!).catch(e => {
      console.error('[schedule/changes] the held rainouts did not read (no banner):', e instanceof Error ? e.message : String(e));
      return [];
    }),
  ]);
  return NextResponse.json({
    games: shown.map(h => ({
      gameId: h.gameId, news: h.news, played: h.played, homeTeamId: h.homeTeamId, awayTeamId: h.awayTeamId,
      families: reach(new Set([h.homeTeamId, h.awayTeamId])).size,
    })),
    changeIds: held.flatMap(h => h.changeIds),
    practices: practices.teams.map(t => ({ teamId: t.teamId, name: t.name, saw: t.saw, rows: t.rows, families: t.families })),
    families: allHouseholds.size,
    familyTeams: [...byTeam.keys()].length,
    coachTeams,
    household,
    // 9e-2: the held rainouts touching this division that Put all back would still restore (the banner at the top).
    rainouts,
  });
}, { route: '/api/admin/house-league/seasons/[seasonId]/schedule/changes' });

export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ seasonId: string }> },) => {
  const ctx = await getAuthContextWithRole({ orgSlug: new URL(req.url).searchParams.get('orgSlug') ?? undefined, requireOrgSlug: true });
  const err = houseLeagueRefusal(ctx, 'run');
  if (err) return err;
  const { seasonId } = await params;
  const season = await getLeagueSeasonById(seasonId, ctx!.org.id);
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });
  const refused = houseLeagueRefusal(ctx, 'run', season);
  if (refused) return refused;
  const g = { ctx: ctx!, seasonId };
  const body = await req.json().catch(() => ({}));
  const divisionId = body?.divisionId;
  if (!(await divisionInSeason(g.seasonId, divisionId))) return NextResponse.json({ error: 'Division not found' }, { status: 404 });
  const changeIds = Array.isArray(body?.changeIds) ? body.changeIds.filter((x: unknown): x is string => typeof x === 'string') : [];
  const practiceSaw = readPracticeSaw(body?.practices);
  if (!practiceSaw) return NextResponse.json({ error: W.failed, code: 'bad_request' }, { status: 400 });

  const r = await sendChangesAndPractices({ org: g.ctx.org, season, divisionId, actorId: g.ctx.user.id, changeIds, practiceSaw });
  switch (r.refusal) {
    case 'nothing': return NextResponse.json({ error: W.empty, code: 'nothing' }, { status: 409 });
    case 'sending': return NextResponse.json({ error: PRACTICE_TELL_WORDS.refusals.sending, code: 'sending' }, { status: 409 });
    case 'finished': return NextResponse.json({ error: SCHEDULE_PUBLISH_WORDS.finished, finished: true }, { status: 423 });
    case 'changed': {
      const { data: div } = await supabaseAdmin.from('league_divisions').select('name').eq('id', divisionId).single();
      return NextResponse.json({ error: SCHEDULE_PUBLISH_WORDS.changed((div?.name as string | undefined) ?? ''), code: 'changed' }, { status: 409 });
    }
    case 'already': {
      const by = r.by ? await memberDisplayName(g.ctx.org.id, r.by) : null;
      const at = r.at ? orgClock(r.at) : null;
      return NextResponse.json({ error: W.already(by, at), code: 'already' }, { status: 409 });
    }
  }
  return NextResponse.json({ ok: true, families: r.families, reached: r.reached, failed: r.failed, silent: r.silent === true, coachesMissed: r.coachesMissed, news: r.news, sentAt: r.sentAt, practicesLeft: r.practicesLeft });
}, { route: '/api/admin/house-league/seasons/[seasonId]/schedule/changes' });
