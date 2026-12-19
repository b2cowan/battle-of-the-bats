/**
 * permit-server.ts (server-only — touches supabaseAdmin) — Club Tier Stage 10a.
 *
 * The permits route's reads, each in the shape its screen draws (hub K4MPu4ni53Ct7yrDcmWJd9 → Stages 10 + 11):
 *   readPermitsYear   — the Permits view (specimen 1): the permits that RUN in a fiscal year (Scheduling end to end Stage 1,
 *                       S1·1 — a permit that began in an earlier year and still runs is listed too; its money is still
 *                       counted in the year it STARTS, Ask 2), each with where, its dates, its hours a week, how much of
 *                       it is used, and its cost.
 *   readPermitWindow  — a permit's window (specimen 2): the permit, its time, its cost band, the field prices (Ask 21),
 *                       its use (Held · Booked · Unused), the budget line it names.
 *   readVenuePermits  — each venue's Permits section (specimen 1's venue window): the permits that hold time there.
 *   readLinePermits   — a budget line's "Pays for" (specimen 12): the permits that name it.
 *
 * ⚖ A PERMIT'S MONEY READS ONLY TO THOSE WHO HOLD THE CLUB'S ACCOUNTING (owner 2026-10-11, plan §6 Ask 1): `canMoney`
 * false strips cost, the field prices' money, an hour held and the budget line from every read here — absent, not
 * blanked — so no screen can show what it was never sent. Its time and its use read to every Venue-library reader.
 *
 * THE USE is read over the one pool of the club's bookings (`readClubBookings`, every program, paged, in windows), never
 * typed: Held from the blocks, Booked clipped to them (a place counted once) (lib/permit-time.ts). A booking no permit
 * covers is never listed on a permit (owner 2026-10-11 — the booking says so where it is made; see permit-time.ts §3).
 */
import { supabaseAdmin } from './supabase-admin';
import { PROGRAM_WORD } from './club-calendar-view';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { addCalendarDays, zonedWallClockToUtc } from './timezone';
import { fiscalYearOf, fiscalYearOptions, type FiscalSetting, type FiscalYear, type FiscalYearOption } from './club-fiscal-year';
import { readClubBookings } from './venue-clash-lookup';
import { readPermitTimes, type PermitRecord, type PermitTimes } from './permit-lookup';
import { fieldPrices, heldTime, heldUnused, permitUse, type HeldUnused, type PermitUse, type UseBooking } from './permit-time';
import { readScheduleSlotsIn } from './club-schedule-others-server';
import { maskProp } from './field-parts';
import type { PermitHeldFor } from './permit-words';
import type { ClubBooking } from './venue-clash';
import { canOpenPermitDocument } from './venue-library';
import type { AgeOrg } from './team-age-group-server';
import { compareTeamNames, compareTeamPlaces } from './team-order';
import { readTeamPlacesByIds } from './team-order-server';

// ── Shapes the screens read ────────────────────────────────────────────────────────────────────────────

/** Where a permit holds time, one line per venue: "Lions Park · Diamond 2". `weekMinutes`: its hours a week at THIS venue
 *  (the Permits view's list only — a venue's page says a permit's time there, never its time everywhere; Club seats 1B). */
export interface PermitWhere { venueId: string; venueName: string; facilities: string[] | null; weekMinutes?: number }

export interface PermitListRow {
  id: string;
  name: string;
  issuer: string | null;
  reference: string | null;
  where: PermitWhere[];
  startsOn: string;
  endsOn: string;
  weekMinutes: number;
  heldMinutes: number;
  bookedMinutes: number;
  /** Absent for a reader without Accounting. */
  cost?: number | null;
  /** Set when the permit began in an EARLIER fiscal year than the one listed: that year's name (its money is counted
   *  there — the row says "Counted in 2026" where the cost would be). Null when it starts in the listed year. */
  countedIn: string | null;
}

