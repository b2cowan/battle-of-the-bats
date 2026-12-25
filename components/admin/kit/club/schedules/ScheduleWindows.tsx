'use client';
/**
 * THE SCHEDULE PAGE'S SMALL WINDOWS (Club Tier Stage 11a, part B — hub Stages 10 + 11, specimens 7, 8, 9):
 *
 *   WhichWeeks   — a drop's one question (Ask 13), HUNG AT THE DROP as a menu: This week only · This & later weeks ·
 *                  Every week, each naming the dates it reaches (the coach's repeating-event pencil's three rows,
 *                  2026-10-09). Escape or a click away springs the move back.
 *   SlotWindow   — a slot opens its own small window: when, where, the team and how it repeats, then the acts. A slot
 *                  has nothing to edit but its team, so there is no pencil: Change team is a dropdown. Lock, Swap with…
 *                  and Clear END THE BODY (the rare-door rule, 2026-10-09); each change ends in the Undo notice. A SHARED
 *                  slot (Stage 11c) says so beside its teams; Change team names them all and offers only its sharing
 *                  rule's teams while it has room (the slot's room, `slotHolds` — the rule the routes ask too). A Sunday in
 *                  a waiting ask (Stage 11d part B, D1) reads "Hand-back asked": which team asked (a shared slot asked by
 *                  one of its teams), when, the figure, and Answer for someone who moves club money. A slot two coaches
 *                  traded (Club schedules Stage 4, Session 4D) reads "Traded": with whom and when, and whose it was.
 *   SwapWindow  — Swap with…: a slot this week; the question after it asks which weeks.
 *   SendLogWindow— Tools › Send log: every send, kept (one log shape for every club send — Ask 9).
 *   TeamSlotsWindow — By team's row opens that team's slots as a list.
 */
import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Eraser, Lock, LockOpen } from 'lucide-react';
import KitDialog from '../KitDialog';
import ck from '../ClubKit.module.css';
import { ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, RecordAction } from '../RepKit';
import { CLUB_SCREENS_WORDS as CSW } from '@/lib/club-own-screens-words';
import { useDismissable } from '@/lib/overlay-hooks';
import { formatMonthYear, formatStoredDate, formatWeekRange, utcToZonedInputs } from '@/lib/timezone';
import { formatTime, joinWithAnd, pluralize } from '@/lib/utils';
import { slotHolds } from '@/lib/club-schedule-settings';
import { HOUSE_LEAGUE, eventHolder, eventIdOf, isEventHolder, isProgramHolder } from '@/lib/club-schedule-holders';
import { useOrg } from '@/lib/org-context';
import Link from 'next/link';
import { planMove, type WeeksScope } from '@/lib/club-schedule-engine';
import { PART_WORDS, SCHEDULE_SCREEN_WORDS as W, sendLogLine } from '@/lib/club-schedule-words';
import { HAND_BACK_WORDS as H } from '@/lib/club-hand-back-words';
import { CLUB_TRADE_WORDS as CT } from '@/lib/club-schedule-trade-words';
import type { SendKind } from '@/lib/club-schedule-send';
import { breakTip, dayHead, dropLanding, engineSlotsOf, heldWords, scheduleBands, slotTime, type ScheduleAsk, type ScheduleView, type SharingRead, type SlotView } from '@/lib/club-schedule-view';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import { TEAM_STRUCTURE_WORDS as TSW } from '@/lib/team-structure-words';
import { asPickOne, bandPickAges, pickAgeChoice } from '@/lib/team-order';
import type { SubHeading } from '@/lib/pick-headings';
import { rulesBrokenBy } from '@/lib/club-schedule-rules-kept';
import VenueName from '../VenueName';
import { Swatch } from './ScheduleParts';
import sch from './Schedules.module.css';

const DAY_NAMES = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** A move, before its weeks are chosen. `swap` names the team a drop onto a full slot trades with. */
export interface PendingMove { from: SlotView; to: SlotView; teamId: string; at: { left: number; top: number } }

