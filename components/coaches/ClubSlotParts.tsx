'use client';
/**
 * A CLUB PRACTICE ON A COACH'S SCHEDULE (Club Tier Stage 11a, part B — hub K4MPu4ni53Ct7yrDcmWJd9 → Stages 10 + 11,
 * specimen 11 "A head coach"; Asks 15, 16, 17; plan §5.7). The published-tournament-game pattern (Stage 11 Ask 1): the
 * club owns the practice's time, place and whether it happens — the server refuses a coach's change to them — and the
 * coach keeps arrival, notes, attendance and the practice plan.
 *
 *   ClubTimeStrip   — the sheet's strip: "{team}'s time from the club" (Scheduling simplicity pass, ask 10 — whose time it is,
 *                     never the schedule's name; it replaced the "From {schedule} · the club's schedule" note).
 *   ClubTimeEnd     — the body's END on the club's time (pass Session B, hub tab 5): a practice's three doors (Make it a home
 *                     game · Cancel this practice · the one pass-on door), a game's three (Make it a practice again · Cancel
 *                     this game · Hand back this time), Put it back when cancelled; then "Only the club can move or remove
 *                     this time." where Delete would be. While an offer is open or a money ask waits, that state's door
 *                     takes the pass-on door's place (Stage 4, Stage 11d specimen 2). Never pinned on a phone (owner
 *                     2026-12-08): it ends the sheet's body in every state.
 *   PassOnQuestion  — Trade, give or hand back: one row per way the time can go, each opening its own built window.
 *   HandBackQuestion— the repeating-event question in the coach's words (the series pencil's three rows, 2026-10-09):
 *                     This practice only · This & future · All practices, each naming the dates it reaches; one sentence
 *                     of what it does; Keep it · Hand back. Lands at once (the coach's own act); the builders get a notice.
 *                     Stage 11d (specimen 1; Asks 1, 2): one tick, **Ask the club for $432.00 back**, off by default, its
 *                     figure following the choice above it — only where the club billed the team for the time and this
 *                     coach can use the team's money; with it the second button reads **Ask the club** and nothing lands
 *                     until the club answers. Keep it · Ask the club stay the built question pair (no lime, no red).
 *   WithdrawAskQuestion — Withdraw the ask's question (a request's Withdraw asks first; so does this).
 *
 * Stage 11d part C (hub Stage 11d, the "C" links; Asks 10–14 ratified 2026-10-16) — A HAND-BACK THE COACH CAN CHANGE:
 *   HandedBackEnd   — a handed-back practice's END (C2): one sentence (when, with how many others, families see it as
 *                     cancelled, until when it can come back — or what the club did with the time or the money), then
 *                     its ways back as rare doors, each only while it can be true — **Ask the club for $X back** (the
 *                     team's money access) and **Take it back** (the schedule's) — then the club's sentence. While a late
 *                     ask waits: the amber **Money asked** pill, its line and **Withdraw the ask**. On a phone it ends the
 *                     sheet's body: no pinned foot (D2).
 *   TakeBackQuestion — Take back which practices? (C3): Hand back's three rows limited to this hand-back and to what can
 *                     come back; Keep it handed back · Take it back.
 *   LateAskQuestion — Ask the club for money back? (C3): the practices and the figure, read, never chosen; Cancel · Ask
 *                     the club. Both are the portal's question windows (nothing lime, nothing red).
 */
import { useEffect, useState, type ReactNode } from 'react';
import { keepDatesTogether } from '@/lib/utils';
import { ArrowLeftRight, ArrowRight, Ban, ClipboardList, DollarSign, Flag, LogIn, RotateCcw, Undo2 } from 'lucide-react';
import QuestionShell, { QuestionCancel, QuestionReason } from './QuestionShell';
import LoadingState from '@/components/shared/LoadingState';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import own from './ClubSlot.module.css';
import { SCHEDULE_COACH_WORDS as C, SCHEDULE_WORDS } from '@/lib/club-schedule-words';
import { HAND_BACK_WORDS as H, handedBackSentence, sundaysLine } from '@/lib/club-hand-back-words';
import { STATE_WORDS } from '@/lib/calendar-recipe';
import type { ClubSourceAsk } from '@/lib/club-schedule-coach';
import type { AskOffer, LateAskOffer, TakeBackChoices } from '@/lib/club-hand-back';
import type { PracticeHandBack } from '@/lib/club-hand-back-reads';
import { TRADE_WORDS, type TradeMark } from '@/lib/club-schedule-trade-words';
import { CLUB_TIME_WORDS as W } from '@/lib/club-time-coach-words';
import { CoachRow, CoachRowList } from '@/components/coaches/CoachRowList';

