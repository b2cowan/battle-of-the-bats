// Club Website Stage 8 follow-ups, Session 4 (B · our own team's win; rulings B1, B2, the drawing's tab 3). The pure rules are held
// by value; the doors by their source, so a later edit can't quietly widen the one ruled exception to passive linking.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode, readSource } from './_source-code.ts';
import { isCrowned, offeredChampions, tournamentStanding, type Picture } from '../../lib/club-trophy-offer-rules.ts';
import { TOURNAMENT_LINE_WORDS } from '../../lib/club-trophies-words.ts';
import { TEAM_RECORD_WORDS } from '../../lib/registration-words.ts';
import { auditChangeSentence, CLUB_TEAM_AUDIT_ACTIONS, AUDIT_LOG_ACTIONS } from '../../lib/member-audit.ts';
import { isEventFinished } from '../../lib/coach-event-head-coach.ts';
import type { Division, Game } from '../../lib/types.ts';

/** One function's body, to the next top-level declaration (exported or not). */
function functionBody(code: string, name: string): string {
  const start = code.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`function ${name} is gone — the guard reads it`);
  const rest = code.slice(start);
  const end = rest.slice(1).search(/\n(?:export |async function |function |const |type )/);
  return end > 0 ? rest.slice(0, end + 1) : rest;
}

const OFFERS = readCode('lib/club-trophy-offers.ts');
const DESK = readCode('lib/club-trophies-desk.ts');
const TROPHY_ROUTE = readCode('app/api/admin/trophy-case/route.ts');
const LINK_ROUTE = readSource('app/api/admin/teams/rep-team-link/route.ts');
const COACH_ROUTE = readCode('app/api/coaches/tournaments/[teamId]/route.ts');
const COACH_PAGE = readCode('components/coaches/CoachTournamentRecord.tsx');
const TEAMS_PAGE = readCode('app/[orgSlug]/admin/tournaments/registrations/page.tsx');
const RECORD = readCode('app/[orgSlug]/admin/tournaments/registrations/components/TeamRecord.tsx');
const CASE_TAB = readCode('components/admin/kit/club/trophies/TrophyCase.tsx');
const MIG = readSource('supabase/migrations/627_a_club_dismisses_a_finished_tournament_line.sql');

const div = (id: string, published = true) => ({ id, name: id, scheduleVisibility: published ? 'published' : 'unpublished' } as Division);
const final = (divisionId: string, home: string, away: string, hs: number, as: number, status = 'completed') => ({
  isPlayoff: true, divisionId, bracketCode: 'FIN', bracketId: null, bracketLabel: null,
  homeTeamId: home, awayTeamId: away, homeScore: hs, awayScore: as, status,
}) as unknown as Game;
const picture = (games: Game[], divisions: Division[]): Picture => {
  const published = new Set(divisions.filter(d => d.scheduleVisibility === 'published').map(d => d.id));
  return { games, divisions, published, crowned: isCrowned(games, divisions, published) };
};

describe('the line counts champions exactly as the offers do (B1: it never promises an offer that cannot come)', () => {
  it('each division’s top-tier winner, and nobody else', () => {
    const p = picture([final('d1', 'a', 'b', 4, 2), final('d2', 'c', 'd', 1, 5)], [div('d1'), div('d2')]);
    assert.deepEqual(offeredChampions(p), ['a', 'd']);
    for (const id of offeredChampions(p)) assert.ok(p.divisions.some(d => tournamentStanding(p, d.id, id) === 'champions'));
  });
  it('a tied final crowns no one; a held-back division holds every champion', () => {
    assert.deepEqual(offeredChampions(picture([final('d1', 'a', 'b', 3, 3)], [div('d1')])), []);
    assert.deepEqual(offeredChampions(picture([final('d1', 'a', 'b', 4, 2)], [div('d1'), div('d2', false)])), []);
  });
});

