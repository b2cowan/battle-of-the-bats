import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { fetchAll, fetchAllIn } from '@/lib/supabase-paging';
import { andList } from '@/lib/tournament-board-words';
import { readClubPlaces, readPermitTimes } from '@/lib/permit-lookup';
import { readEventVenues } from '@/lib/club-events-server';
import { isUuid } from '@/lib/utils';
import {
  buildEngineInput, draftToSave, hasPartOf, loadSchedule, nextPartLabel, partParent, partTimeRefusal, readClubTeams, readName, readRequestPrices,
  readScheduleRequest, resolveScheduler, saveScheduleStep, scheduleList, schedulerRefusal, timePayload,
} from '@/lib/club-schedule-server';
import { permitIssuers } from '@/lib/permit-server';
import { sendSchedule } from '@/lib/club-schedule-send';
import { inheritCoachTrades } from '@/lib/club-schedule-trade-coach';
import { HOUSE_LEAGUE } from '@/lib/club-schedule-holders';
import { PART_WORDS, SCHEDULE_REFUSALS as R } from '@/lib/club-schedule-words';
import { readTeamPlacesByIds } from '@/lib/team-order-server';
import { readTeamTimeAsks } from '@/lib/team-time-asks-server';

// ---------------------------------------------------------------------------
// The club's SCHEDULES (Club Tier Stage 11a, part A — plan CLUB_PERMITS_AND_SCHEDULER_PLAN.md §5.3–§5.4; hub
// K4MPu4ni53Ct7yrDcmWJd9 → Stages 10 + 11, specimens 4 and 5).
//
// GET  ?orgSlug=          — the Schedules list: each schedule's name, state, dates, places, teams, slots handed out and
//                           open, last sent; `nothingToSchedule` when the club has no rep team to hand time to (League Plus
//                           until 11b — the screens hide the door); `leaguePlan` (the plan carries house league) and `repTeams`
//                           (this member opens Rep Teams) say what the empty list explains and which sentence names the nothing.
//                           `timeAsks`: the teams asking for field time (Club seats Stage 4), for whoever hands rep teams time.
// GET  ?orgSlug=&new=1    — New schedule's inputs: the club's teams by group (each with its running season; teams with
//                           none listed apart), its places, its permits' time (the Permit field), its schedules newest
//                           first with the venues each holds (the window's opening screen, "Copy a schedule").
// POST ?orgSlug=          — keep a draft (Save as a draft, specimen 5): the name, the time, the settings and the chosen
//                           draft's assignments. The server cuts the slots again from the time and refuses a team twice
//                           at once; nothing reaches a team.
//                           `giveToHouseLeague` (Stage 11b, k1 — all of it to house league): no drafts — every slot no
//                           booking already holds goes to House league, and the schedule is finalized in the same request
//                           (the one send path, `sendSchedule`), so its league admins can divide it right away. Never billed.
//                           `partOf` (Tools › Add time… on a FINAL schedule, Phase 8 Session 2): the draft is kept as a PART
//                           of that schedule — a schedule of its own with no name to type ("Time added Nov 17", the date it
//                           was added; mig 494 writes the link with its practices in one step), cut with the whole family's
//                           places and teams taken. The schedule it is added to is not saved: nothing on it changes.
//
// ⚖ WHO: the club's owner or an admin, on League Plus or a Club band (`resolveScheduler`). House league is offered when the
// club has it (Stage 11b), so a League Plus club with no rep teams schedules too.
// ---------------------------------------------------------------------------