/** What each scope reaches: the weeks it moves and the source dates they cover. */
export function scopeReach(view: ScheduleView, m: Pick<PendingMove, 'from' | 'to' | 'teamId'>, sharing: SharingRead) {
  const slots = engineSlotsOf(view.slots);
  const assignments = new Map(view.slots.map(s => [s.key, s.teamIds]));
  const byWeekPos = new Map(slots.map(s => [`${s.week}|${s.pos}`, s]));
  const fromPos = slots.find(s => s.key === m.from.key)!.pos;
  const reach = (scope: WeeksScope) => {
    const plan = planMove(slots, assignments, { fromKey: m.from.key, toKey: m.to.key, teamId: m.teamId, scope, sharing });
    const days = plan.moved.map(w => byWeekPos.get(`${w}|${fromPos}`)?.day).filter((d): d is string => !!d).sort();
    return { plan, days };
  };
  return { this: reach('this'), later: reach('later'), every: reach('every') };
}

export function WhichWeeks({ view, page, move, sharing, nameOf, placeOf, onPick, onCancel }: {
  view: ScheduleView;
  /** The whole page, for the same-time rules (R7): every slot on it — a partner may stand on another part's time, which a
   *  part's own `view` leaves out. */
  page: Pick<ScheduleView, 'slots' | 'teams' | 'schedule'>;
  move: PendingMove;
  sharing: SharingRead;
  nameOf: (id: string) => string;
  placeOf: (s: SlotView) => string;
  onPick: (scope: WeeksScope) => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDismissable(true, ref, onCancel);
  const reach = useMemo(() => scopeReach(view, move, sharing), [view, move, sharing]);
  // The drag tooltip's sentence (R7), said here for the keyboard path (Swap with…, drawn h-2): the first scope that breaks,
  // asked only as far as that one.
  const warnId = useId();
  const broke = useMemo(() => {
    for (const scope of ['this', 'later', 'every'] as const) {
      const [b] = rulesBrokenBy({ slots: page.slots, edits: reach[scope].plan.edits, teams: page.teams, rules: page.schedule.settings.rules });
      if (b) return b;
    }
    return null;
  }, [reach, page]);
  const landing = dropLanding(move.from, move.to, move.teamId, sharing);
  const swapWith = landing?.kind === 'swap' ? landing.withTeam : null;
  const from = `${DAY_NAMES[move.from.weekday]} ${formatTime(move.from.startClock)}`;
  const to = `${DAY_NAMES[move.to.weekday]}, ${formatTime(move.to.startClock)} · ${placeOf(move.to)}`;
  const head = swapWith ? W.swapWeeks(nameOf(move.teamId), from, nameOf(swapWith)) : W.whichWeeks(nameOf(move.teamId), from, to);
  const span = (days: string[]) => (days.length > 1 ? W.weeksSpan(formatWeekRange(days[0], days[days.length - 1], false), days.length) : days[0] ? dayHead(days[0]) : '');
  // The menu hangs at the drop, then slides up/left by however much it overflows the window — measured, because the
  // head wraps and the height is not a constant.
  const [fit, setFit] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { offsetWidth: w, offsetHeight: h } = el;
    setFit({
      left: Math.max(8, Math.min(move.at.left, window.innerWidth - w - 8)),
      top: Math.max(8, Math.min(move.at.top + 4, window.innerHeight - h - 8)),
    });
  }, [move]);
  const left = fit?.left ?? move.at.left;
  const top = fit?.top ?? move.at.top + 4;
  const item = (scope: WeeksScope, label: string, days: string[]) => (
    <button type="button" role="menuitem" className={sch.menuItem} disabled={!days.length} onClick={() => onPick(scope)}>
      {label}<small>{span(days) || W.skippedWhy.no_slot}</small>
    </button>
  );
  return (
    <div ref={ref} className={sch.weeksMenu} role="menu" aria-label={head} aria-describedby={broke ? warnId : undefined} style={{ left, top }}
      onKeyDown={e => { if (e.key === 'Escape') onCancel(); }}>
      <div className={sch.menuHead}>{head}{broke && <span id={warnId} className={sch.menuWarn}>{breakTip(broke, move.teamId, nameOf)}.</span>}</div>
      {item('this', W.thisWeek, reach.this.days)}
      {item('later', W.laterWeeks, reach.later.days)}
      {item('every', W.everyWeekScope, reach.every.days)}
    </div>
  );
}