export interface PermitsYearRead {
  year: { key: string; name: string; locked: boolean; current: boolean };
  years: FiscalYearOption[];
  canSave: boolean;
  canMoney: boolean;
  permits: PermitListRow[];
  /** Per permit whose dates off from today on took bookings (Club Tier 13c, the row's flag — lib/permit-dates-off.ts):
   *  how many dates off, how many bookings. Absent when that read failed (no flag, never a failed list). */
  taken?: Record<string, { dates: number; bookings: number; also?: { bookings: number; permits: string[] } }>;
}

export interface PermitBlockView {
  id: string;
  venueId: string;
  venueName: string;
  /** Null = every facility at the venue. */
  facilityIds: string[] | null;
  facilityNames: string[] | null;
  /** A whole-venue block's own kinds (its venue's facilities), so its "every field" is its venue's word, as the Permits list
   *  says it (6-4 /review); null where the block names its facilities. */
  everyKinds: string[] | null;
  weekdays: number[];
  startTime: string;
  endTime: string;
  fromDate: string | null;
  untilDate: string | null;
  heldMinutes: number;
  weekMinutes: number;
  /** The use, per block (specimen 2's rows). */
  bookedMinutes: number;
  unplacedMinutes: number;
  who: string[];
}

export interface PermitPlaceView {
  venueId: string;
  venueName: string;
  facilityId: string | null;
  facilityName: string | null;
  share: number;
  heldMinutes: number;
  bookedMinutes: number;
  who: string[];
  /** An hour of this place (money readers only). */
  hour?: number | null;
}

export interface PermitView {
  id: string;
  name: string;
  issuerName: string | null;
  issuerPayeeId: string | null;
  reference: string | null;
  heldFor: PermitHeldFor;
  heldForTeam: { id: string; name: string } | null;
  startsOn: string;
  endsOn: string;
  notes: string | null;
  updatedAt: string;
  /** Name, size and type are null for a reader who cannot open the file (trust close-out 9): "File attached" alone. */
  document: { name: string | null; size: number | null; addedAt: string; type: string | null } | null;
  year: { key: string; name: string; locked: boolean };
  blocks: PermitBlockView[];
  datesOff: { day: string; note: string | null }[];
  places: PermitPlaceView[];
  use: {
    heldMinutes: number;
    bookedMinutes: number;
    unusedMinutes: number;
    days: { day: string; heldMinutes: number; bookedMinutes: number }[];
    /** Of the unused time, what each final schedule holds that no team has (Session 2D, round 1 Ask 9 A): the Used line. */
    heldUnused: HeldUnused[];
    /** A rep team's level by its name as the strip shows it (null = No level), only when the club has levels: the strip heads
     *  each level's chips (Team Structure Stage 3b). A name not here is not a rep team. */
    whoLevel?: Record<string, string | null>;
  };
  weekMinutes: number;
  /** The facility types of the permit's places (a block's facilities, or every facility at its venue) — the words' noun
   *  ("diamond", "court", "facility" where it mixes kinds: `permitNoun`). */
  kinds: string[];
  renewedFrom: { id: string; name: string } | null;
  /** The club schedules that hand this permit's time out (Club Tier Stage 11a: started from it, or billed at its prices) —
   *  while any does, Delete is refused ("only when no schedule hands it out", specimen 2) and the window offers none. */
  handedOutBy?: { id: string; name: string }[];
  /** Money — absent for a reader without Accounting. */
  cost?: number | null;
  budgetLine?: { id: string; name: string; yearKey: string; yearName: string } | null;
  prices?: { fullHour: number | null; allFull: boolean; fullFieldHours: number };
}

export interface PermitWindowRead {
  canSave: boolean; canMoney: boolean; permit: PermitView;
  /** Opens the file (S6·5: a league admin reads it, though only an owner or an admin changes the permit). */
  canOpenFile: boolean;
  /** For a reader who builds schedules: the club has no rep team season running and no house-league season running, so
   *  "Hand out this time in a schedule" has nothing to hand to (the Schedules list's own test). Absent otherwise. */
  nothingToSchedule?: boolean;
}

// ── Helpers ────────────────────────────────────────────────────────────────────────────────────────────

const byName = (a: string, b: string) => a.localeCompare(b, 'en-CA', { numeric: true });

