import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { refused } from '@/lib/club-sponsorships-auth';
import { requireTournamentSponsors } from '@/lib/tournament-sponsors-auth';
import { createSponsor, readSponsor, SponsorCapReached, tournamentFullFor } from '@/lib/club-sponsorships-server';
import { addTournamentPlace, parseLastDay, readTournamentSponsors } from '@/lib/tournament-sponsors-server';
import { isOwnSponsorLogo } from '@/lib/sponsor-logo';
import { parseSponsorInput } from '@/lib/club-sponsorships';
import { isTournamentOnlyWorkspace } from '@/lib/module-entitlements';
import { tournamentToday } from '@/lib/timezone';
import { SPONSORSHIPS_WORDS as SW } from '@/lib/club-sponsorships-words';
import { TOURNAMENT_SPONSORS_WORDS as W } from '@/lib/tournament-sponsors-words';

/**
 * A TOURNAMENT'S SPONSORS (Public tournament pages Part 2, §7a). GET reads this tournament's part of the organization's one
 * list and the rest of it to pick from. POST adds a sponsor: a business already in the list (`sponsorId`) gains a typed
 * place here, or a new one (`name`, `link`, `logoUrl`) joins the list with this tournament as its only place — either with
 * its last day here (`endsOn`). Refused: a finished tournament (ruling 7), a 21st sponsor showing here (ruling 6, the
 * home's words, `tournamentFullFor` as the Sponsors tab asks it), a 101st business (the list's own trigger). The gate is
 * the tournament's own control, never Sponsorships (ruling 1).
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ tournamentId: string }> };

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireTournamentSponsors(req, (await params).tournamentId);
  if ('failure' in gate) return gate.failure;
  const { ctx, tournament } = gate;
  return NextResponse.json(await readTournamentSponsors(ctx.org.id, tournament, isTournamentOnlyWorkspace(ctx.org), tournamentToday(new Date())));
}, { route: '/api/admin/tournaments/[tournamentId]/sponsors' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireTournamentSponsors(req, (await params).tournamentId);
  if ('failure' in gate) return gate.failure;
  const { ctx, tournament } = gate;
  const orgId = ctx.org.id;
  if (tournament.finished) return refused(W.errFinished, 409, 'finished');
  const body = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  const endsOn = 'endsOn' in body ? parseLastDay(body.endsOn) : null;
  if (endsOn === false) return refused(SW.sponsor.errLastDay);
  const here = [{ kind: 'tournament' as const, targetId: tournament.id, endsOn }];
  const today = tournamentToday(new Date());
  const full = () => refused(SW.sponsor.errTournamentFull, 409, 'tournament_full');

  if (body.sponsorId !== undefined) {
    if (!isUuid(body.sponsorId)) return refused(W.errPick);
    const sponsor = await readSponsor(orgId, body.sponsorId);
    if (!sponsor) return refused(SW.say.notFound, 404, 'not_found');
    if (sponsor.places.some(p => p.kind === 'tournament' && p.targetId === tournament.id)) return refused(W.errAlready, 409, 'already');
    if (await tournamentFullFor(orgId, sponsor, here, today)) return full();
    // Two adds of one business at once: the second meets the one-typed-place-per-tournament index, said as 'already'.
    if (!(await addTournamentPlace(orgId, sponsor.id, tournament.id, endsOn))) return refused(W.errAlready, 409, 'already');
    return NextResponse.json({ id: sponsor.id }, { status: 201 });
  }

  // A new business: the Sponsors tab's own checks, with this tournament as its one place.
  const parsed = parseSponsorInput({ name: body.name, link: body.link, logoUrl: body.logoUrl, places: here });
  if (!parsed.ok) return refused(parsed.error);
  const v = parsed.value;
  if (v.logoUrl && !isOwnSponsorLogo(v.logoUrl, orgId)) return refused(SW.say.failed);
  if (await tournamentFullFor(orgId, null, v.places, today)) return full();
  try {
    const id = await createSponsor(orgId, ctx.user.id, v);
    return NextResponse.json({ id }, { status: 201 });
  } catch (e) {
    if (e instanceof SponsorCapReached) return refused(SW.sponsor.errCap, 409, 'cap');
    throw e;
  }
}, { route: '/api/admin/tournaments/[tournamentId]/sponsors' });