export function SlotWindow({ view, slot, part = null, sharing, nameOf, colourOf, placeOf, busy, canChange, ask, onAnswer, onChangeTeams, onLock, onSwap, onClear, onClose }: {
  view: ScheduleView;
  /** The added part it is on (Phase 8): a "Part" row under Team. `view` is then the part's own, so Give it to lists only
   *  its teams. Null on the schedule's own time. */
  part?: string | null;
  slot: SlotView;
  sharing: SharingRead;
  nameOf: (id: string) => string;
  colourOf: (id: string) => string;
  placeOf: (s: SlotView) => string;
  busy: boolean;
  /** A computer, and a schedule the reader may change. */
  canChange: boolean;
  /** The waiting ask that counts this Sunday (Stage 11d part B), if any. */
  ask?: ScheduleAsk | null;
  /** Answer — passed only to someone who moves club money (Ask 4). */
  onAnswer?: () => void;
  onChangeTeams: (teamIds: string[]) => void;
  onLock: (locked: boolean) => void;
  onSwap: () => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const venue = view.places.find(p => p.venueId === slot.venueId)?.venueName ?? '';
  const where = [venue, slot.facilityId ? placeOf(slot) : ''].filter(Boolean).join(' · ');
  // The slot's own window names the venue as a link to its page, at the slot's week (Club seats Stage 1C, ruling 4); the
  // take-back question above keeps plain words (a link out of a confirm would walk away from it).
  const whereNode = venue ? <><VenueName venueId={slot.venueId} name={venue} day={slot.day} stopPropagation={false} />{where.slice(venue.length)}</> : where;
  // Give it to (Stage 11b, h3): the rep teams with a season running, then House league under Programs — never sharing.
  // The team picker standard (Team Structure Stage 3b item 4): in the club's one order, each under its level's heading.
  const runningBands = scheduleBands(view, view.teams.filter(t => t.season && !isProgramHolder(t.id)), t => t.id);
  const running = runningBands.flatMap(b => b.ages.flatMap(a => a.rows.map(r => r.item)));
  const pickAge = bandPickAges(runningBands, t => t.id, !!view.teamPlaces && !!view.teamsOrdered);
  const houseLeagueHere = slot.teamIds.some(isProgramHolder);
  const offerHouseLeague = view.houseLeague || houseLeagueHere;
  // Board Ready Stage 5 Part 2 (drawing tab 3, ruling 4): a club event holds the slot alone; Give it to's Club events group
  // lists only the events on this slot's day at its venue (absent when none), for a reader who opens Events.
  const { currentOrg } = useOrg();
  const eventHere = slot.teamIds.find(isEventHolder) ?? null;
  const eventsHere = (view.events ?? []).filter(e => e.venueId === slot.venueId && e.startsOn <= slot.day && e.endsOn >= slot.day);
  const offerEvents = eventsHere.length > 0;
  const grouped = offerHouseLeague || offerEvents || !!eventHere;
  const [confirmTo, setConfirmTo] = useState<string[] | null>(null);
  /** A change away from house league with practices or games on the slot asks first (k5, 9d2·16); unused time goes with
   *  no question. */
  const inUse = !!slot.houseLeague && (slot.houseLeague.practiceTeams.length > 0 || !!slot.houseLeague.games);
  const change = (teamIds: string[]) => {
    if (houseLeagueHere && !teamIds.some(isProgramHolder) && inUse) setConfirmTo(teamIds);
    else onChangeTeams(teamIds);
  };
  const one = slot.teamIds[0] ?? null;
  // How it repeats: the team's slots at this place in the week.
  const repeats = (() => {
    if (!one) return null;
    const same = view.slots.filter(s => s.weekday === slot.weekday && s.startClock === slot.startClock && s.venueId === slot.venueId
      && s.facilityId === slot.facilityId && s.teamIds.includes(one)).map(s => s.day).sort();
    if (same.length < 2) return null;
    return W.slotRepeats(DAY_NAMES[slot.weekday], formatTime(slot.startClock), formatWeekRange(same[0], same[same.length - 1], false));
  })();
  const held = slot.heldBy && !slot.teamIds.length;
  // A slot's room (Stage 11c): a sharing rule's teams up to its number — Change team adds a partner while there is room.
  // Who may join the teams in it: whoever the slot's room holds beside them — a partner of their sharing rule.
  const partners = slot.teamIds.length && !houseLeagueHere && !eventHere ? running.filter(t => !slot.teamIds.includes(t.id) && slotHolds([...slot.teamIds, t.id], slot.weight, sharing)) : [];
  const shared = slot.teamIds.length > 1;
  /** Give it to's choices: Nobody; the rep teams under their levels (one "Rep teams" heading for a club with no levels, only
   *  beside the other kinds); Programs; Club events; Share with. The team holding it stays a choice even when its season
   *  is not running (its value must be in the list). */
  const giveItToOptions: { id: string; label: string; group?: string; subHead?: SubHeading; row?: string; find?: string }[] = [
    { id: '', label: W.nobody },
    ...(one && !isProgramHolder(one) && !isEventHolder(one) && !running.some(t => t.id === one) ? [{ id: one, label: nameOf(one) }] : []),
    ...runningBands.flatMap(b => {
      const group = b.drawn ? b.level?.name ?? TSW.noLevel : grouped ? W.repTeams : undefined;
      return b.ages.flatMap(a => a.rows.map(r => ({
        id: r.item.id, label: r.item.name, ...(group ? { group } : {}), ...asPickOne(pickAgeChoice(r.item.name, pickAge.get(r.item.id), group)),
      })));
    }),
    ...(offerHouseLeague ? [{ id: HOUSE_LEAGUE, label: W.heldByHouseLeague, group: W.programs }] : []),
    ...(eventHere && !eventsHere.some(e => eventHolder(e.id) === eventHere) ? [{ id: eventHere, label: nameOf(eventHere), group: W.clubEvents }] : []),
    ...eventsHere.map(e => ({ id: eventHolder(e.id), label: W.eventOption(e.name, e.when), group: W.clubEvents })),
    ...partners.map(t => ({ id: `+${t.id}`, label: W.addTeam(t.name), group: W.shareWith })),
  ];
  if (confirmTo) {
    const to = confirmTo.length ? joinWithAnd(confirmTo.map(nameOf)) : null;
    const day = dayHead(slot.day), start = formatTime(slot.startClock);
    return (
      <KitDialog kind="question" eyebrow={W.slotEyebrow(view.schedule.name)} title={to ? W.takeBackTitle(day, start, to) : W.takeBackClearTitle(day, start)}
        identity={where} onClose={() => setConfirmTo(null)} busy={busy}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setConfirmTo(null)} disabled={busy}>{W.cancel}</button>
            <button type="button" className="btn btn-lime" onClick={() => { const ids = confirmTo; setConfirmTo(null); onChangeTeams(ids); }} disabled={busy}>
              {to ? W.giveItTo(to) : W.clearSlot}
            </button>
          </>
        )}>
        {slot.houseLeague!.practiceTeams.length > 0 && <p>{W.takeBackPractices(slot.houseLeague!.practiceTeams)}</p>}
        {slot.houseLeague!.games && (
          <p>{W.takeBackGames(slot.houseLeague!.division ?? '', slot.houseLeague!.games.count, slot.houseLeague!.games.published)}</p>
        )}
        <p className={sch.quiet}>{W.takeBackWait(slot.houseLeague!.division)}</p>
      </KitDialog>
    );
  }
  return (
    // dot-join-ok: the slot's own title: its day and its time (two items)
    <KitDialog kind="question" eyebrow={W.slotEyebrow(view.schedule.name)} title={`${dayHead(slot.day)} · ${slotTime(slot)}`} identity={whereNode} onClose={onClose} busy={busy}>
      <dl className={sch.read2}>
        <dt>{houseLeagueHere || eventHere ? W.slotHeld : shared ? `${W.slotTeams}, ${W.slotShared}` : W.slotTeam}</dt>
        <dd>
          {houseLeagueHere ? (
            [W.heldByHouseLeague, slot.houseLeague?.use].filter(Boolean).join(' · ')
          ) : eventHere ? (
            <>
              {nameOf(eventHere)}
              <small>
                {W.aClubEvent}
                {view.opensEvents && currentOrg?.slug && (
                  <>{/* dot-join-ok: the drawn two-item caption under the event's name (drawing tab 3) */} · <Link className={sch.inlineDoor} href={`/${currentOrg.slug}/admin/events/${eventIdOf(eventHere)}`}>{W.openInEvents}</Link></>
                )}
              </small>
            </>
          ) : slot.teamIds.length ? (
            <span className={sch.slotTeamList}>
              {slot.teamIds.map(t => <span key={t} className={sch.withSwatch}><Swatch colour={colourOf(t)} />{nameOf(t)}</span>)}
            </span>
          ) : slot.letGoBy ? W.letGoBySlot(slot.letGoBy) : slot.handedBack?.teamId ? W.handedBackSlot(nameOf(slot.handedBack.teamId)) : W.openSlot}
          {repeats && <small>{repeats}</small>}
        </dd>
        {part && <><dt>{PART_WORDS.slotPart}</dt><dd>{part}</dd></>}
        {slot.heldBy && <><dt>{W.slotHeld}</dt><dd>{heldWords(slot.heldBy)}</dd></>}
        {ask && (
          <>
            <dt>{H.pill}</dt>
            <dd>
              {H.slotAsked({ teamName: ask.teamName, askedOn: ask.askedOn, count: ask.count, weekday: ask.weekday, cents: ask.cents })}
              {onAnswer
                ? <span className={sch.askAnswer}><button type="button" className="btn btn-outline" onClick={onAnswer} disabled={busy}>{H.answer}</button></span>
                : <small>{H.answeredBySomeoneElse}</small>}
            </dd>
          </>
        )}
        {/* Stage 4, Session 4D (tab 5 A, note 1): two coaches traded it, and the team it went to still holds it. */}
        {/* Stage 5, Session 5D: a team gave it ("Given by …"), rather than trading for another practice. */}
        {slot.traded && (slot.traded.given
          ? <><dt>{CT.slotGiven}</dt><dd>{CT.slotGivenLine(nameOf(slot.traded.fromTeamId), slot.traded.at)}</dd></>
          : <><dt>{CT.slotTraded}</dt><dd>{CT.slotLine(nameOf(slot.traded.fromTeamId), slot.traded.at)}</dd></>)}
        <dt>{W.slotPrime}</dt><dd>{slot.prime ? W.yes : W.no}</dd>
        {/* Stage 5 (hub cs3): the row's one mark, and what it means said once here, where Unlock lives. */}
        {(slot.locked || slot.movedByHand) && <><dt>{CSW.schedule.marks.setByHand}</dt><dd>{CSW.schedule.marks.setByHandHint}</dd></>}
      </dl>
      {canChange && !held && (
        <div className={ck.field}>
          <span className={ck.label} id="slot-team-label">{W.changeTeam}</span>
          {shared ? (
            // The slot's teams, then who may join them: each choice an act (take one off, add a partner), as before.
            <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy="slot-team-label" findable label={W.changeTeam}
              disabled={busy} value="" onChange={id => { if (id) onChangeTeams(slot.teamIds.includes(id) ? slot.teamIds.filter(x => x !== id) : [...slot.teamIds, id]); }}
              options={[
                { id: '', label: joinWithAnd(slot.teamIds.map(nameOf)) },
                ...slot.teamIds.map(t => ({ id: t, label: W.takeOff(nameOf(t)) })),
                ...partners.map(t => ({ id: t.id, label: W.addTeam(t.name) })),
              ]} />
          ) : (
            <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy="slot-team-label" findable label={W.changeTeam}
              describedBy={houseLeagueHere ? 'slot-team-hint' : undefined} disabled={busy} value={one ?? ''}
              onChange={v => change(v.startsWith('+') ? [...slot.teamIds, v.slice(1)] : v ? [v] : [])}
              options={giveItToOptions} />
          )}
          {houseLeagueHere && <span id="slot-team-hint" className={ck.hint}>{W.houseLeagueWhole}</span>}
        </div>
      )}
      {canChange && (
        <div className={sch.ends}>
          <RecordAction icon={slot.locked ? <LockOpen size={14} aria-hidden /> : <Lock size={14} aria-hidden />} onClick={() => onLock(!slot.locked)} disabled={busy}>
            {slot.locked ? W.unlockSlot : W.lockSlot}
          </RecordAction>
          {one && !shared && !houseLeagueHere && !eventHere && (
            <RecordAction icon={<ArrowLeftRight size={14} aria-hidden />} onClick={onSwap} disabled={busy}>{W.swapWith}</RecordAction>
          )}
          {slot.teamIds.length > 0 && (
            <RecordAction icon={<Eraser size={14} aria-hidden />} disabled={busy}
              onClick={() => (houseLeagueHere && inUse ? setConfirmTo([]) : onClear())}>{W.clearSlot}</RecordAction>
          )}
        </div>
      )}
    </KitDialog>
  );
}

