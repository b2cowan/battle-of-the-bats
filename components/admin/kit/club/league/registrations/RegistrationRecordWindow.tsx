'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
/**
 * A REGISTRATION'S RECORD (Club Tier Stage 9b-2, Part 3): the whole row opens it, on a phone and at a desk. It READS first
 * (design decisions: "a record reads first, edits whole") — and nothing on a registration is typed here, so it has no
 * pencil: the details, the fee as the book reads it, the history (the sign-up, each payment and refund, each price
 * correction, how it ended), and the same actions its row offers. Each action opens its own window over this one; the record
 * stays under it and reads the new state when that window is done. Previous · Next walk the list it was opened from.
 */
import KitDialog, { type KitStep } from '../../KitDialog';
import ck from '../../ClubKit.module.css';
import { FRIEND_RESULT_WORDS } from '@/lib/league-friend-draft';
import { Facts } from '../../money/MoneyKit';
import { REG_RECORD_WORDS as W, REGS_WORDS } from '@/lib/house-league-money-words';
import { formatLeagueMoney, isOwing, receivedOf, stillOwingCents, type LeagueMoneyLine } from '@/lib/league-money';
import { endedKind, isOpenReg, owesNow, regDay, registrationHistory, type PriceChange, type RegsSeason, type RowActionKey } from '@/lib/house-league-registrations';
import type { FamilyAddressStatus, LeagueRegistration } from '@/lib/types';
import FeeCell from './FeeCell';
import CardRefundBlock from './CardRefundBlock';
import DisputeBlock, { disputeShows } from '../../DisputeBlock';
import type { DisputeRecord } from '@/lib/online-payment-dispute';
import { isShown, newestFirst, type CardRefund } from '@/lib/league-card-refunds';
import { Note, type RegRowModel } from './RegistrationsList';
import css from './Registrations.module.css';
import { repKit } from '../../RepKit';
import { SECOND_PARENT_WORDS } from '@/lib/league-second-parent';
import { formatStoredDate } from '@/lib/timezone';
import { FamilyAppStatusLine, RemoveParentAction, type FamilyAppActions } from './FamilyAppStatus';
import { displayPhone } from '@/lib/phone-format';

const SP = SECOND_PARENT_WORDS.staff;

/**
 * The "Second parent" fact (Signed-in family accounts Stage 3, drawing tab 3): the address or a dash, and — for the desk —
 * Add / Change opening a box in place. The record still reads first; this one fact is typed because ask 6 ruled it
 * editable here, and nothing else on the record became so. Saving applies to the whole sign-up and sends nothing.
 */
function SecondParentFact({ reg, onSave, family }: {
  reg: LeagueRegistration;
  onSave: ((value: string) => Promise<string | null>) | null;
  /** Stage 4a (Part 8.1): the address's place in the app, beside it (absent while the guardian tier is off). */
  family: { status: FamilyAddressStatus | null | undefined; today: string; actions: FamilyAppActions | null };
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Stage 3b (O3): a stopped address is no longer on the sign-up, so the line says who stopped it and when. No undo (O2): the
  // typed address is refused by the server; a DIFFERENT address can still be added and replaces the line.
  const shown = reg.guardianEmail2 ?? (reg.secondParentStoppedAt ? SP.stopped(formatStoredDate(reg.secondParentStoppedAt)) : SP.none);

  async function save() {
    if (!onSave || saving) return;
    setSaving(true); setError(null);
    const refused = await onSave(value);
    setSaving(false);
    if (refused) { setError(refused); return; }
    setEditing(false);
  }

  if (!editing) {
    const door = onSave && (
      <button type="button" className={`${ck.link} ${css.secondDoor}`}
        onClick={() => { setEditing(true); setValue(reg.guardianEmail2 ?? ''); setError(null); }}>
        {reg.guardianEmail2 ? SP.change : SP.add}
      </button>
    );
    return (
      <FamilyAppStatusLine status={reg.guardianEmail2 ? family.status : null} which="second"
        today={family.today} actions={family.actions} extra={door}>
        {shown}
      </FamilyAppStatusLine>
    );
  }
  return (
    <>
      <span className={css.secondFix}>
        <input className={ck.input} type="email" autoComplete="off" value={value} disabled={saving} autoFocus
          aria-label={SECOND_PARENT_WORDS.label} onChange={e => setValue(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void save(); } }} />
        <span className={css.secondActions}>
          <button type="button" className="btn btn-outline" disabled={saving} onClick={() => { setEditing(false); setError(null); }}>{SP.cancel}</button>
          <button type="button" className="btn btn-lime" disabled={saving} onClick={() => void save()}>{SP.save}</button>
        </span>
      </span>
      <span className={`${ck.hint} ${css.secondHint}`}>{SP.editHint}</span>
      {error && <span className={repKit.formError} role="alert">{error}</span>}
    </>
  );
}