/** A waiting ask on the practice (Stage 11d): its live figure and the practices it still reaches. */
export type ClubSourceAskView = ClubSourceAsk;

/** The club practice's source, as the page reads it from `clubSources`. Part C: `handBack` — the hand-back that took
 *  this (cancelled) practice, for its end. Club schedules Stage 4: `trade` — its trade state (`clubTrades`, by event). */
export interface ClubSource { scheduleName: string; handedBack: boolean; ask?: ClubSourceAskView | null; handBack?: PracticeHandBack | null; teamName?: string; trade?: TradeMark | null;
  /** C1: the team still holds the time (false once handed back or given away: a cancelled practice there has no doors). */
  holds?: boolean }

/** The word a row that isn't happening wears beside its struck title (part C, Ask 14): Handed back for a club practice
 *  this team handed back, else Cancelled — the list row, a calendar cell, the sheet's head. */
export const notOnWord = (handedBack: boolean | undefined) => (handedBack ? C.handedBack : STATE_WORDS.cancelled);

/** The amber "Hand-back asked" pill — the built waiting badge (a waiting count is the amber pill, 2026-10-01). */
export function HandBackAskedPill() {
  return <span className={`${styles.badge} ${styles.badgePending}`}>{H.pill}</span>;
}

/** Part C (C1): the amber "Money asked" pill — a late ask waits on a practice already handed back. */
export function MoneyAskedPill() {
  return <span className={`${styles.badge} ${styles.badgePending}`}>{H.moneyAskedPill}</span>;
}

/**
 * A HANDED-BACK PRACTICE'S END (part C, C2). `thisDay` is the practice's club day; `canSchedule` / `canMoney` are the
 * viewer's — each door shows only while it can be true and only to whom it belongs (the routes refuse the rest).
 */
export function HandedBackEnd({ handBack, thisDay, teamName, canSchedule, canMoney, onTakeBack, onAskLater, onWithdraw }: {
  handBack: PracticeHandBack; thisDay: string; teamName: string; canSchedule: boolean; canMoney: boolean;
  onTakeBack: () => void; onAskLater: () => void; onWithdraw: () => void;
}) {
  const late = handBack.late;
  const waiting = late?.state === 'waiting';
  const askCents = canMoney && !late ? handBack.askCents : null;
  return (
    <div className={`${own.end} ${own.handedBackEnd}`}>
      {waiting && late ? (
        <p className={`${own.said} ${own.saidWaiting}`}><MoneyAskedPill />{keepDatesTogether(H.lateAskedLine({ askedOn: late.askedOn, cents: late.cents, count: late.count, on: handBack.on }))}</p>
      ) : (
        <p className={own.said}>{handedBackSentence({ ...handBack, thisDay, canMoney, teamName })}</p>
      )}
      <div className={own.doors}>
        {waiting ? (canMoney && (
          <button type="button" className={own.handBack} onClick={onWithdraw}><Undo2 size={14} aria-hidden /> {H.withdrawDoor}</button>
        )) : (
          <>
            {askCents ? (
              <button type="button" className={own.handBack} onClick={onAskLater}><DollarSign size={14} aria-hidden /> {H.tick(askCents)}</button>
            ) : null}
            {canSchedule && handBack.canTakeBack && (
              <button type="button" className={own.handBack} onClick={onTakeBack}><LogIn size={14} aria-hidden /> {H.takeBackDoor}</button>
            )}
          </>
        )}
      </div>
      <p className={styles.formHint}>{SCHEDULE_WORDS.onlyTheClub}</p>
    </div>
  );
}

/** What the ask asked, under its amber pill (specimen 2) — at the practice's end, over Withdraw the ask, at every width
 *  (the 10-13 phone split went with the pinned foot, owner 2026-12-08). */
