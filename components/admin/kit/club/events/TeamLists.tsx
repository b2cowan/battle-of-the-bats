'use client';
/**
 * TEAM LISTS ON WHO'S COMING (Board Ready Stage 5 Part 5 Session 2; drawing tab 6, rulings 41 and 57). The club's own rep teams
 * send one list each for a free event; Who's coming reads them beside the families:
 *   · the Teams view — every team offered the event and every team with a list: Team (the head coach under it), Answer, People,
 *     and Remind the coach while it hasn't sent (at most once a club day; the server says so). A saved list is the team's
 *     draft: the club reads "saved, not sent" and never its names;
 *   · a sent list's window — who sent it and when, each person (adult or child, the team's pick-one answers), and Remove a name,
 *     which asks first. Free (Session 2): no money moves, no email goes; the name stays on the team's list, unticked and marked;
 *   · the both-lists warning — a name on a sent team list and on a family sign-up coming, matched by name only, never merged.
 * The Coming view, the search and the files read a sent list's people too (WhosComing.tsx).
 * Part 3 (mig 638; drawing BOARD_READY_STAGE5_P5_S3P3_DRAWINGS.html tabs 4, 5): a billed team's request to take people off reads
 * amber ("Asked to take 2 off") with Answer the request, which outranks Confirm received. The answer window says what a yes does
 * to the bill (a credit note on a taxable bill; money held above it on Refund by hand) and Say no asks once. Remove a name on a
 * billed list says what it does to the bill too, and the team's head coach and money people get one email either way.
 */
import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { TEAM_SIGNUP_WORDS } from '@/lib/club-event-team-words';
import { EVENTS_WORDS } from '@/lib/club-events-words';
import { formatShortWeekdayDate, formatStoredDate, orgDayKey, tournamentToday } from '@/lib/timezone';
import { signupsRemovedOn } from '@/lib/club-event-signup';
import { signupMatches } from '@/lib/club-event-signup-views';
import type { ClubEvent } from '@/lib/club-events';
import type { ClubTeamList, ClubTeamSide } from '@/lib/club-event-team-list-server';
import KitDialog, { DialogCancel } from '../KitDialog';
import { Callout, ClubRow, ClubRowList, repKit } from '../RepKit';
import { JoinedBand } from '../schedules/ScheduleParts';
import { sendTeamAct } from './api';
import { TEAM_BILL_WORDS } from '@/lib/club-event-team-bill-words';
import { money, taxBetween } from '@/lib/club-event-price';
import css from './Events.module.css';
import wc from './WhosComing.module.css';
import { joinWithAnd } from '@/lib/utils';
import { cancelStanding } from '@/lib/club-event-team-bill';

const T = TEAM_SIGNUP_WORDS.whos;
/** Part 2a: a team's bill, the club's words. */
const BW = TEAM_BILL_WORDS.club;
/** Part 3: the answer window, Say no, Remove a name on a billed list. */
const AW = TEAM_BILL_WORDS.answer;
const TBW = TEAM_BILL_WORDS;
/** Nothing left to send and nothing waits: the bill's Received day, and no action. */
const billSettled = (b: NonNullable<ClubTeamList['bill']>) => b.uncoveredCents === 0 && b.waitingCents === 0;
/** The sign-up window's own Keep, Close and "not coming" (one spelling for both windows). */
const SW = EVENTS_WORDS.whosComing.window;
const day = (value: string) => formatStoredDate(value, { withYear: false });
const count = (n: number) => n.toLocaleString('en-CA');

export type BothName = { name: string; team: string; family: string };

/** The people coming on a team's list (a name the club took off, or the team unticked, is not). */
export const teamComing = (t: ClubTeamList) => t.people.filter(p => p.coming);
/** Take-off requests waiting for THIS person's answer: the amber count on the Teams pill. A level-limited member is not called to
 *  answer a team outside their levels (the server refuses it), so those are left out. */
