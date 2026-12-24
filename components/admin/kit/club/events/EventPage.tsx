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
 * Part 4 Session 4A (drawing tabs 1, 2 and 4; rulings 4A-10 and 4A-13): while paid events are open, Cancel on an event with money
 * opens a form window that says what goes back (red Cancel and refund), then a window of what happened; Refund by hand is a card
 * above Who's coming, there only while it has rows. A free event's Cancel is the shipped question, exactly.
 * The layout of 2026-12-02 (Part 4 follow-up, Session 2; drawing tabs 1 and 4; ruling 1): at a desk a grid, Who's coming the wide
 * left column (Refund by hand above it while it has rows) and About and Sign-up ONE narrow card on the right, a pencil on each
 * half, Cancel and Delete at its foot. Below the grid's width (a tablet, a phone) the event is two rows that open a read window
 * of each half with its pencil (Cancel and Delete end the About window), then the list. An event with no list is the card alone.
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeftRight, Ban, Check, Copy, Pencil } from 'lucide-react';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { useCopyToClipboard } from '@/lib/hooks/useCopyToClipboard';
import { publicHref, useClubPublicOrigin } from '@/lib/use-club-public-origin';
import KitDialog, { DialogCancel } from '../KitDialog';
import { Callout, ClubRow, ClubRowList, ClubSection, PageLoading, RecordAction, RecordDelete, repKit } from '../RepKit';
import PageNotice, { useNotice } from '../PageNotice';
import { useHandNamedPlace } from '@/components/admin/AdminBarPlace';
import { usePageTitle } from '@/lib/usePageTitle';
import { eventDayLine, eventHeadLine, eventTimeLine, type ClubEvent } from '@/lib/club-events';
import { campPayingLine, campWhoLine } from '@/lib/club-event-camp';
import { CAMP_WORDS as CW } from '@/lib/club-event-camp-words';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { LISTING_WORDS as L } from '@/lib/club-event-listing';
import { eventStillEmails, signupByDay, signupSpotsLeft, signupTakesChanges } from '@/lib/club-event-signup';
import { formatStoredDate, tournamentToday } from '@/lib/timezone';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { PAID_SHUT_WORDS } from '@/lib/club-event-shut';
import PaidShutCard from './PaidShutCard';
import { PAID_WORDS as PW } from '@/lib/club-event-paid-words';
import { money, ratePct } from '@/lib/club-event-price';
import { REFUND_WORDS as RW } from '@/lib/club-event-refund-words';
import { cancelPreview, eventDayPassed, teamCancelPreview, type TeamCancelPreview } from '@/lib/club-event-refund';
import { TEAM_BILL_WORDS as TBW } from '@/lib/club-event-team-bill-words';
import WhosComingCard, { useWhosComing } from './WhosComing';
import CampSignupsHalf, { campFamilies } from './CampSignupsHalf';
import CampStaffPart from './CampStaffPart';
import { useCampSignups } from './campApi';
import { CAMP_SIGNUP_WORDS } from '@/lib/club-camp-signup';
import RefundByHandCard from './RefundByHand';
import wc from './WhosComing.module.css';
import { eventsApi, sendCancel, sendEvent, useClubEvent, withVenue, type CancelMoney, type EventRead } from './api';
import EventWindow from './EventWindow';
import MoveEventWindow from './MoveEventWindow';
import { MOVE_WORDS as MV } from '@/lib/club-event-move-words';
import { TEAM_SIGNUP_WORDS } from '@/lib/club-event-team-words';
import VenueName from '../VenueName';
import css from './Events.module.css';

