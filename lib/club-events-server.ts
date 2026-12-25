import 'server-only';
/**
 * A CLUB'S OWN EVENTS — the reads and writes (Board Ready Stage 5, Part 1; mig 556). Server only (supabaseAdmin bypasses row
 * security, so every query here is scoped by the caller's proved `orgId`: this is the tenant wall).
 *
 * The venue is the rep booking shape (`clubVenueFields`' first half): the library venue's id plus a copy of its name and
 * address, taken from the club's OWN active venue at save time — a venue id from another club, or an archived one, is refused
 * (a stored event whose venue was archived since keeps it until the venue is changed). Nothing here sends email (ask 9) or
 * writes the Audit log (ask 14).
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { isUuid } from './utils';
import { checkEventDraft, clockOf, type CheckedEventDraft, type ClubEvent, type ClubEventDraft, type ClubEventKind, type EventFieldErrors, type EventWhoSignsUp } from './club-events';
import { EVENTS_WORDS as W } from './club-events-words';
import { PAID_WORDS as PW } from './club-event-paid-words';
import { MOVE_WORDS as MV } from './club-event-move-words';
import type { EventMove } from './club-event-move';
import type { EventPriceKind, EventTaxClass } from './club-event-price';
import { paidEventsOpen } from './paid-events-open';
import { campsOpen } from './camps-open';
import { NO_CAMP_SETTINGS, OFFER_DAYS_DEFAULT, campDays, campIsPriced, isCampKind, sessionsForDatabase, sortSessions, type CampFacts, type CampSession, type CampSettings } from './club-event-camp';
import { CAMP_WORDS as CW } from './club-event-camp-words';
import { NO_LISTING, listingFactLines, listingWithin, type EventListing, type ListingOptions } from './club-event-listing';
import { eventReaches, type TeamClubEvent, type TeamScheduleAudience } from './club-event-team-row';
import { hasModuleEntitlement, isTournamentOnlyWorkspace, type EntitlementOrg } from './module-entitlements';
import { effectiveOrgFactsById } from './entitlement-grants';
import { isLiveLeagueSeasonStatus } from './family-link-reach';
import { getActiveRepProgramYear } from './db';
import { orgDayKey } from './timezone';
import { eventPagePath, isEventSlug, publicEventState } from './club-event-public';
import { publicClubRefusal } from './public-club-access';
import type { ClubVenueOption, FacilityType, Organization } from './types';
import { clubVenueOptions } from './where-field';

type Row = {
  id: string; name: string; kind: ClubEventKind; starts_on: string; ends_on: string; all_day: boolean;
  start_time: string | null; end_time: string | null; org_venue_id: string | null; location: string;
  location_address: string | null; shown_to: 'everyone' | 'staff'; about: string | null; cancelled_at: string | null;
  signups_on: boolean; signup_spots: number | null; signup_closes_on: string | null; who_signs_up: EventWhoSignsUp | null;
  signups_removed_count: number | null; signups_removed_at: string | null;
  price_kind: EventPriceKind; price_cents: number | null; price_adult_cents: number | null; price_child_cents: number | null;
  tax_class: EventTaxClass; hold_days: number; hold_manual: boolean | null; how_to_pay: string | null; teams_pay_by: string | null;
  /** Part 5 Session 3 part 4 (mig 641): the day the event's last move took it from (a team's schedule row says so, ask 82A). */
  moved_from_starts_on: string | null;
  /** Stage 7 (mig 660): a camp or clinic's own settings. */
  born_from_year: number | null; born_to_year: number | null; overnight: boolean | null; early_bird_until: string | null;
  rest_due_on: string | null;
  /** Stage 7 Session 3 (mig 666): the camp's sign-up switch and offer length. */
  camp_auto_accept: boolean | null; camp_offer_days: number | null;
};
const COLUMNS = 'id, name, kind, starts_on, ends_on, all_day, start_time, end_time, org_venue_id, location, location_address, shown_to, about, cancelled_at, signups_on, signup_spots, signup_closes_on, who_signs_up, signups_removed_count, signups_removed_at, price_kind, price_cents, price_adult_cents, price_child_cents, tax_class, hold_days, hold_manual, how_to_pay, teams_pay_by, moved_from_starts_on, born_from_year, born_to_year, overnight, early_bird_until, rest_due_on, camp_auto_accept, camp_offer_days';

/** A camp's settings as stored (mig 660); its sessions are read apart (`withCamps`). */
const campSettingsOf = (r: Row): CampSettings => ({
  bornFrom: r.born_from_year ?? null, bornTo: r.born_to_year ?? null, overnight: r.overnight === true,
  earlyBirdUntil: r.early_bird_until ?? null, restDueOn: r.rest_due_on ?? null,
  autoAccept: r.camp_auto_accept === true, offerDays: r.camp_offer_days ?? OFFER_DAYS_DEFAULT,
});

type SessionRow = { id: string; event_id: string; name: string; day_mode: 'run' | 'dates'; days: string[]; start_time: string; end_time: string;
  spots: number; price_cents: number | null; early_price_cents: number | null; deposit_cents: number | null; cancelled_at: string | null };
const SESSION_COLUMNS = 'id, event_id, name, day_mode, days, start_time, end_time, spots, price_cents, early_price_cents, deposit_cents, cancelled_at';

/**
 * Stage 7 (mig 660): each camp or clinic among these events with its sessions (one read for all of them). Every other kind is
 * returned as it came. A camp read while camps are closed still reads (staging shares the dev database); the doors that show it
 * ask `campsOpen()` themselves.
 */
export async function withCamps(orgId: string, events: ClubEvent[]): Promise<ClubEvent[]> {
  const ids = events.filter(e => isCampKind(e.kind)).map(e => e.id);
  if (!ids.length) return events;
  const rows = await fetchAllIn<SessionRow>(ids, (chunk, a, b) => supabaseAdmin.from('club_event_sessions').select(SESSION_COLUMNS)
    .eq('org_id', orgId).in('event_id', chunk).order('id').range(a, b));
  const byEvent = new Map<string, CampSession[]>();
  for (const r of rows) {
    const s: CampSession = {
      id: r.id, name: r.name, mode: r.day_mode === 'dates' ? 'dates' : 'run', days: [...r.days].sort(),
      startTime: clockOf(r.start_time) ?? r.start_time, endTime: clockOf(r.end_time) ?? r.end_time, spots: r.spots,
      priceCents: r.price_cents ?? null, earlyPriceCents: r.early_price_cents ?? null, depositCents: r.deposit_cents ?? null,
      ...(r.cancelled_at ? { cancelled: true } : {}),
    };
    (byEvent.get(r.event_id) ?? byEvent.set(r.event_id, []).get(r.event_id)!).push(s);
  }
  return events.map(e => (isCampKind(e.kind) ? { ...e, camp: { settings: e.camp?.settings ?? NO_CAMP_SETTINGS, sessions: sortSessions(byEvent.get(e.id) ?? []) } } : e));
}

const mapRow = (r: Row): ClubEvent => ({
  ...(isCampKind(r.kind) ? { camp: { settings: campSettingsOf(r), sessions: [] } } : {}),
  id: r.id, name: r.name, kind: r.kind, startsOn: r.starts_on, endsOn: r.ends_on, allDay: r.all_day,
  startTime: clockOf(r.start_time), endTime: clockOf(r.end_time), venueId: r.org_venue_id, location: r.location,
  locationAddress: r.location_address, shownTo: r.shown_to, about: r.about, cancelledAt: r.cancelled_at ?? null,
  signup: {
    on: r.signups_on === true, spots: r.signup_spots ?? null, closesOn: r.signup_closes_on ?? null,
    who: r.who_signs_up === 'team' || r.who_signs_up === 'both' ? r.who_signs_up : 'family',
    removedCount: r.signups_removed_count ?? null, removedAt: r.signups_removed_at ?? null,
  },
  paid: {
    kind: r.price_kind ?? 'free', cents: r.price_cents ?? null, adultCents: r.price_adult_cents ?? null, childCents: r.price_child_cents ?? null,
    taxClass: r.tax_class === 'exempt' ? 'exempt' : 'taxable', holdDays: r.hold_days ?? 7, holdManual: r.hold_manual === true, howToPay: r.how_to_pay ?? null,
    teamsPayBy: r.teams_pay_by ?? null,
  },
});

