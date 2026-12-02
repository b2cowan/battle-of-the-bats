'use client';
/**
 * WHO'S COMING (Board Ready Stage 5 Part 3 Session 3B; ruling 5 and 6, drawing tabs 7 and 8). The card under the Sign-up card
 * on an event's page, for anyone who opens Events:
 *   · the figures — Coming (people), Spots left (when spots are set), Sign-ups close — a joined band at a desk, rows on a
 *     phone (the portal's phone rule);
 *   · the sign-ups — a table at a desk (Sign-up with the names under it, People, Signed up, up to three of the club's own
 *     answers that aren't about health), one row each on a phone ("2 people, Apr 9"); each opens its window. A phone's rows
 *     sit straight in the card, never boxed again (walk §600 call 3: one frame);
 *   · Export — the house league's menu: Excel, CSV and PDF without contacts or health, "Excel with contact details", and
 *     "Excel with contact details and health answers" only for someone who also opens Registrations (logged, refused when
 *     the line can't be written: the route);
 *   · "Can't come anymore (n)" folded under the list; the clean-up's line once the event has passed or was cancelled.
 * A sign-up's window shows each person, the contact and the answers, a health answer only for someone who opens
 * Registrations; Send the link again (3B question 3) and Take off the list, which asks first and sends no email.
 * Part 4 Session 4A (drawing tabs 3 to 5): a paid sign-up's window offers Refund and take off the list (card and bank back the way
 * they came, a recorded payment onto Refund by hand), a payment taken back offers Take off the list or Mark received, and a
 * refund waiting on the club offers Mark refunded. A sign-up whose money went back ended, and reads under Can't come anymore.
 */
import { useCallback, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import ExportMenu from '@/components/admin/ExportMenu';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { useOrg } from '@/lib/org-context';
import { jsonInit, moneyFetch, refusalText } from '@/lib/money-fetch';
import { REFUND_WORDS as RW } from '@/lib/club-event-refund-words';
import { refundAmountCents, refundStanding, type RefundListRow } from '@/lib/club-event-refund';
import {
  downloadXLSX, generateCSV, downloadCSVBlob, buildFilename, serializeRows, serializeHeaders,
  downloadPDF, fetchResolvedPdfSettings, DEFAULT_PDF_SETTINGS, type ExportColumnDef,
} from '@/lib/export';
import { formulaSafeRow } from '@/lib/export/formula-safe';
import { STAFF_FORM_WORDS } from '@/lib/club-form-staff-words';
import { formatShortWeekdayDate, formatStoredDate, orgDayKey, tournamentToday } from '@/lib/timezone';
import { EVENTS_WORDS } from '@/lib/club-events-words';
import { answerKey, signupByDay, signupClosesAt, signupSendAgainRefusal, signupSpotsLeft, signupsRemovedOn, signupTakesChanges } from '@/lib/club-event-signup';
import { answerCell, answerColumns, comingPeople, exportPersonRows, namesLine } from '@/lib/club-event-whos-coming';
import type { ClubEvent } from '@/lib/club-events';
import type { ClubSignup, WhosComing as WhosComingData } from '@/lib/club-event-signup-server';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { DayField, FormError } from '../money/MoneyKit';
import { PAID_WORDS as PW, PAY_METHODS, type PayMethod } from '@/lib/club-event-paid-words';
import { heldUntilDay, money } from '@/lib/club-event-price';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { ClubRow, ClubRowList, ClubSection, repKit, useDeferredLoad } from '../RepKit';
import { JoinedBand } from '../schedules/ScheduleParts';
import { eventsApi } from './api';
import { MarkRefundedWindow, refundWhy } from './RefundByHand';
import css from './Events.module.css';
import wc from './WhosComing.module.css';

const W = EVENTS_WORDS.whosComing;
/** "Apr 8", of a day or of a moment (read on the club's day). */
const day = (value: string) => formatStoredDate(value, { withYear: false });
const count = (n: number) => n.toLocaleString('en-CA');

/** The health door (the route refuses anyone but Events and Registrations): one sign-up's, or every sign-up's for the file. */
const fetchHealth = (slug: string, eventId: string, signupId?: string) => moneyFetch<{ health: Record<string, Record<string, string>> }>(
  `${eventsApi(slug, `/${eventId}/signups/health`)}${signupId ? `&signup=${signupId}` : ''}`);

/** The card's read, and the event page's count for its cancel, put-back and delete questions. */
export function useWhosComing(slug: string, eventId: string, on: boolean) {
  const [data, setData] = useState<WhosComingData | null>(null);
  // Session 4A (ruling 4A-10): the event's Refund by hand rows, beside the list (none while paid events are closed).
  const [refunds, setRefunds] = useState<RefundListRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (!slug || !on) return;
    try {
      const r = await moneyFetch<{ whosComing: WhosComingData; refunds?: RefundListRow[] }>(eventsApi(slug, `/${eventId}/signups`));
      if (!r.ok) { setError(EVENTS_WORDS.list.loadFailed); return; }
      setError(null);
      setData(r.data.whosComing);
      setRefunds(r.data.refunds ?? []);
    } catch {
      setError(EVENTS_WORDS.list.loadFailed);
    }
  }, [slug, eventId, on]);
  useDeferredLoad(on && !!slug, reload);
  return { data, refunds, error, reload };
}

