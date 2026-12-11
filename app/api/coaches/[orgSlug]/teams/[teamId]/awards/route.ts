import { NextResponse } from 'next/server';
import {
  getRepTeamPlayerAwardsHydrated,
  scopeAwardsToSeasonRoster,
  getRepRosterPlayers,
  getRepTeamAwardTypeLibrary,
  getRepTeamEventById,
  findRepPlayerAwardCollision,
  createRepPlayerAward,
} from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { denyUnless, canManageAwards } from '@/lib/coach-capabilities';
import { tournamentToday, orgDayKey } from '@/lib/timezone';
import { resolveCoachTeamRead } from '@/lib/coach-team-read';
import { resolveLiveCoachTeamContext } from '@/lib/coach-route-context';
import { AWARD_FOR_WORDS, describeAwardOccasion, awardEventKind, awardUnlockState } from '@/lib/rep-award-occasion';
import { formatPlayerFirstLast } from '@/lib/player-name';
import { cleanNamePart } from '@/lib/coach-roster-name';
import { crestBytes, crestVersion } from '@/lib/team-crest';
import { teamCrestUrl } from '@/lib/coach-team-tile';
import { hasPlanFeature } from '@/lib/plan-features';
import { clubPictureColour, pictureLogoSource } from '@/lib/share-picture-look';
import type { AwardShareLook } from '@/lib/award-share-picture';
import { seasonTeamName } from '@/lib/season-team-name';

async function resolveTeamCoachContext(orgSlug: string, teamId: string) {
  const resolved = await resolveLiveCoachTeamContext(orgSlug, teamId);
  if ('error' in resolved) return resolved;
  const denied = denyUnless(canManageAwards(resolved.assignment.capabilities), 'You do not have access to awards.');
  if (denied) return { error: denied };
  return resolved;
}