/** Where each permit holds time, one line per venue in the order its blocks name them, the facilities in the club's order. */
function whereOf(p: PermitRecord, t: PermitTimes): PermitWhere[] {
  const byVenue = new Map<string, Set<string> | null>();
  for (const b of p.blocks) {
    const had = byVenue.get(b.venueId);
    if (had === null) continue;
    if (!b.facilityIds.length) { byVenue.set(b.venueId, null); continue; }
    const set = had ?? new Set<string>();
    for (const f of b.facilityIds) set.add(f);
    byVenue.set(b.venueId, set);
  }
  return [...byVenue.entries()].map(([venueId, facs]) => {
    const order = t.venueFacilities.get(venueId) ?? [];
    return {
      venueId,
      venueName: t.venueName.get(venueId) ?? 'A venue',
      facilities: facs ? [...facs].sort((a, b) => order.indexOf(a) - order.indexOf(b)).map(f => t.facilityName.get(f) ?? '') : null,
    };
  });
  // In the permit's own order (its first block first), as the drawing lists them — never re-sorted by name.
}

/** Where it holds time, each venue with its own hours a week (a block's nominal week, summed by the venue it is at). */
function whereAtEach(p: PermitRecord, t: PermitTimes, held: readonly { blockId: string; weekMinutes: number }[]): PermitWhere[] {
  const venueOf = new Map(p.blocks.map(b => [b.id, b.venueId]));
  const minutes = new Map<string, number>();
  for (const b of held) {
    const v = venueOf.get(b.blockId);
    if (v) minutes.set(v, (minutes.get(v) ?? 0) + b.weekMinutes);
  }
  return whereOf(p, t).map(w => ({ ...w, weekMinutes: minutes.get(w.venueId) ?? 0 }));
}

/** The issuer's name: the payee's current name while the link stands, else the words typed. */
async function issuerNames(orgId: string, permits: readonly PermitRecord[]): Promise<Map<string, string>> {
  const ids = [...new Set(permits.map(p => p.issuerPayeeId).filter((x): x is string => !!x))];
  const rows = await fetchAllIn<{ id: string; name: string }>(ids, (c, a, b) => supabaseAdmin.from('org_payees')
    .select('id, name').eq('org_id', orgId).in('id', c).order('id').range(a, b));
  return new Map(rows.map(r => [r.id, r.name]));
}
const issuerOf = (p: PermitRecord, names: Map<string, string>) => (p.issuerPayeeId && names.get(p.issuerPayeeId)) || p.issuerName || null;

/** Each permit's issuer, by permit id, as the Permits view names it (New schedule's picker: "Town of Milton · Mar 2 –
 *  May 29, 2027", a schedule on several permits). */
export async function permitIssuers(orgId: string, permits: readonly PermitRecord[]): Promise<Map<string, string | null>> {
  const names = await issuerNames(orgId, permits);
  return new Map(permits.map(p => [p.id, issuerOf(p, names)]));
}

/** The club's bookings over a set of permits' dates, as the use reads them. `withHeld` (the permit's window): also the
 *  final schedules' slots, for the Used line (`heldUnused`, Session 2D). */