export default function WhosComingCard({ slug, event: e, data, error, today, onChanged, onSaid }: {
  slug: string; event: ClubEvent; data: WhosComingData | null; error: string | null;
  /** The club's day, for the clean-up line. */
  today: string;
  onChanged: () => void;
  onSaid: (text: string) => void;
}) {
  const isPhone = useIsPhone();
  const { currentOrg } = useOrg();
  const [open, setOpen] = useState<ClubSignup | null>(null);
  // The moment the card was read: whether sign-ups stopped early is judged once, not on every render (react purity).
  const [readAt] = useState(() => Date.now());
  const [foldOpen, setFoldOpen] = useState(false);
  const [releasedOpen, setReleasedOpen] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  if (error && !data) return <ClubSection title={W.title}><p className={css.loadFailed} role="alert">{error}</p></ClubSection>;
  if (!data) return null;

  const coming = data.signups.filter(s => s.state === 'coming');
  // A sign-up whose money went back (or whose hold the cancel ended) reads here too, with its refund pill (Session 4A).
  const notComing = data.signups.filter(s => s.state === 'not_coming' || s.state === 'ended');
  const cols = answerColumns(data.questions);
  const taking = signupTakesChanges(e);
  // Stopped by something other than its closing time (the tick taken off, or cancelled before it): the figure names no day it
  // didn't close on.
  const closesAt = Date.parse(signupClosesAt(e));
  const closedEarly = !taking && (!e.signup.on || readAt < closesAt || (!!e.cancelledAt && Date.parse(e.cancelledAt) < closesAt));
  // Session 4A: Paid is money standing with the club (never a refund begun or done, never a payment taken back), and Held counts
  // a debit still clearing unless its refund is waiting on it.
  const paidCents = coming.reduce((n, s) => {
    const m = s.money;
    if (!m || m.state !== 'paid') return n;
    if (refundStanding(m) === 'refundable') return n + m.totalCents;
    return m.refund && !m.refund.whole && m.refund.status === 'succeeded' ? n + Math.max(0, m.totalCents - m.refund.amountCents) : n;
  }, 0);
  const heldCents = coming.reduce((n, s) => {
    const m = s.money;
    return m && (m.state === 'held' || (m.state === 'clearing' && !m.refund)) ? n + m.totalCents : n;
  }, 0);
  const tiles = [
    { key: 'coming', label: W.coming, value: count(data.coming) },
    ...(e.signup.spots != null ? [{ key: 'left', label: W.spotsLeft, value: count(signupSpotsLeft(e.signup.spots, data.coming)!) }] : []),
    closedEarly ? { key: 'closes', label: W.closedEarlyLabel, value: W.closedEarly }
      : { key: 'closes', label: taking ? W.closes : W.closedFigure, value: day(signupByDay(e)) },
    // Part 4 (drawing tab 4): what the sign-ups coming have paid, and what they hold unpaid.
    ...(data.money ? [
      { key: 'paid', label: PW.whosComing.paid, value: money(paidCents) },
      { key: 'held', label: PW.whosComing.held, value: money(heldCents) },
    ] : []),
  ];
  const priced = !!data.money;
  const released = data.signups.filter(s => s.state === 'released');
  const passed = today > e.endsOn;
  // The removal's record only while nothing newer is on the list: sign-ups taken after a put-back have their own date.
  const removed = data.signups.length === 0 ? data.removed : null;
  const cleanUp = removed
    ? W.removed(removed.count, day(removed.on))
    : (passed || e.cancelledAt) && data.signups.length > 0 ? W.removeOn(formatShortWeekdayDate(signupsRemovedOn(e)), !!e.cancelledAt) : null;

  const exportOrg = currentOrg?.slug;
  const rows = exportPersonRows(data, day);
  async function exportWithHealth() {
    setExportError(null);
    const r = await fetchHealth(slug, e.id).catch(() => null);
    if (!r?.ok) { const failed = STAFF_FORM_WORDS.healthExportFailed; setExportError(r ? refusalText(r.data, failed) : failed); return; }
    await exportEventXlsx(e.name, exportOrg, data!, exportPersonRows(data!, day, r.data.health), true, true);
  }

  return (
    <ClubSection title={W.title}
      actions={(
        <ExportMenu
          formats={['xlsx', 'csv', 'pdf']}
          onExportXLSX={() => exportEventXlsx(e.name, exportOrg, data, rows, false, false)}
          onExportCSV={() => exportEventCsv(exportOrg, data, rows)}
          onExportPDF={() => exportEventPdf(e.name, exportOrg, currentOrg?.name, slug, rows)}
          pdfFeatureKey="league_exports"
          hasSensitiveOption
          sensitiveOptionLabel="Excel with contact details"
          onExportXLSXWithSensitive={() => exportEventXlsx(e.name, exportOrg, data, rows, true, false)}
          // Only for someone who also opens Registrations, and only when the form asks a health question.
          extraSensitiveOption={data.health.asked && data.health.readable ? {
            label: STAFF_FORM_WORDS.healthExport, hint: STAFF_FORM_WORDS.healthExportHint, onExport: exportWithHealth,
          } : undefined}
          planId={currentOrg?.planId}
          disabled={rows.length === 0}
        />
      )}>
      {exportError && <p className={css.fieldError} role="alert">{exportError}</p>}
      <div className={`${repKit.deskOnly} ${wc.band}`}><JoinedBand across label={W.title} tiles={tiles} /></div>
      <div className={`${repKit.phoneOnly} ${wc.band} ${wc.rows}`}>
        <ClubRowList inset label={W.title}>
          {tiles.map(t => <ClubRow key={t.key} title={t.label} trail={<span className={wc.figure}>{t.value}</span>} />)}
        </ClubRowList>
      </div>
      {/* Session 3 (owner ruling 2026-12-01 ask 3): families on the card page, in Spots left, not yet in the list. */}
      {!!data.money?.payingNow && <p className={wc.empty} role="status">{PW.whosComing.payingNow(data.money.payingNow)}</p>}

      {coming.length === 0 ? (removed ? null : <p className={wc.empty}>{W.empty}</p>) : isPhone ? (
        <div className={`${wc.rows} ${wc.ruled}`}>
          <ClubRowList inset label={W.title}>
            {coming.map(s => (
              <ClubRow key={s.id} as="button" onClick={() => setOpen(s)} aria-haspopup="dialog"
                title={s.contactName} caption={phoneCaption(s)}
                trail={<span className={wc.figure}>{s.money ? money(s.money.totalCents) : count(comingPeople(s).length)}</span>} chevron />
            ))}
          </ClubRowList>
        </div>
      ) : (
        <div className={repKit.tableFrame}>
          <table className={repKit.table}>
            <thead>
              <tr>
                <th scope="col">{W.cols.signup}</th>
                <th scope="col" className={repKit.num} style={{ width: '1%' }}>{W.cols.people}</th>
                {priced && <th scope="col" className={repKit.num} style={{ width: '1%' }}>{PW.whosComing.cols.amount}</th>}
                {priced && <th scope="col" style={{ width: '1%' }}>{PW.whosComing.cols.payment}</th>}
                {priced && <th scope="col" style={{ width: '1%' }}>{PW.whosComing.cols.how}</th>}
                <th scope="col" style={{ width: '1%' }}>{W.cols.signedUp}</th>
                {cols.map(q => <th key={q.id} scope="col">{q.label}</th>)}
                <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
              </tr>
            </thead>
            <tbody>
              {coming.map(s => (
                <tr key={s.id} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; setOpen(s); }}>
                  <td>
                    <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} aria-haspopup="dialog"
                      onClick={ev => { ev.stopPropagation(); setOpen(s); }}>{s.contactName}</button>
                    <span className={wc.names}>{namesLine(comingPeople(s))}</span>
                  </td>
                  <td className={repKit.num}>{count(comingPeople(s).length)}</td>
                  {priced && <td className={repKit.num}>{money(s.money ? s.money.totalCents : 0)}</td>}
                  {priced && <td className={wc.nowrap}><PaymentPill signup={s} /></td>}
                  {priced && <td className={wc.nowrap}>{s.money?.paidMethod ? PW.whosComing.how[s.money.paidMethod] : PW.whosComing.noHow}</td>}
                  <td className={wc.nowrap}>{day(s.createdAt)}</td>
                  {cols.map(q => <td key={q.id} className={wc.answer}>{answerCell(q, s)}</td>)}
                  <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {notComing.length > 0 && (
        <div className={wc.fold}>
          <button type="button" className={wc.foldButton} aria-expanded={foldOpen} onClick={() => setFoldOpen(o => !o)}>
            <ChevronRight size={14} aria-hidden className={foldOpen ? wc.foldOpen : undefined} /> {W.cantCome(notComing.length)}
          </button>
          {foldOpen && (
            <div className={isPhone ? `${wc.rows} ${wc.ruled}` : undefined}>
              <ClubRowList inset={isPhone} label={W.cantCome(notComing.length)}>
                {notComing.map(s => {
                  const pill = refundPill(s.money);
                  // A desk shows the refund as a pill beside the row; a phone says it in the caption (drawing tab 4).
                  return (
                    <ClubRow key={s.id} as="button" onClick={() => setOpen(s)} aria-haspopup="dialog" title={s.contactName}
                      caption={`${namesLine(s.people)}${pill && isPhone ? `. ${pill.label}` : ''}${s.endedAt ? `. ${W.cantComeSince(day(s.endedAt))}` : ''}`}
                      trail={pill && !isPhone ? <span className={`${repKit.chip}${pill.warn ? ` ${repKit.chipWarn}` : ''}`}>{pill.label}</span> : undefined} chevron />
                  );
                })}
              </ClubRowList>
            </div>
          )}
        </div>
      )}
      {released.length > 0 && (
        <div className={wc.fold}>
          <button type="button" className={wc.foldButton} aria-expanded={releasedOpen} onClick={() => setReleasedOpen(o => !o)}>
            <ChevronRight size={14} aria-hidden className={releasedOpen ? wc.foldOpen : undefined} /> {PW.whosComing.released(released.length)}
          </button>
          {releasedOpen && (
            <div className={isPhone ? `${wc.rows} ${wc.ruled}` : undefined}>
              <ClubRowList inset={isPhone} label={PW.whosComing.released(released.length)}>
                {released.map(s => (
                  <ClubRow key={s.id} as="button" onClick={() => setOpen(s)} aria-haspopup="dialog" title={s.contactName}
                    caption={`${namesLine(s.people)}${s.money ? `. ${PW.whosComing.window.releasedOn(day(heldUntilDay(s.money.heldUntil)))}` : ''}`}
                    trail={s.money ? <span className={wc.figure}>{money(s.money.totalCents)}</span> : undefined} chevron />
                ))}
              </ClubRowList>
            </div>
          )}
        </div>
      )}
      {data.health.asked && <p className={wc.note}>{data.health.readable ? W.healthNote : W.healthNoteClosed}</p>}
      {cleanUp && <p className={wc.note}>{cleanUp}</p>}

      {open && (
        <SignupWindow slug={slug} event={e} signup={open} data={data} onClose={() => setOpen(null)}
          onDone={text => { setOpen(null); onSaid(text); onChanged(); }} />
      )}
    </ClubSection>
  );
}

/** A sign-up's window (drawing tab 7): each person, the contact, the answers; Send the link again and Take off the list. */
function SignupWindow({ slug, event: e, signup: s, data, onClose, onDone }: {
  slug: string; event: ClubEvent; signup: ClubSignup; data: WhosComingData; onClose: () => void; onDone: (text: string) => void;
}) {
  const WW = W.window;
  const [health, setHealth] = useState<Record<string, string> | null>(null);
  const [healthFailed, setHealthFailed] = useState(false);
  const [asking, setAsking] = useState(false);
  const [receiving, setReceiving] = useState(false);
  const [undoing, setUndoing] = useState(false);
  // Session 4A: the question a paid sign-up's Take off the list asks (refund it, or take it off with nothing to refund), and Mark refunded.
  const [refunding, setRefunding] = useState<'refund' | 'takenBack' | null>(null);
  const [marking, setMarking] = useState(false);
  // The moment the window opened: whether its hold has run out is read once, not on every render.
  const [openedAt] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const readHealth = useCallback(async () => {
    // A "Can't come anymore" sign-up shows no answers (they went when it ended).
    if (s.state !== 'coming' || !data.health.asked || !data.health.readable) return;
    const r = await fetchHealth(slug, e.id, s.id).catch(() => null);
    if (!r?.ok) { setHealthFailed(true); return; }
    setHealth(r.data.health[s.id] ?? {});
  }, [data.health, e.id, slug, s.id, s.state]);
  useDeferredLoad(true, readHealth);

  const act = (what: 'take_off' | 'send_again') => moneyAct({ act: what }, what === 'send_again' ? W.say.sentAgain(s.contactEmail) : W.say.tookOff);

  /** Refund and take off the list (Session 4A): the page says what the refund did, by what Stripe answered. */
  async function refundAndTakeOff(amountCents: number, recordedPayment: boolean) {
    if (busy) return;
    setBusy(true); setError(null);
    const r = await postSignupActFull(slug, e.id, s.id, { act: 'refund_take_off' });
    setBusy(false);
    if (r.failed) { setError(r.failed); return; }
    const C = RW.club.cancelled;
    onDone(r.status === 'pending' ? C.onItsWay(1) : r.status === 'by_hand' ? (recordedPayment ? C.direct(1, amountCents) : C.couldnt(1, amountCents))
      : r.status === 'succeeded' ? C.refunded(1, amountCents) : W.say.tookOff);
  }

  async function moneyAct(body: Record<string, unknown>, said: string) {
    if (busy) return;
    setBusy(true); setError(null);
    const failed = await postSignupAct(slug, e.id, s.id, body);
    setBusy(false);
    if (failed) setError(failed); else onDone(said);
  }

  const answerOf = (q: WhosComingData['questions'][number], person: number | null): string => {
    const key = answerKey(person, q.id);
    if (!q.health) return s.answers[key] ?? WW.noAnswer;
    if (!data.health.readable) return WW.healthHidden;
    if (healthFailed) return W.say.healthFailed;
    return health == null ? WW.healthLoading : health[key] ?? WW.noAnswer;
  };
  const per = data.questions.filter(q => q.asked === 'per_subject');
  const once = data.questions.filter(q => q.asked === 'once');
  const canSendAgain = !signupSendAgainRefusal(e, s.state, tournamentToday());
  // Part 4 (rulings 7 and 8): money on the sign-up. Mark received while held, or after the release (back on only while spots
  // remain: the server says); undo a Mark received. Session 4A: what the money is decides the doors (refundStanding).
  const m = paidEventsOpen() ? s.money : null;
  const standing = refundStanding(m);
  // Session 3: a card or bank payment is Stripe's answer — never marked or undone by hand (ES038), except one the bank or card
  // company took back (Session 4A ruling 4A-9): the family may pay another way, and Mark received says so.
  const canReceive = !!m && !e.cancelledAt
    && ((!m.rail && (m.state === 'held' || (m.state === 'released' && s.state !== 'not_coming'))) || standing === 'taken_back');
  const canUndo = !!m && !m.rail && m.state === 'paid' && !m.refund;
  const recorded = !!m && (!m.rail || !!m.receivedAgainAt);
  // Refund and take off the list: a payment that still stands. A refund waiting on the club is marked refunded from here too.
  const canRefund = standing === 'refundable';
  const canTakeOffTakenBack = standing === 'taken_back';
  const markable = m?.refund?.status === 'by_hand' ? m.refund : null;
  // A paid sign-up never takes the plain Take off the list: its money decides which door it has.
  const plainTakeOff = standing === 'none';
  const refundCents = m ? refundAmountCents(m) : 0;
  const lastReceived = m ? m.marks.map(k => k.act).lastIndexOf('received') : -1;

  if (receiving && m) {
    return <ReceiveWindow slug={slug} event={e} signup={s} money={m} onClose={() => setReceiving(false)} onDone={onDone} />;
  }
  if (undoing && m) {
    const ended = Date.parse(m.heldUntil) <= openedAt;
    return (
      <KitDialog kind="question" busy={busy} onClose={() => { setUndoing(false); setError(null); }} title={PW.receive.undoTitle}
        footer={(
          <>
            <DialogCancel>{PW.receive.keep}</DialogCancel>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void moneyAct({ act: 'undo_received' }, PW.receive.say.undone)}>{PW.receive.undoGo}</button>
          </>
        )}>
        <p className={css.askMeta}>{s.contactName}</p>
        <p className={css.askBody}>{ended ? PW.receive.undoBodyEnded : PW.receive.undoBody(formatShortWeekdayDate(heldUntilDay(m.heldUntil)))}</p>
        {error && <p className={css.fieldError} role="alert">{error}</p>}
      </KitDialog>
    );
  }
  if (marking && markable) {
    return <MarkRefundedWindow slug={slug} eventId={e.id} eventName={e.name} refundId={markable.id} name={s.contactName} amountCents={markable.amountCents}
      onClose={() => setMarking(false)} onDone={onDone} />;
  }
  if (refunding && m) {
    const TO = RW.club.takeOff;
    const refund = refunding === 'refund';
    const methodKey = m.paidMethod === 'cash' || m.paidMethod === 'cheque' || m.paidMethod === 'etransfer' ? m.paidMethod : 'other';
    const title = !refund ? TO.takenBackTitle(s.contactName) : recorded ? TO.directTitle(s.contactName) : TO.cardTitle(s.contactName, refundCents);
    const body = !refund ? TO.takenBack(refundCents)
      : recorded ? TO.direct(refundCents, methodKey, m.sellerName)
        : m.rail === 'bank_debit' ? TO.bank(refundCents, m.chargeCents - m.totalCents) : TO.card(refundCents, m.chargeCents - m.totalCents);
    return (
      <KitDialog kind="question" busy={busy} onClose={() => { setRefunding(null); setError(null); }} title={title}
        footer={(
          <>
            <DialogCancel>{TO.keep}</DialogCancel>
            <button type="button" className="btn btn-danger" disabled={busy}
              onClick={() => void (refund ? refundAndTakeOff(refundCents, recorded) : moneyAct({ act: 'take_off' }, W.say.tookOff))}>{refund ? (recorded ? TO.goDirect : TO.go) : RW.club.takenBack.takeOff}</button>
          </>
        )}>
        <p className={css.askMeta}>{namesLine(s.people)}</p>
        <p className={css.askBody}>{body}</p>
        <p className={css.askBody}>{TO.names}</p>
        {refund && <p className={css.askBody}>{TO.kept(s.contactName)}</p>}
        {error && <p className={css.fieldError} role="alert">{error}</p>}
      </KitDialog>
    );
  }
  if (asking) {
    return (
      <KitDialog kind="question" busy={busy} onClose={() => { setAsking(false); setError(null); }} title={WW.takeOffAsk(s.contactName)}
        footer={(
          <>
            <DialogCancel>{WW.keep}</DialogCancel>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void act('take_off')}>{WW.takeOffGo}</button>
          </>
        )}>
        <p className={css.askMeta}>{namesLine(s.people)}</p>
        <p className={css.askBody}>{WW.takeOffBody(s.state === 'coming' && e.signup.spots != null)}</p>
        {error && <p className={css.fieldError} role="alert">{error}</p>}
      </KitDialog>
    );
  }
  return (
    <KitDialog kind="form" record size="medium" eyebrow={WW.eyebrow} title={s.contactName} onClose={onClose} busy={busy}
      footerStart={error ? <p className={css.fieldError} role="alert">{error}</p> : canSendAgain ? <p className={css.factSub}>{WW.sendAgainHint(s.contactEmail)}</p> : undefined}
      footer={(
        <>
          {plainTakeOff && <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setAsking(true)}>{WW.takeOff}</button>}
          {canRefund && <button type="button" className="btn btn-danger" disabled={busy} onClick={() => setRefunding('refund')}>{recorded ? RW.club.takeOff.goDirect : RW.club.takeOff.go}</button>}
          {canTakeOffTakenBack && <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setRefunding('takenBack')}>{RW.club.takenBack.takeOff}</button>}
          {canUndo && <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setUndoing(true)}>{PW.whosComing.window.undo}</button>}
          {canSendAgain
            ? <button type="button" className={`btn ${canReceive || canRefund || !!markable ? 'btn-outline' : 'btn-lime'}`} disabled={busy} onClick={() => void act('send_again')}>{WW.sendAgain}</button>
            : !canReceive && !markable && <DialogCancel>{WW.close}</DialogCancel>}
          {canReceive && <button type="button" className="btn btn-lime" disabled={busy} onClick={() => setReceiving(true)}>{PW.whosComing.window.markReceived}</button>}
          {markable && <button type="button" className="btn btn-lime" disabled={busy} onClick={() => setMarking(true)}>{RW.club.byHand.mark}</button>}
        </>
      )}>
      <dl className={css.facts}>
        <dt>{WW.people}</dt>
        <dd>{s.people.map(p => (
          <span key={p.position} className={css.factLine}>
            {p.firstName} {p.lastName}
            <span className={css.factSub}>{p.child ? WW.child : WW.adult}{!p.coming || s.state !== 'coming' ? `, ${WW.notComing.toLowerCase()}` : ''}</span>
          </span>
        ))}</dd>
        <dt>{WW.contact}</dt>
        <dd>{s.contactName}<span className={css.factSub}>{s.contactEmail}</span></dd>
        <dt>{WW.signedUp}</dt>
        <dd>{formatShortWeekdayDate(orgDayKey(s.createdAt))}</dd>
        <dt>{WW.reference}</dt>
        <dd>{s.ref}</dd>
        {m && (
          <>
            <dt>{PW.whosComing.window.amount}</dt>
            <dd>{money(m.totalCents)}{m.taxCents > 0 && m.taxName && <span className={css.factSub}>{PW.whosComing.window.includesTax(m.taxCents, m.taxName)}</span>}</dd>
            <dt>{PW.whosComing.window.payment}</dt>
            <dd>
              <PaymentPill signup={s} long />
              <span className={css.factSub}>
                {m.state === 'paid' && m.paidOn && m.paidMethod && m.rail ? `${PW.whosComing.window.paidOn(formatShortWeekdayDate(m.paidOn), PW.whosComing.how[m.paidMethod])}. ${PW.whosComing.window.paysOnline(PW.whosComing.how[m.rail])}`
                  : m.state === 'clearing' ? PW.whosComing.window.clearingSince(formatShortWeekdayDate(orgDayKey(m.startedAt)))
                  : m.state === 'paid' && m.paidOn && m.paidMethod ? PW.whosComing.window.paidOn(formatShortWeekdayDate(m.paidOn), PW.whosComing.how[m.paidMethod])
                  : m.state === 'released' ? PW.whosComing.window.releasedOn(formatShortWeekdayDate(heldUntilDay(m.heldUntil)))
                    : PW.whosComing.window.paysDirect}
              </span>
              {/* Paid again after it was taken back: its last Mark received says so (4A-9), in its own words, below. */}
              {m.marks.map((k, i) => (k.act === 'received' && !!m.receivedAgainAt && !!m.reversedAt && i === lastReceived ? null : (
                <span key={i} className={css.factSub}>
                  {k.act === 'received' ? PW.whosComing.window.marked(k.by, formatShortWeekdayDate(orgDayKey(k.at))) : PW.whosComing.window.undone(k.by, formatShortWeekdayDate(orgDayKey(k.at)))}
                </span>
              )))}
              {standing === 'taken_back' && <span className={css.factSub}>{RW.club.takenBack.line}</span>}
              {!!m.reversedAt && !!m.receivedAgainAt && lastReceived >= 0 && (
                <span className={css.factSub}>{RW.club.takenBack.receivedAgain(m.marks[lastReceived].by, formatShortWeekdayDate(orgDayKey(m.marks[lastReceived].at)))}</span>
              )}
              {standing === 'clearing' && <span className={css.factSub}>{RW.club.takeOff.clearing}</span>}
              {m.refund && refundLines(m.refund).map(line => <span key={line} className={css.factSub}>{line}</span>)}
            </dd>
          </>
        )}
      </dl>
      {s.state === 'coming' && (per.length > 0 || once.length > 0) && (
        <dl className={`${css.facts} ${wc.answers}`}>
          {[...comingPeople(s).flatMap(p => per.map(q => ({ q, person: p.position as number | null, who: p.firstName }))),
            ...once.map(q => ({ q, person: null as number | null, who: WW.forSignup as string }))].map(a => (
            <div key={`${a.person ?? 'once'}.${a.q.id}`} className={wc.pair}>
              <dt>{a.q.label}<span className={css.factSub}>{a.who}</span></dt>
              <dd className={a.q.health && !data.health.readable ? wc.hidden : undefined}>{answerOf(a.q, a.person)}</dd>
            </div>
          ))}
        </dl>
      )}
    </KitDialog>
  );
}