function HandBackAskStatus({ ask }: { ask: ClubSourceAskView }) {
  return (
    <div className={own.asked}>
      <HandBackAskedPill />
      <p className={own.askedLine}>{keepDatesTogether(H.askedLine({ askedOn: ask.askedAt.slice(0, 10), count: ask.count, first: ask.first, last: ask.last, cents: ask.cents }))}</p>
    </div>
  );
}

/** The sheet's strip on the club's time (pass ask 10): whose time it is — never the schedule's name. */
export function ClubTimeStrip({ teamName }: { teamName: string }) {
  return (
    <div className={`${styles.infoBanner} ${styles.sourceNote}`}>
      <ClipboardList size={13} aria-hidden style={{ flexShrink: 0 }} />
      <span>{W.strip(teamName)}</span>
    </div>
  );
}

/**
 * THE CLUB'S TIME — ITS END (Scheduling simplicity pass Session B; hub tab 5, rep home games rulings 11–14, owner B1–B5
 * 2026-12-08). Three rare doors, then the club's sentence where Delete would be:
 *   · a practice — Make it a home game · Cancel this practice · the one door that passes the time on (B2: it names only
 *     what is inside — Trade, give or hand back / Trade or hand back / Give or hand back / Hand back this practice);
 *   · a game     — Make it a practice again (gone once a score is saved, ruling 13) · Cancel this game · Hand back this time;
 *   · cancelled  — Put it back (B4), and while upcoming the time can still go on (C1, owner 2026-12-08): "Give or hand back"
 *     where gives are on, else Hand back — never traded. Once the time was handed back or given away (`holds` false), nothing.
 * While an offer is open or a hand-back ask waits, that state's own door takes the pass-on door's place (Stage 4, 11d).
 * Nothing lime, nothing red: none of them destroys anything.
 */
export function ClubTimeEnd({ kind, cancelled, holds = true, hasScore, canHandBack, onHandBack, onPassOn, onMakeGame, onMakePractice, onToggle,
  ask = null, onWithdraw, trade = null, waiting = null, onWithdrawTrade }: {
  kind: 'practice' | 'game';
  cancelled: boolean;
  /** C1: the team still holds the time. A cancelled practice whose time went elsewhere has no doors (not even Put it back). */
  holds?: boolean;
  hasScore: boolean;
  /** Upcoming, and the team holds the time: hand back (and, on a practice, trade or give) are offered — cancelled too (C1). */
  canHandBack: boolean;
  onHandBack: () => void;
  /** The pass-on window (trade, give or hand back); used only where trade or give is open, else the door is Hand back's own. */
  onPassOn: () => void;
  onMakeGame: () => void;
  onMakePractice: () => void;
  /** Cancel, or Put it back once cancelled — the sheet's one door for every event. */
  onToggle: () => void;
  ask?: ClubSourceAskView | null;
  onWithdraw?: () => void;
  trade?: TradeMark | null;
  waiting?: ReactNode;
  onWithdrawTrade?: () => void;
}) {
  const open = kind === 'practice' ? trade?.open ?? null : null;
  // The first two doors: what is on the time, then Cancel (a scored game keeps its kind, ruling 13); Put it back once
  // cancelled, while the time is still the team's.
  const lead = cancelled ? holds && <ClubDoor icon={<RotateCcw size={14} aria-hidden />} label={W.putBack} onClick={onToggle} /> : (
    <>
      {kind === 'practice'
        ? <ClubDoor icon={<Flag size={14} aria-hidden />} label={W.makeGame} onClick={onMakeGame} />
        : !hasScore && <ClubDoor icon={<ClipboardList size={14} aria-hidden />} label={W.makePractice} onClick={onMakePractice} />}
      <ClubDoor icon={<Ban size={14} aria-hidden />} label={W.cancel(kind)} onClick={onToggle} />
    </>
  );
  // The third: an open offer's own door (the offering team withdraws it; the team asked answers on the offer's callout and
  // may still hand back — Stage 4, /review R6), a waiting money ask's Withdraw (Stage 11d), or the way the time goes on —
  // the one pass-on door where trade or give is open (B2), else Hand back. A game hands back alone (ruling 12); a cancelled
  // practice is never traded (C1: the server's mark carries no trade door for it, only `give`).
  const passes = !ask && canHandBack && kind === 'practice';
  const tradeDoor = passes ? trade?.door ?? null : null;
  const give = passes && !!trade?.give;
  const handBackDoor = <ClubDoor icon={<Undo2 size={14} aria-hidden />} label={kind === 'game' || open ? W.handBackGame : W.passOn({ trade: false, give: false })} onClick={onHandBack} />;
  const tail = open ? (open.side === 'offered'
      ? onWithdrawTrade && <ClubDoor icon={<Undo2 size={14} aria-hidden />} label={TRADE_WORDS.withdrawDoor} onClick={onWithdrawTrade} />
      : !ask && canHandBack && handBackDoor)
    : ask ? (
      <>
        <HandBackAskStatus ask={ask} />
        {onWithdraw && <ClubDoor icon={<Undo2 size={14} aria-hidden />} label={H.withdrawDoor} onClick={onWithdraw} />}
      </>
    )
    : canHandBack && (tradeDoor || give
      ? <ClubDoor icon={<ArrowLeftRight size={14} aria-hidden />} label={W.passOn({ trade: tradeDoor !== null, give })} onClick={onPassOn} />
      : handBackDoor);
  return (
    <div className={own.end}>
      {open && waiting}
      {lead}
      {tail}
      <p className={styles.formHint}>{W.onlyTheClub}</p>
    </div>
  );
}

