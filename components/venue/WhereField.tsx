'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, Ban, Clock, Info, MapPin, Plus, Settings2 } from 'lucide-react';
import { claimEscape } from '@/components/coaches/escapeOwnership';
import { facilityWordAt, fieldNounFor, surfaceLabel } from '@/lib/sports';
import { pluralize } from '@/lib/utils';
import { matchPlace } from '@/lib/coach-places';
import {
  pickClubFacility, pickClubVenue, pickPlace, pickedVenueKinds, typeVenue, venueListGroups,
  type WhereValue,
} from '@/lib/where-field';
import { VENUE_SOURCE_PILL, venueSourceLine } from '@/lib/venue-clash-words';
import { useFieldMenu } from '@/lib/overlay-hooks';
import { EVENTS_WORDS } from '@/lib/club-events-words';
import type { ClubVenueOption, RepTeamPlace } from '@/lib/types';
import pill from '@/components/shared/FilterPill.module.css';
import styles from './WhereField.module.css';

/**
 * ONE WAY TO SAY WHERE, ON EVERY FORM (Club Tier Stage 6a, Ask 13 with Asks 1–2, ratified 2026-10-08 — hub
 * K4MPu4ni53Ct7yrDcmWJd9 v64, specimens 1 and 7).
 *
 * Two fields, in this order, with these labels, everywhere an event's place is entered:
 *   **Venue** — a search box (type to find, by name or address). Its list is grouped: the program's venues first
 *     (the club's, read-only — a coach never edits the library), then a coach's own places ("Your places"), then
 *     whatever is typed, which saves as words and says it isn't checked. The list names every match and scrolls;
 *     under it, pinned, at most one foot row of the program's own (a coach's "＋ Add … as a place" while a new name
 *     is typed, else "Manage places…"); the field only renders a row its host passes.
 *   **The facility, under its own word** (never written in) — the picked club venue's facilities with "Not set"
 *     first, opening on the one this team used there last, labelled by the kinds the club recorded for them
 *     (`facilityWordAt`: "Field" at a dome, "Facility" where kinds mix — owner, 2026-10-11); for a typed venue or a
 *     coach's own place, a short typed box under the sport's word (Diamond / Court / Field — `fieldNounFor`).
 * The address belongs to the venue and is never typed on an event: one quiet line under Venue says where the name
 * came from — a pill wearing the tag chips' dot ("● Club venue  41 Lions Park Dr"). On a 640px window the two sit
 * on one row (1.5fr / 1fr); on a phone they stack, Venue above. The clash line (amber), a refusal (red) or the
 * quiet "isn't checked" line sits under the row — the host decides which, because only it knows its program's
 * rule (`WhereLine`).
 *
 * The host passes its own label / input / select / hint classes, so the two controls look like the fields beside
 * them on that form; this component owns the shape, the list and the line.
 */

/** The source pill's dot — the tag chips' own: blue the club's, olive the team's own. A typed name is neither: no dot. */
const SOURCE_DOT = { club: pill.tagComboDotOrg, place: pill.tagComboDotOwn } as const;

/** What a club's Venue box says before anything is typed — here and in the library-only picker (`VenuePicker`). */
export const FIND_A_VENUE = 'Type to find a venue…';
/** The heading over a club's own venues in that list. */
export const CLUB_VENUES = 'Club venues';

/**
 * A club venue's row in the Venue list: its name over its address and facility count — "6 fields" at the dome,
 * "3 diamonds" at the park, each venue counted in its own facilities' word. The library-only picker draws it too.
 */
export function ClubVenueText({ venue: v, sport }: { venue: ClubVenueOption; sport?: string | null }) {
  const word = facilityWordAt(v.facilities.flatMap(f => (f.kind ? [f.kind] : [])), sport).toLowerCase();
  const count = v.facilities.length ? pluralize(v.facilities.length, word, word === 'facility' ? 'facilities' : `${word}s`) : '';
  return (
    <span className={styles.optText}>
      <span className={styles.optName}>{v.name}</span>
      <span className={styles.optSub}>{[v.address, count].filter(Boolean).join(' · ')}</span>
    </span>
  );
}

