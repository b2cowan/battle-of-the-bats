'use client';
/**
 * OUR LIST — a rep team's one list for a club's free event (Board Ready Stage 5 Part 5 Session 2; drawing tab 3 frames 3 to 6,
 * rulings 35 to 49). Opened from the club event's sheet on the team's schedule.
 *   · Four sections, each "Players, 12 of 14" with Tick all and Clear: the roster's players (a child), the family contacts (an
 *     adult; only for staff who see them on the roster, /legal S13 — anyone else reads how many are on it), the team's staff,
 *     and the people added by name (+ Add someone; a child is a first name and a last initial, /legal S9).
 *   · The whole row is the tick. A pick-one question the club asks (a Meal) is a chip on a ticked row; never a health one.
 *   · It saves as you tick (call 1 of the session: the club is told when it finishes editing, not here). Any staff builds it;
 *     a head coach sends it, asked once. Once sent only a head coach changes it, at once (call 2). A name the club took off
 *     stays unticked and says so (call 5).
 *   · "We're not coming as a team" is a quiet button beside Send in the foot (a head coach's; owner 2026-12-09, it was
 *     drawn inside a ⋯ menu of one).
 *   · Send waits when nothing is ticked, when the list is over the spots left, when sign-ups have closed, and when the club
 *     has no contact for food needs (the /legal M1 note, word for word, points at it).
 *   · Part 3 (mig 638; drawing BOARD_READY_STAGE5_P5_S3P3_DRAWINGS.html tabs 1, 2, 7): a SENT list on a priced event changes as a
 *     draft. A name ticked since the send reads "New, adult"; a sent name unticked reads "Taking off asks the club"; a name on the
 *     open request reads "Asked to take off, May 17" (unticked: call 1). Any staff ticks; a head coach's Send the changes asks once,
 *     with what the bill becomes and who the club is asked to take off. The ticks wait until then.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import QuestionShell, { QuestionCancel } from './QuestionShell';
import { useRecordAutosave } from './useRecordAutosave';
import { SavePill } from '@/components/admin/kit/club/RepKit';
import own from './TeamListWindow.module.css';
import { TEAM_SIGNUP_WORDS, listSenderWords, listShutWords } from '@/lib/club-event-team-words';
import { TEAM_BILL_WORDS } from '@/lib/club-event-team-bill-words';
import { listTotal, money, taxInside } from '@/lib/club-event-price';
import type { CoachTeamListView, ListAct, ListPerson } from '@/lib/club-event-team-list-server';
import TeamSendBillAsk from './TeamSendBillAsk';
import { joinWithAnd } from '@/lib/utils';

const L = TEAM_SIGNUP_WORDS.list;
type Answers = Record<string, Record<string, string>>;
type Draft = { ticked: Set<string>; answers: Answers; added: ListPerson[] };
const SB = TEAM_BILL_WORDS.send;
const CH = TEAM_BILL_WORDS.change;
const CA = TEAM_BILL_WORDS.changeAsk;
/** Part 4: a list the club moved after it was sent. */
const MW = TEAM_BILL_WORDS.moved;