async function permitUseOf(org: AgeOrg, permits: readonly PermitRecord[], t: PermitTimes, opts: { withHeld?: boolean; levelHeadings?: boolean } = {}): Promise<Map<string, PermitUse & { heldUnused: HeldUnused[]; whoLevel: Record<string, string | null> }>> {
  const orgId = org.id;
  const out = new Map<string, PermitUse & { heldUnused: HeldUnused[]; whoLevel: Record<string, string | null> }>();
  if (!permits.length) return out;
  const fromDay = permits.reduce((m, p) => (p.startsOn < m ? p.startsOn : m), permits[0].startsOn);
  const toDay = permits.reduce((m, p) => (p.endsOn > m ? p.endsOn : m), permits[0].endsOn);
  const fromMs = Date.parse(zonedWallClockToUtc(fromDay, '00:00')!);
  const toMs = Date.parse(zonedWallClockToUtc(addCalendarDays(toDay, 1), '00:00')!);
  const [pool, scheduled] = await Promise.all([
    readClubBookings(orgId, fromMs, toMs),
    opts.withHeld
      ? readScheduleSlotsIn(orgId, fromMs, toMs, { finalOnly: true, venueIds: [...new Set(permits.flatMap(p => p.blocks.map(b => b.venueId)))] })
      : Promise.resolve([]),
  ]);
  // A booking on a part counts its share (Stage 2, Session 2D). A club event's field time is Booked, tagged "Club events"
  // as one group, never by each event's name (Board Ready Stage 5 Part 2, ruling 6, F5); it is on no team's bill.
  const bookings: UseBooking[] = pool.bookings.map((b: ClubBooking) => ({
    key: b.key, ownerName: b.program === 'event' ? PROGRAM_WORD.event : b.ownerName, venueId: b.venueId, facilityId: b.facilityId, startMs: b.startMs, endMs: b.endMs, ...maskProp(b.sectionMask),
  }));
  // A failed read costs the order only (who booked it, by name), never the permit.
  const { order, levelOf } = await whoInOrder(org, pool.bookings, opts.levelHeadings === true).catch(e => {
    console.error('[permit-server] the team order read failed:', e);
    return { order: (names: readonly string[]) => [...names].sort(compareTeamNames), levelOf: {} as Record<string, string | null> };
  });
  for (const p of permits) {
    const use = permitUse(p, bookings, { venueFacilities: t.venueFacilities });
    out.set(p.id, {
      ...use,
      blocks: use.blocks.map(b => ({ ...b, who: order(b.who) })),
      places: use.places.map(pl => ({ ...pl, who: order(pl.who) })),
      heldUnused: heldUnused(p, scheduled, bookings, { venueFacilities: t.venueFacilities }),
      whoLevel: levelOf,
    });
  }
  return out;
}

/**
 * Who booked a use row, in order (Team Structure Stage 3b, tab 5): the rep teams in the club's ONE order (level, age group
 * youngest first, label, name; `readTeamPlaces`), then everything else — house league, a tournament, club events — by name.
 * `levelOf`: each rep team's level name (null = No level), only when the club has levels, so the strip can head each
 * level's chips. ⚖ Never read out of a booking's name (AD-3).
 * `levelHeadings`: the reader is limited to no levels (/review: the strip names every team that booked the venue, and a member
 * limited to some levels must not read OTHER levels' names off it). Off: the same order, no level named.
 */
async function whoInOrder(org: AgeOrg, pool: readonly ClubBooking[], levelHeadings: boolean): Promise<{
  order: (names: readonly string[]) => string[]; levelOf: Record<string, string | null>;
}> {
  const teamOf = new Map<string, string>();
  for (const b of pool) if (b.program === 'rep' && b.owner.startsWith('team:')) teamOf.set(b.ownerName, b.owner.slice(5));
  const placed = await readTeamPlacesByIds(org, teamOf.values());
  const placeOfName = (name: string) => { const id = teamOf.get(name); return id ? placed.places.get(id) ?? null : null; };
  const levelOf: Record<string, string | null> = {};
  if (levelHeadings && placed.levels.length > 0) for (const name of teamOf.keys()) levelOf[name] = placeOfName(name)?.level?.name ?? null;
  return {
    levelOf,
    order: names => [...names].sort((a, b) => {
      const pa = placeOfName(a), pb = placeOfName(b);
      if (!pa !== !pb) return pa ? -1 : 1;
      return pa && pb ? compareTeamPlaces(pa, pb, placed.ordered) : compareTeamNames(a, b);
    }),
  };
}

// ── The Permits view (specimen 1) ──────────────────────────────────────────────────────────────────────

