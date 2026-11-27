'use client';
/**
 * ONE EVENT'S PAGE (Board Ready Stage 5, Part 1; drawing tab 4; Part 1 asks 2, 3, 4, 5). A record page one level down: the bar
 * reads "← Events │ name" with the kind and day beside it (desktop "Banquet · Sat, Jun 26, 2027", phone without the year). One
 * card titled by the kind (About the banquet, About the AGM, About the event), with When, Where and Shown to, then About it as
 * question over answer — absent when nothing is written. The card's pencil opens the window already editing (ask 3). "Delete
 * this event" ends the page and asks (Keep it · Delete the event), then the list says "Event deleted." (ask 4). Opened from
 * "Add event", it says "Event added." (ask 5).
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Pencil } from 'lucide-react';
import KitDialog, { DialogCancel } from '../KitDialog';
import { ClubSection, PageLoading, RecordDelete } from '../RepKit';
import PageNotice, { useNotice } from '../PageNotice';
import { useHandNamedPlace } from '@/components/admin/AdminBarPlace';
import { usePageTitle } from '@/lib/usePageTitle';
import { eventDayLine, eventHeadLine, eventTimeLine } from '@/lib/club-events';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { eventsApi, sendEvent, useClubEvent, withVenue } from './api';
import EventWindow from './EventWindow';
import css from './Events.module.css';

export default function EventPage({ eventId }: { eventId: string }) {
  const { slug, data, missing, error, setData } = useClubEvent(eventId);
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [notice, setNotice] = useNotice();
  const e = data?.event ?? null;

  // The bar's quiet line beside the name, on a desk and under it on a phone (one line for both; the drawing's phone drops the
  // year, which the bar's single `detail` can't, so both keep it).
  useHandNamedPlace(e ? { title: e.name, detail: eventHeadLine(e) } : null);
  // dot-join-ok: the browser tab's "record · place" title, the house form (the deal page's).
  usePageTitle(e ? `${e.name} · ${W.place}` : null);

  const search = useSearchParams();
  const said = useRef(search.get('said'));
  useEffect(() => {
    if (said.current !== 'added' || !e || !slug) return;
    said.current = null;
    setNotice({ tone: 'good', text: W.toast.added });
    window.history.replaceState(window.history.state, '', `/${slug}/admin/events/${eventId}`);
  }, [e, slug, eventId, setNotice]);

  if (missing) {
    return (
      <ClubSection even>
        <p className={css.gone}>{W.page.gone}</p>
        <Link className={css.goneLink} href={`/${slug}/admin/events`}>{W.page.goneBack}</Link>
      </ClubSection>
    );
  }
  if (error && !e) return <p className={css.loadFailed} role="alert">{error}</p>;
  if (!e) return <PageLoading label={W.loadingOne} />;

  async function remove() {
    if (busy) return;
    setBusy(true); setDeleteError(null);
    const r = await sendEvent(eventsApi(slug, `/${eventId}`), 'DELETE');
    // Already gone (deleted in another tab): the list is where it would have landed anyway.
    if (!r.ok && r.status !== 404) { setBusy(false); setDeleteError(r.error); return; }
    // Navigate with the question still open (KitDialog's rule for a button that closes a window and navigates).
    router.push(`/${slug}/admin/events?said=deleted`);
  }

  return (
    <div className={css.screen}>
      {notice && <PageNotice notice={notice} />}
      <ClubSection title={W.cardTitle[e.kind]}
        actions={<button type="button" className={css.editButton} aria-label={W.page.edit} onClick={() => setEditing(true)}><Pencil size={15} aria-hidden /></button>}>
        <dl className={css.facts}>
          <dt>{W.page.when}</dt>
          <dd>{eventDayLine(e)}<span className={css.factSub}>{eventTimeLine(e)}</span></dd>
          <dt>{W.page.where}</dt>
          <dd>{e.location}{e.locationAddress && <span className={css.factSub}>{e.locationAddress}</span>}</dd>
          <dt>{W.page.shownTo}</dt>
          <dd>{W.shownTo[e.shownTo]}</dd>
        </dl>
        {e.about && (
          <div className={css.about}>
            <p className={css.aboutQ}>{W.page.about}</p>
            <p className={css.aboutA}>{e.about}</p>
          </div>
        )}
        <div className={css.bodyEnd}>
          <RecordDelete onClick={() => setAsking(true)}>{W.page.delete}</RecordDelete>
        </div>
      </ClubSection>

      {editing && (
        <EventWindow slug={slug} event={e} venues={data?.venues ?? []}
          onVenueAdded={v => setData(d => (d ? { ...d, venues: withVenue(d.venues, v) } : d))}
          onSaved={saved => setData(d => (d ? { ...d, event: saved } : d))}
          onClose={() => setEditing(false)} />
      )}
      {asking && (
        <KitDialog kind="question" busy={busy} onClose={() => { setAsking(false); setDeleteError(null); }} title={W.page.deleteAsk(e.name)}
          footer={(
            <>
              <DialogCancel>{W.page.keep}</DialogCancel>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void remove()}>{W.page.deleteGo}</button>
            </>
          )}>
          <p className={css.askMeta}>{eventDayLine(e)}</p>
          <p className={css.askBody}>{W.page.deleteBody}</p>
          {deleteError && <p className={css.fieldError} role="alert">{deleteError}</p>}
        </KitDialog>
      )}
    </div>
  );
}