/** The Send the changes question's facts: a short label and a short value per row (never a paragraph). */
function AskFacts({ rows }: { rows: Array<[string, string]> }) {
  return (
    <dl className={own.askFacts}>
      {rows.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}
/** What a priced send question showed (part 2a): checked in the lock, so a price, policy or day that moved is refused. Part 3
 *  adds what the window knew: the list was sent (a send-changes question) or not, and the draft's stamp. */
type Expect = { total?: number; tax?: number; policy?: string | null; when?: string; sent?: boolean; draft?: string | null };
/** "Grace Lee and Tom Park", "Leo Martin, Noah Singh and Ava Chen". */
/** A person as the SEND left them: on the list (still coming), whether or not the draft unticks them. */
const wasSent = (p: ListPerson) => p.mark === 'off' || p.mark === 'asked' || (p.mark === null && p.ticked);
/** A refused write; a send refused because something moved carries the fresh list (the question redraws with it). */
class ListError extends Error { constructor(message: string, readonly list: CoachTeamListView | null) { super(message); } }

/** The list's people in its own order: players, family contacts, staff, then the names added. */
const everyone = (v: CoachTeamListView, added: readonly ListPerson[]) => [...v.players, ...(v.contacts ?? []), ...v.staff, ...added];

const newKey = () => `a:${Math.random().toString(36).slice(2, 12).padEnd(8, '0')}`;

export default function TeamListWindow({ orgSlug, teamId, eventId, onClose, onChanged }: {
  orgSlug: string; teamId: string; eventId: string;
  onClose: () => void;
  /** The list changed (saved, sent, or not coming): the schedule's row reads its answer again. */
  onChanged: () => void;
}) {
  const url = `/api/coaches/${orgSlug}/teams/${teamId}/club-event-lists/${eventId}`;
  const [view, setView] = useState<CoachTeamListView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [answers, setAnswers] = useState<Answers>({});
  const [added, setAdded] = useState<ListPerson[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<'send' | 'not_coming' | null>(null);
  /** The amber line: what moved while the send question was open (nothing was sent). */
  const [changedLine, setChangedLine] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const changed = useRef(false);

  /** Take the server's list as the window's own: its ticks, its answers, its added names. */
  const adopt = useCallback((v: CoachTeamListView) => {
    setView(v);
    const all = everyone(v, v.added);
    setTicked(new Set(all.filter(p => p.ticked).map(p => p.key)));
    setAnswers(Object.fromEntries(all.filter(p => Object.keys(p.answers).length).map(p => [p.key, { ...p.answers }])));
    setAdded(v.added);
  }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const r = await fetch(url);
        const data = await r.json().catch(() => ({}));
        if (!live) return;
        if (!r.ok) { setLoadError(data.error ?? L.say.failed); return; }
        adopt(data.list);
      } catch {
        if (live) setLoadError(L.say.failed);
      }
    })();
    return () => { live = false; };
  }, [url, adopt]);

  /** One write of the list; the server's list back, or a sentence the coach can act on. */
  const request = useCallback(async (act: ListAct, next: Draft, signal?: AbortSignal, expect?: Expect): Promise<CoachTeamListView> => {
    if (!view) throw new Error(L.say.failed);
    const people = everyone(view, next.added).filter(p => next.ticked.has(p.key)).map(p => ({ key: p.key, first: p.first, last: p.last, child: p.child }));
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ act, people, answers: next.answers, ...(expect ? { expect } : {}) }), signal });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new ListError(data.error ?? L.say.failed, data.list ?? null);
    changed.current = true;
    return data.list as CoachTeamListView;
  }, [url, view]);

  // Saves as you tick (the house autosave: one save at a time, a burst of ticks is one save, a stalled save says so).
  const latest = useRef<Draft>({ ticked, answers, added });
  latest.current = { ticked, answers, added };
  // The draft's stamp as the server last gave it: a save that lands just before Send moves it, and Send must carry the new one
  // (else the database reads the coach's own save as someone else's change and refuses, /review).
  const draftStamp = useRef<string | null>(null);
  draftStamp.current = view?.change?.draftAt ?? null;
  const editableNow = !!view && view.canEdit && !view.shut;
  const autosave = useRecordAutosave({
    enabled: editableNow, loading: !view, blocked: null, failText: L.say.failed,
    sig: JSON.stringify([[...ticked].sort(), answers, added.map(p => [p.key, p.first, p.last, p.child])]),
    // A save keeps the window's own ticks (more may be waiting); it takes the server's answer and the rest of its view.
    write: async signal => {
      const next = await request('save', latest.current, signal);
      draftStamp.current = next.change?.draftAt ?? draftStamp.current;
      // A save's answer doesn't carry the send question's bill (part 2a: it isn't rebuilt every tick); keep the one we have.
      setView(prev => ({ ...next, sendBill: next.sendBill ?? (next.billed ? null : prev?.sendBill ?? null) }));
      // A name the club took off meanwhile comes off this window's ticks too (it can't be unticked by hand: it's disabled).
      const off = everyone(next, next.added).filter(p => p.takenOff).map(p => p.key);
      if (off.length) setTicked(t => (off.some(k => t.has(k)) ? new Set([...t].filter(k => !off.includes(k))) : t));
    },
  });

  async function close() {
    // A save waiting or in flight lands before the window goes; one that fails keeps the window open, saying why.
    if ((autosave.dirty || autosave.saving) && !(await autosave.handleSave())) return;
    if (changed.current) onChanged();
    onClose();
  }

  if (loadError || !view) {
    return (
      <QuestionShell open onClose={onClose} ariaLabel={L.title} title={L.title} wide
        footer={<QuestionCancel>{L.close}</QuestionCancel>}>
        {loadError ? <p className={own.error} role="alert">{loadError}</p> : <p className={own.quiet}>…</p>}
      </QuestionShell>
    );
  }

  const v = view;
  const sent = v.answer === 'sent';
  const editable = v.canEdit && !v.shut;
  /** Part 4: sign-ups closed, but the club moved the event after the list was sent — names can only come off. */
  const moved = !!v.takeOffOnly;
  /** Part 5 (mig 648): a move promised a full refund (ticked, or the bill's old line), so the club takes them off, sign-ups open
   *  or not. Otherwise a take-off is an ordinary ask, in part 3's words. */
  const promised = v.movePromised;
  const onList = everyone(v, added).filter(p => ticked.has(p.key));
  const hiddenContacts = v.contacts ? 0 : v.contactsTicked;
  const total = onList.length + hiddenContacts;
  const children = onList.filter(p => p.child).length;
  const overBy = v.spotsForList != null ? total - v.spotsForList : 0;
  // Part 2a: a priced event's figures, worked from the ticks as the database works them (checked again in its lock).
  const figures = v.price ? listTotal(v.price, total - children, children, v.sendBill?.tax?.bp ?? null) : null;
  // Part 3: a billed list's draft against what was sent — the adds (billed as version n+1) and the take-offs (asked of the club).
  const ch = v.change;
  const all = everyone(v, added);
  const adds = ch ? all.filter(p => ticked.has(p.key) && !wasSent(p) && !p.takenOff) : [];
  const offs = ch ? all.filter(p => !ticked.has(p.key) && wasSent(p) && p.mark !== 'asked' && !p.takenOff) : [];
  const addAdults = adds.filter(p => !p.child).length; const addKids = adds.length - addAdults;
  const changeBill = ch?.bill ? (() => {
    const b = ch.bill;
    const after = (b.adults + addAdults) * b.adultCents + (b.children + addKids) * b.childCents;
    const lowers = Math.min(offs.reduce((n, p) => n + (p.child ? b.childCents : b.adultCents), 0), b.owedCents);
    return { ...b, after, afterTax: taxInside(after, b.tax?.bp ?? null), lowers };
  })() : null;
  const stillComing = ch ? all.filter(p => !ticked.has(p.key) && wasSent(p) && !p.takenOff).length : 0;
  const changeOver = ch && v.spotsForList != null ? total + stillComing - v.spotsForList : 0;
  const changeWaits = !ch ? null
    : !v.foodContact ? L.noContact(v.club)
      : adds.length + offs.length === 0 ? null
        : adds.length && changeBill?.priceMoved ? CH.priceMoved(v.club)
          : adds.length && changeOver > 0 ? L.overSpots(Math.max(v.spotsForList! - (total + stillComing - adds.length), 0), changeOver, v.club) : null;
  const sendWaits = ch ? changeWaits
    : !v.foodContact ? L.noContact(v.club)
      : total === 0 ? L.nothingTicked
        : overBy > 0 ? L.overSpots(v.spotsForList!, overBy, v.club) : null;

  function setTick(keys: readonly string[], on: boolean) {
    if (!editable) return;
    const next = new Set(ticked);
    for (const k of keys) { if (on) next.add(k); else next.delete(k); }
    setTicked(next);
    autosave.touch();
  }
  function setAnswer(key: string, qid: string, choice: string) {
    const next = { ...answers, [key]: { ...(answers[key] ?? {}), [qid]: choice } };
    if (!choice) delete next[key][qid];
    setAnswers(next);
    autosave.touch();
  }
  function addPerson(p: { first: string; last: string; child: boolean }) {
    const person: ListPerson = { key: newKey(), first: p.first, last: p.last, child: p.child, ticked: true, takenOff: false, sub: p.child ? L.child : L.adult, answers: {}, mark: null, askedDay: null };
    const nextAdded = [...added, person];
    const nextTicked = new Set(ticked).add(person.key);
    setAdded(nextAdded); setTicked(nextTicked);
    setAdding(false);
    autosave.touch();
  }
  function removeAdded(key: string) {
    const nextAdded = added.filter(p => p.key !== key);
    const nextTicked = new Set(ticked); nextTicked.delete(key);
    setAdded(nextAdded); setTicked(nextTicked);
    autosave.touch();
  }
  async function act(what: 'send' | 'not_coming') {
    if (busy) return;
    setBusy(true); setError(null);
    try {
      // A save in flight lands first, so an older draft never lands after the send.
      if ((autosave.dirty || autosave.saving) && !(await autosave.handleSave())) return;
      // Part 2a (asks 70, 71): a priced send carries what its question showed. Part 3: a billed list's send carries the new
      // version's figures (when it adds), the draft's stamp, and that the window knew it was sent.
      const expect: Expect | undefined = ch
        ? {
          sent: true, draft: draftStamp.current ?? ch.draftAt, when: ch.whenStamp,
          ...(changeBill && adds.length ? { total: changeBill.after, tax: changeBill.afterTax } : {}),
          ...(!ch.bill && v.sendBill && figures ? { total: figures.total, tax: figures.tax, policy: v.sendBill.policy } : {}),
        }
        : what === 'send' && v.sendBill && figures
          ? { total: figures.total, tax: figures.tax, policy: v.sendBill.policy, when: v.sendBill.whenStamp, sent: false } : undefined;
      adopt(await request(what, latest.current, undefined, expect));
      setAsking(null); setChangedLine(null);
    } catch (e) {
      // Something moved while the question was open: nothing was sent, and it redraws with the new figures and one amber line.
      if (e instanceof ListError && e.list) { setView(e.list); setChangedLine(e.message); }
      else setError(e instanceof Error ? e.message : L.say.failed);
    } finally {
      setBusy(false);
    }
  }

  const section = (title: string, people: ListPerson[], opts: { tickAll?: boolean; removable?: boolean; headDoor?: ReactNode; empty?: string } = {}) => {
    const tickable = people.filter(p => !p.takenOff).map(p => p.key);
    return (
      <section className={own.section} aria-label={title}>
        <div className={own.sectionHead}>
          <h3 className={own.sectionTitle}>{title}</h3>
          {opts.headDoor}
          {editable && !moved && opts.tickAll !== false && tickable.length > 1 && (
            <span className={own.sectionDoors}>
              <button type="button" className={own.textDoor} onClick={() => setTick(tickable, true)}>{L.tickAll(tickable.length)}</button>
              <button type="button" className={own.textDoor} onClick={() => setTick(tickable, false)}>{L.clear}</button>
            </span>
          )}
        </div>
        {opts.empty && people.length === 0 && <p className={own.quiet}>{opts.empty}</p>}
        {people.length > 0 && <ul className={own.rows}>
          {people.map(p => {
            const on = ticked.has(p.key);
            // Part 3: the row's state against the send (drawing tab 1). Only a head coach takes a name out of the open request.
            const askedOff = !!ch && p.mark === 'asked' && !on;
            const takingOff = !!ch && !on && wasSent(p) && p.mark !== 'asked' && !p.takenOff;
            const isNew = !!ch && on && !wasSent(p) && !p.takenOff;
            // Part 4 (S3P4 drawing tab 3): after a move past sign-ups closing, a name can only come off — one not sent can't be ticked.
            const locked = !editable || p.takenOff || (askedOff && !v.canSend) || (moved && !wasSent(p) && !on);
            const paid = (ch?.bill?.paidCents ?? 0) > 0;
            const sub = p.takenOff ? L.takenOff(v.club)
              : askedOff ? (promised ? (paid ? MW.markAskedPaid(v.club) : MW.markAskedUnpaid(v.club)) : CH.askedRow(p.askedDay ?? ''))
                : takingOff ? (promised ? (paid ? MW.markPaid(v.club) : MW.markUnpaid(v.club)) : CH.offRow)
                  : isNew ? CH.newRow(p.child) : p.sub;
            return (
              <li key={p.key} className={own.row}>
                <label className={`${own.tick}${locked ? ` ${own.tickOff}` : ''}`}>
                  <input type="checkbox" checked={on} disabled={locked} onChange={ev => setTick([p.key], ev.target.checked)} />
                  <span className={own.who}>
                    <span className={own.name}>{p.first} {p.last}</span>
                    <span className={`${own.sub}${askedOff || takingOff ? ` ${own.subAmber}` : ''}`}>{sub}</span>
                  </span>
                </label>
                {on && v.questions.map(q => (
                  <select key={q.id} className={own.chip} aria-label={`${q.label}: ${p.first} ${p.last}`} disabled={!editable}
                    value={answers[p.key]?.[q.id] ?? ''} onChange={ev => setAnswer(p.key, q.id, ev.target.value)}>
                    <option value="">{q.label}</option>
                    {q.choices.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                ))}
                {opts.removable && editable && (
                  <button type="button" className={own.textDoor} aria-label={`${L.remove}: ${p.first} ${p.last}`} onClick={() => removeAdded(p.key)}>{L.remove}</button>
                )}
              </li>
            );
          })}
        </ul>}
      </section>
    );
  };

  const playersOn = v.players.filter(p => ticked.has(p.key)).length;
  const staffOn = v.staff.filter(p => ticked.has(p.key)).length;
  const contactsOn = v.contacts ? v.contacts.filter(p => ticked.has(p.key)).length : v.contactsTicked;
  // Part 3 (tab 7): a billed list after sign-ups close says the club changes anyone, not "add anyone".
  const shutLine = v.shut === 'closed' && v.billed ? CH.closed(v.closesDay, v.club) : listShutWords(v.shut, v.closesDay, v.club);
  const sendsLine = listSenderWords(v.headCoaches);
  // Part 2a (drawing tab 3): a priced list's foot reads "26 people, $740.00." then the split and when it's billed.
  const billedTotal = v.billed?.totalCents ?? figures?.total ?? null;
  // Part 3 (tab 1): a billed list with changes waiting reads what it comes to once sent, who comes off only on a yes, and who sent it.
  const changing = !!ch && adds.length + offs.length > 0;
  // 2026-12-13 (/marketing): a tick saves as a draft the club knows nothing about until Send. Three words say so: the foot's
  // "Not sent yet." line, the pill's "Draft saved", and the closing button's "Close for now". A sent FREE list is the opposite
  // (its ticks reach the club as you tick), so none of the three show there; nor does "sees nothing" show once the team said
  // "not coming" (the club sees that), or while a Send-blocking line is already in the foot.
  const waiting = editable && (ch ? changing : !sent && total > 0);
  const showFirstNotSent = waiting && !ch && !v.billed && v.answer !== 'not_coming' && !sendWaits;
  const onceTotal = changeBill ? (adds.length ? changeBill.after : changeBill.totalCents) : figures?.total ?? null;
  // The foot's buttons: a billed list's change foot (part 3), else the first send's, else Done.
  const changeFoot = !!ch && v.canSend && !v.shut;
  const sendFoot = !changeFoot && v.canSend && !v.shut && !sent;
  const footLine = ch ? (
    <p className={own.foot}>
      {/* Only ADDS move the bill on send; a take-off only asks the club, so a take-off-only foot keeps the bill as it stands. */}
      {changing && adds.length > 0 && onceTotal != null ? <b>{CH.footOnce(L.foot(total + stillComing), money(onceTotal))}</b>
        : billedTotal != null ? <b>{SB.footTotal(L.foot(total + stillComing), money(billedTotal))}</b> : <b>{L.foot(total)}:</b>}{' '}
      {[
        !changing && v.billed ? SB.footBilled(v.billed.dueDay) : null,
        offs.length ? CH.footOff(joinWithAnd(offs.map(p => `${p.first} ${p.last}`)), v.club) : null,
        ch.request ? CH.footAsked(ch.request.count, ch.request.askedDay) : null,
        // While changes wait, "Not sent yet." below says what the club has (and when), so the sent-by line isn't said twice.
        shutLine || changing ? null : SB.sentBy(v.sentByName, v.sentDay ?? ''),
        !shutLine && !v.canSend ? CH.headSends : v.canSend && changing ? sendWaits : null,
      ].filter(Boolean).join(' ')}
      {changing && !shutLine && <>{' '}<b>{CH.notSentLead}</b> {CH.notSent(v.club, ch.bill && ch.bill.version > 1 ? null : v.sentDay, adds.length > 0 && v.billed ? money(v.billed.totalCents) : null)}</>}
    </p>
  ) : (
    <p className={own.foot}>
      {billedTotal != null ? <b>{SB.footTotal(L.foot(total), money(billedTotal))}</b> : <b>{L.foot(total)}:</b>} {L.footSplit(total - children, children)}{' '}
      {[
        v.billed ? SB.footBilled(v.billed.dueDay) : figures && !shutLine ? SB.footOnce : null,
        // A billed list stays as it is until part 3: who sent it, never "a head coach changes it".
        shutLine ? null : v.billed ? SB.sentBy(v.sentByName, v.sentDay ?? '') : sent ? (v.canEdit ? L.sentChanges : L.sentReadOnly(v.sentByName, v.sentDay ?? '')) : !v.canSend ? sendsLine : editable ? sendWaits : null,
      ].filter(Boolean).join(' ')}
      {showFirstNotSent && <>{' '}<b>{L.notSent.lead}</b> {L.notSent.first(v.club)}</>}
    </p>
  );

  if (asking && ch) {
    // Part 3 (tab 2): Send the changes asks once — what the adds do to the bill, and who the club is asked to take off.
    const closeAsk = () => { setAsking(null); setChangedLine(null); };
    const whole = asking === 'not_coming';
    const first = !ch.bill && v.sendBill && figures && figures.total > 0 ? figures : null;
    const title = whole ? TEAM_BILL_WORDS.wholeAsk.title(v.club) : CA.title(v.club);
    const go = whole ? TEAM_BILL_WORDS.wholeAsk.go : adds.length ? CH.send : CH.ask;
    const wholeLowers = ch.bill ? Math.min(ch.bill.owedCents, all.filter(p => wasSent(p) && !p.takenOff).reduce((n, p) => n + (p.child ? ch.bill!.childCents : ch.bill!.adultCents), 0)) : 0;
    const what = SB.counts(addAdults, addKids);
    return (
      <QuestionShell kind="question" open busy={busy} raised onClose={closeAsk} ariaLabel={title} title={title}
        footer={(
          <>
            <QuestionCancel>{L.keepEditing}</QuestionCancel>
            <button type="button" className={`btn ${whole ? 'btn-danger' : 'btn-lime'}`} disabled={busy} onClick={() => void act(asking)}>{go}</button>
          </>
        )}>
        {changedLine && <p className={own.notice} role="alert">{changedLine}</p>}
        {whole ? <AskFacts rows={TEAM_BILL_WORDS.wholeAsk.body(v.club, money(wholeLowers))} /> : (
          <>
            {adds.length > 0 && (
              <section className={own.askPart}>
                <h3 className={own.sectionTitle}>{CA.adding(what)}</h3>
                <p>{CA.names(joinWithAnd(adds.map(p => `${p.first} ${p.last}`)))}</p>
                {(() => {
                  const rows = changeBill
                    ? (changeBill.after > changeBill.totalCents
                      ? CA.goesUp(money(changeBill.after - changeBill.totalCents), money(changeBill.totalCents), money(changeBill.after), changeBill.version + 1, changeBill.dueDay)
                      : null)
                    : first && v.sendBill ? CA.firstBill(v.sendBill.team, money(first.total), v.sendBill.dueDay) : null;
                  return rows ? <AskFacts rows={rows} /> : <p>{CA.noCost}</p>;
                })()}
              </section>
            )}
            {offs.length > 0 && (
              <section className={own.askPart}>
                <h3 className={own.sectionTitle}>{CA.takingOff(offs.length)}</h3>
                <p>{CA.names(joinWithAnd(offs.map(p => `${p.first} ${p.last}`)))}</p>
                {/* Part 4 (S3P4 drawing tab 3): after a move that promised it, the club takes them off; it doesn't decide. */}
                {promised && <p>{MW.askLead(v.club)}</p>}
                <AskFacts rows={(promised ? MW.asks : CA.asks)(v.club, money(changeBill?.lowers ?? 0))} />
              </section>
            )}
          </>
        )}
        {error && <p className={own.error} role="alert">{error}</p>}
      </QuestionShell>
    );
  }

  if (asking) {
    // Part 2a (asks 70, 71): a priced send shows the bill before it bills; a free one stays the shipped question.
    const bill = asking === 'send' && v.sendBill && v.price && figures && figures.total > 0 ? { ...v.sendBill, price: v.price, figures } : null;
    const ask = bill
      ? { title: SB.ask(bill.team, money(bill.figures.total)), body: null, go: SB.go, tone: 'btn-lime' }
      : asking === 'send'
        ? { title: L.sendAsk(v.club), body: L.sendBody(total), go: L.send, tone: 'btn-lime' }
        : { title: L.notComingAsk, body: L.notComingBody(v.club), go: L.notComingGo, tone: 'btn-danger' };
    const closeAsk = () => { setAsking(null); setChangedLine(null); };
    return (
      <QuestionShell kind="question" open busy={busy} raised onClose={closeAsk} ariaLabel={ask.title} title={ask.title}
        footer={(
          <>
            <QuestionCancel>{L.keepEditing}</QuestionCancel>
            <button type="button" className={`btn ${ask.tone}`} disabled={busy} onClick={() => void act(asking)}>{ask.go}</button>
          </>
        )}>
        {bill
          ? <TeamSendBillAsk bill={bill} price={bill.price} figures={bill.figures} adults={total - children} kids={children} club={v.club} changed={changedLine} />
          : <>{changedLine && <p className={own.notice} role="alert">{changedLine}</p>}<p>{ask.body}</p></>}
        {error && <p className={own.error} role="alert">{error}</p>}
      </QuestionShell>
    );
  }

  return (
    <>
      <QuestionShell open onClose={() => void close()} ariaLabel={L.titleFor(v.event.name)} wide steady busy={busy}
        eyebrow={v.event.name}
        title={L.title}
        subtitle={`${v.event.when}, ${v.event.where}`}
        footerStart={footLine}
        // The kit's floating save pill (transient, over the body's corner above the foot): the word never takes a line of the list.
        status={editableNow ? <SavePill inline saving={autosave.saving} dirty={autosave.dirty} error={autosave.saveError || null} onRetry={() => void autosave.handleSave()} savedLabel={waiting ? L.draftSaved : undefined} /> : undefined}
        footer={(
          <>
            {/* Part 3: everyone off a billed list is one request (not coming as a team asks the club). */}
            {changeFoot && ch.bill && <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setAsking('not_coming')}>{L.notComing}</button>}
            {changeFoot && changing && <button type="button" className="btn btn-lime" disabled={!!sendWaits || busy || autosave.saving} onClick={() => setAsking('send')}>{adds.length ? CH.send : CH.ask}</button>}
            {/* "We're not coming as a team" is a button of its own, beside Send (owner, 2026-12-09: it sat alone in a ⋯ menu). */}
            {sendFoot && v.answer !== 'not_coming' && <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setAsking('not_coming')}>{L.notComing}</button>}
            {sendFoot && <button type="button" className="btn btn-lime" disabled={!!sendWaits || busy || autosave.saving} onClick={() => setAsking('send')}>{L.send}</button>}
            {!sendFoot && !(changeFoot && changing) && <QuestionCancel>{waiting ? L.closeForNow : L.done}</QuestionCancel>}
          </>
        )}>
        <p className={own.lede}>{L.lede}</p>
        <p className={own.food}>{L.foodNote(v.club, v.closesDay, v.foodContact ?? '—')}</p>
        {v.answer === 'not_coming' && <p className={own.notice}>{v.sentDay ? L.notComingSaid(v.sentDay) : TEAM_SIGNUP_WORDS.row.notComing}</p>}
        {shutLine && <p className={own.notice}>{shutLine}</p>}
        {v.takeOffOnly && <p className={own.notice}>{(promised ? MW.listOpen : MW.listOpenPolicy)(v.closesDay ?? '', v.club, v.takeOffOnly.until)}</p>}
        {error && <p className={own.error} role="alert">{error}</p>}
        {section(L.players(playersOn, v.players.length), v.players, { empty: L.noPlayers })}
        {v.contacts ? (v.contacts.length > 0 && section(L.contacts(contactsOn, v.contacts.length), v.contacts)) : (
          <section className={own.section}>
            <h3 className={own.sectionTitle}>{L.contacts(contactsOn, contactsOn)}</h3>
            <p className={own.quiet}>{L.contactsHidden}</p>
          </section>
        )}
        {v.staff.length > 0 && section(L.staff(staffOn, v.staff.length), v.staff)}
        {section(L.added(added.length), added, {
          tickAll: false, removable: true,
          headDoor: editable && !moved ? <button type="button" className={own.textDoor} onClick={() => setAdding(true)}>{L.addSomeone}</button> : undefined,
        })}
      </QuestionShell>
      {adding && <AddSomeone onAdd={addPerson} onClose={() => setAdding(false)} />}
    </>
  );
}

