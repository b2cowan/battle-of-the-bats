import 'server-only';
/**
 * A TOURNAMENT'S SPONSORS — READS AND WRITES (Public tournament pages Part 2, §7a). The organization's ONE sponsor list
 * (`club_sponsors`, `club_sponsor_places`; Board Ready Stage 6 ask 1) seen from one tournament: a new business is a
 * `club_sponsors` row whose only place is this tournament; an existing one gains a typed place here; "Take it off this
 * tournament" removes this tournament's typed place, never the business (ruling 3). A deal's place is the deal's and is
 * never written here. Service role only: the routes have asked `requireTournamentSponsors` before they reach here.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll } from './supabase-paging';
import { isCalendarDate } from './timezone';
import { readPlaceNames, readSponsors } from './club-sponsorships-server';
import { placeShowing, tournamentCardOwnsDetails, type ClubSponsor } from './club-sponsorships';
import { alsoOnOf, pickerCaption, type SponsorTournament, type TournamentSponsorRow, type TournamentSponsorsRead } from './tournament-sponsors';

/** Every deal's business, with its package's name: who has a deal (ruling 3), and a deal row's "From the deal · {package}". */
async function readDealFacts(orgId: string): Promise<{ withDeal: Set<string>; packageOf: Map<string, string> }> {
  // Paged, as readDeals is: a business whose deal fell off the first page would read as having none (ruling 3).
  const rows = await fetchAll<{ id: string; sponsor_id: string; package_name: string }>((from, to) =>
    supabaseAdmin.from('club_sponsor_deals').select('id, sponsor_id, package_name').eq('org_id', orgId).order('id').range(from, to));
  return { withDeal: new Set(rows.map(r => r.sponsor_id)), packageOf: new Map(rows.map(r => [r.id, r.package_name])) };
}

const onThis = (s: Pick<ClubSponsor, 'places'>, tournamentId: string) => s.places.filter(p => p.kind === 'tournament' && p.targetId === tournamentId);

/** The section's one read: this tournament's rows (showing first, in the list's order), and the rest of the list to pick. */
export async function readTournamentSponsors(
  orgId: string, tournament: SponsorTournament, tournamentOnly: boolean, today: string,
): Promise<TournamentSponsorsRead> {
  const [list, deals] = await Promise.all([readSponsors(orgId), readDealFacts(orgId)]);
  // Only the places the list names (never every season, division and team of a big association).
  const targets = await readPlaceNames(orgId, list.flatMap(s => s.places));
  const rows: TournamentSponsorRow[] = [];
  for (const s of list) {
    const here = onThis(s, tournament.id);
    if (!here.length) continue;
    const typed = here.find(p => p.source === 'typed');
    const deal = here.find(p => p.source === 'deal');
    rows.push({
      id: s.id, name: s.name, logoUrl: s.logoUrl, link: s.link,
      typed: typed ? { placeId: typed.id, endsOn: typed.endsOn } : null,
      deal: deal ? { dealId: deal.dealId, packageName: deal.dealId ? deals.packageOf.get(deal.dealId) ?? null : null, endsOn: deal.endsOn } : null,
      showing: here.some(p => placeShowing(p, today)),
      ownsDetails: tournamentCardOwnsDetails(s, tournament.id, deals.withDeal.has(s.id)),
      alsoOn: alsoOnOf(s, targets, today, tournament.id),
    });
  }
  // The list is already in its order (position); the ended ones follow the showing ones, as the Sponsors tab's bands do.
  rows.sort((a, b) => Number(b.showing) - Number(a.showing));
  const businesses = list.filter(s => !onThis(s, tournament.id).length).map(s => ({
    id: s.id, name: s.name, logoUrl: s.logoUrl, link: s.link,
    caption: pickerCaption(s, targets, today), alsoOn: alsoOnOf(s, targets, today, null),
  }));
  return {
    tournament, rows, businesses, today, tournamentOnly,
    showingCount: rows.filter(r => r.showing).length,
  };
}

/** A last day as sent: a calendar day, or empty / null for none; anything else (a number, a malformed day) is false. */
export function parseLastDay(raw: unknown): string | null | false {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'string') return false;
  const t = raw.trim();
  if (!t) return null;
  return isCalendarDate(t) ? t : false;
}

/** A business already in the list gains a typed place on this tournament. False when it already has one (the
 *  one-typed-place index, club_sponsor_places_typed_once: a second add that raced the first). */
export async function addTournamentPlace(orgId: string, sponsorId: string, tournamentId: string, endsOn: string | null): Promise<boolean> {
  const { error } = await supabaseAdmin.from('club_sponsor_places').insert({
    org_id: orgId, sponsor_id: sponsorId, kind: 'tournament', target_id: tournamentId, ends_on: endsOn, source: 'typed',
  });
  if (error && (error as { code?: string }).code === '23505') return false;
  if (error) throw error;
  return true;
}

/** This tournament's typed place's last day (inside this sponsor and typed only — never a deal's place). */
export async function setTournamentLastDay(orgId: string, sponsorId: string, placeId: string, endsOn: string | null): Promise<void> {
  const { error } = await supabaseAdmin.from('club_sponsor_places').update({ ends_on: endsOn, updated_at: new Date().toISOString() })
    .eq('org_id', orgId).eq('sponsor_id', sponsorId).eq('id', placeId).eq('source', 'typed');
  if (error) throw error;
}

/** "Take it off this tournament": the typed place goes; the business stays in the list with its other places. */
export async function removeTournamentPlace(orgId: string, sponsorId: string, placeId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('club_sponsor_places').delete()
    .eq('org_id', orgId).eq('sponsor_id', sponsorId).eq('id', placeId).eq('source', 'typed');
  if (error) throw error;
}