export const GET = withObservability(async (req: Request) => {
  const r = await resolveScheduler(req);
  if ('error' in r) return r.error;
  const orgId = r.ctx.org.id;
  if (!r.canSchedule) return NextResponse.json({ schedules: [], nothingToSchedule: true, canMoney: r.canMoney, leaguePlan: r.leaguePlan, repTeams: r.repTeams });
  const teams = await readClubTeams(orgId, { houseLeague: r.houseLeague, repTeams: r.repTeams });
  const nothingToSchedule = !teams.some(t => t.season);

  if (new URL(req.url).searchParams.get('new') !== '1') {
    // A member who can't open Rep Teams sees house league's schedules only (11b review).
    const [list, timeAsks] = await Promise.all([
      scheduleList(orgId),
      r.repTeams ? readTeamTimeAsks(orgId).catch(e => { console.error('[schedules] the teams’ asks could not be read:', e); return []; }) : [],
    ]);
    const schedules = list.filter(s => r.repTeams || !s.repTeams);
    return NextResponse.json({ timeAsks, schedules, nothingToSchedule, canMoney: r.canMoney, leaguePlan: r.leaguePlan, repTeams: r.repTeams });
  }

  const [places, venues, permits, schedules, groups, placed] = await Promise.all([
    readClubPlaces(orgId),
    // The Venue box's list: the club's active venues with address and field count, the one list every Venue box reads.
    readEventVenues(orgId),
    readPermitTimes(orgId, {}),
    fetchAll<{ id: string; name: string; starts_on: string; ends_on: string }>((a, b) => supabaseAdmin.from('club_schedules')
      // An added part (Phase 8) is never a schedule to start from: its parent is. Nor is a house league season's own time
      // (S6·10): a copy would turn it into a club draft.
      .select('id, name, starts_on, ends_on').eq('org_id', orgId).is('part_of_schedule_id', null).is('league_season_id', null).order('starts_on', { ascending: false }).range(a, b)),
    fetchAll<{ id: string; name: string; display_order: number | null }>((a, b) => supabaseAdmin.from('rep_team_groups')
      .select('id, name, display_order').eq('org_id', orgId).order('display_order').order('name').range(a, b)),
    // The team list shows the club's one order (Team Structure Stage 3b, tab 5); the form still saves readClubTeams' order.
    readTeamPlacesByIds(r.ctx.org, teams.filter(t => !t.program).map(t => t.id))
      .catch(e => { console.error('[schedules] the team order could not be read:', e); return null; }),
  ]);
  // Each schedule's venues, for its row on the opening screen ("Oct 4, 2026 – Mar 28, 2027 · Lakeshore Dome").
  const [issuers, blocks] = await Promise.all([
    permitIssuers(orgId, permits.permits),
    fetchAllIn<{ schedule_id: string; org_venue_id: string }>(schedules.map(s => s.id), (c, a, b) => supabaseAdmin
      .from('org_time_blocks').select('schedule_id, org_venue_id').eq('org_id', orgId).in('schedule_id', c).order('id').range(a, b)),
  ]);
  const venuesOf = (id: string) => andList([...new Set(blocks.filter(b => b.schedule_id === id)
    .map(b => places.venueName.get(b.org_venue_id)).filter((n): n is string => !!n))]);
  return NextResponse.json({
    nothingToSchedule,
    canMoney: r.canMoney,
    leaguePlan: r.leaguePlan,
    groups: groups.map(g => ({ id: g.id, name: g.name })),
    teams: teams.map(t => ({ id: t.id, name: t.name, groupId: t.groupId, groupName: t.groupName, color: t.color, season: t.season, program: t.program ?? null })),
    ...(placed ? { teamPlaces: Object.fromEntries(placed.places), teamsOrdered: placed.ordered, teamsHaveLevels: placed.levels.length > 0 } : {}),
    venues,
    places: [...places.venueName].map(([venueId, venueName]) => ({
      // Each facility with how it splits (Club schedules Stage 2): the row's tick list offers a split field's parts.
      venueId, venueName, facilities: (places.byVenue.get(venueId) ?? []).map(id => ({ id, name: places.facilityName.get(id) ?? '', sections: places.sectionsOf.get(id) ?? 1 })),
    })),
    // The Permits tick list: each permit's time and its issuer (the option's second line, "Town of Milton · Mar 2 – May
    // 29, 2027") — never its money (a permit's money reads to Accounting, never here — the bill reads its prices).
    permits: permits.permits.map(p => ({
      id: p.id, name: p.name, issuer: issuers.get(p.id) ?? null, startsOn: p.startsOn, endsOn: p.endsOn, blocks: p.blocks, datesOff: p.datesOff,
    })),
    schedules: schedules.map(s => ({ id: s.id, name: s.name, startsOn: s.starts_on, endsOn: s.ends_on, venues: venuesOf(s.id) })),
  });
}, { route: '/api/admin/schedules' });