export const openRequests = (side: ClubTeamSide | null) => (side?.teams ?? []).filter(t => t.request?.canAnswer).length;
/** The amber "Asked to take 1 off" a team's row wears in the Coming view and the search, as a family's "Asked to withdraw" does. */
export function AskedChip({ team: t, className }: { team: ClubTeamList; className?: string }) {
  if (!t.request) return null;
  // Part 4 (drawing tab 2): a request on a list the club moved after it was sent says so. It rides on the chip as a tooltip, not as a
  // sentence beside it: the row stays one short chip (the window it opens says it in full).
  return <span className={`${repKit.chip} ${repKit.chipWarn}${className ? ` ${className}` : ''}`} title={t.request.afterMove ? TBW.moved.rowSub : undefined}>{AW.rowAsked(t.request.people.length)}</span>;
}
/** The teams whose list was sent, in the Teams view's order. */
export const sentTeams = (side: ClubTeamSide | null) => (side?.teams ?? []).filter(t => t.answer === 'sent');

// ── Part 4 (S3P4 drawing tab 4, ask 84): the lists a cancel ended, on the cancelled event's one list ────────────────────────
/** The sent lists the event's cancel ended. */
export const endedTeams = (side: ClubTeamSide | null) => (side?.teams ?? []).filter(t => !!t.endedAt);
/** Which of the cancelled event's views an ended list sits in: still to give back (on Pending refunds, or said sent and waiting for
 *  Confirm received), given back, or nothing paid. */
export function endedTeamView(t: ClubTeamList): 'owed' | 'refunded' | 'nothing' {
  // The shared rule (lib/club-event-team-bill.ts); on this list, waiting for Confirm received is still to give back.
  const s = t.bill ? cancelStanding(t.bill) : null;
  return s?.kind === 'owed' || s?.kind === 'waiting' ? 'owed' : s?.kind === 'given' ? 'refunded' : 'nothing';
}
/** What still goes back to an ended list's team: on Pending refunds, plus what it said it sent once the club confirms it. */
export const endedTeamOwed = (t: ClubTeamList) => (t.bill ? t.bill.backOwedCents + t.bill.waitingCents : 0);
/** The ended list's caption, under its team's name: what it paid, what was already given back, what it said it sent, or nothing. */
export function endedTeamCaption(t: ClubTeamList): string {
  const C = TBW.cancelled;
  const b = t.bill;
  if (!b) return C.rowNothing;
  if (b.waitingCents > 0) return C.rowSent(money(b.waitingCents), b.sentOn ? day(b.sentOn) : null);
  if (b.backGivenCents > 0 && b.backOwedCents > 0) return C.rowGiven(money(b.backGivenCents));
  if (b.backOwedCents > 0 || b.backGivenCents > 0) return C.rowPaid(money(b.backOwedCents + b.backGivenCents), b.receivedOn ? day(b.receivedOn) : null);
  return C.rowNothing;
}
/** Where it goes back: by hand, or by hand once the club confirms what the team said it sent. */
export const endedTeamBackTo = (t: ClubTeamList): string | null =>
  !t.bill || endedTeamView(t) === 'nothing' ? null : t.bill.waitingCents > 0 ? TBW.cancelled.backToOnce : TBW.cancelled.backTo;

/** Search (drawing tab 6): a name on a sent team list is found as a family's is, case and accents ignored. */
export const teamMatches = (t: ClubTeamList, query: string): boolean =>
  signupMatches({ contactName: '', people: teamComing(t).map(p => ({ firstName: p.first, lastName: p.last })) }, query);

/** Who sent a team's list: its sender, else its first head coach, else "No head coach yet". */
const sentBy = (t: ClubTeamList) => t.sentByName ?? t.headCoaches[0] ?? T.noHeadCoach;

/** "Jordan Lee, Apr 12" (sent) · "Mo Haddad, saved, not sent" · "Dana Fox" — the head coach under the team's name. */
function coachLine(t: ClubTeamList): string {
  const head = t.headCoaches[0] ?? null;
  if (t.answer === 'sent') return t.sentAt ? T.contactSent(sentBy(t), day(t.sentAt)) : sentBy(t);
  if (t.answer === 'saved') return T.savedNotSent(head);
  return head ?? T.noHeadCoach;
}