describe('the trophy case line (B1): one quiet line, names nobody, matches nothing', () => {
  const body = functionBody(OFFERS, 'readTournamentLines');
  it('looks back the offers’ own window, and only once the public sees the champions', () => {
    assert.match(body, /inOfferWindow\(t\.endDate \?\? t\.startDate, today\)/);
    assert.match(body, /isPublicPageEnabled\(t, 'standings'\)/);
    assert.match(body, /offeredChampions\(pictures\[i\]\)/);
    assert.match(functionBody(OFFERS, 'readProductOffers'), /inOfferWindow\(day, today\)/);
  });
  it('goes once one of its champions is linked, not when any team is', () => {
    assert.match(body, /!champions\.some\(id => linked\.has\(id\)\)/);
  });
  it('a dismissed tournament, a tournament outside the member’s ticks, a draft: no line', () => {
    assert.match(body, /!dismissed\.has\(t\.id\)/);
    assert.match(body, /inScope\(t\.id\)/);
    assert.match(body, /t\.status === 'active' \|\| t\.status === 'completed'/);
  });
  it('carries the tournament only: no team, no division, no person', () => {
    assert.match(OFFERS, /export type TournamentLine = \{ tournamentId: string; tournamentName: string \};/);
  });
  it('only a club with rep teams, only a seat that can link, and Dismiss is the same seat’s', () => {
    assert.match(DESK, /lines: teams\.length > 0 \? tournamentLines : \[\]/);
    const seat = functionBody(TROPHY_ROUTE, 'lineSeat');
    assert.match(seat, /if \(!mayLinkRepTeams\(ctx\)\) return null;/);
    assert.match(seat, /scopeGuard\(scoped, id\) === null/);
    // The link route's door is the same rule, so the line never shows a seat the link would refuse.
    assert.match(readCode('app/api/admin/teams/rep-team-link/route.ts'), /if \(!mayLinkRepTeams\(ctx\)\) return \{ error: forbidden\(\) \};/);
    // Client-safe (registration-access), so the Teams screen asks the very same rule.
    const rule = functionBody(readCode('lib/registration-access.ts'), 'mayLinkRepTeams');
    assert.match(rule, /hasCapability\(ctx\.role as OrgRole, ctx\.capabilities \?\? null, 'create_tournaments'\) && hasModuleEntitlement\(ctx\.org, 'module_rep_teams'\)/);
    assert.doesNotMatch(readCode('lib/registration-access.ts'), /server-only|supabase/);
    assert.match(TROPHY_ROUTE, /case 'dismiss_line': \{\s*const seat = await lineSeat\(req, ctx\);/);
  });
  it('review fix: the link-only pencil and the waiting note are for a seat that can link, in scope', () => {
    const page = readCode('app/[orgSlug]/admin/tournaments/registrations/page.tsx');
    assert.match(page, /const mayLink = mayLinkRepTeams\(\{ role: userRole, capabilities: userCapabilities, org: currentOrg \}\);/);
    assert.match(page, /lateLink=\{isLocked && mayLink\n/);
    assert.match(page, /if \(!isLocked \|\| !mayLink \|\| !trophyCaseHref/);
    // The trophy-case route answers "is it waiting?" only to the line's own seat, for a tournament the member may open.
    assert.match(TROPHY_ROUTE, /const asks = isUuid\(waitingFor\) && !!lines\?\.inScope\(waitingFor\);/);
    assert.ok(TROPHY_ROUTE.indexOf('const lines = await lineSeat(req, door.ctx);') < TROPHY_ROUTE.indexOf("searchParams.get('waitingFor')"));
  });
  it('review fix: the change log labels both new actions', () => {
    const audit = readCode('app/api/admin/members/audit/route.ts');
    assert.match(audit, /club_team_tournament_linked: +'Tournament entry linked'/);
    assert.match(audit, /club_team_tournament_unlinked: 'Tournament entry unlinked'/);
  });
  it('the words are the ruled ones, and nothing is sent', () => {
    assert.equal(TOURNAMENT_LINE_WORDS.lead('Spring Classic 2026'),
      'Spring Classic 2026 has finished. If one of your rep teams won, link the winning registration to that team. The result then shows under To approve.');
    assert.doesNotMatch(body + functionBody(DESK, 'dismissTournamentLine'), /sendEmail|notify|bell/i);
    assert.match(CASE_TAB, /admin\/tournaments\/registrations\?tournamentId=/);
  });
  it('the dismissal is the whole club’s, holds no person, and only the host’s', () => {
    assert.match(MIG, /tournament_id\s+uuid PRIMARY KEY REFERENCES public\.tournaments\(id\) ON DELETE CASCADE/);
    assert.doesNotMatch(MIG, /auth\.users|dismissed_by/);
    assert.match(MIG, /club_trophy_line_dismissal_host_guard/);
    assert.match(MIG, /REVOKE ALL ON public\.club_trophy_line_dismissals FROM anon, authenticated;/);
  });
});

describe('the late link (B1, B2)', () => {
  it('the link route names the one ruled exception and checks no status (a finished tournament links)', () => {
    assert.match(LINK_ROUTE, /ONE ruled exception \(follow-ups ruling B1, 2026-12-08\)/);
    assert.doesNotMatch(readCode('app/api/admin/teams/rep-team-link/route.ts'), /'completed'\s*\)\s*return|isTournamentLocked/);
  });
  it('on a finished tournament the pencil opens only Rep team: every field stays read', () => {
    assert.match(RECORD, /const linkOnly = !canWrite && !!props\.repLink && !!props\.lateLink;/);
    assert.match(RECORD, /const formEditing = editing && canWrite;/);
    assert.doesNotMatch(RECORD, /\{editing \? \(/, 'a field section reads `editing` again: only the Rep team control may');
  });
  it('the confirm is asked on a finished tournament only, in the ruled words', () => {
    const ask = functionBody(TEAMS_PAGE, 'handleLinkRepTeam');
    assert.match(ask, /if \(!isLocked\) \{ void linkRepTeam\(registrationId, repTeamId\); return; \}/);
    assert.equal(TEAM_RECORD_WORDS.lateLinkBody('U13 Rep'),
      'Link only if this was your own team. The coaching staff of U13 Rep will be able to open this registration, including the coach’s name and email. If a player roster came with it, they’ll see that too, with birth dates and notes.');
  });
  it('money recorded: refused, and the refusal points at the trophy case (for a seat that opens it)', () => {
    const link = functionBody(TEAMS_PAGE, 'linkRepTeam');
    assert.match(link, /res\.status === 409 && isLocked && data\.code === 'fee_recorded'/);
    assert.match(LINK_ROUTE, /\[\/\^Undo the recorded entry fee before linking this as our team\/, 'fee_recorded'\]/);
    assert.match(link, /trophyCaseHref/);
  });
  it('every link and unlink is in the change log, on the team’s row', () => {
    assert.ok((CLUB_TEAM_AUDIT_ACTIONS as readonly string[]).includes('club_team_tournament_linked'));
    assert.ok((AUDIT_LOG_ACTIONS as readonly string[]).includes('club_team_tournament_unlinked'));
    assert.match(LINK_ROUTE, /if \(before !== repTeamId\) await auditLinks\(ctx, tournamentId!, registrationId, \{ linked: repTeamId, unlinked: before \}\);/);
    assert.match(LINK_ROUTE, /if \(linkedTo\) await auditLinks\(gate\.ctx, tournamentId!, registrationId, \{ linked: null, unlinked: linkedTo \}\);/);
    assert.equal(auditChangeSentence('club_team_tournament_linked', { tournament: 'Spring Classic 2026', entry: 'Riverdale Ravens 13U', afterFinish: true }),
      'Linked the Spring Classic 2026 entry Riverdale Ravens 13U to the team, after the tournament finished');
    assert.equal(auditChangeSentence('club_team_tournament_unlinked', { tournament: 'Spring Classic 2026', entry: 'Riverdale Ravens 13U' }),
      'Unlinked the Spring Classic 2026 entry Riverdale Ravens 13U from the team');
  });
});

describe('a finished tournament’s head coach is read only, on both sides', () => {
  it('one rule', () => {
    assert.equal(isEventFinished('completed'), true);
    assert.equal(isEventFinished('archived'), true);
    assert.equal(isEventFinished('active'), false);
    assert.equal(isEventFinished(null), false);
  });
  it('the coach’s PATCH refuses and the page shows a line, by that rule', () => {
    assert.match(COACH_ROUTE, /if \(isEventFinished\([^)]*\)\?\.status\)\) \{\s*return json\(\{ error: EVENT_FINISHED_REFUSED \}, 409\);/);
    assert.match(COACH_PAGE, /const eventFinished = isEventFinished\(tournament\?\.status\);/);
    assert.match(COACH_PAGE, /\{canEditHeadCoach && !eventFinished \? \(/);
  });
  it('the club side already refuses every edit on a completed tournament', () => {
    assert.match(readCode('app/api/admin/teams/route.ts'), /isTournamentLocked/);
  });
});