/** A rare door on the club's time (not lime, not red: none of them destroys anything). */
function ClubDoor({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return <button type="button" className={own.handBack} onClick={onClick}>{icon} {label}</button>;
}

/**
 * TRADE, GIVE OR HAND BACK (hub tab 5, "the one door for the time"): the portal's question window with one row per way the
 * time can go — each opens the window that was already built for it (Trade, Give, Hand back). A row the club's switches
 * keep off is not drawn; a trade the club is changing reads disabled with its reason. Foot: who is told, and Keep it.
 */
export function PassOnQuestion({ teamName, when, trade, give, reached, cancelled = false, onPick, onClose }: {
  teamName: string;
  /** The time's when and where, as the sheet says it. */
  when: string;
  /** 'changing': the club changed this practice and hasn't sent it (Ask 4 A) — the trade row is drawn, off. */
  trade: 'trade' | 'changing' | null;
  give: boolean;
  reached: number | null;
  /** C1: the practice is already cancelled, so passing it on tells this team's families nothing again. */
  cancelled?: boolean;
  onPick: (way: 'trade' | 'give' | 'handBack') => void;
  onClose: () => void;
}) {
  const R = W.passOnRows;
  const label = W.passOn({ trade: trade !== null, give });
  return (
    <QuestionShell kind="question" open onClose={onClose} ariaLabel={label}
      eyebrow={W.strip(teamName)} title={label} subtitle={when}
      footerStart={<span className={styles.formHint}>{reached === null ? W.passOnFootClosed : cancelled ? W.passOnFootCancelled : reached === 0 ? W.passOnFootNoneYet : W.passOnFoot}</span>}
      footer={<QuestionCancel className={styles.btnGhost}>{W.keepIt}</QuestionCancel>}>
      <CoachRowList label={label}>
        {trade && (
          <CoachRow as="button" mark={<ArrowLeftRight size={16} aria-hidden />} title={R.trade.title}
            caption={trade === 'changing' ? TRADE_WORDS.changingDoor : R.trade.caption} disabled={trade === 'changing'}
            door="chevron" onClick={() => onPick('trade')} />
        )}
        {give && (
          <CoachRow as="button" mark={<ArrowRight size={16} aria-hidden />} title={R.give.title} caption={R.give.caption}
            door="chevron" onClick={() => onPick('give')} />
        )}
        <CoachRow as="button" mark={<Undo2 size={16} aria-hidden />} title={R.handBack.title} caption={R.handBack.caption}
          door="chevron" onClick={() => onPick('handBack')} />
      </CoachRowList>
    </QuestionShell>
  );
}

type Scope = 'one' | 'remaining' | 'all';
/** What each of the series question's three rows reaches: its count and its dates. */
type ScopeReach = Record<Scope, { count: number; dates: string; told?: number }>;
interface Choices extends ScopeReach {
  scheduleName: string;
  /** Stage 11d: each scope's figure for the tick — absent where the tick can't be true (Ask 1). */
  money: AskOffer | null;
}

/** THE SERIES QUESTION'S THREE ROWS — Hand back's and Take it back's alike (part C, C3: "Hand back's own three rows"):
 *  This practice only · This & future · All practices, each naming the dates it reaches. */
function ScopeRows({ name, label, reach, scope, onScope }: { name: string; label: string; reach: ScopeReach; scope: Scope; onScope: (s: Scope) => void }) {
  const hint: Record<Scope, string> = {
    one: reach.one.dates,
    remaining: C.handBackAll(reach.remaining.dates, reach.remaining.count),
    all: C.handBackAll(reach.all.dates, reach.all.count),
  };
  return (
    <div className={own.choices} role="radiogroup" aria-label={label}>
      {(['one', 'remaining', 'all'] as const).map(id => (
        <label key={id} className={own.choice} data-on={scope === id || undefined}>
          <input type="radio" name={name} value={id} checked={scope === id} onChange={() => onScope(id)} />
          <span>
            <b>{SCHEDULE_WORDS.handBackScopes[id]}</b>
            <small>{hint[id]}</small>
          </span>
        </label>
      ))}
    </div>
  );
}

export function HandBackQuestion({ orgSlug, teamId, eventId, reached, onClose, onDone }: {
  orgSlug: string;
  teamId: string;
  eventId: string;
  /** 4b: the team's connected families (null = its schedule is closed to them; undefined = unread, so nothing is said). */
  reached?: number | null;
  onClose: () => void;
  /** Handed back (or asked): the sentence the page says once. */
  onDone: (text: string) => void;
}) {
  const url = `/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/hand-back`;
  const [choices, setChoices] = useState<Choices | null>(null);
  const [scope, setScope] = useState<Scope>('remaining');
  const [askMoney, setAskMoney] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    fetch(url).then(async r => {
      const data = await r.json().catch(() => ({}));
      if (!live) return;
      if (!r.ok) { setError(data.error ?? C.handBackFailed); return; }
      setChoices(data as Choices);
      if ((data as Choices).remaining.count <= 1) setScope('one');
    }).catch(() => { if (live) setError(C.handBackFailed); });
    return () => { live = false; };
  }, [url]);

  const money = choices?.money ?? null;
  const picked = money ? money[scope] : null;
  // The tick's figure follows the choice above it; a choice with nothing to ask (fully asked back already) clears it.
  const asking = askMoney && !!picked && picked.cents > 0;
  const handBackFoot = choices
    ? W.handBackFoot({ reached, count: choices[scope].count, told: choices[scope].told ?? choices[scope].count, askMoney: asking })
    : null;

  async function go() {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scope, askMoney: asking }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { setError(data.error ?? C.handBackFailed); setBusy(false); return; }
      onDone(asking ? H.askedNotice(data.count ?? 1) : C.handedBackNotice(data.handedBack ?? 1));
    } catch {
      setError(C.handBackFailed);
      setBusy(false);
    }
  }

  return (
    <QuestionShell open onClose={onClose} ariaLabel={SCHEDULE_WORDS.handBackQuestion} title={SCHEDULE_WORDS.handBackQuestion} busy={busy}
      // 4b (owner 2026-12-10, ruling 4): who is told, at the foot's left, in the Cancel question's shape.
      footerStart={choices && handBackFoot ? <span className={styles.formHint}>{handBackFoot}</span> : undefined}
      // The buttons arrive with the question: nothing to answer while it loads, or when it couldn't (the X closes).
      footer={choices ? (
        <>
          <QuestionCancel className={styles.btnGhost}>{C.keepIt}</QuestionCancel>
          <button type="button" className={styles.btnSecondary} onClick={() => void go()} disabled={busy}>
            {busy ? (asking ? H.asking : C.handingBack) : asking ? H.askButton : C.handBack}
          </button>
        </>
      ) : undefined}>
      <div className={`${styles.formBody} ${own.questionBody}`}>
        <p className={own.what}>{SCHEDULE_WORDS.handBackWhat}</p>
        {!choices && !error && <LoadingState inline label={C.loadingPractices} />}
        {choices && <ScopeRows name="hand-back-scope" label={SCHEDULE_WORDS.handBackQuestion} reach={choices} scope={scope} onScope={setScope} />}
        {money && picked && picked.cents > 0 && (
          <label className={own.money} data-on={askMoney || undefined}>
            <input type="checkbox" checked={askMoney} onChange={e => setAskMoney(e.target.checked)} />
            <span>
              <b>{H.tick(picked.cents)}</b>
              <small>{H.tickLine({ count: picked.count, weekday: picked.weekday, eachCents: picked.eachCents, teamName: money.teamName })}</small>
            </span>
          </label>
        )}
        <QuestionReason className={styles.errorText}>{error}</QuestionReason>
      </div>
    </QuestionShell>
  );
}