/** The sign-up settings a save writes (Part 3 ruling 5). */
const signupColumns = (s: CheckedEventDraft['signup']) => ({ signups_on: s.on, signup_spots: s.spots, signup_closes_on: s.closesOn, who_signs_up: s.who });

/** The price a save writes (Part 4 ruling 5, mig 578) — ONLY while paid events are open (lib/paid-events-open.ts), and only a
 *  save that carries the price section (/review 2026-11-30: a window opened before the switch, or any caller that doesn't send
 *  it, never turns a priced event Free). Closed, a save writes none of them, so the window behaves exactly as before Part 4. */
const priceColumns = (p: CheckedEventDraft['paid'], draft: ClubEventDraft) => (paidEventsOpen() && typeof draft.priceKind === 'string' ? {
  price_kind: p.kind, price_cents: p.cents, price_adult_cents: p.adultCents, price_child_cents: p.childCents,
  tax_class: p.taxClass, hold_days: p.holdDays, how_to_pay: p.howToPay, teams_pay_by: p.teamsPayBy,
  // A save from a window that predates "Release spots by hand" does not carry the choice and must not untick it (/review 2026-12-14).
  ...(typeof draft.holdManual === 'boolean' ? { hold_manual: p.holdManual } : {}),
} : {});

/**
 * Walk §603 call 1 (owner 2026-11-30): the books heading Club events is made when a club FIRST PRICES an event, so a treasurer can
 * budget ticket money before any arrives — never seeded, and never while paid events are closed (prices are written only while
 * they are open: `priceColumns`). The database makes it once (`club_event_money_word`, mig 578/581); after that it only reads.
 */
async function headingOnFirstPrice(orgId: string, written: Row | null): Promise<void> {
  if (!written || !paidEventsOpen() || written.price_kind === 'free') return;
  const { error } = await supabaseAdmin.rpc('club_event_money_word', { p_org: orgId });
  if (error) console.error('[club-events] the Club events books heading was not made (the first Mark received or payment makes it):', error.message);
}

/** The same for a camp (Board Ready Stage 7 Session 4, C14; mig 668): "Camps and clinics" is made when a club first prices a session. */
async function campHeadingOnFirstPrice(orgId: string, camp: CampFacts): Promise<void> {
  if (!campsOpen() || !campIsPriced(camp.sessions)) return;
  const { error } = await supabaseAdmin.rpc('club_camp_money_word', { p_org: orgId });
  if (error) console.error('[club-events] the Camps and clinics books heading was not made (the first priced sign-up makes it):', error.message);
}

/** Stage 7 (mig 660): a camp's own settings as a save writes them; every other kind writes them empty (null / false). */
const campColumns = (camp: CampFacts | null) => ({
  born_from_year: camp?.settings.bornFrom ?? null, born_to_year: camp?.settings.bornTo ?? null, overnight: camp?.settings.overnight ?? false,
  early_bird_until: camp?.settings.earlyBirdUntil ?? null, rest_due_on: camp?.settings.restDueOn ?? null,
  camp_auto_accept: camp?.settings.autoAccept ?? false, camp_offer_days: camp?.settings.offerDays ?? OFFER_DAYS_DEFAULT,
});

/** Stage 7 (C14): a camp's tax class is written whatever the paid switch says (its window always shows it to a registered club). */
const campTax = (v: CheckedEventDraft) => (v.camp ? { tax_class: v.paid.taxClass } : {});

/**
 * Session 3 (Board Ready Stage 7): after a camp's sessions are saved, the families a change reaches are emailed — a spot a
 * grown session offered (the switch on), and every family in a session whose days or times moved ("Move or cancel a session,
 * with family messages"). Loaded when asked, as the camp's door imports this module. Never throws: the save already stands.
 */
/** The spots the camp's switch offers now (and, put back, the offers that waited). Never throws: the save stands, and the
 *  six-hourly job sends any offer whose email is owed. */
export async function openCampSpots(orgId: string, eventId: string, renew: boolean): Promise<string[]> {
  if (!campsOpen()) return [];
  try {
    return await (await import('./club-camp-signup-server')).openCampOffers(orgId, eventId, renew);
  } catch (e) {
    console.error('[club-events] a camp\'s free spots were not offered:', e instanceof Error ? e.message : String(e));
    return [];
  }
}

async function tellCampFamilies(orgId: string, eventId: string, before: readonly Pick<CampSession, 'id' | 'days' | 'startTime' | 'endTime'>[],
  after: readonly CampSession[], offered: readonly string[]): Promise<void> {
  const was = new Map(before.map(s => [s.id, s]));
  const moved = after.filter(s => {
    const b = was.get(s.id);
    return !!b && (b.days.join() !== [...s.days].sort().join() || b.startTime !== s.startTime || b.endTime !== s.endTime);
  }).map(s => s.id);
  if (offered.length === 0 && moved.length === 0) return;
  try {
    const camp = await import('./club-camp-signup-server');
    await camp.sendCampOffers(offered);
    await camp.sendCampSessionNotices(orgId, eventId, moved, 'moved');
  } catch (e) {
    console.error('[club-events] a camp family email did not send:', e instanceof Error ? e.message : String(e));
  }
}

/** Has anyone signed up for this event, or any money been recorded on it? (mig 660's kind guard asks the same.) */
async function hasSignupsOrMoney(eventId: string): Promise<boolean> {
  // The sign-ups are read only through their one door (tests/unit/event-signup-taken-off-readers.test.ts); loaded when asked,
  // as that door imports this module.
  const { eventHasSignupsOrMoney } = await import('./club-event-signup-server');
  return eventHasSignupsOrMoney(eventId);
}

/** Stage 7 (mig 660, redefined by mig 666 `club_event_sessions_set`): the camp's whole list of sessions. Its refusal code, as
 *  is, with the session it names (Session 3: a session with anyone on it can't go, and its spots can't drop below the children
 *  holding one); on success, the waitlisted children a grown session offered a spot to (the switch on). */
async function setCampSessions(orgId: string, eventId: string, sessions: readonly CampSession[]):
  Promise<{ ok: true; offered: string[] } | { ok: false; code: string; detail?: string }> {
  const { data, error } = await supabaseAdmin.rpc('club_event_sessions_set', { p_org: orgId, p_event: eventId, p_sessions: sessionsForDatabase(sessions) });
  if (error) {
    if (error.code === 'ES080' || error.code === 'ES082') return { ok: false, code: error.code };
    throw error;
  }
  const out = data as { ok: boolean; code?: string; detail?: string; offered?: string[] };
  return out.ok ? { ok: true, offered: out.offered ?? [] } : { ok: false, code: out.code ?? 'refused', detail: out.detail };
}

/** A session-set refusal in the window's words (Session 3: the two that name a session). */
function sessionsRefusal(set: { code: string; detail?: string }): string {
  if (set.code === 'has_signups') return CW.check.hasSignups(set.detail ?? '');
  if (set.code === 'spots_below') {
    const [name, held] = (set.detail ?? '').split('|');
    return CW.check.spotsBelow(name ?? '', Number(held) || 0);
  }
  return CW.check.sessionFix;
}

/** The database's two refusals of a save that would strand the people coming (mig 569 `club_events_signups_guard`), worded. */
function signupRefusal(error: { code?: string; details?: string | null }): EventFieldErrors | null {
  // Stage 7 (mig 660): an event with sign-ups or money stays a camp, or stays not one; a camp keeps a session.
  if (error.code === 'ES081') return { kind: CW.check.kindLocked };
  if (error.code === 'ES080') return { sessions: CW.check.needsASession };
  // Session 4 (C14, mig 668): once anyone has paid, a camp keeps its GST/HST choice.
  if (error.code === 'ES099') return { taxClass: CW.tax.locked };
  if (error.code === 'ES010') return { shownTo: W.check.peopleSignedUp(Number(error.details) || 0) };
  if (error.code === 'ES011') return { signupSpots: W.check.spotsBelow(Number(error.details) || 0) };
  // Part 5 (mig 625): Each team while families are coming; families on a Club staff event.
  if (error.code === 'ES065') return { signupWho: W.check.familiesTeamOnly(Number(error.details) || 0) };
  if (error.code === 'ES060') return { signupWho: W.check.familiesNeedEveryone };
  // Part 4 (ruling 5, mig 578 club_events_money_guard): paid to free while anyone with a price is coming.
  if (error.code === 'ES020') return { priceKind: PW.check.paidToFree(Number(error.details) || 0) };
  // Session 4B Session 2 (mig 592 club_events_move_guard; /legal 4B M5): a new day, start time or venue while anyone is paid or
  // held goes through Move this event, never the window's autosave or any other door.
  if (error.code === 'ES051') return { startsOn: MV.refuse.window };
  return null;
}

