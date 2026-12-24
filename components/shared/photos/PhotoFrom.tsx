'use client';
/**
 * WHERE A PHOTO IS FROM — the one row and the one list the coach's send and the club's upload both use (owner 2026-11-29;
 * drawing docs/projects/active/PHOTO_FROM_PICKER_DRAWINGS.html). It replaced a dropdown that ran a whole season's games
 * together as "vs Opponent · date": no search, no time to tell two games of a day apart.
 *
 *   · `usePhotoFrom(url)` — the choices, read from the server, with the three states a weak signal at the field makes real:
 *     loading (the host's Send waits), ready, and failed (said out loud, with Try again; the photos can still go under
 *     "No game"). It also holds which level the host's window is on, the form or the list.
 *   · `PhotoFromRow` — the picked choice in the form, its date and time under it, and Change.
 *   · `PhotoFromList` — the season, as a second level of the SAME window (never a window over it): "No game" first, then
 *     month bands, newest first, and a search box once the list is long. The host passes its own row list (the coaches
 *     portal's or the club admin's), so each room keeps its one row recipe.
 */
import {
  useCallback, useEffect, useRef, useState, type ComponentProps, type ComponentType, type MouseEventHandler, type ReactNode,
} from 'react';
import { Check } from 'lucide-react';
import LoadingState from '@/components/shared/LoadingState';
import SearchField from '@/components/shared/SearchField';
import { claimEscape } from '@/components/coaches/escapeOwnership';
import { useOrgTimeZone } from '@/components/shared/OrgTimeZoneContext';
import { useLatestRef } from '@/components/coaches/useLatestRef';
import {
  PHOTO_FROM_SEARCH_OVER, PHOTO_FROM_WORDS as W, PHOTO_NO_GAME_OPTION, fromDay, fromLine, fromTitle, type PhotoFromOption,
} from '@/lib/club-photo-words';
import { formatMonthYear } from '@/lib/timezone';
import css from './PhotoFrom.module.css';

/** A read that hasn't answered by now counts as failed: a stalled signal must not hold Send for good. */
const LOAD_LIMIT_MS = 15_000;

type Loaded = { options: PhotoFromOption[]; picked: string };

export interface PhotoFrom {
  status: 'loading' | 'ready' | 'failed';
  /** "No game" alone until the list arrives, and when it can't. */
  options: PhotoFromOption[];
  /** The choice the photos file under. */
  option: PhotoFromOption;
  /** True once a person has chosen; until then the server's pick stands. */
  byHand: boolean;
  /** The host's window is on the list level. */
  listing: boolean;
  openList: () => void;
  /** Back to the form with nothing changed. */
  closeList: () => void;
  /** Files under this choice, and back to the form. */
  choose: (value: string) => void;
  retry: () => void;
  /** True once, just after the list closed: the From row takes the keyboard back. */
  takeReturn: () => boolean;
}

/** `url` is the choices' address, or null while there is nothing to choose for (the window shut, no team picked). A new
 *  address (and null) forgets what was read, what was chosen and the list level. */
export function usePhotoFrom(url: string | null): PhotoFrom {
  const [attempt, setAttempt] = useState(0);
  const key = url === null ? null : `${attempt} ${url}`;
  const [read, setRead] = useState<{ key: string; data: Loaded | null; chosen?: string } | null>(null);
  const [listing, setListing] = useState(false);
  const returning = useRef(false);

  useEffect(() => {
    if (key === null || url === null) return;
    let live = true;
    const stop = new AbortController();
    const limit = window.setTimeout(() => stop.abort(), LOAD_LIMIT_MS);
    void fetch(url, { cache: 'no-store', signal: stop.signal })
      .then(r => (r.ok ? (r.json() as Promise<Loaded>) : null))
      .catch(() => null)
      .then(data => {
        window.clearTimeout(limit);
        if (live) setRead({ key, data: data?.options ? data : null });
      });
    return () => {
      live = false;
      window.clearTimeout(limit);
      stop.abort();
      returning.current = false;
      setRead(null);
      setListing(false);
    };
  }, [key, url]);

  const answer = read && read.key === key ? read : null;
  const status = !answer ? 'loading' : answer.data ? 'ready' : 'failed';
  const options = answer?.data?.options ?? [PHOTO_NO_GAME_OPTION];
  const wanted = answer?.chosen ?? answer?.data?.picked;
  const option = options.find(o => o.value === wanted) ?? PHOTO_NO_GAME_OPTION;

  const openList = useCallback(() => setListing(true), []);
  const closeList = useCallback(() => { returning.current = true; setListing(false); }, []);
  const choose = useCallback((value: string) => {
    setRead(r => r && { ...r, chosen: value });
    closeList();
  }, [closeList]);
  const retry = useCallback(() => setAttempt(a => a + 1), []);
  const takeReturn = useCallback(() => {
    const was = returning.current;
    returning.current = false;
    return was;
  }, []);

  return {
    status, options, option, byHand: answer?.chosen !== undefined, listing, openList, closeList, choose, retry, takeReturn,
  };
}

