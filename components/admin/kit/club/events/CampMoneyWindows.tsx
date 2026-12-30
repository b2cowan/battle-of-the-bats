'use client';
/**
 * A CAMP SIGN-UP'S MONEY WINDOWS (Board Ready Stage 7 Session 4; C10, C11; owner 2026-12-21). Mark received is the drawing's tab 6;
 * the others are not drawn: the shipped paid events' windows, scoped to a child's sessions.
 *
 *   CampReceiveWindow  — the rest, the deposits or another amount, the day, how, a reference. One press covers the whole sign-up.
 *   CampRefundWindow   — a refund, or the answer to Ask to withdraw: which sessions, how much, and whether the children come off.
 *   CampMarkRefunded   — a refund the club sent itself.  CampUndoReceived — Undo Mark received.
 *
 * The figures are the server's; each press sends what the window showed, so one that moved is refused, never guessed.
 */
import { useState, type ReactNode } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { PageLoading, LoadFailed, repKit } from '../RepKit';
import { DayField, FormError } from '../money/MoneyKit';
import ClosedYearRefundNote, { useClubFiscalYears } from '../money/ClosedYearRefundNote';
import { CAMP_MONEY_WORDS as MW, campHow } from '@/lib/club-camp-money-words';
import { PAY_METHODS, type PayMethod } from '@/lib/club-event-paid-words';
import { money, moneyField, parseMoney } from '@/lib/club-event-price';
import { campReceiveChoices, campRefundMixed, campRefundSplit, refundCents, sumCents, type CampClubLine, type CampClubMoney } from '@/lib/club-camp-money';
import { CAMP_LIVE, isCampEnded } from '@/lib/club-camp-signup';
import { methodWord } from '@/lib/club-event-refund-words';
import { joinWithAnd } from '@/lib/utils';
import { tournamentToday } from '@/lib/timezone';
import { sendCampMoney, useCampMoney } from './campApi';
import ev from './Events.module.css';
import css from './CampSignups.module.css';

type At = { slug: string; eventId: string; signupId: string };
type Doors = { onClose: () => void; onDone: (said: string) => void };
/** A press the server refused because the money moved: the window reads it again and keeps saying why. */
type Stale = { said: string | null; onStale: (said: string) => void };
const R = MW.receive, F = MW.refund;
const rowWords = (l: Pick<CampClubLine, 'child' | 'session'>) => F.row(l.child, l.session);

/** One radio of a money choice, its figure in its label. */
function Choice({ name, checked, onPick, label, sub }: { name: string; checked: boolean; onPick: () => void; label: ReactNode; sub?: ReactNode }) {
  return (
    <label className={css.tick}>
      <input type="radio" name={name} checked={checked} onChange={onPick} />
      <span>{label}{sub ? <span className={css.tickSub}>{sub}</span> : null}</span>
    </label>
  );
}

function AmountBox({ id, label, value, onChange, max }: { id: string; label: string; value: string; onChange: (v: string) => void; max: number }) {
  return (
    <label className={`${ck.field} ${css.amountBox}`} htmlFor={id}>
      <span className={ck.label}>{label}<span className={repKit.req} aria-hidden>*</span></span>
      <input id={id} className={ck.input} inputMode="decimal" value={value} onChange={e => onChange(e.target.value)}
        onBlur={() => { const c = parseMoney(value); if (c != null) onChange(moneyField(c)); }} aria-describedby={`${id}-hint`} />
      <p className={ck.hint} id={`${id}-hint`}>{R.anotherHint(max)}</p>
    </label>
  );
}

function HowField({ id, label, value, onChange }: { id: string; label: string; value: PayMethod | ''; onChange: (v: PayMethod | '') => void }) {
  return (
    <label className={ck.field} htmlFor={id}>
      <span className={ck.label}>{label}<span className={repKit.req} aria-hidden>*</span></span>
      <select id={id} className={ck.select} value={value} onChange={e => onChange(e.target.value as PayMethod | '')}>
        <option value="">{R.choose}</option>
        {PAY_METHODS.map(k => <option key={k} value={k}>{methodWord(k)}</option>)}
      </select>
    </label>
  );
}

/** The window while the money is read, or when it didn't load. */
function Reading({ title, failed, onRetry, onClose }: { title: string; failed: boolean; onRetry: () => void; onClose: () => void }) {
  return (
    <KitDialog kind="form" size="medium" title={title} onClose={onClose}>
      {failed ? <LoadFailed title={MW.record.loadFailed} onRetry={onRetry} /> : <PageLoading label={MW.record.loading} />}
    </KitDialog>
  );
}