// ─── The files (house league's menu; a health answer only in the logged opt-in file) ──────────────────────────────────────

function fileCols(data: WhosComingData, withHealth: boolean): ExportColumnDef[] {
  return [
    { label: 'First Name', key: 'firstName', format: 'text' },
    { label: 'Last Name', key: 'lastName', format: 'text' },
    { label: 'Adult or Child', key: 'adultOrChild', format: 'text' },
    { label: 'Sign-up', key: 'signup', format: 'text' },
    { label: 'Contact Email', key: 'contactEmail', format: 'text', sensitive: true },
    { label: 'Signed Up', key: 'signedUp', format: 'text' },
    { label: 'Reference', key: 'reference', format: 'text' },
    // A health column is sensitive, and is in no file but the one that asked for health answers.
    ...data.questions.filter(q => withHealth || !q.health)
      .map(q => ({ label: q.label, key: `a:${q.id}`, format: 'text' as const, ...(q.health ? { sensitive: true } : {}) })),
  ];
}

async function exportEventXlsx(eventName: string, org: string | undefined, data: WhosComingData, rows: Record<string, string>[], withContacts: boolean, withHealth: boolean) {
  if (!rows.length) return;
  const cols = fileCols(data, withHealth);
  const dataset = withHealth ? 'event-sign-ups-with-health-answers' : withContacts ? 'event-sign-ups-with-contacts' : 'event-sign-ups';
  await downloadXLSX(buildFilename({ org, dataset, scope: eventName }, 'xlsx'),
    serializeHeaders(cols, withContacts), serializeRows(rows, cols, withContacts), 'Sign-ups');
}

