'use client';
/**
 * EVENTS — THE LIST (Board Ready Stage 5, Part 1; drawing tab 2; Part 1 asks 1, 5, 13). No tabs, no year pill, no search.
 *   · Coming events by their first day's month, soonest first, the count on the toolbar ("5 coming up") and the screen's one
 *     lime "Add an event". Each row is the booking row (ask 1): the day and time lead, the name over its venue, a "Club staff"
 *     chip only on a staff event, the chevron. On a phone, three lines (name · day and time · venue), `leadOwnLine` (K-34).
 *   · Past events fold into House league's shelf ("Past events"), opening to past months, newest first (ask 13). An event is
 *     past the day after its last day.
 *   · Nothing at all: the empty state. Only past events: "No upcoming events." above the closed shelf. A failed load: one line
 *     above the list, and the list keeps what it last showed.
 * Adding closes onto the new event's page with "Event added." (ask 5); a delete comes back here with "Event deleted." (ask 4).
 */
import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronRight, Plus } from 'lucide-react';
import { ClubRow, ClubRowBand, ClubRowList, ClubSection, EmptyCard, PageLoading, RepChip } from '../RepKit';
import PageNotice, { useNotice } from '../PageNotice';
import { groupEvents, eventMatches, eventRowLead, type ClubEvent, type EventMonth } from '@/lib/club-events';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { useClubEvents, withVenue } from './api';
import { useOrg } from '@/lib/org-context';
import { paidEventsOpen } from '@/lib/paid-events-open';
import PayoutsStatusLine from '../PayoutsStatusLine';
import PaidShutCard from './PaidShutCard';
import { PAID_SHUT_WORDS } from '@/lib/club-event-shut';
import EventWindow from './EventWindow';
import css from './Events.module.css';
import SearchField from '@/components/shared/SearchField';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
// House league's Past seasons shelf, worn as is (ask 13: past events fold into House league's shipped shelf).
import hl from '../HouseLeagueHome.module.css';

