'use client';
/**
 * THE VENUE BOX WHERE ONLY A LIBRARY VENUE WILL DO (owner, 2026-12-01): a club event (Board Ready Stage 5, ask 10), a
 * permit's block of time (Scheduling end to end S1·2) and house league's own time (Stage 6). It is the one Venue field's
 * box and list (`components/venue/WhereField.tsx`, Club Tier 6a Ask 13) — type to find by name or address, "Club venues"
 * over the same rows, every match listed — with two differences, because the booking must stand on a venue in the
 * library: typed words are never saved (leaving the box puts the chosen venue back, unless they spell a venue's whole
 * name), and there is no facility box (a permit and own time tick several, beside it).
 *
 * "＋ Add a venue" is the list's foot, pinned under the scrolling venues, where the host passes `onAddVenue` (it raises
 * the library's own Add venue window over itself); the permit's edit form passes none. A stored booking whose venue was archived since keeps it, shown as
 * chosen. The list opens on a press, on typing or on ↓ — never on focus alone, so a window that puts the keyboard here,
 * or hands it back after Add venue, doesn't drop the list over itself.
 */
import { useEffect, useRef, useState } from 'react';
import { claimEscape } from '@/components/coaches/escapeOwnership';
import { CLUB_VENUES, ClubVenueText, FIND_A_VENUE } from '@/components/venue/WhereField';
import list from '@/components/venue/WhereField.module.css';
import ck from '../ClubKit.module.css';
import { filterPlaces, matchPlace } from '@/lib/coach-places';
import { useFieldMenu } from '@/lib/overlay-hooks';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import type { ClubVenueOption } from '@/lib/types';

export default function VenuePicker({ id, venues, value, current, onChange, onAddVenue, invalid, describedBy }: {
  id: string;
  /** The venues offered — the club's active ones. */
  venues: readonly ClubVenueOption[];
  value: string;
  /** The stored booking's venue, when it is no longer offered (archived since). */
  current?: { id: string; name: string } | null;
  onChange: (venueId: string) => void;
  /** "＋ Add a venue" at the list's foot; without it the foot is absent. */
  onAddVenue?: () => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [open, setOpen] = useState(false);
  /** What is being typed; null = the box reads the chosen venue's name. */
  const [query, setQuery] = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const picked = venues.find(v => v.id === value) ?? (current && current.id === value ? current : null);
  const matches = filterPlaces(venues, query ?? '');
  // The arrow keys walk the venues, then "＋ Add a venue".
  const addIdx = matches.length;
  const rows = matches.length + (onAddVenue ? 1 : 0);
  const listShown = open && (venues.length > 0 || !!onAddVenue);

  function close() { setOpen(false); setQuery(null); setActiveIdx(-1); }
  // The field scrolled out of sight: the list goes, what is typed stays (the keyboard is still in the box).
  useFieldMenu(listShown, inputRef, listRef, () => { setOpen(false); setActiveIdx(-1); });
  // Every venue is listed, so the highlighted row can sit below the fold: keep it in view.
  useEffect(() => {
    if (activeIdx < 0) return;
    const on = listRef.current?.querySelector('[aria-selected="true"]');
    // The foot row is pinned in view already: scrolling to it would only move the venues.
    if (on && !on.closest('[data-foot]')) on.scrollIntoView({ block: 'nearest' });
  }, [activeIdx, query]);
  // Back to reading the chosen venue with the keyboard still in the box (a pick, Escape): the name is selected, so the
  // next keystroke starts a search instead of adding to it.
  useEffect(() => {
    const box = inputRef.current;
    if (query === null && !open && box && document.activeElement === box) box.select();
  }, [query, open, picked?.name]);

  /** Only a change is reported: re-picking the venue already chosen must not clear the facilities ticked beside it. */
  function pick(venueId: string) {
    if (venueId !== value) onChange(venueId);
    close();
  }
  function add() { close(); onAddVenue?.(); }
  /** Leaving the box: a venue's whole name typed picks it; anything else puts the chosen venue back. */
  function leave() {
    const exact = matchPlace(venues, query);
    if (exact) pick(exact.id);
    else close();
  }
  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    // An input method's own Enter and Escape are its to read.
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActiveIdx(i => Math.min(i + 1, rows - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      if (!open) return;
      e.preventDefault();
      if (matches[activeIdx]) pick(matches[activeIdx].id);
      else if (onAddVenue && activeIdx === addIdx) add();
      else close();
    } else if (e.key === 'Escape' && (listShown || query !== null)) {
      claimEscape(e);
      close();
    }
  }
  /** A row of the list. Never a Tab stop: leaving the box closes the list, and Tab must reach the next field. */
  const option = (i: number) => ({
    type: 'button' as const, role: 'option', tabIndex: -1, id: `${id}-opt-${i}`, 'aria-selected': i === activeIdx,
  });
  const optClass = (i: number, extra = '') => `${list.opt} ${extra} ${i === activeIdx ? list.optActive : ''}`;

  return (
    <div className={list.combo} data-escape-owner={listShown || query !== null ? '' : undefined}>
      <input
        ref={inputRef}
        id={id}
        className={ck.input}
        value={query ?? picked?.name ?? ''}
        placeholder={FIND_A_VENUE}
        autoComplete="off"
        role="combobox"
        aria-expanded={listShown}
        aria-controls={listShown ? `${id}-list` : undefined}
        aria-autocomplete="list"
        aria-activedescendant={listShown && activeIdx >= 0 ? `${id}-opt-${activeIdx}` : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onFocus={e => { if (query === null) e.currentTarget.select(); }}
        onClick={e => {
          if (query === null) e.currentTarget.select();
          setOpen(true);
        }}
        onChange={e => {
          const text = e.target.value;
          setQuery(text);
          setOpen(true);
          // Ready for Enter: the venue whose whole name is typed (what leaving the box would pick), else the first match.
          // "＋ Add a venue" is only ever chosen on purpose.
          const found = text.trim() ? filterPlaces(venues, text) : [];
          const exact = matchPlace(found, text);
          setActiveIdx(exact ? found.indexOf(exact) : found.length ? 0 : -1);
        }}
        // Switching browser tabs blurs the box but leaves the keyboard in it: half a name typed picks nothing yet.
        onBlur={e => { if (document.activeElement !== e.currentTarget) leave(); }}
        onKeyDown={onKeyDown}
      />
      {listShown && (
        // A press anywhere on the list (a row, a heading, its scrollbar) leaves the keyboard in the box.
        <div id={`${id}-list`} ref={listRef} role="listbox" aria-label={CLUB_VENUES} tabIndex={-1} className={list.list}
          onMouseDown={e => e.preventDefault()}>
          {matches.length > 0 && <div className={list.group}>{CLUB_VENUES}</div>}
          {matches.map((v, i) => (
            <button {...option(i)} key={v.id} className={optClass(i)} onClick={() => pick(v.id)}>
              <ClubVenueText venue={v} />
            </button>
          ))}
          {matches.length === 0 && venues.length > 0 && <p className={list.none} role="status">{W.window.noVenueMatch}</p>}
          {onAddVenue && (
            <div className={list.foot} role="presentation" data-foot>
              <button {...option(addIdx)} className={optClass(addIdx, list.optAct)} onClick={add}>
                {W.window.addVenue}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