export async function readPermitsYear(orgId: string, opts: {
  /** The club (its age list and cutoffs): the use strip's order. */
  org: AgeOrg;
  /** The reader is limited to no levels: the use strip heads each level's chips. Absent: no level named. */
  levelHeadings?: boolean;
  year: FiscalYear; setting: FiscalSetting; today: string; canSave: boolean; canMoney: boolean;
}): Promise<PermitsYearRead> {
  const { year, setting, today, canSave, canMoney } = opts;
  // Every permit's dates, for the year pill: EVERY year a permit runs in (S1·1), this year and the next (the Budget's rule).
  // A permit runs three years at most (mig 322's CHECK), so the walk is a few steps; the bound keeps a bad row from spinning it.
  const { data: spans, error } = await supabaseAdmin.from('org_permits').select('starts_on, ends_on').eq('org_id', orgId);
  if (error) throw error;
  const byYear: Record<string, number> = {};
  for (const s of spans ?? []) {
    const last = fiscalYearOf(s.ends_on as string, setting).key;
    let y = fiscalYearOf(s.starts_on as string, setting);
    for (let i = 0; i < 8; i++) {
      byYear[y.key] = (byYear[y.key] ?? 0) + 1;
      if (y.key >= last) break;
      y = fiscalYearOf(addCalendarDays(y.lastDay, 1), setting);
    }
  }
  // The permits that RUN in the year: they start by its last day and end on or after its first.
  const t = await readPermitTimes(orgId, { fromDay: year.firstDay, toDay: year.lastDay });
  const [issuers, use] = await Promise.all([issuerNames(orgId, t.permits), permitUseOf(opts.org, t.permits, t, { levelHeadings: opts.levelHeadings })]);
  return {
    year: { key: year.key, name: year.name, locked: year.locked, current: fiscalYearOf(today, setting).key === year.key },
    years: fiscalYearOptions(setting, today, byYear),
    canSave,
    canMoney,
    permits: t.permits.map(p => {
      const held = heldTime(p, t.venueFacilities);
      const u = use.get(p.id);
      const row: PermitListRow = {
        id: p.id, name: p.name, issuer: issuerOf(p, issuers), reference: p.reference, where: whereAtEach(p, t, held.blocks),
        startsOn: p.startsOn, endsOn: p.endsOn, weekMinutes: held.weekMinutes,
        heldMinutes: u?.totals.heldMinutes ?? held.heldMinutes, bookedMinutes: u?.totals.bookedMinutes ?? 0,
        // Its money stays with the year it STARTS in; a row that began earlier says which.
        countedIn: p.startsOn < year.firstDay ? fiscalYearOf(p.startsOn, setting).name : null,
      };
      if (canMoney) row.cost = p.cost;
      return row;
    }),
  };
}

// ── A permit's window (specimen 2) ─────────────────────────────────────────────────────────────────────

/** The club schedules that hand a permit's time out: ANY of their rows came from it (a schedule on several permits, mig
 *  487 — the house-league schedule that hands out its Saturdays included), or it started them or prices their bill
 *  (Club Tier Stage 11a; kept for one release as the fallback). The permit's "used by" and its delete guard read this. */
export async function schedulesHandingOut(orgId: string, permitId: string): Promise<{ id: string; name: string }[]> {
  const [linked, rows] = await Promise.all([
    // parts-ok: a part on the permit is named as itself ("{schedule} · Time added …", kept by trigger) — the permit's
    // "used by" says which part holds it, and the delete guard counts it.
    supabaseAdmin.from('club_schedules').select('id, name').eq('org_id', orgId)
      .or(`started_from_permit_id.eq.${permitId},bill_permit_id.eq.${permitId}`),
    fetchAll<{ schedule_id: string | null }>((a, b) => supabaseAdmin.from('org_time_blocks').select('schedule_id')
      .eq('org_id', orgId).eq('from_permit_id', permitId).order('id').range(a, b)),
  ]);
  if (linked.error) throw linked.error;
  const out = new Map(((linked.data ?? []) as { id: string; name: string }[]).map(x => [x.id, x]));
  const more = [...new Set(rows.map(x => x.schedule_id).filter((x): x is string => !!x && !out.has(x)))];
  if (more.length) {
    const { data, error } = await supabaseAdmin.from('club_schedules').select('id, name').eq('org_id', orgId).in('id', more);
    if (error) throw error;
    for (const x of (data ?? []) as { id: string; name: string }[]) out.set(x.id, x);
  }
  return [...out.values()].sort((a, z) => a.name.localeCompare(z.name, 'en-CA', { numeric: true }));
}