export default function EventPage({ eventId }: { eventId: string }) {
  const { slug, data, missing, error, setData, reload } = useClubEvent(eventId);
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [moving, setMoving] = useState(false);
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
  // Part 5 Session 2: a Club staff event whose teams send lists has a Who's coming too (team lists only).
  // Board Ready Stage 7 Session 3: a camp or clinic takes no event sign-up (C1); its Sign-ups half reads its own camp sign-ups.
  const isCamp = !!e?.camp;
  const listed = !!e && !isCamp && (e.shownTo === 'everyone' || e.signup.who !== 'family');
  const who = useWhosComing(slug, eventId, listed);
  const campRead = useCampSignups(eventId, isCamp);
  const [putBackAsking, setPutBackAsking] = useState(false);
  // Below the grid's width, the half of the event card a row opened to read (the layout of 2026-12-02, drawing tab 4).
  const [reading, setReading] = useState<'about' | 'signup' | null>(null);
  const [readAt] = useState(() => new Date().toISOString());
  const isPhone = useIsPhone();
  // Session 4A: what a paid event's cancel did with its money, said once in a window of its own (drawing tab 2).
  const [cancelResult, setCancelResult] = useState<{ money: CancelMoney; notices: { sent: number; failed: number } | null; noticesFailed: boolean } | null>(null);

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

  /** The event, its Who's coming and its camp sign-ups are three reads: after anything that changes the event, all three go
   *  again, or a camp's spots (or a newly offered team) keep their old answer on screen until a refresh. */
  const reread = () => Promise.all([reload(), who.reload(), campRead.reload()]);

  const fieldTime = data?.fieldTime ?? [];
  /** The ask's field words: "Diamond 2" when it holds time on one field, else the first line's field. */
  // One field: "its field time on Diamond 2 opens up"; several: "its field time opens up".
  const fields = [...new Set(fieldTime.map(t => t.field))];
  const fieldOf = fields.length === 1 ? fields[0] : null;

  // Part 3 Session 3B: the people coming (the cancel's count), whether any sign-up still has names (Delete's words), and
  // whether the clean-up removed the sign-ups after this cancel (Put it back's words, Session 3 call 2).
  const peopleComing = who.data?.coming ?? 0;
  // Not read yet, or the read failed: the questions never claim nobody is emailed, or that no sign-up goes.
  const uncounted = (listed && !who.data) || (isCamp && !campRead.data);
  const anySignups = (who.data?.signups.length ?? 0) > 0 || peopleComing > 0 || (uncounted && e.signup.on)
    || (campRead.data?.rows.some(r => r.eventId === eventId) ?? false);
  // The club's day. An event that has ended emails no one (the route's own rule), so no question says it will.
  const today = tournamentToday();
  // Part 5 Session 2: the emails go to families' sign-ups only; a team list has no family email, so its people aren't counted here.
  // Stage 7: a camp's families are each sign-up with a child still in a session (the notices' own rule).
  const familiesComing = isCamp ? campFamilies((campRead.data?.rows ?? []).filter(r => r.eventId === eventId))
    : Math.max(0, peopleComing - (who.teams?.onTeamLists ?? 0));
  const mayEmail = eventStillEmails(e, today) && (familiesComing > 0 || uncounted);
  const campHeld = isCamp ? (campRead.data?.rows ?? []).filter(r => r.eventId === eventId).reduce((n, r) => n + (r.money?.heldCents ?? 0), 0) : 0;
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
    // A paid event's cancel (Session 4A): the window says what each payment did, and the emails with it.
    const m = r.money;
    if (cancelled && m && (m.refunded.n + m.couldnt.n + m.onItsWay + m.direct.n + m.clearing.n + m.held + (m.waitsForDispute?.n ?? 0) + (m.teams?.n ?? 0) > 0)) {
      setCancelResult({ money: m, notices: r.notices, noticesFailed: r.noticesFailed });
    } else if (r.noticesFailed) setNotice({ tone: 'bad', text: W.page.noticesFailed });
    // A cancel is said by the page's own notice (with Put it back); only Put it back gets the toast (/ux 390, 2026-11-28),
    // and either says what was sent.
    else if (!cancelled) setNotice({ tone: 'good', text: sent ? `${W.toast.putBack} ${sent}` : W.toast.putBack });
    else if (sent) setNotice({ tone: r.notices!.failed ? 'bad' : 'good', text: sent });
    await reread();
  }
  // Session 4A: the cancel window's rows and figures, over the sign-ups still coming, while paid events are open (read in Who's coming).
  const preview = paidEventsOpen() && who.data ? cancelPreview(who.data.signups.filter(s => !s.paying)) : null; // a family still paying has no sign-up to tell or refund (ruling 2026-12-04)
  const onList = new Set(who.data?.signups.map(s => s.id));
  const cardRefunds = !e.cancelledAt ? who.refunds : who.data ? who.refunds.filter(r => !r.signupId || !onList.has(r.signupId)) : [];
  // Part 5 Session 3 part 4 (drawing tab 4; ask 83): the teams' bills join the question as their own section.
  const teamPreview = paidEventsOpen() && who.teams ? teamCancelPreview(who.teams.teams) : null;
  const teamMoney = !!teamPreview && teamPreview.paid.n + teamPreview.sent.n + teamPreview.billed > 0;
  const moneyCancel = (!!preview && preview.online.n + preview.direct.n + preview.clearing.n + preview.disputed.n + preview.held > 0) || teamMoney;
  // The press names everything that goes back now (drawing tab 4: $2,545.00): the cards and banks, what the club sends back by
  // hand, and what teams paid it. Money still clearing, disputed or said sent is not counted: none of it goes back yet.
  const backNow = (preview ? preview.online.cents + preview.direct.cents : 0) + (teamPreview?.paid.cents ?? 0);
  /** Put it back asks first when it emails the people signed up, or when the clean-up already removed them. */
  const putBack = () => (mayEmail || removedAfterCancel ? setPutBackAsking(true) : void setCancelled(false));

  // The layout of 2026-12-02 (ruling 1): the page is a grid only while it has a list to lead with.
  const hasList = listed && (e.signup.on || anySignups || !!e.signup.removedAt || (who.teams?.teams.length ?? 0) > 0);
  const questions = data?.signupQuestions ?? [];
  // Part 3 Session 3 (ruling 5): the Sign-up half, while the event takes sign-ups or has questions; a Club staff event has one
  // only when its teams send lists (Part 5 Session 2).
  // Owner rulings 2026-12-16: an event a family would be refused from says so here, with the reason. Where teams sign up too
  // the card speaks for the families and the sign-up facts stay as they are (the teams can still send lists).
  const shut = data?.shut ?? null;
  const familyShut = !!shut && e.signup.who === 'family';
  const signupHalf = listed && (e.signup.on || questions.length > 0)
    ? <SignupFacts slug={slug} eventId={eventId} event={e} questions={questions} now={readAt} shut={familyShut} />
    : null;
  const signupRowLine = familyShut ? W.signupCard.rowNotTaking : !signupTakesChanges(e, readAt)
    ? (e.cancelledAt ? W.signupCard.rowCancelled : W.signupCard.rowClosed)
    : W.signupCard.rowTaking(who.data ? signupSpotsLeft(e.signup.spots, who.data.coming) : null);
  const pencil = (label: string) => (
    <button type="button" className={css.editButton} aria-label={label} onClick={() => setEditing(true)}><Pencil size={15} aria-hidden /></button>
  );
  // Board Ready Stage 7 (drawing tab 2): a camp or clinic's own facts and its Sessions card.
  const camp = e.camp ?? null;
  const campPaying = camp ? campPayingLine(camp) : null;
  const CP = CAMP_SIGNUP_WORDS.page;
  const questionsDoor = <Link className={css.factDoor} href={`/${slug}/admin/events/${eventId}/questions`} aria-label={W.signupCard.editQuestions}>{W.signupCard.edit}</Link>;
  const aboutFacts = (
    <>
      <dl className={css.facts}>
        <dt>{W.page.when}</dt>
        {/* Stage 7: a camp's span, from its sessions, and how many (each session's days and time are on the Sessions card). */}
        <dd>{eventDayLine(e)}<span className={css.factSub}>{camp ? CW.sessionCount(camp.sessions.length) : eventTimeLine(e)}</span></dd>
        <dt>{W.page.where}</dt>
        <dd><VenueName venueId={e.venueId} name={e.location} day={e.startsOn} stopPropagation={false} />{e.locationAddress && <span className={css.factSub}>{e.locationAddress}</span>}</dd>
        {camp && (
          <>
            <dt>{CW.page.whoFor}</dt>
            <dd>{campWhoLine(e.kind, camp.settings)}</dd>
            {campPaying && (<><dt>{CW.page.paying}</dt><dd>{campPaying}</dd></>)}
            {data?.campTax && (<><dt>{CW.page.gstHst}</dt><dd>{e.paid.taxClass === 'taxable'
              ? (data.campTax.rate ? CW.tax.taxable(data.campTax.rate.name, ratePct(data.campTax.rate.bp)) : CW.tax.taxableNoRate)
              : CW.tax.exempt}</dd></>)}
            {/* How the camp takes sign-ups, a row a rule, and its Questions with their Edit door (owner 2026-12-24): they were
                one dotted line and a Questions line under the Sessions card. The door goes to the camp form's questions page
                (its questions, file questions and documents), which the camp window's "on the camp’s page" points at. */}
            <dt>{CP.factSignups}</dt>
            <dd>{e.signup.on ? CP.factHow(camp.settings.autoAccept) : CP.signupsOff}</dd>
            {e.signup.on && (<><dt>{CP.factOffers}</dt><dd>{CP.factOffersValue(camp.settings.offerDays)}</dd></>)}
            {e.signup.on && e.signup.closesOn && (<><dt>{CP.factBy}</dt><dd>{CP.factByValue(e.signup.closesOn)}</dd></>)}
            <dt>{W.signupCard.questions}</dt>
            <dd>
              {questions.length === 0
                ? <span className={css.factWithDoor}>{W.signupCard.none}{questionsDoor}</span>
                : <>{questions.map((q, i) => <span key={`${i}|${q.label}`} className={css.factLine}>{q.health ? `${q.label} (${W.signupCard.health})` : q.label}</span>)}<span className={css.factLine}>{questionsDoor}</span></>}
            </dd>
          </>
        )}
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
    </>
  );
  // Session 4B Session 2 (ruling 1; drawing tab 1): Move this event, beside Cancel, only while anyone with a price is standing
  // (paid events open; never on a cancelled event). Otherwise the event's window changes its day, time and venue as before.
  const standing = !e.cancelledAt && data?.standing && data.standing.priced > 0 ? data.standing : null;
  /** Move, Cancel and Delete, ending the event's card (or its window, which closes first so the question opens alone). */
  const doors = (closeFirst: () => void) => (
    <div className={`${css.bodyEnd} ${css.recordDoors}`}>
      {standing && <RecordAction icon={<ArrowLeftRight size={13} aria-hidden />} onClick={() => { closeFirst(); setMoving(true); }}>{MV.door}</RecordAction>}
      {!e.cancelledAt && <RecordAction icon={<Ban size={13} aria-hidden />} onClick={() => { closeFirst(); void who.reload(); setCancelAsking(true); }}>{W.page.cancel}</RecordAction>}
      <RecordDelete onClick={() => { closeFirst(); setAsking(true); }}>{W.page.delete}</RecordDelete>
    </div>
  );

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
      {shut && (
        <PaidShutCard slug={slug} reason={shut} title={!camp ? PAID_SHUT_WORDS.eventTitle : e.kind === 'clinic' ? PAID_SHUT_WORDS.clinicTitle : PAID_SHUT_WORDS.campTitle}
          onFixed={() => { void reload(); }} onEdit={() => setEditing(true)} />
      )}
      {/* The layout of 2026-12-02 (ruling 1; drawing tabs 1 and 4): at a desk a grid, Who's coming the wide left column and the
          event's setup one narrow card on the right; narrower (a tablet, a phone) the setup is two rows that open a read window
          of each half, then the list. Both forms are rendered and the stylesheet picks one (the page renders on the server). An
          event with no list (Club staff, or no sign-ups ever) is the card alone, at every width. */}
      {camp && (
        <CampSignupsHalf slug={slug} eventId={eventId} facts={camp} read={campRead.data} cancelled={!!e.cancelledAt}
          onChanged={() => { void Promise.all([reload(), campRead.reload()]); }} onSaid={(tone, text) => setNotice({ tone, text })} />
      )}
      {/* Session 5: who instructs and helps. Drawn only when the camp's sign-ups read (so never while camps are held). */}
      {camp && campRead.data && (
        <CampStaffPart slug={slug} eventId={eventId} campName={e.name} facts={camp} cancelled={!!e.cancelledAt}
          onSaid={(tone, text) => setNotice({ tone, text })} />
      )}
      <div className={`${css.pageGrid}${hasList ? '' : ` ${css.solo}`}`}>
        {hasList && (
          <div className={css.mainCol}>
            <div className={css.setupRows}>
              <ClubRowList label={W.page.setupRows}>
                <ClubRow as="button" aria-haspopup="dialog" onClick={() => setReading('about')} chevron title={W.cardTitle[e.kind]}
                  caption={<><span className={css.rowLine}>{eventDayLine(e)}</span><span className={css.rowLine}>{e.location}</span></>} />
                {signupHalf && (
                  <ClubRow as="button" aria-haspopup="dialog" onClick={() => setReading('signup')} chevron title={W.signupCard.title}
                    caption={signupRowLine} />
                )}
              </ClubRowList>
            </div>
            {/* Ruling 6 of 2026-12-02: a cancelled event has no Refund by hand card — its list's Still to refund view is that to-do,
                and each row's window carries Mark refunded. A live event keeps the card. The one exception: a refund whose sign-up is no
                longer on the list (the clean-up removes them 30 days after a cancel) has no window to open, so the card stays for it. */}
            {e.shownTo === 'everyone' && paidEventsOpen() && (!e.cancelledAt || cardRefunds.length > 0) && (
              <RefundByHandCard slug={slug} eventId={eventId} eventName={e.name} rows={cardRefunds}
                onDone={text => { setNotice({ tone: 'good', text }); void who.reload(); }} />
            )}
            <WhosComingCard slug={slug} event={e} shut={familyShut} data={who.data} teams={who.teams} both={who.both} error={who.error} today={today}
              onChanged={() => void who.reload()} onSaid={text => setNotice({ tone: 'good', text })} />
          </div>
        )}
        {/* The one event card (ruling 1): About and Sign-up, ONE pencil on the card (both halves live in the one event window, so a
            second pencil on Sign-up opened the same window; owner 2026-12-11), Cancel and Delete at its foot. */}
        <div className={css.setupCol}>
          <ClubSection title={W.cardTitle[e.kind]} actions={pencil(W.page.edit)}>
            {aboutFacts}
            {signupHalf && (
              <div className={css.half}>
                <div className={css.halfHead}>
                  <h2 className={repKit.sectionTitle}>{W.signupCard.title}</h2>
                </div>
                {signupHalf}
              </div>
            )}
            {doors(() => undefined)}
          </ClubSection>
        </div>
      </div>

      {/* Below the grid's width, each row opens its half to read, with its pencil (the shipped read-then-edit window). */}
      {reading === 'about' && (
        <KitDialog kind="form" size="medium" record title={W.cardTitle[e.kind]} onClose={() => setReading(null)}
          edit={{ editing: false, label: W.page.edit, onToggle: () => { setReading(null); setEditing(true); } }}>
          {aboutFacts}
          {/* A record's rare doors end its own body (2026-09-30), here the event's window, never under a long list. */}
          {doors(() => setReading(null))}
        </KitDialog>
      )}
      {reading === 'signup' && signupHalf && (
        <KitDialog kind="form" size="medium" record title={W.signupCard.title} onClose={() => setReading(null)}
          edit={{ editing: false, label: W.page.edit, onToggle: () => { setReading(null); setEditing(true); } }}>
          {signupHalf}
        </KitDialog>
      )}

      {editing && (
        <EventWindow slug={slug} event={e} venues={data?.venues ?? []} standing={data?.standing?.priced ?? 0} taxLocked={data?.campTax?.locked === true}
          onMove={() => { setEditing(false); void reread(); setMoving(true); }}
          onVenueAdded={v => setData(d => (d ? { ...d, venues: withVenue(d.venues, v) } : d))}
          onSaved={saved => setData(d => (d ? { ...d, event: saved } : d))}
          onClose={() => { setEditing(false); void reread(); }} />
      )}
      {moving && standing && (
        <MoveEventWindow slug={slug} event={e} venues={data?.venues ?? []} standing={standing} holdsFieldTime={fieldTime.length > 0}
          onVenueAdded={v => setData(d => (d ? { ...d, venues: withVenue(d.venues, v) } : d))}
          onClose={() => setMoving(false)}
          onMoved={(moved, said) => {
            setMoving(false);
            setData(d => (d ? { ...d, event: moved } : d));
            setNotice(said);
            void reread();
          }} />
      )}
      {cancelAsking && moneyCancel && preview && (
        <KitDialog kind="form" size="medium" busy={busy} onClose={() => { setCancelAsking(false); setCancelError(null); }} title={RW.club.cancel.title(e.name)}
          footer={(
            <>
              <DialogCancel>{RW.club.cancel.keep}</DialogCancel>
              {/* Ruling 4A-13: red, like Refund and take off the list. */}
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void setCancelled(true)}>{RW.club.cancel.go(backNow)}</button>
            </>
          )}>
          <p className={css.askMeta}>{eventDayLine(e)}</p>
          {eventDayPassed(e.endsOn, today) && <Callout tone="warn" role="note">{RW.club.cancel.dayPassed}</Callout>}
          <CancelTable preview={preview} teams={teamPreview} isPhone={isPhone} />
          {teamPreview && teamPreview.notes.n > 0 && (
            <p className={css.askBody}>{TBW.cancelled.notesLine(teamPreview.notes.n, money(teamPreview.notes.cents),
              teamPreview.notes.unsentCents > 0 ? money(teamPreview.notes.unsentCents) : null)}</p>
          )}
          {teamPreview && teamPreview.exempt > 0 && <p className={css.askBody}>{TBW.cancelled.notesExempt(teamPreview.exempt)}</p>}
          {preview.feesCents > 0 && <p className={css.askBody}>{RW.club.cancel.fees(preview.online.n, preview.feesCents)}</p>}
          {preview.online.cents > 0 && <p className={css.askBody}>{RW.club.cancel.balance(preview.online.cents)}</p>}
          {/* Session B2 (/accounting Session B NOTE, ruled 2026-12-12 item 4): a held refund needs balance cover too, if the club wins. */}
          {preview.disputed.n > 0 && <p className={css.askBody}>{RW.club.cancel.disputedBalance(preview.disputed.n, preview.disputed.cents)}</p>}
          {preview.emails > 0 && <p className={css.askBody}>{RW.club.cancel.emails(preview.emails)}</p>}
          {teamPreview && teamPreview.n > 0 && (
            <p className={css.askBody}>{teamPreview.notes.n > 0 ? TBW.cancelled.teamsEmail : TBW.cancelled.teamsEmailNoNote}</p>
          )}
          {cancelError && <p className={css.fieldError} role="alert">{cancelError}</p>}
        </KitDialog>
      )}
      {cancelResult && (
        <KitDialog kind="form" size="medium" onClose={() => setCancelResult(null)} title={RW.club.cancelled.title(e.name)}
          footer={<DialogCancel>{RW.club.byHand.close}</DialogCancel>}>
          <CancelledLines result={cancelResult} />
        </KitDialog>
      )}
      {cancelAsking && !(moneyCancel && preview) && (
        <KitDialog kind="question" busy={busy} onClose={() => { setCancelAsking(false); setCancelError(null); }} title={W.page.cancelAsk(e.name)}
          footer={(
            <>
              <DialogCancel>{W.page.keep}</DialogCancel>
              <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void setCancelled(true)}>{W.page.cancelGo}</button>
            </>
          )}>
          <p className={css.askMeta}>{eventDayLine(e)}</p>
          <p className={css.askBody}>{fieldTime.length && !fieldOf ? W.page.cancelBodySeveral(mayEmail) : W.page.cancelBody(fieldOf, mayEmail)}</p>
          {mayEmail && <p className={css.askBody}>{uncounted ? W.page.cancelSignupsUncounted : W.page.cancelSignups(familiesComing)}</p>}
          {campHeld > 0 && <p className={css.askBody}>{CAMP_SIGNUP_WORDS.page.cancelMoney(campHeld)}</p>}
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
            : uncounted ? W.page.putBackUncounted : W.page.putBackBody(familiesComing)}</p>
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
 * The Sign-up half (Part 3 Session 3, drawing tab 7; the layout of 2026-12-02, drawing tabs 1 and 4): Taking (until when, or
 * No), Spots, and Questions — the club's own, one a line (a health one marked), or None — with Edit beside them, the door to
 * the questions page (which still says how each is asked). Its pencil opens the event's window, where the tick, Spots and
 * Sign up by live. Never an answer, a name or an email here (Who's coming is 3B's).
 */