export default function EventsScreen() {
  const { slug, data, error, setData, reload } = useClubEvents();
  const { currentOrg } = useOrg();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useNotice();
  // "Event deleted." arrives with the address (`?said=deleted`), said once and then dropped from it, so a reload doesn't say
  // it again (the deal page's way: the browser's replaceState, never a router navigation that could remount the page).
  const search = useSearchParams();
  const said = useRef(search.get('said'));
  useEffect(() => {
    // Said once the list is on screen, so it never fades behind the loading state (/ux 2026-11-27).
    if (said.current !== 'deleted' || !slug || !data) return;
    said.current = null;
    setNotice({ tone: 'good', text: W.toast.deleted });
    window.history.replaceState(window.history.state, '', `/${slug}/admin/events`);
  }, [slug, data, setNotice]);

  if (!data && !error) return <PageLoading label={W.loading} />;
  const today = data?.today ?? '';
  // The search looks through every event, coming and past (the Past shelf opens by itself to show what it found).
  const searching = query.trim().length > 0;
  const all = data?.events ?? [];
  const shown = searching ? all.filter(e => eventMatches(e, query)) : all;
  const { coming, past, pastCount } = groupEvents(shown, today);
  const comingCount = groupEvents(all, today).coming.reduce((n, m) => n + m.events.length, 0);
  const href = (e: ClubEvent) => `/${slug}/admin/events/${e.id}`;
  const lead = (e: ClubEvent) => {
    const l = eventRowLead(e);
    return <><span className={css.leadDay}>{l.day}</span><span className={css.leadSub}>{l.sub}</span></>;
  };
  const row = (e: ClubEvent) => (
    <ClubRow key={e.id} as="link" href={href(e)} lead={lead(e)} leadWide leadOwnLine caption={e.location}
      // Part 2 ruling 11: a cancelled event keeps its row, dimmed with its name struck (the called-off row, standard §11 C9),
      // and the grey "Cancelled" chip in the trail before the Club staff chip.
      muted={!!e.cancelledAt} title={e.cancelledAt ? <span className={css.struck}>{e.name}</span> : e.name}
      trail={e.cancelledAt || e.shownTo === 'staff'
        ? <>{e.cancelledAt && <RepChip>{W.page.cancelled}</RepChip>}{e.shownTo === 'staff' && <RepChip>{W.staffChip}</RepChip>}</>
        : undefined} chevron />
  );
  const months = (list: EventMonth[], label: string) => (
    <ClubRowList inset label={label}>
      {list.flatMap(m => [
        <ClubRowBand key={`band-${m.month}`} count={<span className={css.deskOnly}>{m.events.length}</span>}>{m.label}</ClubRowBand>,
        ...m.events.map(row),
      ])}
    </ClubRowList>
  );
  const addButton = (
    <button type="button" className={`btn btn-lime ${css.addButton}`} onClick={() => setAdding(true)}>
      <Plus size={15} aria-hidden /> {W.add}
    </button>
  );
  const nothing = !!data && data.events.length === 0;

  return (
    <div className={css.screen}>
      {notice && <PageNotice notice={notice} />}
      {error && <p className={css.loadFailed} role="alert">{error}</p>}
      {/* Online payments Stage 3 Session B: D28, the owner's quiet line while payouts aren't set up (a door to the card), and U3,
          the staff line for whoever refunds events, only while cards are off. Under the header, above the toolbar; only while
          paid events are open. The treasurer's own line lives on Accounting. */}
      {currentOrg && paidEventsOpen() && (
        <PayoutsStatusLine orgSlug={currentOrg.slug} planId={currentOrg.planId} home="club" treasurerLine={false} program="event" />
      )}
      {/* Owner ruling 2026-12-16 (changes 2026-12-12's "the owner reads the card and its notices"): while an upcoming priced
          event is shut, the owner reads why here, once. The server sends it to the owner alone; staff keep their line above. */}
      {data?.shut && (
        <PaidShutCard slug={slug} reason={data.shut} title={PAID_SHUT_WORDS.listTitle} onFixed={() => { void reload(); }} />
      )}
      {nothing ? (
        <EmptyCard title={W.list.emptyTitle} action={addButton}>{W.list.emptyBody}</EmptyCard>
      ) : data && (
        <>
          <div className={css.toolbar}>
            {comingCount > 0 && <span className={css.count}>{W.comingCount(comingCount)}</span>}
            <span className={css.grow} />
            {all.length > 1 && <div className={tb.deskFilters}><SearchField value={query} onChange={setQuery} label={W.list.search} /></div>}
            {addButton}
          </div>
          {all.length > 1 && <div className={tb.phoneSearchRow}><SearchField value={query} onChange={setQuery} label={W.list.search} layout="fill" /></div>}
          {searching && <p className={css.searching} role="status">{W.list.searchLine(shown.length, all.length, query.trim())}</p>}
          {coming.length > 0
            ? <ClubSection list>{months(coming, W.place)}</ClubSection>
            : !searching && <p className={css.noneComing}>{W.list.noneComing}</p>}
          {pastCount > 0 && (
            <section className={hl.shelf} aria-labelledby="ev-past-heading">
              <button type="button" className={hl.shelfToggle} aria-expanded={pastOpen || searching} aria-controls="ev-past-list"
                onClick={() => setPastOpen(o => !o)}>
                <h2 id="ev-past-heading" className={hl.shelfTitle}>{W.list.past}</h2>
                <span className={hl.shelfCount}>{pastCount}</span>
                <ChevronRight size={16} aria-hidden className={`${hl.shelfChevron}${pastOpen || searching ? ` ${hl.shelfChevronOpen}` : ''}`} />
              </button>
              {(pastOpen || searching) && <div id="ev-past-list">{months(past, W.list.past)}</div>}
            </section>
          )}
        </>
      )}
      {adding && data && (
        <EventWindow slug={slug} event={null} venues={data.venues}
          onVenueAdded={v => setData(d => (d ? { ...d, venues: withVenue(d.venues, v) } : d))}
          onAdded={e => router.push(`${href(e)}?said=added`)}
          onClose={() => setAdding(false)} />
      )}
    </div>
  );
}