// ─── Mark received ──────────────────────────────────────────────────────────────────────────────────────────────────

export function CampReceiveWindow({ slug, eventId, signupId, name, onClose, onDone }: At & Doors & { name: string }) {
  const { read, failed, reload } = useCampMoney(slug, eventId, signupId);
  const [said, setSaid] = useState<string | null>(null);
  const m = read?.money;
  if (!m) return <Reading title={R.title(name)} failed={failed || (!!read && !read.money)} onRetry={() => void reload()} onClose={onClose} />;
  return <ReceiveForm key={m.owedCents} slug={slug} eventId={eventId} m={m} onClose={onClose} onDone={onDone} said={said} onStale={s => { setSaid(s); void reload(); }} />;
}

function ReceiveForm({ slug, eventId, m, onClose, onDone, said, onStale }: { slug: string; eventId: string; m: CampClubMoney } & Doors & Stale) {
  const owing = m.lines.filter(l => l.owedCents > 0);
  const { depositsCents, depositCount, allCents, whole } = campReceiveChoices(owing);
  const [pick, setPick] = useState<'all' | 'deposits' | 'part'>('all');
  const [typed, setTyped] = useState('');
  const today = tournamentToday();
  const [on, setOn] = useState(today);
  const [method, setMethod] = useState<PayMethod | ''>('');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(said);
  const cents = pick === 'all' ? allCents : pick === 'deposits' ? depositsCents : parseMoney(typed);
  const good = cents != null && cents > 0 && cents <= allCents ? cents : null;
  const names = [...new Set(owing.map(l => l.session))];
  // The children whose receipts change: every one still owing, since one payment fills each session's deposit, then the rest.
  const kids = [...new Map(owing.map(l => [l.childKey, l.child])).entries()];
  const version = (key: string) => (m.receipts.find(r => r.childKey === key)?.version ?? 0) + 1;

  async function go() {
    if (busy) return;
    if (good == null) { setError(cents != null && cents > allCents ? MW.check.tooMuch(allCents) : MW.check.amount); return; }
    if (!on || on > today || !method) { setError(MW.check.refused); return; }
    setBusy(true); setError(null);
    const r = await sendCampMoney(slug, eventId, m.signupId, { act: 'received', cents: good, on, method, reference });
    setBusy(false);
    if (r.ok) { onDone(R.done); return; }
    setError(r.error);
    if (r.stale) onStale(r.error); // read again; a new owed figure remounts this form, and `said` keeps the words
  }
  return (
    <KitDialog kind="form" size="medium" eyebrow={m.camp} title={R.title(m.name)} identity={R.line(m.ref, m.feesCents, m.receivedCents + m.clearingCents)} onClose={onClose} busy={busy}
      footer={(
        <>
          <DialogCancel>{R.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void go()}>{good == null ? R.goBlank : R.go(good)}</button>
        </>
      )}>
      <FormError>{error}</FormError>
      <fieldset className={`${css.ticks} ${css.choices}`}>
        <legend className={repKit.srOnly}>{R.amount}</legend>
        <Choice name="camp-recv" checked={pick === 'all'} onPick={() => setPick('all')} label={R.all(allCents, m.receivedCents + m.clearingCents > 0)} sub={joinWithAnd(names)} />
        {depositsCents != null && (
          <Choice name="camp-recv" checked={pick === 'deposits'} onPick={() => setPick('deposits')} label={whole ? R.dueNow(depositsCents) : R.deposits(depositsCents, depositCount)}
            sub={joinWithAnd([...new Set(owing.filter(l => l.dueCents > 0).map(l => l.session))])} />
        )}
        <Choice name="camp-recv" checked={pick === 'part'} onPick={() => setPick('part')} label={R.another} />
      </fieldset>
      {pick === 'part' && <AmountBox id="camp-recv-amount" label={R.amount} value={typed} onChange={setTyped} max={allCents} />}
      <div className={ev.twoCol}>
        <DayField id="camp-recv-day" label={R.on} value={on} onChange={setOn} max={today} />
        <HowField id="camp-recv-how" label={R.how} value={method} onChange={setMethod} />
      </div>
      <div className={ck.field}>
        <label className={ck.label} htmlFor="camp-recv-ref">{R.reference}</label>
        <input id="camp-recv-ref" className={ck.input} maxLength={60} value={reference} onChange={e => setReference(e.target.value)} aria-describedby="camp-recv-ref-hint" />
        <p className={ck.hint} id="camp-recv-ref-hint">{R.referenceHint}</p>
      </div>
      {good != null && (
        <p className={ck.hint}>{R.records(good, allCents - good)}{' '}{kids.length === 1 ? R.receipt(kids[0][1], version(kids[0][0])) : R.receiptMany}</p>
      )}
    </KitDialog>
  );
}

