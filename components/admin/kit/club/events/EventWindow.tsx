'use client';
/**
 * THE EVENT WINDOW (Board Ready Stage 5, Part 1; drawing tab 3; round 1 ask 2, Part 1 asks 3, 5, 6, 8, 9, 10).
 *   · event = null → "Add an event": a create window (KitDialog form), so it ASKS before it saves (Cancel · Add event), and
 *     closing it with something typed asks first (`dirty`). Saving closes onto the new event's page with "Event added." (ask 5).
 *   · event → the record window ALREADY EDITING (ask 3): the check that ends editing and the × in its head, the floating Saved
 *     pill, no foot; each change saves as you go (`useRecordAutosave`), and a field that would leave the event unwhole is held
 *     with its words under it and nothing is written. Every field can change, the kind included.
 * Fields (ask 2): Name and Kind (Banquet · AGM · Other, ask 6); Day, or First day and Last day under "Several days" (ask 8),
 * with ONE time for every day; a start time or All day, the end optional (ask 9); Where from the Venue library, whose list ends
 * with "＋ Add a venue" (the library's own window, raised over this one, ask 10); Shown to; About it with /legal's helper.
 * Part 2 (Session 2; drawing tab 2): "Fields for this event" (was "Field time from your permit") between Where and Shown to (`FieldTimeBlock`). Adding,
 * the ticks ride with "Add event" and the foot says what the event takes; editing, each tick saves at once and a new day or
 * venue says in one line what it let go (ruling 7).
 * Part 2 Session 3 (drawing tab 5, ruling 13): "Also on these schedules" between Shown to and About it (`ListingBlock`).
 * Adding, the rows ride with "Add event" and the foot's second line says where it is listed; editing, each change saves at once.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSaveQueue } from '@/components/admin/tournament/useSaveQueue';
import KitDialog, { DialogCancel } from '../KitDialog';
import { Callout, SavePill } from '../RepKit';
import { formatTime } from '@/lib/utils';
import { MOVE_WORDS as MV } from '@/lib/club-event-move-words';
import { FormError } from '../money/MoneyKit';
import { AddVenueWindow } from '../VenueLibraryWindows';
import ck from '../ClubKit.module.css';
import DateInput from '@/components/shared/DateInput';
import TimeInput from '@/components/shared/TimeInput';
import { useRecordAutosave } from '@/components/coaches/useRecordAutosave';
import { endFollowingStart, endMinFor } from '@/lib/date-field';
import { addCalendarDays, isCalendarDate } from '@/lib/timezone';
import {
  EVENT_ABOUT_MAX, EVENT_NAME_MAX, EVENT_SHOWN_TO, checkEventDraft, draftOf, offeredEventKinds,
  type ClubEvent, type ClubEventDraft, type EventField, type EventFieldErrors,
} from '@/lib/club-events';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { eventsApi, eventsQuery, sendEvent, sendListing, tellOfferedTeams, type EventVenue } from './api';
import VenuePicker from './VenuePicker';
import FieldTimeBlock, { WhosThereLines, useFieldTime, useWhosThere, type FieldTimeAsk } from './FieldTimeBlock';
import { FIELD_TIME_WORDS as F, type FieldRow } from '@/lib/club-event-field-time';
import { NO_LISTING, listingFootLine, listingWithin, type EventListing } from '@/lib/club-event-listing';
import ListingBlock, { useListingOptions } from './ListingBlock';
import PriceBlock, { draftPrices, paidNotReady, usePaidSetup } from './PriceBlock';
import { EVENT_WHO_SIGNS_UP, FREE_PRICE_DRAFT, eventDayLine, teamsSignUp, type EventWhoSignsUp } from '@/lib/club-events';
import { TEAM_SIGNUP_WORDS as T } from '@/lib/club-event-team-words';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { PAID_WORDS as PW } from '@/lib/club-event-paid-words';
import VenueName from '../VenueName';
import css from './Events.module.css';
import { CampPayingFields, CampSessionsField, CampSignupFields, CampTaxField, CampWhoFields, campNotReady, provedSessions } from './CampBlock';
import { campSpan, isCampKind } from '@/lib/club-event-camp';
import { CAMP_WORDS as CW } from '@/lib/club-event-camp-words';

const BLANK: ClubEventDraft = {
  name: '', kind: 'banquet', startsOn: '', endsOn: '', severalDays: false, allDay: false, startTime: '', endTime: '',
  // Part 3 Session 1 ruling 8: Shown to opens with neither picked, and Add event asks "Choose who it's shown to." (never a
  // default: an unchosen Everyone would publish, a Club staff default would fail quietly).
  venueId: '', shownTo: '', about: '',
  // Part 3 ruling 5: the Sign-up section starts unticked.
  signupsOn: false, signupSpots: '', signupClosesOn: '', signupWho: 'family',
  // Part 4 ruling 5: Free, taxable by kind (Banquet, AGM and Other all default Taxable, ruling 28), 7 days.
  ...FREE_PRICE_DRAFT,
};

export default function EventWindow({ slug, event, venues, standing = 0, taxLocked = false, onMove, onVenueAdded, onAdded, onSaved, onClose }: {
  slug: string;
  event: ClubEvent | null;
  venues: readonly EventVenue[];
  /** Session 4B Session 2 (ruling 1; drawing tab 1): the sign-ups paid or held. Above 0, the day, start time and venue read as
   *  plain values with the notice and its Move this event button; the end time still changes here, silently (/legal S9). */
  standing?: number;
  /** Stage 7 Session 4 (C14): someone has paid for this camp, so its GST/HST choice reads and can't change. */
  taxLocked?: boolean;
  onMove?: () => void;
  /** A venue added from "＋ Add a venue": the host keeps it in its list. */
  onVenueAdded: (venue: EventVenue) => void;
  /** Create: the new event (the host opens its page). */
  onAdded?: (event: ClubEvent) => void;
  /** Edit: a save landed — the event as the server now holds it. */
  onSaved?: (event: ClubEvent) => void;
  onClose: () => void;
}) {
  const creating = event === null;
  const [draft, setDraft] = useState<ClubEventDraft>(() => (event ? draftOf(event) : BLANK));
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [serverErrors, setServerErrors] = useState<EventFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [addingVenue, setAddingVenue] = useState(false);
  // Stage 7: the kind a saved camp is about to become, asked about first (it removes its sessions).
  const [leavingCamp, setLeavingCamp] = useState<string | null>(null);
  const [refusedOnce, setRefusedOnce] = useState(false);
  // Part 2: the field time. Adding: the slots ticked. Editing: the event as last saved (the read follows its day and place,
  // so a tick is never asked of a day the event isn't on yet), the line ruling 7 says, and a refused tick's words.
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [saved, setSaved] = useState<ClubEvent | null>(event);
  const [reloadKey, setReloadKey] = useState(0);
  const [letGo, setLetGo] = useState<string | null>(null);
  const [tickError, setTickError] = useState<string | null>(null);
  // Editing: the ticks pressed that the read doesn't show yet (slot id → ticked). A tick shows at once and saves behind it,
  // one at a time (the route applies each to what the event holds then), and nothing is greyed meanwhile.
  const [wanted, setWanted] = useState<ReadonlyMap<string, boolean>>(new Map());
  const tickSaves = useSaveQueue();
  // Session 3 (ruling 13): Also on these schedules. Adding, the rows ticked ride with "Add event"; editing, each change saves at
  // once, and the read follows the event's saved first day (a new day can bring other seasons).
  const [listing, setListing] = useState<EventListing>(NO_LISTING);
  const [listingKey, setListingKey] = useState(0);
  const [listingError, setListingError] = useState<string | null>(null);
  const listingSaves = useSaveQueue();
  // What leaving waits for: the last save of each section, how many were refused, and which listing save is the newest.
  const lastSaves = useRef<{ ticks?: Promise<unknown>; listing?: Promise<unknown> }>({});
  const refusals = useRef(0);
  const listingTurn = useRef(0);

  const checked = useMemo(() => checkEventDraft(draft, { allowKind: event?.kind }), [draft, event?.kind]);
  const clientErrors: EventFieldErrors = checked.ok ? {} : checked.errors;
  // A create window says nothing until "Add event" is pressed; the record says a held field at once (the autosave's rule).
  const shown: EventFieldErrors = creating && !tried ? serverErrors : { ...serverErrors, ...clientErrors };
  const blocked = !creating && !checked.ok ? Object.values(checked.errors)[0] ?? null : null;

  const write = useCallback(async (signal: AbortSignal) => {
    const r = await sendEvent(eventsApi(slug, `/${event!.id}`), 'PATCH', draft, signal);
    if (!r.ok) { setServerErrors(r.fieldErrors); throw new Error(r.error); }
    setServerErrors({});
    if (r.event) {
      const moved = !saved || saved.venueId !== r.event.venueId || saved.startsOn !== r.event.startsOn || saved.endsOn !== r.event.endsOn
        || JSON.stringify(saved.camp?.sessions ?? null) !== JSON.stringify(r.event.camp?.sessions ?? null);
      setSaved(r.event);
      if (moved) { setLetGo(r.letGo); setReloadKey(k => k + 1); setListingKey(k => k + 1); }
      onSaved?.(r.event);
    }
  }, [slug, event, draft, onSaved, saved]);
  const { saving, dirty, saveError, touch, settle, handleSave } = useRecordAutosave({
    enabled: !creating, loading: false, sig: JSON.stringify(draft), blocked, write, failText: W.say.failed,
  });

  const change = (patch: Partial<ClubEventDraft>) => {
    setDraft(d => ({ ...d, ...patch }));
    setServerErrors(s => {
      const next = { ...s };
      for (const k of Object.keys(patch)) delete next[k as EventField];
      return next;
    });
    setFormError(null);
    if (!creating) { touch(); setRefusedOnce(false); }
  };

  // Stage 7 (C2, C14): into a camp or clinic, the GST/HST starts on Exempt; back out, the event's own (or the new event's) class.
  const changeKind = (kind: string) => {
    if (isCampKind(kind) === isCampKind(draft.kind)) { change({ kind }); return; }
    const own = event && !isCampKind(event.kind) ? draftOf(event) : BLANK;
    change(isCampKind(kind)
      ? { kind, taxClass: event && isCampKind(event.kind) ? draftOf(event).taxClass : 'exempt', sessions: draft.sessions ?? [] }
      : { kind, taxClass: own.taxClass });
  };

  const askKind = (kind: string) => {
    if (event && isCampKind(event.kind) && isCampKind(draft.kind) && !isCampKind(kind) && (draft.sessions ?? []).length > 0) { setLeavingCamp(kind); return; }
    changeKind(kind);
  };

  /* The record: a refused save holds the window ONCE with the reason in its pill; leaving again leaves it unsaved (the
     autosave-close rule, as the venue window). */
  // `then` is where the window goes once what was typed has landed: closing, or on to Move this event (an edit made a moment ago is
  // saved first, never dropped by the page behind reloading).
  const leave = async (then: () => void = onClose) => {
    // A tick still saving lands first, so the page behind reads what was saved; one refused meanwhile holds the window.
    if (tickSaves.saving || listingSaves.saving) {
      const before = refusals.current;
      await Promise.all([lastSaves.current.ticks, lastSaves.current.listing]);
      if (refusals.current !== before) return;
    }
    if (creating || !dirty || refusedOnce) { settle(); tellTeams(); then(); return; }
    if (blocked || !(await handleSave())) { setRefusedOnce(true); return; }
    settle();
    tellTeams();
    then();
  };
  // Part 5 ruling 35: each team newly offered is told once, when the club finishes editing (never mid-edit: the window saves
  // as you go, so ticking "All" then narrowing would have told a team that isn't offered). The server tells only new teams.
  // No who-signs-up check here: the save that just landed may not be in this render's state yet, and the server tells only
  // when the event takes team lists (/review 2026-12-09).
  function tellTeams() {
    const e = saved ?? event;
    if (!creating && e) tellOfferedTeams(slug, e.id);
  }

  // Board Ready Stage 7: a camp or clinic's days and times are its sessions' (C3, C4).
  const camp = isCampKind(draft.kind);
  const campSessions = useMemo(() => (camp ? provedSessions(draft.sessions) : []), [camp, draft.sessions]);
  const span = campSpan(campSessions);
  const askOf = (s: readonly { days: string[]; startTime: string; endTime: string }[]) => s.map(x => ({ days: x.days, startTime: x.startTime, endTime: x.endTime }));
  // The section's ask: adding, the draft's place and days as typed; editing, the event as saved.
  const creatingAsk: FieldTimeAsk | null = camp
    ? (draft.venueId && span ? { venueId: draft.venueId, startsOn: span.first, endsOn: span.last, eventId: null, sessions: askOf(campSessions) } : null)
    : draft.venueId && isCalendarDate(draft.startsOn)
    ? { venueId: draft.venueId, startsOn: draft.startsOn, endsOn: draft.severalDays && isCalendarDate(draft.endsOn) && draft.endsOn > draft.startsOn ? draft.endsOn : draft.startsOn, eventId: null }
    : null;
  const editingAsk: FieldTimeAsk | null = saved?.venueId && !saved.cancelledAt
    ? { venueId: saved.venueId, startsOn: saved.startsOn, endsOn: saved.endsOn, eventId: saved.id, sessions: saved.camp?.sessions.length ? askOf(saved.camp.sessions) : null } : null;
  const ask = creating ? creatingAsk : editingAsk;
  // Who is on the venue's fields at the event's time (ruling 9 as ruled at A1): the form as typed, adding or editing, so it is
  // said before the save. A cancelled event books nothing.
  const lastDay = draft.severalDays && isCalendarDate(draft.endsOn) && draft.endsOn > draft.startsOn ? draft.endsOn : draft.startsOn;
  // (A camp's days are its sessions'; its field time section says who holds each slot.)
  const whosThere = useWhosThere(slug, !camp && draft.venueId && isCalendarDate(draft.startsOn) && (draft.allDay || draft.startTime) && !saved?.cancelledAt
    ? { venueId: draft.venueId, startsOn: draft.startsOn, endsOn: lastDay, allDay: draft.allDay, startTime: draft.startTime, endTime: draft.endTime, eventId: saved?.id ?? null }
    : null);
  const { read: fieldRead, failed: fieldFailed } = useFieldTime(slug, ask, reloadKey);
  const rows = useMemo(() => (fieldRead?.days ?? []).flatMap(d => d.rows), [fieldRead]);
  const mine = useMemo(() => new Set(rows.filter(r => r.state === 'mine').flatMap(r => r.slotIds)), [rows]);
  // Adding: a tick the new day or place no longer lists (or someone took meanwhile) is dropped, never sent.
  useEffect(() => {
    if (!creating) return;
    const open = new Set(rows.filter(r => r.state === 'open').flatMap(r => r.slotIds));
    setPicked(p => (([...p].every(id => open.has(id))) ? p : new Set([...p].filter(id => open.has(id)))));
  }, [creating, rows]);
  const ticked = useMemo(() => {
    if (creating) return picked;
    const now = new Set(mine);
    for (const [id, on] of wanted) { if (on) now.add(id); else now.delete(id); }
    return now;
  }, [creating, picked, mine, wanted]);
  // A read that lands with nothing left to save says what the event holds: it takes over from the pressed ticks.
  useEffect(() => {
    if (!tickSaves.saving) setWanted(new Map());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the read is what changes
  }, [fieldRead]);
  const takes = F.takes(rows.filter(r => r.state !== 'held' && r.slotIds.every(id => ticked.has(id))));

  const listingAsk = creating ? { day: camp ? span?.first ?? null : isCalendarDate(draft.startsOn) ? draft.startsOn : null } : saved ? { eventId: saved.id } : null;
  const { read: listingRead, failed: listingFailed, setRead: setListingRead } = useListingOptions(slug, listingAsk, listingKey);
  const listingOptions = listingRead?.options ?? null;
  // Adding: a row the new day no longer offers is dropped, never sent. Editing: the read is the stored listing.
  useEffect(() => {
    if (!listingRead) return;
    // A day being retyped reads no seasons: prune only against a real day's read (/review 2026-11-28).
    if (creating && !listingAsk?.day) return;
    if (creating) setListing(l => { const kept = listingWithin(l, listingRead.options); return JSON.stringify(kept) === JSON.stringify(l) ? l : kept; });
    // A read landing over a change still saving would undo it on screen; that save's own answer sets the rows.
    else if (!listingSaves.saving) setListing(listingRead.listing);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the read is what changes; its ask is read with it
  }, [creating, listingRead]);
  const listedLine = creating && listingOptions ? listingFootLine(listing, listingOptions) : null;
  // Part 3 (drawing tab 7): "Taking sign-ups, 120 spots" beside Add event while the tick is on.
  const signupLine = creating && !camp && draft.shownTo === 'everyone' && draft.signupsOn
    ? W.window.taking(/^\d+$/.test(draft.signupSpots) ? Number(draft.signupSpots) : null) : null;
  // Part 4 (drawing tab 2): the price, ONLY while paid events are open; its foot line ("Adult $40.00, Child $15.00") under it.
  const paidOn = paidEventsOpen();
  // Part 5 Session 2: who signs up; a team list is free for now (ruling 66), so the price is for Each family only.
  const who: EventWhoSignsUp = (EVENT_WHO_SIGNS_UP as readonly string[]).includes(draft.signupWho ?? '') ? draft.signupWho as EventWhoSignsUp : 'family';
  const staffEvent = draft.shownTo === 'staff';
  const teamsOn = draft.signupsOn && who !== 'family';
  // The price sits on any priced event families or teams sign up for (Session 3: a team list is billed at the same prices).
  // Also on a Club staff event teams sign up for: a price kept from before would otherwise bill a team where nobody can see it.
  const pricing = paidOn && (draft.shownTo === 'everyone' || staffEvent) && draft.signupsOn;
  // A camp's GST/HST reads the same setup (C14: a registered club only).
  const { setup: paidSetup, reload: reloadPaidSetup } = usePaidSetup(slug, saved?.id ?? null, pricing || (paidOn && camp));
  // Stage 7 (drawing tab 2): "2 sessions, 48 spots" beside Add event.
  // Session 4: the venue's province sets a taxable camp's rate; the choice is held once anyone has paid (C14).
  const campVenue = venues.find(v => v.id === draft.venueId) ?? null;
  const campGap = camp ? campNotReady(draft, paidSetup, campVenue) : null;
  const campLine = creating && camp && campSessions.length ? CW.window.foot(campSessions.length, campSessions.reduce((n, x) => n + x.spots, 0)) : null;
  const notReady = pricing ? paidNotReady(draft, paidSetup) : null;
  const priceLine = signupLine && pricing && draft.priceKind !== 'free'
    ? PW.window.footPrices(draftPrices(draft), draft.priceKind === 'one') || null : null;

  function changeListing(next: EventListing) {
    setListingError(null);
    if (creating) { setListing(next); return; }
    if (!saved) return;
    setListing(next);
    const turn = ++listingTurn.current;
    lastSaves.current.listing = listingSaves.run(async () => {
      const r = await sendListing(slug, saved.id, next);
      // Each save sends the whole listing, so only the newest one's answer counts.
      if (turn !== listingTurn.current) return;
      if (!r.ok) { refusals.current += 1; setListingError(r.error); setListingKey(k => k + 1); return; }
      setListing(r.listing);
      setListingRead({ options: r.options, listing: r.listing });
    }, W.say.failed);
  }

  function toggle(row: FieldRow, on: boolean) {
    setTickError(null);
    if (creating) {
      const next = new Set(picked);
      for (const id of row.slotIds) { if (on) next.add(id); else next.delete(id); }
      setPicked(next);
      return;
    }
    if (!saved) return;
    setLetGo(null);
    setWanted(w => { const next = new Map(w); for (const id of row.slotIds) next.set(id, on); return next; });
    lastSaves.current.ticks = tickSaves.run(async () => {
      // A change to what it holds now (the server applies it), never the whole set as this read last saw it.
      const r = await sendEvent(eventsApi(slug, `/${saved.id}/field-time`), 'PUT', on ? { take: row.slotIds } : { letGo: row.slotIds });
      if (!r.ok) {
        refusals.current += 1;
        setTickError(r.error);
        setWanted(w => { const next = new Map(w); for (const id of row.slotIds) next.delete(id); return next; });
      }
      setReloadKey(k => k + 1);
    }, F.saveFailed);
  }

  async function add() {
    if (busy) return;
    setTried(true);
    if (!checked.ok) {
      // /ux 2026-11-27: on a phone the field's line can be below the fold under the pinned button — the reason is said beside
      // the button (the foot's reason slot) and the first field to fix takes the keyboard.
      window.requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-kit-dialog] [aria-invalid="true"]')?.focus());
      return;
    }
    setBusy(true);
    const r = await sendEvent(eventsApi(slug), 'POST', { ...draft, slotIds: [...picked], listing });
    // A landed save keeps `busy` on: the host navigates with this window still open (KitDialog's rule), and a second press
    // in that gap must not make a second event (/review 2026-11-27).
    if (!r.ok) {
      setBusy(false);
      setServerErrors(r.fieldErrors);
      if (r.fieldErrors.fieldTime) { setTickError(r.fieldErrors.fieldTime); setReloadKey(k => k + 1); }
      else if (Object.keys(r.fieldErrors).length === 0) setFormError(r.error);
      return;
    }
    if (r.event) {
      if (teamsSignUp(r.event.signup)) tellOfferedTeams(slug, r.event.id);
      onAdded?.(r.event);
    }
  }

  // Back to the Where field once its list or the raised Add venue window is gone (the option it was opened from unmounted).
  const refocusWhere = () => window.requestAnimationFrame(() => document.getElementById('ev-where')?.focus());
  const err = (f: EventField) => shown[f];
  const errLine = (f: EventField) => (err(f) ? <p className={css.fieldError} id={`ev-${f}-err`} role="alert">{err(f)}</p> : null);
  const aria = (f: EventField) => (err(f) ? { 'aria-invalid': true as const, 'aria-describedby': `ev-${f}-err` } : {});
  const typed = JSON.stringify(draft) !== JSON.stringify(BLANK);
  const several = draft.severalDays;
  const current = event?.venueId ? { id: event.venueId, name: event.location } : null;
  // A cancelled event that still has sign-ups with money standing is locked too (the database holds its day and venue); it has no Move door.
  const locked = !creating && standing > 0 && !!saved;

  /* Once anyone is paid or held (ruling 1): When and Where as plain values, the notice with its door, and the end time alone. */
  const lockedWhen = locked && saved ? (
    <>
      <Callout role="note" action={onMove && !saved.cancelledAt ? <button type="button" className="btn btn-outline" onClick={() => void leave(onMove)}>{MV.door}</button> : undefined}>
        {saved.cancelledAt ? MV.locked.cancelledNotice(standing) : MV.locked.notice(standing)}
      </Callout>
      <dl className={css.facts}>
        <dt>{W.page.when}</dt>
        <dd>{eventDayLine(saved)}{!saved.allDay && saved.startTime && <span className={css.factSub}>{formatTime(saved.startTime)}</span>}</dd>
        <dt>{W.page.where}</dt>
        <dd><VenueName venueId={saved.venueId} name={saved.location} day={saved.startsOn} stopPropagation={false} />{saved.locationAddress && <span className={css.factSub}>{saved.locationAddress}</span>}</dd>
      </dl>
      {!saved.allDay && (
        <div className={ck.field}>
          <label className={ck.label} htmlFor="ev-end">{`${W.window.time} ${W.window.to}`}</label>
          <TimeInput id="ev-end" className={ck.input} value={draft.endTime} {...aria('endTime')}
            min={endMinFor(draft.startTime) || undefined} onChange={v => change({ endTime: v })} />
          <p className={ck.hint}>{MV.locked.endHint}</p>
          {errLine('endTime')}
        </div>
      )}
      {/* The guard's refusal (ES051), should another tab have changed them meanwhile. */}
      {errLine('startsOn')}
      {errLine('venueId')}
    </>
  ) : null;

  const fields = (
    // data-hold-scroll: the window's scroll stays where it is when a pick opens fields below it (KitDialog.module.css).
    <div className={css.form} data-hold-scroll>
      <div className={css.twoCol}>
        <div className={ck.field}>
          <label className={ck.label} htmlFor="ev-name">{W.window.name} <span className={ck.required} aria-hidden>*</span></label>
          <input id="ev-name" className={ck.input} maxLength={EVENT_NAME_MAX} value={draft.name} required
            aria-describedby={err('name') ? 'ev-name-hint ev-name-err' : 'ev-name-hint'} aria-invalid={err('name') ? true : undefined}
            onChange={e => change({ name: e.target.value })} />
          {/* Part 3 ruling 4 (/legal): the name is public — its page, its card, the sitemap and its address. */}
          <p className={ck.hint} id="ev-name-hint">{W.window.nameHint}</p>
          {errLine('name')}
        </div>
        <div className={ck.field}>
          <label className={ck.label} htmlFor="ev-kind">{W.window.kind} <span className={ck.required} aria-hidden>*</span></label>
          <select id="ev-kind" className={ck.select} value={draft.kind} {...aria('kind')} onChange={e => askKind(e.target.value)}>
            {/* A stored kind Part 1 doesn't offer keeps its place in the list (ask 6: each joins with its own part). */}
            {event && !(offeredEventKinds() as readonly string[]).includes(event.kind) && <option value={event.kind}>{W.kinds[event.kind]}</option>}
            {offeredEventKinds().map(k => <option key={k} value={k}>{W.kinds[k]}</option>)}
          </select>
          {errLine('kind')}
        </div>
      </div>

      {lockedWhen}
      {!locked && camp && (
        <CampSessionsField kind={draft.kind as 'camp' | 'clinic'} campName={draft.name.trim()} draft={draft} errLine={errLine}
          onChange={sessions => change({ sessions })} />
      )}
      {!locked && (<>
      {!camp && (<>
      <div className={css.twoCol}>
        <div className={ck.field}>
          <label className={ck.label} htmlFor="ev-day">{several ? W.window.firstDay : W.window.day} <span className={ck.required} aria-hidden>*</span></label>
          <DateInput id="ev-day" className={ck.input} value={draft.startsOn} {...aria('startsOn')}
            onChange={v => change({ startsOn: v, ...(several && draft.endsOn && v && draft.endsOn <= v ? { endsOn: '' } : {}) })} />
          {errLine('startsOn')}
          <label className={css.tick}>
            <input type="checkbox" checked={several} onChange={e => change({ severalDays: e.target.checked, ...(e.target.checked && !(draft.endsOn > draft.startsOn) ? { endsOn: '' } : {}) })} />
            {W.window.severalDays}
          </label>
        </div>
        {several ? (
          <div className={ck.field}>
            <label className={ck.label} htmlFor="ev-last">{W.window.lastDay} <span className={ck.required} aria-hidden>*</span></label>
            <DateInput id="ev-last" className={ck.input} value={draft.endsOn} rangeStart={draft.startsOn || undefined}
              min={draft.startsOn ? addCalendarDays(draft.startsOn, 1) : undefined} {...aria('endsOn')}
              onChange={v => change({ endsOn: v })} />
            {errLine('endsOn')}
          </div>
        ) : timeField()}
      </div>
      {several && <div className={css.twoCol}>{timeField()}</div>}
      </>)}

      <div className={ck.field}>
        <label className={ck.label} htmlFor="ev-where">{W.window.where} <span className={ck.required} aria-hidden>*</span></label>
        <VenuePicker id="ev-where" venues={venues} value={draft.venueId} current={current} invalid={!!err('venueId')}
          describedBy={err('venueId') ? 'ev-venueId-err' : undefined}
          onChange={venueId => change({ venueId })} onAddVenue={() => setAddingVenue(true)} />
        <p className={camp ? ck.hint : `${ck.hint} ${css.deskOnly}`}>{camp ? CW.venueHint : W.window.whereHint}</p>
        {errLine('venueId')}
      </div>
      </>)}

      <WhosThereLines lines={whosThere} />

      <FieldTimeBlock read={fieldRead} failed={fieldFailed} picked={ticked} notice={creating ? null : letGo}
        error={tickError} onToggle={toggle} />

      {camp && <CampWhoFields draft={draft} change={change} errText={f => shown[f]} />}

      <fieldset className={css.choices}>
        <legend className={css.sectionHead}>{W.window.shownTo}</legend>
        {EVENT_SHOWN_TO.map(s => (
          <label key={s} className={`${css.choiceRow}${draft.shownTo === s ? ` ${css.choiceRowPicked}` : ''}`}>
            <input type="radio" name="ev-shown-to" checked={draft.shownTo === s} {...aria('shownTo')} onChange={() => change(s === 'staff' && who !== 'team'
              // Part 5 ruling 52: a Club staff event takes team lists only ("Families and teams" becomes Each team; a family
              // sign-up closes, as the database does).
              ? { shownTo: s, signupWho: 'team', signupsOn: draft.signupsOn && who === 'both' }
              : { shownTo: s })} />
            <span>
              <span className={css.choiceName}>{W.shownTo[s]}</span>
              <span className={ck.hint}>{W.shownToHint[s]}</span>
            </span>
          </label>
        ))}
        {errLine('shownTo')}
      </fieldset>

      {/* Part 3 ruling 5 (drawing tab 7): the free sign-up, after Shown to. Part 5 (drawing tab 2, ruling 52): a Club staff event
          takes team lists too, so the section shows for both; on Club staff only Each team is offered. */}
      {/* Stage 7: a camp's own Sign-up block (Session 3, drawing tab 2), then its Paying and GST/HST (Session 2). */}
      {camp && (<>
        <CampSignupFields draft={draft} change={change} errLine={errLine} aria={aria} />
        <CampPayingFields slug={slug} draft={draft} setup={paidSetup} change={change} onPolicySaved={reloadPaidSetup} errLine={errLine} aria={aria} />
        <CampTaxField kind={draft.kind as 'camp' | 'clinic'} draft={draft} setup={paidSetup} venue={campVenue} locked={taxLocked} change={change} errLine={errLine} />
        {campGap && !creating && <p className={ck.hint} role="status">{campGap}</p>}
      </>)}
      {!camp && (draft.shownTo === 'everyone' || staffEvent) && (
        <fieldset className={`${css.choices} ${css.signupBlock}`}>
          <legend className={css.sectionHead}>{W.window.signupSection}</legend>
          <label className={`${css.tick} ${css.tickWithHint}`}>
            <input type="checkbox" checked={draft.signupsOn} onChange={e => {
              const kept = event ? draftOf(event) : BLANK;
              // Unticked, every hidden field goes back to what is stored (the price too), so a hidden field never holds a save.
              change(e.target.checked ? { signupsOn: true, ...(staffEvent ? { signupWho: 'team' } : {}) } : {
                signupsOn: false, signupSpots: kept.signupSpots, signupClosesOn: kept.signupClosesOn,
                priceKind: kept.priceKind, price: kept.price, priceAdult: kept.priceAdult, priceChild: kept.priceChild,
                taxClass: kept.taxClass, holdDays: kept.holdDays, holdManual: kept.holdManual, howToPay: kept.howToPay,
              });
            }} />
            <span>
              <span className={css.choiceName}>{T.window.tick}</span>
              <span className={ck.hint}>{who === 'family' ? (paidOn ? PW.window.signupTickHint : W.window.signupTickHint) : T.window.tickHint[who]}</span>
            </span>
          </label>
          {draft.signupsOn && (
            <>
              {/* Part 5 (drawing tab 2, rulings 34 and 52): Who signs up. */}
              <div className={css.choices} role="radiogroup" aria-labelledby="ev-who-label">
                <span className={css.sectionHead} id="ev-who-label">{T.window.who}</span>
                {EVENT_WHO_SIGNS_UP.map(w => {
                  // Families sign up on an Everyone event only. A priced event takes team lists too (Session 3: the team is billed).
                  const off = staffEvent && w !== 'team';
                  return (
                    <label key={w} className={`${css.choiceRow}${who === w ? ` ${css.choiceRowPicked}` : ''}`}>
                      <input type="radio" name="ev-who" checked={who === w} disabled={off} {...aria('signupWho')}
                        onChange={() => change({ signupWho: w })} />
                      <span>
                        <span className={css.choiceName}>{T.window.whoLabel[w]}</span>
                        <span className={ck.hint}>{T.window.whoHint[w]}</span>
                      </span>
                    </label>
                  );
                })}
                {staffEvent && <p className={ck.hint}>{T.window.staffOnlyTeams}</p>}
                {errLine('signupWho')}
              </div>
              <div className={css.twoCol}>
                <div className={ck.field}>
                  <label className={ck.label} htmlFor="ev-spots">{W.window.spots}</label>
                  <input id="ev-spots" className={ck.input} inputMode="numeric" value={draft.signupSpots}
                    aria-describedby={err('signupSpots') ? 'ev-spots-hint ev-signupSpots-err' : 'ev-spots-hint'} aria-invalid={err('signupSpots') ? true : undefined}
                    onChange={e => change({ signupSpots: e.target.value.replace(/[^\d]/g, '') })} />
                  <p className={ck.hint} id="ev-spots-hint">{W.window.spotsHint}</p>
                  {errLine('signupSpots')}
                </div>
                <div className={ck.field}>
                  <label className={ck.label} htmlFor="ev-closes">{W.window.closesOn}</label>
                  <DateInput id="ev-closes" className={ck.input} value={draft.signupClosesOn} max={draft.startsOn || undefined}
                    {...aria('signupClosesOn')} onChange={v => change({ signupClosesOn: v })} />
                  <p className={ck.hint}>{W.window.closesOnHint}</p>
                  {errLine('signupClosesOn')}
                </div>
              </div>
              {/* Part 5 part 2a (drawing S3P2 tab 4; asks 72, 73): the day a team's bill is due, only while teams sign up for a
                  priced event. Blank is the Sign up by day (or the event's day with none); never after it. */}
              {pricing && teamsOn && draft.priceKind !== 'free' && (
                <div className={css.twoCol}>
                  <div className={ck.field}>
                    <label className={ck.label} htmlFor="ev-teams-pay-by">{PW.window.teamsPayBy}</label>
                    <DateInput id="ev-teams-pay-by" className={ck.input} value={draft.teamsPayBy ?? ''}
                      max={draft.signupClosesOn || draft.startsOn || undefined}
                      placeholder={draft.signupClosesOn ? PW.window.teamsPayByBlank : PW.window.teamsPayByBlankEvent}
                      {...aria('teamsPayBy')} onChange={v => change({ teamsPayBy: v })} />
                    <p className={ck.hint}>{PW.window.teamsPayByHint}</p>
                    {errLine('teamsPayBy')}
                  </div>
                </div>
              )}
              {pricing && (
                <PriceBlock slug={slug} draft={draft} saved={saved?.paid ?? null} setup={paidSetup} onChange={change}
                  errLine={errLine} aria={aria} onPolicySaved={reloadPaidSetup} />
              )}
              {notReady && <p className={ck.hint} role="status">{notReady}</p>}
              {who !== 'team' && <p className={ck.hint}>{W.window.signupHint}</p>}
            </>
          )}
        </fieldset>
      )}

      <ListingBlock options={listingOptions} listing={listing} failed={listingFailed} error={listingError}
        onChange={changeListing} />
      {/* Part 5 (drawing tab 2, ruling 51): the rep teams listed here ARE the teams it is offered to. */}
      {teamsOn && <p className={ck.hint}>{T.window.listingHint}</p>}
      {teamsOn && listing.seasons.length > 0 && <p className={ck.hint}>{T.window.seasonsNotOffered}</p>}

      <div className={ck.field}>
        <label className={ck.label} htmlFor="ev-about">{W.window.about}</label>
        <textarea id="ev-about" className={ck.textarea} rows={3} maxLength={EVENT_ABOUT_MAX} value={draft.about}
          aria-describedby="ev-about-hint" onChange={e => change({ about: e.target.value })} />
        <p className={ck.hint} id="ev-about-hint">{W.window.aboutHint}</p>
        {errLine('about')}
      </div>
      {formError && <p className={css.fieldError} role="alert">{formError}</p>}
      {/* The foot's reason slot: the first thing to fix, seen at any scroll once Add event was pressed. */}
      <FormError>{creating && tried && !checked.ok ? Object.values(checked.errors)[0] : null}</FormError>
    </div>
  );

  function timeField() {
    return (
      <div className={ck.field}>
        <span className={ck.label} id="ev-time-label">
          {several ? W.window.timeEachDay : W.window.time} <span className={ck.required} aria-hidden>*</span>
        </span>
        {!draft.allDay && (
          <div className={css.timeRow} role="group" aria-labelledby="ev-time-label">
            <TimeInput className={ck.input} value={draft.startTime} placeholder={W.window.timePlaceholder} aria-label={W.window.time}
              {...aria('startTime')}
              onChange={v => change({ startTime: v, endTime: endFollowingStart(draft.startTime, v, draft.endTime) })} />
            <span className={css.timeTo}>{W.window.to}</span>
            <TimeInput className={ck.input} value={draft.endTime} aria-label={`${W.window.time} ${W.window.to}`} {...aria('endTime')}
              min={endMinFor(draft.startTime) || undefined}
              onChange={v => change({ endTime: v })} />
          </div>
        )}
        {errLine('startTime')}
        {errLine('endTime')}
        <label className={css.tick}>
          <input type="checkbox" checked={draft.allDay}
            onChange={e => change({ allDay: e.target.checked, ...(e.target.checked ? { startTime: '', endTime: '' } : {}) })} />
          {W.allDay}
        </label>
      </div>
    );
  }

  return (
    <>
      <KitDialog kind="form" size="medium" busy={busy}
        title={creating ? W.window.addTitle : event!.name}
        ariaLabel={creating ? W.window.addTitle : event!.name}
        eyebrow={creating ? undefined : W.window.eyebrow}
        record={!creating}
        dirty={creating && typed}
        onClose={() => void leave()}
        edit={creating ? undefined : { editing: true, label: W.window.doneEditing, disabled: saving, onToggle: () => void leave() }}
        status={creating ? undefined : <SavePill inline saving={saving} dirty={dirty} error={saveError || null} held={blocked} onRetry={() => void handleSave()} />}
        footerStart={creating && (takes || listedLine || signupLine || campLine || campGap) ? (
          // Up to two quiet lines, each saying one thing, never joined (ruling 13): what it takes, then where it is listed;
          // the sign-up's line (Part 3, drawing tab 7) only while there is room for it.
          <span className={css.footLines}>
            {takes && <span className={css.footLine}>{takes}</span>}
            {listedLine && <span className={css.footLine}>{listedLine}</span>}
            {campGap && <span className={css.footLine}>{campGap}</span>}
            {campLine && !campGap && !(takes && listedLine) && <span className={css.footLine}>{campLine}</span>}
            {signupLine && !notReady && !(takes && listedLine) && <span className={css.footLine}>{signupLine}</span>}
            {priceLine && !takes && !listedLine && <span className={css.footLine}>{priceLine}</span>}
          </span>
        ) : undefined}
        footer={creating ? (
          <>
            <DialogCancel>{W.window.cancel}</DialogCancel>
            <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void add()}>{W.window.addGo}</button>
          </>
        ) : undefined}>
        {fields}
      </KitDialog>
      {leavingCamp && (
        <KitDialog kind="question" raised title={CW.leave.title(leavingCamp)} onClose={() => setLeavingCamp(null)}
          footer={(
            <>
              <DialogCancel>{CW.leave.keep(draft.kind)}</DialogCancel>
              <button type="button" className="btn btn-danger" onClick={() => { changeKind(leavingCamp); setLeavingCamp(null); }}>{CW.leave.go}</button>
            </>
          )}>
          <p>{CW.leave.body((draft.sessions ?? []).length)}</p>
        </KitDialog>
      )}
      {addingVenue && (
        // org-slug-ok: the window joins `q` ("orgSlug=…") onto `endpoint`.
        <AddVenueWindow<EventVenue> q={eventsQuery(slug)} endpoint="/api/admin/events/venues" raised
          onClose={() => { setAddingVenue(false); refocusWhere(); }}
          onAdded={v => { onVenueAdded(v); change({ venueId: v.id }); setAddingVenue(false); refocusWhere(); }} />
      )}
    </>
  );
}
