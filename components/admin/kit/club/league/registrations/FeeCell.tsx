'use client';
/**
 * THE FEE CELL (Club Tier Stage 9b-2, Part 3; copy §1.3). One primary line and one quiet sub-line, read from the one money
 * function (`feeCell` → `feeState`): green once received, amber ONLY when the owing clock is at or past the club's
 * threshold, plain otherwise. A corrected price adds a third line whose hover and tap text is the whole record.
 *
 * 12c (refund visibility, words §1): a refund to the card is on the second line; one the card's bank sent back is an amber
 * pill in the primary line's place, and — for the desk, given `onAlert` — the door to "Record the refund sent another
 * way" (display-only where the reader has no door). The third line also carries a card refund that never entered the book.
 *
 * Each chip's detail opens as a small floating card (owner 2026-12-14), never inside the cell: in the cell the sentence wrapped to a few
 * characters a line and stretched the row. See FloatingTip.
 */
import type { FeeCellParts } from '@/lib/house-league-registrations';
import FloatingTip, { useFloatingTip } from '../../FloatingTip';
import css from './Registrations.module.css';

export default function FeeCell({ parts, onAlert }: { parts: FeeCellParts; onAlert?: (refundId: string) => void }) {
  const thirdTip = useFloatingTip();
  const chipTip = useFloatingTip();
  const flagTip = useFloatingTip();
  if (!parts.primary && !parts.alert && !parts.chip && !parts.third) return <span className={css.feeNone}>—</span>;
  const pill = parts.tone === 'good' ? `${css.feePill} ${css.feeGood}` : parts.tone === 'warn' ? `${css.feePill} ${css.feeWarn}` : null;
  const { alert, chip, flag, third } = parts;
  const thirdDoor = third?.refundId && onAlert ? third.refundId : null;
  return (
    <span className={css.fee}>
      {/* The primary line and a dispute's chip share ONE line (drawn so, 12d-1 Part 3): the row stays two lines tall. */}
      <span className={css.feeLead}>
      {alert && (onAlert
        ? (
          <button type="button" className={`${css.feePill} ${css.feeWarn} ${css.feeAlert}`} title={alert.aria} aria-label={alert.aria}
            onClick={e => { e.stopPropagation(); onAlert(alert.refundId); }}>
            {alert.text}
          </button>
        )
        : <span className={`${css.feePill} ${css.feeWarn}`}>{alert.text}</span>)}
      {/* 12c Part 6: a bank debit on its way — the info chip, its detail on tap (words §3.1). */}
      {chip && (
        <button type="button" className={`${css.feePill} ${css.feeInfo} ${css.feeAlert}`} aria-expanded={chipTip.open}
          onClick={chipTip.toggle}>
          {chip.text}
        </button>
      )}
      {!alert && !chip && parts.primary && <span className={pill ?? css.feePlain}>{parts.primary}</span>}
      {/* 12d-1 Part 3: a card dispute — its chip after the paid line (amber for the answerer only), detail on tap (§1.1). */}
      {flag && (
        <button type="button" className={`${css.feePill} ${flag.tone === 'warn' ? css.feeWarn : css.feeInfo} ${css.feeAlert}`} aria-expanded={flagTip.open}
          onClick={flagTip.toggle}>
          {flag.text}
        </button>
      )}
      </span>
      {parts.sub && <span className={css.feeSub}>{parts.sub}</span>}
      {chip && <FloatingTip tip={chipTip} label={chip.text}>{chip.tip}</FloatingTip>}
      {flag && <FloatingTip tip={flagTip} label={flag.text}>{flag.tip}</FloatingTip>}
      {third && (
        <button
          type="button"
          className={`${css.feeCorrected}${third.tone === 'warn' ? ` ${css.feeCorrectedWarn}` : ''}`}
          title={thirdDoor ? third.tip : undefined}
          aria-expanded={thirdDoor ? undefined : thirdTip.open}
          onClick={e => { if (thirdDoor) { e.stopPropagation(); onAlert!(thirdDoor); } else thirdTip.toggle(e); }}
        >
          {third.text}
        </button>
      )}
      {third && !thirdDoor && <FloatingTip tip={thirdTip} label={third.text}>{third.tip}</FloatingTip>}
    </span>
  );
}