// ─── Refund, and the answer to Ask to withdraw ──────────────────────────────────────────────────────────────────────

/** `answer`: the family's open request (its own sessions, no choosing). `row`: the child and session the press was on. */
export function CampRefundWindow({ slug, eventId, signupId, name, row, answer, onClose, onDone }: At & Doors & { name: string; row: string | null; answer: boolean }) {
  const { read, failed, reload } = useCampMoney(slug, eventId, signupId);
  const m = read?.money;
  const title = answer ? F.answerTitle(name) : F.title(name);
  if (!m) return <Reading title={title} failed={failed || (!!read && !read.money)} onRetry={() => void reload()} onClose={onClose} />;
  return <RefundForm slug={slug} eventId={eventId} m={m} row={row} answer={answer && !!m.request} title={title} onClose={onClose} onDone={onDone} onStale={() => void reload()} />;
}

function RefundForm({ slug, eventId, m, row, answer, title, onClose, onDone, onStale }: { slug: string; eventId: string; m: CampClubMoney; row: string | null; answer: boolean; title: string } & Doors & { onStale: () => void }) {
  const asked = answer ? m.request!.lines : [];
  // A child on the request who already came off by Refund has nothing left to answer.
  const own = m.lines.filter(l => l.id && (answer ? asked.includes(l.id) && CAMP_LIVE.includes(l.state) : l.heldCents > 0));
  const [picked, setPicked] = useState<Set<string>>(() => new Set(answer ? own.map(l => l.id) : own.filter(l => l.row === row).map(l => l.id)));
  const [howPicked, setHow] = useState<'over' | 'all' | 'part' | 'none' | null>(null);
  const [typed, setTyped] = useState('');
  const [offTick, setOffTick] = useState(false);
  const [saying, setSaying] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chosen = own.filter(l => picked.has(l.id));
  const held = sumCents(chosen.map(l => l.heldCents));
  // A child who already left has nothing to come off.
  const mayOff = !answer && chosen.length > 0 && chosen.every(l => CAMP_LIVE.includes(l.state));
  const off = answer || (mayOff && offTick);
  // Money still held for a child who left: the club may answer that nothing goes back, as it may when it takes one off.
  const left = !answer && chosen.length > 0 && chosen.every(l => isCampEnded(l.state) && l.giveBackCents > 0);
  const mayKeep = left && m.clearingCents === 0; // a debit still clearing may bounce: there is nothing to keep yet
  // One child still in, who paid more than their session costs now: what goes back is the difference, so that is picked first.
  const over = !off && chosen.length === 1 && chosen[0].giveBackCents < held ? chosen[0].giveBackCents : 0;
  // Several ticked with less than their whole money to give back: nothing is picked for them, and only everything can be.
  const mixed = !off && campRefundMixed(chosen);
  // Moved to a dearer session, unasked: taken off, they get everything back (the server and the database hold to it too).
  const promised = off ? chosen.filter(l => l.fullBack) : [], least = sumCents(promised.map(l => l.heldCents));
  const allPromised = promised.length > 0 && promised.length === chosen.length;
  const mayNone = (off || mayKeep) && promised.length === 0;
  const how = howPicked ?? (over > 0 ? 'over' : 'all');
  const kind = mixed ? (howPicked === 'all' ? 'all' : null) : held === 0 ? 'none'
    : allPromised || (how === 'none' && !mayNone) || (how === 'over' && over === 0) ? 'all' : how;
  const cents = kind === 'over' ? over : kind === 'all' ? held : kind === 'none' ? 0 : kind == null ? null : refundCents(parseMoney(typed), held, false);
  const keep = mayKeep && kind === 'none';
  const split = campRefundSplit(m.payments, chosen.map(l => l.id), promised.map(l => l.id), cents ?? 0);
  // Everything at once takes a moved child's card fee with it, whether or not they come off.
  const feeBack = (off || cents === held ? chosen.filter(l => l.fullBack) : []).filter(l => m.payments.some(p => p.feePayer === 'family' && p.feeCents > 0 && p.left.some(x => x.line === l.id)));
  const goWords = cents == null ? F.goBlank : answer ? F.goOff(cents) : off ? F.goTakeOff(cents) : keep ? F.goKeep : F.go(cents);

  async function post(body: Record<string, unknown>, said: string) {
    if (busy) return;
    setBusy(true); setError(null);
    const r = await sendCampMoney(slug, eventId, m.signupId, body);
    setBusy(false);
    if (r.ok) onDone(said); else { setError(r.error); if (r.stale) onStale(); } // the figures read again under the same words
  }
  function go() {
    if (!chosen.length) { setError(MW.check.pick); return; }
    if (cents == null || (cents === 0 && !off && !keep)) { setError(mixed ? F.oneAtATime : MW.check.amount); return; }
    if (cents < least) { setError(F.fullBackLeast(least)); return; }
    void post({ act: 'refund', lines: chosen.map(l => l.id), cents, heldCents: held, off, ...(keep ? { keep } : {}), ...(answer ? { request: m.request!.id } : {}) },
      answer ? F.answered : cents > 0 ? F.done : keep ? F.kept : F.doneNone);
  }

  if (saying) {
    return (
      <KitDialog kind="question" busy={busy} title={F.noTitle} onClose={() => { setSaying(false); setError(null); }}
        footer={(
          <>
            <DialogCancel>{R.cancel}</DialogCancel>
            <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void post({ act: 'no', request: m.request!.id, note }, F.answered)}>{F.noGo}</button>
          </>
        )}>
        <label className={ck.field} htmlFor="camp-no-note">
          <span className={ck.label}>{F.noNote}</span>
          <textarea id="camp-no-note" className={ck.textarea} rows={3} maxLength={300} value={note} onChange={e => setNote(e.target.value)} aria-describedby="camp-no-hint" />
          <p className={ck.hint} id="camp-no-hint">{F.noNoteHint}</p>
        </label>
        {error && <p className={ev.fieldError} role="alert">{error}</p>}
      </KitDialog>
    );
  }
  return (
    <KitDialog kind="form" size="medium" eyebrow={m.camp} title={title} identity={R.line(m.ref, m.feesCents, m.receivedCents + m.clearingCents)} onClose={onClose} busy={busy}
      footerStart={answer && promised.length === 0 ? <button type="button" className="btn btn-outline" disabled={busy} onClick={() => { setError(null); setSaying(true); }}>{F.sayNo}</button> : undefined}
      footer={(
        <>
          <DialogCancel>{R.cancel}</DialogCancel>
          <button type="button" className="btn btn-danger" disabled={busy} onClick={go}>{goWords}</button>
        </>
      )}>
      <FormError>{error}</FormError>
      {answer ? <p className={ck.hint}>{F.asks(own.map(rowWords), m.request!.askedOn)}</p> : (
        <fieldset className={css.ticks}>
          <legend className={ck.label}>{F.which}</legend>
          {own.map(l => (
            <label key={l.id} className={css.tick}>
              <input type="checkbox" checked={picked.has(l.id)}
                onChange={() => { setHow(null); setPicked(p => { const n = new Set(p); if (n.has(l.id)) n.delete(l.id); else n.add(l.id); return n; }); }} />
              <span>{rowWords(l)}<span className={css.tickSub}>{F.held(l.heldCents)}</span></span>
            </label>
          ))}
        </fieldset>
      )}
      {mayOff && (
        <label className={`${css.tick} ${css.spaced}`}>
          <input type="checkbox" checked={offTick} onChange={e => setOffTick(e.target.checked)} />
          <span>{F.off}<span className={css.tickSub}>{F.offHint}</span></span>
        </label>
      )}
      {promised.length > 0 && (
        <p className={`${ck.hint} ${css.spaced}`}>
          {F.fullBack(promised.map(l => MW.ask.fullBackRow(l.child, l.session)))}{answer && !allPromised && ` ${F.fullBackNo(promised.map(l => l.child))}`}
        </p>
      )}
      {chosen.length > 0 && held > 0 && (
        <fieldset className={`${css.ticks} ${css.choices} ${css.spaced}`}>
          <legend className={ck.label}>{F.amount}</legend>
          {over > 0 && <Choice name="camp-refund" checked={kind === 'over'} onPick={() => setHow('over')} label={F.over(over)} />}
          {/* Only one answer: said, not picked. */}
          {allPromised ? <p className={css.onlyAmount}>{F.all(held)}</p>
            : <Choice name="camp-refund" checked={kind === 'all'} onPick={() => setHow('all')} label={F.all(held)} />}
          {!mixed && !allPromised && <Choice name="camp-refund" checked={kind === 'part'} onPick={() => setHow('part')} label={F.part} sub={least > 0 ? F.fullBackLeast(least) : undefined} />}
          {mayNone && <Choice name="camp-refund" checked={kind === 'none'} onPick={() => setHow('none')} label={F.none} sub={F.noneHint} />}
        </fieldset>
      )}
      {kind === 'part' && held > 0 && <AmountBox id="camp-refund-amount" label={F.amount} value={typed} onChange={setTyped} max={held} />}
      {mixed && <p className={`${ck.hint} ${css.spaced}`}>{F.oneAtATime}</p>}
      {left && !mayKeep && <p className={`${ck.hint} ${css.spaced}`}>{F.keepAfterClear}</p>}
      {split.onlineCents > 0 && <p className={`${ck.hint} ${css.spaced}`}>{F.goesOnline(split.onlineCents)} {feeBack.length === 0 ? F.feeKept : `${feeBack.length === chosen.length ? F.feeBack : F.feeBackFor(feeBack.map(l => l.child))} ${F.feeNotYours}`}</p>}
      {split.handCents > 0 && <p className={`${ck.hint} ${css.spaced}`}>{F.goesByHand(split.handCents)}</p>}
      {m.policy && (
        <div className={`${ck.field} ${css.spaced}`}>
          <span className={ck.label}>{F.policy}</span>
          <p className={ev.policyText}>{m.policy.text}</p>
          {m.policy.fixed && <p className={ev.policyText}>{m.policy.fixed}</p>}
        </div>
      )}
    </KitDialog>
  );
}

