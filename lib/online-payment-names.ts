import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { chunked } from './supabase-paging';
import { ONLINE_PAYMENTS_WORDS, SCOPE_WORDS } from './online-payment-words';
import { eventPeople } from './club-event-card';
import { PAYOUT_LINE_WORDS, childrenWho } from './online-payouts-map';
import type { PaymentFlow } from './online-payments-list-shape';

/**
 * THE ONE "WHO" RULE (Online payments Stage 4, B2): a payout's line and the Payments list name a payment the same way. Its own
 * module so the Payments list (our rows only) never reaches the Stripe payouts read, which imports it.
 */

/** Rows of one table whose column is in `ids`, a chunk at a time; a failed read throws (never a silent "not ours"). */
async function whereIn<T>(ids: readonly string[], read: (chunk: string[]) => PromiseLike<{ data: unknown[] | null; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (const c of chunked(ids)) {
    const { data, error } = await read(c);
    if (error) throw error;
    out.push(...((data ?? []) as T[]));
  }
  return out;
}

/** The columns `namePayments` reads off an `online_payments` row. */
export const NAMEABLE_COLS = 'flow, scope, tournament_id, team_id, sponsor_deal_id, season_id, club_event_payment_id, club_camp_payment_id, description';
export interface NameableRow {
  id: string; flow: PaymentFlow; scope: 'deposit' | 'balance' | 'full' | null;
  tournament_id: string | null; team_id: string | null; sponsor_deal_id: string | null; season_id: string | null;
  club_event_payment_id: string | null; club_camp_payment_id: string | null; description: string;
}

/** The record a payment belongs to: where its program's staff refund it (the payment window's "Open the …" door). */
export type PaymentRecord =
  | { kind: 'team'; tournamentId: string; teamId: string | null }
  | { kind: 'registration'; seasonId: string; registrationId: string | null; children: number }
  | { kind: 'signup'; eventId: string; signupId: string | null }
  /** A camp payment's door is the camp's Sign-ups tab on that sign-up (the sign-up is gone after the clean-up: the camp then). */
  | { kind: 'camp'; eventId: string; signupId: string | null }
  | { kind: 'deal'; dealId: string };

export interface PaymentNames {
  /** A payout line's Who: the team, the children, the sponsor; an event's own frozen line (its event and counts). */
  who: string;
  /** A payout line's What: "{tournament} deposit", "House league", "Sponsorship", "Club event". */
  what: string;
  /** The Payments list's Payer: as `who`, except an event, which is "Sign-up" with its count and never a person (/legal); a camp is "Sign-up" alone. */
  payer: string;
  /** The Payments list's For: the tournament, the season, the event, the sponsorship's package. */
  forName: string;
  record: PaymentRecord | null;
}

/**
 * Name our payments, as people (the Payouts list's rule since 12d-2, and the Payments list's since Stage 4). A team by its
 * name, the children of a house-league sign-up by `childrenWho`, a sponsor by its business; an event never by a person: its
 * payout line is its own frozen line and its payer the sign-up's count. A deleted team, tournament or deal falls back to the
 * payment's frozen `description`. Throws on a failed read.
 */
export async function namePayments(orgId: string, list: readonly NameableRow[]): Promise<Map<string, PaymentNames>> {
  const ids = (f: PaymentFlow, k: keyof NameableRow) =>
    [...new Set(list.filter(r => r.flow === f).map(r => r[k] as string | null).filter((x): x is string => !!x))];
  const teamIds = ids('tournament_team', 'team_id');
  const tourIds = ids('tournament_team', 'tournament_id');
  const leagueIds = list.filter(r => r.flow === 'league_signup').map(r => r.id);
  const seasonIds = ids('league_signup', 'season_id');
  const dealIds = ids('sponsorship', 'sponsor_deal_id');
  const eventPayIds = ids('event', 'club_event_payment_id');
  const campPayIds = ids('camp', 'club_camp_payment_id');
  const [teams, tours, itemRows, deals, seasons, eventPays, campPays] = await Promise.all([
    whereIn<{ id: string; name: string }>(teamIds, c => supabaseAdmin.from('teams').select('id, name').in('id', c)),
    whereIn<{ id: string; name: string }>(tourIds, c => supabaseAdmin.from('tournaments').select('id, name').in('id', c)),
    whereIn<{ online_payment_id: string; registration_id: string | null; description: string }>(leagueIds, c =>
      supabaseAdmin.from('online_payment_items').select('online_payment_id, registration_id, description').in('online_payment_id', c).order('created_at').order('id')),
    whereIn<{ id: string; business_name: string | null; package_name: string | null; club_sponsors: { name: string } | { name: string }[] | null }>(dealIds, c =>
      supabaseAdmin.from('club_sponsor_deals').select('id, business_name, package_name, club_sponsors(name)').eq('org_id', orgId).in('id', c)),
    whereIn<{ id: string; name: string }>(seasonIds, c => supabaseAdmin.from('league_seasons').select('id, name').eq('org_id', orgId).in('id', c)),
    whereIn<{ id: string; event_id: string | null; signup_id: string | null; event_name: string; adult_count: number; child_count: number; price_kind: string }>(eventPayIds, c =>
      supabaseAdmin.from('club_event_payments').select('id, event_id, signup_id, event_name, adult_count, child_count, price_kind').eq('org_id', orgId).in('id', c)),
    // A camp payment is named by its record's camp, never by a child (the record's lines hold the children; this never reads them).
    whereIn<{ id: string; club_camp_records: { event_id: string | null; signup_id: string | null; camp_name: string } | { event_id: string | null; signup_id: string | null; camp_name: string }[] | null }>(campPayIds, c =>
      supabaseAdmin.from('club_camp_payments').select('id, club_camp_records(event_id, signup_id, camp_name)').eq('org_id', orgId).in('id', c)),
  ]);
  const deal = new Map(deals.map(d => {
    const s = Array.isArray(d.club_sponsors) ? d.club_sponsors[0] : d.club_sponsors;
    return [d.id, { name: d.business_name ?? s?.name ?? '', pkg: d.package_name ?? '' }] as const;
  }));
  const teamName = new Map(teams.map(t => [t.id, t.name]));
  const tourName = new Map(tours.map(t => [t.id, t.name]));
  const seasonName = new Map(seasons.map(s => [s.id, s.name]));
  const eventPay = new Map(eventPays.map(e => [e.id, e]));
  const campPay = new Map(campPays.map(c => [c.id, Array.isArray(c.club_camp_records) ? c.club_camp_records[0] ?? null : c.club_camp_records]));
  const itemsOf = new Map<string, typeof itemRows>();
  for (const i of itemRows) itemsOf.set(i.online_payment_id, [...(itemsOf.get(i.online_payment_id) ?? []), i]);
  const regIds = [...new Set(itemRows.map(i => i.registration_id).filter((x): x is string => !!x))];
  const regs = await whereIn<{ id: string; player_first_name: string | null; player_last_name: string | null }>(regIds, c =>
    supabaseAdmin.from('league_registrations').select('id, player_first_name, player_last_name').in('id', c));
  const regName = new Map(regs.map(r => [r.id, { first: r.player_first_name ?? '', last: r.player_last_name ?? '' }]));

  const out = new Map<string, PaymentNames>();
  for (const r of list) {
    let who = r.description;
    let what = 'House league';
    let payer: string | null = null;
    let forName = r.description;
    let record: PaymentRecord | null = null;
    if (r.flow === 'tournament_team') {
      who = (r.team_id && teamName.get(r.team_id)) || r.description;
      const tour = (r.tournament_id && tourName.get(r.tournament_id)) || '';
      what = `${tour}${tour ? ' ' : ''}${SCOPE_WORDS.noun[r.scope ?? 'full']}`.trim();
      forName = tour || r.description;
      if (r.tournament_id) record = { kind: 'team', tournamentId: r.tournament_id, teamId: r.team_id };
    } else if (r.flow === 'sponsorship') {
      const d = r.sponsor_deal_id ? deal.get(r.sponsor_deal_id) : undefined;
      who = d?.name || r.description;
      what = PAYOUT_LINE_WORDS.sponsorship;
      forName = d?.pkg || PAYOUT_LINE_WORDS.sponsorship;
      if (r.sponsor_deal_id) record = { kind: 'deal', dealId: r.sponsor_deal_id };
    } else if (r.flow === 'event') {
      // Part 4 Session 3: the payment's own line is the event and its counts, never a person (/legal must-have 5).
      who = r.description;
      what = PAYOUT_LINE_WORDS.event;
      const e = r.club_event_payment_id ? eventPay.get(r.club_event_payment_id) : undefined;
      payer = ONLINE_PAYMENTS_WORDS.eventPayer(e ? eventPeople(e.adult_count, e.child_count, e.price_kind === 'one') : null);
      forName = e?.event_name || r.description;
      if (e?.event_id) record = { kind: 'signup', eventId: e.event_id, signupId: e.signup_id };
    } else if (r.flow === 'camp') {
      // Board Ready Stage 7 Session 4: the camp by its name, the payer "Sign-up", never a child's or a contact's name.
      const c = r.club_camp_payment_id ? campPay.get(r.club_camp_payment_id) : undefined;
      who = c?.camp_name || r.description;
      what = PAYOUT_LINE_WORDS.camp;
      payer = ONLINE_PAYMENTS_WORDS.eventPayer(null);
      forName = c?.camp_name || r.description;
      if (c?.event_id) record = { kind: 'camp', eventId: c.event_id, signupId: c.signup_id };
    } else {
      const items = itemsOf.get(r.id) ?? [];
      const kids = items.map(i => (i.registration_id && regName.get(i.registration_id)) || null)
        .filter((k): k is { first: string; last: string } => !!k && !!(k.first || k.last));
      if (kids.length) who = childrenWho(kids);
      forName = (r.season_id && seasonName.get(r.season_id)) || what;
      if (r.season_id) record = { kind: 'registration', seasonId: r.season_id, registrationId: items.find(i => i.registration_id)?.registration_id ?? null, children: items.length };
    }
    out.set(r.id, { who, what, payer: payer ?? who, forName, record });
  }
  return out;
}
