'use client';
import { useMemo, useState, type ReactNode } from 'react';
import DateInput from '@/components/shared/DateInput';
import TimeInput from '@/components/shared/TimeInput';
import { endFollowingStart } from '@/lib/date-field';
import { AlertTriangle, Clock, Undo2, X } from 'lucide-react';
import { EVENT_COLORS } from '@/components/coaches/eventTypeMark';
import UnsavedChangesGuard from '@/components/coaches/UnsavedChangesGuard';
import { useConfirm } from '@/components/coaches/ConfirmProvider';
import QuestionShell, { QuestionCancel, QuestionReason } from '@/components/coaches/QuestionShell';
import ArrivalSelect from '@/components/coaches/ArrivalSelect';
import PlaceSheet from '@/components/coaches/PlaceSheet';
import ManagePlacesSheet from '@/components/coaches/ManagePlacesSheet';
import WhereField, { WhereLine } from '@/components/venue/WhereField';
import { useClashCheck, readCoachCheck, countFindings, type CoachCheck } from '@/components/venue/useClashCheck';
import OpponentCombobox from '@/components/coaches/OpponentCombobox';
import CoachFormDisclosure from '@/components/coaches/CoachFormDisclosure';
import TagSearchCombobox, { GAME_TAG_MANAGE } from '@/components/coaches/TagSearchCombobox';
import { snapshotEqual } from '@/components/coaches/useDiscardGuard';
import SublinedChoice from './SublinedChoice';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import { formatTimeRange, joinWithAnd, pluralize } from '@/lib/utils';
import { groupDoor, seriesDateGroups, SERIES_LIST_WORDS as LW } from '@/lib/series-date-groups';
import { fieldNounFor } from '@/lib/sports';
import { pickPlace, pickedVenueKinds, whereBody, whereOf, type WhereValue } from '@/lib/where-field';
import { clashLine, seriesDateMark, seriesSummary, NOT_CHECKED_LINE } from '@/lib/venue-clash-words';
import { clashSaysIt, clubTimeDateMark, clubTimeLine, clubTimeSeriesLine, ownTimeInputs } from '@/lib/club-time-words';
import { refusesSave } from '@/lib/club-time';
import { CLUB_TIME_WORDS } from '@/lib/club-time-coach-words';
import { toClubKind, type ClubTimeKind } from '@/lib/club-time-event';
import own from './ClubSlot.module.css';
import TellFamiliesTick from './TellFamiliesTick';
import { realChange } from '@/lib/coach-event-real-change';
import { ClubTimeLine } from '@/components/venue/ClubTimeLine';
import AskForTeamTime from '@/components/coaches/AskForTeamTime';
import type { SeriesScope } from '@/lib/coach-series-scope';
import { sessionTitle } from '@/lib/development-session-view';
import { isValidResourceUrl, MAX_EVENT_RESOURCES } from '@/lib/rep-event-resources';
import type { ClubPickerSpelling } from '@/lib/coach-opponent-picker';
import type { OpponentBookEntry } from '@/lib/coach-opponents';
import { arrivalAfterStartChange, arrivalClockFor } from '@/lib/coach-arrival';
import { isMirroredEvent } from '@/lib/coach-tournament-games';
import { SCHEDULE_COACH_WORDS } from '@/lib/club-schedule-words';
import { addHoursToWallClock, utcToZonedInputs, wallClockStringToUtc } from '@/lib/timezone';
import {
  EVENT_LABELS, EVENT_NAME_PREFIX, HOME_AWAY_CHOICES,
  needsOpponent, needsRecurrence, deriveGameName, isAutoShapedName, eventWord,
} from '@/lib/coach-schedule-vocab';
import { generateWeeklyOccurrences, type RecurrenceOccurrenceInput } from '@/lib/coach-recurrence';
import { DAYS_OF_WEEK, dayStr, errorMessage, fmtDate, fmtTime, shortDate } from '@/lib/coach-schedule-view';
import type { ClubVenueOption, RepEventResource, RepEventType, RepTeamEvent, RepTeamPlace, RepTeamTag } from '@/lib/types';
import { eventFieldName, type EventPart } from '@/lib/field-parts';

/**
 * THE SCHEDULE'S ADD / EDIT FORM — the QuestionShell form every "Add Event" door and every sheet's
 * "Edit details" opens. Moved out of the schedule page, unchanged, by the Schedule deep dive's split
 * (stage 1 · S6, owner ruling 2026-09-25 — "split first, a pure move"). It owns its own typing, its
 * Save and its discard question; the page opens it with a seeded form (`seedAddForm` /
 * `seedEditForm`) and hears back when it closes, so the page can return the coach to the game the
 * form was opened from.
 */

/** Add hours to a `datetime-local` string ("YYYY-MM-DDThh:mm"), returning the same format. */
export function addHoursLocal(dtLocal: string, hours: number): string {
  return addHoursToWallClock(dtLocal, hours);
}

/** Default start time for a brand-new event: the viewed day at 6:00 PM (round, :00 minutes). */
export const DEFAULT_EVENT_HOUR = '18:00';

/**
 * A one-off event asks the date ONCE — Date · Start time · End time — the same shape the repeating
 * branch always had (owner ruling 2026-09-21, the event-form consistency pass). `startsAt` /
 * `endsAt` stay canonical: the save, the guards, the tournament prefill and the mirrored facts all
 * read them unchanged. The three visible pieces are the form's EXISTING `startDate` / `startTime`
 * / `endTime` (the repeat branch's own), seeded from the datetimes here wherever the form is built,
 * and recomposed by `setWhen` on every edit — so a native input's clear button empties one piece
 * and Save greys, without the other pieces vanishing from the screen.
 * ⚠ Known limit, accepted: an end on the NEXT day (23:00–01:00) is recomposed same-day when edited.
 * Youth-team events do not cross midnight; the repeat branch already assumed same-day.
 */
function withWhenPieces(f: EventForm): EventForm {
  return { ...f, startDate: f.startsAt.slice(0, 10), startTime: f.startsAt.slice(11, 16), endTime: f.endsAt.slice(11, 16) };
}
function composeWhen(f: EventForm): EventForm {
  return {
    ...f,
    startsAt: f.startDate && f.startTime ? `${f.startDate}T${f.startTime}` : '',
    endsAt: f.startDate && f.endTime ? `${f.startDate}T${f.endTime}` : '',
  };
}

export interface EventForm {
  eventType: RepEventType;
  name: string;
  description: string;
  startsAt: string;
  endsAt: string;
  location: string;
  locationAddress: string;
  /** The place the location was picked from (mig 307); null for free text. */
  placeId: string | null;
  /** The club's venue and facility (mig 319, Club Tier Stage 6a); never set with placeId. */
  orgVenueId: string | null;
  orgVenueFacilityId: string | null;
  arrivalTime: string;
  fieldNumber: string;
  uniform: string;
  resources: RepEventResource[];
  opponent: string;
  homeAway: string;
  /** "This is a scrimmage" — a Game only; cleared when the kind changes away from Game. */
  isScrimmage: boolean;
  tagIds: string[];
  parentEventId: string;
  isRecurring: boolean;
  dayOfWeek: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
}

const BLANK_FORM: EventForm = {
  eventType: 'practice',
  name: '',
  description: '',
  startsAt: '',
  endsAt: '',
  location: '',
  locationAddress: '',
  placeId: null,
  orgVenueId: null,
  orgVenueFacilityId: null,
  arrivalTime: '',
  fieldNumber: '',
  uniform: '',
  resources: [],
  opponent: '',
  homeAway: '',
  isScrimmage: false,
  tagIds: [],
  parentEventId: '',
  isRecurring: false,
  dayOfWeek: '1',
  startDate: '',
  endDate: '',
  startTime: '',
  endTime: '',
};

// Per-type placeholder hints for the resource-link rows.
function resourceHint(type: RepEventType): { label: string; url: string } {
  switch (type) {
    case 'external_tournament': return { label: 'e.g. Tournament rules', url: 'https://… rules or schedule' };
    case 'practice':            return { label: 'e.g. Drill video', url: 'https://youtube.com/…' };
    case 'team_event':          return { label: 'e.g. Event flyer', url: 'https://…' };
    default:                    return needsOpponent(type)
      ? { label: 'e.g. Field map', url: 'https://maps.google.com/…' }
      : { label: 'e.g. Rules', url: 'https://…' };
  }
}

/** Form inputs → the wall-clock string the API takes. The server resolves it to a real instant in
 *  the ORG'S zone (C0), so the client never has to know the offset. */
function isoFromInputs(date: string, time: string) {
  return `${date}T${time}`;
}

/**
 * A stored instant → a `datetime-local` input value, IN THE ORG'S ZONE.
 *
 * The exact inverse of the write path, and that pairing is what makes the round trip stable: open
 * an event, change nothing, save, and the time is identical. Before C0 this converted to the
 * DEVICE'S zone while the write treated the same string as the org's — so every re-save shifted
 * the event by another offset, compounding each time.
 */
function toLocalInput(iso: string | null | undefined): string {
  const { date, time } = utcToZonedInputs(iso);
  return date ? `${date}T${time}` : '';
}

function eventToForm(e: RepTeamEvent): EventForm {
  return {
    ...BLANK_FORM,
    eventType: e.eventType,
    name: e.name ?? '',
    description: e.description ?? '',
    startsAt: toLocalInput(e.startsAt),
    endsAt: toLocalInput(e.endsAt),
    location: e.location ?? '',
    locationAddress: e.locationAddress ?? '',
    placeId: e.placeId ?? null,
    orgVenueId: e.orgVenueId ?? null,
    orgVenueFacilityId: e.orgVenueFacilityId ?? null,
    arrivalTime: e.arrivalTime ?? '',
    fieldNumber: e.fieldNumber ?? '',
    uniform: e.uniform ?? '',
    resources: (e.resources ?? []).map(r => ({ ...r })),
    opponent: e.opponent ?? '',
    homeAway: e.homeAway ?? '',
    isScrimmage: e.isScrimmage,
    parentEventId: e.parentEventId ?? '',
    isRecurring: false, // edit a single occurrence's details; recurrence isn't re-editable here
  };
}

/** What this window asks of its host beside the events themselves. */
export interface ScheduleFormData {
  places: RepTeamPlace[];
  clubVenues: { inClub: boolean; venues: ClubVenueOption[] };
  usualFacilityByVenue: Record<string, string>;
  tags: RepTeamTag[];
  arrivalDefaults: { game: number | null; practice: number | null };
}

/**
 * That, read out of the team's events answer: the one place both hosts take it from (the Schedule, and Practice plans'
 * "Add a practice"). `{}` is a host that has loaded nothing yet.
 */