// ─── A refund the club sent itself, and Undo Mark received ──────────────────────────────────────────────────────────

export function CampMarkRefunded({ slug, eventId, signupId, camp, part, taxable, onClose, onDone }: At & Doors & { camp: string; part: { id: string; cents: number }; taxable: boolean }) {
  const today = tournamentToday();
  const [on, setOn] = useState(today);
  const [method, setMethod] = useState<PayMethod | ''>('');
  const fiscal = useClubFiscalYears(`orgSlug=${encodeURIComponent(slug)}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function go() {
    if (busy) return;
    if (!on || on > today || !method) { setError(MW.check.refused); return; }
    setBusy(true); setError(null);
    const r = await sendCampMoney(slug, eventId, signupId, { act: 'refunded', part: part.id, on, method });
    setBusy(false);
    if (r.ok) onDone(F.marked); else setError(r.error);
  }
  return (
    <KitDialog kind="form" size="medium" eyebrow={camp} title={F.markTitle(part.cents)} onClose={onClose} busy={busy}
      footer={(
        <>
          <DialogCancel>{R.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void go()}>{F.markGo}</button>
        </>
      )}>
      <FormError>{error}</FormError>
      <div className={ev.twoCol}>
        <DayField id="camp-sent-day" label={F.markOn} value={on} onChange={setOn} max={today} />
        <HowField id="camp-sent-how" label={F.markHow} value={method} onChange={setMethod} />
      </div>
      <ClosedYearRefundNote id="camp-sent-closed" day={on} fiscal={fiscal} record="signup" />
      <p className={ck.hint}>{taxable ? F.markNoteTaxable : F.markNote}</p>
    </KitDialog>
  );
}

export function CampUndoReceived({ slug, eventId, signupId, payment, onClose, onDone }: At & Doors & { payment: { id: string; cents: number; method: Parameters<typeof campHow>[0] } }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function go() {
    if (busy) return;
    setBusy(true); setError(null);
    const r = await sendCampMoney(slug, eventId, signupId, { act: 'undo', payment: payment.id });
    setBusy(false);
    if (r.ok) onDone(R.undone); else setError(r.error);
  }
  return (
    <KitDialog kind="question" busy={busy} title={R.undoTitle} onClose={onClose}
      footer={(
        <>
          <DialogCancel>{R.keep}</DialogCancel>
          <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void go()}>{R.undoGo}</button>
        </>
      )}>
      <p className={ev.askMeta}>{`${money(payment.cents)}, ${campHow(payment.method)}`}</p>
      <p className={ev.askBody}>{R.undoBody}</p>
      {error && <p className={ev.fieldError} role="alert">{error}</p>}
    </KitDialog>
  );
}
