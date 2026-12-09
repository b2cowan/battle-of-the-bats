import 'server-only';
/**
 * club-time-event-server.ts — the server half of a coach's change ON the club's time (Scheduling simplicity pass Session
 * B; the pure rule is `lib/club-time-event.ts`). Three reads and writes the events PATCH and Add Game share:
 *
 *   · `connectedFamilies` — the count every new window's foot says ("14 connected families are notified …", ask 8), or
 *     null when the team's schedule is closed to families ("No family is notified"). The same gate and the same links
 *     `notifyFamiliesOfGameUpdate` uses, so the foot never promises a family the notice won't reach. One person once.
 *   · `waitingOnEvent` / `endWaitingOnEvent` (owner B5, 2026-12-08; /dba Finding #65) — a game is not traded or given
 *     (ruling 12), so making a practice a home game withdraws a waiting trade or give the team OFFERED, declines one another
 *     team made FOR it, and withdraws a waiting hand-back request on it. Run AFTER the change is written: the trade's
 *     accept already refuses a row that is no longer a practice (`club_schedule_trade_row_stands`), so nothing can land
 *     in between.
 *   · `turnBackGuarded` — the way back is one write that holds only while no score or result is saved (ruling 13).
 *   · `readOwnTime` — Add Game inside the team's own club time (ruling 14): the practice there becomes the game.
 */
import { supabaseAdmin } from './supabase-admin';
import { isVisibleToFamilies, verifiedLinksReachingRepTeam } from './family-access';
import { normalizeGuardianEmail } from './guardian-email';
import { declineTrade, withdrawTrade } from './club-schedule-trade';
import { tellAnswered } from './club-schedule-trade-coach';
import { withdrawAsk } from './club-hand-back';
import type { Organization } from './types';
import { ownTimeFor, type OwnTimeSlot } from './club-time-event';
import { EVENT_NAME_PREFIX } from './coach-schedule-vocab';
import { readGivenSlots } from './club-time-server';
import { fetchAllIn } from './supabase-paging';

/** How many connected families a notice about this team reaches — null when its schedule is closed to them. */
export async function connectedFamilies(teamId: string, scheduleVisibility?: string | null): Promise<number | null> {
  let visibility = scheduleVisibility;
  if (visibility === undefined) {
    const { data, error } = await supabaseAdmin.from('rep_teams').select('schedule_visibility').eq('id', teamId).maybeSingle();
    if (error) throw error;
    visibility = (data as { schedule_visibility: string | null } | null)?.schedule_visibility ?? null;
  }
  if (!isVisibleToFamilies(visibility)) return null;
  const links = await verifiedLinksReachingRepTeam<{ user_id: string | null; invited_email: string }>(teamId, 'user_id, invited_email');
  // One family per person reached: the account when there is one, else the address (a parent of two players is one).
  return new Set(links.map(l => l.user_id ?? normalizeGuardianEmail(l.invited_email) ?? l.invited_email)).size;
}

/** What waits on one event of the team's (B5). */
export interface WaitingOnEvent {
  /** Open trades or gives this team offered, with this event on its side. */
  offered: { tradeId: string; kind: string }[];
  /** Open trades another team made, asking for this event. */
  asked: { tradeId: string }[];
  /** This team's waiting hand-back request reaching this event's slot. */
  handBackId: string | null;
  /** /review 2026-12-08: an open offer here moves money — the team's money access ends it, as on the offer's own window. */
  moneyMoves: boolean;
}