function exportEventCsv(org: string | undefined, data: WhosComingData, rows: Record<string, string>[]) {
  const cols = fileCols(data, false);
  // Every cell formula-safe: the names and answers come from a public form (lib/export/formula-safe.ts).
  downloadCSVBlob(buildFilename({ org, dataset: 'event-sign-ups' }, 'csv'),
    generateCSV(formulaSafeRow(serializeHeaders(cols)), serializeRows(rows, cols).map(formulaSafeRow)));
}

/** The list on paper: names, Adult or Child, the sign-up and its day. No contact, no answer (it gets left on a table). */
async function exportEventPdf(eventName: string, org: string | undefined, orgName: string | undefined, slug: string, rows: Record<string, string>[]) {
  if (!rows.length) return;
  const settings = { ...DEFAULT_PDF_SETTINGS, ...((await fetchResolvedPdfSettings(`/api/admin/org/pdf-settings?orgSlug=${encodeURIComponent(slug)}&resolve=1`)) ?? {}) };
  const cols: ExportColumnDef[] = [
    { label: 'Name', key: 'name', format: 'text' },
    { label: 'Adult or Child', key: 'adultOrChild', format: 'text' },
    { label: 'Sign-up', key: 'signup', format: 'text' },
    { label: 'Signed Up', key: 'signedUp', format: 'text' },
  ];
  const pdfRows = rows.map(r => [`${r.firstName} ${r.lastName}`, r.adultOrChild, r.signup, r.signedUp]);
  await downloadPDF(buildFilename({ org, dataset: 'event-sign-ups', scope: eventName }, 'pdf'), W.title,
    // dot-join-ok: a PDF's quiet subtitle, two items (the registrations file's own form).
    [eventName, `${count(rows.length)} ${rows.length === 1 ? 'person' : 'people'}`].join('  ·  '),
    serializeHeaders(cols), pdfRows, settings, { identity: orgName });
}

