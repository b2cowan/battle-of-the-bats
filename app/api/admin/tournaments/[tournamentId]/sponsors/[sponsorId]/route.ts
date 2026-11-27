import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { refused } from '@/lib/club-sponsorships-auth';
import { requireTournamentSponsors } from '@/lib/tournament-sponsors-auth';
import { logoFileExists, readSponsor, removeLogoFile, tournamentFullFor, updateSponsor } from '@/lib/club-sponsorships-server';
import { sponsorHasAnyDeal } from '@/lib/club-sponsorship-deals-server';
import { parseLastDay, removeTournamentPlace, setTournamentLastDay } from '@/lib/tournament-sponsors-server';
import { isOwnSponsorLogo } from '@/lib/sponsor-logo';
import { parseSponsorInput, tournamentCardOwnsDetails } from '@/lib/club-sponsorships';
import { tournamentToday } from '@/lib/timezone';
import { SPONSORSHIPS_WORDS as SW } from '@/lib/club-sponsorships-words';
import { TOURNAMENT_SPONSORS_WORDS as W } from '@/lib/tournament-sponsors-words';

/**
 * ONE SPONSOR ON ONE TOURNAMENT (Public tournament pages Part 2, §7a ruling 3). PATCH saves the window's edit as you go:
 * this tournament's last day (`endsOn`) for any business with a typed place here; its name, link and logo only for a
 * business whose one place is this tournament and that has no deal — anything else is Sponsorships' and is refused. A
 * deal's place is changed only on the deal. DELETE is "Take it off this tournament": this tournament's typed place goes,
 * the business stays in the list.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ tournamentId: string; sponsorId: string }> };
const DETAILS = ['name', 'link', 'logoUrl'] as const;

/** Both verbs: the gate, the business, and its typed place here. No typed place: a deal's is refused, anything else is gone. */
async function typedPlaceHere(req: Request, { params }: Params) {
  const { tournamentId, sponsorId } = await params;
  const gate = await requireTournamentSponsors(req, tournamentId);
  if ('failure' in gate) return gate;
  const notFound = { failure: refused(SW.say.notFound, 404, 'not_found') };
  if (!isUuid(sponsorId)) return notFound;
  const orgId = gate.ctx.org.id;
  const tid = gate.tournament.id;
  const current = await readSponsor(orgId, sponsorId);
  if (!current) return notFound;
  const typed = current.places.find(p => p.source === 'typed' && p.kind === 'tournament' && p.targetId === tid);
  if (!typed) return current.places.some(p => p.kind === 'tournament' && p.targetId === tid) ? { failure: refused(W.errDeal, 409, 'deal') } : notFound;
  return { orgId, tid, current, typed };
}

export const PATCH = withObservability(async (req: Request, ctx: Params) => {
  const found = await typedPlaceHere(req, ctx);
  if ('failure' in found) return found.failure;
  const { orgId, tid, current, typed } = found;
  const body = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;

  // This tournament's last day is checked first, so a refusal never leaves the business's own fields half saved.
  const endsOn = 'endsOn' in body ? parseLastDay(body.endsOn) : undefined;
  if (endsOn === false) return refused(SW.sponsor.errLastDay);
  // An ended place given a later day shows again: the tournament's 20 is asked as for a new one (ruling 6).
  if (endsOn !== undefined && await tournamentFullFor(orgId, current, [{ kind: 'tournament', targetId: tid, endsOn }], tournamentToday(new Date()))) {
    return refused(SW.sponsor.errTournamentFull, 409, 'tournament_full');
  }

  // The business's own fields (ruling 3): only while this tournament is its one place and no deal holds it.
  if (DETAILS.some(k => k in body)) {
    if (!tournamentCardOwnsDetails(current, tid, await sponsorHasAnyDeal(orgId, current.id))) return refused(W.errDetails, 403, 'details');
    // The fields sent are merged over the stored ones (the Sponsors tab's rule), so a partial body never clears a field.
    const parsed = parseSponsorInput({
      name: current.name, link: current.link, logoUrl: current.logoUrl, places: [],
      ...Object.fromEntries(DETAILS.filter(k => k in body).map(k => [k, body[k]])),
    });
    if (!parsed.ok) return refused(parsed.error);
    const v = parsed.value;
    const keepLogo = v.logoUrl === current.logoUrl;
    if (!keepLogo && v.logoUrl && !isOwnSponsorLogo(v.logoUrl, orgId)) return refused(SW.say.failed);
    // A new address must still name a file: saving a deleted one would break the logo and then delete the one in use.
    if (!keepLogo && v.logoUrl && !(await logoFileExists(orgId, v.logoUrl))) return refused(SW.say.logoGone, 409, 'logo_gone');
    // No places sent: every place stays as it is (updateSponsor writes the business's own fields only).
    await updateSponsor(orgId, current.id, { name: v.name, link: v.link, logoUrl: v.logoUrl }, { keepLogo });
    if (!keepLogo && current.logoUrl) await removeLogoFile(orgId, current.logoUrl);
  }

  if (endsOn !== undefined) await setTournamentLastDay(orgId, current.id, typed.id, endsOn);
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/tournaments/[tournamentId]/sponsors/[sponsorId]' });

export const DELETE = withObservability(async (req: Request, ctx: Params) => {
  const found = await typedPlaceHere(req, ctx);
  if ('failure' in found) return found.failure;
  await removeTournamentPlace(found.orgId, found.current.id, found.typed.id);
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/tournaments/[tournamentId]/sponsors/[sponsorId]' });