function SignupFacts({ slug, eventId, event: e, questions, now, shut }: {
  slug: string; eventId: string; event: ClubEvent; questions: NonNullable<EventRead['signupQuestions']>; now: string;
  /** A family would be refused (the card above says why): Taking reads No. */
  shut: boolean;
}) {
  const S = W.signupCard;
  const open = signupTakesChanges(e, now) && !shut;
  const labels = questions.map(q => (q.health ? `${q.label} (${S.health})` : q.label));
  const edit = <Link className={css.factDoor} href={`/${slug}/admin/events/${eventId}/questions`} aria-label={S.editQuestions}>{S.edit}</Link>;
  return (
    <dl className={css.facts}>
      <dt>{S.taking}</dt>
      {/* 3B question 2: an all-day event with no "Sign up by" takes sign-ups through its first day. */}
      <dd>{!open ? (e.cancelledAt ? S.takingCancelled : S.takingNo)
        : e.signup.closesOn || e.allDay ? S.takingUntil(eventDayLine({ startsOn: signupByDay(e), endsOn: signupByDay(e) })) : S.takingUntilStart}</dd>
      <dt>{TEAM_SIGNUP_WORDS.window.who}</dt>
      <dd>{TEAM_SIGNUP_WORDS.window.whoLabel[e.signup.who]}</dd>
      <dt>{S.spots}</dt>
      <dd>{e.signup.spots == null ? S.noLimit : e.signup.spots.toLocaleString('en-CA')}</dd>
      <dt>{S.questions}</dt>
      <dd>
        {labels.length === 0
          ? <span className={css.factWithDoor}>{S.none}{edit}</span>
          : <>{labels.map((l, i) => <span key={`${i}|${l}`} className={css.factLine}>{l}</span>)}<span className={css.factLine}>{edit}</span></>}
      </dd>
    </dl>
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
      <span className={`${css.factSub} ${css.publicHint}`}>{W.page.publicPageHint}</span>
    </>
  );
}