/** One press on a sign-up (the route's acts): null when it landed, else the refusal's words. */
async function postSignupAct(slug: string, eventId: string, signupId: string, body: Record<string, unknown>): Promise<string | null> {
  return (await postSignupActFull(slug, eventId, signupId, body)).failed;
}

/** The same press, with what a refund did (Session 4A: `status` is succeeded, pending or by_hand when Stripe refused). */
async function postSignupActFull(slug: string, eventId: string, signupId: string, body: Record<string, unknown>): Promise<{ failed: string | null; status: string | null }> {
  try {
    const r = await moneyFetch<{ ok?: true; error?: string; status?: string | null }>(eventsApi(slug, `/${eventId}/signups/${signupId}`), jsonInit('POST', body));
    return r.ok ? { failed: null, status: r.data.status ?? null } : { failed: refusalText(r.data, EVENTS_WORDS.say.failed), status: null };
  } catch {
    return { failed: EVENTS_WORDS.say.failed, status: null };
  }
}

/** A sign-up's payment, as house league's fee pills read it (drawing tab 4): Held until {day} (amber), Paid (green), Released. */
function PaymentPill({ signup: s, long = false }: { signup: ClubSignup; long?: boolean }) {
  const m = s.money;
  // Session 4A: a refund and a payment taken back say so (Refunded, Refund on its way, Refund by hand, Taken back, Refund when it clears).
  const refund = refundPill(m);
  if (refund) return <span className={`${repKit.chip}${refund.warn ? ` ${repKit.chipWarn}` : ''}`}>{refund.label}</span>;
  if (!m || m.state === 'ended') return <>{PW.whosComing.noHow}</>;
  if (m.state === 'paid') return <span className={`${repKit.chip} ${repKit.chipGood}`}>{PW.whosComing.paidPill}</span>;
  if (m.state === 'clearing') return <span className={`${repKit.chip} ${repKit.chipWarn}`}>{PW.whosComing.clearingPill}</span>;
  if (m.state === 'held') {
    const d = heldUntilDay(m.heldUntil);
    return <span className={`${repKit.chip} ${repKit.chipWarn}`}>{long ? PW.whosComing.window.heldUntil(formatShortWeekdayDate(d)) : PW.whosComing.heldUntilPill(day(d))}</span>;
  }
  return <span className={repKit.chip}>{PW.whosComing.releasedPill}</span>;
}