export function scheduleFormData(answer: {
  places?: unknown;
  clubVenues?: { inClub?: boolean; venues?: ClubVenueOption[] } | null;
  usualFacilityByVenue?: Record<string, string> | null;
  tags?: RepTeamTag[] | null;
  arrivalDefaults?: { game?: number | null; practice?: number | null } | null;
}): ScheduleFormData {
  return {
    places: Array.isArray(answer.places) ? answer.places : [],
    clubVenues: answer.clubVenues?.inClub ? { inClub: true, venues: answer.clubVenues.venues ?? [] } : { inClub: false, venues: [] },
    usualFacilityByVenue: answer.usualFacilityByVenue ?? {},
    tags: answer.tags ?? [],
    arrivalDefaults: { game: answer.arrivalDefaults?.game ?? null, practice: answer.arrivalDefaults?.practice ?? null },
  };
}

/**
 * The Add form for a kind, seeded. Pre-seeds a sensible start (the viewed day at 6:00 PM, :00
 * minutes) and a 2-hour end, so the native time picker never defaults to the current minute and
 * "Ends" starts populated. Games default to "Home" so the printout "@/vs" and the win/loss side are
 * never left blank. `overrides` (e.g. a tournament game-slot's parent + name) are folded into the
 * seed, so a pre-seeded form doesn't read as "unsaved" before the coach touches anything.
 */
export function seedAddForm(
  type: RepEventType,
  { cursorDate, arrivalDefaults, overrides }: {
    cursorDate: string;
    arrivalDefaults: { game: number | null; practice: number | null };
    overrides?: Partial<EventForm>;
  },
): EventForm {
  const defaultStart = `${cursorDate}T${DEFAULT_EVENT_HOUR}`;
  const seeded = withWhenPieces({
    ...BLANK_FORM,
    eventType: type,
    homeAway: needsOpponent(type) ? 'home' : '',
    startsAt: defaultStart,
    endsAt: addHoursLocal(defaultStart, 2),
    ...overrides,
  });
  // The team's arrival habit (mig 307, D2): a new game or practice STARTS at the team default,
  // measured from the seeded start. The event's own arrivalTime is the record from here on —
  // changing the default later moves nothing already on the calendar.
  const lead = needsOpponent(type) ? arrivalDefaults.game : type === 'practice' ? arrivalDefaults.practice : null;
  return seeded.arrivalTime || !lead
    ? seeded
    : { ...seeded, arrivalTime: arrivalClockFor(seeded.startTime, lead) ?? '' };
}

/** The Edit form for an event, seeded from what it holds. */
export function seedEditForm(event: RepTeamEvent, tagIds: string[]): EventForm {
  const f = { ...eventToForm(event), tagIds };
  // A name the PRODUCT wrote ("vs Brampton Gold", or a pre-306 "Scrimmage vs …") opens as the
  // blank-with-placeholder it was born as, so changing the opponent or the side re-derives it on
  // save (D2). A name the coach typed is loaded as typed and never touched. Not on a mirrored
  // game — the organizer owns that name and the form never sends it.
  if (!isMirroredEvent(event) && isAutoShapedName(event.name, event.eventType, event.opponent, event.homeAway)) f.name = '';
  // A practice needs an end (stage 1, D9). A practice from before that rule opens with its end
  // pre-filled two hours on — the same seed the Add form gives — so a coach changing the
  // location is not held at a greyed Save for a field they never touched; the seed is on
  // screen, editable, and part of what they save (/review, 2026-09-14).
  if (event.eventType === 'practice' && !f.endsAt && f.startsAt) f.endsAt = addHoursLocal(f.startsAt, 2);
  return withWhenPieces(f);
}

/**
 * THE PENCIL ON THE CLUB'S TIME (Scheduling simplicity pass Session B, hub tab 5 "the pencil, as ruled"): what the form
 * needs to say who it tells, what else is on the time, and what ends with a change to a game.
 */
export type ClubTimeEditing = EventPart & {
  teamName: string;
  /** The other teams given the same time (ruling 10: a shared time can still become a game, with a warning). */
  sharedWith: string[];
  /** Connected families a change reaches; null when the team's schedule is closed to them. */
  reached: number | null;
  wasKind: ClubTimeKind;
  wasOpponent: string | null;
  /** Ruling 13: a saved score keeps it a game. */
  hasScore: boolean;
  /** Ruling 16: a date already past changes without telling anyone. */
  past: boolean;
  /** B5: what waits on the practice and ends when it becomes a game. */
  waiting: { offered: boolean; give: boolean; asked: boolean; handBack: boolean };
};

/** What the page opens the form with. `editing` is null on an Add. */
export interface ScheduleFormInit {
  form: EventForm;
  editing: {
    eventId: string;
    /** Batch 4: an organizer-owned mirrored tournament game — the restricted form. */
    mirrored: boolean;
    /**
     * The CLUB'S practice (Club Tier 11a, specimen 11): the restricted form too — its time, place, name and status are the
     * club's (`CLUB_OWNED_API_FIELDS`; the PATCH refuses them with `409 club_slot`), so they read as context and only the
     * coach's own fields are sent: arrival, notes, links. Null on any other event.
     */
    club?: ClubTimeEditing | null;
    /**
     * Which dates of a repeating event the edit reaches — chosen at the pencil, BEFORE the form opens (owner ruling
     * 2026-10-09). 'one' on a one-off. It replaced the "Apply your changes to:" chooser Save used to open, which came
     * after the coach had edited a form that checked one date for clashes and offered a Date box a series edit ignores.
     */
    scope: SeriesScope;
    /** The days (YYYY-MM-DD, in order) a This & future / All edit changes; empty for 'one'. */
    scopeDates: string[];
    /** 4b: the team's connected families, for the pencil's foot on its OWN event (null = closed to them; undefined = unread). */
    reached?: number | null;
  } | null;
}