/** The cancel window's table (drawing tab 1): who, what they paid, what happens. A phone reads it as rows. */
function CancelTable({ preview: p, teams: t, isPhone }: { preview: ReturnType<typeof cancelPreview>; teams: TeamCancelPreview | null; isPhone: boolean }) {
  const C = RW.club.cancel;
  const T = TBW.cancelled;
  // Part 5 Session 3 part 4 (drawing tab 4): the teams' own section, by where their bills stand.
  const teamRows: { key: string; who: string; sub?: string; paid: string; what: string }[] = t ? [
    ...(t.paid.n > 0 ? [{ key: 't-paid', who: T.teamsPaid(t.paid.n), sub: t.paid.givenCents > 0 ? T.teamsPaidGiven(money(t.paid.givenCents)) : undefined, paid: money(t.paid.cents), what: T.teamsPaidWhat }] : []),
    ...(t.sent.n > 0 ? [{ key: 't-sent', who: T.teamsSent(t.sent.n), paid: money(t.sent.cents), what: T.teamsSentWhat }] : []),
    ...(t.billed > 0 ? [{ key: 't-billed', who: T.teamsBilled(t.billed), paid: PW.whosComing.noHow, what: T.teamsBilledWhat }] : []),
    ...(t.noBill > 0 ? [{ key: 't-none', who: T.teamsNoBill(t.noBill), paid: PW.whosComing.noHow, what: T.teamsNoBillWhat }] : []),
  ] : [];
  const rows = [
    ...(p.online.n > 0 ? [{ key: 'online', who: C.rows.online(p.online.n), paid: money(p.online.cents), what: C.what.online }] : []),
    ...(p.direct.n > 0 ? [{ key: 'direct', who: C.rows.direct(p.direct.n), paid: money(p.direct.cents), what: C.what.direct }] : []),
    ...(p.clearing.n > 0 ? [{ key: 'clearing', who: C.rows.clearing(p.clearing.n), paid: money(p.clearing.cents), what: C.what.clearing }] : []),
    ...(p.disputed.n > 0 ? [{ key: 'disputed', who: C.rows.disputed(p.disputed.n), paid: money(p.disputed.cents), what: C.what.disputed }] : []),
    ...(p.held > 0 ? [{ key: 'held', who: C.rows.held(p.held), paid: PW.whosComing.noHow, what: C.what.held }] : []),
  ];
  if (isPhone) {
    return (
      <div className={`${wc.rows} ${wc.ruled} ${wc.beforeText}`}>
        {rows.length > 0 && (
          <ClubRowList inset label={C.head.what}>
            {rows.map(r => <ClubRow key={r.key} title={r.who} caption={r.what} trail={<span className={wc.figure}>{r.paid}</span>} />)}
          </ClubRowList>
        )}
        {teamRows.length > 0 && (
          <ClubRowList inset label={T.teamsHead}>
            {teamRows.map(r => <ClubRow key={r.key} title={r.who} caption={r.sub ? `${r.sub}. ${r.what}` : r.what} trail={<span className={wc.figure}>{r.paid}</span>} />)}
          </ClubRowList>
        )}
      </div>
    );
  }
  return (
    <div className={`${repKit.tableFrame} ${wc.beforeText}`}>
      <table className={repKit.table}>
        <thead>
          <tr>
            <th scope="col">{C.head.who}</th>
            <th scope="col" className={repKit.num} style={{ width: '1%' }}>{C.head.paid}</th>
            <th scope="col">{C.head.what}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.key}>
              <td>{r.who}</td>
              <td className={repKit.num}>{r.paid}</td>
              <td>{r.what}</td>
            </tr>
          ))}
          {teamRows.length > 0 && (
            <tr className={wc.groupRow}><th scope="colgroup" colSpan={3}>{T.teamsHead}</th></tr>
          )}
          {teamRows.map(r => (
            <tr key={r.key}>
              <td>{r.who}{r.sub && <span className={wc.names}>{r.sub}</span>}</td>
              <td className={repKit.num}>{r.paid}</td>
              <td>{r.what}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** After the press (drawing tab 2): one line for each thing that happened, only when its count is above zero. */
function CancelledLines({ result: r }: { result: { money: CancelMoney; notices: { sent: number; failed: number } | null; noticesFailed: boolean } }) {
  const C = RW.club.cancelled;
  const m = r.money;
  const t = m.teams;
  const lines = [
    m.refunded.n > 0 ? C.refunded(m.refunded.n, m.refunded.cents) : null,
    m.couldnt.n > 0 ? C.couldnt(m.couldnt.n, m.couldnt.cents) : null,
    m.onItsWay > 0 ? C.onItsWay(m.onItsWay) : null,
    m.direct.n > 0 ? C.direct(m.direct.n, m.direct.cents) : null,
    m.clearing.n > 0 ? C.clearing(m.clearing.n, m.clearing.cents) : null,
    m.waitsForDispute?.n ? C.waitsForDispute(m.waitsForDispute.n, m.waitsForDispute.cents) : null,
    m.held > 0 ? C.held(m.held) : null,
    // Part 5 Session 3 part 4 (drawing tab 4): the team bills, then whether every team was told.
    t && t.n > 0 ? TBW.cancelled.doneTeams(t.n, t.paid.n, money(t.paid.cents), t.sent.n, money(t.sent.cents)) : null,
    t && t.n > 0 ? (t.failed.length ? TBW.moved.doneSome(t.told, t.failed) : TBW.moved.doneAll(t.n)) : null,
    r.noticesFailed ? W.page.noticesFailed
      : r.notices && r.notices.failed > 0 ? C.notEmailed(r.notices.failed)
        : r.notices && r.notices.sent > 0 ? C.emailed(r.notices.sent) : null,
  ].filter((l): l is string => !!l);
  return <div role="status">{lines.map(l => <p key={l} className={css.askBody}>{l}</p>)}</div>;
}