/** WITHDRAW THE ASK (Stage 11d, Ask 3) — the ask and its request go together; the practices stay the team's. Part C: a
 *  LATE ask is withdrawn through its own route (the team's money access), and its practices stay handed back. */
export function WithdrawAskQuestion({ orgSlug, teamId, eventId, count, late = false, onClose, onDone }: {
  orgSlug: string; teamId: string; eventId: string; count: number; late?: boolean; onClose: () => void; onDone: (text: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function go() {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/${late ? 'money-back' : 'hand-back'}`, { method: 'DELETE' });
      const data = await r.json().catch(() => ({}));
      // The club answered it while this was open: say so and read the practice again (/review 2026-10-13).
      if (r.status === 409 && data.code === 'answered') { onDone(data.error ?? H.refuse.answered); return; }
      if (!r.ok) { setError(data.error ?? H.withdrawFailed); setBusy(false); return; }
      onDone(late ? H.withdrawnLateNotice : H.withdrawnNotice);
    } catch {
      setError(H.withdrawFailed);
      setBusy(false);
    }
  }
  return (
    <QuestionShell open onClose={onClose} ariaLabel={H.withdrawQuestion} title={H.withdrawQuestion} busy={busy}
      footer={<>
        <QuestionCancel className={styles.btnGhost}>{H.withdrawKeep}</QuestionCancel>
        <button type="button" className={styles.btnSecondary} onClick={() => void go()} disabled={busy}>{busy ? H.withdrawing : H.withdrawConfirm}</button>
      </>}>
      <div className={`${styles.formBody} ${own.questionBody}`}>
        <p className={own.what}>{H.withdrawWhat(count, late)}</p>
        <QuestionReason className={styles.errorText}>{error}</QuestionReason>
      </div>
    </QuestionShell>
  );
}

/** TAKE BACK WHICH PRACTICES? (part C, C3; Ask 11) — Hand back's three rows, reaching only this hand-back's practices that
 *  can come back now; lands at once (the practices are back as they were; the club's schedulers are told). */
export function TakeBackQuestion({ orgSlug, teamId, eventId, reached, onClose, onDone }: {
  orgSlug: string; teamId: string; eventId: string; onClose: () => void;
  /** 4b: the team's connected families (null = its schedule is closed to them; undefined = unread: the lead as shipped). */
  reached?: number | null;
  /** Taken back: the sentence the page says once. */
  onDone: (text: string) => void;
}) {
  const url = `/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/take-back`;
  const [choices, setChoices] = useState<TakeBackChoices | null>(null);
  const [scope, setScope] = useState<Scope>('remaining');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    fetch(url).then(async r => {
      const data = await r.json().catch(() => ({}));
      if (!live) return;
      if (!r.ok) { setError(data.error ?? H.takeBackFailed); return; }
      setChoices(data as TakeBackChoices);
      if ((data as TakeBackChoices).remaining.count <= 1) setScope('one');
    }).catch(() => { if (live) setError(H.takeBackFailed); });
    return () => { live = false; };
  }, [url]);

  async function go() {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scope }) });
      const data = await r.json().catch(() => ({}));
      // Someone else changed it while this was open (the club gave the time away, an ask was made): say so and read the
      // practice again, as Withdraw does (/review 2026-10-16) — never leave a door that can no longer be true.
      if (r.status === 409) { onDone(data.error ?? H.refuse.takeBackNothing); return; }
      if (!r.ok) { setError(data.error ?? H.takeBackFailed); setBusy(false); return; }
      onDone(H.takenBackNotice(data.takenBack ?? 1));
    } catch {
      setError(H.takeBackFailed);
      setBusy(false);
    }
  }

  return (
    <QuestionShell open onClose={onClose} ariaLabel={H.takeBackQuestion} title={H.takeBackQuestion} busy={busy}
      footer={choices ? (
        <>
          <QuestionCancel className={styles.btnGhost}>{H.takeBackKeep}</QuestionCancel>
          <button type="button" className={styles.btnSecondary} onClick={() => void go()} disabled={busy}>
            {busy ? H.takingBack : H.takeBackConfirm}
          </button>
        </>
      ) : undefined}>
      <div className={`${styles.formBody} ${own.questionBody}`}>
        {/* 4b (ruling 4): the lead names who is told (drawing tab 3 draws it in the body); the chosen scope's count. */}
        <p className={own.what}>{W.takeBackLead({ reached, told: choices ? choices[scope].told : 1 })}</p>
        {!choices && !error && <LoadingState inline label={C.loadingPractices} />}
        {choices && <ScopeRows name="take-back-scope" label={H.takeBackQuestion} reach={choices} scope={scope} onScope={setScope} />}
        {choices?.left && <p className={own.left}>{choices.left}</p>}
        <QuestionReason className={styles.errorText}>{error}</QuestionReason>
      </div>
    </QuestionShell>
  );
}

/** ASK THE CLUB FOR MONEY BACK? (part C, C3; Ask 12) — every practice of the hand-back still handed back and its figure,
 *  read, not chosen: the mistake it fixes is the whole hand-back's money. The time is already open. */
export function LateAskQuestion({ orgSlug, teamId, eventId, onClose, onDone }: {
  orgSlug: string; teamId: string; eventId: string; onClose: () => void;
  /** Asked: the sentence the page says once. */
  onDone: (text: string) => void;
}) {
  const url = `/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/money-back`;
  const [offer, setOffer] = useState<LateAskOffer | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    fetch(url).then(async r => {
      const data = await r.json().catch(() => ({}));
      if (!live) return;
      if (!r.ok) { setError(data.error ?? H.lateFailed); return; }
      setOffer(data as LateAskOffer);
    }).catch(() => { if (live) setError(H.lateFailed); });
    return () => { live = false; };
  }, [url]);

  async function go() {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(url, { method: 'POST' });
      const data = await r.json().catch(() => ({}));
      // Already asked, or nothing left to ask (another coach was first): say so and read the practice again.
      if (r.status === 409) { onDone(data.error ?? H.refuse.lateAsked); return; }
      if (!r.ok) { setError(data.error ?? H.lateFailed); setBusy(false); return; }
      onDone(H.lateAskedNotice);
    } catch {
      setError(H.lateFailed);
      setBusy(false);
    }
  }

  return (
    <QuestionShell open onClose={onClose} ariaLabel={H.lateQuestion} title={H.lateQuestion} busy={busy}
      footer={offer ? (
        <>
          <QuestionCancel className={styles.btnGhost}>{H.lateCancel}</QuestionCancel>
          <button type="button" className={styles.btnSecondary} onClick={() => void go()} disabled={busy}>{busy ? H.asking : H.askButton}</button>
        </>
      ) : undefined}>
      <div className={`${styles.formBody} ${own.questionBody}`}>
        {!offer && !error && <LoadingState inline label={H.lateLoading} />}
        {offer && (
          <>
            <p className={own.what}>{H.lateLead(offer.on, offer.count)}</p>
            <dl className={own.lateFacts}>
              <dt>{H.factPractices}</dt>
              <dd>{sundaysLine(offer.practices)}</dd>
              <dt>{H.factAsksFor}</dt>
              <dd>{H.asksFor(offer.cents)}<small>{H.lateAsksForHow({ count: offer.count, weekday: offer.weekday, eachCents: offer.eachCents, teamName: offer.teamName })}</small></dd>
            </dl>
          </>
        )}
        <QuestionReason className={styles.errorText}>{error}</QuestionReason>
      </div>
    </QuestionShell>
  );
}
