import 'server-only';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from './supabase-admin';
import { fetchAllIn } from './supabase-paging';
import { getDivisionsForSeason } from './db';
import { isUuid } from './utils';
import { addCalendarDays, tournamentToday, utcToZonedInputs } from './timezone';
import { HOUSE_LEAGUE } from './club-schedule-holders';
import { defaultSettings } from './club-schedule-settings';
import { placeHeldByPermit } from './permit-lookup';
import {
  buildEngineInput, draftToSave, keepingFor, loadSchedule, readRequestPrices, readScheduleRequest, refusal, saveScheduleStep, slotsPayload, timePayload,
  type LoadedSchedule, type SchedulerCtx, type ScheduleRequest, type ServerKeeping,
} from './club-schedule-server';
import type { Slot } from './club-schedule-engine';
import { previewSend, sendSchedule } from './club-schedule-send';
import { practicesStillToCome, saveLeagueTime, usesOf } from './league-time-server';
import { OWN_TIME_WORDS as W, type OwnTimeComingOff, type OwnTimeForm, type OwnTimePreview } from './league-own-time';
import type { AuthContextWithRole } from './api-auth';
import type { LeagueSeason } from './types';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * HOUSE LEAGUE'S OWN TIME, SERVER SIDE (Scheduling end to end Stage 6, step 4; rulings S6·1–S6·9; /dba Finding #62). The
 * words, the request and the answers' shapes are lib/league-own-time.ts; the route is
 * app/api/admin/house-league/seasons/[seasonId]/time/own.
 *
 * ⚖ ONE MODEL OF TIME: the time is a club schedule, built the way the club's "give it all to house league" builds one
 * (app/api/admin/schedules/route.ts: readScheduleRequest → buildEngineInput → draftToSave → saveScheduleStep →
 * sendSchedule 'final'), marked with the season (`leagueSeasonId`, mig 577 on mig 575's column). Every slot another booking
 * already holds is LEFT OUT, and the preview lists each one with what holds it (the club's path leaves them out silently).
 * ⚖ WHO: whoever runs the season (`run`), on a plan with the club's scheduler — never `resolveScheduler` (an owner or an admin
 * only). The send runs as a scheduler with no money and no rep teams (`schedulerOf`): this time is never billed and names no
 * rep team.
 * ⚖ A PERMITTED PLACE (S6·1, `placeHeldByPermit`, a read that THROWS): a league admin is refused whole, naming the permit. An
 * owner or an admin adding time there gives the CLUB's time from the permit (S6·9: no season mark, the permit on the row,
 * the time-given bell rings as today). On a change, only NEW time is asked (S6·7: a permit added later moves nothing).
 * ⚖ CHANGE AND REMOVE (S6·3): what comes off is first given back through the season's own give-back
 * (`saveLeagueTime`, mig 394: practices still to come removed, past ones kept; a game keeps its date and loses its link by
 * the FK's SET NULL), THEN taken off through Send the changes. ⚠ Never the other way round: Send the changes' league half
 * POSTPONES a published game and DELETES a draft one on time taken back (lib/club-schedule-league-plan.ts), which S6·3 forbids.
 * Today's slots and earlier are kept exactly as they are (`keepingFor` from tomorrow): a change takes effect from tomorrow,
 * so nothing that already started is ever given back or moved.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export interface OwnTimeActor {
  ctx: AuthContextWithRole;
  season: LeagueSeason;
  /** An owner or an admin (`giveTime`): on a permitted place the form gives the club's time (S6·9). */
  givesTime: boolean;
}

/** The send's scheduler: no money (never billed), no rep teams, house league running (Stage 6 never names a team). */
function schedulerOf(ctx: AuthContextWithRole): SchedulerCtx {
  return { ctx, canMoney: false, canSchedule: true, houseLeague: true, leaguePlan: true, repTeams: false, events: false };
}

/** Everything a preview and a write both need, worked out once. */
interface Planned {
  req: ScheduleRequest;
  keep: ServerKeeping | null;
  /** Kept exactly (today and earlier, on a change) or free: what the schedule holds after the write. */
  free: Slot[];
  /** Left out: another booking holds it. */
  held: { slot: Slot; ownerName: string; kind: string | null }[];
  pinned: Set<string>;
  gives: OwnTimePreview['gives'];
  permit: { id: string; name: string; endsOn: string } | null;
  venueName: string;
  /** On a change: the live slots still to come that the new time no longer holds. */
  comingOff: LoadedSchedule['slots'];
  prices: Awaited<ReturnType<typeof readRequestPrices>>['prices'];
}

/** This season's own schedule, or a refusal. */
async function ownSchedule(a: OwnTimeActor, scheduleId: unknown, version: unknown): Promise<{ ok: true; loaded: LoadedSchedule } | { ok: false; response: Response }> {
  if (!isUuid(scheduleId)) return { ok: false, response: refusal(404, 'not_found', W.notOwn) };
  const loaded = await loadSchedule(a.ctx.org.id, scheduleId);
  if (!loaded || loaded.row.league_season_id !== a.season.id || loaded.row.state !== 'final') return { ok: false, response: refusal(404, 'not_found', W.notOwn) };
  // A write always carries the version it read (`null` = a read: the preview); a write without one is refused as stale.
  if (version !== null && Number(version) !== loaded.row.version) return { ok: false, response: refusal(409, 'changed', W.changed, { version: loaded.row.version }) };
  return { ok: true, loaded };
}

/**
 * THE PLAN: the form cut into slots (as New schedule cuts a row of hours), what other bookings hold, and the permit answer.
 * `loaded` on a change (its slots are its own, never "held"; today and earlier are kept exactly).
 */
async function plan(a: OwnTimeActor, form: OwnTimeForm, loaded: LoadedSchedule | null, timeOverride?: ScheduleRequest['time']): Promise<{ ok: true; p: Planned } | { ok: false; response: Response }> {
  const orgId = a.ctx.org.id;
  const today = tournamentToday();
  const s = a.season;
  if (!timeOverride) {
    if (!loaded && form.startsOn < today) return { ok: false, response: refusal(400, 'bad_time', W.beforeToday) };
    if ((s.seasonStartDate && form.startsOn < s.seasonStartDate && !(loaded && form.startsOn >= loaded.row.starts_on))
      || (s.seasonEndDate && form.endsOn > s.seasonEndDate)) {
      return { ok: false, response: refusal(400, 'outside_season', W.outsideSeason(s.seasonStartDate, s.seasonEndDate)) };
    }
  }
  const body = {
    startsOn: form.startsOn, endsOn: form.endsOn,
    blocks: [{ venueId: form.venueId, facilityIds: form.facilityIds, weekdays: form.weekdays, startTime: form.startTime, endTime: form.endTime, permitId: null }],
    settings: { ...defaultSettings(), slotMinutes: form.slotMinutes, teamIds: [HOUSE_LEAGUE] },
  };
  const asked = await readScheduleRequest(orgId, body, { houseLeague: true, repTeams: false, leaguePlan: true });
  if (!asked.ok) return asked;
  const places = asked.value.places;
  if (!timeOverride && !form.facilityIds.length && (places.byVenue.get(form.venueId) ?? []).length) {
    return { ok: false, response: refusal(400, 'bad_time', W.pickFacilities) };
  }
  // Today and earlier stay exactly as they are on a change (the keeping rule from tomorrow).
  const time = timeOverride ?? asked.value.time;
  const keep = loaded ? keepingFor(loaded, time, { kind: 'regenerate' }, places, addCalendarDays(today, 1)) : null;
  const req: ScheduleRequest = { ...asked.value, time: keep ? keep.time : time };

  const storedLive = new Set((loaded?.slots ?? []).filter(x => !x.removed).map(x => x.key));
  const pinned = new Set(keep?.pinned.map(x => x.key) ?? []);
  // The permit test reads the days NEW time falls on (all of them on an add; S6·7 on a change). A failed read THROWS.
  const firstCut = await buildEngineInput(orgId, { time: req.time, settings: req.settings, teams: req.running, storedSlots: loaded?.slots ?? [], permitId: null, places, keep });
  if (!firstCut.ok) return { ok: false, response: refusal(400, firstCut.code, firstCut.error) };
  const newDays = [...new Set(firstCut.input.slots.filter(x => !storedLive.has(x.key)).map(x => x.day))];
  const held = await placeHeldByPermit(orgId, form.venueId, newDays);
  const gives: OwnTimePreview['gives'] = !held ? 'own' : a.givesTime && !loaded ? 'club' : 'refused';
  // An owner's time from the permit (S6·9) carries the permit on its row: it is the club's, priced and named as the club's.
  if (gives === 'club' && held) req.time = { ...req.time, blocks: req.time.blocks.map(b => ({ ...b, permitId: held.id })) };
  const { prices, gone } = await readRequestPrices(orgId, null, req.time.blocks);
  if (gone) return { ok: false, response: gone };
  const built = gives === 'club'
    ? await buildEngineInput(orgId, { time: req.time, settings: req.settings, teams: req.running, storedSlots: [], permitId: null, places, prices, keep })
    : firstCut;
  if (!built.ok) return { ok: false, response: refusal(400, built.code, built.error) };

  const free: Slot[] = [], heldList: Planned['held'] = [];
  const nowMs = Date.now();
  for (const x of built.input.slots) {
    // An add that starts today never adds (or counts) a slot that has already begun: the window reads time still to come.
    if (!loaded && x.startMs <= nowMs) continue;
    const by = pinned.has(x.key) ? undefined : built.input.held.get(x.key);
    if (by) heldList.push({ slot: x, ownerName: by.ownerName, kind: by.kind ?? null });
    else free.push(x);
  }
  const freeKeys = new Set(free.map(x => x.key));
  const comingOff = (loaded?.slots ?? []).filter(x => !x.removed && !freeKeys.has(x.key) && Date.parse(x.startsAt) > nowMs);
  return {
    ok: true,
    p: {
      req, keep, free, held: heldList, pinned, gives,
      permit: held ? { id: held.id, name: held.name, endsOn: held.endsOn } : null,
      venueName: places.venueName.get(form.venueId) ?? held?.venueName ?? '',
      comingOff, prices,
    },
  };
}

/** What is on the slots that come off — the question's counts (S6·3). */
async function comingOffCounts(a: OwnTimeActor, slotIds: readonly string[]): Promise<OwnTimeComingOff> {
  if (!slotIds.length) return { slots: 0, games: [], practices: [] };
  const orgId = a.ctx.org.id;
  const [divisions, games, practices] = await Promise.all([
    getDivisionsForSeason(a.season.id),
    fetchAllIn<{ id: string; division_id: string }>(slotIds, (c, x, y) => supabaseAdmin.from('league_games').select('id, division_id')
      .eq('season_id', a.season.id).in('slot_use_id', c).neq('status', 'cancelled').order('id').range(x, y)),
    practicesStillToCome(orgId, a.season.id, slotIds),
  ]);
  const name = new Map(divisions.map(d => [d.id, d.name]));
  const tally = (ids: readonly string[]) => {
    const n = new Map<string, number>();
    for (const id of ids) n.set(id, (n.get(id) ?? 0) + 1);
    return [...n].map(([id, count]) => ({ divisionName: name.get(id) ?? '', count })).sort((x, y) => x.divisionName.localeCompare(y.divisionName));
  };
  return { slots: slotIds.length, games: tally(games.map(g => g.division_id)), practices: tally(practices.map(p => p.divisionId)) };
}

/** The preview the form reads as its fields change (the count, the held box, the permit answer; the question on a change). */
export async function previewOwnTime(a: OwnTimeActor, form: OwnTimeForm, scheduleId?: unknown): Promise<Response> {
  let loaded: LoadedSchedule | null = null;
  if (scheduleId !== undefined && scheduleId !== null) {
    const own = await ownSchedule(a, scheduleId, null);
    if (!own.ok) return own.response;
    loaded = own.loaded;
  }
  const r = await plan(a, form, loaded);
  if (!r.ok) return r.response;
  const p = r.p;
  const byWeekday = new Map<number, { days: Set<string>; slots: number }>();
  for (const x of p.free) {
    const w = byWeekday.get(x.weekday) ?? byWeekday.set(x.weekday, { days: new Set(), slots: 0 }).get(x.weekday)!;
    w.days.add(x.day);
    w.slots += 1;
  }
  const out: OwnTimePreview = {
    slots: p.free.length + p.held.length,
    free: p.free.length,
    byWeekday: [...byWeekday].sort((x, y) => x[0] - y[0]).map(([weekday, w]) => ({ weekday, days: w.days.size, slots: w.slots })),
    held: p.held.map(h => ({ startsAt: new Date(h.slot.startMs).toISOString(), endsAt: new Date(h.slot.endMs).toISOString(), ownerName: h.ownerName, kind: h.kind }))
      .sort((x, y) => x.startsAt.localeCompare(y.startsAt)),
    gives: p.gives,
    permit: p.permit ? { name: p.permit.name, endsOn: p.permit.endsOn } : null,
    ...(loaded ? { comingOff: await comingOffCounts(a, p.comingOff.map(x => x.id)) } : {}),
  };
  return NextResponse.json(out);
}

/** The refusal a league admin gets on a permitted place (S6·1), with the permit for the form's Ask for time. */
const permitRefusal = (p: Planned) =>
  refusal(409, 'permit_place', W.permitRefused(p.venueName, p.permit!.name, p.permit!.endsOn), { permit: { name: p.permit!.name, endsOn: p.permit!.endsOn } });

/** The slots to save: every free slot to house league; kept ones as they are stored; held ones left out entirely. */
function slotsToSave(p: Planned): { ok: true; slots: ReturnType<typeof slotsPayload> } | { ok: false; response: Response } {
  const assignments = p.free.filter(x => !p.pinned.has(x.key)).map(x => ({ slotKey: x.key, teamIds: [HOUSE_LEAGUE] }));
  const draft = draftToSave(p.req, p.prices, assignments, new Map(), p.keep, []);
  if (!draft.ok) return draft;
  // A slot another booking holds is not saved at all: the season's time holds only what house league can use.
  return { ok: true, slots: draft.slots.filter(x => x.program === HOUSE_LEAGUE) };
}

/** ADD: the season's own time (or, for an owner or an admin on a permitted place, the club's from the permit), final at once. */
export async function addOwnTime(a: OwnTimeActor, form: OwnTimeForm): Promise<Response> {
  const orgId = a.ctx.org.id;
  const r = await plan(a, form, null);
  if (!r.ok) return r.response;
  const p = r.p;
  if (p.gives === 'refused') return permitRefusal(p);
  if (!p.free.length) return refusal(409, 'none_free', W.noneFree);
  const slots = slotsToSave(p);
  if (!slots.ok) return slots.response;
  // dot-join-ok: the schedule's stored name: the venue and the season (two items)
  const name = `${p.venueName} · ${a.season.name}`.slice(0, 120);
  const saved = await saveScheduleStep(orgId, null, a.ctx.user.id, 1, {
    name, settings: p.req.settings, startedFromPermitId: null, startedFromScheduleId: null,
    ...(p.gives === 'own' ? { leagueSeasonId: a.season.id } : {}),
    ...timePayload(p.req.time), slots: slots.slots,
  });
  if (!saved.ok) return saved.response;
  // Finalized through the one send path: no team to tell, no bill. Own time rings no bell (club-schedule-send.ts reads the
  // mark); the club's time from a permit rings the time-given bell as the club's give always has.
  const loaded = await loadSchedule(orgId, saved.id);
  // ⚠ A database without mig 577 saves the schedule WITHOUT its season (the save ignores the key): the season's own time would
  // read as the club's, everywhere. Never send that: refuse, and take the draft away below.
  const markHeld = !!loaded && (p.gives === 'own' ? loaded.row.league_season_id === a.season.id : loaded.row.league_season_id === null);
  if (!markHeld) console.error('[league-own-time] the save did not keep the season mark (is mig 577 applied?) — the time was not added');
  // A send that THROWS is a refusal too: the draft is taken away either way (/review 2026-11-30).
  const sent = loaded && markHeld
    ? await sendSchedule(schedulerOf(a.ctx), loaded, 'final', { version: loaded.row.version, teamIds: [] })
      .catch((e: unknown) => { console.error('[league-own-time] the send threw:', e); return null; })
    : null;
  if (!sent?.ok) {
    // Never leave a draft nobody can see behind: the window reads final schedules only, and a retry would make a second.
    const { error } = await supabaseAdmin.from('club_schedules').delete().eq('id', saved.id).eq('org_id', orgId).eq('state', 'draft');
    if (error) console.error('[league-own-time] a draft whose send was refused could not be removed:', error);
    return sent && !sent.ok ? sent.response : refusal(500, 'not_sent', W.notSent);
  }
  return NextResponse.json({ id: saved.id, gives: p.gives, slots: slots.slots.length }, { status: 201 });
}

/**
 * The time is still the version this request read: asked again just BEFORE the give-back, because the give-back cannot be
 * undone (practices still to come are removed) and the version-checked save comes after it. This shrinks the window to the
 * give-back itself; it does not close it (/review 2026-11-30, recorded: a database function doing both would).
 */
async function stillAt(a: OwnTimeActor, loaded: LoadedSchedule): Promise<Response | null> {
  const { data, error } = await supabaseAdmin.from('club_schedules').select('version')
    .eq('id', loaded.row.id).eq('org_id', a.ctx.org.id).maybeSingle();
  if (error) throw error;
  return data && Number(data.version) === loaded.row.version ? null : refusal(409, 'changed', W.changed, { version: data?.version ?? null });
}

/** Give back what comes off (S6·3) BEFORE the club's change path takes the slots off. */
async function giveBack(a: OwnTimeActor, slotIds: readonly string[]): Promise<Response | null> {
  if (!slotIds.length) return null;
  const uses = await usesOf(a.ctx.org.id, slotIds);
  const changes = [...uses.values()].filter(u => u.season_id === a.season.id)
    .map(u => ({ slotId: u.slot_id, from: { divisionId: u.division_id, kind: u.kind }, to: null }));
  if (!changes.length) return null;
  const r = await saveLeagueTime({ orgId: a.ctx.org.id, season: a.season, actorId: a.ctx.user.id, changes });
  return r.ok ? null : refusal(r.status, r.code, r.error);
}

/** Save the planned slots on the stored schedule and send the changes (the one send path; the league half has nothing left to
 *  postpone, because what came off was given back first). */
async function saveAndSend(a: OwnTimeActor, loaded: LoadedSchedule, p: Planned): Promise<Response> {
  const orgId = a.ctx.org.id;
  const slots = slotsToSave(p);
  if (!slots.ok) return slots.response;
  const stale = await stillAt(a, loaded);
  if (stale) return stale;
  const back = await giveBack(a, p.comingOff.map(x => x.id));
  if (back) return back;
  const saved = await saveScheduleStep(orgId, loaded.row.id, a.ctx.user.id, loaded.row.version, {
    settings: p.req.settings, ...timePayload(p.req.time), slots: slots.slots,
  });
  if (!saved.ok) return saved.response;
  const again = await loadSchedule(orgId, loaded.row.id);
  if (!again) return refusal(409, 'changed', W.changed);
  const sctx = schedulerOf(a.ctx);
  const seen = await previewSend(sctx, again, 'changes');
  const sent = await sendSchedule(sctx, again, 'changes', { version: again.row.version, teamIds: [], leagueSeen: seen.league?.seen ?? '', parts: [] });
  if (!sent.ok) return sent.response;
  return NextResponse.json({ id: loaded.row.id, slots: slots.slots.length });
}

/** CHANGE: the same form, on the season's own schedule. */
export async function changeOwnTime(a: OwnTimeActor, form: OwnTimeForm, scheduleId: unknown, version: unknown): Promise<Response> {
  const own = await ownSchedule(a, scheduleId, version);
  if (!own.ok) return own.response;
  const r = await plan(a, form, own.loaded);
  if (!r.ok) return r.response;
  if (r.p.gives === 'refused') return permitRefusal(r.p);
  return saveAndSend(a, own.loaded, r.p);
}

/** REMOVE: everything still to come leaves (after the give-back); a time with nothing from today back is deleted whole. */
export async function removeOwnTime(a: OwnTimeActor, scheduleId: unknown, version: unknown, preview = false): Promise<Response> {
  const own = await ownSchedule(a, scheduleId, preview ? null : version);
  if (!own.ok) return own.response;
  const loaded = own.loaded;
  const today = tournamentToday();
  // After today goes (each then still to come); today and earlier stay, as the keeping rule keeps them on a change.
  const goes: typeof loaded.slots = [], stays: typeof loaded.slots = [];
  for (const x of loaded.slots) if (!x.removed) (utcToZonedInputs(x.startsAt).date > today ? goes : stays).push(x);
  if (preview) return NextResponse.json({ comingOff: await comingOffCounts(a, goes.map(x => x.id)), slots: goes.length });
  if (!stays.length) {
    const stale = await stillAt(a, loaded);
    if (stale) return stale;
    const back = await giveBack(a, goes.map(x => x.id));
    if (back) return back;
    const { data, error } = await supabaseAdmin.from('club_schedules').delete()
      .eq('id', loaded.row.id).eq('org_id', a.ctx.org.id).eq('league_season_id', a.season.id).eq('version', loaded.row.version).select('id');
    if (error) throw error;
    if (!data?.length) return refusal(409, 'changed', W.changed);
    return NextResponse.json({ id: loaded.row.id, removed: true });
  }
  // Something from today back stays as it is: the time ends today, kept exactly by the keeping rule.
  const clipped: ScheduleRequest['time'] = {
    startsOn: loaded.row.starts_on, endsOn: today < loaded.row.starts_on ? loaded.row.starts_on : today, datesOff: loaded.time.datesOff,
    blocks: loaded.time.blocks.map(b => ({ ...b, untilDate: b.untilDate && b.untilDate < today ? b.untilDate : today })),
    blockIds: loaded.time.blockIds,
  };
  const b0 = loaded.time.blocks[0];
  const form: OwnTimeForm = {
    venueId: b0?.venueId ?? '', facilityIds: [...(b0?.facilityIds ?? [])], weekdays: [...(b0?.weekdays ?? [1])],
    startTime: b0?.startTime ?? '00:00', endTime: b0?.endTime ?? '23:59', slotMinutes: loaded.settings.slotMinutes,
    startsOn: clipped.startsOn, endsOn: clipped.endsOn,
  };
  const r = await plan(a, form, loaded, clipped);
  if (!r.ok) return r.response;
  return saveAndSend(a, loaded, r.p);
}

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * FINISHING THE SEASON ENDS ITS OWN TIME (Scheduling end to end Stage 6, S6·12, owner 2026-11-30). The one way a season
 * finishes is Complete the season (the season PATCH, active → completed; nothing finishes one by its date). Before the
 * status moves, each of the season's own schedules goes through REMOVE exactly (`removeOwnTime`): from tomorrow it is given
 * back and taken off, past games and practices stay, the field is free for everyone else. The club's time is untouched.
 * ⚠ BEFORE, never after: a finished season's give-back is refused (`league_slot_uses_apply` → season_closed).
 * ⚖ A failed end never blocks the finish: it is logged, and the places are named to the person (the Complete window).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** The season's own final schedules, with the place each is at (its first row of hours). A failed read throws. */
async function ownSchedulesOf(orgId: string, seasonId: string): Promise<{ id: string; version: number; venueName: string }[]> {
  // parts-ok: a season's own time never has a part (mig 575's CHECK; S6·10 refuses Add time as a part on it).
  const { data, error } = await supabaseAdmin.from('club_schedules')
    .select('id, version, org_time_blocks(org_venue_id, sort_order)')
    .eq('org_id', orgId).eq('league_season_id', seasonId).eq('state', 'final').order('starts_on');
  if (error) throw error;
  const rows = (data ?? []) as { id: string; version: number; org_time_blocks: { org_venue_id: string; sort_order: number }[] | null }[];
  const venueOf = new Map(rows.map(r => [r.id, [...(r.org_time_blocks ?? [])].sort((x, y) => x.sort_order - y.sort_order)[0]?.org_venue_id ?? null]));
  const venueIds = [...new Set([...venueOf.values()].filter((v): v is string => !!v))];
  const names = new Map<string, string>();
  if (venueIds.length) {
    const v = await supabaseAdmin.from('org_venues').select('id, name').eq('org_id', orgId).in('id', venueIds);
    if (v.error) throw v.error;
    for (const x of v.data ?? []) names.set(x.id as string, x.name as string);
  }
  return rows.map(r => ({ id: r.id, version: Number(r.version), venueName: names.get(venueOf.get(r.id) ?? '') ?? '' }));
}

/** What finishing takes off each own schedule: its place and the practices still to come on it (Remove's own counts). */
export interface OwnTimeFinishing { venueName: string; slots: number; practices: number }

/** The Complete window's line (S6·12): the season's own time with anything after today. A failed read throws. */
export async function ownTimeFinishing(ctx: AuthContextWithRole, season: LeagueSeason): Promise<OwnTimeFinishing[]> {
  const a: OwnTimeActor = { ctx, season, givesTime: false };
  const out: OwnTimeFinishing[] = [];
  for (const s of await ownSchedulesOf(ctx.org.id, season.id)) {
    const r = await removeOwnTime(a, s.id, null, true);
    if (!r.ok) throw new Error(`[league-own-time] the finish preview was refused (${r.status})`);
    const body = await r.json() as { slots: number; comingOff: OwnTimeComingOff };
    if (body.slots > 0) out.push({ venueName: s.venueName, slots: body.slots, practices: body.comingOff.practices.reduce((n, p) => n + p.count, 0) });
  }
  return out;
}

/**
 * END THE SEASON'S OWN TIME AS IT FINISHES (S6·12). Never throws. Returns the places whose time could not be ended (an empty
 * name when the list itself could not be read), for the Complete window to say; every failure is logged.
 */
export async function endOwnTimeForFinish(ctx: AuthContextWithRole, season: LeagueSeason): Promise<string[]> {
  const a: OwnTimeActor = { ctx, season, givesTime: false };
  let schedules: Awaited<ReturnType<typeof ownSchedulesOf>>;
  try {
    schedules = await ownSchedulesOf(ctx.org.id, season.id);
  } catch (e) {
    console.error('[league-own-time] finishing the season: its own time could not be read, so none was ended:', e);
    return [''];
  }
  const failed: string[] = [];
  for (const s of schedules) {
    try {
      // Nothing after today: nothing to end (a time with only past slots stays as the record of what was played).
      const ask = await removeOwnTime(a, s.id, null, true);
      if (!ask.ok) throw new Error(`the preview was refused (${ask.status}): ${await ask.text()}`);
      if (!((await ask.json()) as { slots: number }).slots) continue;
      const r = await removeOwnTime(a, s.id, s.version);
      if (!r.ok) throw new Error(`the removal was refused (${r.status}): ${await r.text()}`);
    } catch (e) {
      // Another request may have ended it first (a second Complete press, another tab): a time that is gone, or has nothing
      // after today, IS ended — never said as "couldn't be ended" (/review 2026-11-30).
      if (await endedAlready(a, s.id)) continue;
      console.error(`[league-own-time] finishing the season: the own time ${s.id} could not be ended:`, e);
      failed.push(s.venueName);
    }
  }
  return failed;
}

/** The time is gone, or has nothing after today. A failed look is "not ended": the person is told, never falsely reassured. */
async function endedAlready(a: OwnTimeActor, scheduleId: string): Promise<boolean> {
  try {
    const r = await removeOwnTime(a, scheduleId, null, true);
    if (r.status === 404) return true;
    return r.ok && !((await r.json()) as { slots: number }).slots;
  } catch {
    return false;
  }
}