export default function RegistrationRecordWindow({
  model, season, seasonName, teamName, lines, changes, today, showFee, statusWord, steps, onPick, onNote, onClose,
  cardRefunds = [], dispute = null, orgSlug = '', canDesk = false, isPhone = false, focus = null, onAnotherWay, onSecondEmail = null, onFamily = null,
  friends = null, clearingCents = 0, formSections = null,
}: {
  /** This child's fee on a bank debit on its way (`clearingShareCents`): Still owing is after it, as on the Fee cell (13e-9). */
  clearingCents?: number;
  model: RegRowModel;
  season: RegsSeason;
  seasonName: string;
  teamName: string | null;
  lines: readonly LeagueMoneyLine[];
  changes: readonly PriceChange[];
  today: string;
  showFee: boolean;
  /** "Active" · "Waitlist · #2" · "Declined". */
  statusWord: string;
  /** The neighbours in the list it was opened from, or null when it was not opened from this list. */
  steps: { prev: KitStep | null; next: KitStep | null; position: string } | null;
  onPick: (key: RowActionKey) => void;
  /** The offer beside a refusal ("Waitlist {name}"). */
  onNote: (key: 'waitlist') => void;
  onClose: () => void;
  /** 12c: this child's card refunds (the "To the card" blocks). */
  cardRefunds?: readonly CardRefund[];
  /** 12d-1 Part 3: this child's card dispute, as this reader's record shows it (words §1.2). */
  dispute?: DisputeRecord | null;
  orgSlug?: string;
  /** The desk (takeFees): the button on a refund the card sent back, and the Fee cell's pill as its door. */
  canDesk?: boolean;
  isPhone?: boolean;
  /** Opened from a Needs-attention item (F5): 'card' scrolls the newest card refund into view. */
  focus?: 'fee' | 'card' | null;
  onAnotherWay?: (refundId: string) => void;
  /** The desk may add or change the second parent's email (null when this reader may not): resolves to a refusal or null. */
  onSecondEmail?: ((value: string) => Promise<string | null>) | null;
  /** Stage 4a (Part 8.1): Send again and Remove a parent, for anyone who can change registrations (null otherwise). */
  onFamily?: FamilyAppActions | null;
  /**
   * Board Ready Stage 1 Part 3 (drawing tab 6): what this child's family asked and who asked for this child, each line
   * already worded (with its result once the division has drafted). Null on a season without friend requests, or for a
   * child nobody named and who named nobody: the section is absent.
   */
  friends?: { asked: readonly ReactNode[]; askedFor: readonly string[]; onOpen: () => void } | null;
  /** Board Ready Stage 4 Part 3 (drawing tab 6 · B): "Sign-up answers" and "Documents", after Fee and before History. */
  formSections?: ReactNode;
}) {
  const reg: LeagueRegistration = model.reg;
  const got = receivedOf(lines);
  const money = formatLeagueMoney;
  const history = registrationHistory(reg, lines, changes, today, cardRefunds);
  const refunds = newestFirst(cardRefunds.filter(isShown));
  const door = canDesk && onAnotherWay ? onAnotherWay : undefined;
  const F = W.facts;
  const fee = model.fee.state;

  const details = [
    [F.division, model.division ?? REGS_WORDS.noDivision] as const,
    isOpenReg(reg) && model.division ? [F.team, teamName ?? REGS_WORDS.notPlaced] as const : null,
    reg.status === 'waitlisted' && reg.waitlistPosition != null ? [F.position, REGS_WORDS.waitingPosition(reg.waitlistPosition)] as const : null,
    [F.guardian, model.guardian] as const,
    [F.email, reg.guardianEmail.trim()
      ? <FamilyAppStatusLine status={reg.familyApp?.first} which="first" today={today} actions={onFamily}>{reg.guardianEmail}</FamilyAppStatusLine>
      : REGS_WORDS.noEmail] as const,
    // Signed-in family accounts Stage 3 (ask 6): under Email, a dash when none; the desk adds or changes it here.
    [SP.row, <SecondParentFact key="second" reg={reg} onSave={onSecondEmail}
      family={{ status: reg.familyApp?.second, today, actions: onFamily }} />] as const,
    reg.guardianPhone ? [F.phone, displayPhone(reg.guardianPhone)] as const : null,
    reg.playerDateOfBirth ? [F.born, regDay(reg.playerDateOfBirth, today)] as const : null,
    [reg.source === 'admin_manual' ? F.addedByHand : F.signedUp, regDay(reg.registeredAt, today)] as const,
    reg.acceptedAt ? [F.accepted, regDay(reg.acceptedAt, today)] as const : null,
    reg.endedAt && !isOpenReg(reg)
      ? [F.ended, `${W.timeline.ended[endedKind(reg)]} ${regDay(reg.endedAt, today)}`] as const : null,
    reg.signupRef ? [F.reference, reg.signupRef] as const : null,
    reg.playerNotes ? [F.notes, reg.playerNotes] as const : null,
    reg.adminNotes ? [F.adminNotes, reg.adminNotes] as const : null,
  ];

  const owingLeft = stillOwingCents(fee, clearingCents);
  const clearingShown = isOwing(fee) ? Math.min(clearingCents, Math.round(fee.owing * 100)) : 0;
  const feeRows = [
    [F.price, money(owesNow(reg, season))] as const,
    got > 0 ? [F.received, money(got)] as const : null,
    // ⚖ 13e-9 (Session C walk prep, 2026-11-17): THE one Still owing, after what is clearing — the Fee cell above says
    // "$50 owing · $100 clearing", so the box never says "Still owing $150" beside it.
    owingLeft > 0 ? [F.owing, money(owingLeft / 100)] as const : null,
    clearingShown > 0 ? [F.clearing, money(clearingShown / 100)] as const : null,
    fee.kind === 'refunded' ? [F.refunded, money(fee.refunded)] as const : null,
    fee.kind === 'kept' ? [F.kept, `${money(fee.kept)}${fee.reason ? ` · ${fee.reason}` : ''}`] as const : null,
    fee.kind === 'kept' && fee.refunded ? [F.refunded, money(fee.refunded)] as const : null,
  ];

  // 12c Part 7: "View the payment" opens the record at its Fee; the record never offers it to itself.
  const feeRef = useRef<HTMLElement | null>(null);
  useEffect(() => { if (focus === 'fee') feeRef.current?.scrollIntoView({ block: 'start' }); }, [focus]);
  const actions = model.sheet.filter(item => item.key !== 'viewPayment');

  return (
    <KitDialog
      kind="form"
      size="medium"
      record
      steps={steps ? { prev: steps.prev, next: steps.next, position: steps.position, noun: W.stepsNoun } : undefined}
      eyebrow={W.eyebrow(seasonName, model.division)}
      title={model.name}
      identity={statusWord}
      onClose={onClose}
    >
      {/* A refusal from an action started in here (a full division, a duplicate) is said in here, not only on the row behind. */}
      {model.note && <p className={css.recordNote}><Note row={model} onNote={(_row, key) => onNote(key)} /></p>}
      <section className={css.recordSection}>
        <h3 className={css.recordHead}>{W.details}</h3>
        <Facts rows={details} />
      </section>

      {friends && (
        <section className={css.recordSection}>
          <h3 className={css.recordHead}>{FRIEND_RESULT_WORDS.record.title}</h3>
          <Facts rows={[
            ...(friends.asked.length ? [[FRIEND_RESULT_WORDS.record.askedFor, <>{friends.asked.map((line, i) => <span key={i} className={css.recordLine}>{line}</span>)}</>] as const] : []),
            ...(friends.askedFor.length ? [[FRIEND_RESULT_WORDS.record.askedForChild(reg.playerFirstName), friends.askedFor.join(' · ')] as const] : []),
          ]} />
          <button type="button" className={`${ck.link} ${css.recordLink}`} onClick={friends.onOpen}>{FRIEND_RESULT_WORDS.record.open}</button>
        </section>
      )}

      {showFee && (
        <section className={css.recordSection} ref={feeRef}>
          <h3 className={css.recordHead}>{W.fee}</h3>
          <div className={css.recordFee}><FeeCell parts={model.fee} onAlert={door} /></div>
          <Facts rows={feeRows} />
          {disputeShows(dispute) && <DisputeBlock d={dispute} orgSlug={orgSlug} team={false} isPhone={isPhone} />}
          {refunds.length > 0 && (
            <CardRefundBlock refunds={refunds} reg={reg} childName={model.name} kept={fee.kind === 'kept' && fee.refunded ? fee.kept : null}
              today={today} isPhone={isPhone} canDesk={!!door} focus={focus === 'card'} onAnotherWay={id => door?.(id)} />
          )}
        </section>
      )}

      {formSections}

      <section className={css.recordSection}>
        <h3 className={css.recordHead}>{W.history}</h3>
        {history.length === 0 ? <p className={ck.hint}>{W.none}</p> : (
          <ul className={css.history}>
            {history.map((h, i) => (
              <li key={i} className={css.historyRow}>
                <span className={css.historyDay}>{h.day}</span>
                <span>{h.title}{h.sub && <span className={css.historySub}>{h.sub}</span>}</span>
                {h.amount !== null && <span className={css.historyAmount}>{money(h.amount, { record: true })}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {(actions.length > 0 || (onFamily && (reg.familyApp?.connected.length ?? 0) > 0)) && (
        <section className={css.recordSection}>
          <h3 className={css.recordHead}>{W.actions}</h3>
          <ul className={css.doList}>
            {actions.map(item => (
              <li key={item.key}>
                <button type="button" className={css.doRow} onClick={() => onPick(item.key)}>
                  <span className={css.doName}>{item.label}</span>
                  {item.hint && <span className={css.doHint}>{item.hint}</span>}
                </button>
              </li>
            ))}
            {/* Stage 4a (Part 8.1): the club removes a connected parent here (asks once; nobody is emailed). */}
            <RemoveParentAction child={reg.playerFirstName} facts={reg.familyApp} actions={onFamily} />
          </ul>
        </section>
      )}
    </KitDialog>
  );
}