/** A team's answer in words. An open request is drawn apart: the amber chip at a desk, its own line on a phone. */
function answerWords(t: ClubTeamList): string {
  if (t.answer === 'sent') return T.answer.sent;
  // dot-join-ok: the drawing's Answer cell, "Not coming as a team · Apr 10" (two items).
  if (t.answer === 'not_coming') return t.notComingAt ? `${T.answer.notComing} · ${day(t.notComingAt)}` : T.answer.notComing;
  return T.answer.notAnswered;
}

/** Remind the coach: an offered team that hasn't sent, with a head coach, on an event still taking lists. */
const remindable = (t: ClubTeamList, taking: boolean) =>
  taking && t.offered && !!t.teamId && t.headCoaches.length > 0 && (t.answer === 'none' || t.answer === 'saved');
const remindedToday = (t: ClubTeamList) => !!t.remindedAt && orgDayKey(t.remindedAt) === tournamentToday();

/** The Teams view (drawing tab 6): a table at a desk, one row each on a phone. */
export function TeamsView({ slug, eventId, side, taking, isPhone, onOpen, onBill, onAnswer, onReminded }: {
  slug: string; eventId: string; side: ClubTeamSide; taking: boolean; isPhone: boolean;
  onOpen: (t: ClubTeamList) => void;
  /** Part 2a: Confirm (or Record) received on the team's bill (asks 68, 69). */
  onBill?: (t: ClubTeamList) => void;
  /** Part 3: Answer the request (outranks Confirm received). */
  onAnswer?: (t: ClubTeamList) => void;
  onReminded: (text: string) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function remind(t: ClubTeamList) {
    if (busy || !t.teamId) return;
    setBusy(t.teamId); setError(null);
    const { failed } = await sendTeamAct(slug, eventId, { act: 'remind', teamId: t.teamId });
    setBusy(null);
    if (failed) setError(failed); else onReminded(T.reminded(t.teamName));
  }
  if (side.teams.length === 0) return <p className={wc.empty}>{T.teamsEmpty}</p>;
  const doorOf = (t: ClubTeamList) => {
    // Part 2a (drawing S3P2 tab 5): ONE worded action. A bill the team says it paid: Confirm received; one it hasn't said:
    // Record received; once received, the day, and no action.
    if (t.request) {
      // The request outranks Confirm received, for someone who can't answer it too: a request open on the bill is not theirs to
      // move past, so they get no button (the row still says "Asked to take 1 off").
      if (!t.request.canAnswer || !onAnswer) return null;
      // The request is the row's main action (the lime door).
      return <button type="button" className="btn btn-lime btn-sm" onClick={ev => { ev.stopPropagation(); onAnswer(t); }}>{AW.open}</button>;
    }
    if (t.bill) {
      if (billSettled(t.bill)) return t.bill.receivedOn ? <span className={repKit.dim}>{BW.teams.paid(day(t.bill.receivedOn))}</span> : null;
      return onBill
        ? <button type="button" className="btn btn-outline btn-sm" onClick={ev => { ev.stopPropagation(); onBill(t); }}>{t.bill.sent ? BW.confirm : BW.record}</button>
        : null;
    }
    if (remindable(t, taking)) {
      return remindedToday(t)
        ? <span className={repKit.dim}>{T.remindedToday}</span>
        : <button type="button" className="btn btn-outline btn-sm" disabled={!!busy} onClick={ev => { ev.stopPropagation(); void remind(t); }}>{T.remind}</button>;
    }
    return null;
  };
  const rowKey = (t: ClubTeamList) => t.teamId ?? t.signupId ?? t.teamName;
  return (
    <>
      {error && <p className={css.fieldError} role="alert">{error}</p>}
      {isPhone ? (
        <div className={`${wc.rows} ${wc.ruled}`}>
          <ClubRowList inset label={T.teamsView}>
            {side.teams.map(t => {
              const caption = t.request ? <span className={wc.amber}>{AW.rowAskedPhone(t.request.people.length, day(t.request.askedAt))}</span>
                : t.answer === 'sent' ? T.teamRowSub(teamComing(t).length, t.sentAt ? day(t.sentAt) : '') : answerWords(t);
              // A phone row opens the list, whose foot holds the bill's action; the caption says where the bill stands.
              const billWords = t.request ? null : t.bill ? (billSettled(t.bill) && t.bill.receivedOn ? BW.teams.paid(day(t.bill.receivedOn)) : BW.teams.bill(money(t.bill.totalCents))) : null;
              const door = doorOf(t);
              return t.answer === 'sent'
                ? <ClubRow key={rowKey(t)} as="button" onClick={() => onOpen(t)} aria-haspopup="dialog" title={t.teamName} caption={billWords ? `${caption}. ${billWords}` : caption}
                  trail={<span className={wc.figure}>{count(teamComing(t).length)}</span>} chevron />
                : <ClubRow key={rowKey(t)} title={t.teamName} caption={t.answer === 'saved' ? coachLine(t) : caption} trail={door ?? undefined} />;
            })}
          </ClubRowList>
        </div>
      ) : (
        <div className={repKit.tableFrame}>
          <table className={repKit.table}>
            <thead>
              <tr>
                <th scope="col">{T.cols.team}</th>
                <th scope="col" style={{ width: '1%' }}>{T.cols.answer}</th>
                <th scope="col" className={repKit.num} style={{ width: '1%' }}>{T.cols.people}</th>
                <th scope="col" style={{ width: '1%' }}><span className={repKit.srOnly}>{T.cols.action}</span></th>
              </tr>
            </thead>
            <tbody>
              {side.teams.map(t => {
                const sent = t.answer === 'sent';
                return (
                  <tr key={rowKey(t)} className={sent ? repKit.rowOpens : undefined} onClick={sent ? () => { if (window.getSelection()?.toString()) return; onOpen(t); } : undefined}>
                    <td>
                      {sent
                        ? <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} aria-haspopup="dialog" onClick={ev => { ev.stopPropagation(); onOpen(t); }}>{t.teamName}</button>
                        : <span className={wc.nameStill}>{t.teamName}</span>}
                      <span className={wc.names}>{coachLine(t)}</span>
                    </td>
                    <td className={wc.nowrap}>{t.request ? <AskedChip team={t} /> : answerWords(t)}</td>
                    <td className={repKit.num}>{sent ? count(teamComing(t).length) : '—'}</td>
                    <td className={wc.nowrap}>{doorOf(t)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className={wc.note}>{T.teamsNote}</p>
    </>
  );
}

/** The both-lists warning (ruling 41): the count, and Show them for each name, its team and the family's sign-up. */
export function BothNames({ both }: { both: readonly BothName[] }) {
  const [showing, setShowing] = useState(false);
  if (both.length === 0) return null;
  return (
    <div className={wc.band}>
      <Callout tone="warn" role="status" icon={<AlertTriangle size={16} aria-hidden />}
        action={<button type="button" className="btn btn-outline btn-sm" aria-expanded={showing} onClick={() => setShowing(v => !v)}>{showing ? T.hideThem : T.showThem}</button>}>
        <b>{T.bothWarning(both.length)}</b>
        {showing && both.map(b => <span key={`${b.name}|${b.team}|${b.family}`} className={repKit.calloutSub}>{T.bothRow(b.name, b.team, b.family)}</span>)}
      </Callout>
    </div>
  );
}

/** A sent team list's window (drawing tab 6's Open): who sent it, each person and the team's answers, and Remove a name. */
export function TeamListWindow({ slug, event: e, team: t, questions, onBill, onAnswer, onClose, onDone, onStale }: {
  slug: string; event: ClubEvent; team: ClubTeamList; questions: ClubTeamSide['questions'];
  /** A refusal (the bill moved, or someone answered first): the list behind reloads, so closing and looking again shows today's. */
  onStale?: () => void;
  /** Part 2a: the team's bill's Confirm (or Record) received, in the foot while it is owed. */
  onBill?: () => void;
  /** Part 3: Answer the request, in the foot while one is open (it outranks Confirm received). */
  onAnswer?: () => void;
  onClose: () => void; onDone: (text: string) => void;
}) {
  const WW = T.window;
  const [removing, setRemoving] = useState<ClubTeamList['people'][number] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canRemove = !e.cancelledAt && !!t.signupId;
  async function takeOff() {
    if (busy || !removing || !t.signupId) return;
    setBusy(true); setError(null);
    const { failed, notTold } = await sendTeamAct(slug, e.id, { act: 'take_off_person', signupId: t.signupId, personId: removing.id, ...(removeMoney ? { expectCents: removeMoney.cents } : {}) });
    setBusy(false);
    if (failed) { setError(failed); onStale?.(); } else onDone(`${WW.removedToast}${notTold ? AW.notTold(t.teamName) : ''}`);
  }
  // Part 3 (tab 5, ask 78): on a billed list Remove a name lowers the bill as a yes would; the question says by how much.
  const removeMoney = removing && t.bill ? (() => {
    const b = t.bill;
    const cents = Math.min(removing.child ? b.childCents : b.adultCents, b.owedCents);
    const tax = taxBetween(b.owedCents, b.owedCents - cents, b.taxRateBp);
    return { cents, tax };
  })() : null;
  if (removing) {
    const name = `${removing.first} ${removing.last}`;
    return (
      <KitDialog kind="question" busy={busy} onClose={() => { setRemoving(null); setError(null); }} title={WW.removeAsk(name)}
        footer={(
          <>
            <DialogCancel>{SW.keep}</DialogCancel>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void takeOff()}>{WW.removeGo}</button>
          </>
        )}>
        <p className={css.askMeta}>{t.teamName}</p>
        <AnswerFacts rows={removeMoney && t.bill
          ? AW.removeBody(money(removeMoney.cents), t.bill.nextNoteNumber, removeMoney.tax > 0 && t.bill.taxName ? `${money(removeMoney.tax)} ${t.bill.taxName}` : null)
          : t.bill ? AW.removeFree() : WW.removeBody()} />
        {error && <p className={css.fieldError} role="alert">{error}</p>}
      </KitDialog>
    );
  }
  const answerLine = (p: ClubTeamList['people'][number]) =>
    questions.map(q => (p.answers[q.id] ? `${q.label}: ${p.answers[q.id]}` : null)).filter((x): x is string => !!x).join(', ');
  // One group of the list: a heading with who is coming, then a ruled row each. A name taken off, or unticked by the team, stays
  // in its group after the ones coming, dimmed, saying why where the team's answers would be.
  const group = (title: (n: number) => string, people: ClubTeamList['people']) => {
    if (people.length === 0) return null;
    const rows = [...people.filter(p => p.coming), ...people.filter(p => !p.coming)];
    return (
      <section className={wc.listGroup} aria-label={title(people.filter(p => p.coming).length)}>
        <h3 className={wc.listGroupTitle}>{title(people.filter(p => p.coming).length)}</h3>
        <ul className={wc.listRows}>
          {rows.map(p => {
            const note = p.asked && t.request ? TEAM_BILL_WORDS.change.askedRow(day(t.request.askedAt))
              : p.coming ? answerLine(p) : p.takenOff ? WW.removed : SW.notComing;
            return (
              <li key={p.id} className={`${wc.listRow}${p.coming ? '' : ` ${wc.listRowOff}`}`}>
                <span className={wc.listName}>{p.first} {p.last}</span>
                {note && <span className={`${wc.listNote}${p.asked ? ` ${wc.amber}` : ''}`}>{note}</span>}
                {canRemove && p.coming && (
                  <button type="button" className={wc.listRemove} aria-label={`${WW.removeName}: ${p.first} ${p.last}`} disabled={busy}
                    onClick={() => setRemoving(p)}>{TEAM_SIGNUP_WORDS.list.remove}</button>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    );
  };
  const coming = teamComing(t);
  const comingChildren = coming.filter(p => p.child).length;
  return (
    <KitDialog kind="form" record size="medium" eyebrow={WW.eyebrow} title={t.teamName} onClose={onClose} busy={busy}
      footer={(
        <>
          <DialogCancel>{SW.close}</DialogCancel>
          {t.request && onAnswer ? (
            <button type="button" className="btn btn-lime" onClick={onAnswer}>{AW.open}</button>
          ) : t.bill && !billSettled(t.bill) && onBill && (
            <button type="button" className="btn btn-lime" onClick={onBill}>{t.bill.waitingCents > 0 ? BW.confirm : BW.record}</button>
          )}
        </>
      )}>
      {/* The figures, joined (owner 2026-10-08), each named; then the facts about the list, one labelled row each. */}
      <div className={wc.band}>
        <JoinedBand across rowsOnPhone label={WW.eyebrow} tiles={[
          { key: 'coming', label: WW.tileComing, value: coming.length },
          { key: 'children', label: WW.tileChildren, value: comingChildren },
          { key: 'adults', label: WW.tileAdults, value: coming.length - comingChildren },
          ...(t.bill ? [{ key: 'billed', label: WW.tileBilled, value: money(t.bill.totalCents) }] : []),
        ]} />
      </div>
      <dl className={css.facts}>
        <dt>{WW.factSentBy}</dt><dd>{sentBy(t)}</dd>
        {t.sentAt && <><dt>{WW.factSentOn}</dt><dd>{formatShortWeekdayDate(orgDayKey(t.sentAt))}</dd></>}
        {t.bill && (
          <>
            <dt>{WW.factPayment}</dt>
            <dd>{billSettled(t.bill) && t.bill.receivedOn ? BW.teams.paid(day(t.bill.receivedOn)) : WW.paymentDue(formatShortWeekdayDate(t.bill.dueOn))}</dd>
          </>
        )}
        <dt>{WW.factRemoved}</dt><dd>{WW.removedOn(formatShortWeekdayDate(signupsRemovedOn(e)), !!e.cancelledAt)}</dd>
      </dl>
      {group(WW.groupChildren, t.people.filter(p => p.child))}
      {group(WW.groupAdults, t.people.filter(p => !p.child))}
      <p className={wc.note}>{WW.noFoodNeeds}</p>
    </KitDialog>
  );
}


/**
 * ANSWER THE REQUEST (part 3, drawing tab 4; rulings 56, 79, 80): who asked and when, each name with its price, what a yes lowers
 * the bill by and the tax inside it, the bill's refund policy, and one line on what a yes does given where the bill stands
 * (unpaid · sent · received; an exempt bill has no tax and no credit note). Say no asks once. Either answer emails the team's head
 * coach and money people, once.
 */
/** The answer window's facts: a short label and a short value per row (never a paragraph). */
function AnswerFacts({ rows }: { rows: Array<[string, string]> }) {
  return (
    <dl className={wc.answerFacts}>
      {rows.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}

export function TeamAnswerWindow({ slug, eventId, team: t, onClose, onDone, onStale }: {
  slug: string; eventId: string; team: ClubTeamList; onClose: () => void; onDone: (text: string) => void;
  /** A refusal (the bill moved, or someone answered first): the list behind reloads, so closing and looking again shows today's. */
  onStale?: () => void;
}) {
  const [sayingNo, setSayingNo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const q = t.request; const b = t.bill;
  if (!q || !b) return null;
  const names = q.people.map(p => p.name);
  const firsts = q.people.map(p => p.name.split(' ')[0]);
  const after = Math.max(b.owedCents - q.loweredCents, 0);
  const taxable = b.taxRateBp != null && !!b.taxName;
  const tax = taxable ? taxBetween(b.owedCents, after, b.taxRateBp) : 0;
  const kept = b.paidCents - b.backOwedCents;
  const consequence = b.waitingCents > 0 && kept + b.waitingCents - after > 0
    ? AW.sent(b.sentBy, money(b.waitingCents), b.sentOn ? day(b.sentOn) : '', money(after), money(kept + b.waitingCents - after))
    : kept > 0
      ? (kept - after > 0 ? AW.received(money(kept), money(after), money(kept - after)) : AW.partPaid(money(kept), money(after)))
      : AW.unpaid(money(b.owedCents), money(after), taxable ? b.nextNoteNumber : null);
  async function answer(yes: boolean) {
    if (busy) return;
    setBusy(true); setError(null);
    const { failed, notTold } = await sendTeamAct(slug, eventId, { act: 'answer_request', requestId: q!.id, yes, expectCents: q!.loweredCents });
    setBusy(false);
    if (failed) { setError(failed); onStale?.(); } else onDone(`${yes ? AW.done(t.teamName) : AW.noDone}${notTold ? AW.notTold(t.teamName) : ''}`);
  }
  if (sayingNo) {
    return (
      <KitDialog kind="question" busy={busy} onClose={() => { setSayingNo(false); setError(null); }} title={AW.noAsk(t.teamName)}
        footer={(
          <>
            <DialogCancel>{AW.noKeep}</DialogCancel>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void answer(false)}>{AW.noGo}</button>
          </>
        )}>
        <AnswerFacts rows={AW.noBody(joinWithAnd(names))} />
        {error && <p className={css.fieldError} role="alert">{error}</p>}
      </KitDialog>
    );
  }
  return (
    <KitDialog kind="form" size="medium" eyebrow={T.window.eyebrow} title={AW.title(t.teamName, q.people.length)} onClose={onClose} busy={busy}
      footer={(
        <>
          {/* Part 4 (Part 4 Session 4B ruling 2): after a move the club still presses, in this window, with no Say no. Mig 648: only
              when a move promised it (ticked, or the bill's old "cancels or moves" line); after an unticked move Say no stays. */}
          {!q.promised && <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setSayingNo(true)}>{AW.sayNo}</button>}
          <DialogCancel>{AW.close}</DialogCancel>
          <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void answer(true)}>{AW.takeOff(firsts)}</button>
        </>
      )}>
      <div className={wc.answerSub}>{q.afterMove
        ? TBW.moved.answerFact(formatShortWeekdayDate(orgDayKey(q.askedAt)), q.askedBy, formatShortWeekdayDate(orgDayKey(q.afterMove)))
        : AW.sub(q.askedBy, formatShortWeekdayDate(orgDayKey(q.askedAt)))}</div>
      <ul className={wc.listRows}>
        {q.people.map(p => (
          <li key={p.id} className={wc.listRow}>
            <span className={wc.listName}>{p.name}</span>
            <span className={wc.listNote}>{money(p.cents)}</span>
          </li>
        ))}
      </ul>
      {/* A <div>, not a <p>: the dialog's body resets every paragraph's margin, which would swallow this gap. */}
      <div className={wc.answerTotal}>
        <b>{AW.lowers(money(q.loweredCents))}</b>
        {tax > 0 && <span className={wc.listHeadSub}>{AW.includes(money(tax), b.taxName!)}</span>}
      </div>
      {q.promised ? (
        <div className={wc.answerBlock}>
          <h3 className={wc.listGroupTitle}>{TBW.moved.policyTitle}</h3>
          <p className={wc.answerPolicy}>{TBW.moved.policyBody}</p>
        </div>
      ) : b.policy && (
        <div className={wc.answerBlock}>
          <h3 className={wc.listGroupTitle}>{AW.policy}</h3>
          <p className={wc.answerPolicy}>{b.policy}</p>
        </div>
      )}
      <div className={wc.answerBlock}><AnswerFacts rows={consequence} /></div>
      {error && <p className={css.fieldError} role="alert">{error}</p>}
    </KitDialog>
  );
}