export default function ScheduleEventForm({
  orgSlug, teamId, sport, init, events, places, clubVenues, usualFacilityByVenue, teamTags, onTagCreated,
  bookEntries, clubSpellings, loadBook, refresh, onCancel, onCreated, onUpdated,
}: {
  orgSlug: string;
  teamId: string;
  /** The team's sport id — the facility's word (Diamond, Court, Field). */
  sport: string;
  init: ScheduleFormInit;
  events: RepTeamEvent[];
  places: RepTeamPlace[];
  /** The club's venues (Club Tier Stage 6a, Ask 1): read-only, above the team's places — only in a club with a library. */
  clubVenues: { inClub: boolean; venues: ClubVenueOption[] };
  /** The facility this team used last at each club venue (the dropdown's opening pick). */
  usualFacilityByVenue: Record<string, string>;
  teamTags: RepTeamTag[];
  onTagCreated: (tag: RepTeamTag) => void;
  bookEntries: OpponentBookEntry[];
  clubSpellings: ClubPickerSpelling[];
  loadBook: () => void;
  /** The page's refetch — resolves with the refreshed events. */
  refresh: () => Promise<RepTeamEvent[] | undefined>;
  /** Cancel, Escape or Back on an untouched (or discarded) form. */
  onCancel: () => void;
  /** An Add saved. */
  onCreated: () => Promise<void>;
  /** An Edit saved — handed the refreshed events, so the page reopens the game from the new record. */
  onUpdated: (refreshed: RepTeamEvent[]) => void;
}) {
  const confirm = useConfirm();
  const editingEventId = init.editing?.eventId ?? null;
  // A This & future / All edit of a repeating event: the dates it changes are a list (each keeps its own day), every
  // one is checked for clashes, and Save names how many it saves. Chosen at the pencil (owner ruling 2026-10-09).
  const editScope: SeriesScope = init.editing?.scope ?? 'one';
  const scopeDates = init.editing?.scopeDates ?? [];
  const seriesEdit = scopeDates.length > 0;
  /** Batch 4: the event being edited is an organizer-owned mirrored tournament game. */
  const editingMirrored = init.editing?.mirrored ?? false;
  /** Club Tier 11a: the event being edited is the club's practice — the restricted form, in the club's words. */
  const editingClub = init.editing?.club ?? null;
  /** Either restricted form: someone else owns the event's when and where. */
  const restricted = editingMirrored || !!editingClub;
  const [form, setForm] = useState<EventForm>(init.form);
  /** ONE structured baseline for the whole event form — the fields AND the recurrence preview's
   *  per-date edits. One mapping per form, per the Chunk A discard-guard contract. */
  const [formBaseline] = useState<unknown>(() => ({ form: init.form, occurrenceOpponents: {}, removed: [] }));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  /** A save that met the team's own club time before the check said so (409 own_time): the practice, for the start it was asked at. */
  const [ownTimeAnswer, setOwnTimeAnswer] = useState<{ eventId: string; at: string; said: string; sharedWith: string[] } | null>(null);
  const [tagError, setTagError] = useState('');

  // Tag ids on the open form that still exist in the library — recomputed on every render (not
  // synced into state) so a Tag Manager delete/merge while the form is open can never leave a
  // selected chip silently pointing at a vanished tag, without a setState-in-effect anti-pattern.
  const validFormTagIds = form.tagIds.filter(id => teamTags.some(t => t.id === id));

  // Change the event type inside the form without losing shared fields: reset only the
  // type-specific bits (opponent/home-away, recurrence). The name is left alone (it auto-names
  // from the opponent at save time if the coach left it blank).
  function changeEventType(next: RepEventType) {
    setForm(f => {
      const out: EventForm = { ...f, eventType: next };
      if (!needsOpponent(next)) { out.opponent = ''; out.homeAway = ''; out.uniform = ''; out.tagIds = []; }
      else if (!out.homeAway) { out.homeAway = 'home'; }
      // The box belongs to a Game only (D3) — a tournament game is scored by its organizer.
      if (next !== 'league_game') { out.isScrimmage = false; }
      if (!needsRecurrence(next)) { out.isRecurring = false; }
      if (next !== 'tournament_game') { out.parentEventId = ''; }
      return out;
    });
  }

  // Attach a new tournament game to a parent tournament. Pre-fills the game's date to the
  // tournament's start day (keeping any time the coach already set) so a game-slot lands inside
  // its tournament's span instead of on today's date.
  function selectParentTournament(id: string) {
    setForm(f => {
      if (!id) return { ...f, parentEventId: '' };
      const t = events.find(e => e.id === id);
      const next: EventForm = { ...f, parentEventId: id };
      // Re-seed the Date · Start · End pieces only when the date actually moved — a tournament
      // with no start date leaves whatever the coach has typed alone (/review 2026-09-21: a
      // cleared piece empties the datetime, and re-seeding from it would blank the other piece).
      if (t?.startsAt) {
        const time = f.startsAt.slice(11, 16) || DEFAULT_EVENT_HOUR;
        next.startsAt = `${dayStr(t.startsAt)}T${time}`;
        next.endsAt = addHoursLocal(next.startsAt, 2);
        return withWhenPieces(next);
      }
      return next;
    });
  }

  // Resource-link row editing.
  function addResource() {
    setForm(f => f.resources.length >= MAX_EVENT_RESOURCES ? f : { ...f, resources: [...f.resources, { type: 'link', label: '', url: '' }] });
  }
  function updateResource(index: number, patch: Partial<RepEventResource>) {
    setForm(f => ({ ...f, resources: f.resources.map((r, i) => i === index ? { ...r, ...patch } : r) }));
  }
  function removeResource(index: number) {
    setForm(f => ({ ...f, resources: f.resources.filter((_, i) => i !== index) }));
  }

  // ── Game tags (autocomplete-or-create) ───────────────────────────────────────

  /** POST a new game tag into the library — the combobox applies it to the form itself. */
  async function createGameTag(name: string): Promise<RepTeamTag | null> {
    setTagError('');
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(d.error ?? 'Could not create tag');
      }
      const { tag } = await res.json();
      onTagCreated(tag);
      return tag as RepTeamTag;
    } catch (e: unknown) {
      setTagError(errorMessage(e, 'Could not create tag'));
      return null;
    }
  }

  /** Name to persist: the coach's text, or a friendly default so a blank name never blocks a save. */
  function eventNameForSave(f: EventForm): string {
    return f.name.trim() || deriveGameName(f.eventType, f.opponent, f.homeAway) || EVENT_NAME_PREFIX[f.eventType];
  }

  // A piece changes, both datetimes recompose — from BOTH branches. The repeat branch's First date /
  // Start time / End time are the same three fields, so they write through here too; a coach who
  // ticks Repeat weekly, edits, and unticks it must see and save the same time (/review 2026-09-21
  // — the branch used to write the pieces directly and the one-off save read the stale datetime).
  // Changing the start moves a set end by the same amount (the calendar-app rule, owner 2026-10-28), a series
  // included. With no end yet, a one-off fills one 2 hours later (the old Starts picker's rule); a series never does.
  function setWhen(patch: Partial<Pick<EventForm, 'startDate' | 'startTime' | 'endTime'>>) {
    setForm(f => {
      const next = composeWhen({ ...f, ...patch });
      // Arrival as a lead time (D1): a PRESET arrival moves with the start; a specific time stays.
      if ('startTime' in patch) next.arrivalTime = arrivalAfterStartChange(f.startTime, next.startTime, f.arrivalTime);
      // A start that moves carries a set end with it (the calendar-app rule): the length is kept.
      if ('startTime' in patch && f.endTime) {
        return composeWhen({ ...next, endTime: endFollowingStart(f.startTime, next.startTime, f.endTime) });
      }
      const series = needsRecurrence(f.eventType) && f.isRecurring;
      if (!series && !('endTime' in patch) && next.startsAt) {
        const prevAutoEnd = f.startsAt ? addHoursLocal(f.startsAt, 2) : '';
        const endIsAuto = f.endsAt === '' || f.endsAt === prevAutoEnd;
        if (endIsAuto) {
          const auto = addHoursLocal(next.startsAt, 2);
          return { ...next, endsAt: auto, endTime: auto.slice(11, 16) };
        }
      }
      return next;
    });
  }

  // Event-form view helpers (drive the per-type sections + the Save guard).
  const recurringSeries = needsRecurrence(form.eventType) && form.isRecurring;

  // ── Recurrence preview (Chunk C, P1 #6) ─────────────────────────────────────
  // "Repeat weekly" used to take ONE opponent and stamp it onto every game it created, so a
  // 12-game round robin was MORE work through the feature than without it. The fix is not a
  // twelfth opponent field — it is showing the occurrences before any of them exist. The dates
  // come from the shared generator the commit route also runs, so the two can never disagree.
  const recurrenceDates = useMemo(
    () => (recurringSeries
      ? generateWeeklyOccurrences({
          dayOfWeek: Number(form.dayOfWeek),
          startDate: form.startDate,
          endDate: form.endDate,
        })
      : []),
    [recurringSeries, form.dayOfWeek, form.startDate, form.endDate],
  );
  /** Per-date opponent, keyed by date. A date absent from `removedDates` is committed. */
  const [occurrenceOpponents, setOccurrenceOpponents] = useState<Record<string, string>>({});
  const [removedDates, setRemovedDates] = useState<Set<string>>(new Set());
  const keptDates = recurrenceDates.filter(d => !removedDates.has(d));
  const recurrenceIsGame = needsOpponent(form.eventType);

  // The dirty baseline covers the occurrence edits too — nine typed opponents and a deleted bye
  // week are exactly the work the discard guard exists to protect (Chunk A rule 4).
  const formSnapshot = { form, occurrenceOpponents, removed: [...removedDates].sort() };
  const formDirty = !snapshotEqual(formSnapshot, formBaseline);
  // Tournament-game attachment: the active (non-cancelled) tournaments a new game can hang under.
  const tournamentOptions = events
    .filter(e => e.eventType === 'external_tournament' && e.status !== 'cancelled')
    .sort((a, b) => (a.startsAt ?? '').localeCompare(b.startsAt ?? ''));
  // ⚰ `recentLocations` (→ 2026-09-21): the Recent chips under Location, derived from past events.
  // They carried the address of the MOST RECENT event with that name — usually nothing — and never
  // the diamond. The place book (mig 307) is the list now, most recently used first, in the picker.
  // ⚰ `formPlace` and the "Diamond 2 is Lions Park's usual" hint under More (→ 2026-10-08, Club Tier Stage 6a): the
  // facility sits beside Venue now, and a place's usual diamond fills that box when it is picked.
  const addingTournamentGame = form.eventType === 'tournament_game' && !editingEventId;
  // Block saving an orphaned game slot: a new tournament game must have a parent. (A parent set
  // via the in-detail "+ Add game" shortcut counts even if its tournament is cancelled and so
  // absent from the picker, so this keys off the actual parent, not the options list.)
  const tournamentParentMissing = addingTournamentGame && !form.parentEventId;
  // A series with every date removed has nothing to write — the button must not offer to add 0.
  const formHasStart = recurringSeries
    ? Boolean(form.startTime && form.startDate && form.endDate && keptDates.length)
    : Boolean(form.startsAt);
  /**
   * A PRACTICE needs an end time (practices re-evaluation stage 1, owner ruling D9, 2026-09-14):
   * the plan page's first line, its unplanned-time figure and the hub's "60 of 90 min" are all
   * built on it. Games are untouched. An end at or before the start is not an end — the plan page
   * would read "no end set" on a practice that has one — so it is refused here, in words, rather
   * than saved and discovered on the sheet.
   */
  // Both branches show the same End time field, so "missing" reads that piece; "before the start"
  // compares the composed datetimes on a one-off (an end can sit on the next day) and only when
  // both exist — a cleared Date empties both and must not read as an end before its start.
  const practiceEndMissing = form.eventType === 'practice' && !form.endTime;
  const practiceEndBeforeStart = form.eventType === 'practice' && !practiceEndMissing
    && (recurringSeries
      ? form.endTime <= form.startTime
      : Boolean(form.startsAt && form.endsAt) && form.endsAt <= form.startsAt);
  const practiceEndInvalid = practiceEndMissing || practiceEndBeforeStart;
  // A resource row blocks save only if it has content but is incomplete/has a bad URL; fully-empty
  // rows are fine (dropped on save).
  const resourcesInvalid = form.resources.some(r => {
    const has = r.label.trim() || r.url.trim();
    return has && (!r.label.trim() || !isValidResourceUrl(r.url));
  });
  const recurrenceNoun = EVENT_LABELS[form.eventType].toLowerCase();

  // ── WHERE (Club Tier Stage 6a, Ask 13 with Asks 1, 2 and 5) ─────────────────────────────────────────────
  // Venue, then the facility under the sport's word: the club's venues above the team's own places (in a club),
  // typed words below. The form keeps its flat fields (the save, the guards and the seeds read them); the field
  // reads and writes them as one value.
  const where = whereOf(form);
  const setWhere = (next: WhereValue) => setForm(f => ({
    ...f,
    location: next.location, locationAddress: next.locationAddress, fieldNumber: next.fieldNumber,
    placeId: next.placeId, orgVenueId: next.orgVenueId, orgVenueFacilityId: next.orgVenueFacilityId,
  }));
  // The place book's doors (mig 307, D4–D7) — the field offers them; the form opens the sheets. The book is re-read
  // when the list opens (the picker's rule), so a place added in another tab is there.
  const placesPath = `/api/coaches/${orgSlug}/teams/${teamId}/places`;
  const [freshPlaces, setFreshPlaces] = useState<RepTeamPlace[] | null>(null);
  const [addingPlace, setAddingPlace] = useState<string | null>(null);
  const [managingPlaces, setManagingPlaces] = useState(false);
  const placeBook = freshPlaces ?? places;
  async function refreshPlaces() {
    try {
      const res = await fetch(placesPath);
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (data && Array.isArray(data.places)) setFreshPlaces(data.places as RepTeamPlace[]);
    } catch { /* offline — the host copy keeps the picker usable */ }
  }

  // The dates the list KEEPS: Add's kept repeat-weekly dates, or the dates a series EDIT changes. The lines under Venue
  // and Save's own check count these, and only these.
  const listDates = recurringSeries ? keptDates : seriesEdit ? scopeDates : null;
  // The dates the check ASKS about: every date of Add's series, a removed one too — so a removed date keeps its mark
  // and stays in its group (owner 2026-10-11, decision sheet NKSa5J2q25Rm13aEXFwk2G, Ask 1), and removing a date
  // never asks again — or the dates a series EDIT changes.
  const checkDates = recurringSeries ? recurrenceDates : seriesEdit ? scopeDates : null;
  // The live check (Ask 5): as soon as the dates, the times and one of the club's venues are set — one date, or
  // every date of a series, or every date a series EDIT changes — and again on any change. A coach's own place or
  // typed words are never compared.
  /** Add, one game (not a series): the case where it can land on the team's own club time (ruling 14). */
  const addsGame = !editingEventId && form.eventType === 'league_game';
  const addsOneGame = addsGame && !recurringSeries;
  const checkOccurrences: { startsAt: string; endsAt: string }[] =
    restricted || form.eventType === 'external_tournament' || where.source !== 'club'
      ? []
      : checkDates
        ? (form.startTime ? checkDates.map(d => ({ startsAt: `${d}T${form.startTime}`, endsAt: form.endTime ? `${d}T${form.endTime}` : '' })) : [])
        : (form.startsAt ? [{ startsAt: form.startsAt, endsAt: form.endsAt }] : []);
  // ⚖ An edit that moves neither the time nor the place is never asked whose time it is (the save's rule: a booking that
  // stands is never re-checked), so it never greys Save on a booking the save would take (/review 2026-12-07).
  const loadedWhere = whereOf(init.form);
  const stands = !!editingEventId && form.startsAt === init.form.startsAt && form.endsAt === init.form.endsAt
    && where.orgVenueId === loadedWhere.orgVenueId && where.orgVenueFacilityId === loadedWhere.orgVenueFacilityId;
  /** An answer per asked date, cut to the dates the list keeps (a removed date is nothing to warn about or stop for). */
  const keptOnly = <T,>(perDate: readonly T[]): T[] =>
    recurringSeries && checkDates ? perDate.filter((_, i) => !removedDates.has(checkDates[i])) : [...perDate];
  // Save asks again first (`lineIsCurrent`, the hook's one rule): a booking made since the line was read shows as the
  // line and the form stays open on it; a second press saves anyway. (The server checks a third time after the write.)
  const { result: check, lineIsCurrent } = useClashCheck(
    checkOccurrences.length ? {
      path: `/api/coaches/${orgSlug}/teams/${teamId}/venue-clashes`,
      body: {
        orgVenueId: where.orgVenueId, orgVenueFacilityId: where.orgVenueFacilityId, eventType: form.eventType, occurrences: checkOccurrences,
        // Ruling 14: Add asks whether one game sits on the team's own club time — or, for a series, which dates do.
        ...(addsGame ? { ownTime: true } : {}),
      },
    } : null,
    readCoachCheck,
    (c: CoachCheck) => countFindings(keptOnly(c.findings)) + (stands ? 0 : keptOnly(c.clubTime).filter(refusesSave).length),
  );
  const clashResults = check ? keptOnly(check.findings) : null;
  // ⚖ WHOSE TIME IT IS (Scheduling simplicity pass, Session A; hub tab 4): each date's answer — a date off
  // (grey), the club's time not given to this team (amber, told), or the same with the club's switch off (red, FIRST, and
  // Save greyed, with the team's own time that day offered). Nothing where the club has no permit on that field.
  const timeResults = check && !stands ? keptOnly(check.clubTime) : null;
  const timeRefused = !!timeResults?.some(refusesSave);
  const lineCtx = {
    sport, venueName: where.location, facilityName: where.orgVenueFacilityId ? where.fieldNumber : null,
    kinds: pickedVenueKinds(where, clubVenues.venues),
  };
  let whereLine: ReactNode = null;
  const said = clashResults && countFindings(clashResults)
    ? (recurringSeries
        ? seriesSummary(clashResults, lineCtx)
        : scopeDates.length > 1
          ? seriesSummary(clashResults, lineCtx, scopeDates)
          : clashLine(clashResults[0] ?? [], lineCtx))
    : null;
  const timeDates = listDates ?? (form.startsAt ? [form.startsAt.slice(0, 10)] : []);
  const timeCtx = {
    sport, booker: check?.booker ?? '', noun: recurrenceNoun, nounPlural: `${recurrenceNoun}s`,
    mode: editingEventId ? 'save' as const : 'add' as const,
  };
  // The typed start as an instant, for the refusal's nearest offer (A3).
  const typedStart = form.startsAt ? Date.parse(wallClockStringToUtc(form.startsAt) ?? '') : NaN;
  const timeSaid = timeResults && timeResults.some(Boolean)
    ? (timeResults.length > 1 ? clubTimeSeriesLine(timeResults, timeDates, timeCtx) : clubTimeLine(timeResults[0], timeCtx, typedStart))
    : null;
  // Tab 4 note 2: when the booking already there is whom the club gave the time to, the clash line says it all.
  const clashNames = (clashResults ?? []).flat().map(f => f.other.ownerName);
  const timeShown = timeSaid && !(timeResults?.length === 1 && clashSaysIt(timeResults[0], clashNames)) ? timeSaid : null;
  // "Use 9:30–11:00 a.m." sets the form to the team's own time that day (its own slot is on the asked day, so the date
  // stays). It writes the PIECES the pickers show and recomposes from them, as `setWhen` does, so what the coach sees is
  // what saves (/review 2026-12-07). Both clocks are set at once, so the start-moves-the-end rule doesn't apply; a
  // preset arrival still moves with the start.
  const useOwnTime = (o: { startMs: number; endMs: number }) => {
    const t = ownTimeInputs(o);
    setForm(f => {
      const next = composeWhen({ ...f, startTime: t.startTime, endTime: t.endTime });
      next.arrivalTime = arrivalAfterStartChange(f.startTime, next.startTime, f.arrivalTime);
      return next;
    });
  };
  // ⚖ Ruling 14 (Session B): the game sits inside the team's own club time, so Save turns the practice there into it. The
  // check says so as the place is picked; a save that met it first (the 409) says it too, and the second press sends it.
  const ownTime = !addsOneGame || where.source !== 'club' ? null
    : check?.ownTimeEventId ? { eventId: check.ownTimeEventId, said: CLUB_TIME_WORDS.ownTime(check.booker), sharedWith: check.ownTimeSharedWith }
    : ownTimeAnswer?.at === form.startsAt ? ownTimeAnswer : null;
  const ownTimeEventId = ownTime?.eventId ?? null;
  /** The side the form shows and names the game by: on the team's own time the save makes it the home game, whatever was picked before. */
  const sideShown = ownTimeEventId ? 'home' : form.homeAway;
  const timeLine = timeShown
    ? <ClubTimeLine line={timeShown} permitHref={check?.readsPermits ? `/${orgSlug}/admin/permits` : null} onUse={useOwnTime}
        // "Ask for this time" (Club seats Stage 4, ruling 14): on the told line and the refused one; the server sends `ask` only to
        // someone who may ask. It asks for the dates the list keeps.
        doors={check?.ask && timeResults?.some(t => t?.kind === 'not_given') ? (
          <AskForTeamTime mine={check.ask} path={`/api/coaches/${orgSlug}/teams/${teamId}/time-ask`}
            what={{ orgVenueId: where.orgVenueId, orgVenueFacilityId: where.orgVenueFacilityId, eventType: form.eventType, occurrences: keptOnly(checkOccurrences) }} />
        ) : undefined} />
    : null;
  const ownTimeLine = ownTime ? (
    <>
      <WhereLine tone="quiet" rest={ownTime.said} />
      {/* Ruling 10's warning, as the pencil says it: the field is shared with the other team's practice. */}
      {ownTime.sharedWith.length > 0 && <WhereLine tone="warn" rest={CLUB_TIME_WORDS.sharedWarning(ownTime.sharedWith)} />}
    </>
  ) : null;
  // A series of games where some kept dates sit on the team's own time: each would be a second booking beside its practice. Said, not refused.
  const seriesOnOwn = recurringSeries && form.eventType === 'league_game' && check ? keptOnly(check.ownTimeDates).filter(Boolean).length : 0;
  if (ownTimeLine) {
    // The team's own time: the one thing to say (its own practice is no clash, and the time is theirs).
    whereLine = ownTimeLine;
  } else if (said || timeLine || seriesOnOwn) {
    // A refusal reads first (tab 4 note 6); otherwise who is already there, then whose time it is.
    const refusedFirst = timeShown?.tone === 'refuse';
    whereLine = (
      <>
        {refusedFirst && timeLine}
        {said && <WhereLine tone={said.tone} lead={said.lead} rest={said.rest} />}
        {!refusedFirst && timeLine}
        {seriesOnOwn > 0 && <WhereLine tone="warn" rest={CLUB_TIME_WORDS.seriesOnOwnTime(seriesOnOwn, check?.booker ?? '')} />}
      </>
    );
  } else if (clubVenues.inClub && where.source === 'place') {
    // The third state, the one a coach could miss (Ask 3): said in place, never silence.
    whereLine = <WhereLine tone="quiet" rest={NOT_CHECKED_LINE} />;
  }
  // A series marks each clashing date in the list the coach already reviews ("Diamond 2 · 14U AA practice, …") — the
  // list Add shows, and the one a series edit shows of the dates it changes. Every ASKED date, a removed one included.
  const markByDate = new Map<string, string>();
  if (checkDates && check) {
    checkDates.forEach((d, i) => { const f = check.findings[i]; if (f?.length) markByDate.set(d, seriesDateMark(f, lineCtx)); });
  }
  // …and each date that isn't the team's time, or is the club’s date off there (the simplicity pass), named as quietly.
  const permitMarkByDate = new Map<string, string>();
  if (checkDates && check && !stands) {
    checkDates.forEach((d, i) => { const m = clubTimeDateMark(check.clubTime[i], check.booker); if (m) permitMarkByDate.set(d, m); });
  }

  // Drives the "More — …" disclosure (Batch 2, P0 #8; relabelled 2026-09-21). `hasEventDetails` is read on
  // mount only, so editing an event that already carries any of these opens the group; the summary
  // keeps a collapsed group honest about what's inside — especially a link error that blocks Save.
  // The legacy Address box (D8): only on an older event that holds an address and neither a place nor a club venue.
  // Session B: the pencil on the club's time — what waits and ends (B5), and who this save tells (ask 8), left of the buttons.
  const clubEndsOnChange = editingClub ? CLUB_TIME_WORDS.endsOnChange(editingClub.waiting) : null;
  // ⚖ Scheduling simplicity pass §6b (owner 2026-12-11): families are told only of a REAL change — the one rule the route
  // decides from (`realChange`), asked here of the event as the form opened and as it would save. On the team's own event:
  // its date, start or end time, or place (the form re-sends every field; equal instants and the same place compare equal).
  // On the club's time: what is on it (a practice made a home game, or back), never a new opponent alone.
  const editingStatus = editingEventId ? events.find(e => e.id === editingEventId)?.status ?? null : null;
  // "Now" as the form opened (a date already past says nothing of what is on the club's time; the window's own `past`).
  const [openedAt] = useState(() => Date.now());
  const formChange = !editingEventId || editingMirrored ? null
    : editingClub ? realChange(
      { status: editingStatus, startsAt: init.form.startsAt, eventType: editingClub.wasKind },
      { status: editingStatus, startsAt: init.form.startsAt, eventType: form.eventType }, openedAt)
    : realChange(
      { status: editingStatus, startsAt: init.form.startsAt, endsAt: init.form.endsAt, ...whereBody(loadedWhere) },
      { status: editingStatus, startsAt: form.startsAt, endsAt: form.endsAt, ...whereBody(where) }, openedAt);
  // The tick (calls 1, 2, 8): on by default, held by this window, so it is on every time the form opens.
  const [tellFamilies, setTellFamilies] = useState(true);
  const clubFoot = editingClub ? CLUB_TIME_WORDS.formFoot({
    reached: editingClub.reached, past: editingClub.past, tell: tellFamilies, endsWaiting: !!clubEndsOnChange,
    // A past date still names its change (its own line says no family hears); otherwise the rule's answer.
    becomes: editingClub.past
      ? (editingClub.wasKind === 'practice' && form.eventType === 'league_game' ? 'game'
        : editingClub.wasKind === 'league_game' && form.eventType === 'practice' ? 'practice' : null)
      : formChange === 'now_game' ? 'game' : formChange === 'now_practice' ? 'practice' : null,
  }) : null;
  // Scheduling simplicity pass 4b (owner 2026-12-10, ruling 5) and §6b call 4: the pencil on the team's OWN practice or game
  // says who a save tells, and "No one is notified." when the save changes nothing families are told about. Adding stays
  // silent (no line); a mirrored game is the organizer's.
  // A save that is refused (no start, a time the club hasn't given) tells no one, so the foot waits for Save to be possible.
  const saveRefused = !formHasStart || tournamentParentMissing || resourcesInvalid || practiceEndInvalid || timeRefused;
  // Owner 2026-12-12: the team's own pencil keeps the tick but drops the sentence under it ("N connected families are notified…" /
  // "No one is notified…") — the tick's own label already says who hears. Only the club-slot form still carries a foot sentence.
  const footSentence = clubFoot;
  // The tick shows only where someone can be told and the save really changes something they are told about.
  const tickReach = editingClub ? editingClub.reached : init.editing?.reached;
  const showTick = formChange !== null && !saveRefused && typeof tickReach === 'number' && tickReach > 0
    && (footSentence !== null || (!!editingEventId && !restricted));
  // What the request says: the tick where it shows; off where the form found no real change, so the foot's "No one is
  // notified." holds even if a date the form can't see (another date of a series) differs; on otherwise (the server tells
  // no one where the schedule is closed or no family is connected).
  const notifyFamilies = formChange !== null && tellFamilies;
  const legacyAddress = !restricted && !form.placeId && !form.orgVenueId && form.locationAddress.trim() !== '';
  const eventDetailCount = [
    // The facility sits beside Venue now (Ask 13) — More keeps it only on a mirrored game, whose venue is the organizer's.
    editingMirrored ? form.fieldNumber.trim() : '', legacyAddress ? form.locationAddress.trim() : '', form.uniform.trim(),
    form.name.trim(), form.description.trim(),
  ].filter(Boolean).length + (form.tagIds.length ? 1 : 0) + (form.resources.length ? 1 : 0);
  const hasEventDetails = eventDetailCount > 0;
  const eventDetailsSummary = resourcesInvalid
    ? 'Links need fixing'
    : eventDetailCount > 0 ? `${eventDetailCount} set` : undefined;


  // scope 'one' = just this occurrence; 'remaining' = this + future; 'all' = the whole series.
  async function handleUpdate(scope: SeriesScope) {
    if (!editingEventId) return;
    setSaveError('');
    setSaving(true);
    try {
      if (!(await lineIsCurrent())) return;
      // Batch 4: on a MIRRORED tournament game only the coach-owned fields are sent. The route
      // rejects an organizer-owned field with a 409 (and the next sync would overwrite it anyway),
      // so sending the whole form would fail a save whose visible fields were all legitimate.
      const coachOwned = {
        description: form.description.trim() || null,
        arrivalTime: form.arrivalTime || null,
        fieldNumber: form.fieldNumber.trim() || null,
        uniform: form.uniform.trim() || null,
        resources: form.resources,
        tagIds: needsOpponent(form.eventType) ? validFormTagIds : undefined,
      };
      // The club's practice: the coach's fields only, and never the facility — it is the club's place (`CLUB_OWNED_API_FIELDS`).
      // Session B (rulings 13, 14): what's on the time is the coach's too — a practice or a home game, its opponent and the
      // scrimmage box. Home or away is not (the server makes it the team's home game).
      const clubOwned = {
        description: coachOwned.description, arrivalTime: coachOwned.arrivalTime, uniform: coachOwned.uniform, resources: coachOwned.resources,
        eventType: form.eventType,
        ...(form.eventType === 'league_game' ? { opponent: form.opponent.trim() || null, isScrimmage: form.isScrimmage } : {}),
      };
      const payload = editingClub ? clubOwned : editingMirrored ? coachOwned : {
        ...coachOwned,
        name: eventNameForSave(form),
        startsAt: form.startsAt || null,
        endsAt: form.endsAt || null,
        // Where: a club venue (its links — the server copies the club's own words), a place, or typed words.
        ...whereBody(where),
        opponent: form.opponent.trim() || null,
        homeAway: form.homeAway || null,
        isScrimmage: form.eventType === 'league_game' && form.isScrimmage,
      };
      const send = (extra: Record<string, unknown> = {}) => fetch(`/api/coaches/${orgSlug}/teams/${teamId}/events/${editingEventId}?scope=${scope}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        // §6b: the coach's choice (absent = on, as an older tab sent it).
        body: JSON.stringify({ ...payload, notifyFamilies, ...extra }),
      });
      let res = await send();
      if (res.status === 409) {
        // A session was recorded at this practice (development re-evaluation stage 2, C10): moving the
        // practice's day moves the session and every attempt in it — the route says so with the
        // count, the coach confirms with it in front of them, and the save goes again with the answer.
        const d = await res.json().catch(() => null) as { error?: string; linkedSessions?: { note: string | null; sessionDate: string; attemptCount: number }[] } | null;
        if (!d?.linkedSessions?.length) throw new Error(d?.error ?? 'Save failed');
        const lines = d.linkedSessions.map(s => `${sessionTitle(s)} (${s.attemptCount} attempt${s.attemptCount === 1 ? '' : 's'})`);
        const ok = await confirm({
          title: d.linkedSessions.length === 1 ? 'Move the session too?' : 'Move the sessions too?',
          message: `${d.linkedSessions.length === 1 ? 'A session was recorded at this practice' : `${d.linkedSessions.length} sessions were recorded at this practice`}: ${lines.join(' · ')}. Moving the practice moves ${d.linkedSessions.length === 1 ? 'it' : 'them'} to the new day, and every attempt with ${d.linkedSessions.length === 1 ? 'it' : 'them'}.`,
          confirmText: 'Move the practice and the session',
          cancelText: 'Keep the date',
          tone: 'warning',
        });
        if (!ok) return;
        res = await send({ moveSessions: true });
      }
      if (!res.ok) {
        const d = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(d.error ?? 'Save failed');
      }
      // Back on the game, showing what was just saved — the refreshed record, never the stale one.
      // ⚠ The refetch comes FIRST, so the form's close and the sheet's reopen land in ONE commit
      // (the same hand-off Cancel makes): the sheet takes the form's history entry over. Closing
      // before the await left the form's entry standing with nothing on screen for the length of
      // the refetch, and its deferred consumption then popped it under the coach (/review,
      // 2026-09-21). The form stays up, busy, until the calendar is back.
      const refreshed = (await refresh()) ?? [];
      onUpdated(refreshed);
    } catch (e: unknown) {
      setSaveError(errorMessage(e, 'Save failed'));
    } finally {
      setSaving(false);
    }
  }

  async function handleSave() {
    if (editingEventId) {
      // The dates were chosen at the pencil (owner ruling 2026-10-09): one press saves exactly those.
      return handleUpdate(editScope);
    }
    setSaveError('');
    setSaving(true);
    try {
      if (!(await lineIsCurrent())) return;
      const body: Record<string, unknown> = {
        eventType: form.eventType,
        name: eventNameForSave(form),
        description: form.description.trim() || null,
        // Where (Club Tier Stage 6a): a club venue's links, a place, or typed words — never both a place and a venue.
        ...whereBody(where),
        arrivalTime: form.arrivalTime || null,
        uniform: form.uniform.trim() || null,
        resources: form.resources,
        opponent: form.opponent.trim() || null,
        homeAway: form.homeAway || null,
        isScrimmage: form.eventType === 'league_game' && form.isScrimmage,
        parentEventId: form.parentEventId || null,
        ...(ownTimeEventId ? { ownTimeEventId } : {}),
      };
      // Tags apply to a specific one-off game only — never sent on a recurring series create
      // (a coach tags an occurrence later, from its own edit form).
      if (needsOpponent(form.eventType) && !(needsRecurrence(form.eventType) && form.isRecurring)) {
        body.tagIds = validFormTagIds;
      }

      if (needsRecurrence(form.eventType) && form.isRecurring) {
        body.isRecurring = true;
        body.recurrenceRule = {
          dayOfWeek: Number(form.dayOfWeek),
          startDate: form.startDate,
          endDate: form.endDate,
          startTime: form.startTime,
          endTime: form.endTime || null,
        };
        // Chunk C (P1 #6): send the rows the coach actually reviewed — each with its own opponent,
        // and without any date they removed. The route regenerates from the same rule and refuses
        // a date it can't produce, so a stale client can never write an unreviewed occurrence.
        body.occurrences = keptDates.map<RecurrenceOccurrenceInput>(date => ({
          date,
          opponent: recurrenceIsGame ? (occurrenceOpponents[date]?.trim() || null) : null,
          homeAway: recurrenceIsGame ? (form.homeAway || null) : null,
        }));
      } else {
        if (!form.startsAt || (!form.isRecurring && form.eventType === 'practice' && !form.startTime)) {
          const d = form.startDate || form.startsAt?.slice(0, 10);
          const t = form.startTime || form.startsAt?.slice(11, 16);
          body.startsAt = d && t ? isoFromInputs(d, t) : form.startsAt;
        } else {
          body.startsAt = form.startsAt;
        }
        body.endsAt = form.endsAt || null;
      }

      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({ error: res.statusText }));
        // Ruling 14: the time turned out to be the team's own — the line says so and Save reads "Make it a home game".
        if (res.status === 409 && d.code === 'own_time' && typeof d.ownTimeEventId === 'string') {
          setOwnTimeAnswer({ eventId: d.ownTimeEventId, at: form.startsAt, said: String(d.error ?? ''),
            sharedWith: Array.isArray(d.ownTimeSharedWith) ? d.ownTimeSharedWith.filter((x: unknown): x is string => typeof x === 'string') : [] });
          return;
        }
        throw new Error(d.error ?? 'Save failed');
      }
      await onCreated();
    } catch (e: unknown) {
      setSaveError(errorMessage(e, 'Save failed'));
    } finally {
      setSaving(false);
    }
  }

  // The dates, reviewed (Chunk C, P1 #6) — Add's repeat-weekly preview, BEFORE any of them exist (a recurring series and
  // an imported file are the same shape, a set of events reviewed before commit), and a series EDIT's dates (owner
  // ruling 2026-10-09: read-only, since an edit never removes a date — Delete does). Each date is marked when the place
  // is taken that night (Club Tier Stage 6a, Ask 5) or is a date off of the club's permit (Stage 10a).
  // ⚖ GROUPED BY WHAT THE DATES SAY (owner 2026-10-11, decision sheet NKSa5J2q25Rm13aEXFwk2G, Asks 1–4): a series
  // without an opponent reads as one group per note — said once, with the Venue line's own icon and tone — the dates
  // with nothing to say last, as "The other dates". Each date is a chip Add removes and puts back in one tap, and a
  // removed date stays in its group; a marked group of two or more has one door ("Remove these 4" / "Put these 4
  // back"). An edit's dates are words: nothing there can be tapped. A GAME series keeps a row per date — each row is a
  // form, its own Opponent box, and a blank one shows the opponent it will be saved with (Ask 5: the Opponent field above
  // fills any date left blank). ⚰ The start time beside every unmarked date (it repeated the box above) is gone.
  const listRows = recurringSeries ? recurrenceDates : scopeDates;
  const setDatesRemoved = (dates: readonly string[], remove: boolean) => setRemovedDates(prev => {
    const next = new Set(prev);
    for (const d of dates) { if (remove) next.add(d); else next.delete(d); }
    return next;
  });
  const gameRows = recurringSeries && recurrenceIsGame;
  const dateGroups = listRows.length && !gameRows
    ? seriesDateGroups(listRows, d => ({ clash: markByDate.get(d), permit: permitMarkByDate.get(d) }))
    : [];
  const opponentFallback = form.opponent.trim();
  const dateList = listRows.length > 0 ? (
    <div className={styles.occList}>
      <div className={styles.occHead}>
        <p className={styles.occCount}>
          {recurringSeries
            ? pluralize(keptDates.length, recurrenceNoun)
            : `${pluralize(scopeDates.length, eventWord(form))} · ${editScope === 'all' ? 'All' : 'This & future'}`}
        </p>
        <p className={styles.formHint}>{seriesEdit ? LW.hintEdit : recurrenceIsGame ? LW.hintAddGames : LW.hintAdd}</p>
      </div>
      {gameRows ? listRows.map(date => {
        const removed = removedDates.has(date);
        const mark = removed ? undefined : markByDate.get(date);
        const permitMark = removed ? undefined : permitMarkByDate.get(date);
        return (
          <div key={date} className={styles.occRow} data-removed={removed || undefined}>
            <span className={styles.occDate}>{shortDate(date)}</span>
            {removed ? (
              <span className={styles.occRemoved}>Removed</span>
            ) : (
              <span className={styles.occCol}>
                {/* Stage 6e (F13b): each date's opponent reads the same Scouting Book as the single game's field. */}
                <OpponentCombobox
                  id={`event-opponent-${date}`}
                  placeholder={opponentFallback || 'Opponent'}
                  ariaLabel={`Opponent on ${shortDate(date)}`}
                  value={occurrenceOpponents[date] ?? ''}
                  onChange={text => setOccurrenceOpponents(o => ({ ...o, [date]: text }))}
                  entries={bookEntries}
                  clubSpellings={clubSpellings}
                  onOpen={loadBook}
                  disabled={saving}
                />
                {mark && <span className={styles.occMark}>{mark}</span>}
                {permitMark && <span className={styles.occPlain}>{permitMark}</span>}
              </span>
            )}
            <button
              type="button"
              className={styles.occAction}
              aria-label={removed ? LW.putDateBack(shortDate(date)) : LW.removeDate(shortDate(date))}
              onClick={() => setDatesRemoved([date], !removed)}
              disabled={saving}
            >
              {removed ? '↩' : '✕'}
            </button>
          </div>
        );
      }) : dateGroups.map(g => {
        const note = [g.clash, g.permit].filter(Boolean).join(' · ');
        const door = recurringSeries && note
          ? groupDoor(g.dates.length, g.dates.filter(d => !removedDates.has(d)).length)
          : null;
        const named = note || dateGroups.length > 1;
        return (
          <div key={g.key} className={styles.occGroup} role={named ? 'group' : undefined} aria-label={named ? note || LW.otherDates : undefined}>
            {note ? (
              <div className={styles.occGroupHead}>
                <div className={styles.occGroupSay}>
                  {g.clash && <span className={styles.occGroupClash}><AlertTriangle size={15} aria-hidden className={styles.occGroupIcon} />{g.clash}</span>}
                  {g.permit && <span className={styles.occGroupPermit}><Clock size={15} aria-hidden className={styles.occGroupIcon} />{g.permit}</span>}
                </div>
                {door && (
                  <button type="button" className={`${styles.btnSecondary} ${styles.occGroupDoor}`} onClick={() => setDatesRemoved(g.dates, door.act === 'remove')} disabled={saving}>
                    {door.label}
                  </button>
                )}
              </div>
            ) : named ? (
              <p className={styles.occGroupRest}>{LW.otherDates}</p>
            ) : null}
            {recurringSeries ? (
              <div className={styles.occChips}>
                {g.dates.map(date => {
                  const removed = removedDates.has(date);
                  return (
                    <button
                      key={date}
                      type="button"
                      className={styles.occChip}
                      data-removed={removed || undefined}
                      aria-label={removed ? LW.putDateBack(shortDate(date)) : LW.removeDate(shortDate(date))}
                      onClick={() => setDatesRemoved([date], !removed)}
                      disabled={saving}
                    >
                      <span className={styles.occChipDate}>{shortDate(date)}</span>
                      {removed ? <Undo2 size={13} aria-hidden /> : <X size={13} aria-hidden />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className={styles.occGroupDates}>{joinWithAnd(g.dates.map(shortDate))}</p>
            )}
          </div>
        );
      })}
    </div>
  ) : null;

  return (
    <>
      {/* Warn before leaving with an unsaved event. */}
      <UnsavedChangesGuard active={formDirty} message="You have unsaved changes to this event. Leave without saving them?" />
      {/* Stands in QuestionShell since the consistency pass (owner ruling 2026-09-21): the dialog
          floor (role, label, Escape, the Tab trap, focus restore), the shared overlay (a full-screen
          sheet ≤640 with no opt-in) and the busy-gated close all come from the shell — this form was
          the last hand-built modal on the portal, which is how it drifted a private width and a pill
          radius nothing else wore. ⚠ NO EVENT-TYPE PICKER IN HERE. Every door already chose the type
          (the Add Event menu, the practice hub's ?add=practice, a tournament's game slot); the title
          carries it with the type's colour dot, and a wrong pick is Cancel + pick again. `changeEventType`
          survives for the one in-form hop that remains ("Create a tournament first"). */}
      <QuestionShell
        open
        wide
        busy={saving}
        onClose={onCancel}
        dirty={formDirty}
        ariaLabel={`${editingEventId ? 'Edit' : 'Add'} ${EVENT_LABELS[form.eventType]}`}
        title={
          <span className={styles.modalTitleMark}>
            {editingEventId ? 'Edit' : 'Add'} {EVENT_LABELS[form.eventType]}
            <span className={styles.eventTypeDot} style={{ background: EVENT_COLORS[form.eventType] }} aria-hidden />
          </span>
        }
        // ⚰ "Apply your changes to: This event only · This & future · All events" (→ 2026-10-09): the question moved to the
        // pencil, before the form opens, so the form knows the dates it checks. Save saves them in one press.
        // §6b: the tick over the sentence, at the foot's left, never among the buttons (drawing tab 6, the foot rule).
        footerStart={showTick ? (
          <div className={own.tellFoot}>
            <TellFamiliesTick count={tickReach ?? 0} checked={tellFamilies} onChange={setTellFamilies} disabled={saving} />
            {footSentence ? <span className={styles.formHint}>{footSentence}</span> : null}
          </div>
        ) : footSentence ? <span className={styles.formHint}>{footSentence}</span> : undefined}
        footer={<>
          <QuestionCancel className={styles.btnGhost} />
          <button
            type="button"
            className={styles.btnPrimary}
            disabled={saving || saveRefused}
            onClick={handleSave}
          >
            {saving
              ? 'Saving…'
              : editingEventId
                // A series edit names how many it saves, as Add does ("Save 2 practices").
                ? seriesEdit ? `Save ${pluralize(scopeDates.length, eventWord(form))}` : 'Save changes'
                // Name the real count: a removed bye week means eleven, not twelve.
                : recurringSeries && keptDates.length
                  ? `Add ${keptDates.length} ${recurrenceNoun}${keptDates.length === 1 ? '' : 's'}`
                  // The title's verb, in the portal's sentence case: "Add game", "Add practice".
                  // Ruling 14: on the team's own club time the save turns its practice into this game.
                  : ownTimeEventId ? CLUB_TIME_WORDS.ownTimeSave : `Add ${recurrenceNoun}`}
          </button>
        </>}
      >
          <div className={`${styles.formBody} ${styles.formBodyTight}`}>

            {/* TOURNAMENT — a tournament game must belong to a tournament, so a coach can't
                create an orphaned, parent-less game slot. */}
            {addingTournamentGame && (
              <section className={styles.formSection}>
                {/* WI-2B: real FieldLogicHQ tournament games now appear on the schedule on their own,
                    so this hand-entered slot is for a tournament run somewhere else. */}
                <p className={styles.formHint} style={{ marginTop: 0 }}>
                  Games from a FieldLogicHQ tournament show up on your schedule automatically — add one
                  here only for a tournament run somewhere else.
                </p>
                {tournamentOptions.length === 0 ? (
                  <div className={styles.field}>
                    <p className={styles.formHint}>
                      A tournament game belongs to a tournament, and you haven&apos;t added one yet.
                    </p>
                    <button type="button" className={styles.btnSecondary} onClick={() => changeEventType('external_tournament')}>
                      Create a tournament first
                    </button>
                  </div>
                ) : (
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="event-parent-tournament">Which tournament? *</label>
                    {/* Re-picking the one already chosen does nothing: a pick moves the game's day to the tournament's. */}
                    <SublinedChoice id="event-parent-tournament" label="Which tournament?" variant="select" showClosedSub placeholder="Select a tournament…"
                      value={form.parentEventId || null} onChange={id => { if (id !== form.parentEventId) selectParentTournament(id); }}
                      options={tournamentOptions.map(t => ({ value: t.id, name: t.name, sub: t.startsAt ? shortDate(dayStr(t.startsAt)) : '' }))} />
                    <p className={styles.formHint}>The game shows under this tournament&apos;s days — never as a loose slot.</p>
                  </div>
                )}
              </section>
            )}

            {/* Editing an existing tournament game: show which tournament it belongs to. */}
            {form.eventType === 'tournament_game' && editingEventId && !editingMirrored && (
              <section className={styles.formSection}>
                <p className={styles.formHint}>
                  Part of {events.find(e => e.id === form.parentEventId)?.name ?? 'a tournament'}.
                </p>
              </section>
            )}

            {/* Batch 4 — RESTRICTED MODE for a mirrored tournament game. The organizer's facts
                render as context, never as fields: a coach must not be able to make their own
                calendar disagree with the tournament they're playing in, and the next sync would
                overwrite an edit anyway. Arrival time sits here (not in the details fold) because
                it is THE thing a coach sets on a tournament game. */}
            {editingClub ? (
              <>
                <section className={styles.formSection}>
                  {/* Pass ask 10: whose time it is, never the schedule's name. */}
                  <h4 className={styles.formSectionTitle}>{CLUB_TIME_WORDS.strip(editingClub.teamName)}</h4>
                  <p className={styles.formHint} style={{ marginTop: 0 }}>{CLUB_TIME_WORDS.onlyTheClub}</p>
                  <dl className={styles.sourceFacts}>
                    <div><dt>When</dt><dd>{form.startsAt ? `${fmtDate(form.startsAt)}, ${formatTimeRange(form.startTime, form.endTime)}` : 'To be scheduled'}</dd></div>
                    {(form.location || form.fieldNumber) && <div><dt>Where</dt><dd>{[form.location, eventFieldName(form.fieldNumber, editingClub)].filter(Boolean).join(', ')}</dd></div>}
                  </dl>
                </section>
                {/* WHAT'S ON THIS TIME (hub tab 5, rulings 13, 14): a practice or a home game. The Practice row is off once a
                    score is saved; a game names its opponent, reads Home (never chosen), and may be a scrimmage. */}
                <section className={styles.formSection}>
                  <h4 className={styles.formSectionTitle}>{CLUB_TIME_WORDS.whatsOn}</h4>
                  <div className={own.choices} role="radiogroup" aria-label={CLUB_TIME_WORDS.whatsOn}>
                    {([['practice', CLUB_TIME_WORDS.practiceChoice], ['league_game', CLUB_TIME_WORDS.gameChoice]] as const).map(([kind, words]) => {
                      const off = kind === 'practice' && editingClub.wasKind === 'league_game' && editingClub.hasScore;
                      return (
                        <label key={kind} className={own.choice} data-on={form.eventType === kind || undefined} data-off={off || undefined}>
                          <input type="radio" name="club-time-kind" value={kind} checked={form.eventType === kind} disabled={off}
                            // Back to a practice, the game's fields go with it (B1: everything else on the event stays).
                            onChange={() => setForm(f => toClubKind(f, kind, editingClub.wasOpponent))} />
                          <span>
                            <b>{words.title}</b>
                            <small>{off ? CLUB_TIME_WORDS.practiceAfterScore : words.hint}</small>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {form.eventType === 'league_game' && (
                    <>
                      <div className={styles.formSectionGrid}>
                        <div className={styles.field}>
                          <label className={styles.label} htmlFor="event-opponent">Opponent</label>
                          <OpponentCombobox value={form.opponent} onChange={text => setForm(f => ({ ...f, opponent: text }))}
                            entries={bookEntries} clubSpellings={clubSpellings} onOpen={loadBook} />
                        </div>
                        <div className={styles.field}>
                          {/* The team's home game, read, never chosen (the drawing's read-only "Home"). */}
                          <label className={styles.label} htmlFor="club-time-side">Home / Away</label>
                          <select id="club-time-side" className={styles.select} value="home" disabled>
                            <option value="home">{CLUB_TIME_WORDS.homeOnly}</option>
                          </select>
                        </div>
                      </div>
                      <label className={styles.formCheck}>
                        <input type="checkbox" checked={form.isScrimmage} onChange={e => setForm(f => ({ ...f, isScrimmage: e.target.checked }))} />
                        <span>This is a scrimmage</span>
                      </label>
                      {editingClub.sharedWith.length > 0 && <p className={styles.formHint}>{CLUB_TIME_WORDS.sharedWarning(editingClub.sharedWith)}</p>}
                      {editingClub.wasKind === 'practice' && clubEndsOnChange && <p className={styles.formHint}>{clubEndsOnChange}</p>}
                    </>
                  )}
                </section>
                <section className={styles.formSection}>
                  <h4 className={styles.formSectionTitle}>{form.eventType === 'league_game' ? 'Your game-day plan' : SCHEDULE_COACH_WORDS.formYourPlan}</h4>
                  <ArrivalSelect startTime={form.startTime} value={form.arrivalTime} onChange={v => setForm(f => ({ ...f, arrivalTime: v }))} />
                </section>
              </>
            ) : editingMirrored ? (
              <>
                <section className={styles.formSection}>
                  <h4 className={styles.formSectionTitle}>From the organizer</h4>
                  <p className={styles.formHint} style={{ marginTop: 0 }}>
                    Time, opponent and venue come from {form.name || 'the tournament'} and update themselves.
                  </p>
                  <dl className={styles.sourceFacts}>
                    <div><dt>When</dt><dd>{form.startsAt ? `${fmtDate(form.startsAt)} · ${fmtTime(form.startsAt)}` : 'To be scheduled'}</dd></div>
                    {form.opponent && (
                      <div><dt>Opponent</dt><dd>{form.opponent}{sideShown ? ` (${sideShown})` : ''}</dd></div>
                    )}
                    {form.location && <div><dt>Where</dt><dd>{form.location}</dd></div>}
                  </dl>
                </section>
                <section className={styles.formSection}>
                  <h4 className={styles.formSectionTitle}>Your game-day plan</h4>
                  <ArrivalSelect startTime={form.startTime} value={form.arrivalTime} onChange={v => setForm(f => ({ ...f, arrivalTime: v }))} />
                </section>
              </>
            ) : (
            <>
            {/* WHEN — no heading: the labels beneath say it (the consistency pass flattened the
                When / Where / Who boxes and dropped the words that repeated their own fields). */}
            <section className={styles.formSection}>
              {/* Repeat-weekly lives here (above the date layout), NOT inside a branch — toggling it
                  flips `recurringSeries`, which swaps the date layout below; keeping the checkbox in
                  one stable slot means it never remounts (no lost focus) as that swap happens. */}
              {needsRecurrence(form.eventType) && !editingEventId && (
                <label className={styles.formCheck}>
                  <input type="checkbox" checked={form.isRecurring} onChange={e => setForm(f => ({ ...f, isRecurring: e.target.checked }))} />
                  <span>Repeat weekly</span>
                </label>
              )}
              {form.eventType === 'external_tournament' ? (
                <div className={styles.formSectionGrid}>
                  <div className={styles.field}>
                    <label className={styles.label}>Start date *</label>
                    <DateInput className={styles.input} value={form.startsAt.slice(0, 10)} onChange={v => setForm(f => ({ ...f, startsAt: v ? `${v}T00:00` : '' }))} />
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label}>End date</label>
                    <DateInput className={styles.input} value={form.endsAt.slice(0, 10)} onChange={v => setForm(f => ({ ...f, endsAt: v ? `${v}T00:00` : '' }))} />
                  </div>
                </div>
              ) : recurringSeries ? (
                <>
                  <div className={styles.formSectionGrid}>
                    <div className={styles.field}>
                      <label className={styles.label}>Day of week</label>
                      <select className={styles.select} value={form.dayOfWeek} onChange={e => setForm(f => ({ ...f, dayOfWeek: e.target.value }))}>
                        {DAYS_OF_WEEK.map((d, i) => <option key={i} value={i}>{d}</option>)}
                      </select>
                    </div>
                    <div className={styles.field}>
                      <label className={styles.label}>Start time *</label>
                      <TimeInput className={styles.input} value={form.startTime} onChange={v => setWhen({ startTime: v })} />
                    </div>
                    <div className={styles.field}>
                      {/* A practice needs an end (stage 1, D9) — every occurrence carries this one. */}
                      <label className={styles.label}>End time{form.eventType === 'practice' ? ' *' : ''}</label>
                      <TimeInput className={styles.input} value={form.endTime} onChange={v => setWhen({ endTime: v })} />
                      {/* Say why Save is grey, both ways — a bare asterisk is not a reason. */}
                      {practiceEndMissing && (
                        <p className={styles.formHint} role="alert">A practice needs an end time.</p>
                      )}
                      {practiceEndBeforeStart && (
                        <p className={styles.formHint} role="alert">The end needs to be after the start.</p>
                      )}
                    </div>
                    <div className={styles.field}>
                      <label className={styles.label}>First date *</label>
                      <DateInput className={styles.input} value={form.startDate} onChange={v => setWhen({ startDate: v })} />
                    </div>
                    <div className={styles.field}>
                      <label className={styles.label}>Last date *</label>
                      <DateInput className={styles.input} value={form.endDate} onChange={v => setForm(f => ({ ...f, endDate: v }))} />
                    </div>
                  </div>
                  <ArrivalSelect startTime={form.startTime} value={form.arrivalTime} onChange={v => setForm(f => ({ ...f, arrivalTime: v }))} />
                </>
              ) : (
                <>
                  {/* The date ONCE (owner, 2026-09-21) — Date · Start time · End time, the shape the
                      repeat branch above already asks in. Two datetime pickers had the coach type
                      the same date twice. See `withWhenPieces` / `setWhen` for how the pieces and
                      the canonical datetimes stay in step.
                      A SERIES edit has no Date box (owner ruling 2026-10-09): each date keeps its own day — the series
                      write takes only the time — so the box could never move them. Its dates are the list below. */}
                  <div className={seriesEdit ? styles.formTimesGrid : styles.formSectionGrid3}>
                    {!seriesEdit && (
                      <div className={styles.field}>
                        <label className={styles.label}>Date *</label>
                        <DateInput className={styles.input} value={form.startDate} onChange={v => setWhen({ startDate: v })} />
                      </div>
                    )}
                    <div className={styles.field}>
                      <label className={styles.label}>Start time *</label>
                      <TimeInput className={styles.input} value={form.startTime} onChange={v => setWhen({ startTime: v })} />
                    </div>
                    <div className={styles.field}>
                      {/* A practice needs an end (stage 1, D9) — the plan is built against it. */}
                      <label className={styles.label}>End time{form.eventType === 'practice' ? ' *' : ''}</label>
                      <TimeInput className={styles.input} value={form.endTime} onChange={v => setWhen({ endTime: v })} />
                      {/* Say why Save is grey, both ways — a bare asterisk is not a reason. */}
                      {practiceEndMissing && (
                        <p className={styles.formHint} role="alert">A practice needs an end time.</p>
                      )}
                      {practiceEndBeforeStart && (
                        <p className={styles.formHint} role="alert">The end needs to be after the start.</p>
                      )}
                    </div>
                  </div>
                  <ArrivalSelect startTime={form.startTime} value={form.arrivalTime} onChange={v => setForm(f => ({ ...f, arrivalTime: v }))} />
                </>
              )}
            </section>

            {/* WHERE — one way to say where, on every form (Club Tier Stage 6a, Ask 13): Venue, then the facility
                under the sport's word, on one row; the clash line under them, before Save. The place book's door
                (mig 307, D4) lives in the Venue list's foot. ⚰ "Location" and the "Field / Diamond #" box under
                More (→ 2026-10-08): one word, Venue, and the facility beside it. */}
            <section className={styles.formSection}>
              <WhereField
                idPrefix="event"
                sport={sport}
                value={where}
                onChange={setWhere}
                clubVenues={clubVenues.venues}
                inClub={clubVenues.inClub}
                places={placeBook}
                usualFacilityByVenue={usualFacilityByVenue}
                onOpen={() => { void refreshPlaces(); }}
                onAddPlace={name => setAddingPlace(name)}
                onManagePlaces={() => setManagingPlaces(true)}
                classes={{ field: styles.field, label: styles.label, input: styles.input, select: styles.select, hint: styles.formHint }}
                line={whereLine}
              />
              {addingPlace !== null && (
                <PlaceSheet
                  basePath={placesPath}
                  sport={sport}
                  initialName={addingPlace}
                  onClose={() => setAddingPlace(null)}
                  onSaved={place => {
                    setAddingPlace(null);
                    setFreshPlaces(prev => (prev && !prev.some(p => p.id === place.id) ? [...prev, place] : prev));
                    setWhere(pickPlace(where, place));
                    void refresh();
                  }}
                />
              )}
              {managingPlaces && (
                <ManagePlacesSheet
                  basePath={placesPath}
                  sport={sport}
                  places={placeBook}
                  onClose={() => setManagingPlaces(false)}
                  onChanged={moved => { void refreshPlaces(); void refresh(); if (moved) setSaveError(''); }}
                />
              )}
            </section>

            {/* WHO — games only */}
            {needsOpponent(form.eventType) && (
              <section className={styles.formSection}>
                <div className={styles.formSectionGrid}>
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="event-opponent">Opponent</label>
                    {/* The book's door (Opponent Picker D1–D5, 2026-09-21): type to find an opponent the team has
                        met, pick to take the book's SPELLING — the game still holds a name and nothing else. */}
                    <OpponentCombobox
                      value={form.opponent}
                      onChange={text => setForm(f => ({ ...f, opponent: text }))}
                      entries={bookEntries}
                      clubSpellings={clubSpellings}
                      onOpen={loadBook}
                    />
                  </div>
                  <div className={styles.field}>
                    {/* A one-value form field is a dropdown (owner convention 2026-08-22) — this was
                        the portal's last segmented row inside a form. */}
                    <label className={styles.label} htmlFor="event-home-away">Home / Away</label>
                    {/* On the team's own club time the game is the team's home game (the save makes it one), so the side is read, never chosen. */}
                    <select id="event-home-away" className={styles.select} value={ownTimeEventId ? 'home' : form.homeAway} disabled={!!ownTimeEventId} onChange={e => setForm(f => ({ ...f, homeAway: e.target.value }))}>
                      {/* An imported game can hold no side (a blank Home/Away cell). Without this row the
                          browser paints "Home" over an empty value — the old segmented control showed
                          nothing selected, and so does this (/review 2026-09-21). */}
                      {!form.homeAway && <option value="">—</option>}
                      {HOME_AWAY_CHOICES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                  </div>
                </div>
                <p className={styles.formHint}>{ownTimeEventId ? CLUB_TIME_WORDS.ownTimeHome : <>Sets your dugout printout (&ldquo;@&rdquo; vs &ldquo;vs&rdquo;) and which side your win/loss counts on.</>}</p>
                {/* "This is a scrimmage" — ONE line, the same shape as Repeat weekly, no hint under it
                    (owner, 2026-09-20: "this is a scrimmage is enough"). A Game only (D3); on add and
                    on edit, before or after a result; what it means lives in the help article. */}
                {form.eventType === 'league_game' && (
                  <label className={styles.formCheck}>
                    <input type="checkbox" checked={form.isScrimmage} onChange={e => setForm(f => ({ ...f, isScrimmage: e.target.checked }))} />
                    <span>This is a scrimmage</span>
                  </label>
                )}
              </section>
            )}

            {/* THE DATES — after Where and Who, the last thing before More and Save (owner 2026-10-11, Ask 5): the list
                adds up everything above it — the dates from When, each date's mark from Venue, and on a game series
                each date's opponent after the Opponent field that fills a blank one. Above Venue, the marks appeared
                over the box just picked from (on a phone, already scrolled away). Add's and an edit's alike. */}
            {dateList && <section className={styles.formSection}>{dateList}</section>}
            </>
            )}

            {/* EVERYTHING OPTIONAL — one disclosure instead of four always-open sections
                (Batch 2, P0 #8). Children stay mounted while collapsed, so link validation still
                runs and `resourcesInvalid` still blocks Save; the toggle's summary says so, since
                a disabled Save with no visible reason is worse than a longer form. `defaultOpen`
                is mount-only, so editing an event that already carries any of these opens the
                group once and never fights the coach's own toggle afterwards. */}
            <CoachFormDisclosure
              label={editingMirrored
                ? `More — ${fieldNounFor(sport).toLowerCase()}, uniform, tags, links, notes`
                : needsOpponent(form.eventType) ? 'More — uniform, tags, links, notes' : 'More — links, notes'}
              title="More"
              meta={eventDetailsSummary}
              defaultOpen={hasEventDetails}
            >
              {(editingMirrored || needsOpponent(form.eventType)) && (
                <div className={styles.formSectionGrid}>
                  {/* A mirrored game's venue is the organizer's, so its WHERE row isn't on this form; the coach can
                      still note which facility the team is on, under the sport's own word. */}
                  {editingMirrored && (
                    <div className={styles.field}>
                      <label className={styles.label} htmlFor="event-facility-note">{fieldNounFor(sport)}</label>
                      <input
                        id="event-facility-note"
                        className={styles.input}
                        value={form.fieldNumber}
                        maxLength={40}
                        onChange={e => setForm(f => ({ ...f, fieldNumber: e.target.value }))}
                        placeholder={`e.g. ${fieldNounFor(sport)} 2`}
                      />
                    </div>
                  )}
                  {needsOpponent(form.eventType) && (
                    <div className={styles.field}>
                      <label className={styles.label}>Uniform</label>
                      <input
                        className={styles.input}
                        value={form.uniform}
                        onChange={e => setForm(f => ({ ...f, uniform: e.target.value }))}
                        placeholder="e.g. Home whites"
                      />
                    </div>
                  )}
                </div>
              )}
              {/* Address LEFT this form (D8): a place or a club venue carries it. The one case it still shows is
                  an event from before the book that holds an address and neither — read it, edit it, or pick a
                  venue or place and let it carry the address from now on. Never on a mirrored game. */}
              {legacyAddress && (
                <div className={styles.field}>
                  <label className={styles.label}>Address</label>
                  <input
                    className={styles.input}
                    value={form.locationAddress}
                    onChange={e => setForm(f => ({ ...f, locationAddress: e.target.value }))}
                  />
                  <p className={styles.formHint}>From before places — pick a venue or add a place above and it carries the address from now on.</p>
                </div>
              )}
              {/* TAGS — a coach's own vocabulary ("Rivalry", "Top in the province"); games only.
                  One Tag Idiom P2 (2026-09-01): the hand-rolled toggle-chip picker became the
                  shared combobox every money form uses — one picker, one grammar — and the text
                  link retired for the door INSIDE the picker (owner ruling: doors live where
                  minting lives). That also ends the door-gating defect (a link shown for
                  org-only teams, opening an empty manager) and this screen's use of the
                  colliding `.tagChip` toggle pill. Pays off later in Season Review's "vs tag"
                  report. */}
              {needsOpponent(form.eventType) && (
                <section className={styles.formSubGroup}>
                  <h4 className={styles.formSectionTitle}>Tags</h4>
                  <TagSearchCombobox
                    library={teamTags}
                    selectedIds={validFormTagIds}
                    onChange={ids => setForm(f => ({ ...f, tagIds: ids }))}
                    onCreate={createGameTag}
                    manage={{
                      teamId,
                      basePath: `/api/coaches/${orgSlug}/teams/${teamId}/tags`,
                      ...GAME_TAG_MANAGE,
                      countNoun: n => `on ${n} game${n === 1 ? '' : 's'}`,
                    }}
                    onManageChanged={() => { void refresh(); }}
                  />
                  {tagError && <p className={styles.errorText}>{tagError}</p>}
                </section>
              )}

              {/* LINKS / RESOURCES — labelled URLs (drill video, rules, field map, flyer). */}
              <section className={styles.formSubGroup}>
                <h4 className={styles.formSectionTitle}>Links</h4>
                {form.resources.length === 0 && (
                  <p className={styles.formHint}>Attach labelled links — a drill video, rules page, field map, or doc. They open in a new tab.</p>
                )}
                {form.resources.map((r, i) => {
                  const hint = resourceHint(form.eventType);
                  const badUrl = r.url.trim() !== '' && !isValidResourceUrl(r.url);
                  return (
                    <div key={i} className={styles.resourceRow}>
                      <input
                        className={styles.input}
                        value={r.label}
                        onChange={e => updateResource(i, { label: e.target.value })}
                        placeholder={hint.label}
                        maxLength={120}
                        aria-label="Link label"
                      />
                      <input
                        className={styles.input}
                        style={badUrl ? { borderColor: 'var(--danger)' } : undefined}
                        value={r.url}
                        onChange={e => updateResource(i, { url: e.target.value })}
                        placeholder={hint.url}
                        inputMode="url"
                        aria-label="Link URL"
                      />
                      <button type="button" className={styles.resourceRemove} onClick={() => removeResource(i)} aria-label="Remove link">
                        <X size={15} />
                      </button>
                    </div>
                  );
                })}
                {resourcesInvalid && <p className={styles.errorText}>Each link needs a label and a valid web address (http/https).</p>}
                {form.resources.length < MAX_EVENT_RESOURCES ? (
                  <button type="button" className={styles.btnSecondary} onClick={addResource}>+ Add link</button>
                ) : (
                  <p className={styles.formHint}>Up to {MAX_EVENT_RESOURCES} links per event.</p>
                )}
              </section>

              {/* NAME — demoted from the headline: games (and the rest) auto-name from their
                  type + opponent, so a custom label is an optional override, not a title field.
                  A mirrored game is named for its tournament and keeps that name. */}
              {!restricted && (
                <div className={styles.field}>
                  <label className={styles.label}>Name</label>
                  <input
                    className={styles.input}
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder={needsOpponent(form.eventType)
                      ? `Auto: ${deriveGameName(form.eventType, form.opponent || 'opponent', sideShown)}`
                      : `Auto: ${EVENT_NAME_PREFIX[form.eventType]}`}
                  />
                  <p className={styles.formHint}>
                    {needsOpponent(form.eventType)
                      ? 'Leave blank to name it from the opponent (e.g. “vs Lady Jays”, or “@ Lady Jays” away).'
                      : 'Leave blank to use the default name.'}
                  </p>
                </div>
              )}

              {/* NOTES */}
              <div className={styles.field}>
                <label className={styles.label}>Notes</label>
                <textarea className={styles.textarea} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} placeholder="Anything the team should know" />
              </div>
            </CoachFormDisclosure>
          </div>

          <QuestionReason className={styles.errorText}>{saveError}</QuestionReason>
      </QuestionShell>
    </>
  );
}