export async function readPermitWindow(orgId: string, permitId: string, opts: {
  /** The club (its age list and cutoffs): the use strip's order. */
  org: AgeOrg;
  /** The reader is limited to no levels: the use strip heads each level's chips. Absent: no level named. */
  levelHeadings?: boolean;
  setting: FiscalSetting; canSave: boolean; canMoney: boolean;
  /** Opens the permit's file (`canOpenPermitDocument` of the library's save rule and the money seats): a league admin reads the
   *  file though only an owner or an admin changes a permit (S6·5). */
  canOpenFile: boolean;
  /** A member limited to some team groups, reading a permit held for a team outside them (leftover call 2): the file stays shut. */
  fileOutsideGroups?: (heldForTeamId: string | null) => Promise<boolean>;
}): Promise<PermitWindowRead | null> {
  const t = await readPermitTimes(orgId, { ids: [permitId] });
  const p = t.permits[0];
  if (!p) return null;
  // The kinds of the places the blocks hold (a block's facilities, or every facility at its venue): the prices' noun.
  const placeIds = [...new Set(p.blocks.flatMap(b => (b.facilityIds.length ? b.facilityIds : (t.venueFacilities.get(b.venueId) ?? []))))];
  const [issuers, use, team, renewed, line, handedOutBy, kindRows] = await Promise.all([
    issuerNames(orgId, [p]),
    permitUseOf(opts.org, [p], t, { withHeld: true, levelHeadings: opts.levelHeadings }),
    p.heldForTeamId
      ? supabaseAdmin.from('rep_teams').select('id, name').eq('id', p.heldForTeamId).eq('org_id', orgId).maybeSingle().then(r => r.data as { id: string; name: string } | null)
      : Promise.resolve(null),
    p.renewedFromId
      ? supabaseAdmin.from('org_permits').select('id, name').eq('id', p.renewedFromId).eq('org_id', orgId).maybeSingle().then(r => r.data as { id: string; name: string } | null)
      : Promise.resolve(null),
    opts.canMoney && p.budgetLineId
      ? supabaseAdmin.from('org_budget_lines').select('id, description, org_fiscal_years!inner(first_day, name)')
        .eq('id', p.budgetLineId).eq('org_id', orgId).maybeSingle()
        .then(r => r.data as { id: string; description: string; org_fiscal_years: { first_day: string; name: string } } | null)
      : Promise.resolve(null),
    schedulesHandingOut(orgId, p.id),
    fetchAllIn<{ id: string; facility_type: string | null }>(placeIds, (c, a, b) => supabaseAdmin.from('org_venue_facilities')
      .select('id, facility_type').eq('org_id', orgId).in('id', c).order('id').range(a, b)),
  ]);
  const fileShut = p.document && opts.fileOutsideGroups ? await opts.fileOutsideGroups(p.heldForTeamId) : false;
  const u = use.get(p.id)!;
  const held = heldTime(p, t.venueFacilities);
  const shares = new Map(Object.entries(p.shares));
  const prices = fieldPrices(p, t.venueFacilities, shares, p.cost);
  const year = fiscalYearOf(p.startsOn, opts.setting);

  const kindOf = new Map(kindRows.map(k => [k.id, k.facility_type]));
  const blocks: PermitBlockView[] = p.blocks.map(b => {
    const h = held.blocks.find(x => x.blockId === b.id);
    const bu = u.blocks.find(x => x.blockId === b.id);
    return {
      id: b.id, venueId: b.venueId, venueName: t.venueName.get(b.venueId) ?? 'A venue',
      facilityIds: b.facilityIds.length ? [...b.facilityIds] : null,
      facilityNames: b.facilityIds.length ? b.facilityIds.map(f => t.facilityName.get(f) ?? '') : null,
      everyKinds: b.facilityIds.length ? null
        : [...new Set((t.venueFacilities.get(b.venueId) ?? []).map(f => kindOf.get(f)).filter((k): k is string => !!k))],
      weekdays: [...b.weekdays], startTime: b.startTime, endTime: b.endTime, fromDate: b.fromDate, untilDate: b.untilDate,
      heldMinutes: h?.heldMinutes ?? 0, weekMinutes: h?.weekMinutes ?? 0,
      bookedMinutes: bu?.bookedMinutes ?? 0, unplacedMinutes: bu?.unplacedMinutes ?? 0, who: bu?.who ?? [],
    };
  });
  const places: PermitPlaceView[] = u.places.map(pl => {
    const view: PermitPlaceView = {
      venueId: pl.venueId, venueName: t.venueName.get(pl.venueId) ?? 'A venue',
      facilityId: pl.unit, facilityName: pl.unit ? t.facilityName.get(pl.unit) ?? '' : null,
      share: pl.unit ? shares.get(pl.unit) ?? 1 : 1,
      heldMinutes: pl.heldMinutes, bookedMinutes: pl.bookedMinutes, who: pl.who,
    };
    if (opts.canMoney) view.hour = prices.hourOf(pl.unit);
    return view;
  });
  // A place a block holds but no date did (a permit not yet begun reads its places anyway, at zero).
  for (const b of p.blocks) {
    const units = b.facilityIds.length ? b.facilityIds : (t.venueFacilities.get(b.venueId) ?? []).length ? t.venueFacilities.get(b.venueId)! : [null];
    for (const unit of units) {
      if (places.some(x => x.venueId === b.venueId && x.facilityId === unit)) continue;
      const view: PermitPlaceView = {
        venueId: b.venueId, venueName: t.venueName.get(b.venueId) ?? 'A venue', facilityId: unit,
        facilityName: unit ? t.facilityName.get(unit) ?? '' : null, share: unit ? shares.get(unit) ?? 1 : 1,
        heldMinutes: 0, bookedMinutes: 0, who: [],
      };
      if (opts.canMoney) view.hour = prices.hourOf(unit);
      places.push(view);
    }
  }
  const facilityOrder = (venueId: string, id: string | null) => (id ? (t.venueFacilities.get(venueId) ?? []).indexOf(id) : -1);
  places.sort((a, b) => byName(a.venueName, b.venueName) || facilityOrder(a.venueId, a.facilityId) - facilityOrder(b.venueId, b.facilityId));

  const view: PermitView = {
    id: p.id, name: p.name, issuerName: issuerOf(p, issuers), issuerPayeeId: p.issuerPayeeId, reference: p.reference,
    heldFor: p.heldFor, heldForTeam: team, startsOn: p.startsOn, endsOn: p.endsOn, notes: p.notes, updatedAt: p.updatedAt,
    // ⚖ Trust close-out 9 (owner 2026-11-18): a reader who cannot open the file is told only that one is attached — a name
    // (or a size) can give the fee away. Every role that reads the library can open it, so what shuts it today is a team-group
    // limit (leftover call 2, owner 2026-11-19): a permit held for a team outside the reader's groups.
    document: !p.document ? null
      : opts.canOpenFile && !fileShut
        ? { name: p.document.name, size: p.document.size, addedAt: p.document.addedAt, type: p.document.type }
        : { name: null, size: null, addedAt: p.document.addedAt, type: null },
    year: { key: year.key, name: year.name, locked: year.locked },
    blocks, datesOff: [...p.datesOff], places,
    use: {
      heldMinutes: u.totals.heldMinutes, bookedMinutes: u.totals.bookedMinutes, unusedMinutes: u.totals.unusedMinutes,
      days: u.days, heldUnused: u.heldUnused, whoLevel: u.whoLevel,
    },
    weekMinutes: held.weekMinutes,
    kinds: [...new Set(kindRows.map(k => k.facility_type).filter((k): k is string => !!k))],
    renewedFrom: renewed,
    handedOutBy,
  };
  if (opts.canMoney) {
    view.cost = p.cost;
    view.budgetLine = line ? { id: line.id, name: line.description, yearKey: line.org_fiscal_years.first_day, yearName: line.org_fiscal_years.name } : null;
    view.prices = { fullHour: prices.fullHour, allFull: prices.allFull, fullFieldHours: prices.fullFieldHours };
  }
  return { canSave: opts.canSave, canMoney: opts.canMoney, canOpenFile: opts.canOpenFile, permit: view };
}