export function PhotoFromRow({
  from, loadingWords, failedWords, retryClassName, pickedHint = false, disabled = false,
}: {
  from: PhotoFrom;
  loadingWords: ComponentProps<typeof LoadingState>['label'];
  failedWords: string;
  /** The room's own secondary button. */
  retryClassName: string;
  /** "Picked for you." under a pick nobody has made by hand (the coach's send). */
  pickedHint?: boolean;
  disabled?: boolean;
}) {
  const row = useRef<HTMLButtonElement>(null);
  const timeZone = useOrgTimeZone();
  const { takeReturn } = from;
  useEffect(() => {
    // After the window has put the new level at its top and taken the keyboard in.
    const frame = window.requestAnimationFrame(() => { if (takeReturn()) row.current?.focus(); });
    return () => window.cancelAnimationFrame(frame);
  }, [takeReturn]);

  const words = (
    <span className={css.words}>
      <span className={css.title}>{fromTitle(from.option)}</span>
      <span className={css.line}>{fromLine(from.option, timeZone)}</span>
    </span>
  );
  const canChange = from.status === 'ready' && from.options.length > 1;
  const hint = from.status !== 'ready' ? null
    : from.options.length <= 1 ? W.noEvents
      : pickedHint && !from.byHand && from.option.kind !== 'none' ? W.pickedForYou : null;

  return (
    <div className={css.field} role="group" aria-label={W.label}>
      <span className={css.label}>{W.label}</span>
      {from.status === 'loading' ? (
        <div className={css.pick}><LoadingState inline label={loadingWords} /></div>
      ) : canChange ? (
        <button ref={row} type="button" className={`${css.pick} ${css.door}`} onClick={from.openList} disabled={disabled}>
          {words}
          <span className={css.change}>{W.change}</span>
        </button>
      ) : (
        <div className={css.pick}>{words}</div>
      )}
      {hint && <p className={css.hint}>{hint}</p>}
      {from.status === 'failed' && (
        <div className={css.failed} role="alert">
          <p>{failedWords}</p>
          <button type="button" className={retryClassName} onClick={from.retry} disabled={disabled}>{W.tryAgain}</button>
        </div>
      )}
    </div>
  );
}

/** The slice of a room's row list this needs: `CoachRowList` or `ClubRowList`, with its row and band. */
export interface PhotoFromKit {
  List: ComponentType<{ inset?: boolean; label?: string; children: ReactNode }>;
  Row: ComponentType<{ as: 'button'; title: ReactNode; caption?: ReactNode; trail?: ReactNode; onClick: MouseEventHandler<HTMLButtonElement> }>;
  Band: ComponentType<{ children: ReactNode }>;
}

export function PhotoFromList({ from, kit: { List, Row, Band }, room }: {
  from: PhotoFrom;
  kit: PhotoFromKit;
  room: 'coach' | 'admin';
}) {
  const [query, setQuery] = useState('');
  const timeZone = useOrgTimeZone();
  const box = useRef<HTMLDivElement>(null);
  const events = from.options.filter(o => o.kind !== 'none');
  const searches = events.length > PHOTO_FROM_SEARCH_OVER;
  const needle = query.trim().toLowerCase();
  // Searched as each row reads, so "vs Whitecliff" finds what "whitecliff" does.
  const shown = needle ? events.filter(o => fromTitle(o).toLowerCase().includes(needle)) : events;
  // "November", or "November 2026" once the season runs across a new year.
  const years = new Set(events.map(o => fromDay(o).slice(0, 4)).filter(Boolean));
  const monthOf = (o: PhotoFromOption): string => {
    const day = fromDay(o);
    const named = day ? formatMonthYear(day) : '';
    return years.size > 1 ? named : named.split(' ')[0];
  };

  // Escape clears a filled search box, else goes back to the photos. It never closes the window from here: the coach's
  // send keeps nothing once closed. Taken in the capture phase, so it is claimed before the window's floor reads it.
  const escape = useLatestRef({ query, close: from.closeList });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.isComposing) return;
      const panel = box.current?.closest('[data-kit-dialog]');
      // A question asked over this level (the club's "Close without saving?") answers its own Escape, and so does
      // anything standing outside this window.
      if (!panel || panel.hasAttribute('data-asking')) return;
      if (e.target instanceof Element && e.target !== document.body && !panel.contains(e.target)) return;
      claimEscape(e);
      if (escape.current.query !== '') setQuery('');
      else escape.current.close();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [escape]);

  // Opens on the picked choice: taking the keyboard there also brings a far-down game into view.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      box.current?.querySelector('[data-picked]')?.closest('button')?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const row = (o: PhotoFromOption) => (
    <Row
      key={o.value}
      as="button"
      title={fromTitle(o)}
      caption={fromLine(o, timeZone)}
      trail={o.value === from.option.value
        ? <span className={css.check} data-picked=""><Check size={15} role="img" aria-label={W.picked} /></span>
        : undefined}
      onClick={() => from.choose(o.value)}
    />
  );

  return (
    <div ref={box} className={css.level}>
      {searches && (
        <div className={css.search}>
          <SearchField value={query} onChange={setQuery} label={W.search} room={room} layout="fill" />
        </div>
      )}
      <div className={css.list}>
        <List inset label={W.listTitle}>
          {row(PHOTO_NO_GAME_OPTION)}
          {shown.flatMap((o, i) => {
            const month = monthOf(o);
            const opens = month && (i === 0 || monthOf(shown[i - 1]) !== month);
            return [...(opens ? [<Band key={`band-${o.value}`}>{month}</Band>] : []), row(o)];
          })}
        </List>
      </div>
      {needle && shown.length === 0 && <p className={css.noMatch} role="status">{W.noMatch(query.trim())}</p>}
    </div>
  );
}
