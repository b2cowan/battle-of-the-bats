import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { refused, requireSponsorList } from '@/lib/club-sponsorships-auth';
import { arrivesOnFinishedTournament, createSponsor, readPlaceTargets, readSponsors, SponsorCapReached, targetsBelong, tournamentFullFor } from '@/lib/club-sponsorships-server';
import { isOwnSponsorLogo } from '@/lib/sponsor-logo';
import { HOME_STRIP_MAX, homePlacesShowing, parseSponsorInput, placesFitTournamentList, placeShowing, SPONSOR_LIST_MAX, tournamentSponsorsShow } from '@/lib/club-sponsorships';
import { SPONSORSHIPS_WORDS as W } from '@/lib/club-sponsorships-words';
import { TOURNAMENT_SPONSORS_WORDS as TW } from '@/lib/tournament-sponsors-words';
import { tournamentToday } from '@/lib/timezone';

/**
 * ADD A SPONSOR (Board Ready Stage 6, Part 1; round 1 tab 8): a business with no deal, typed by the club, with its places
 * ("Shows on", the club by default). Up to 100 in the list (ask 11; the database's trigger holds it too); a 21st club
 * place showing today is refused, because the home strip shows 20; a 21st on one tournament the same (§7a ruling 6).
 * A tournament-only organization's Sponsors page (Public tournament pages Part 3) is the second door: GET is its read (the
 * club's tab reads the whole place, `/api/admin/sponsorships`), and every place it adds is one of its tournaments.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const gate = await requireSponsorList(req);
  if ('failure' in gate) return gate.failure;
  const { org } = gate.ctx;
  const [sponsors, all] = await Promise.all([readSponsors(org.id), readPlaceTargets(org.id)]);
  // The tournaments-only page names a division or team only where a sponsor already shows on one (a place kept from a club
  // plan the organization left): it offers none, so no other season's names are sent.
  const kept = new Set(sponsors.flatMap(s => s.places.map(p => `${p.kind}:${p.targetId}`)));
  const targets = gate.tournamentsOnly
    ? { ...all, divisions: all.divisions.filter(d => kept.has(`division:${d.id}`)), teams: all.teams.filter(t => kept.has(`team:${t.id}`)) }
    : all;
  // `tournamentsShow` (Club Website Stage 5C): the list puts a sponsor whose only places are tournaments in Not showing
  // when the plan does not show sponsors on tournament pages (true for a tournament-only organization by its own gate).
  return NextResponse.json({ sponsors, targets, tournamentsShow: tournamentSponsorsShow(org.planId), today: tournamentToday(new Date()) });
}, { route: '/api/admin/sponsorships/sponsors' });

export const POST = withObservability(async (req: Request) => {
  const gate = await requireSponsorList(req);
  if ('failure' in gate) return gate.failure;
  const { org, user } = gate.ctx;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  const parsed = parseSponsorInput(body ?? {});
  if (!parsed.ok) return refused(parsed.error);
  const v = parsed.value;
  if (v.logoUrl && !isOwnSponsorLogo(v.logoUrl, org.id)) return refused(W.say.failed);
  if (gate.tournamentsOnly && !placesFitTournamentList(null, v.places)) return refused(TW.errTournamentsOnly);
  if (!(await targetsBelong(org.id, v.places))) return refused(W.sponsor.errTarget);
  if (await arrivesOnFinishedTournament(org.id, null, v.places)) return refused(W.sponsor.errFinished, 409, 'finished');
  const list = await readSponsors(org.id);
  if (list.length >= SPONSOR_LIST_MAX) return refused(W.sponsor.errCap, 409, 'cap');
  const today = tournamentToday(new Date());
  if (v.places.some(p => p.kind === 'club' && placeShowing(p, today)) && homePlacesShowing(list, today) >= HOME_STRIP_MAX) {
    return refused(W.sponsor.errHomeFull, 409, 'home_full');
  }
  // A tournament's strip holds 20 as the home's does (Public tournament pages §7a ruling 6), refused at both doors.
  if (await tournamentFullFor(org.id, null, v.places, today, list)) return refused(W.sponsor.errTournamentFull, 409, 'tournament_full');
  try {
    const id = await createSponsor(org.id, user.id, v);
    return NextResponse.json({ id }, { status: 201 });
  } catch (e) {
    if (e instanceof SponsorCapReached) return refused(W.sponsor.errCap, 409, 'cap');
    throw e;
  }
}, { route: '/api/admin/sponsorships/sponsors' });