/** A refund's lines in a sign-up's window: where it stands, who marked it and when, and its credit note's number. */
function refundLines(r: NonNullable<NonNullable<ClubSignup['money']>['refund']>): string[] {
  const lines: string[] = [];
  const why = refundWhy(r);
  if (why) lines.push(why);
  if (r.marked) lines.push(RW.club.byHand.marked(r.marked.by, formatShortWeekdayDate(orgDayKey(r.marked.at)), r.marked.method));
  if (r.creditNote) lines.push(RW.email.creditNote.heading(r.creditNote));
  return lines;
}

/** What a refund or a payment taken back says on a pill (a phone row says it in words): null when the money is as it was. A part refund
 *  from the club's own Stripe dashboard leaves the sign-up standing and paid, so it has no pill (4B finishes it). */
function refundPill(m: ClubSignup['money']): { label: string; warn: boolean } | null {
  if (!m) return null;
  const P = RW.club.pills;
  const r = m.refund;
  if (r && (r.whole || r.status !== 'succeeded')) {
    return r.status === 'succeeded' ? { label: P.refunded, warn: false }
      : r.status === 'pending' ? { label: P.onItsWay, warn: true }
        : r.status === 'by_hand' ? { label: P.byHand, warn: true }
          : { label: P.clearing, warn: true };
  }
  return refundStanding(m) === 'taken_back' ? { label: P.takenBack, warn: true } : null;
}