// ── Each venue's Permits section (specimen 1's venue window) ───────────────────────────────────────────

/** A permit that holds time at a venue, with only its blocks there. */
export interface VenuePermitRow {
  id: string;
  name: string;
  startsOn: string;
  endsOn: string;
  blocks: { facilities: string[] | null; weekdays: number[]; startTime: string; endTime: string }[];
}

export async function readVenuePermits(orgId: string, venueIds: readonly string[], today: string): Promise<Record<string, VenuePermitRow[]>> {
  const out: Record<string, VenuePermitRow[]> = {};
  if (!venueIds.length) return out;
  // Every permit not yet over (an ended one lives on the Permits view by its year; the window lists what holds time).
  const t = await readPermitTimes(orgId, { venueIds, fromDay: today });
  for (const p of t.permits) {
    for (const venueId of new Set(p.blocks.map(b => b.venueId))) {
      if (!venueIds.includes(venueId)) continue;
      (out[venueId] ??= []).push({
        id: p.id, name: p.name, startsOn: p.startsOn, endsOn: p.endsOn,
        blocks: p.blocks.filter(b => b.venueId === venueId).map(b => ({
          facilities: b.facilityIds.length ? b.facilityIds.map(f => t.facilityName.get(f) ?? '') : null,
          weekdays: [...b.weekdays], startTime: b.startTime, endTime: b.endTime,
        })),
      });
    }
  }
  for (const k of Object.keys(out)) out[k].sort((a, b) => b.startsOn.localeCompare(a.startsOn));
  return out;
}