/** Session 4B Session 2 (owner call 1, 2026-12-03): the club's live events still to come at one venue — the Venue library asks
 *  which hold paid or held sign-ups before a rename or a new address. */
export async function readUpcomingEventsAtVenue(orgId: string, venueId: string, today: string): Promise<{ id: string; name: string }[]> {
  if (!isUuid(venueId)) return [];
  const { data, error } = await supabaseAdmin.from('club_events').select('id, name')
    .eq('org_id', orgId).eq('org_venue_id', venueId).is('cancelled_at', null).gte('ends_on', today);
  if (error) throw error;
  return (data ?? []) as { id: string; name: string }[];
}

/** Session 4B Session 2 (mig 592; /legal 4B S9): when the event's end time last changed outside Move this event, or null. */
export async function readEndTimeChangedAt(eventId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from('club_events').select('end_time_changed_at').eq('id', eventId).maybeSingle();
  if (error) throw error;
  return (data as { end_time_changed_at: string | null } | null)?.end_time_changed_at ?? null;
}

/** Every one of the club's events (the list groups them; a club keeps tens, not thousands). */
export async function readClubEvents(orgId: string): Promise<ClubEvent[]> {
  const rows = await fetchAll<Row>((a, b) => supabaseAdmin.from('club_events').select(COLUMNS)
    .eq('org_id', orgId).order('starts_on').order('id').range(a, b));
  return withCamps(orgId, rows.map(mapRow));
}

/** Does the club have a camp or clinic? Events' Sign-ups tab joins once it does (Board Ready Stage 7 Session 3, ruling 1).
 *  While camps are held, never. */
export async function clubHasCamps(orgId: string): Promise<boolean> {
  if (!campsOpen()) return false;
  const { count, error } = await supabaseAdmin.from('club_events').select('id', { count: 'exact', head: true })
    .eq('org_id', orgId).in('kind', ['camp', 'clinic']);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/** The club's camps and clinics, not cancelled, whose rest is due on or before `upTo`, with their sessions: the only camps the
 *  rest reminder (C21) can be open on, read without the club's whole event list. */
export async function readCampsRestDueBy(orgId: string, upTo: string): Promise<ClubEvent[]> {
  const rows = await fetchAll<Row>((a, b) => supabaseAdmin.from('club_events').select(COLUMNS).eq('org_id', orgId).in('kind', ['camp', 'clinic'])
    .is('cancelled_at', null).not('rest_due_on', 'is', null).lte('rest_due_on', upTo).order('id').range(a, b));
  return withCamps(orgId, rows.map(mapRow));
}

/** One of the club's events, or null when it isn't this club's (or is gone). A camp comes with its sessions. */
export async function readClubEvent(orgId: string, id: string): Promise<ClubEvent | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await supabaseAdmin.from('club_events').select(COLUMNS).eq('org_id', orgId).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? (await withCamps(orgId, [mapRow(data as Row)]))[0] : null;
}

/** The venue's words as an event keeps them: trimmed to the event's own limits (mig 556: 200 and 300), since the library's columns
 *  have none — a long name or address never refuses an event, or a library rename that carries forward (/review 2026-11-27). */
export const EVENT_LOCATION_MAX = 200;
export const EVENT_ADDRESS_MAX = 300;
const eventWords = (id: string, name: string, address: string | null) =>
  ({ id, name: name.slice(0, EVENT_LOCATION_MAX), address: address ? address.slice(0, EVENT_ADDRESS_MAX) : null });

/** The club's own active venue, with the words an event copies. Null for another club's, an archived one, or none. */
async function libraryVenue(orgId: string, venueId: string): Promise<{ id: string; name: string; address: string | null } | null> {
  if (!isUuid(venueId)) return null;
  const { data, error } = await supabaseAdmin.from('org_venues').select('id, name, address')
    .eq('org_id', orgId).eq('id', venueId).eq('is_active', true).maybeSingle();
  if (error) throw error;
  return data ? eventWords(data.id as string, data.name as string, (data.address as string | null) ?? null) : null;
}

export type SaveEventResult = { ok: true; event: ClubEvent } | { ok: false; errors: EventFieldErrors } | { ok: false; notFound: true };

/** Add an event (create asks: the window's "Add event"). */
export async function addClubEvent(orgId: string, userId: string | null, draft: ClubEventDraft): Promise<SaveEventResult> {
  const checked = checkEventDraft(draft);
  if (!checked.ok) return checked;
  const venue = await libraryVenue(orgId, checked.value.venueId);
  if (!venue) return { ok: false, errors: { venueId: W.check.venueGone } };
  const v = checked.value;
  const row = {
    name: v.name, kind: v.kind, starts_on: v.startsOn, ends_on: v.endsOn, all_day: v.allDay,
    start_time: v.startTime, end_time: v.endTime, org_venue_id: venue.id, location: venue.name, location_address: venue.address,
    shown_to: v.shownTo, about: v.about, created_by: userId, ...signupColumns(v.signup), ...priceColumns(v.paid, draft),
    ...campColumns(v.camp), ...campTax(v),
  };
  // Stage 7 (mig 663): a camp and its sessions are added in ONE step, so a failure leaves no camp without a session and a second
  // Add of the same sessions (a lost response) answers with the camp already made.
  if (v.camp) {
    const { data: made, error: madeError } = await supabaseAdmin.rpc('club_event_add_camp', {
      p_org: orgId, p_event: row, p_sessions: sessionsForDatabase(v.camp.sessions),
    });
    if (madeError) {
      if (madeError.code === 'ES080' || madeError.code === 'ES082') return { ok: false, errors: { sessions: CW.check.sessionFix } };
      throw madeError;
    }
    const out = made as { ok: boolean; code?: string; event?: Row };
    if (!out.ok || !out.event) return { ok: false, errors: { sessions: CW.check.sessionFix } };
    await campHeadingOnFirstPrice(orgId, v.camp);
    const [camp] = await withCamps(orgId, [mapRow(out.event)]);
    return { ok: true, event: camp };
  }
  const { data, error } = await supabaseAdmin.from('club_events').insert({ org_id: orgId, ...row }).select(COLUMNS).single();
  if (error) throw error;
  await headingOnFirstPrice(orgId, data as Row);
  return { ok: true, event: mapRow(data as Row) };
}

/**
 * Change an event (edit saves as you go, ask 3): the whole draft is proved each time, so a field that would leave the event
 * unwhole is held with its words and nothing is written. Every field can change, the kind included; a stored kind Part 1
 * doesn't offer keeps its kind. The venue's words are copied again only when the venue changes (a rename reaches an upcoming
 * event through the library's own carry), so an archived venue an event already holds stays.
 */