export async function waitingOnEvent(orgId: string, teamId: string, event: { id: string; clubScheduleSlotId?: string | null }): Promise<WaitingOnEvent> {
  const [rows, ask] = await Promise.all([
    supabaseAdmin.from('club_schedule_trade_slots').select('trade_id, side, club_schedule_trades!inner ( state, kind, offering_team_id, asked_pays_cents )')
      .eq('org_id', orgId).eq('team_id', teamId).eq('event_id', event.id).eq('is_open', true).eq('club_schedule_trades.state', 'open'),
    event.clubScheduleSlotId
      ? supabaseAdmin.from('club_schedule_hand_back_slots').select('hand_back_id, club_schedule_hand_backs!inner ( state, team_id )')
        .eq('org_id', orgId).eq('slot_id', event.clubScheduleSlotId).eq('waiting', true)
        .eq('club_schedule_hand_backs.state', 'waiting').eq('club_schedule_hand_backs.team_id', teamId).limit(1)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (rows.error) throw rows.error;
  if (ask.error) throw ask.error;
  type Trade = { kind: string; offering_team_id: string; asked_pays_cents: number | null };
  type Row = { trade_id: string; side: string; club_schedule_trades: Trade | Trade[] };
  const one = <T,>(v: T | T[]): T => (Array.isArray(v) ? v[0] : v);
  const offered = new Map<string, string>();
  const asked = new Set<string>();
  let moneyMoves = false;
  for (const r of (rows.data ?? []) as Row[]) {
    const t = one(r.club_schedule_trades);
    const mine = r.side === 'offered' && t.offering_team_id === teamId, theirs = r.side === 'asked' && t.offering_team_id !== teamId;
    if (mine) offered.set(r.trade_id, t.kind);
    else if (theirs) asked.add(r.trade_id);
    if ((mine || theirs) && Number(t.asked_pays_cents ?? 0) !== 0) moneyMoves = true;
  }
  const handBackId = ((ask.data ?? []) as { hand_back_id: string }[])[0]?.hand_back_id ?? null;
  return { offered: [...offered].map(([tradeId, kind]) => ({ tradeId, kind })), asked: [...asked].map(tradeId => ({ tradeId })), handBackId, moneyMoves };
}

export const nothingWaits = (w: WaitingOnEvent) => !w.offered.length && !w.asked.length && !w.handBackId;

/**
 * B5's one read before a practice becomes a game, for the pencil and Add Game alike: what waits on it — or `ask_waits`, when
 * a hand-back request waits and this coach can't use the team's money (that request is the money's to withdraw; its own
 * route asks for the same access), so the route says who can instead of withdrawing it for them.
 */
export async function waitingForGame(orgId: string, teamId: string, event: { id: string; clubScheduleSlotId?: string | null }, canMoney: boolean): Promise<WaitingOnEvent | 'ask_waits' | 'money_waits'> {
  const waiting = await waitingOnEvent(orgId, teamId, event);
  if (canMoney) return waiting;
  // /review 2026-12-08: an offer that moves money is ended only by someone with the team's money access (the offer's own window
  // refuses the rest, and shows them no sign of it), so the change waits for them too — said without naming the offer.
  return waiting.handBackId ? 'ask_waits' : waiting.moneyMoves ? 'money_waits' : waiting;
}

/** End what waits on a practice that just became a game. Each step tells whom it always tells (the other team, the
 *  club's builders); a step that finds its offer already answered is skipped, never an error — the game stands. */
export async function endWaitingOnEvent(p: {
  org: Organization; teamId: string; teamName: string; teamGroupId: string | null; actorUserId: string; waiting: WaitingOnEvent;
}): Promise<void> {
  if (nothingWaits(p.waiting)) return;
  // Each item is its own trade or request, so they end side by side; within one, the answer comes before its notice.
  const step = (what: string, run: () => Promise<unknown>) => run().catch(e => console.error(`[club-time-event] ${what} failed (the game stands):`, e));
  await Promise.all([
    ...p.waiting.offered.map(o => step('withdrawing an offer', async () => {
      const out = await withdrawTrade({ orgId: p.org.id, teamId: p.teamId, actorUserId: p.actorUserId, tradeId: o.tradeId });
      if (out.ok) await tellAnswered({ org: p.org, tradeId: o.tradeId, actorUserId: p.actorUserId, answer: 'withdrawn' });
    })),
    ...p.waiting.asked.map(a => step('declining an offer', async () => {
      const out = await declineTrade({ orgId: p.org.id, teamId: p.teamId, actorUserId: p.actorUserId, tradeId: a.tradeId });
      if (out.ok) await tellAnswered({ org: p.org, tradeId: a.tradeId, actorUserId: p.actorUserId, answer: 'declined' });
    })),
    ...(p.waiting.handBackId ? [step('withdrawing the hand-back request', () => withdrawAsk({
      org: p.org, teamId: p.teamId, teamName: p.teamName, teamGroupId: p.teamGroupId, actorUserId: p.actorUserId, handBackId: p.waiting.handBackId!,
    }))] : []),
  ]);
}

/** THE WAY BACK'S GUARD (ruling 13): the event becomes a practice only while no score or result is saved — the type, and
 *  the scrimmage box the type's CHECK needs off. The rest of the practice's fields (`clubEventChange`'s, the one list) ride
 *  the route's ordinary write after it. False: a score landed first — the route answers `has_score`. */
export async function turnBackGuarded(orgId: string, teamId: string, eventId: string): Promise<'turned' | 'already' | 'score'> {
  // /review 2026-12-08: the guard writes the whole way back (the game's fields cleared, the practice's name) so a failure of the
  // ordinary write after it never leaves a practice reading "vs X"; that write then repeats these values harmlessly.
  const { data, error } = await supabaseAdmin.from('rep_team_events')
    .update({ event_type: 'practice', is_scrimmage: false, name: EVENT_NAME_PREFIX.practice, opponent: null, home_away: null, updated_at: new Date().toISOString() })
    .eq('id', eventId).eq('org_id', orgId).eq('team_id', teamId).eq('event_type', 'league_game')
    .is('team_score', null).is('opponent_score', null).is('result', null)
    .select('id');
  if (error) throw error;
  if ((data ?? []).length === 1) return 'turned';
  // Nothing written: either a score landed, or the event is already a practice — a second press of the same turn-back (a double
  // tap, or another device got there first). That one is done, not refused: saying "has a score" would be untrue.
  const now = await supabaseAdmin.from('rep_team_events').select('event_type').eq('id', eventId).eq('org_id', orgId).eq('team_id', teamId).maybeSingle();
  if (now.error) throw now.error;
  return (now.data as { event_type: string } | null)?.event_type === 'practice' ? 'already' : 'score';
}

/** PUT IT BACK'S GUARD (C1, owner 2026-12-08): a cancelled event on the club's time comes back on only while the team
 *  still holds the slot. One handed back (Take it back is its way) or given away is the other team's time now. */
export async function teamHoldsSlot(orgId: string, teamId: string, slotId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('club_schedule_slot_teams').select('slot_id')
    .eq('org_id', orgId).eq('slot_id', slotId).eq('team_id', teamId).limit(1);
  if (error) throw error;
  return (data ?? []).length === 1;
}

/**
 * The team's own club time under a one-off game (ruling 14): the final schedules' live slots this team holds there
 * (`readGivenSlots`, the one read of the time the club gave), with the team's live practice on each — then `ownTimeFor`.
 * A handed-back slot's practice is cancelled, so it never answers. Null when there is none (the game is an ordinary add).
 * `sharedWith`: the other teams given the same time, by name (a game there shares the field with their practice).
 */
export type OwnTimeFound = OwnTimeSlot & { sharedWith: string[] };
type OwnTimeGame = { venueId: string; facilityId: string | null; startsAt: string; endsAt: string | null };

/** The same read for many games at once (a weekly series asks every date in one read, not one per date): one answer per game. */
export async function readOwnTimes(orgId: string, teamId: string, games: readonly OwnTimeGame[]): Promise<(OwnTimeFound | null)[]> {
  const starts = games.map(g => Date.parse(g.startsAt));
  const real = starts.filter(Number.isFinite);
  if (!real.length) return games.map(() => null);
  const venueIds = [...new Set(games.map(g => g.venueId))];
  const held = (await readGivenSlots(orgId, venueIds, Math.min(...real), Math.max(...real) + 1)).filter(s => s.teamIds.includes(teamId));
  if (!held.length) return games.map(() => null);
  // Paged by slot id: a series asks about every slot the team holds over its whole run (a long list of ids in one request).
  const data = await fetchAllIn<{ id: string; club_schedule_slot_id: string }>(held.map(s => s.id), (c, a, b) => supabaseAdmin.from('rep_team_events')
    .select('id, club_schedule_slot_id').eq('org_id', orgId).eq('team_id', teamId).eq('status', 'scheduled').eq('event_type', 'practice')
    .in('club_schedule_slot_id', c).order('id').range(a, b));
  const eventOf = new Map(data.map(e => [e.club_schedule_slot_id, e.id]));
  const candidates: OwnTimeSlot[] = held.filter(s => eventOf.has(s.id))
    .map(s => ({ slotId: s.id, eventId: eventOf.get(s.id)!, venueId: s.venueId, facilityId: s.facilityId, startMs: s.startMs, endMs: s.endMs }));
  const found = games.map((g, i) => (Number.isFinite(starts[i])
    ? ownTimeFor({ venueId: g.venueId, facilityId: g.facilityId, startMs: starts[i], endMs: g.endsAt ? Date.parse(g.endsAt) : null }, candidates) : null));
  const holders = new Map(held.map(s => [s.id, s.teamIds.filter(id => id !== teamId)]));
  const otherIds = [...new Set(found.flatMap(f => (f ? holders.get(f.slotId) ?? [] : [])))];
  const names = new Map<string, string>();
  if (otherIds.length) {
    // The names only feed a warning: a failed read says nothing more, and never fails the Add Game that also runs this read.
    const res = await supabaseAdmin.from('rep_teams').select('id, name').eq('org_id', orgId).in('id', otherIds);
    if (res.error) console.error('[club-time-event-server] the sharing teams’ names could not be read (the warning is left out):', res.error.message);
    else for (const r of (res.data ?? []) as { id: string; name: string }[]) names.set(r.id, r.name);
  }
  return found.map(f => (f ? { ...f, sharedWith: (holders.get(f.slotId) ?? []).map(id => names.get(id) ?? '').filter(Boolean) } : null));
}

/** One game's answer (Add Game's one-off). */
export async function readOwnTime(orgId: string, teamId: string, game: OwnTimeGame): Promise<OwnTimeFound | null> {
  return (await readOwnTimes(orgId, teamId, [game]))[0] ?? null;
}