export function SwapWindow({ view, slot, nameOf, placeOf, onPick, onClose }: {
  view: ScheduleView;
  slot: SlotView;
  nameOf: (id: string) => string;
  placeOf: (s: SlotView) => string;
  onPick: (to: SlotView) => void;
  onClose: () => void;
}) {
  const others = view.slots.filter(s => s.week === slot.week && s.key !== slot.key && s.teamIds.length === 1 && !s.teamIds.includes(slot.teamIds[0]))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return (
    <KitDialog kind="question" title={W.swapTitle} eyebrow={W.slotEyebrow(view.schedule.name)} onClose={onClose}>
      <p className={ck.hint}>{W.swapHint}</p>
      <div className={sch.pickList}>
        {others.map(s => (
          <button key={s.key} type="button" className={sch.pickRow} onClick={() => onPick(s)}>
            <span><b>{nameOf(s.teamIds[0])}</b><small>{dayHead(s.day)} · {slotTime(s)} · {placeOf(s)}</small></span>
          </button>
        ))}
      </div>
    </KitDialog>
  );
}

export interface SendLogRow {
  id: string; kind: SendKind; at: string; by: string | null; teamIds: string[]; people: number; failed: number;
  /** Stage 11b Part 5: the house-league teams a Send the changes told, by name. */
  leagueTeams?: string[];
  /** Phase 8 (Session 3): the added part this send was ("Time added Nov 16") — its first send or its own changes, sent with
   *  the schedule's. Null: the schedule's own. */
  partLabel?: string | null;
}