export async function changeClubEvent(orgId: string, id: string, draft: ClubEventDraft): Promise<SaveEventResult> {
  // Only what the save needs (each autosave asks): the kind it may keep, and the venue it holds.
  if (!isUuid(id)) return { ok: false, notFound: true };
  const { data: held, error: readError } = await supabaseAdmin.from('club_events')
    .select('kind, org_venue_id, location, location_address').eq('org_id', orgId).eq('id', id).maybeSingle();
  if (readError) throw readError;
  if (!held) return { ok: false, notFound: true };
  const existing = {
    kind: held.kind as ClubEventKind, venueId: held.org_venue_id as string | null,
    location: held.location as string, locationAddress: held.location_address as string | null,
  };
  const checked = checkEventDraft(draft, { allowKind: existing.kind });
  if (!checked.ok) return checked;
  const v = checked.value;
  // Stage 7 (C18's hold): while camps are closed a camp is not changed, and nothing becomes one (staging shares the dev database).
  if ((isCampKind(existing.kind) || isCampKind(v.kind)) && !campsOpen()) return { ok: false, errors: { kind: W.check.kind } };
  let where: { org_venue_id: string | null; location: string; location_address: string | null } = {
    org_venue_id: existing.venueId, location: existing.location, location_address: existing.locationAddress,
  };
  if (v.venueId !== existing.venueId) {
    const venue = await libraryVenue(orgId, v.venueId);
    if (!venue) return { ok: false, errors: { venueId: W.check.venueGone } };
    where = { org_venue_id: venue.id, location: venue.name, location_address: venue.address };
  }
  let campOffered: string[] = [];
  let campBefore: Pick<CampSession, 'id' | 'days' | 'startTime' | 'endTime'>[] = [];
  // Stage 7 (mig 660): a camp's sessions are written FIRST — an event becomes a camp only once it has one, and the database then
  // sets its days and time from them, so the update below never writes a camp's days or time.
  if (v.camp) {
    // Becoming a camp: refused before any session is written while anyone has signed up or paid (mig 660's ES081 holds it too;
    // asked first so a refused change leaves no sessions behind on the event).
    if (!isCampKind(existing.kind) && await hasSignupsOrMoney(id)) return { ok: false, errors: { kind: CW.check.kindLocked } };
    // Session 3: the sessions as they were, so a moved one's families are told (days and times only).
    if (isCampKind(existing.kind)) {
      const { data: was, error: wasError } = await supabaseAdmin.from('club_event_sessions').select('id, days, start_time, end_time').eq('event_id', id);
      if (wasError) throw wasError;
      campBefore = ((was ?? []) as { id: string; days: string[]; start_time: string; end_time: string }[])
        .map(r => ({ id: r.id, days: [...r.days].sort(), startTime: r.start_time.slice(0, 5), endTime: r.end_time.slice(0, 5) }));
    }
    const set = await setCampSessions(orgId, id, v.camp.sessions);
    if (!set.ok) return set.code === 'not_found' ? { ok: false, notFound: true } : { ok: false, errors: { sessions: sessionsRefusal(set) } };
    campOffered = set.offered;
  }
  const when = v.camp ? {} : { starts_on: v.startsOn, ends_on: v.endsOn, all_day: v.allDay, start_time: v.startTime, end_time: v.endTime };
  const { data, error } = await supabaseAdmin.from('club_events').update({
    name: v.name, kind: v.kind, ...when, ...where, shown_to: v.shownTo, about: v.about, ...signupColumns(v.signup), ...priceColumns(v.paid, draft),
    ...campColumns(v.camp), ...campTax(v),
    updated_at: new Date().toISOString(),
  }).eq('org_id', orgId).eq('id', id).select(COLUMNS).maybeSingle();
  if (error) {
    // The sessions are already saved: a moved one's families are told now, or never (the next save sees no move).
    if (v.camp && campsOpen()) await tellCampFamilies(orgId, id, campBefore, v.camp.sessions, campOffered);
    const refused = signupRefusal(error);
    if (refused) return { ok: false, errors: refused };
    throw error;
  }
  await headingOnFirstPrice(orgId, (data as Row | null) ?? null);
  if (!data) return { ok: false, notFound: true };
  if (v.camp) await campHeadingOnFirstPrice(orgId, v.camp);
  // A camp's dates are the database's, set by its sessions AFTER the update's own row was read (mig 660 follows them): read it
  // again, so the answer carries the days the sessions gave it (a banquet made a camp says its first session's day at once).
  if (v.camp) {
    const again = await readClubEvent(orgId, id);
    // Session 3: a grown session's offers, and a moved session's families, are emailed now (awaited, each in its own try).
    // The switch was written after the sessions, so free spots are offered here: turning it on offers the line at once.
    if (again && campsOpen()) {
      await tellCampFamilies(orgId, id, campBefore, v.camp.sessions, [...campOffered, ...await openCampSpots(orgId, id, false)]);
    }
    return again ? { ok: true, event: again } : { ok: false, notFound: true };
  }
  const [event] = await withCamps(orgId, [mapRow(data as Row)]);
  return { ok: true, event };
}

/** Delete an event (ask 4). True when a row went; 'money' when it is refused because someone is held or has paid, even if
 *  refunded since (Part 4 ruling 8, mig 578 ES021: "Cancel it instead"). */