export const POST = withObservability(async (req: Request) => {
  const r = await resolveScheduler(req, { write: true });
  if ('error' in r) return r.error;
  const orgId = r.ctx.org.id;
  const body = await req.json().catch(() => ({})) as Record<string, unknown>;

  // A part has no name to type: its label is the date it was added, and the database names it "{parent} · {label}".
  const partOf = hasPartOf(body);
  const name = partOf ? '' : readName(body.name);
  if (!partOf && !name) return schedulerRefusal(400, 'bad_name', 'Name the schedule.');
  const permitId = isUuid(body.startedFromPermitId) ? body.startedFromPermitId : null;
  const fromSchedule = isUuid(body.startedFromScheduleId) ? body.startedFromScheduleId : null;
  const given = (v: unknown) => v !== undefined && v !== null && v !== '';
  if ((given(body.startedFromPermitId) && !permitId) || (given(body.startedFromScheduleId) && !fromSchedule)) {
    return schedulerRefusal(400, 'bad_start', 'Pick what the schedule starts from again.');
  }
  // A part is never a copy, and never all of it to house league (that path finalizes a schedule of its own at once).
  if (partOf && (fromSchedule || body.giveToHouseLeague === true)) return schedulerRefusal(400, 'bad_draft', fromSchedule ? R.notSaved : PART_WORDS.wholeToHouseLeague);
  const [asked, from, part] = await Promise.all([
    readScheduleRequest(orgId, body, { houseLeague: r.houseLeague, repTeams: r.repTeams, leaguePlan: r.leaguePlan }),
    // "Last year's schedule" — one of THIS club's (a plain link, never another club's id).
    fromSchedule ? supabaseAdmin.from('club_schedules').select('id').eq('id', fromSchedule).eq('org_id', orgId).is('league_season_id', null).maybeSingle() : null,
    partOf ? partParent(orgId, r, body.partOf) : null,
  ]);
  if (!asked.ok) return asked.response;
  if (part && !part.ok) return part.response;
  const tooEarly = part?.ok ? partTimeRefusal(part.parent, asked.value.time) : null;
  if (tooEarly) return tooEarly;
  // The price permit (the first ticked, kept as started_from_permit_id for one release) and every row's own permit.
  const { prices, gone } = await readRequestPrices(orgId, permitId, asked.value.time.blocks);
  if (permitId && !prices.found) return schedulerRefusal(409, 'permit_gone', R.permitGone);
  if (gone) return gone;
  if (from?.error) throw from.error;
  if (fromSchedule && !from?.data) return schedulerRefusal(409, 'schedule_gone', R.notFound);

  // All of it to house league (k1): every slot no booking already holds, as the time stands — no drafts.
  const whole = body.giveToHouseLeague === true;
  let assignments = body.assignments;
  if (whole) {
    const ids = asked.value.settings.teamIds;
    if (!r.houseLeague || ids.length !== 1 || ids[0] !== HOUSE_LEAGUE) return schedulerRefusal(400, 'bad_draft', R.notSaved);
    const built = await buildEngineInput(orgId, { time: asked.value.time, settings: asked.value.settings, teams: asked.value.running, storedSlots: [], permitId, places: asked.value.places, prices });
    if (!built.ok) return schedulerRefusal(400, built.code, built.error);
    assignments = built.input.slots.filter(s => !built.input.held.has(s.key)).map(s => ({ slotKey: s.key, teamIds: [HOUSE_LEAGUE] }));
  }
  // The chosen draft's assignments, onto the slots the server cut — a part's never over its family's places or teams then.
  const draft = draftToSave(asked.value, prices, assignments, new Map(), null, part?.ok ? part.family : []);
  if (!draft.ok) return draft.response;

  const label = part?.ok ? await nextPartLabel(orgId, part.parent.row.id) : null;
  const saved = await saveScheduleStep(orgId, null, r.ctx.user.id, 1, {
    // A part's name is the database's ("{parent} · {label}", mig 491's trigger); this one is only held until it writes it.
    name: label ?? name, settings: asked.value.settings, startedFromPermitId: permitId, startedFromScheduleId: fromSchedule,
    ...(part?.ok && label ? { partOfScheduleId: part.parent.row.id, partLabel: label } : {}),
    ...timePayload(asked.value.time), slots: draft.slots,
  });
  if (!saved.ok) return saved.response;
  // Stage 4, Session 4D: added time takes its schedule's coach trades setting (one switch for the page).
  if (part?.ok && label) await inheritCoachTrades({ orgId, parentId: part.parent.row.id, partId: saved.id, actorUserId: r.ctx.user.id });
  if (whole) {
    // Finalized through the one send path: no team to tell, no bill (11b·A), and the time is house league's at once. A
    // refusal leaves the draft, which the schedule's page can still send; the window lands there either way.
    const loaded = await loadSchedule(orgId, saved.id);
    const sent = loaded ? await sendSchedule(r, loaded, 'final', { version: loaded.row.version, teamIds: [] }) : null;
    if (!sent?.ok) return NextResponse.json({ id: saved.id, version: saved.version, sent: false }, { status: 201 });
    return NextResponse.json({ id: saved.id, version: sent.version, sent: true }, { status: 201 });
  }
  return NextResponse.json({ id: saved.id, version: saved.version, ...(label ? { label } : {}) }, { status: 201 });
}, { route: '/api/admin/schedules' });