/** + Add someone (drawing tab 3 frame 4): a name, Adult or Child; a child is a first name and a last initial (/legal S9). */
function AddSomeone({ onAdd, onClose }: { onAdd: (p: { first: string; last: string; child: boolean }) => void; onClose: () => void }) {
  const A = L.add;
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [child, setChild] = useState(false);
  const [error, setError] = useState<string | null>(null);
  function submit() {
    const f = first.trim(); const l = last.trim().replace(/\.$/, '');
    if (!f || !l) { setError(child ? A.needInitial : A.needName); return; }
    onAdd({ first: f, last: child ? l.slice(0, 1).toUpperCase() : l, child });
  }
  return (
    <QuestionShell open raised onClose={onClose} ariaLabel={A.title} title={A.title} dirty={!!(first || last)}
      footer={(
        <>
          <QuestionCancel>{L.keepEditing}</QuestionCancel>
          <button type="submit" form="team-list-add" className="btn btn-lime">{A.go}</button>
        </>
      )}>
      <form id="team-list-add" className={own.addForm} onSubmit={ev => { ev.preventDefault(); submit(); }}>
        <fieldset className={own.choice}>
          <legend className={own.label}>{A.name}</legend>
          <label><input type="radio" name="who" checked={!child} onChange={() => setChild(false)} /> {A.adult}</label>
          <label><input type="radio" name="who" checked={child} onChange={() => setChild(true)} /> {A.child}</label>
        </fieldset>
        <label className={own.field}>
          <span className={own.label}>{A.first}</span>
          <input className="form-input" value={first} maxLength={60} autoComplete="off" onChange={ev => setFirst(ev.target.value)} />
        </label>
        <label className={own.field}>
          <span className={own.label}>{child ? A.lastInitial : A.last}</span>
          <input className="form-input" value={last} maxLength={child ? 2 : 60} autoComplete="off" onChange={ev => setLast(ev.target.value)} />
        </label>
        {child && <p className={own.quiet}>{A.childHint}</p>}
        {error && <p className={own.error} role="alert">{error}</p>}
      </form>
    </QuestionShell>
  );
}