export async function deleteClubEvent(orgId: string, id: string): Promise<boolean | 'money'> {
  if (!isUuid(id)) return false;
  const { data, error } = await supabaseAdmin.from('club_events').delete().eq('org_id', orgId).eq('id', id).select('id');
  if (error?.code === 'ES021') return 'money';
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

/** The club's active venues for the window's Where list (name over address and facility count; archived ones are hidden).
 *  `venueId`: that one venue alone (the one just added). */
export async function readEventVenues(orgId: string, venueId?: string): Promise<ClubVenueOption[]> {
  type VenueRow = {
    id: string; name: string; address: string | null; province: string | null;
    org_venue_facilities: { id: string; name: string; facility_type: FacilityType; display_order: number }[] | null;
  };
  const rows = await fetchAll<VenueRow>((a, b) => {
    const q = supabaseAdmin.from('org_venues')
      .select('id, name, address, province, org_venue_facilities(id, name, facility_type, display_order)')
      .eq('org_id', orgId).eq('is_active', true);
    return (venueId ? q.eq('id', venueId) : q).order('name').order('id').range(a, b);
  });
  return clubVenueOptions(rows.map(r => ({
    id: r.id, name: r.name, address: r.address, province: r.province,
    facilities: (r.org_venue_facilities ?? []).map(f => ({ id: f.id, name: f.name, facilityType: f.facility_type, displayOrder: f.display_order })),
  })));
}

// ── Field time (Part 2, mig 562): the slots an event holds ──────────────────────────────────────────────────────────

/** One slot a club event holds, with the event's name and who it is shown to. */
export interface EventHeldSlot {
  slotId: string; eventId: string; eventName: string; shownTo: 'everyone' | 'staff';
  scheduleId: string; startsAt: string; endsAt: string; venueId: string; facilityId: string | null; sectionMask: number;
}

type HeldRow = {
  slot_id: string; event_id: string;
  club_events: { name: string; shown_to: 'everyone' | 'staff' } | null;
  club_schedule_slots: { schedule_id: string; starts_at: string; ends_at: string; org_venue_id: string; facility_id: string | null; section_mask: number | null } | null;
};
const HELD_SELECT = 'slot_id, event_id, club_events!inner(name, shown_to), club_schedule_slots!inner(schedule_id, starts_at, ends_at, org_venue_id, facility_id, section_mask, removed_at)';
const heldOf = (r: HeldRow): EventHeldSlot | null => (r.club_events && r.club_schedule_slots ? {
  slotId: r.slot_id, eventId: r.event_id, eventName: r.club_events.name, shownTo: r.club_events.shown_to,
  scheduleId: r.club_schedule_slots.schedule_id, startsAt: r.club_schedule_slots.starts_at, endsAt: r.club_schedule_slots.ends_at,
  venueId: r.club_schedule_slots.org_venue_id, facilityId: r.club_schedule_slots.facility_id, sectionMask: r.club_schedule_slots.section_mask ?? 0,
} : null);

/**
 * Every slot the club's events hold that starts in [fromIso, toIso] — the clash pool's field time (ruling 10) and the
 * permit's Booked (ruling 6). A slot taken off its schedule (`removed_at`) holds nothing. A cancelled event holds nothing
 * (its rows go when it is cancelled, mig 562).
 */
export async function readEventFieldTimeIn(orgId: string, fromIso: string, toIso: string): Promise<EventHeldSlot[]> {
  const rows = await fetchAll<HeldRow>((a, b) => supabaseAdmin.from('club_schedule_slot_events').select(HELD_SELECT)
    .eq('org_id', orgId).is('club_schedule_slots.removed_at', null)
    .gte('club_schedule_slots.starts_at', fromIso).lte('club_schedule_slots.starts_at', toIso)
    .order('slot_id').range(a, b));
  return rows.map(heldOf).filter((x): x is EventHeldSlot => !!x);
}

/** The slots these events hold (the event window, its page, the calendar), by event. */
export async function readEventFieldTime(orgId: string, eventIds: readonly string[]): Promise<Map<string, EventHeldSlot[]>> {
  const ids = [...new Set(eventIds)].filter(isUuid);
  const out = new Map<string, EventHeldSlot[]>();
  if (!ids.length) return out;
  const rows = await fetchAll<HeldRow>((a, b) => supabaseAdmin.from('club_schedule_slot_events').select(HELD_SELECT)
    .eq('org_id', orgId).in('event_id', ids).is('club_schedule_slots.removed_at', null).order('slot_id').range(a, b));
  for (const h of rows.map(heldOf)) if (h) (out.get(h.eventId) ?? out.set(h.eventId, []).get(h.eventId)!).push(h);
  for (const list of out.values()) list.sort((x, y) => x.startsAt.localeCompare(y.startsAt) || x.slotId.localeCompare(y.slotId));
  return out;
}

/** The names of these events, and whether each is cancelled (a schedule's holder line, Give it to). */
export async function readEventNames(orgId: string, eventIds: readonly string[]): Promise<Map<string, { name: string; cancelled: boolean }>> {
  const ids = [...new Set(eventIds)].filter(isUuid);
  if (!ids.length) return new Map();
  const { data, error } = await supabaseAdmin.from('club_events').select('id, name, cancelled_at').eq('org_id', orgId).in('id', ids);
  if (error) throw error;
  return new Map((data ?? []).map(r => [r.id as string, { name: r.name as string, cancelled: !!r.cancelled_at }]));
}

type MoveRow = {
  event_id: string; moved_at: string; refund_all: boolean;
  from_starts_on: string; from_all_day: boolean; from_start_time: string | null; from_location: string | null;
  to_starts_on: string; to_all_day: boolean; to_start_time: string | null; to_location: string | null;
};
const MOVE_COLUMNS = 'event_id, moved_at, refund_all, from_starts_on, from_all_day, from_start_time, from_location, to_starts_on, to_all_day, to_start_time, to_location';
const moveOf = (m: MoveRow): EventMove => ({
  at: m.moved_at, refundAll: m.refund_all,
  from: { day: m.from_starts_on, allDay: m.from_all_day, startTime: m.from_start_time, venue: m.from_location },
  to: { day: m.to_starts_on, allDay: m.to_all_day, startTime: m.to_start_time, venue: m.to_location },
});

/**
 * Part 4 (mig 641), part 5 (mig 648): for these events, every press of Move this event, oldest first (club_event_moves, the rule
 * club_event_team_after_move uses, never a plain edit of the day), each with its full-refund tick and where the event was and went.
 * A team's bill reads them: whether a move came after its list (take-offs open), whether one promised a refund, and what moved.
 */
export async function readEventMoves(eventIds: readonly string[]): Promise<Map<string, EventMove[]>> {
  const ids = [...new Set(eventIds)].filter(isUuid);
  if (!ids.length) return new Map();
  // Chunked (review 12-13): a club-wide bill read (Coming due, the brief) can name hundreds of events.
  const moves = await fetchAllIn<MoveRow>(ids, (chunk, a, b) => supabaseAdmin.from('club_event_moves')
    .select(MOVE_COLUMNS).in('event_id', chunk).order('moved_at').order('id').range(a, b));
  const out = new Map<string, EventMove[]>();
  // Chunks arrive one after another, so each event's moves stay in time order within its own chunk.
  for (const m of moves) (out.get(m.event_id) ?? out.set(m.event_id, []).get(m.event_id)!).push(moveOf(m));
  return out;
}

/**
 * Which of these events exist for this club AND are shown to everyone (not "Club staff only"). A sponsor deal's place check
 * asks it (owner 2026-12-05): a staff-only event has no page the business's logo could sit on, so it counts like a deleted
 * one. A cancelled event still has its page, so it counts as found.
 */
export async function readEventIdsShownToEveryone(orgId: string, eventIds: readonly string[]): Promise<Set<string>> {
  const ids = [...new Set(eventIds)].filter(isUuid);
  if (!ids.length) return new Set();
  const { data, error } = await supabaseAdmin.from('club_events').select('id').eq('org_id', orgId).eq('shown_to', 'everyone').in('id', ids);
  if (error) throw error;
  return new Set((data ?? []).map(r => r.id as string));
}

/**
 * The club's events Give it to may offer on a schedule: not cancelled, at one of these venues, on a day in [fromDay, toDay]
 * (club zone). The window offers each slot only the events on its own day at its own venue (ruling 4, the drawing's tab 3).
 */
export async function readGivableEvents(orgId: string, venueIds: readonly string[], fromDay: string, toDay: string):
  Promise<{ id: string; name: string; startsOn: string; endsOn: string; venueId: string; allDay: boolean; startTime: string | null; endTime: string | null }[]> {
  const venues = [...new Set(venueIds)].filter(isUuid);
  if (!venues.length) return [];
  const rows = await fetchAll<{ id: string; name: string; starts_on: string; ends_on: string; org_venue_id: string; all_day: boolean; start_time: string | null; end_time: string | null }>((a, b) =>
    supabaseAdmin.from('club_events').select('id, name, starts_on, ends_on, org_venue_id, all_day, start_time, end_time')
      .eq('org_id', orgId).in('org_venue_id', venues).is('cancelled_at', null)
      .lte('starts_on', toDay).gte('ends_on', fromDay).order('starts_on').order('id').range(a, b));
  return rows.map(r => ({ id: r.id, name: r.name, startsOn: r.starts_on, endsOn: r.ends_on, venueId: r.org_venue_id,
    allDay: r.all_day, startTime: clockOf(r.start_time), endTime: clockOf(r.end_time) }));
}

/**
 * The club's events on a day in [fromDay, toDay] at these venues (null = any venue), not cancelled — Close a place's
 * "Not changed here" (E7, ruling 12), which then asks the one closure-meets-event rule (`closureMeeting`) of each.
 */
export async function readEventsAt(orgId: string, venueIds: readonly string[] | null, fromDay: string, toDay: string): Promise<ClubEvent[]> {
  const venues = venueIds ? [...new Set(venueIds)].filter(isUuid) : null;
  if (venues && !venues.length) return [];
  const rows = await fetchAll<Row>((a, b) => {
    let q = supabaseAdmin.from('club_events').select(COLUMNS).eq('org_id', orgId).is('cancelled_at', null)
      .not('org_venue_id', 'is', null).lte('starts_on', toDay).gte('ends_on', fromDay);
    if (venues) q = q.in('org_venue_id', venues);
    return q.order('starts_on').order('id').range(a, b);
  });
  return withCamps(orgId, rows.map(mapRow));
}

/** The window's ticks (ruling 4): the event holds exactly these slots. The database refuses a slot that isn't open or doesn't
 *  fit (mig 562 `club_event_hold_set`); its code comes back as is. */
export async function setEventFieldTime(orgId: string, eventId: string, slotIds: readonly string[]):
  Promise<{ ok: true } | { ok: false; code: string; slotId?: string }> {
  const { data, error } = await supabaseAdmin.rpc('club_event_hold_set', { p_org: orgId, p_event: eventId, p_slots: [...new Set(slotIds)] });
  if (error) throw error;
  const out = data as { ok: boolean; code?: string; slotId?: string };
  return out.ok ? { ok: true } : { ok: false, code: out.code ?? 'refused', ...(out.slotId ? { slotId: out.slotId } : {}) };
}

/**
 * Cancel an event, or put it back (Part 2 ruling 11). Cancelling lets go of its field time (mig 562's trigger, which names the
 * event on each slot); putting it back brings none of it back. The event as it now stands and whether THIS press changed it,
 * or null when it isn't this club's. A second press changes nothing (a cancelled event keeps the first cancel's time), so
 * the route emails the sign-ups (Part 3 ruling 11) only on the press that changed it.
 */
export async function setEventCancelled(orgId: string, id: string, cancelled: boolean): Promise<{ event: ClubEvent; changed: boolean } | 'paid' | null> {
  if (!isUuid(id)) return null;
  const q = supabaseAdmin.from('club_events')
    .update({ cancelled_at: cancelled ? new Date().toISOString() : null, updated_at: new Date().toISOString() })
    .eq('org_id', orgId).eq('id', id);
  const { data, error } = await (cancelled ? q.is('cancelled_at', null) : q.not('cancelled_at', 'is', null)).select(COLUMNS).maybeSingle();
  // Part 4 Session 2 (mig 578 ES022): until Session 4 builds refunds, an event with a sign-up marked paid isn't cancelled — the
  // shipped cancel email would tell a paying family there's nothing to do.
  if (error?.code === 'ES022') return 'paid';
  if (error) throw error;
  if (data) return { event: mapRow(data as Row), changed: true };
  const event = await readClubEvent(orgId, id);
  return event ? { event, changed: false } : null;
}

/**
 * The club's events meeting [fromDay, toDay] for the club calendar (Part 2 ruling 7), cancelled ones included (struck
 * through), each with the slots it holds and their schedule's name. Every event of the club is read whoever is shown it:
 * the calendar shows club events only to someone who opens Events (`calendarPrograms`), and Club staff events never leave
 * the admin's calendar (no public read reaches this).
 */
export async function readCalendarEvents(orgId: string, fromDay: string, toDay: string): Promise<{ event: ClubEvent; held: (EventHeldSlot & { scheduleName: string })[] }[]> {
  const rows = await fetchAll<Row>((a, b) => supabaseAdmin.from('club_events').select(COLUMNS)
    .eq('org_id', orgId).lte('starts_on', toDay).gte('ends_on', fromDay).order('starts_on').order('id').range(a, b));
  // Stage 7 (C3): a camp is on its session days only, so the calendar reads its sessions.
  const events = await withCamps(orgId, rows.map(mapRow));
  if (!events.length) return [];
  const held = await readEventFieldTime(orgId, events.filter(e => !e.cancelledAt).map(e => e.id));
  const scheduleIds = [...new Set([...held.values()].flat().map(h => h.scheduleId))];
  // parts-ok: by id, the exact schedules an event's slots stand on; a part is named by its own label ("From Time added Nov 16").
  const names = scheduleIds.length
    ? await fetchAll<{ id: string; name: string; part_label: string | null }>((a, b) => supabaseAdmin.from('club_schedules')
      .select('id, name, part_label').eq('org_id', orgId).in('id', scheduleIds).order('id').range(a, b))
    : [];
  const nameOf = new Map(names.map(s => [s.id, s.part_label ?? s.name]));
  return events.map(event => ({ event, held: (held.get(event.id) ?? []).map(h => ({ ...h, scheduleName: nameOf.get(h.scheduleId) ?? '' })) }));
}

// ── Where an event is listed (Part 2 Session 3, mig 565): the window's "Also on these schedules", and E12's team rows ──

type ListingRow = { event_id: string; scope: 'rep' | 'season'; rep_team_id: string | null; season_id: string | null; division_id: string | null };
const LISTING_COLUMNS = 'event_id, scope, rep_team_id, season_id, division_id';

/** Rows → the window's shape (a season's "all" row beats any division row of it; the writer never stores both). */
function listingOf(rows: readonly ListingRow[]): EventListing {
  const rep = rows.filter(r => r.scope === 'rep');
  const repTeams: EventListing['repTeams'] = !rep.length ? null
    : rep.some(r => !r.rep_team_id) ? 'all' : rep.map(r => r.rep_team_id!).sort();
  const bySeason = new Map<string, ListingRow[]>();
  for (const r of rows) if (r.scope === 'season' && r.season_id) (bySeason.get(r.season_id) ?? bySeason.set(r.season_id, []).get(r.season_id)!).push(r);
  const seasons = [...bySeason].map(([seasonId, list]) => ({
    seasonId, divisionIds: list.some(r => !r.division_id) ? 'all' as const : list.map(r => r.division_id!).sort(),
  }));
  return { repTeams, seasons };
}

/** Each event's listing (the window, the event page), by event id; an event with none is absent. */
export async function readEventListings(orgId: string, eventIds: readonly string[]): Promise<Map<string, EventListing>> {
  const ids = [...new Set(eventIds)].filter(isUuid);
  if (!ids.length) return new Map();
  const rows = await fetchAll<ListingRow>((a, b) => supabaseAdmin.from('club_event_listings').select(LISTING_COLUMNS)
    .eq('org_id', orgId).in('event_id', ids).order('id').range(a, b));
  const byEvent = new Map<string, ListingRow[]>();
  for (const r of rows) (byEvent.get(r.event_id) ?? byEvent.set(r.event_id, []).get(r.event_id)!).push(r);
  return new Map([...byEvent].map(([id, list]) => [id, listingOf(list)]));
}

/** The house league seasons a listing may name (ruling 13: running on the event's day), plus any it already names. */
async function listingSeasons(orgId: string, day: string | null, keep: readonly string[]): Promise<ListingOptions['seasons']> {
  type SeasonRow = { id: string; name: string; status: string; season_start_date: string | null; season_end_date: string | null };
  const rows = await fetchAll<SeasonRow>((a, b) =>
    supabaseAdmin.from('league_seasons').select('id, name, status, season_start_date, season_end_date')
      .eq('org_id', orgId).order('season_start_date').order('id').range(a, b));
  const kept = new Set(keep);
  // Running on the day: its dates hold the day, and it isn't finished. A season with no dates can't be said to run.
  const running = (s: SeasonRow) => !!day && isLiveLeagueSeasonStatus(s.status)
    && !!s.season_start_date && !!s.season_end_date && s.season_start_date <= day && day <= s.season_end_date;
  const seasons = rows.filter(s => running(s) || kept.has(s.id));
  if (!seasons.length) return [];
  const divisions = await fetchAll<{ id: string; season_id: string; name: string }>((a, b) => supabaseAdmin.from('league_divisions')
    .select('id, season_id, name').in('season_id', seasons.map(s => s.id)).order('sort_order').order('name').order('id').range(a, b));
  return seasons.map(s => ({ id: s.id, name: s.name, divisions: divisions.filter(d => d.season_id === s.id).map(d => ({ id: d.id, name: d.name })) }));
}

/**
 * What the window may offer (ruling 13): the club's running rep teams (a live season), and the house league seasons running
 * on `day`. A listing the event already holds keeps its seasons and its unarchived teams offered, so they can be unticked.
 */
export async function readListingOptions(orgId: string, day: string | null, current: EventListing = NO_LISTING): Promise<ListingOptions> {
  const keep = new Set(Array.isArray(current.repTeams) ? current.repTeams : []);
  const [teams, seasons] = await Promise.all([
    // Lazily: club-schedule-server reads this file's event names, so a static import would make the two a cycle.
    import('./club-schedule-server').then(m => m.readClubTeams(orgId, { repTeams: true })),
    listingSeasons(orgId, day, current.seasons.map(s => s.seasonId)),
  ]);
  return { repTeams: teams.filter(t => t.season || keep.has(t.id)).map(t => ({ id: t.id, name: t.name })), seasons };
}

/** Write an event's whole listing (mig 565 `club_event_listing_set`; a refusal writes nothing). Its refusal code, as is. */
export async function setEventListing(orgId: string, eventId: string, listing: EventListing): Promise<{ ok: true } | { ok: false; code: string }> {
  const { error } = await supabaseAdmin.rpc('club_event_listing_set', {
    p_org: orgId, p_event: eventId,
    p_rep: listing.repTeams === null ? null : listing.repTeams === 'all' ? [] : listing.repTeams,
    p_seasons: listing.seasons.map(s => ({ seasonId: s.seasonId, divisionIds: s.divisionIds === 'all' ? null : s.divisionIds })),
  });
  if (!error) return { ok: true };
  const code = /^(listing_\w+)/.exec(error.message ?? '')?.[1];
  if (code) return { ok: false, code };
  throw error;
}

/**
 * Save the window's listing for this event: only what the window may offer on the event's first day is kept (a team that
 * left, a season not running that day and not already listed, drop: `listingWithin`), then written whole. The listing as
 * stored, or the refusal's code.
 */
export async function saveEventListing(orgId: string, event: Pick<ClubEvent, 'id' | 'startsOn'>, listing: EventListing,
  levels: readonly string[] | null = null):
  Promise<{ ok: true; listing: EventListing; options: ListingOptions } | { ok: false; code: string }> {
  const current = (await readEventListings(orgId, [event.id])).get(event.id) ?? NO_LISTING;
  const options = await readListingOptions(orgId, event.startsOn, current);
  const kept = listingWithin(levels ? await withinLevels(orgId, current, listing, levels) : listing, options);
  const out = await setEventListing(orgId, event.id, kept);
  return out.ok ? { ok: true, listing: levels ? await listingForLevels(orgId, kept, levels) : kept, options } : out;
}

/** The rep teams of these levels (Team Structure level limits; Part 5 ruling 54). */
export async function teamsOfLevels(orgId: string, levels: readonly string[]): Promise<Set<string>> {
  const teams = await import('./club-schedule-server').then(m => m.readClubTeams(orgId, { repTeams: true }));
  return new Set(teams.filter(t => !t.program && t.groupId && levels.includes(t.groupId)).map(t => t.id));
}

/**
 * Part 5 ruling 54 (Events read no level limit before, F3): a member limited to some levels lists an event only on their levels'
 * teams, and their save never takes another level's team off. "All" from them means all of THEIR teams; a stored "All" they
 * leave as it is stays "All".
 */
async function withinLevels(orgId: string, current: EventListing, wanted: EventListing, levels: readonly string[]): Promise<EventListing> {
  if (current.repTeams === 'all' && wanted.repTeams === 'all') return wanted;
  const mine = await teamsOfLevels(orgId, levels);
  const all = (await import('./club-schedule-server').then(m => m.readClubTeams(orgId, { repTeams: true }))).filter(t => !t.program).map(t => t.id);
  const had = current.repTeams === 'all' ? all : current.repTeams ?? [];
  const want = wanted.repTeams === 'all' ? [...mine] : wanted.repTeams ?? [];
  const out = [...new Set([...had.filter(id => !mine.has(id)), ...want.filter(id => mine.has(id))])];
  return { ...wanted, repTeams: out.length ? out : null };
}

/** The listing as a level-limited member's window holds it: only their levels' teams ("All" stays "All"). */
export async function listingForLevels(orgId: string, listing: EventListing, levels: readonly string[]): Promise<EventListing> {
  if (!Array.isArray(listing.repTeams)) return listing;
  const mine = await teamsOfLevels(orgId, levels);
  const kept = listing.repTeams.filter(id => mine.has(id));
  return { ...listing, repTeams: kept.length ? kept : null };
}

/** The event page's "Listed on" fact: a line per part, named as the window names them ([] when nothing is listed). */
export async function eventListedOnLines(orgId: string, event: Pick<ClubEvent, 'id' | 'startsOn'>): Promise<string[]> {
  const listing = (await readEventListings(orgId, [event.id])).get(event.id);
  if (!listing) return [];
  return listingFactLines(listing, await readListingOptions(orgId, event.startsOn, listing));
}

/** Does this club's PLAN carry Events (the hold included)? Every team-side read asks it, so a held or unbought Events shows a
 *  team nothing (Part 1 ruling 7: every new door asks the same plan question). Fails closed. */
export async function clubEventsOn(orgId: string): Promise<{ on: boolean; clubName: string }> {
  // The plan right now through the one door (free time included; plan-reader-door-guard), never the stored columns.
  const [facts, named] = await Promise.all([
    effectiveOrgFactsById([orgId]).then(m => m.get(orgId)),
    supabaseAdmin.from('organizations').select('name').eq('id', orgId).maybeSingle(),
  ]);
  if (named.error) throw named.error;
  if (!facts || !named.data) return { on: false, clubName: '' };
  const org: EntitlementOrg = { planId: facts.planId, subscriptionStatus: facts.subscriptionStatus, enabledAddons: facts.enabledAddons };
  return { on: !isTournamentOnlyWorkspace(org) && hasModuleEntitlement(org, 'module_events'), clubName: (named.data.name as string) ?? '' };
}

/** A rep team of the club, not archived, with a live program year: its listings count from the day that year was made. */
async function repSeasonBound(orgId: string, teamId: string): Promise<{ fromDay?: string; toDay?: string } | null> {
  const { data: t, error } = await supabaseAdmin.from('rep_teams').select('id').eq('id', teamId).eq('org_id', orgId).eq('is_archived', false).maybeSingle();
  if (error) throw error;
  if (!t) return null;
  const year = await getActiveRepProgramYear(teamId);
  return year ? { fromDay: orgDayKey(year.createdAt) } : null;
}

/** A house league season of the club: its listings fall between its dates (an open side bounds nothing). */
async function leagueSeasonBound(orgId: string, seasonId: string): Promise<{ fromDay?: string; toDay?: string } | null> {
  const { data, error } = await supabaseAdmin.from('league_seasons').select('season_start_date, season_end_date')
    .eq('id', seasonId).eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { fromDay: (data.season_start_date as string | null) ?? undefined, toDay: (data.season_end_date as string | null) ?? undefined };
}

/** Whose schedule: a rep team of the club, or a house league team (its season and division). */
export type ListedTeam = { kind: 'rep'; teamId: string } | { kind: 'league'; seasonId: string; divisionId: string | null };

/**
 * E12 — the club's events listed on this team's schedule, for this reader, meeting [fromDay, toDay] when given (club days).
 * The team must be the club's own (an archived rep team, another club's team or season lists nothing). Cancelled events stay,
 * struck through (ruling 11). Families get only an Everyone event (`eventReaches`). Nothing about who signed up is read.
 */
export async function readListedEvents(orgId: string, team: ListedTeam, audience: TeamScheduleAudience,
  range: { fromDay?: string; toDay?: string } = {}): Promise<TeamClubEvent[]> {
  if (team.kind === 'rep' ? !isUuid(team.teamId) : !isUuid(team.seasonId)) return [];
  // The plan gate and the team's own season are independent: read together. The team's season bounds what it lists
  // (/review 2026-11-28): a listing is the team's, not a season's, so without it last year's banquet would follow a rep
  // team into its next season (its List, its feed, its families' schedule). A rep team's season starts when its live
  // program year was made; a house league season runs between its dates. No live season, nothing listed.
  const [gate, bound] = await Promise.all([
    clubEventsOn(orgId),
    team.kind === 'rep' ? repSeasonBound(orgId, team.teamId) : leagueSeasonBound(orgId, team.seasonId),
  ]);
  if (!gate.on || !bound) return [];
  const fromDay = [range.fromDay, bound.fromDay].filter((d): d is string => !!d).sort().pop();
  const toDay = [range.toDay, bound.toDay].filter((d): d is string => !!d).sort()[0];
  range = { fromDay, toDay };
  let q = supabaseAdmin.from('club_event_listings').select(LISTING_COLUMNS).eq('org_id', orgId);
  q = team.kind === 'rep'
    ? q.eq('scope', 'rep').or(`rep_team_id.is.null,rep_team_id.eq.${team.teamId}`)
    : q.eq('scope', 'season').eq('season_id', team.seasonId);
  const rows = await fetchAll<ListingRow>((a, b) => q.order('id').range(a, b));
  const ids = [...new Set(rows
    .filter(r => team.kind === 'rep' || !r.division_id || r.division_id === team.divisionId)
    .map(r => r.event_id))];
  if (!ids.length) return [];
  const events = await fetchAll<Row>((a, b) => {
    let eq = supabaseAdmin.from('club_events').select(COLUMNS).eq('org_id', orgId).in('id', ids);
    if (range.toDay) eq = eq.lte('starts_on', range.toDay);
    if (range.fromDay) eq = eq.gte('ends_on', range.fromDay);
    return eq.order('starts_on').order('id').range(a, b);
  });
  return asScheduleRows(orgId, events, range, audience, gate.clubName);
}

/**
 * One App R1 Session 3 (owner ruling 1, 2026-12-18): the club's OWN events meeting [fromDay, toDay], for a person whose job
 * opens Events (the caller asks `opensEvents`) — the events the club calendar shows them, never its field bookings. Cancelled
 * ones stay, struck through. Each as a team schedule's row reads it, through the same mapping as `readListedEvents`.
 */
export async function readClubOwnEvents(orgId: string, range: { fromDay: string; toDay: string }): Promise<TeamClubEvent[]> {
  const gate = await clubEventsOn(orgId);
  if (!gate.on) return [];
  const rows = await fetchAll<Row>((a, b) => supabaseAdmin.from('club_events').select(COLUMNS)
    .eq('org_id', orgId).lte('starts_on', range.toDay).gte('ends_on', range.fromDay).order('starts_on').order('id').range(a, b));
  return asScheduleRows(orgId, rows, range, 'staff', gate.clubName);
}

/** Stored events → the rows a schedule draws, for one reader: the one mapping both reads above share. */
async function asScheduleRows(orgId: string, events: Row[], range: { fromDay?: string; toDay?: string }, audience: TeamScheduleAudience,
  clubName: string): Promise<TeamClubEvent[]> {
  // A camp reaches a team's schedule only once camps open (C18's hold; staging shares the dev database's camps).
  const reached = events.filter(r => eventReaches({ shownTo: r.shown_to }, audience) && (!isCampKind(r.kind) || campsOpen()));
  // Stage 7 (C3): a camp is on its session days only, each at its own time.
  const mapped = new Map((await withCamps(orgId, reached.map(mapRow))).map(e => [e.id, e]));
  return reached
    .map((r): TeamClubEvent => {
      const e = mapped.get(r.id) ?? mapRow(r);
      const sessionDays = e.camp ? campDays(e.camp.sessions)
        .filter(d => (!range.fromDay || d.day >= range.fromDay) && (!range.toDay || d.day <= range.toDay))
        .map(d => ({ day: d.day, name: d.session.name, startTime: d.session.startTime, endTime: d.session.endTime })) : undefined;
      return {
        ...(sessionDays ? { sessionDays } : {}),
        id: e.id, name: e.name, startsOn: e.startsOn, endsOn: e.endsOn, allDay: e.allDay, startTime: e.startTime, endTime: e.endTime,
        location: e.location, locationAddress: e.locationAddress, shownTo: e.shownTo, about: e.about, cancelled: !!e.cancelledAt,
        clubName,
        // Ask 82A: every moved event's row says the day it moved from (a cancelled one says Cancelled instead).
        movedFrom: !e.cancelledAt && !e.camp && r.moved_from_starts_on && r.moved_from_starts_on !== e.startsOn ? r.moved_from_starts_on : null,
      };
    });
}

// ── Part 3: the event's public address (mig 568) and the public reads ───────────────────────────────────────────────────
// Board Ready Stage 5 Part 3 Session 2 (Session 1 rulings 2–4 and 7). The address is made by the database the first time an
// event is Everyone and never changed; it decides nothing about who may see the event. Every public read below asks the
// club's page rule (`publicClubRefusal(…, 'events')`: the site, the plan's Events, the hold) and `eventReaches(…, 'public')`
// itself, every time.

/** Each event's public page inside the club's site (`/events/{slug}`), by event id. A Club staff event never Everyone has none.
 *  No gate of its own: a caller has asked Events first (the admin's `requireEvents`, the season row's page rule). */
export async function readEventPagePaths(orgId: string, eventIds: readonly string[]): Promise<Map<string, string>> {
  const rows = await fetchAllIn<{ event_id: string; slug: string }>(eventIds.filter(isUuid), (chunk, a, b) => supabaseAdmin
    .from('club_event_addresses').select('event_id, slug').eq('org_id', orgId).in('event_id', chunk).order('slug').range(a, b));
  return new Map(rows.map(r => [r.event_id, eventPagePath(r.slug)]));
}

/**
 * THE EVENT PAGE'S READ (ruling 3): the event at this address, when the club's page rule opens its events and it is an
 * Everyone event (`eventReaches`, 'public'). Null for every address that shows nothing — a Club staff event, a deleted one,
 * an unknown one, a plan without Events, the hold — so the page answers all five with the same page-not-found and an
 * address tells no one a staff event exists. `org` is the club as the page door read it (grants applied). Nothing about
 * who signed up is read.
 */
export async function readPublicEvent(org: Organization, slug: string): Promise<ClubEvent | null> {
  if (publicClubRefusal(org, 'events') || !isEventSlug(slug)) return null;
  const { data, error } = await supabaseAdmin.from('club_event_addresses').select(`event:club_events!inner(${COLUMNS})`)
    // The event is the address's club's own too: the tenant wall on both rows, never assumed from the trigger.
    .eq('org_id', org.id).eq('event.org_id', org.id).eq('slug', slug).maybeSingle();
  if (error) throw error;
  const row = (data as { event?: Row | Row[] | null } | null)?.event;
  const event = Array.isArray(row) ? row[0] : row;
  if (!event || !eventReaches({ shownTo: event.shown_to }, 'public')) return null;
  // Stage 7 (C18's hold): a camp's page shows nothing until camps open (staging shares the dev database's camps).
  if (isCampKind(event.kind) && !campsOpen()) return null;
  return (await withCamps(org.id, [mapRow(event)]))[0];
}

/**
 * The sitemap's events (ruling 4): for each club given, the address of every Everyone event still coming and not cancelled.
 * The caller has asked each club's page rule (`publicClubRefusal(…, 'events')`); the database narrows the rows and the page's
 * own rules (`eventReaches`, `publicEventState`) decide each, so the sitemap and the page cannot disagree.
 */
export async function readSearchableEventAddresses(orgIds: readonly string[], today: string): Promise<Map<string, string[]>> {
  type Hit = { org_id: string; slug: string; event: { org_id: string; kind: ClubEventKind; shown_to: ClubEvent['shownTo']; ends_on: string; cancelled_at: string | null } };
  const rows = await fetchAllIn<Hit>(orgIds.filter(isUuid), (chunk, a, b) => supabaseAdmin.from('club_event_addresses')
    .select('org_id, slug, event:club_events!inner(org_id, kind, shown_to, ends_on, cancelled_at)').in('org_id', chunk)
    .eq('event.shown_to', 'everyone').is('event.cancelled_at', null).gte('event.ends_on', today)
    .order('org_id').order('slug').range(a, b));
  const out = new Map<string, string[]>();
  for (const r of rows) {
    // The event is the address's club's own (the tenant wall on both rows).
    if (r.event.org_id !== r.org_id) continue;
    // Stage 7: a camp's page answers only once camps open (readPublicEvent's own rule), so the sitemap never names one before.
    if (isCampKind(r.event.kind) && !campsOpen()) continue;
    const e = { shownTo: r.event.shown_to, endsOn: r.event.ends_on, cancelledAt: r.event.cancelled_at };
    if (!eventReaches(e, 'public') || publicEventState(e, today) !== 'coming') continue;
    const slugs = out.get(r.org_id);
    if (slugs) slugs.push(r.slug); else out.set(r.org_id, [r.slug]);
  }
  return out;
}

/**
 * Open now's events (Session 3B; club website E5, drawing tab 2): every Everyone event of this club that takes sign-ups, isn't
 * cancelled and hasn't started its first day (a camp or clinic: hasn't ended, as it takes sign-ups until its last session starts,
 * owner 2026-12-25), with its address. The caller asks the club's page rule first and decides each
 * by its sign-up box (open only), so the row and the event page's box cannot disagree. Nothing about who signed up is read.
 */
export async function readSignupEvents(org: Organization, today: string): Promise<{ event: ClubEvent; slug: string }[]> {
  if (publicClubRefusal(org, 'events')) return [];
  const rows = await fetchAll<{ slug: string; event: Row | Row[] }>((a, b) => supabaseAdmin.from('club_event_addresses')
    .select(`slug, event:club_events!inner(${COLUMNS}, org_id)`).eq('org_id', org.id).eq('event.org_id', org.id)
    .eq('event.shown_to', 'everyone').eq('event.signups_on', true).is('event.cancelled_at', null).gte('event.ends_on', today)
    .order('slug').range(a, b));
  const hits = rows.flatMap(r => {
    const event = Array.isArray(r.event) ? r.event[0] : r.event;
    // Stage 7 Session 3 (C18's hold): a camp taking sign-ups is on Open now only while camps are open (staging shares the dev
    // database, where a camp may take them, and its page is held there).
    if (!event || (isCampKind(event.kind) ? !campsOpen() : event.starts_on < today)) return [];
    return eventReaches({ shownTo: event.shown_to }, 'public') ? [{ event: mapRow(event), slug: r.slug }] : [];
  });
  // A camp's box is read from its sessions: without them every camp would read closed and never be on Open now.
  const full = await withCamps(org.id, hits.map(h => h.event));
  return hits.map((h, i) => ({ event: full[i], slug: h.slug }));
}
