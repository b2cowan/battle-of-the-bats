'use client';
/**
 * SPONSORSHIPS › SPONSORS — THE ONE SPONSOR LIST (Board Ready Stage 6, Part 1; round 1 tab 8, asks 1 and 11). Restyled
 * from the shipped list (a logo thumbnail, the name, a caption, the Ended chip, ended rows dimmed): each caption names
 * the places (one or two by name, three or more as a count — Public tournament pages §7a ruling 8) and the last day; a place a deal set wears "Deal". Two bands, Showing and Not showing. The list holds 100;
 * the home strip shows 20, and the foot says how many of them are used.
 *
 * `SponsorsList` is the list itself: a tournament-only organization's Sponsors page (Public tournament pages Part 3, ruling 2)
 * renders it with `tournamentsOnly` — "Shows on" offers only its tournaments, and it has no home page to count.
 */
import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, ClubSection } from '../RepKit';
import { TabActions } from '../PlaceFrame';
import ck from '../ClubKit.module.css';
import { SPONSORSHIPS_WORDS as W } from '@/lib/club-sponsorships-words';
import { formatStoredDate } from '@/lib/timezone';
import { homePlacesShowing, lastDayOf, placesNamed, placeShowsNow, showsOnlyWhereHidden, SPONSOR_LIST_MAX, sponsorHasDeal, sponsorShowing, type ClubSponsor } from '@/lib/club-sponsorships';
import type { CountingLine } from '@/lib/club-sponsor-counting';
import { useSponsorships, type PlaceTargets, type SponsorListRead } from './api';
import SponsorWindow from './SponsorWindow';
import SponsorThumb from './SponsorThumb';
import LoadingState from '@/components/shared/LoadingState';
import SearchField from '@/components/shared/SearchField';
import css from './Sponsorships.module.css';

const day = (d: string) => formatStoredDate(d, { withYear: true });

/**
 * Stage 5 (5C, drawing tab 8): a place shows when it is up today AND its page can show it — a tournament place only on a
 * plan that shows sponsors on tournament pages (`placeShowsNow`). Up only where its plan hides it, a sponsor is "Not
 * showing" with its own reason, never "Ended" (`showsOnlyWhereHidden`).
 */
function caption(s: ClubSponsor, t: PlaceTargets, today: string, showing: boolean, tournamentsShow: boolean) {
  if (s.places.length === 0) return W.sponsors.shownNowhere;
  if (showsOnlyWhereHidden(s, today, tournamentsShow)) return W.sponsors.notShowingGated;
  if (!showing) {
    const last = lastDayOf(s);
    return last ? W.sponsors.lastDayWas(day(last)) : W.sponsors.shownNowhere;
  }
  // §7a ruling 8: one or two places by name, three or more as "N places", then the last day — two items, one dot at most.
  const live = s.places.filter(p => placeShowsNow(p, today, tournamentsShow));
  const names = placesNamed(live, t);
  const last = lastDayOf({ places: live });
  return <><span className={css.dot} aria-hidden />{names} · {last ? W.sponsors.until(day(last)) : W.sponsors.noLastDay}</>;
}

/** Stage 5 (5B): the one quiet counting line — when counting began for the club, and this fiscal year's clicks. */
const countingLine = (c: CountingLine) => c.beganOn
  ? W.sponsors.countingSince(day(c.beganOn), c.clicks, c.beganBeforeYear)
  : W.sponsors.countingStarts;

export default function SponsorsScreen() {
  return <SponsorsList {...useSponsorships()} />;
}

