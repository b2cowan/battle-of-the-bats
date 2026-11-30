'use client';
/**
 * ONE EVENT'S PAGE (Board Ready Stage 5, Part 1; drawing tab 4; Part 1 asks 2, 3, 4, 5). A record page one level down: the bar
 * reads "← Events │ name" with the kind and day beside it (desktop "Banquet · Sat, Jun 26, 2027", phone without the year). One
 * card titled by the kind (About the banquet, About the AGM, About the event), with When, Where and Shown to, then About it as
 * question over answer — absent when nothing is written. The card's pencil opens the window already editing (ask 3). "Delete
 * this event" ends the page and asks (Keep it · Delete the event), then the list says "Event deleted." (ask 4). Opened from
 * "Add event", it says "Event added." (ask 5).
 * Part 2 (Session 2; drawing tab 7; rulings 7, 11, 12): a Field time fact (a line each, "From {schedule}" under it); the amber
 * line while a closure of its place lasts ("The event stays as it is until you change it."); and "Cancel this event" above
 * Delete — it asks (Keep it · Cancel the event), then the bar and the page say Cancelled, its field time is open again, and
 * "Put it back" undoes it without the field time. Nobody is emailed.
 * Part 2 Session 3 (drawing tab 5, ruling 13): a Listed on fact, a line per part ("2027 House League, all divisions").
 * Part 3 Session 2 (drawing tab 1, ruling 2): a Public page fact, the event's address with Copy link; a Club staff event reads
 * "None. A Club staff event isn't on your public site." (one that once was Everyone keeps its address, which shows nothing).
 * Part 3 Session 3 (drawing tab 7, ruling 5): the Sign-up card under it, with Edit questions.
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Ban, Copy, Pencil } from 'lucide-react';
import { useCopyToClipboard } from '@/lib/hooks/useCopyToClipboard';
import { publicHref, useClubPublicOrigin } from '@/lib/use-club-public-origin';
import KitDialog, { DialogCancel } from '../KitDialog';
import { ClubSection, PageLoading, RecordAction, RecordDelete } from '../RepKit';
import PageNotice, { useNotice } from '../PageNotice';
import { useHandNamedPlace } from '@/components/admin/AdminBarPlace';
import { usePageTitle } from '@/lib/usePageTitle';
import { eventDayLine, eventHeadLine, eventTimeLine, type ClubEvent } from '@/lib/club-events';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { LISTING_WORDS as L } from '@/lib/club-event-listing';
import { signupTakesChanges } from '@/lib/club-event-signup';
import { eventsApi, sendEvent, useClubEvent, withVenue, type EventRead } from './api';
import EventWindow from './EventWindow';
import css from './Events.module.css';

export default function EventPage({ eventId }: { eventId: string }) {
  const { slug, data, missing, error, setData, reload } = useClubEvent(eventId);
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [cancelAsking, setCancelAsking] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  // Whether the cancel just pressed let field time go (the notice says so only then; a later visit says "Cancelled.").
  const [freed, setFreed] = useState(false);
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

  const fieldTime = data?.fieldTime ?? [];
  /** The ask's field words: "Diamond 2" when it holds time on one field, else the first line's field. */
  // One field: "its field time on Diamond 2 opens up"; several: "its field time opens up".
  const fields = [...new Set(fieldTime.map(t => t.field))];
  const fieldOf = fields.length === 1 ? fields[0] : null;

  /** Cancel, or put it back (ruling 11): one press, then the page reads again (its field time went with a cancel). */
  async function setCancelled(cancelled: boolean) {
    if (busy) return;
    setBusy(true); setCancelError(null);
    const r = await sendEvent(eventsApi(slug, `/${eventId}/cancel`), 'POST', { cancelled });
    setBusy(false);
    if (!r.ok) { setCancelError(r.error); return; }
    setCancelAsking(false);
    setFreed(cancelled && fieldTime.length > 0);
    // A cancel is said by the page's own notice (with Put it back); only Put it back gets the toast (/ux 390, 2026-11-28).
    if (!cancelled) setNotice({ tone: 'good', text: W.toast.putBack });
    await reload();
  }

  return (
    <div className={css.screen}>
      {notice && <PageNotice notice={notice} />}
      {e.cancelledAt && (
        <p className={css.notice} role="status">
          <span>{W.page.cancelledNotice(freed)}</span>
          <button type="button" className={css.noticeDoor} disabled={busy} onClick={() => void setCancelled(false)}>{W.page.putBack}</button>
        </p>
      )}
      {cancelError && !cancelAsking && <p className={css.fieldError} role="alert">{cancelError}</p>}
      <ClubSection title={W.cardTitle[e.kind]}
        actions={<button type="button" className={css.editButton} aria-label={W.page.edit} onClick={() => setEditing(true)}><Pencil size={15} aria-hidden /></button>}>
        <dl className={css.facts}>
          <dt>{W.page.when}</dt>
          <dd>{eventDayLine(e)}<span className={css.factSub}>{eventTimeLine(e)}</span></dd>
          <dt>{W.page.where}</dt>
          <dd>{e.location}{e.locationAddress && <span className={css.factSub}>{e.locationAddress}</span>}</dd>
          {fieldTime.length > 0 && (
            <>
              <dt>{W.page.fieldTime}</dt>
              <dd>{fieldTime.map(t => (
                <span key={`${t.day}|${t.label}`} className={css.factLine}>{t.label}<span className={css.factSub}>{W.page.fieldTimeFrom(t.schedule)}</span></span>
              ))}</dd>
            </>
          )}
          <dt>{W.page.shownTo}</dt>
          <dd>{W.shownTo[e.shownTo]}</dd>
          {(data?.listedOn?.length ?? 0) > 0 && (
            <>
              <dt>{L.factHead}</dt>
              <dd>{data!.listedOn!.map(line => <span key={line} className={css.factLine}>{line}</span>)}</dd>
            </>
          )}
          <dt>{W.page.publicPage}</dt>
          <dd><PublicPageFact slug={slug} path={e.shownTo === 'everyone' ? data?.publicPath ?? null : null} /></dd>
        </dl>
        {data?.closed && <p className={css.closedLine}>{data.closed} {W.page.closedStays}</p>}
        {e.about && (
          <div className={css.about}>
            <p className={css.aboutQ}>{W.page.about}</p>
            <p className={css.aboutA}>{e.about}</p>
          </div>
        )}
        <div className={`${css.bodyEnd} ${css.recordDoors}`}>
          {!e.cancelledAt && <RecordAction icon={<Ban size={13} aria-hidden />} onClick={() => setCancelAsking(true)}>{W.page.cancel}</RecordAction>}
          <RecordDelete onClick={() => setAsking(true)}>{W.page.delete}</RecordDelete>
        </div>
      </ClubSection>

      {/* Part 3 Session 3 (drawing tab 7, ruling 5): the free sign-up's settings and its questions' names. */}
      {e.shownTo === 'everyone' && (e.signup.on || (data?.signupQuestions?.length ?? 0) > 0) && (
        <SignupCard slug={slug} eventId={eventId} event={e} questions={data?.signupQuestions ?? []} onEdit={() => setEditing(true)} />
      )}

      {editing && (
        <EventWindow slug={slug} event={e} venues={data?.venues ?? []}
          onVenueAdded={v => setData(d => (d ? { ...d, venues: withVenue(d.venues, v) } : d))}
          onSaved={saved => setData(d => (d ? { ...d, event: saved } : d))}
          onClose={() => { setEditing(false); void reload(); }} />
      )}
      {cancelAsking && (
        <KitDialog kind="question" busy={busy} onClose={() => { setCancelAsking(false); setCancelError(null); }} title={W.page.cancelAsk(e.name)}
          footer={(
            <>
              <DialogCancel>{W.page.keep}</DialogCancel>
              <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void setCancelled(true)}>{W.page.cancelGo}</button>
            </>
          )}>
          <p className={css.askMeta}>{eventDayLine(e)}</p>
          <p className={css.askBody}>{fieldTime.length && !fieldOf ? W.page.cancelBodySeveral : W.page.cancelBody(fieldOf)}</p>
          {cancelError && <p className={css.fieldError} role="alert">{cancelError}</p>}
        </KitDialog>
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

/**
 * The Sign-up card (Part 3 Session 3, drawing tab 7): Taking sign-ups (until when, or Closed), Spots, the club's questions by
 * how they are asked (a health one marked), and the door to Edit questions. The pencil opens the event's window, where the
 * tick, Spots and Sign up by live. Never an answer, a name or an email here (Who's coming is 3B's).
 */
function SignupCard({ slug, eventId, event: e, questions, onEdit }: {
  slug: string; eventId: string; event: ClubEvent; questions: NonNullable<EventRead['signupQuestions']>; onEdit: () => void;
}) {
  const S = W.signupCard;
  const [now] = useState(() => new Date().toISOString());
  const open = signupTakesChanges(e, now);
  const named = (asked: 'per_subject' | 'once') => {
    const qs = questions.filter(q => q.asked === asked);
    return qs.length ? qs.map(q => (q.health ? `${q.label} (${S.health})` : q.label)) : null;
  };
  const per = named('per_subject');
  const once = named('once');
  return (
    <ClubSection title={S.title}
      actions={<button type="button" className={css.editButton} aria-label={W.page.edit} onClick={onEdit}><Pencil size={15} aria-hidden /></button>}>
      <dl className={css.facts}>
        <dt>{S.taking}</dt>
        <dd>{!open ? S.closed : e.signup.closesOn ? S.until(eventDayLine({ startsOn: e.signup.closesOn, endsOn: e.signup.closesOn })) : S.untilStart}</dd>
        <dt>{S.spots}</dt>
        <dd>{e.signup.spots == null ? S.noLimit : e.signup.spots.toLocaleString('en-CA')}</dd>
        <dt>{S.perPerson}</dt>
        <dd>{per ? per.map(l => <span key={l} className={css.factLine}>{l}</span>) : S.none}</dd>
        <dt>{S.once}</dt>
        <dd>{once ? once.map(l => <span key={l} className={css.factLine}>{l}</span>) : S.none}</dd>
      </dl>
      <div className={css.bodyEnd}>
        <Link className={css.goneLink} href={`/${slug}/admin/events/${eventId}/questions`}>{S.editQuestions}</Link>
      </div>
    </ClubSection>
  );
}

/** The Public page fact (drawing tab 1): the address as the club's families type it — on the club's own web address while it
 *  is handed out (`useClubPublicOrigin`, the one rule every admin Copy link of a public page uses) — Copy link beside it. */
function PublicPageFact({ slug, path }: { slug: string; path: string | null }) {
  const origin = useClubPublicOrigin(slug);
  const { copied, copy } = useCopyToClipboard();
  if (!path) return <>{W.page.publicPageNone}</>;
  const link = publicHref(origin, slug, path);
  return (
    <>
      <span className={css.publicLink}>
        <span className={css.publicAddress}>{link.replace(/^https?:\/\/(www\.)?/, '')}</span>
        <button type="button" className={`btn btn-ghost ${css.copyLink}`} onClick={() => void copy(link)}>
          <Copy size={14} aria-hidden /> {copied ? W.page.copied : W.page.copyLink}
        </button>
        <span className="sr-only" aria-live="polite">{copied ? W.page.copied : ''}</span>
      </span>
      <span className={css.factSub}>{W.page.publicPageHint}</span>
    </>
  );
}