export function SendLogWindow({ view, log, nameOf, onClose }: { view: ScheduleView; log: readonly SendLogRow[]; nameOf: (id: string) => string; onClose: () => void }) {
  const at = (iso: string) => `${formatStoredDate(iso)}, ${formatTime(utcToZonedInputs(iso).time)}`;
  return (
    <KitDialog kind="form" eyebrow={view.schedule.name} title={W.sendLogTitle} onClose={onClose}>
      {log.length === 0 ? <p className={ck.hint}>{W.sendLogEmpty}</p> : (
        <div className={sch.logRows} role="list">
          {log.map(r => (
            <div key={r.id} className={sch.logRow} role="listitem">
              <b>{sendLogLine({ kind: r.kind, teams: r.teamIds.length + (r.leagueTeams?.length ?? 0), people: r.people })}{r.partLabel ? ` · ${r.partLabel}` : ''}</b>
              <small>{W.sendLogSub(at(r.at), r.by, r.kind === 'final' ? '' : [...r.teamIds.map(nameOf), ...(r.leagueTeams ?? [])].join(', '))}</small>
            </div>
          ))}
        </div>
      )}
    </KitDialog>
  );
}

export function TeamSlotsWindow({ view, teamId, nameOf, placeOf, onOpenSlot, onClose }: {
  view: ScheduleView;
  teamId: string;
  nameOf: (id: string) => string;
  placeOf: (s: SlotView) => string;
  onOpenSlot?: (s: SlotView) => void;
  onClose: () => void;
}) {
  const mine = view.slots.filter(s => s.teamIds.includes(teamId)).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const months = [...new Set(mine.map(s => s.day.slice(0, 7)))];
  return (
    <KitDialog kind="form" eyebrow={view.schedule.name} title={W.teamSlotsTitle(nameOf(teamId))} identity={pluralize(mine.length, 'slot')} onClose={onClose}>
      <ClubRowFrame>
        {months.map(m => (
          <ClubRowList key={m} inset label={formatMonthYear(`${m}-01`)}>
            <ClubRowBand>{formatMonthYear(`${m}-01`)}</ClubRowBand>
            {mine.filter(s => s.day.startsWith(m)).map(s => (
              onOpenSlot
                ? <ClubRow key={s.key} as="button" aria-haspopup="dialog" onClick={() => onOpenSlot(s)} lead={dayHead(s.day)} title={slotTime(s)} caption={placeOf(s)} chevron />
                : <ClubRow key={s.key} lead={dayHead(s.day)} title={slotTime(s)} caption={placeOf(s)} />
            ))}
          </ClubRowList>
        ))}
      </ClubRowFrame>
    </KitDialog>
  );
}
