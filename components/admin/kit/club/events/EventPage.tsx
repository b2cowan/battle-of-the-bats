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
 * Part 3 Session 3B (drawing tab 7, rulings 5, 6 and 11): Who's coming under the Sign-up card. Cancel asks with the count of
 * people signed up and emails each sign-up still coming; Put it back asks first when it emails, or says the clean-up already
 * removed the sign-ups (Session 3 call 2); either says "Sent to 84. 2 couldn't be sent." Delete says the sign-ups go with it.
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Ban, Check, Copy, Pencil } from 'lucide-react';
import { useCopyToClipboard } from '@/lib/hooks/useCopyToClipboard';
import { publicHref, useClubPublicOrigin } from '@/lib/use-club-public-origin';
import KitDialog, { DialogCancel } from '../KitDialog';
import { Callout, ClubSection, PageLoading, RecordAction, RecordDelete } from '../RepKit';
import PageNotice, { useNotice } from '../PageNotice';
import { useHandNamedPlace } from '@/components/admin/AdminBarPlace';
import { usePageTitle } from '@/lib/usePageTitle';
import { eventDayLine, eventHeadLine, eventTimeLine, type ClubEvent } from '@/lib/club-events';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { LISTING_WORDS as L } from '@/lib/club-event-listing';
import { eventStillEmails, signupByDay, signupTakesChanges } from '@/lib/club-event-signup';
import { formatStoredDate, tournamentToday } from '@/lib/timezone';
import WhosComingCard, { useWhosComing } from './WhosComing';
import { eventsApi, sendCancel, sendEvent, useClubEvent, withVenue, type EventRead } from './api';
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
  // Part 3 Session 3B: Who's coming, and its counts for the cancel, put-back and delete questions.
  const who = useWhosComing(slug, eventId, e?.shownTo === 'everyone');
  const [putBackAsking, setPutBackAsking] = useState(false);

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

  // Part 3 Session 3B: the people coming (the cancel's count), whether any sign-up still has names (Delete's words), and
  // whether the clean-up removed the sign-ups after this cancel (Put it back's words, Session 3 call 2).
  const peopleComing = who.data?.coming ?? 0;
  // Not read yet, or the read failed: the questions never claim nobody is emailed, or that no sign-up goes.
  const uncounted = e.shownTo === 'everyone' && !who.data;
  const anySignups = (who.data?.signups.length ?? 0) > 0 || peopleComing > 0 || (uncounted && e.signup.on);
  // The club's day. An event that has ended emails no one (the route's own rule), so no question says it will.
  const today = tournamentToday();
  const mayEmail = eventStillEmails(e, today) && (peopleComing > 0 || uncounted);
  const removedAfterCancel = !!(e.cancelledAt && e.signup.removedAt && e.signup.removedAt >= e.cancelledAt);

  /** Cancel, or put it back (ruling 11): one press, then the page reads again (its field time went with a cancel). The
   *  press that changes it emails each sign-up still coming, and the page says what went. */
  async function setCancelled(cancelled: boolean) {
    if (busy) return;
    setBusy(true); setCancelError(null);
    const r = await sendCancel(slug, eventId, cancelled);
    setBusy(false);
    if (!r.ok) { setCancelError(r.error); return; }
    setCancelAsking(false); setPutBackAsking(false);
    setFreed(cancelled && fieldTime.length > 0);
    const sent = r.notices ? W.page.sentTo(r.notices.sent, r.notices.failed) : null;
    if (r.noticesFailed) setNotice({ tone: 'bad', text: W.page.noticesFailed });
    // A cancel is said by the page's own notice (with Put it back); only Put it back gets the toast (/ux 390, 2026-11-28),
    // and either says what was sent.
    else if (!cancelled) setNotice({ tone: 'good', text: sent ? `${W.toast.putBack} ${sent}` : W.toast.putBack });
    else if (sent) setNotice({ tone: r.notices!.failed ? 'bad' : 'good', text: sent });
    await Promise.all([reload(), who.reload()]);
  }
  /** Put it back asks first when it emails the people signed up, or when the clean-up already removed them. */
  const putBack = () => (mayEmail || removedAfterCancel ? setPutBackAsking(true) : void setCancelled(false));

  return (
    <div className={css.screen}>
      {notice && <PageNotice notice={notice} />}
      {e.cancelledAt && (
        <Callout role="status" flush
          action={<button type="button" className="btn btn-outline" disabled={busy} onClick={putBack}>{W.page.putBack}</button>}>
          {W.page.cancelledNotice(freed)}
        </Callout>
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
          {!e.cancelledAt && <RecordAction icon={<Ban size={13} aria-hidden />} onClick={() => { void who.reload(); setCancelAsking(true); }}>{W.page.cancel}</RecordAction>}
          <RecordDelete onClick={() => setAsking(true)}>{W.page.delete}</RecordDelete>
        </div>
      </ClubSection>

      {/* Part 3 Session 3 (drawing tab 7, ruling 5): the free sign-up's settings and its questions' names. */}
      {e.shownTo === 'everyone' && (e.signup.on || (data?.signupQuestions?.length ?? 0) > 0) && (
        <SignupCard slug={slug} eventId={eventId} event={e} questions={data?.signupQuestions ?? []} onEdit={() => setEditing(true)} />
      )}
      {e.shownTo === 'everyone' && (e.signup.on || anySignups || !!e.signup.removedAt) && (
        <WhosComingCard slug={slug} event={e} data={who.data} error={who.error} today={today}
          onChanged={() => void who.reload()} onSaid={text => setNotice({ tone: 'good', text })} />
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
          <p className={css.askBody}>{fieldTime.length && !fieldOf ? W.page.cancelBodySeveral(mayEmail) : W.page.cancelBody(fieldOf, mayEmail)}</p>
          {mayEmail && <p className={css.askBody}>{uncounted ? W.page.cancelSignupsUncounted : W.page.cancelSignups(peopleComing)}</p>}
          {cancelError && <p className={css.fieldError} role="alert">{cancelError}</p>}
        </KitDialog>
      )}
      {putBackAsking && (
        <KitDialog kind="question" busy={busy} onClose={() => { setPutBackAsking(false); setCancelError(null); }} title={W.page.putBackAsk(e.name)}
          footer={(
            <>
              <DialogCancel>{W.page.keep}</DialogCancel>
              <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void setCancelled(false)}>{W.page.putBackGo}</button>
            </>
          )}>
          <p className={css.askMeta}>{eventDayLine(e)}</p>
          <p className={css.askBody}>{removedAfterCancel && e.signup.removedAt
            ? W.page.putBackRemoved(formatStoredDate(e.signup.removedAt, { withYear: false }))
            : uncounted ? W.page.putBackUncounted : W.page.putBackBody(peopleComing)}</p>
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
          <p className={css.askBody}>{anySignups ? W.page.deleteBodySignups : W.page.deleteBody}</p>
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
        {/* 3B question 2: an all-day event with no "Sign up by" takes sign-ups through its first day. */}
        <dd>{!open ? S.closed : e.signup.closesOn || e.allDay ? S.until(eventDayLine({ startsOn: signupByDay(e), endsOn: signupByDay(e) })) : S.untilStart}</dd>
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
        {/* A phone's secondary actions are their symbols alone (2026-10-20); a desk keeps the words. */}
        <button type="button" className={`btn btn-outline ${css.copyLink}`} onClick={() => void copy(link)} aria-label={copied ? W.page.copied : W.page.copyLink}>
          {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
          <span className={css.copyWord}>{copied ? W.page.copied : W.page.copyLink}</span>
        </button>
        <span className="sr-only" aria-live="polite">{copied ? W.page.copied : ''}</span>
      </span>
      <span className={css.factSub}>{W.page.publicPageHint}</span>
    </>
  );
}