export function SponsorsList({ slug, data, error, reload, tournamentsOnly = false }: {
  slug: string;
  data: SponsorListRead | null;
  error: string | null;
  reload: () => Promise<void>;
  /** A tournament-only organization's Sponsors page: its window offers only its tournaments; no home page to count. */
  tournamentsOnly?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | 'new' | null>(null);
  const today = data?.today ?? '';
  // A tournament-only organization's page has the gate by its own door; a read from before 5C says nothing: show it.
  const tournamentsShow = data?.tournamentsShow ?? true;
  const { showing, notShowing } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (data?.sponsors ?? []).filter(s => !q || s.name.toLowerCase().includes(q));
    return { showing: list.filter(s => sponsorShowing(s, today, tournamentsShow)), notShowing: list.filter(s => !sponsorShowing(s, today, tournamentsShow)) };
  }, [data, query, today, tournamentsShow]);
  if (error) return <p className={css.error} role="alert">{error}</p>;
  if (!data) return <LoadingState label={W.loading} />;

  const atCap = data.sponsors.length >= SPONSOR_LIST_MAX;
  const row = (s: ClubSponsor, isShowing: boolean) => {
    const ended = !isShowing && s.places.length > 0 && !showsOnlyWhereHidden(s, today, tournamentsShow);
    return (
    <ClubRow key={s.id} as="button" aria-haspopup="dialog" onClick={() => setOpen(s.id)} chevron muted={ended}
      mark={<SponsorThumb logoUrl={s.logoUrl} />} markWide title={s.name} caption={caption(s, data.targets, today, isShowing, tournamentsShow)}
      trail={ended ? <span className={ck.chip}>{W.sponsors.endedChip}</span>
        : sponsorHasDeal(s) ? <span className={`${ck.chip} ${css.dealChip}`}>{W.sponsors.dealChip}</span> : undefined} />
    );
  };
  const openSponsor = open && open !== 'new' ? data.sponsors.find(s => s.id === open) ?? null : null;

  return (
    <>
      <TabActions>
        <SearchField value={query} onChange={setQuery} label={W.sponsors.search} />
        <button type="button" className={`btn btn-lime ${ck.iconOnlyPhone}`} disabled={atCap} onClick={() => setOpen('new')} aria-label={W.sponsors.add}>
          <Plus size={14} aria-hidden /><span className={ck.btnWord}>{W.sponsors.add}</span>
        </button>
      </TabActions>
      {data.sponsors.length === 0 ? (
        <ClubSection even><p className={ck.hint}>{W.sponsors.empty}</p></ClubSection>
      ) : showing.length + notShowing.length === 0 ? (
        <ClubSection even><p className={ck.hint}>{W.sponsors.noMatch}</p></ClubSection>
      ) : (
        <ClubRowFrame>
          {showing.length > 0 && (
            <ClubRowList inset label={W.sponsors.showing}>
              <ClubRowBand count={showing.length}>{W.sponsors.showing}</ClubRowBand>
              {showing.map(s => row(s, true))}
            </ClubRowList>
          )}
          {notShowing.length > 0 && (
            <ClubRowList inset label={W.sponsors.notShowing}>
              <ClubRowBand count={notShowing.length}>{W.sponsors.notShowing}</ClubRowBand>
              {notShowing.map(s => row(s, false))}
            </ClubRowList>
          )}
        </ClubRowFrame>
      )}
      {!tournamentsOnly && <p className={css.note}>{W.sponsors.homeCount(homePlacesShowing(data.sponsors, today))}</p>}
      {data.counting && <p className={css.note}>{countingLine(data.counting)}</p>}
      {atCap && <p className={css.note}>{W.sponsors.atCap}</p>}
      {open === 'new' && <SponsorWindow slug={slug} sponsor={null} targets={data.targets} tournamentsOnly={tournamentsOnly} onChanged={() => void reload()} onClose={() => setOpen(null)} />}
      {openSponsor && <SponsorWindow key={openSponsor.id} slug={slug} sponsor={openSponsor} targets={data.targets} tournamentsOnly={tournamentsOnly} deals={data.sponsorDeals?.[openSponsor.id] ?? []} onChanged={() => void reload()} onClose={() => setOpen(null)} />}
    </>
  );
}