export interface WhereFieldClasses {
  field?: string;
  label?: string;
  input?: string;
  select?: string;
  hint?: string;
}

export default function WhereField({
  idPrefix = 'where',
  sport,
  value,
  onChange,
  clubVenues,
  inClub,
  clubGroupLabel = CLUB_VENUES,
  places,
  usualFacilityByVenue,
  onOpen,
  onAddPlace,
  onManagePlaces,
  classes = {},
  line,
  footHint,
  disabled = false,
  venueLabel = 'Venue',
  facilityLabel,
  sourceLine,
  libraryOnly = false,
  onAddVenue,
}: {
  idPrefix?: string;
  /** The program's sport — the facility's word. */
  sport: string | null | undefined;
  value: WhereValue;
  onChange: (next: WhereValue) => void;
  /** The program's venues — the club's. Empty outside a club. */
  clubVenues: readonly ClubVenueOption[];
  /** A club with a Venue library: the Club venues group, and the quiet lines, exist only here. */
  inClub: boolean;
  clubGroupLabel?: string;
  /** A coach's own place book; absent on a form that has none (house league, a tryout day). */
  places?: readonly RepTeamPlace[];
  /** The facility this team used last at each club venue — the dropdown's opening pick. */
  usualFacilityByVenue?: Record<string, string>;
  /** The host's chance to re-read its book when the list opens (the place book's rule). */
  onOpen?: () => void;
  /** "＋ Add “…” as a place" — the coach's add sheet, opened by the host. */
  onAddPlace?: (name: string) => void;
  /** "Manage places…" — the coach's manager, opened by the host. */
  onManagePlaces?: () => void;
  classes?: WhereFieldClasses;
  /** The line under the row (a `WhereLine`), or nothing. */
  line?: ReactNode;
  /** A program's own note under the field (house league's "Set up your diamonds once"). */
  footHint?: ReactNode;
  disabled?: boolean;
  venueLabel?: string;
  /** Overrides the facility's word (only for a form whose label is not the bare noun, e.g. "Default diamond"). */
  facilityLabel?: string;
  /**
   * The quiet line under Venue in the host program's own words, in place of the club's pill line — a tournament says
   * where its venue came from ("Added in this tournament" / "From the club's Venue library", Tournament admin redesign
   * Stage 3, specimen 7). '' draws none. Absent, the field draws its own line, as built.
   */
  sourceLine?: string;
  /**
   * LIBRARY VENUES ONLY (Club seats Stage 1, ask 16, owner 2026-12-18): the club side's house league game and practice.
   * Typing only searches the club's venues and is never saved (leaving the box picks a venue whose whole name was typed,
   * else puts back what was there), as the club's VenuePicker does. A place typed before keeps showing, reads "Typed",
   * and saves untouched until a venue is chosen; its facility box is read-only. Off everywhere else (the coaches portal,
   * a tryout day, tournaments keep typed places, pinned by a test).
   */
  libraryOnly?: boolean;
  /** With `libraryOnly`: "＋ Add a venue" at the list's foot (ask 9), the host raising the library's Add venue window. */
  onAddVenue?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  /** `libraryOnly`: the search being typed (null = the box reads the booking's own place). Never the value. */
  const [typing, setTyping] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // The sport's word: a typed venue's or a coach's own place's box. A club venue's facilities are said in their own.
  const noun = fieldNounFor(sport);
  const q = value.location.trim();
  // While a picked venue's name sits in the box unchanged, the list offers everything again (the place book's rule).
  const query = libraryOnly ? (typing ?? '').trim() : value.source === 'club' || value.source === 'place' ? '' : q;
  const listsClub = inClub || libraryOnly;
  const { venues, places: placeRows } = useMemo(
    () => venueListGroups({ inClub: listsClub, clubVenues, places, query }),
    [listsClub, clubVenues, places, query],
  );
  const exactPlace = places ? matchPlace(places, q) : null;
  const canAdd = !libraryOnly && !!onAddPlace && q.length > 0 && !exactPlace && value.source !== 'club';

  // One flat list for the arrow keys: venues, places, then the foot row.
  type Opt = { kind: 'venue'; venue: ClubVenueOption } | { kind: 'place'; place: RepTeamPlace } | { kind: 'add' } | { kind: 'manage' } | { kind: 'addVenue' };
  // ONE foot row, pinned under the scrolling list: "Add …" while the typed name is no place of theirs, else "Manage
  // places…" (clearing the box brings it back).
  const foot: Opt | null = libraryOnly
    ? (onAddVenue ? { kind: 'addVenue' } : null)
    : canAdd ? { kind: 'add' } : onManagePlaces ? { kind: 'manage' } : null;
  const opts: Opt[] = [
    ...venues.map(venue => ({ kind: 'venue' as const, venue })),
    ...placeRows.map(place => ({ kind: 'place' as const, place })),
    ...(foot ? [foot] : []),
  ];
  const hasList = opts.length > 0;
  // The list hangs over the window the field sits in, never cut off by it (§80 ruling; see the hook). Found 2026-10-09
  // (§284): flipped above the field in the coach's Add practice window, its top rows ran under the window's own top.
  const listShown = open && !disabled && hasList;
  useFieldMenu(listShown, inputRef, listRef, () => { setOpen(false); setActiveIdx(-1); });
  // The whole book is listed, so the arrow keys' row can sit below the fold: keep it in view.
  useEffect(() => {
    if (activeIdx < 0) return;
    const on = listRef.current?.querySelector('[aria-selected="true"]');
    // The foot row is pinned in view already: scrolling to it would only move the venues.
    if (on && !on.closest('[data-foot]')) on.scrollIntoView({ block: 'nearest' });
  }, [activeIdx]);

  const pickedVenue = value.source === 'club' && value.orgVenueId ? clubVenues.find(v => v.id === value.orgVenueId) ?? null : null;
  // The label follows the picked venue's facilities ("Field" at a dome, "Facility" where kinds mix — owner, 2026-10-11).
  const facLabel = facilityLabel ?? facilityWordAt(pickedVenueKinds(value, clubVenues), sport);

  function openList() {
    if (!open) onOpen?.();
    setOpen(true);
  }
  function close() { setOpen(false); setActiveIdx(-1); setTyping(null); }
  function choose(o: Opt) {
    // Re-picking the venue already chosen keeps its facility (libraryOnly: the box only ever searched).
    if (o.kind === 'venue') {
      if (!(libraryOnly && value.source === 'club' && value.orgVenueId === o.venue.id)) {
        onChange(pickClubVenue(o.venue, usualFacilityByVenue?.[o.venue.id] ?? null));
      }
    }
    else if (o.kind === 'place') onChange(pickPlace(value, o.place));
    else if (o.kind === 'add') onAddPlace?.(q);
    else if (o.kind === 'addVenue') onAddVenue?.();
    else onManagePlaces?.();
    close();
  }
  /** `libraryOnly`, leaving the box: a venue's whole name typed picks it; anything else puts back what was there. */
  function leaveLibraryBox() {
    const exact = typing !== null ? matchPlace(clubVenues, typing) : null;
    if (exact) choose({ kind: 'venue', venue: exact });
    else close();
  }
  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) openList();
      setActiveIdx(i => Math.min(i + 1, opts.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      if (!open) return;
      e.preventDefault();
      if (activeIdx >= 0 && opts[activeIdx]) choose(opts[activeIdx]);
      // A library-only box: Enter does what leaving it does (a venue's whole name typed picks it), never drops the words.
      else if (libraryOnly) leaveLibraryBox();
      else close();
    } else if (e.key === 'Escape' && open) {
      claimEscape(e);
      close();
    }
  }

  const under = sourceLine !== undefined
    ? { pill: null, rest: sourceLine }
    : venueSourceLine(value.source, value.locationAddress, inClub);
  const venueId = `${idPrefix}-venue`;
  const facilityId = `${idPrefix}-facility`;
  // Each row's place in the flat list the arrow keys walk: venues, places, then the foot row.
  const placeStart = venues.length;
  const footIdx = placeStart + placeRows.length;
  const row = (i: number, o: Opt, body: ReactNode, extra?: string) => {
    return (
      <button
        type="button"
        key={o.kind === 'venue' ? `v:${o.venue.id}` : o.kind === 'place' ? `p:${o.place.id}` : o.kind}
        role="option"
        aria-selected={i === activeIdx}
        className={`${styles.opt} ${extra ?? ''} ${i === activeIdx ? styles.optActive : ''}`}
        onMouseDown={e => e.preventDefault()}
        onClick={() => choose(o)}
      >
        {body}
      </button>
    );
  };

  return (
    <div className={styles.where}>
      <div className={styles.row}>
        <div className={`${classes.field ?? ''} ${styles.venueCol}`} data-escape-owner={open ? '' : undefined}>
          <label className={classes.label} htmlFor={venueId}>{venueLabel}</label>
          <div className={styles.combo}>
            <input
              ref={inputRef}
              id={venueId}
              className={classes.input}
              value={libraryOnly ? (typing ?? value.location) : value.location}
              placeholder={listsClub ? FIND_A_VENUE : places ? 'Type to find or add a place…' : 'Type a venue'}
              autoComplete="off"
              role="combobox"
              aria-expanded={open && hasList}
              aria-controls={`${venueId}-list`}
              disabled={disabled}
              onChange={e => {
                if (libraryOnly) setTyping(e.target.value);
                else onChange(typeVenue(value, e.target.value));
                openList(); setActiveIdx(-1);
              }}
              // A library-only box opens on a press, typing or ↓, never on focus alone (as the club's VenuePicker): the Add venue
              // window hands the keyboard back here, and the list must not drop over the form by itself.
              onFocus={() => { if (!libraryOnly && (hasList || listsClub || places)) openList(); }}
              onClick={() => { if (libraryOnly) openList(); }}
              // Library-only: settled AT the blur, so a Save pressed straight after reads the venue picked (the list's rows
              // keep the keyboard in the box on a press). Switching browser tabs blurs but leaves the keyboard here: no pick.
              onBlur={e => {
                if (!libraryOnly) { setTimeout(close, 150); return; }
                if (document.activeElement !== e.currentTarget) leaveLibraryBox();
              }}
              onKeyDown={onKeyDown}
            />
            {listShown && (
              <div id={`${venueId}-list`} ref={listRef} role="listbox" className={styles.list}
                // Library-only: a press on a heading or the scrollbar keeps the keyboard in the box (blur settles the pick).
                onMouseDown={libraryOnly ? e => e.preventDefault() : undefined}>
                {venues.length > 0 && <div className={styles.group}>{clubGroupLabel}</div>}
                {venues.map((v, vi) => row(vi, { kind: 'venue', venue: v }, <ClubVenueText venue={v} sport={sport} />))}
                {placeRows.length > 0 && <div className={styles.group}>Your places</div>}
                {placeRows.map((p, pi) => {
                  const n = p.count ?? 0;
                  // A same-named place reads like any other place: the group header says whose it is, and picking it says
                  // it isn't checked (owner, 2026-10-09 — "Your own place · not checked for clashes" here was clutter).
                  const sub = [p.address, surfaceLabel(sport, p.fieldNumber)].filter(Boolean).join(' · ');
                  return row(placeStart + pi, { kind: 'place', place: p }, (
                    <>
                      <span className={styles.optText}>
                        <span className={styles.optName}>{p.name}</span>
                        {sub && <span className={styles.optSub}>{sub}</span>}
                      </span>
                      {n > 0 && <span className={styles.optCount}>{n} {n === 1 ? 'event' : 'events'}</span>}
                    </>
                  ));
                })}
                {foot && (
                  <div className={styles.foot} role="presentation" data-foot>
                    {foot.kind === 'addVenue'
                      ? row(footIdx, foot, <>{EVENTS_WORDS.window.addVenue}</>, styles.optAct)
                      : foot.kind === 'add'
                      ? row(footIdx, foot, <><Plus size={14} aria-hidden /> Add “{q}” as a place</>, styles.optAct)
                      : row(footIdx, foot, <><Settings2 size={14} aria-hidden /> Manage places…</>, styles.optFoot)}
                  </div>
                )}
              </div>
            )}
          </div>
          {(under.pill || under.rest) && (
            <p className={`${classes.hint ?? ''} ${styles.under}`}>
              {under.pill && (
                <span className={styles.sourcePill}>
                  {under.pill !== 'typed' && <span className={`${pill.tagComboDot} ${SOURCE_DOT[under.pill]}`} aria-hidden />}
                  {VENUE_SOURCE_PILL[under.pill]}
                </span>
              )}
              {under.rest && <span className={styles.underRest}>{under.rest}</span>}
            </p>
          )}
        </div>

        <div className={`${classes.field ?? ''} ${styles.facilityCol}`}>
          <label className={classes.label} htmlFor={facilityId}>{facLabel}</label>
          {value.source === 'club' ? (
            <select
              id={facilityId}
              className={classes.select}
              value={value.orgVenueFacilityId ?? ''}
              disabled={disabled || !pickedVenue?.facilities.length}
              onChange={e => onChange(pickClubFacility(value, pickedVenue, e.target.value || null))}
            >
              <option value="">Not set</option>
              {(pickedVenue?.facilities ?? []).map(f => (
                <option key={f.id} value={f.id}>{surfaceLabel(sport, f.name) || f.name}</option>
              ))}
              {/* A booking on an ARCHIVED venue (Club Tier 6b): the list no longer carries the venue, so its facilities
                  are unknown here — show the booking's own, fixed (the box is greyed), never a "Not set" that isn't true. */}
              {!pickedVenue && value.orgVenueFacilityId && (
                <option value={value.orgVenueFacilityId}>{surfaceLabel(sport, value.fieldNumber) || value.fieldNumber}</option>
              )}
            </select>
          ) : (
            <input
              id={facilityId}
              className={classes.input}
              value={value.fieldNumber}
              maxLength={40}
              placeholder={libraryOnly ? '' : `e.g. ${noun} 2`}
              // libraryOnly: a place typed before keeps its own facility words, read-only (changing means choosing a venue).
              disabled={disabled || libraryOnly}
              onChange={e => onChange({ ...value, fieldNumber: e.target.value })}
            />
          )}
        </div>
      </div>
      {line}
      {footHint}
    </div>
  );
}