/** The phone row's caption: "5 people, held until Apr 19", "2 people, paid", or the shipped "2 people, Apr 9" when free. */
function phoneCaption(s: ClubSignup): string {
  const n = comingPeople(s).length;
  const refund = refundPill(s.money);
  if (refund) return W.phoneSub(n, refund.label.toLowerCase());
  if (s.money?.state === 'held') return PW.whosComing.phoneHeld(n, day(heldUntilDay(s.money.heldUntil)));
  if (s.money?.state === 'clearing') return PW.whosComing.phoneClearing(n);
  if (s.money?.state === 'paid') return PW.whosComing.phonePaid(n);
  return W.phoneSub(n, day(s.createdAt));
}

/**
 * MARK RECEIVED (house league's shipped window, ruling 7): the whole amount read-only (no part payments), the day it came (not
 * in the future) and how. A sign-up whose spots went back says that marking it puts it back; the server refuses when no spots
 * remain, in words.
 */
function ReceiveWindow({ slug, event: e, signup: s, money: m, onClose, onDone }: {
  slug: string; event: ClubEvent; signup: ClubSignup; money: NonNullable<ClubSignup['money']>; onClose: () => void; onDone: (text: string) => void;
}) {
  const R = PW.receive;
  const today = tournamentToday();
  const [on, setOn] = useState(today);
  const [method, setMethod] = useState<PayMethod | ''>('');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openedAt] = useState(() => Date.now());
  async function go() {
    if (busy) return;
    if (!on || on > today || !method) { setError(R.say.refused); return; }
    setBusy(true); setError(null);
    const failed = await postSignupAct(slug, e.id, s.id, { act: 'received', on, method, reference });
    setBusy(false);
    if (failed) setError(failed); else onDone(R.say.done);
  }
  // A payment taken back (Session 4A) is paid, not held: no hold has run out, so nothing is put back.
  const ranOut = m.state === 'released' || (m.state !== 'paid' && Date.parse(m.heldUntil) <= openedAt);
  return (
    <KitDialog kind="form" size="medium" eyebrow={e.name} title={`${R.title}: ${s.contactName}`} onClose={onClose} busy={busy}
      footerStart={<span>{money(m.totalCents)}</span>}
      footer={(
        <>
          <DialogCancel>{R.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void go()}>{R.go}</button>
        </>
      )}>
      <FormError>{error}</FormError>
      {ranOut && <p className={ck.notice} role="note">{R.putsBack}</p>}
      <div className={ck.field}>
        <span className={ck.label}>{R.amount}</span>
        <div className={repKit.readonlyValue}>{money(m.totalCents)}</div>
        <p className={ck.hint}>{R.amountHint}</p>
      </div>
      <div className={css.twoCol}>
        <DayField id="ev-recv-day" label={R.day} value={on} onChange={setOn} max={today} />
        <label className={ck.field} htmlFor="ev-recv-how">
          <span className={ck.label}>{R.how}<span className={repKit.req} aria-hidden>*</span></span>
          <select id="ev-recv-how" className={ck.select} value={method} onChange={ev => setMethod(ev.target.value as PayMethod | '')}>
            <option value="">{R.choose}</option>
            {PAY_METHODS.map(k => <option key={k} value={k}>{PW.whosComing.how[k]}</option>)}
          </select>
        </label>
      </div>
      <div className={ck.field}>
        <label className={ck.label} htmlFor="ev-recv-ref">{R.reference}</label>
        <input id="ev-recv-ref" className={ck.input} maxLength={60} value={reference} onChange={ev => setReference(ev.target.value)} aria-describedby="ev-recv-ref-hint" />
        <p className={ck.hint} id="ev-recv-ref-hint">{R.referenceHint}</p>
      </div>
    </KitDialog>
  );
}