export const GET = withObservability(async (_req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveCoachTeamRead(orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const { ctx, programYear, capabilities } = resolved;
  // ⚠ Stated HERE, not in a resolver. `resolveTeamCoachContext` below folds this same check into
  // its return — a genuine trap: swapping the resolver silently drops the gate. The write verbs
  // still use that resolver (and its gate); the read path states its own.
  const denied = denyUnless(canManageAwards(capabilities), 'You do not have access to awards.');
  if (denied) return denied;

  // `players` is a minimal, PII-free roster slice (id/name/number only) so the give-award
  // picker works for a schedule-only coach too, without widening the more tightly-scoped
  // `roster` capability that the full `/roster` endpoint requires.
  const [allAwards, roster] = await Promise.all([
    getRepTeamPlayerAwardsHydrated(teamId),
    getRepRosterPlayers(programYear.id),
  ]);
  /**
   * ⚠⚠ SCOPED TO THE RESOLVED SEASON — a defect fixed here, not a new restriction (2026-08-16).
   *
   * The lookup above is TEAM-scoped (awards have no year column), so this route was returning
   * every award the team had ever given while the report above it printed "N awards given this
   * season". Any team in its second year has been reading a wrong number, live, for as long as
   * the report has existed — and archive rail Phase 2 made it load-bearing, because opening 2024
   * would otherwise list 2025's awards under a 2024 chip.
   *
   * ⚠ The narrowing uses the FULL roster, not the active slice below: an award given to a player
   * later released still belongs to that season, and dropping it would trade one wrong number for
   * another. `players` stays active-only because it feeds the give-award picker, which is a
   * different question from "what happened".
   */
  const awards = scopeAwardsToSeasonRoster(allAwards, roster);
  const slice = (p: (typeof roster)[number]) => ({
    id: p.id,
    name: formatPlayerFirstLast(p),
    number: p.playerNumber,
    // Stage 4 (the award share picture): the FIRST name on its own — the picture never splits a full name, so a
    // two-word first name stays whole and a surname can never ride in — and the L4 mark, which hides the share door.
    // ⚠ The mark is read for every award-giver, not only one cleared for family details: an assistant must not be
    // offered a picture of a child the head coach has kept off them.
    firstName: cleanNamePart(p.playerFirstName),
    leftOutOfPictures: p.leaveOutOfSharePictures,
  });
  // Both lists keep the roster's own order (display order, then last name) — the only order the
  // Awards screen shows (Stage 2, A1: roster order, not a ranking).
  const players = roster.filter(p => p.status === 'active').map(slice);
  /**
   * Players who have LEFT and hold an award this season (Stage 2, A1) — listed below the roster on
   * "By player" so the history and the table agree. Only those with an award: a departed player
   * with none has nothing to say here. A call-up is not "no longer on the roster", and cannot be
   * given an award (POST above), so only `inactive` counts.
   */
  const holders = new Set(awards.map(a => a.playerId));
  const formerPlayers = roster.filter(p => p.status === 'inactive' && holders.has(p.id)).map(slice);

  // The share picture's look (D1–D3): the team's colour with the club's as its fallback, and where its logo comes from.
  // Addresses only — the picture is made in the coach's browser, and nothing here makes, stores or sends one.
  const crest = crestBytes(resolved.team.pdfLook?.logoDataUrl);
  const share: AwardShareLook = {
    // The name the team played under in this season (a team between seasons reads its last one), beside that season.
    teamName: seasonTeamName(programYear, resolved.team),
    seasonName: programYear.name,
    teamColour: resolved.team.color ?? null,
    clubColour: clubPictureColour(ctx.org),
    logoSrc: pictureLogoSource({
      crestSrc: crest ? teamCrestUrl(orgSlug, teamId, crestVersion(crest)) : null,
      canUseCrest: hasPlanFeature(ctx.org.planId, 'pdf_template_settings'),
      clubLogoUrl: ctx.org.logoUrl,
    }),
  };

  return NextResponse.json({ awards, players, formerPlayers, share });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/awards' });

export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveTeamCoachContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error!;
  const { ctx, programYear } = resolved;

  const body = await req.json().catch(() => ({}));

  const playerId = typeof body.playerId === 'string' ? body.playerId : '';
  const awardTypeId = typeof body.awardTypeId === 'string' ? body.awardTypeId : '';
  if (!playerId || !awardTypeId) {
    return NextResponse.json({ error: 'playerId and awardTypeId are required' }, { status: 400 });
  }

  const [roster, awardTypes] = await Promise.all([
    getRepRosterPlayers(programYear.id),
    // Team's own + org-shared active types — a coach can give an org-shared award too.
    getRepTeamAwardTypeLibrary(teamId, ctx.org.id),
  ]);
  const player = roster.find(p => p.id === playerId && p.status === 'active');
  if (!player) {
    return NextResponse.json({ error: 'That player is not on the active roster' }, { status: 400 });
  }
  const awardType = awardTypes.find(t => t.id === awardTypeId);
  if (!awardType) {
    return NextResponse.json({ error: 'That award type is not available for this team' }, { status: 400 });
  }

  // Any event can carry an award (owner, 2026-09-25) once it can: a game once its final score is
  // in, anything else once it has started, never a cancelled one — `awardUnlockState`, the same
  // rule the schedule window reads, so the window never offers what this route refuses.
  let eventId: string | null = null;
  let eventType: string | null = null;
  let tournamentLabel: string | null = null;
  let awardedAt: string;
  if (typeof body.eventId === 'string' && body.eventId) {
    const event = await getRepTeamEventById(body.eventId);
    if (!event || event.teamId !== teamId) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    const kind = awardEventKind(event.eventType);
    const unlock = awardUnlockState(event, Date.now());
    if (unlock === 'cancelled') {
      return NextResponse.json({ error: `This ${kind} was cancelled` }, { status: 400 });
    }
    if (unlock === 'needs-score') {
      return NextResponse.json({ error: 'Enter a final score before giving an award for this game' }, { status: 400 });
    }
    if (unlock === 'not-started') {
      return NextResponse.json({ error: `This ${kind} hasn’t started yet — awards open once it starts` }, { status: 400 });
    }
    eventId = event.id;
    eventType = event.eventType;
    // The event’s calendar day IN THE ORG’S ZONE — never `startsAt.slice(0, 10)`, the UTC day, which
    // dated an award for any event starting at 8 p.m. Eastern or later a day late.
    awardedAt = orgDayKey(event.startsAt);
  } else {
    tournamentLabel = typeof body.tournamentLabel === 'string' ? body.tournamentLabel.trim().slice(0, 80) || null : null;
    const requested = typeof body.awardedAt === 'string' ? body.awardedAt : '';
    const today = tournamentToday();
    awardedAt = /^\d{4}-\d{2}-\d{2}$/.test(requested) ? requested : today;
    // The Give window's Date (Which game an award is for, 2026-10-02) can be set BACK to the day an
    // occasion happened, never forward — an award for something that has not happened yet.
    if (awardedAt > today) return NextResponse.json({ error: AWARD_FOR_WORDS.futureDate }, { status: 400 });
  }

  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 200) || null : null;

  // R5 (owner, 2026-09-11): a player holds a given award once per occasion. App-level here —
  // migration 289 adds the DB-level partial unique indexes that close the race; this sentence is
  // what a coach sees in the meantime and after.
  const collision = await findRepPlayerAwardCollision(teamId, playerId, awardTypeId, { eventId, tournamentLabel, awardedAt });
  if (collision) {
    const playerName = formatPlayerFirstLast(player) || 'That player';
    return NextResponse.json(
      { error: `${playerName} already has ${awardType.name} ${describeAwardOccasion({ eventId, tournamentLabel, awardedAt }, eventType)}.` },
      { status: 409 },
    );
  }

  try {
    const award = await createRepPlayerAward({
      orgId: ctx.org.id,
      teamId,
      playerId,
      awardTypeId,
      eventId,
      tournamentLabel,
      awardedAt,
      note,
      createdBy: ctx.user.id,
    });
    return NextResponse.json({ award }, { status: 201 });
  } catch (error: unknown) {
    // R5 backstop: the check above is check-then-act; migration 289's partial unique indexes
    // close the race, and a race that slips past the check still lands on the same sentence.
    if ((error as { code?: string })?.code === '23505') {
      const playerName = formatPlayerFirstLast(player) || 'That player';
      return NextResponse.json(
        { error: `${playerName} already has ${awardType.name} ${describeAwardOccasion({ eventId, tournamentLabel, awardedAt }, eventType)}.` },
        { status: 409 },
      );
    }
    throw error;
  }
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/awards' });