/** Each venue's permits that RUN in a fiscal year (the Permits view's own rule, `readPermitsYear`): the Venues list's Permits
 *  column and the link it opens land on the same set (Club seats Stage 1B, ruling 10). Counts only — no money. */
export interface VenuePermitCounts { yearKey: string; counts: Record<string, number> }

export async function readVenuePermitCounts(orgId: string, year: FiscalYear): Promise<VenuePermitCounts> {
  const t = await readPermitTimes(orgId, { fromDay: year.firstDay, toDay: year.lastDay });
  const counts: Record<string, number> = {};
  for (const p of t.permits) for (const v of new Set(p.blocks.map(b => b.venueId))) counts[v] = (counts[v] ?? 0) + 1;
  return { yearKey: year.key, counts };
}

// ── A budget line's "Pays for" (specimen 12) ───────────────────────────────────────────────────────────

export interface LinePermitRow { id: string; name: string; issuer: string | null; reference: string | null; startsOn: string; endsOn: string; cost: number | null }

/** The permits that name each line. Read only by Accounting's own routes (their readers hold Accounting). */
export async function readLinePermits(orgId: string, lineIds: readonly string[]): Promise<Record<string, LinePermitRow[]>> {
  const out: Record<string, LinePermitRow[]> = {};
  if (!lineIds.length) return out;
  const rows = await fetchAllIn<{ id: string; name: string; issuer_payee_id: string | null; issuer_name: string | null; reference: string | null; starts_on: string; ends_on: string; cost: number | string | null; budget_line_id: string }>(
    lineIds, (c, a, b) => supabaseAdmin.from('org_permits')
      .select('id, name, issuer_payee_id, issuer_name, reference, starts_on, ends_on, cost, budget_line_id')
      .eq('org_id', orgId).in('budget_line_id', c).order('id').range(a, b));
  const payeeIds = [...new Set(rows.map(r => r.issuer_payee_id).filter((x): x is string => !!x))];
  const payees = await fetchAllIn<{ id: string; name: string }>(payeeIds, (c, a, b) => supabaseAdmin.from('org_payees')
    .select('id, name').eq('org_id', orgId).in('id', c).order('id').range(a, b));
  const payee = new Map(payees.map(p => [p.id, p.name]));
  for (const r of rows) {
    (out[r.budget_line_id] ??= []).push({
      id: r.id, name: r.name, issuer: (r.issuer_payee_id && payee.get(r.issuer_payee_id)) || r.issuer_name || null,
      reference: r.reference, startsOn: r.starts_on, endsOn: r.ends_on, cost: r.cost == null ? null : Number(r.cost),
    });
  }
  for (const k of Object.keys(out)) out[k].sort((a, b) => a.startsOn.localeCompare(b.startsOn));
  return out;
}