/**
 * The line under the place row (Asks 3–5): amber `warn` ("Diamond 2 is booked by …"), the softer `busy` ("Lions
 * Park is busy then …", its mark still amber), red `refuse` (house league's own rule, before Create), or the quiet
 * `quiet` ("Not one of the club’s venues, so it isn’t checked for clashes."). One shape, four inks. `lead` is bold.
 * `mark="clock"` is the permit's quiet line (Club Tier Stage 10a, Ask 3 — "Outside the club’s permit for Diamond 2:
 * Oct 12 is a date off …", specimen 3):the quiet ink with a clock, because it is about the TIME the club holds, not the place. It sits under
 * an amber line when both show, never merged into it. `door` follows the sentence (house league's "See the permit").
 * `mark="info"` is a fact about what a press will do, neither a place nor a time (Tournament follow-up A2, owner
 * 2026-12-01: the line under the tournament game window's Cancel game / Delete game, and under Reinstate game).
 */
export function WhereLine({ tone, lead, rest, mark, door }: {
  tone: 'warn' | 'busy' | 'refuse' | 'quiet'; lead?: string; rest?: string; mark?: 'clock' | 'info'; door?: ReactNode;
}) {
  const Icon = mark === 'clock' ? Clock : mark === 'info' ? Info : tone === 'refuse' ? Ban : tone === 'quiet' ? MapPin : AlertTriangle;
  return (
    <p className={`${styles.line} ${styles[`line_${tone}`]}`} role={tone === 'refuse' ? 'alert' : 'status'}>
      <Icon size={15} aria-hidden className={styles.lineIcon} />
      <span>{lead ? <b>{lead}</b> : null}{rest}{door ? <> {door}</> : null}</span>
    </p>
  );
}
