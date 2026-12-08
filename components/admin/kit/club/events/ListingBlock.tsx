'use client';
/**
 * "ALSO ON THESE SCHEDULES" — the event window's section between Shown to and About it (Board Ready Stage 5, Part 2 Session
 * 3; Session 1 drawing tab 5; ruling 13, A 2026-11-27).
 *   · A tick row for each house league season running on the event's day, its pick "Divisions All ▾", and "Rep teams", its
 *     pick "Teams All ▾" — the shipped multi-pick, greyed until its row is ticked. Ticking a row sets it to All; nothing is
 *     ticked by default. On a phone each pick opens below itself, as it does everywhere.
 *   · It decides where the event is LISTED, never who may see it (the hint says so; Shown to decides that).
 * Adding, the host keeps the listing and sends it with "Add event"; editing, each change shows at once and saves behind it
 * (`onChange` is the host's PUT, one at a time), as a field-time tick does.
 */
import { useEffect, useState } from 'react';
import MultiSelectDropdown from '@/components/coaches/MultiSelectDropdown';
import ck from '../ClubKit.module.css';
import { moneyFetch } from '@/lib/money-fetch';
import { LISTING_WORDS as L, type EventListing, type ListingOptions } from '@/lib/club-event-listing';
import { picksFromLevels, teamPickOptions } from '@/lib/team-order';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';
import css from './Events.module.css';

export type ListingRead = { options: ListingOptions; listing: EventListing };

/** The section's read: adding, the options on the typed day; editing, the event's options and its stored listing. */
export function useListingOptions(slug: string, ask: { day: string | null } | { eventId: string } | null, reloadKey = 0) {
  const [read, setRead] = useState<ListingRead | null>(null);
  const [failed, setFailed] = useState(false);
  const key = !ask ? '' : 'eventId' in ask ? `e|${ask.eventId}|${reloadKey}` : `d|${ask.day ?? ''}`;
  useEffect(() => {
    if (!ask || !slug) { setRead(null); setFailed(false); return; }
    const ctl = new AbortController();
    const q = new URLSearchParams({ orgSlug: slug, ...('eventId' in ask ? { eventId: ask.eventId } : ask.day ? { day: ask.day } : {}) });
    // A short pause, so typing a date reads once.
    const t = window.setTimeout(() => {
      moneyFetch<ListingRead>(`/api/admin/events/listing?${q}`, { signal: ctl.signal })
        .then(r => { if (r.ok) { setRead(r.data); setFailed(false); } else setFailed(true); })
        .catch(e => { if (!(e instanceof DOMException && e.name === 'AbortError')) setFailed(true); });
    }, 200);
    return () => { ctl.abort(); window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` is the ask
  }, [slug, key]);
  return { read, failed, setRead };
}

const idsOf = (v: 'all' | string[]): Set<string> => new Set(v === 'all' ? [] : v);
const pickOf = (next: Set<string>): 'all' | string[] => (next.size ? [...next] : 'all');

export default function ListingBlock({ options, listing, failed, error, onChange }: {
  options: ListingOptions | null;
  listing: EventListing;
  failed: boolean;
  error?: string | null;
  onChange: (next: EventListing) => void;
}) {
  if (failed) return <p className={`${ck.hint} ${css.listingBlock}`} role="alert">{L.loadFailed}</p>;
  if (!options) return null;
  const nothing = options.seasons.length === 0 && options.repTeams.length === 0;
  const seasonOf = (id: string) => listing.seasons.find(s => s.seasonId === id);
  const setSeason = (id: string, divisionIds: 'all' | string[] | null) => {
    const rest = listing.seasons.filter(s => s.seasonId !== id);
    onChange({ ...listing, seasons: divisionIds === null ? rest : [...rest, { seasonId: id, divisionIds }] });
  };

  return (
    <fieldset className={`${css.choices} ${css.listingBlock}`} aria-describedby="ev-listing-hint">
      <legend className={css.sectionHead}>{L.head}</legend>
      {nothing ? <p className={`${ck.hint} ${css.listingWide}`}>{L.nothing}</p> : (
        <div className={css.listingRows}>
          {options.seasons.map(s => {
            const picked = seasonOf(s.id);
            return (
              <div key={s.id} className={css.listingRow}>
                <label className={css.listingTick}>
                  <input type="checkbox" checked={!!picked} onChange={e => setSeason(s.id, e.target.checked ? 'all' : null)} />
                  <span>{s.name}</span>
                </label>
                <MultiSelectDropdown label={L.divisions} allLabel={L.all} disabled={!picked}
                  options={s.divisions.map(d => ({ id: d.id, label: d.name }))}
                  selected={idsOf(picked?.divisionIds ?? 'all')}
                  onChange={next => setSeason(s.id, pickOf(next))} />
              </div>
            );
          })}
          {options.repTeams.length > 0 && (
            <div className={css.listingRow}>
              <label className={css.listingTick}>
                <input type="checkbox" checked={listing.repTeams !== null}
                  onChange={e => onChange({ ...listing, repTeams: e.target.checked ? 'all' : null })} />
                <span>{L.repTeams}</span>
              </label>
              <MultiSelectDropdown label={L.teams} allLabel={L.all} disabled={listing.repTeams === null}
                findable headCount={TW.levelTeamCount}
                options={teamPickOptions(picksFromLevels(options.repTeams.map(t => ({ id: t.id, name: t.name, levelId: t.levelId ?? null, level: t.level ?? null }))), TW.noLevel)}
                selected={idsOf(listing.repTeams ?? 'all')}
                onChange={next => onChange({ ...listing, repTeams: pickOf(next) })} />
            </div>
          )}
        </div>
      )}
      <p className={`${ck.hint} ${css.listingWide}`} id="ev-listing-hint">{L.hint}</p>
      {error && <p className={`${css.fieldError} ${css.listingWide}`} role="alert">{error}</p>}
    </fieldset>
  );
}
